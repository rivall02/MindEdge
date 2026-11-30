import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
import {
  AccountConflictError,
  AuthenticationError,
  EmailNotVerifiedError,
  type AccountClock,
} from '../account-service.js'
import type { DatabaseClient } from './db.js'

const sessionLifetimeMs = 12 * 60 * 60 * 1000
const verificationLifetimeMs = 30 * 60 * 1000
const recoveryLifetimeMs = 15 * 60 * 1000

const systemClock: AccountClock = { now: () => new Date() }

export class PostgresAccountStore {
  readonly #db: DatabaseClient
  readonly #clock: AccountClock

  constructor(db: DatabaseClient, clock: RelayAccountClock = systemClock) {
    this.#db = db
    this.#clock = clock
  }

  async register(email: string, password: string): Promise<{ accountId: string; verificationToken: string }> {
    const normalizedEmail = normalizeEmail(email)
    assertPassword(password)

    const existing = await this.#db.query(
      'SELECT account_id FROM accounts WHERE email = $1;',
      [normalizedEmail]
    )
    if (existing.rows.length > 0) throw new AccountConflictError()

    const salt = randomBytes(16)
    const passwordHash = await derivePassword(password, salt)
    const accountId = `account_${randomUUID().replaceAll('-', '')}`
    const verificationToken = createToken()
    const expiresAt = new Date(this.#clock.now().getTime() + verificationLifetimeMs).toISOString()

    await this.#db.query('BEGIN')
    try {
      await this.#db.query(
        `INSERT INTO accounts (account_id, email, password_salt, password_hash, verified, security_version, created_at, updated_at)
         VALUES ($1, $2, $3, $4, FALSE, 1, NOW(), NOW());`,
        [accountId, normalizedEmail, salt.toString('base64url'), passwordHash.toString('base64url')]
      )
      await this.#db.query(
        `INSERT INTO account_tokens (token, token_type, account_id, security_version, expires_at, created_at)
         VALUES ($1, 'verification', $2, 1, $3, NOW());`,
        [verificationToken, accountId, expiresAt]
      )
      await this.#db.query('COMMIT')
    } catch (err) {
      await this.#db.query('ROLLBACK')
      throw err
    }

    return { accountId, verificationToken }
  }

  async verifyEmail(token: string): Promise<void> {
    const nowIso = this.#clock.now().toISOString()
    await this.#db.query('BEGIN')
    try {
      const res = await this.#db.query<{ account_id: string; security_version: number }>(
        `SELECT account_id, security_version FROM account_tokens
         WHERE token = $1 AND token_type = 'verification' AND expires_at > $2;`,
        [token, nowIso]
      )
      if (res.rows.length === 0) throw new AuthenticationError()
      const { account_id, security_version } = res.rows[0]

      const accRes = await this.#db.query<{ security_version: number }>(
        'SELECT security_version FROM accounts WHERE account_id = $1;',
        [account_id]
      )
      if (accRes.rows.length === 0 || accRes.rows[0].security_version !== security_version) {
        throw new AuthenticationError()
      }

      await this.#db.query(
        'UPDATE accounts SET verified = TRUE, updated_at = NOW() WHERE account_id = $1;',
        [account_id]
      )
      await this.#db.query('DELETE FROM account_tokens WHERE token = $1;', [token])
      await this.#db.query('COMMIT')
    } catch (err) {
      await this.#db.query('ROLLBACK')
      throw err
    }
  }

  async login(email: string, password: string): Promise<{ accountId: string; sessionToken: string; expiresAt: string }> {
    const normalizedEmail = normalizeEmail(email)
    const res = await this.#db.query<{
      account_id: string
      password_salt: string
      password_hash: string
      verified: boolean
      security_version: number
    }>('SELECT account_id, password_salt, password_hash, verified, security_version FROM accounts WHERE email = $1;', [
      normalizedEmail,
    ])
    if (res.rows.length === 0) throw new AuthenticationError()
    const account = res.rows[0]

    const attempted = await derivePassword(password, Buffer.from(account.password_salt, 'base64url'))
    const actual = Buffer.from(account.password_hash, 'base64url')
    if (!timingSafeEqual(attempted, actual)) throw new AuthenticationError()
    if (!account.verified) throw new EmailNotVerifiedError()

    const sessionToken = createToken()
    const expiresTimestamp = this.#clock.now().getTime() + sessionLifetimeMs
    const expiresAt = new Date(expiresTimestamp).toISOString()

    await this.#db.query(
      `INSERT INTO account_sessions (session_token, account_id, security_version, expires_at, created_at)
       VALUES ($1, $2, $3, $4, NOW());`,
      [sessionToken, account.account_id, account.security_version, expiresAt]
    )

    return { accountId: account.account_id, sessionToken, expiresAt }
  }

  async authenticateSession(sessionToken: string): Promise<string | null> {
    const nowIso = this.#clock.now().toISOString()
    const res = await this.#db.query<{ account_id: string; security_version: number; current_version: number }>(
      `SELECT s.account_id, s.security_version, a.security_version as current_version
       FROM account_sessions s
       JOIN accounts a ON s.account_id = a.account_id
       WHERE s.session_token = $1 AND s.expires_at > $2;`,
      [sessionToken, nowIso]
    )
    if (res.rows.length === 0) return null
    const row = res.rows[0]
    if (row.security_version !== row.current_version) return null
    return row.account_id
  }

  async requestRecovery(email: string): Promise<string | null> {
    const normalizedEmail = normalizeEmail(email)
    const res = await this.#db.query<{ account_id: string; security_version: number }>(
      'SELECT account_id, security_version FROM accounts WHERE email = $1;',
      [normalizedEmail]
    )
    if (res.rows.length === 0) return null
    const { account_id, security_version } = res.rows[0]

    const recoveryToken = createToken()
    const expiresAt = new Date(this.#clock.now().getTime() + recoveryLifetimeMs).toISOString()

    await this.#db.query(
      `INSERT INTO account_tokens (token, token_type, account_id, security_version, expires_at, created_at)
       VALUES ($1, 'recovery', $2, $3, $4, NOW());`,
      [recoveryToken, account_id, security_version, expiresAt]
    )
    return recoveryToken
  }

  async completeRecovery(token: string, newPassword: string): Promise<{ accountId: string }> {
    assertPassword(newPassword)
    const nowIso = this.#clock.now().toISOString()

    await this.#db.query('BEGIN')
    try {
      const tokenRes = await this.#db.query<{ account_id: string; security_version: number }>(
        `SELECT account_id, security_version FROM account_tokens
         WHERE token = $1 AND token_type = 'recovery' AND expires_at > $2;`,
        [token, nowIso]
      )
      if (tokenRes.rows.length === 0) throw new AuthenticationError()
      const { account_id, security_version } = tokenRes.rows[0]

      const accRes = await this.#db.query<{ security_version: number }>(
        'SELECT security_version FROM accounts WHERE account_id = $1;',
        [account_id]
      )
      if (accRes.rows.length === 0 || accRes.rows[0].security_version !== security_version) {
        throw new AuthenticationError()
      }

      const salt = randomBytes(16)
      const passwordHash = await derivePassword(newPassword, salt)
      const newSecurityVersion = security_version + 1

      // Transactional revocation:
      // 1. Update password and bump security_version
      await this.#db.query(
        `UPDATE accounts
         SET password_salt = $1, password_hash = $2, security_version = $3, updated_at = NOW()
         WHERE account_id = $4;`,
        [salt.toString('base64url'), passwordHash.toString('base64url'), newSecurityVersion, account_id]
      )

      // 2. Revoke all active sessions
      await this.#db.query('DELETE FROM account_sessions WHERE account_id = $1;', [account_id])

      // 3. Invalidate all existing tokens
      await this.#db.query('DELETE FROM account_tokens WHERE account_id = $1;', [account_id])

      // 4. Revoke all paired endpoints under this account
      await this.#db.query(
        `UPDATE endpoint_credentials
         SET revoked = TRUE, revoked_at = NOW()
         WHERE account_id = $1;`,
        [account_id]
      )

      await this.#db.query('COMMIT')
      return { accountId: account_id }
    } catch (err) {
      await this.#db.query('ROLLBACK')
      throw err
    }
  }

  async isVerified(accountId: string): Promise<boolean> {
    const res = await this.#db.query<{ verified: boolean }>(
      'SELECT verified FROM accounts WHERE account_id = $1;',
      [accountId]
    )
    return res.rows[0]?.verified === true
  }
}

export type RelayAccountClock = AccountClock

function normalizeEmail(email: string): string {
  const normalized = email.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(normalized)) throw new TypeError('Valid email address is required.')
  return normalized
}

function assertPassword(password: string): void {
  if (typeof password !== 'string' || password.length < 12) {
    throw new TypeError('Password must contain at least 12 characters.')
  }
}

function derivePassword(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, 32, { N: 16384, r: 8, p: 1 }, (error, derived) => {
      if (error) reject(error)
      else resolve(derived as Buffer)
    })
  })
}

function createToken(): string {
  return randomBytes(32).toString('base64url')
}
