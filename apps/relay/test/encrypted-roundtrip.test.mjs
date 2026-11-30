import assert from 'node:assert/strict'
import test from 'node:test'
import { decryptEnvelope, encryptEnvelope, generateEnvelopeKey } from '@mindedge/crypto'
import { InMemoryRelayStore } from '../dist/index.js'

test('connector report crosses the relay as ciphertext and decrypts only at the client', async () => {
  const now = '2026-11-30T04:30:00.000Z'
  const clock = { now: () => new Date(now) }
  const key = generateEnvelopeKey()
  const report = {
    contract_kind: 'report',
    protocol_version: '1.0',
    report_id: 'report_vertical_slice',
    current_work: 'Implement encrypted vertical slice',
  }
  const envelope = await encryptEnvelope(report, {
    sender_endpoint_id: 'device_laptop',
    recipient_endpoint_id: 'pwa_phone',
    message_type_class: 'report',
    created_at: now,
    expires_at: '2026-12-07T04:30:00.000Z',
  }, key)

  const relay = new InMemoryRelayStore(clock)
  relay.put(envelope)
  const relayView = relay.listForRecipient('pwa_phone')
  assert.equal(relayView.length, 1)
  assert.equal(JSON.stringify(relayView).includes('Implement encrypted vertical slice'), false)
  assert.deepEqual(await decryptEnvelope(relayView[0], key), report)
})
