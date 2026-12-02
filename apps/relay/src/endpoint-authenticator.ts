import { createHash, timingSafeEqual } from 'node:crypto'

export class EndpointAuthenticator {
  readonly #records = new Map<string, EndpointAuthRecord>()
  readonly #onChange: (state: EndpointAuthState) => void

  constructor(initial?: EndpointAuthState, onChange: (state: EndpointAuthState) => void = () => undefined) {
    this.#onChange = onChange
    for (const record of initial?.records ?? []) {
      this.#records.set(record.endpointId, { tokenHash: Buffer.from(record.tokenHash, 'base64url'), accountId: record.accountId })
    }
  }

  register(endpointId: string, token: string, accountId?: string): void {
    if (!endpointId || token.length < 24) throw new TypeError('Endpoint identity and a token of at least 24 characters are required.')
    this.#records.set(endpointId, { tokenHash: hashToken(token), accountId })
    this.#changed()
  }

  authenticate(authorization: string | undefined): string | null {
    const match = authorization?.match(/^Bearer ([A-Za-z0-9._~-]+)$/u)
    if (!match) return null
    const presented = hashToken(match[1])

    for (const [endpointId, record] of this.#records) {
      if (presented.length === record.tokenHash.length && timingSafeEqual(presented, record.tokenHash)) return endpointId
    }
    return null
  }

  revokeAccount(accountId: string): number {
    let revoked = 0
    for (const [endpointId, record] of this.#records) {
      if (record.accountId === accountId) {
        this.#records.delete(endpointId)
        revoked++
      }
    }
    if (revoked) this.#changed()
    return revoked
  }

  revokeEndpoint(endpointId: string): boolean {
    const removed = this.#records.delete(endpointId)
    if (removed) this.#changed()
    return removed
  }

  accountForEndpoint(endpointId: string): string | null {
    return this.#records.get(endpointId)?.accountId ?? null
  }

  exportState(): EndpointAuthState {
    return { records: [...this.#records].map(([endpointId, record]) => ({
      endpointId, tokenHash: record.tokenHash.toString('base64url'), accountId: record.accountId,
    })) }
  }

  #changed(): void { this.#onChange(this.exportState()) }
}

export interface EndpointAuthState {
  records: Array<{ endpointId: string; tokenHash: string; accountId?: string }>
}

interface EndpointAuthRecord { tokenHash: Buffer; accountId?: string }

function hashToken(token: string): Buffer {
  return createHash('sha256').update(token, 'utf8').digest()
}
