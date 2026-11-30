import type { DatabaseClient } from './db.js'

/**
 * AsyncRateLimiter — durable fixed-window rate limiter backed by PostgreSQL.
 *
 * Uses INSERT ... ON CONFLICT DO UPDATE with an atomic count increment so the
 * window start and count are updated in a single round-trip.
 *
 * Key design:
 * - scope_key is the caller-controlled string (e.g. "login:ip:192.168.1.0")
 * - If the row's window_start is older than windowMs, the window is reset.
 * - Returns true if the request is allowed (count ≤ limit), false if rate-limited.
 *
 * NOTE: This is a best-effort limiter. Under extreme concurrency a small burst
 * over the limit is possible. For a pilot this is acceptable; a strict counter
 * would require SERIALIZABLE isolation or advisory locks.
 */
export class PostgresRateLimiter {
  readonly #db: DatabaseClient

  constructor(db: DatabaseClient) {
    this.#db = db
  }

  async take(scopeKey: string, limit: number, windowMs: number): Promise<boolean> {
    const now = Date.now()
    const windowStart = now - (now % windowMs)  // align to window boundary

    // Upsert: if the row is in the current window, increment; otherwise reset.
    const result = await this.#db.query<{ count: number }>(
      `INSERT INTO rate_limit_windows (scope_key, window_start, count, updated_at)
       VALUES ($1, $2, 1, NOW())
       ON CONFLICT (scope_key) DO UPDATE SET
         count        = CASE
                          WHEN rate_limit_windows.window_start = $2
                          THEN rate_limit_windows.count + 1
                          ELSE 1
                        END,
         window_start = $2,
         updated_at   = NOW()
       RETURNING count`,
      [scopeKey, windowStart]
    )

    const count = result.rows[0]?.count ?? 1
    return count <= limit
  }

  /** Remove stale windows (older than 2× the longest expected window). */
  async purgeStale(maxAgeMs = 30 * 60_000): Promise<number> {
    const cutoff = Date.now() - maxAgeMs
    const result = await this.#db.query(
      'DELETE FROM rate_limit_windows WHERE window_start < $1',
      [cutoff]
    )
    return result.rowCount ?? 0
  }
}
