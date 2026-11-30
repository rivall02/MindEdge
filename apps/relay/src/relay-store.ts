import type { EncryptedEnvelope } from '@mindedge/contracts'
import { EnvelopeValidator, RelayValidationError } from './envelope-validator.js'

const reportRetentionMs = 7 * 24 * 60 * 60 * 1000
const commandRetentionMs = 15 * 60 * 1000
const receiptRetentionMs = 24 * 60 * 60 * 1000
const maximumClockSkewMs = 5 * 60 * 1000

export interface RelayClock {
  now(): Date
}

const systemClock: RelayClock = { now: () => new Date() }

export interface RelayStore {
  put(value: unknown): EncryptedEnvelope
  listForRecipient(recipientEndpointId: string): EncryptedEnvelope[]
  deleteForRecipient(recipientEndpointId: string, messageId: string): boolean
  purgeExpired(): number
  readonly size: number
}

export class InMemoryRelayStore implements RelayStore {
  readonly #messages = new Map<string, EncryptedEnvelope>()
  readonly #clock: RelayClock
  readonly #validator: EnvelopeValidator

  constructor(clock: RelayClock = systemClock, validator = new EnvelopeValidator()) {
    this.#clock = clock
    this.#validator = validator
  }

  put(value: unknown): EncryptedEnvelope {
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
    if (this.#messages.has(envelope.message_id)) {
      throw new RelayReplayError(envelope.message_id)
    }

    this.#messages.set(envelope.message_id, envelope)
    return structuredClone(envelope)
  }

  listForRecipient(recipientEndpointId: string): EncryptedEnvelope[] {
    this.purgeExpired()
    return [...this.#messages.values()]
      .filter((message) => message.recipient_endpoint_id === recipientEndpointId)
      .sort((left, right) => left.created_at.localeCompare(right.created_at))
      .map((message) => structuredClone(message))
  }

  deleteForRecipient(recipientEndpointId: string, messageId: string): boolean {
    const message = this.#messages.get(messageId)
    if (!message || message.recipient_endpoint_id !== recipientEndpointId) return false
    return this.#messages.delete(messageId)
  }

  purgeExpired(): number {
    const now = this.#clock.now().getTime()
    let removed = 0
    for (const [messageId, message] of this.#messages) {
      if (Date.parse(message.expires_at) <= now) {
        this.#messages.delete(messageId)
        removed++
      }
    }
    return removed
  }

  get size(): number {
    return this.#messages.size
  }

  snapshot(): EncryptedEnvelope[] {
    this.purgeExpired()
    return [...this.#messages.values()].map((message) => structuredClone(message))
  }
}

function retentionFor(messageType: EncryptedEnvelope['message_type_class']): number {
  if (messageType === 'instruction' || messageType === 'approval') return commandRetentionMs
  if (messageType === 'receipt') return receiptRetentionMs
  return reportRetentionMs
}

export class RelayPolicyError extends Error {}
export class RelayReplayError extends Error {
  constructor(readonly messageId: string) {
    super(`Duplicate message identifier rejected: ${messageId}`)
  }
}

export { RelayValidationError }
