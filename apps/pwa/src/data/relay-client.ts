import type { ApprovalDecision, EncryptedEnvelope, InstructionRequest, ProjectReport } from '@mindedge/contracts'
import { decryptEnvelope, encryptEnvelope, EnvelopeDecryptionError } from '@mindedge/crypto'
import { ReportCache } from './report-cache'

export interface RelayClientOptions {
  baseUrl: string
  endpointToken: string
  endpointId: string
  deviceEndpointId: string
  envelopeKey: Uint8Array
}

export class RelayClient {
  readonly #baseUrl: string
  readonly #endpointToken: string
  readonly #endpointId: string
  readonly #deviceEndpointId: string
  readonly #envelopeKey: Uint8Array

  constructor(options: RelayClientOptions) {
    this.#baseUrl = options.baseUrl.replace(/\/+$/u, '')
    this.#endpointToken = options.endpointToken
    this.#endpointId = options.endpointId
    this.#deviceEndpointId = options.deviceEndpointId
    this.#envelopeKey = Uint8Array.from(options.envelopeKey)
  }

  async loadReports(signal?: AbortSignal): Promise<ProjectReport[]> {
    const response = await fetch(`${this.#baseUrl}/v1/messages`, {
      headers: { authorization: `Bearer ${this.#endpointToken}` },
      cache: 'no-store',
      signal,
    })
    if (!response.ok) throw RelayClientError.fromStatus(response.status)

    const body = await response.json() as { messages?: unknown }
    if (!Array.isArray(body.messages)) throw new RelayClientError('Relay returned an invalid inbox.', 'invalid_response')

    const reports: ProjectReport[] = []
    const cache = new ReportCache()
    for (const candidate of body.messages) {
      if (!isEnvelope(candidate) || candidate.message_type_class !== 'report') continue
      try {
        const report = await decryptEnvelope<unknown>(candidate, this.#envelopeKey)
        if (!isProjectReport(report)) throw new RelayClientError('A decrypted report has an invalid shape.', 'invalid_report')
        await cache.save(candidate)
        reports.push(report)
      } catch (error) {
        if (error instanceof EnvelopeDecryptionError) {
          throw new RelayClientError('A report failed integrity verification. Re-pair this device before continuing.', 'integrity_failed')
        }
        throw error
      }
    }

    return reports.sort((left, right) => right.generated_at.localeCompare(left.generated_at))
  }

  async loadLatestCachedReport(): Promise<ProjectReport | null> {
    const envelope = await new ReportCache().latestEnvelope()
    if (!envelope) return null
    try {
      const report = await decryptEnvelope<unknown>(envelope, this.#envelopeKey)
      return isProjectReport(report) ? report : null
    } catch { return null }
  }

  async sendInstruction(instruction: InstructionRequest, signal?: AbortSignal): Promise<string> {
    return this.#send(instruction, 'instruction', instruction.expires_at, signal)
  }

  async sendApproval(decision: ApprovalDecision, signal?: AbortSignal): Promise<string> {
    return this.#send(decision, 'approval', decision.expires_at, signal)
  }

  async enrollRecoveryKey(accountId: string, recoveryKeyMaterial: string, signal?: AbortSignal): Promise<string> {
    const createdAt = new Date()
    return this.#send({
      contract_kind: 'recovery_key_enrollment',
      protocol_version: '1.0',
      account_id: accountId,
      device_id: this.#deviceEndpointId,
      recovery_key_material: recoveryKeyMaterial,
      created_at: createdAt.toISOString(),
      expires_at: new Date(createdAt.getTime() + 10 * 60_000).toISOString(),
    }, 'event', new Date(createdAt.getTime() + 10 * 60_000).toISOString(), signal)
  }

  async requestWake(signal?: AbortSignal): Promise<string> {
    const response = await fetch(`${this.#baseUrl}/v1/wake/${encodeURIComponent(this.#deviceEndpointId)}`, {
      method: 'POST', headers: { authorization: `Bearer ${this.#endpointToken}` }, cache: 'no-store', signal,
    })
    if (!response.ok) throw RelayClientError.fromStatus(response.status)
    const body = await response.json() as { outcome?: unknown }
    if (typeof body.outcome !== 'string') throw new RelayClientError('Relay returned an invalid wake outcome.', 'invalid_response')
    return body.outcome
  }

  async #send(payload: unknown, messageType: EncryptedEnvelope['message_type_class'], expiresAt: string, signal?: AbortSignal): Promise<string> {
    const createdAt = new Date().toISOString()
    const envelope = await encryptEnvelope(payload, {
      sender_endpoint_id: this.#endpointId,
      recipient_endpoint_id: this.#deviceEndpointId,
      message_type_class: messageType,
      created_at: createdAt,
      expires_at: expiresAt,
    }, this.#envelopeKey)
    const response = await fetch(`${this.#baseUrl}/v1/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${this.#endpointToken}`, 'content-type': 'application/json' },
      body: JSON.stringify(envelope),
      cache: 'no-store',
      signal,
    })
    if (!response.ok) throw RelayClientError.fromStatus(response.status)
    const body = await response.json() as { message_id?: unknown }
    if (typeof body.message_id !== 'string') throw new RelayClientError('Relay returned an invalid delivery receipt.', 'invalid_response')
    return body.message_id
  }

  async acknowledge(messageId: string, signal?: AbortSignal): Promise<void> {
    const response = await fetch(`${this.#baseUrl}/v1/messages/${encodeURIComponent(messageId)}`, {
      method: 'DELETE',
      headers: { authorization: `Bearer ${this.#endpointToken}` },
      signal,
    })
    if (response.status !== 204 && response.status !== 404) throw RelayClientError.fromStatus(response.status)
  }
}

function isEnvelope(value: unknown): value is EncryptedEnvelope {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return record.contract_kind === 'encrypted_envelope' && record.protocol_version === '1.0' && typeof record.ciphertext === 'string'
}

export function isProjectReport(value: unknown): value is ProjectReport {
  if (typeof value !== 'object' || value === null) return false
  const record = value as Record<string, unknown>
  return record.contract_kind === 'report'
    && record.protocol_version === '1.0'
    && typeof record.report_id === 'string'
    && typeof record.generated_at === 'string'
    && Array.isArray(record.evidence_refs)
}

export class RelayClientError extends Error {
  constructor(message: string, readonly code: string) {
    super(message)
    this.name = 'RelayClientError'
  }

  static fromStatus(status: number): RelayClientError {
    if (status === 401) return new RelayClientError('Your session expired. Sign in again.', 'unauthorized')
    if (status === 403) return new RelayClientError('This endpoint is not allowed to read the inbox.', 'forbidden')
    if (status === 429) return new RelayClientError('Too many requests. Wait briefly, then retry.', 'rate_limited')
    if (status >= 500) return new RelayClientError('The relay is temporarily unavailable. Cached reports remain readable.', 'relay_unavailable')
    return new RelayClientError(`Relay request failed with status ${status}.`, 'request_failed')
  }
}
