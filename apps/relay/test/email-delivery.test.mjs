import assert from 'node:assert/strict'
import { createHmac, randomBytes } from 'node:crypto'
import test from 'node:test'
import {
  ResendTokenDelivery,
  ResendWebhookHandler,
  WebhookVerificationError,
} from '../dist/email-delivery.js'

test('renders one-time links and retries transient Resend failures with one idempotency key', async () => {
  const requests = []
  const observations = []
  const waits = []
  const responses = [
    new Response(JSON.stringify({ name: 'rate_limit_exceeded' }), { status: 429 }),
    new Response(JSON.stringify({ id: 'email_provider_01' }), { status: 200 }),
  ]
  const delivery = new ResendTokenDelivery({
    apiKey: 're_test_only',
    from: 'MindEdge <security@example.com>',
    publicAppUrl: 'https://app.example.com/',
    observer: { record(value) { observations.push(value) } },
    fetchImpl: async (url, init) => { requests.push({ url, init }); return responses.shift() },
    sleep: async (milliseconds) => { waits.push(milliseconds) },
  })

  await delivery.sendVerification('owner@example.com', 'one-time-verification-token')
  assert.equal(requests.length, 2)
  assert.equal(requests[0].url, 'https://api.resend.com/emails')
  assert.equal(requests[0].init.headers['idempotency-key'], requests[1].init.headers['idempotency-key'])
  assert.deepEqual(waits, [250])
  const payload = JSON.parse(requests[0].init.body)
  assert.deepEqual(payload.to, ['owner@example.com'])
  assert.match(payload.text, /https:\/\/app\.example\.com\/\?verify=one-time-verification-token/u)
  assert.equal(payload.text.includes('project'), false)
  assert.deepEqual(observations.map((item) => item.event), ['attempt', 'retry', 'attempt', 'sent'])
})

test('does not retry permanent provider rejection and reports the outage without email or token metadata', async () => {
  const observations = []
  let requests = 0
  const delivery = new ResendTokenDelivery({
    apiKey: 're_test_only',
    from: 'MindEdge <security@example.com>',
    publicAppUrl: 'https://app.example.com/',
    observer: { record(value) { observations.push(value) } },
    fetchImpl: async () => { requests++; return new Response('{}', { status: 422 }) },
    sleep: async () => undefined,
  })
  await assert.rejects(delivery.sendRecovery('owner@example.com', 'one-time-recovery-token'), /status 422/u)
  assert.equal(requests, 1)
  assert.deepEqual(observations.map((item) => item.event), ['attempt', 'failed'])
  assert.equal(observations.at(-1).attempt, 1)
  assert.equal(JSON.stringify(observations).includes('owner@example.com'), false)
  assert.equal(JSON.stringify(observations).includes('one-time-recovery-token'), false)
})

test('verifies fresh Resend/Svix webhook signatures and observes bounce metadata only', async () => {
  const secretBytes = randomBytes(32)
  const secret = `whsec_${secretBytes.toString('base64')}`
  const now = 1_800_000_000_000
  const timestamp = String(Math.floor(now / 1000))
  const messageId = 'msg_webhook_01'
  const payload = Buffer.from(JSON.stringify({
    type: 'email.bounced',
    data: { email_id: 'email_provider_01', to: ['owner@example.com'], tags: { category: 'mindedge_recovery' } },
  }))
  const signature = createHmac('sha256', secretBytes)
    .update(`${messageId}.${timestamp}.`).update(payload).digest('base64')
  const observations = []
  const handler = new ResendWebhookHandler(secret, { record(value) { observations.push(value) } }, () => now)
  await handler.handle(payload, {
    'svix-id': messageId,
    'svix-timestamp': timestamp,
    'svix-signature': `v1,${signature}`,
  })
  assert.deepEqual(observations, [{ event: 'bounced', kind: 'recovery', providerMessageId: 'email_provider_01' }])
  assert.equal(JSON.stringify(observations).includes('owner@example.com'), false)

  await assert.rejects(handler.handle(payload, {
    'svix-id': messageId,
    'svix-timestamp': String(Number(timestamp) - 301),
    'svix-signature': `v1,${signature}`,
  }), WebhookVerificationError)
  await assert.rejects(handler.handle(payload, {
    'svix-id': messageId,
    'svix-timestamp': timestamp,
    'svix-signature': 'v1,Zm9yZ2Vk',
  }), WebhookVerificationError)

  const malformed = Buffer.from('{')
  const malformedSignature = createHmac('sha256', secretBytes)
    .update(`${messageId}.${timestamp}.`).update(malformed).digest('base64')
  await assert.rejects(handler.handle(malformed, {
    'svix-id': messageId,
    'svix-timestamp': timestamp,
    'svix-signature': `v1,${malformedSignature}`,
  }), WebhookVerificationError)
})
