import type { EncryptedEnvelope } from '@mindedge/contracts'

const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })

export interface EnvelopeRoute {
  sender_endpoint_id: string
  recipient_endpoint_id: string
  message_type_class: EncryptedEnvelope['message_type_class']
  created_at: string
  expires_at: string
}

export async function encryptEnvelope(
  payload: unknown,
  route: EnvelopeRoute,
  rawKey: Uint8Array,
): Promise<EncryptedEnvelope> {
  assertKey(rawKey)
  const nonce = crypto.getRandomValues(new Uint8Array(12))
  const messageId = `message_${crypto.randomUUID().replaceAll('-', '')}`
  const authenticationData = canonicalAuthenticationData(route, messageId)
  const key = await crypto.subtle.importKey('raw', ownedBuffer(rawKey), 'AES-GCM', false, ['encrypt'])
  const plaintext = encoder.encode(JSON.stringify(payload))
  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: ownedBuffer(nonce), additionalData: ownedBuffer(authenticationData), tagLength: 128 },
    key,
    plaintext,
  )

  return {
    contract_kind: 'encrypted_envelope',
    protocol_version: '1.0',
    message_id: messageId,
    ...route,
    sequence_or_nonce: toBase64Url(nonce),
    ciphertext: toBase64Url(new Uint8Array(encrypted)),
    authentication_data: toBase64Url(authenticationData),
  }
}

export async function decryptEnvelope<T>(
  envelope: EncryptedEnvelope,
  rawKey: Uint8Array,
): Promise<T> {
  assertKey(rawKey)
  const route: EnvelopeRoute = {
    sender_endpoint_id: envelope.sender_endpoint_id,
    recipient_endpoint_id: envelope.recipient_endpoint_id,
    message_type_class: envelope.message_type_class,
    created_at: envelope.created_at,
    expires_at: envelope.expires_at,
  }
  const expectedAuthenticationData = canonicalAuthenticationData(route, envelope.message_id)
  if (!constantTimeEqual(fromBase64Url(envelope.authentication_data), expectedAuthenticationData)) {
    throw new EnvelopeDecryptionError('Envelope routing metadata authentication failed.')
  }

  try {
    const key = await crypto.subtle.importKey('raw', ownedBuffer(rawKey), 'AES-GCM', false, ['decrypt'])
    const decrypted = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: ownedBuffer(fromBase64Url(envelope.sequence_or_nonce)),
        additionalData: ownedBuffer(expectedAuthenticationData),
        tagLength: 128,
      },
      key,
      ownedBuffer(fromBase64Url(envelope.ciphertext)),
    )
    return JSON.parse(decoder.decode(decrypted)) as T
  } catch (error) {
    throw new EnvelopeDecryptionError('Envelope ciphertext authentication failed.', { cause: error })
  }
}

export function generateEnvelopeKey(): Uint8Array {
  return crypto.getRandomValues(new Uint8Array(32))
}

const recoveryPrefix = 'ME-RK1'

export async function generateRecoveryKey(): Promise<{ rawKey: Uint8Array; recoveryCode: string }> {
  const rawKey = generateEnvelopeKey()
  return { rawKey, recoveryCode: await formatRecoveryKey(rawKey) }
}

export async function formatRecoveryKey(rawKey: Uint8Array): Promise<string> {
  assertKey(rawKey)
  const material = toBase64Url(rawKey)
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', ownedBuffer(rawKey)))
  return `${recoveryPrefix}.${material}.${toBase64Url(digest.slice(0, 6))}`
}

export async function parseRecoveryKey(value: string): Promise<Uint8Array> {
  const parts = value.trim().split('.')
  if (parts.length !== 3 || parts[0] !== recoveryPrefix) throw new RecoveryKeyError('Recovery key format is invalid.')
  let rawKey: Uint8Array
  try { rawKey = fromBase64Url(parts[1]) } catch { throw new RecoveryKeyError('Recovery key format is invalid.') }
  if (rawKey.byteLength !== 32) throw new RecoveryKeyError('Recovery key length is invalid.')
  const expected = await formatRecoveryKey(rawKey)
  if (!constantTimeEqual(encoder.encode(expected), encoder.encode(value.trim()))) {
    throw new RecoveryKeyError('Recovery key checksum does not match.')
  }
  return rawKey
}

export function exportRecoveryKeyMaterial(rawKey: Uint8Array): string {
  assertKey(rawKey)
  return toBase64Url(rawKey)
}

export interface PairingKeyPair {
  privateKey: CryptoKey
  publicKey: string
}

export interface PairingKeyContext {
  pairingId: string
  deviceEndpointId: string
  clientEndpointId: string
}

/** Generates an ephemeral, non-exportable ECDH private key and an exportable SPKI public key. */
export async function generatePairingKeyPair(): Promise<PairingKeyPair> {
  const pair = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    ['deriveBits'],
  )
  const publicKey = await crypto.subtle.exportKey('spki', pair.publicKey)
  return { privateKey: pair.privateKey, publicKey: toBase64Url(new Uint8Array(publicKey)) }
}

/** Derives the endpoint AES-256 key. Only public material crosses the relay. */
export async function derivePairingEnvelopeKey(
  privateKey: CryptoKey,
  peerPublicKey: string,
  context: PairingKeyContext,
): Promise<Uint8Array> {
  if (!context.pairingId || !context.deviceEndpointId || !context.clientEndpointId) {
    throw new TypeError('Complete pairing key context is required.')
  }
  const peer = await crypto.subtle.importKey(
    'spki',
    ownedBuffer(fromBase64Url(peerPublicKey)),
    { name: 'ECDH', namedCurve: 'P-256' },
    false,
    [],
  )
  const sharedSecret = await crypto.subtle.deriveBits(
    { name: 'ECDH', public: peer },
    privateKey,
    256,
  )
  const hkdfKey = await crypto.subtle.importKey('raw', sharedSecret, 'HKDF', false, ['deriveBits'])
  const salt = await crypto.subtle.digest('SHA-256', encoder.encode(context.pairingId))
  const info = encoder.encode(JSON.stringify([
    'MindEdge pairing key',
    '1.0',
    context.deviceEndpointId,
    context.clientEndpointId,
  ]))
  const derived = await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    hkdfKey,
    256,
  )
  return new Uint8Array(derived)
}

function canonicalAuthenticationData(route: EnvelopeRoute, messageId: string): Uint8Array {
  return encoder.encode(JSON.stringify([
    '1.0',
    messageId,
    route.sender_endpoint_id,
    route.recipient_endpoint_id,
    route.message_type_class,
    route.created_at,
    route.expires_at,
  ]))
}

function assertKey(key: Uint8Array): void {
  if (key.byteLength !== 32) throw new TypeError('AES-256-GCM key must contain exactly 32 bytes.')
}

function constantTimeEqual(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) return false
  let difference = 0
  for (let index = 0; index < left.length; index++) difference |= left[index] ^ right[index]
  return difference === 0
}

function ownedBuffer(value: Uint8Array): ArrayBuffer {
  return Uint8Array.from(value).buffer
}

function toBase64Url(value: Uint8Array): string {
  let binary = ''
  for (const byte of value) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '')
}

function fromBase64Url(value: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/u.test(value)) throw new EnvelopeDecryptionError('Envelope contains invalid base64url data.')
  const padded = value.replaceAll('-', '+').replaceAll('_', '/') + '='.repeat((4 - value.length % 4) % 4)
  const binary = atob(padded)
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

export class EnvelopeDecryptionError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'EnvelopeDecryptionError'
  }
}

export class RecoveryKeyError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'RecoveryKeyError'
  }
}
