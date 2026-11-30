import { randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto'
const sessionLifetimeMs = 12 * 60 * 60 * 1000
const verificationLifetimeMs = 30 * 60 * 1000
const recoveryLifetimeMs = 15 * 60 * 1000

export interface AccountClock { now(): Date }
const systemClock: AccountClock = { now: () => new Date() }

interface AccountRecord {
  accountId: string
  email: string
  passwordSalt: Buffer
  passwordHash: Buffer
  verified: boolean
  securityVersion: number
}

export interface ExpiringToken { accountId: string; expiresAt: number; securityVersion: number }

export class AccountService {
  readonly #accountsByEmail = new Map<string, AccountRecord>()
  readonly #verificationTokens = new Map<string, ExpiringToken>()
  readonly #recoveryTokens = new Map<string, ExpiringToken>()
  readonly #sessions = new Map<string, ExpiringToken>()
  readonly #clock: AccountClock
  readonly #onSecurityReset: (accountId: string) => void
  readonly #onChange: (state: AccountServiceState) => void

  constructor(
    clock: AccountClock = systemClock,
    onSecurityReset: (accountId: string) => void = () => undefined,
    initial?: AccountServiceState,
    onChange: (state: AccountServiceState) => void = () => undefined,
  ) {
    this.#clock = clock
    this.#onSecurityReset = onSecurityReset
    this.#onChange = onChange
    for (const account of initial?.accounts ?? []) this.#accountsByEmail.set(account.email, {
      ...account,
      passwordSalt: Buffer.from(account.passwordSalt, 'base64url'),
      passwordHash: Buffer.from(account.passwordHash, 'base64url'),
    })
    for (const [token, value] of initial?.verificationTokens ?? []) this.#verificationTokens.set(token, value)
    for (const [token, value] of initial?.recoveryTokens ?? []) this.#recoveryTokens.set(token, value)
    for (const [token, value] of initial?.sessions ?? []) this.#sessions.set(token, value)
  }

  async register(email: string, password: string): Promise<{ accountId: string; verificationToken: string }> {
    const normalizedEmail = normalizeEmail(email)
    assertPassword(password)
    if (this.#accountsByEmail.has(normalizedEmail)) throw new AccountConflictError()

    const salt = randomBytes(16)
    const passwordHash = await derivePassword(password, salt)
    const account: AccountRecord = {
      accountId: `account_${randomUUID().replaceAll('-', '')}`,
      email: normalizedEmail,
      passwordSalt: salt,
      passwordHash,
      verified: false,
      securityVersion: 1,
    }
    this.#accountsByEmail.set(normalizedEmail, account)

    const verificationToken = createToken()
    this.#verificationTokens.set(verificationToken, {
      accountId: account.accountId,
      expiresAt: this.#clock.now().getTime() + verificationLifetimeMs,
      securityVersion: account.securityVersion,
    })
    this.#changed()
    return { accountId: account.accountId, verificationToken }
  }

  verifyEmail(token: string): void {
    const record = this.#consumeToken(this.#verificationTokens, token)
    const account = this.#findById(record.accountId)
    account.verified = true
    this.#changed()
  }

  async login(email: string, password: string): Promise<{ accountId: string; sessionToken: string; expiresAt: string }> {
    const account = this.#accountsByEmail.get(normalizeEmail(email))
    if (!account) throw new AuthenticationError()
    const attempted = await derivePassword(password, account.passwordSalt)
    if (!timingSafeEqual(attempted, account.passwordHash)) throw new AuthenticationError()
    if (!account.verified) throw new EmailNotVerifiedError()

    const sessionToken = createToken()
    const expiresAt = this.#clock.now().getTime() + sessionLifetimeMs
    this.#sessions.set(sessionToken, { accountId: account.accountId, expiresAt, securityVersion: account.securityVersion })
    this.#changed()
    return { accountId: account.accountId, sessionToken, expiresAt: new Date(expiresAt).toISOString() }
  }

  authenticateSession(sessionToken: string): string | null {
    const session = this.#sessions.get(sessionToken)
    if (!session || session.expiresAt <= this.#clock.now().getTime()) {
      if (session) this.#sessions.delete(sessionToken)
      if (session) this.#changed()
      return null
    }
    const account = this.#findById(session.accountId)
    return session.securityVersion === account.securityVersion ? account.accountId : null
  }

  requestRecovery(email: string): string | null {
    const account = this.#accountsByEmail.get(normalizeEmail(email))
    if (!account) return null
    const token = createToken()
    this.#recoveryTokens.set(token, {
      accountId: account.accountId,
      expiresAt: this.#clock.now().getTime() + recoveryLifetimeMs,
      securityVersion: account.securityVersion,
    })
    this.#changed()
    return token
  }

  async recoverAccount(token: string, newPassword: string): Promise<string> {
    assertPassword(newPassword)
    const recovery = this.#consumeToken(this.#recoveryTokens, token)
    const account = this.#findById(recovery.accountId)
    const salt = randomBytes(16)
    account.passwordSalt = salt
    account.passwordHash = await derivePassword(newPassword, salt)
    account.securityVersion++
    for (const [sessionToken, session] of this.#sessions) {
      if (session.accountId === account.accountId) this.#sessions.delete(sessionToken)
    }
    this.#onSecurityReset(account.accountId)
    this.#changed()
    return account.accountId
  }

  #consumeToken(tokens: Map<string, ExpiringToken>, token: string): ExpiringToken {
    const record = tokens.get(token)
    tokens.delete(token)
    this.#changed()
    if (!record || record.expiresAt <= this.#clock.now().getTime()) throw new AuthenticationError()
    const account = this.#findById(record.accountId)
    if (record.securityVersion !== account.securityVersion) throw new AuthenticationError()
    return record
  }

  #findById(accountId: string): AccountRecord {
    const account = [...this.#accountsByEmail.values()].find((item) => item.accountId === accountId)
    if (!account) throw new AuthenticationError()
    return account
  }

  exportState(): AccountServiceState {
    return {
      accounts: [...this.#accountsByEmail.values()].map((account) => ({
        accountId: account.accountId,
        email: account.email,
        passwordSalt: account.passwordSalt.toString('base64url'),
        passwordHash: account.passwordHash.toString('base64url'),
        verified: account.verified,
        securityVersion: account.securityVersion,
      })),
      verificationTokens: [...this.#verificationTokens],
      recoveryTokens: [...this.#recoveryTokens],
      sessions: [...this.#sessions],
    }
  }

  #changed(): void { this.#onChange(this.exportState()) }
}

export interface AccountServiceState {
  accounts: Array<{
    accountId: string; email: string; passwordSalt: string; passwordHash: string; verified: boolean; securityVersion: number
  }>
  verificationTokens: Array<[string, ExpiringToken]>
  recoveryTokens: Array<[string, ExpiringToken]>
  sessions: Array<[string, ExpiringToken]>
}

function normalizeEmail(value: string): string {
  const email = value.trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) || email.length > 254) throw new TypeError('A valid email is required.')
  return email
}

function assertPassword(value: string): void {
  if (value.length < 12 || value.length > 256) throw new TypeError('Password must contain between 12 and 256 characters.')
}

function createToken(): string { return randomBytes(32).toString('base64url') }

function derivePassword(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCallback(password, salt, 32, { N: 16_384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (error, key) => {
      if (error) reject(error)
      else resolve(Buffer.from(key))
    })
  })
}

export class AuthenticationError extends Error {}
export class EmailNotVerifiedError extends Error {}
export class AccountConflictError extends Error {}
