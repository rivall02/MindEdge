import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import test from 'node:test'
import { PersistentRelayStore } from '../dist/index.js'

test('ciphertext queue survives restart without persisting plaintext fields', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'mindedge-relay-'))
  const path = join(directory, 'queue.json')
  const clock = { now: () => new Date('2026-11-30T04:30:00.000Z') }
  const envelope = {
    contract_kind: 'encrypted_envelope', protocol_version: '1.0', message_id: 'message_persistent_01',
    sender_endpoint_id: 'device_laptop', recipient_endpoint_id: 'pwa_phone', message_type_class: 'report',
    created_at: '2026-11-30T04:30:00.000Z', expires_at: '2026-12-07T04:30:00.000Z',
    sequence_or_nonce: 'AAECAwQFBgcICQoLDA0ODw', ciphertext: 'opaque-ciphertext', authentication_data: 'opaque-auth',
  }
  try {
    new PersistentRelayStore(path, clock).put(envelope)
    assert.equal(new PersistentRelayStore(path, clock).listForRecipient('pwa_phone').length, 1)
    const disk = await readFile(path, 'utf8')
    assert.equal(disk.includes('current_work'), false)
    assert.equal(disk.includes('opaque-ciphertext'), true)
  } finally { await rm(directory, { recursive: true, force: true }) }
})
