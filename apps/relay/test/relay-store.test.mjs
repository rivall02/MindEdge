import assert from 'node:assert/strict'
import test from 'node:test'
import {
  InMemoryRelayStore,
  RelayPolicyError,
  RelayReplayError,
  RelayValidationError,
} from '../dist/index.js'

class TestClock {
  constructor(value) { this.value = new Date(value) }
  now() { return new Date(this.value) }
  advance(milliseconds) { this.value = new Date(this.value.getTime() + milliseconds) }
}

const baseTime = '2026-11-30T04:30:00.000Z'

function envelope(overrides = {}) {
  return {
    contract_kind: 'encrypted_envelope',
    protocol_version: '1.0',
    message_id: 'message_01',
    sender_endpoint_id: 'device_laptop',
    recipient_endpoint_id: 'pwa_phone',
    message_type_class: 'report',
    created_at: baseTime,
    expires_at: '2026-12-07T04:30:00.000Z',
    sequence_or_nonce: 'AAECAwQFBgcICQoLDA0ODw',
    ciphertext: 'opaque-ciphertext',
    authentication_data: 'opaque-authentication-data',
    ...overrides,
  }
}

test('stores and routes opaque ciphertext only to its recipient', () => {
  const store = new InMemoryRelayStore(new TestClock(baseTime))
  store.put(envelope())
  assert.equal(store.listForRecipient('pwa_phone').length, 1)
  assert.equal(store.listForRecipient('different_phone').length, 0)
  assert.equal(store.listForRecipient('pwa_phone')[0].ciphertext, 'opaque-ciphertext')
})

test('rejects plaintext and unknown fields', () => {
  const store = new InMemoryRelayStore(new TestClock(baseTime))
  assert.throws(() => store.put({ ...envelope(), plaintext: 'secret report' }), RelayValidationError)
})

test('rejects replayed message identifiers', () => {
  const store = new InMemoryRelayStore(new TestClock(baseTime))
  store.put(envelope())
  assert.throws(() => store.put(envelope()), RelayReplayError)
})

test('enforces seven-day report retention and shorter command expiry', () => {
  const store = new InMemoryRelayStore(new TestClock(baseTime))
  assert.throws(
    () => store.put(envelope({ expires_at: '2026-12-07T04:30:00.001Z' })),
    RelayPolicyError,
  )
  assert.throws(
    () => store.put(envelope({ message_type_class: 'instruction', expires_at: '2026-11-30T04:46:00.000Z' })),
    RelayPolicyError,
  )
})

test('purges expired ciphertext and allows recipient deletion', () => {
  const clock = new TestClock(baseTime)
  const store = new InMemoryRelayStore(clock)
  store.put(envelope({ expires_at: '2026-11-30T04:31:00.000Z' }))
  assert.equal(store.deleteForRecipient('wrong_recipient', 'message_01'), false)
  clock.advance(60_001)
  assert.equal(store.purgeExpired(), 1)
  assert.equal(store.size, 0)
})
