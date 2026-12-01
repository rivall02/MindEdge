import { createHash, randomBytes, randomUUID } from 'node:crypto'
import type { EndpointAuthenticator } from './endpoint-authenticator.js'
import type { PostgresAuthenticatorStore } from './postgres/postgres-authenticator-store.js'

const pairingLifetimeMs = 5 * 60 * 1000

interface PairingRecord {
  pairingId: string
  secretHash: string
  deviceEndpointId: string
  deviceName: string
  devicePublicKey: string
  accountId?: string
  claimedAt?: number
  expiresAt: number
  completed: boolean
  clientEndpointId?: string
  clientPublicKey?: string
  clientToken?: string
  clientDelivered?: boolean
}

export interface PairingClock { now(): Date }
const systemClock: PairingClock = { now: () => new Date() }

export class PairingService {
  readonly #records = new Map<string, PairingRecord>()
  readonly #authenticator: EndpointAuthenticator | PostgresAuthenticatorStore
  readonly #clock: PairingClock

  constructor(authenticator: EndpointAuthenticator | PostgresAuthenticatorStore, clock: PairingClock = systemClock) {
    this.#authenticator = authenticator
    this.#clock = clock
  }

  start(deviceEndpointId: string, deviceName: string, devicePublicKey: string): PairingChallenge {
    if (!deviceEndpointId || !deviceName || !isPublicKey(devicePublicKey)) throw new TypeError('Device endpoint identity, display name, and public key are required.')
    const pairingId = `pairing_${randomUUID().replaceAll('-', '')}`
    const secret = randomBytes(24).toString('base64url')
    const expiresAt = this.#clock.now().getTime() + pairingLifetimeMs
    this.#records.set(pairingId, {
      pairingId,
      secretHash: hashPairingSecret(secret),
      deviceEndpointId,
      deviceName,
      devicePublicKey,
      expiresAt,
      completed: false,
    })
    return { pairingId, secret, deviceEndpointId, deviceName, devicePublicKey, expiresAt: new Date(expiresAt).toISOString() }
  }

  claim(accountId: string, pairingId: string, secret: string, clientPublicKey: string): PairingClaim {
    if (!isPublicKey(clientPublicKey)) throw new TypeError('Client public key is required.')
    const record = this.#getActive(pairingId)
    if (record.secretHash !== hashPairingSecret(secret)) throw new PairingError('Pairing secret is invalid.')
    if (record.accountId) throw new PairingError('Pairing challenge was already claimed.')
    record.accountId = accountId
    record.claimedAt = this.#clock.now().getTime()
    record.clientEndpointId = `client_${randomUUID().replaceAll('-', '')}`
    record.clientPublicKey = clientPublicKey
    return {
      pairingId,
      accountId,
      deviceEndpointId: record.deviceEndpointId,
      deviceName: record.deviceName,
      devicePublicKey: record.devicePublicKey,
      clientEndpointId: record.clientEndpointId,
    }
  }

  async confirmOnDevice(pairingId: string, secret: string): Promise<DevicePairingCompletion> {
    const record = this.#getActive(pairingId)
    if (record.secretHash !== hashPairingSecret(secret)) throw new PairingError('Pairing secret is invalid.')
    if (!record.accountId || !record.claimedAt) throw new PairingError('PWA confirmation is still required.')
    if (record.completed) throw new PairingError('Pairing challenge cannot be reused.')
    const deviceToken = randomBytes(32).toString('base64url')
    const clientToken = randomBytes(32).toString('base64url')
    await this.#authenticator.register(record.deviceEndpointId, deviceToken, record.accountId)
    await this.#authenticator.register(record.clientEndpointId!, clientToken, record.accountId)
    record.clientToken = clientToken
    record.completed = true
    return {
      accountId: record.accountId,
      deviceEndpointId: record.deviceEndpointId,
      deviceToken,
      clientEndpointId: record.clientEndpointId!,
      clientPublicKey: record.clientPublicKey!,
    }
  }

  completeForClient(accountId: string, pairingId: string): ClientPairingCompletion {
    const record = this.#getActive(pairingId)
    if (record.accountId !== accountId) throw new PairingError('Pairing belongs to another account.')
    if (!record.completed || !record.clientEndpointId || !record.clientToken) {
      throw new PairingPendingError('Device confirmation is still required.')
    }
    if (record.clientDelivered) throw new PairingError('Client pairing credentials were already delivered.')
    record.clientDelivered = true
    const completion = {
      accountId,
      deviceEndpointId: record.deviceEndpointId,
      clientEndpointId: record.clientEndpointId,
      clientToken: record.clientToken,
      devicePublicKey: record.devicePublicKey,
    }
    record.clientToken = undefined
    return completion
  }

  #getActive(pairingId: string): PairingRecord {
    const record = this.#records.get(pairingId)
    if (!record || record.expiresAt <= this.#clock.now().getTime()) {
      if (record) this.#records.delete(pairingId)
      throw new PairingError('Pairing challenge is missing or expired.')
    }
    return record
  }
}

function hashPairingSecret(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('base64url')
}

function isPublicKey(value: string): boolean {
  return /^[A-Za-z0-9_-]{80,512}$/u.test(value)
}

export interface PairingChallenge {
  pairingId: string; secret: string; deviceEndpointId: string; deviceName: string; devicePublicKey: string; expiresAt: string
}
export interface PairingClaim { pairingId: string; accountId: string; deviceEndpointId: string; deviceName: string; devicePublicKey: string; clientEndpointId: string }
export interface DevicePairingCompletion { accountId: string; deviceEndpointId: string; deviceToken: string; clientEndpointId: string; clientPublicKey: string }
export interface ClientPairingCompletion { accountId: string; deviceEndpointId: string; clientEndpointId: string; clientToken: string; devicePublicKey: string }
export class PairingError extends Error {}
export class PairingPendingError extends PairingError {}
