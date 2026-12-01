/**
 * AuditLog — records security-relevant events without storing sensitive content.
 *
 * Rules:
 * - NEVER record passwords, tokens, raw keys, or plaintext payloads.
 * - client_ip should be anonymised/truncated (e.g. last-octet zeroed) in production.
 * - details must contain only non-sensitive supplementary fields.
 */

export interface AuditEvent {
  event_type: AuditEventType
  actor_type: 'account' | 'endpoint' | 'ip' | 'system'
  actor_id?: string      // account_id, endpoint_id, or anonymised IP — no PII
  client_ip?: string     // anonymised; e.g. "192.168.1.0" (last octet zeroed)
  details?: Record<string, unknown>  // e.g. { path, reason } — no secrets
}

export type AuditEventType =
  | 'account_registered'
  | 'email_verified'
  | 'login_success'
  | 'login_failed'
  | 'recovery_requested'
  | 'recovery_completed'
  | 'recovery_history_accessed'
  | 'pairing_initiated'
  | 'pairing_confirmed'
  | 'pairing_device_confirmed'
  | 'pairing_client_completed'
  | 'endpoint_revoked'
  | 'rate_limit_hit'
  | 'auth_failed'
  | 'control_action'
  | 'wake_requested'
  | 'email_delivery_attempt'
  | 'email_delivery_retry'
  | 'email_delivery_sent'
  | 'email_delivery_failed'
  | 'email_delivery_delivered'
  | 'email_delivery_delayed'
  | 'email_delivery_bounced'

export interface AuditLog {
  record(event: AuditEvent): void | Promise<void>
}

/** No-op audit log — used in development / tests that don't care about audit events. */
export class NullAuditLog implements AuditLog {
  record(_event: AuditEvent): void { /* intentionally empty */ }
}

/** In-memory audit log — for unit tests that want to assert on events. */
export class InMemoryAuditLog implements AuditLog {
  readonly events: AuditEvent[] = []
  record(event: AuditEvent): void { this.events.push(event) }
}
