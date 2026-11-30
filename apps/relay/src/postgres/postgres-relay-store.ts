import type { EncryptedEnvelope } from '@mindedge/contracts'
import { EnvelopeValidator } from '../envelope-validator.js'
import { RelayPolicyError, RelayReplayError, type RelayClock } from '../relay-store.js'
import type { DatabaseClient } from './db.js'

const reportRetentionMs = 7 * 24 * 60 * 60 * 1000
const commandRetentionMs = 15 * 60 * 1000
const receiptRetentionMs = 24 * 60 * 60 * 1000
const maximumClockSkewMs = 5 * 60 * 1000

const systemClock: RelayClock = { now: () => new Date() }

export class PostgresRelayStore {
  readonly #db: DatabaseClient
  readonly #clock: RelayClock
  readonly #validator: EnvelopeValidator

  constructor(db: DatabaseClient, clock: RelayClock = systemClock, validator = new EnvelopeValidator()) {
    this.#db = db
    this.#clock = clock
    this.#validator = validator
  }

  async put(value: unknown): Promise<EncryptedEnvelope> {
    this.#validator.assert(value)
    const envelope = structuredClone(value)
    const now = this.#clock.now().getTime()
    const createdAt = Date.parse(envelope.created_at)
    const expiresAt = Date.parse(envelope.expires_at)

    if (createdAt > now + maximumClockSkewMs) {
      throw new RelayPolicyError('Envelope creation time is too far in the future.')
    }
    if (expiresAt <= now || expiresAt <= createdAt) {
      throw new RelayPolicyError('Envelope is expired or has an invalid expiry.')
    }

    const maximumRetention = retentionFor(envelope.message_type_class)
    if (expiresAt - createdAt > maximumRetention) {
      throw new RelayPolicyError('Envelope expiry exceeds its message-class retention limit.')
    }

    try {
      await this.#db.query(
        `INSERT INTO ciphertext_envelopes (
          message_id, contract_kind, protocol_version, sender_endpoint_id, recipient_endpoint_id,
          message_type_class, created_at, expires_at, sequence_or_nonce, ciphertext, authentication_data,
          deleted_by_recipient, stored_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, FALSE, NOW());`,
        [
          envelope.message_id,
          envelope.contract_kind,
          envelope.protocol_version,
          envelope.sender_endpoint_id,
          envelope.recipient_endpoint_id,
          envelope.message_type_class,
          envelope.created_at,
          envelope.expires_at,
          envelope.sequence_or_nonce,
          envelope.ciphertext,
          envelope.authentication_data,
        ]
      )
    } catch (err: any) {
      // PostgreSQL unique_violation code is 23505
      if (err.code === '23505' || err.message?.includes('duplicate key') || err.message?.includes('UNIQUE constraint')) {
        throw new RelayReplayError(envelope.message_id)
      }
      throw err
    }

    return structuredClone(envelope)
  }

  async listForRecipient(recipientEndpointId: string): Promise<EncryptedEnvelope[]> {
    await this.purgeExpired()
    const result = await this.#db.query<any>(
      `SELECT message_id, contract_kind, protocol_version, sender_endpoint_id, recipient_endpoint_id,
              message_type_class, created_at, expires_at, sequence_or_nonce, ciphertext, authentication_data
       FROM ciphertext_envelopes
       WHERE recipient_endpoint_id = $1
         AND deleted_by_recipient = FALSE
         AND expires_at > $2
       ORDER BY created_at ASC;`,
      [recipientEndpointId, this.#clock.now().toISOString()]
    )

    return result.rows.map((row) => ({
      contract_kind: 'encrypted_envelope' as const,
      protocol_version: '1.0' as const,
      message_id: row.message_id,
      sender_endpoint_id: row.sender_endpoint_id,
      recipient_endpoint_id: row.recipient_endpoint_id,
      message_type_class: row.message_type_class,
      created_at: new Date(row.created_at).toISOString(),
      expires_at: new Date(row.expires_at).toISOString(),
      sequence_or_nonce: row.sequence_or_nonce,
      ciphertext: row.ciphertext,
      authentication_data: row.authentication_data,
    }))
  }

  async deleteForRecipient(recipientEndpointId: string, messageId: string): Promise<boolean> {
    const result = await this.#db.query(
      `UPDATE ciphertext_envelopes
       SET deleted_by_recipient = TRUE
       WHERE message_id = $1 AND recipient_endpoint_id = $2 AND deleted_by_recipient = FALSE;`,
      [messageId, recipientEndpointId]
    )
    return (result.rowCount ?? 0) > 0
  }

  async purgeExpired(): Promise<number> {
    const nowIso = this.#clock.now().toISOString()
    const result = await this.#db.query(
      `DELETE FROM ciphertext_envelopes WHERE expires_at <= $1;`,
      [nowIso]
    )
    return result.rowCount ?? 0
  }

  async size(): Promise<number> {
    const nowIso = this.#clock.now().toISOString()
    const result = await this.#db.query<{ count: string }>(
      `SELECT COUNT(*)::text as count FROM ciphertext_envelopes
       WHERE deleted_by_recipient = FALSE AND expires_at > $1;`,
      [nowIso]
    )
    return Number(result.rows[0]?.count ?? 0)
  }
}

function retentionFor(messageType: EncryptedEnvelope['message_type_class']): number {
  if (messageType === 'instruction' || messageType === 'approval') return commandRetentionMs
  if (messageType === 'receipt') return receiptRetentionMs
  return reportRetentionMs
}
