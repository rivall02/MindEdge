import type { AuditEvent, AuditLog } from '../audit-log.js'
import type { DatabaseClient } from './db.js'

/**
 * PostgresAuditLog — durable, append-only security event log.
 *
 * Security rules enforced here:
 * - details field is validated to exclude known-sensitive keys before persisting.
 * - client_ip is accepted as-is from caller; callers MUST anonymise before passing.
 * - Rows are never updated or deleted (append-only by convention; enforce via DB grants).
 */
export class PostgresAuditLog implements AuditLog {
  readonly #db: DatabaseClient

  constructor(db: DatabaseClient) {
    this.#db = db
  }

  async record(event: AuditEvent): Promise<void> {
    const safeDetails = sanitiseDetails(event.details)
    await this.#db.query(
      `INSERT INTO security_audit_events
         (event_type, actor_type, actor_id, client_ip, details, created_at)
       VALUES ($1, $2, $3, $4, $5, NOW())`,
      [
        event.event_type,
        event.actor_type,
        event.actor_id ?? null,
        event.client_ip ?? null,
        safeDetails ? JSON.stringify(safeDetails) : null,
      ]
    )
  }

  /**
   * Exported static helper so tests can verify sanitisation without a real DB.
   */
  static sanitiseDetails = sanitiseDetails
}

/** Substrings that must not appear in any detail key (case-insensitive). */
const forbiddenSubstrings = [
  'password', 'token', 'secret', 'key', 'private', 'recovery',
  'session', 'bearer', 'credential', 'auth',
]

export function sanitiseDetails(
  details: Record<string, unknown> | undefined
): Record<string, unknown> | null {
  if (!details) return null
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(details)) {
    const keyLower = key.toLowerCase()
    const isForbidden = forbiddenSubstrings.some((f) => keyLower.includes(f))
    if (!isForbidden && typeof value !== 'function') {
      result[key] = value
    }
  }
  return Object.keys(result).length > 0 ? result : null
}
