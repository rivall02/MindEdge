import assert from 'node:assert/strict'
import test from 'node:test'
import {
  decryptEnvelope,
  encryptEnvelope,
  EnvelopeDecryptionError,
  derivePairingEnvelopeKey,
  generateEnvelopeKey,
  generatePairingKeyPair,
  generateRecoveryKey,
  parseRecoveryKey,
} from '../dist/index.js'

const route = {
  sender_endpoint_id: 'device_laptop',
  recipient_endpoint_id: 'pwa_phone',
  message_type_class: 'report',
  created_at: '2026-11-30T04:30:00.000Z',
  expires_at: '2026-12-07T04:30:00.000Z',
}

test('round-trips JSON while keeping plaintext out of the envelope', async () => {
  const key = generateEnvelopeKey()
  const payload = { current_work: 'Secret project task', tests: '18/18' }
  const envelope = await encryptEnvelope(payload, route, key)
  assert.equal(JSON.stringify(envelope).includes('Secret project task'), false)
  assert.deepEqual(await decryptEnvelope(envelope, key), payload)
})

test('rejects routing metadata tampering', async () => {
  const key = generateEnvelopeKey()
  const envelope = await encryptEnvelope({ safe: true }, route, key)
  await assert.rejects(
    decryptEnvelope({ ...envelope, recipient_endpoint_id: 'attacker_phone' }, key),
    EnvelopeDecryptionError,
  )
  await assert.rejects(
    decryptEnvelope({ ...envelope, message_id: 'message_replayed_under_new_id' }, key),
    EnvelopeDecryptionError,
  )
})

test('rejects ciphertext tampering and a wrong key', async () => {
  const key = generateEnvelopeKey()
  const envelope = await encryptEnvelope({ safe: true }, route, key)
  const bytes = Buffer.from(envelope.ciphertext, 'base64url')
  bytes[0] ^= 1
  const tampered = { ...envelope, ciphertext: bytes.toString('base64url') }
  await assert.rejects(decryptEnvelope(tampered, key), EnvelopeDecryptionError)
  await assert.rejects(decryptEnvelope(envelope, generateEnvelopeKey()), EnvelopeDecryptionError)
})

test('requires an AES-256 key', async () => {
  await assert.rejects(encryptEnvelope({}, route, new Uint8Array(16)), TypeError)
})

test('derives the same pairing key without exporting either private key', async () => {
  const device = await generatePairingKeyPair()
  const client = await generatePairingKeyPair()
  const context = {
    pairingId: 'pairing_01',
    deviceEndpointId: 'device_laptop',
    clientEndpointId: 'client_phone',
  }
  const [deviceKey, clientKey] = await Promise.all([
    derivePairingEnvelopeKey(device.privateKey, client.publicKey, context),
    derivePairingEnvelopeKey(client.privateKey, device.publicKey, context),
  ])
  assert.deepEqual(deviceKey, clientKey)
  const wrongContextKey = await derivePairingEnvelopeKey(
    client.privateKey,
    device.publicKey,
    { ...context, clientEndpointId: 'client_attacker' },
  )
  assert.notDeepEqual(wrongContextKey, clientKey)
  assert.equal(device.privateKey.extractable, false)
  assert.equal(client.privateKey.extractable, false)
})

test('exports a checksum-protected recovery key and rejects typing errors', async () => {
  const { rawKey, recoveryCode } = await generateRecoveryKey()
  assert.deepEqual(await parseRecoveryKey(recoveryCode), rawKey)
  const changed = recoveryCode.slice(0, -1) + (recoveryCode.endsWith('A') ? 'B' : 'A')
  await assert.rejects(parseRecoveryKey(changed), /checksum/i)
  await assert.rejects(parseRecoveryKey('not-a-recovery-key'), /format/i)
})
