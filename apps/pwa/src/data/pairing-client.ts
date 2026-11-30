import { derivePairingEnvelopeKey, generatePairingKeyPair } from '@mindedge/crypto'
import type { AccountSession } from './account-client'

export interface PairingPayload {
  pairingId: string
  secret: string
}

export interface PairedEndpoint {
  accountId: string
  deviceEndpointId: string
  deviceName: string
  clientEndpointId: string
  clientToken: string
  envelopeKey: Uint8Array
  relayUrl: string
}

export class PairingClient {
  readonly #session: AccountSession

  constructor(session: AccountSession) {
    this.#session = session
  }

  async pair(payload: PairingPayload, signal?: AbortSignal): Promise<PairedEndpoint> {
    const keyPair = await generatePairingKeyPair()
    const claimResponse = await this.#post('/v1/pairing/claim', {
      pairing_id: payload.pairingId,
      secret: payload.secret,
      client_public_key: keyPair.publicKey,
    }, signal)
    if (!claimResponse.ok) throw await PairingClientError.fromResponse(claimResponse)
    const claim = await claimResponse.json() as Record<string, unknown>
    const deviceEndpointId = requireString(claim.deviceEndpointId)
    const deviceName = requireString(claim.deviceName)
    const devicePublicKey = requireString(claim.devicePublicKey)
    const clientEndpointId = requireString(claim.clientEndpointId)

    let completion: Record<string, unknown> | null = null
    for (let attempt = 0; attempt < 150 && !completion; attempt++) {
      await abortableDelay(attempt === 0 ? 0 : 2_000, signal)
      const response = await this.#post('/v1/pairing/client-complete', { pairing_id: payload.pairingId }, signal)
      if (response.status === 409) continue
      if (!response.ok) throw await PairingClientError.fromResponse(response)
      completion = await response.json() as Record<string, unknown>
    }
    if (!completion) throw new PairingClientError('Device confirmation timed out. Start pairing again.', 'confirmation_timeout')

    const completedDeviceId = requireString(completion.deviceEndpointId)
    const completedClientId = requireString(completion.clientEndpointId)
    if (completedDeviceId !== deviceEndpointId || completedClientId !== clientEndpointId) {
      throw new PairingClientError('Pairing identities changed during confirmation.', 'identity_mismatch')
    }
    const envelopeKey = await derivePairingEnvelopeKey(keyPair.privateKey, devicePublicKey, {
      pairingId: payload.pairingId,
      deviceEndpointId,
      clientEndpointId,
    })
    return {
      accountId: this.#session.accountId,
      deviceEndpointId,
      deviceName,
      clientEndpointId,
      clientToken: requireString(completion.clientToken),
      envelopeKey,
      relayUrl: this.#session.relayUrl,
    }
  }

  #post(path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
    return fetch(`${this.#session.relayUrl}${path}`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${this.#session.sessionToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal,
    })
  }
}

export function parsePairingPayload(value: string): PairingPayload {
  const trimmed = value.trim()
  try {
    const url = new URL(trimmed)
    if (url.protocol === 'mindedge:' && url.hostname === 'pair') {
      return validatePayload(url.searchParams.get('id'), url.searchParams.get('secret'))
    }
  } catch { /* JSON fallback */ }

  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>
    return validatePayload(parsed.pairing_id ?? parsed.pairingId, parsed.secret)
  } catch (error) {
    if (error instanceof PairingClientError) throw error
    throw new PairingClientError('This pairing code is not valid. Copy it again from the Windows connector.', 'invalid_pairing_payload')
  }
}

function validatePayload(pairingId: unknown, secret: unknown): PairingPayload {
  if (typeof pairingId !== 'string' || !pairingId.startsWith('pairing_') || typeof secret !== 'string' || secret.length < 24) {
    throw new PairingClientError('This pairing code is incomplete or malformed.', 'invalid_pairing_payload')
  }
  return { pairingId, secret }
}

function requireString(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0) throw new PairingClientError('Relay returned invalid pairing data.', 'invalid_response')
  return value
}

function abortableDelay(milliseconds: number, signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) return Promise.reject(signal.reason)
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, milliseconds)
    signal?.addEventListener('abort', () => { clearTimeout(timer); reject(signal.reason) }, { once: true })
  })
}

export class PairingClientError extends Error {
  constructor(message: string, readonly code: string) {
    super(message)
    this.name = 'PairingClientError'
  }

  static async fromResponse(response: Response): Promise<PairingClientError> {
    const body = await response.json().catch(() => ({})) as { error?: string }
    if (body.error === 'pairing_rejected') return new PairingClientError('Pairing expired or was rejected. Generate a new code on Windows.', body.error)
    if (body.error === 'authentication_failed' || response.status === 401) return new PairingClientError('Your account session expired. Sign in again.', 'unauthorized')
    if (response.status >= 500) return new PairingClientError('The relay is unavailable. Pairing can resume when it is reachable.', 'relay_unavailable')
    return new PairingClientError('Pairing could not be completed.', body.error ?? 'pairing_failed')
  }
}
