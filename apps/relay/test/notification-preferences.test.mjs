import assert from 'node:assert/strict'
import test from 'node:test'
import { once } from 'node:events'
import { AccountService, createRelayServer, EndpointAuthenticator, InMemoryRelayStore,
  LocalNotificationPreferenceStore, TelegramNotificationSink, WhatsAppTemplateNotificationSink } from '../dist/index.js'

const senderToken = 'sender_token_0123456789abcdef'
const recipientToken = 'recipient_token_0123456789abcdef'

test('account consent defaults off, selects one available channel, survives local reload, and can be disabled', async () => {
  let saved
  const preferences = new LocalNotificationPreferenceStore(undefined, (state) => { saved = state })
  assert.equal(await preferences.get('account_owner'), null)
  await preferences.set('account_owner', 'telegram')
  assert.equal(await new LocalNotificationPreferenceStore(saved).get('account_owner'), 'telegram')
  await preferences.set('account_owner', null)
  assert.equal(await new LocalNotificationPreferenceStore(saved).get('account_owner'), null)
})

test('only an authenticated owner can enable an available channel; delivery stops after opt-out', async () => {
  const auth = new EndpointAuthenticator()
  const accounts = new AccountService()
  const owner = await accounts.register('owner@example.com', 'a-strong-password-123')
  await accounts.verifyEmail(owner.verificationToken)
  const session = await accounts.login('owner@example.com', 'a-strong-password-123')
  const other = await accounts.register('other@example.com', 'a-strong-password-456')
  await accounts.verifyEmail(other.verificationToken)
  const otherSession = await accounts.login('other@example.com', 'a-strong-password-456')
  auth.register('device_laptop', senderToken, owner.accountId)
  auth.register('pwa_phone', recipientToken, owner.accountId)
  const preferences = new LocalNotificationPreferenceStore()
  const events = []
  const server = createRelayServer({
    store: new InMemoryRelayStore({ now: () => new Date('2026-11-30T04:30:00.000Z') }),
    authenticator: auth, accounts, allowedOrigin: 'https://app.mindedge.local',
    notificationAccountId: owner.accountId, notificationPreferences: preferences,
    notificationProviders: { telegram: { notify(trigger) { events.push(trigger) } } },
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}`
  const preference = (method, token, channel) => fetch(`${base}/v1/notification-preference`, {
    method, headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    ...(method === 'PUT' ? { body: JSON.stringify({ channel }) } : {}),
  })
  const attention = (body) => fetch(`${base}/v1/attention`, {
    method: 'POST', headers: { authorization: `Bearer ${senderToken}` },
    ...(body === undefined ? {} : { body }),
  })
  try {
    const preflight = await fetch(`${base}/v1/notification-preference`, { method: 'OPTIONS' })
    assert.match(preflight.headers.get('access-control-allow-methods') ?? '', /PUT/u)
    assert.equal((await preference('GET', otherSession.sessionToken)).status, 200)
    const initial = await preference('GET', session.sessionToken)
    assert.deepEqual(await initial.json(), { channel: null, available_channels: ['telegram'] })
    assert.equal((await attention()).status, 202)
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(events.length, 0)
    assert.equal((await preference('PUT', otherSession.sessionToken, 'telegram')).status, 422)
    assert.equal((await preference('PUT', session.sessionToken, 'whatsapp')).status, 422)
    assert.equal((await preference('PUT', session.sessionToken, 'telegram')).status, 200)
    assert.equal((await attention('project details')).status, 400)
    assert.equal((await attention()).status, 202)
    await new Promise((resolve) => setImmediate(resolve))
    assert.deepEqual(events, [{ endpointId: 'device_laptop', kind: 'attention_required' }])
    assert.equal((await attention()).status, 202)
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(events.length, 1)
    assert.equal((await preference('PUT', session.sessionToken, null)).status, 200)
    assert.equal((await attention()).status, 202)
    await new Promise((resolve) => setImmediate(resolve))
    assert.equal(events.length, 1)
  } finally { server.close(); await once(server, 'close') }
})

test('notification provider retries transient network and HTTP failures', async () => {
  let attempts = 0
  const sink = new TelegramNotificationSink('test-bot-token', '1234', async () => {
    attempts++
    if (attempts === 1) throw new Error('Temporary network failure')
    return new Response('{}', { status: attempts === 2 ? 503 : 200 })
  })
  await sink.notify({ endpointId: 'pwa_phone', kind: 'attention_required' })
  assert.equal(attempts, 3)
})

test('Telegram adapter sends only the fixed generic trigger', async () => {
  const requests = []
  const sink = new TelegramNotificationSink('test-bot-token', '1234', async (url, init) => {
    requests.push({ url, body: JSON.parse(init.body) })
    return new Response('{}', { status: 200 })
  })
  await sink.notify({ endpointId: 'secret_project', kind: 'attention_required' })
  assert.equal(requests[0].url, 'https://api.telegram.org/bottest-bot-token/sendMessage')
  assert.deepEqual(requests[0].body, { chat_id: '1234', text: 'A MindEdge project needs attention. Open MindEdge to review it securely.' })
  assert.equal(JSON.stringify(requests).includes('secret_project'), false)
})

test('WhatsApp adapter sends only a configured generic template reference', async () => {
  const requests = []
  const sink = new WhatsAppTemplateNotificationSink('test-access-token', 'phone-id', '15551234567',
    'mindedge_attention', 'en_US', 'v27.0', async (url, init) => {
      requests.push({ url, body: JSON.parse(init.body), authorization: init.headers.authorization })
      return new Response('{}', { status: 200 })
    })
  await sink.notify({ endpointId: 'secret_project', kind: 'attention_required' })
  assert.equal(requests[0].url, 'https://graph.facebook.com/v27.0/phone-id/messages')
  assert.equal(requests[0].authorization, 'Bearer test-access-token')
  assert.deepEqual(requests[0].body, { messaging_product: 'whatsapp', to: '15551234567', type: 'template',
    template: { name: 'mindedge_attention', language: { code: 'en_US' } } })
  assert.equal(JSON.stringify(requests).includes('secret_project'), false)
})
