import { createHash, timingSafeEqual } from 'node:crypto'
import type { DatabaseClient } from './db.js'

export class PostgresAuthenticatorStore {
  readonly #db: DatabaseClient

  constructor(db: DatabaseClient) {
    this.#db = db
  }

  async register(endpointId: string, token: string, accountId?: string): Promise<void> {
    if (!endpointId || token.length < 24) {
      throw new TypeError('Endpoint identity and a token of at least 24 characters are required.')
    }
    const tokenHash = hashToken(token).toString('base64url')
    await this.#db.query(
      `INSERT INTO endpoint_credentials (endpoint_id, token_hash, account_id, revoked, created_at)
       VALUES ($1, $2, $3, FALSE, NOW())
       ON CONFLICT (endpoint_id) DO UPDATE
       SET token_hash = EXCLUDED.token_hash, account_id = EXCLUDED.account_id, revoked = FALSE, revoked_at = NULL;`,
      [endpointId, tokenHash, accountId ?? null]
    )
  }

  async authenticate(authorization: string | undefined): Promise<string | null> {
    const match = authorization?.match(/^Bearer ([A-Za-z0-9._~-]+)$/u)
    if (!match) return null
    const presented = hashToken(match[1])

    const res = await this.#db.query<{ endpoint_id: string; token_hash: string }>(
      'SELECT endpoint_id, token_hash FROM endpoint_credentials WHERE revoked = FALSE;'
    )

    for (const row of res.rows) {
      const stored = Buffer.from(row.token_hash, 'base64url')
      if (presented.length === stored.length && timingSafeEqual(presented, stored)) {
        return row.endpoint_id
      }
    }
    return null
  }

  async revokeAccount(accountId: string): Promise<number> {
    const res = await this.#db.query(
      'UPDATE endpoint_credentials SET revoked = TRUE, revoked_at = NOW() WHERE account_id = $1 AND revoked = FALSE;',
      [accountId]
    )
    return res.rowCount ?? 0
  }

  async revokeEndpoint(endpointId: string): Promise<boolean> {
    const result = await this.#db.query(
      'UPDATE endpoint_credentials SET revoked = TRUE, revoked_at = NOW() WHERE endpoint_id = $1 AND revoked = FALSE;',
      [endpointId]
    )
    return (result.rowCount ?? 0) > 0
  }

  async accountForEndpoint(endpointId: string): Promise<string | null> {
    const res = await this.#db.query<{ account_id: string | null }>(
      'SELECT account_id FROM endpoint_credentials WHERE endpoint_id = $1 AND revoked = FALSE;',
      [endpointId]
    )
    return res.rows[0]?.account_id ?? null
  }
}

function hashToken(token: string): Buffer {
  return createHash('sha256').update(token, 'utf8').digest()
}
