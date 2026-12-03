// Client-side encryption for memory at rest. Standard Web Crypto primitives only.
import type { MemoryRecord } from './memory.js'

export const minimumPassphraseLength = 12
const iterations = 600_000

export interface SealedVault {
  version: 1
  revision: number
  kdf: { name: 'PBKDF2-SHA-256'; iterations: number; salt: string }
  iv: string
  ciphertext: string
}

export interface VaultKey {
  key: CryptoKey
  salt: string
  iterations: number
  owner: string
}

export class VaultError extends Error {
  constructor(readonly code: 'weak_passphrase' | 'wrong_passphrase' | 'unsupported', message: string) {
    super(message)
  }
}

export async function createVaultKey(passphrase: string, owner: string): Promise<VaultKey> {
  if (passphrase.length < minimumPassphraseLength) throw new VaultError('weak_passphrase', 'Passphrase must contain at least 12 characters.')
  const salt = toBase64(globalThis.crypto.getRandomValues(new Uint8Array(16)))
  return { key: await derive(passphrase, salt, iterations), salt, iterations, owner }
}

export async function sealVault(vaultKey: VaultKey, records: readonly MemoryRecord[], revision: number): Promise<SealedVault> {
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12))
  const ciphertext = await globalThis.crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: associatedData(vaultKey.owner, revision) },
    vaultKey.key,
    new TextEncoder().encode(JSON.stringify(records)),
  )
  return {
    version: 1,
    revision,
    kdf: { name: 'PBKDF2-SHA-256', iterations: vaultKey.iterations, salt: vaultKey.salt },
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext)),
  }
}

export async function openVault(passphrase: string, owner: string, sealed: SealedVault): Promise<{ vaultKey: VaultKey; records: MemoryRecord[] }> {
  // Stored parameters are not trusted: a lowered or absurd work factor is refused.
  if (sealed.version !== 1 || sealed.kdf.name !== 'PBKDF2-SHA-256' || sealed.kdf.iterations !== iterations) {
    throw new VaultError('unsupported', 'This memory vault format is not supported.')
  }
  const key = await derive(passphrase, sealed.kdf.salt, sealed.kdf.iterations)
  try {
    const plaintext = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: fromBase64(sealed.iv), additionalData: associatedData(owner, sealed.revision) },
      key,
      fromBase64(sealed.ciphertext),
    )
    return {
      vaultKey: { key, salt: sealed.kdf.salt, iterations: sealed.kdf.iterations, owner },
      records: JSON.parse(new TextDecoder().decode(plaintext)) as MemoryRecord[],
    }
  } catch {
    throw new VaultError('wrong_passphrase', 'The passphrase is wrong or the vault was altered.')
  }
}

async function derive(passphrase: string, salt: string, rounds: number): Promise<CryptoKey> {
  const material = await globalThis.crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase.normalize('NFKC')), 'PBKDF2', false, ['deriveKey'])
  return globalThis.crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromBase64(salt), iterations: rounds },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

/** Binds ciphertext to its account and revision. */
function associatedData(owner: string, revision: number): Uint8Array<ArrayBuffer> {
  return new Uint8Array(new TextEncoder().encode(`mindedge-memory:1:${owner}:${revision}`))
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function fromBase64(value: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(value), (character) => character.charCodeAt(0))
}
