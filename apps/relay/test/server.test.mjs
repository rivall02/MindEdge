import assert from 'node:assert/strict'
import test from 'node:test'
import { once } from 'node:events'
import { WebSocket } from 'ws'
import {
  AccountService,
  createRelayServer,
  EndpointAuthenticator,
  InMemoryRelayStore,
  LocalNotificationPreferenceStore,
  PairingService,
  ResendTokenDelivery,
} from '../dist/index.js'
import { InMemoryAuditLog } from '../dist/audit-log.js'

const senderToken = 'sender_token_0123456789abcdef'
const recipientToken = 'recipient_token_0123456789abcdef'
const baseTime = '2026-11-30T04:30:00.000Z'

function envelope(overrides = {}) {
  return {
    contract_kind: 'encrypted_envelope', protocol_version: '1.0', message_id: 'message_http_01',
    sender_endpoint_id: 'device_laptop', recipient_endpoint_id: 'pwa_phone', message_type_class: 'report',
    created_at: baseTime, expires_at: '2026-12-07T04:30:00.000Z',
    sequence_or_nonce: 'AAECAwQFBgcICQoLDA0ODw', ciphertext: 'opaque', authentication_data: 'opaque-auth',
    ...overrides,
  }
}

async function withServer(run, extraOptions = {}) {
  const auth = new EndpointAuthenticator()
  auth.register('device_laptop', senderToken)
  auth.register('pwa_phone', recipientToken)
  const store = new InMemoryRelayStore({ now: () => new Date(baseTime) })
  const server = createRelayServer({ store, authenticator: auth, allowedOrigin: 'https://app.mindedge.local', ...extraOptions })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { port } = server.address()
  try { await run(`http://127.0.0.1:${port}`) } finally { server.close(); await once(server, 'close') }
}

test('authenticates sender, routes to recipient, and supports recipient deletion', async () => {
  await withServer(async (baseUrl) => {
    const posted = await fetch(`${baseUrl}/v1/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${senderToken}`, 'content-type': 'application/json' },
      body: JSON.stringify(envelope()),
    })
    assert.equal(posted.status, 202)

    const inbox = await fetch(`${baseUrl}/v1/messages`, { headers: { authorization: `Bearer ${recipientToken}` } })
    assert.equal(inbox.status, 200)
    assert.equal((await inbox.json()).messages.length, 1)

    const deleted = await fetch(`${baseUrl}/v1/messages/message_http_01`, {
      method: 'DELETE', headers: { authorization: `Bearer ${recipientToken}` },
    })
    assert.equal(deleted.status, 204)
  })
})

test('stalled notification delivery cannot block an attention receipt', { timeout: 3_000 }, async () => {
  const auth = new EndpointAuthenticator()
  auth.register('device_laptop', senderToken, 'account_owner')
  auth.register('pwa_phone', recipientToken, 'account_owner')
  const preferences = new LocalNotificationPreferenceStore()
  await preferences.set('account_owner', 'telegram')
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/v1/attention`, {
      method: 'POST',
      headers: { authorization: `Bearer ${senderToken}` },
    })
    assert.equal(response.status, 202)
    const control = await fetch(`${baseUrl}/v1/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${senderToken}`, 'content-type': 'application/json' },
      body: JSON.stringify(envelope({ message_id: 'message_approval_01', message_type_class: 'approval', expires_at: '2026-11-30T04:40:00.000Z' })),
    })
    assert.equal(control.status, 202)
  }, { authenticator: auth, notificationAccountId: 'account_owner', notificationPreferences: preferences,
    notificationProviders: { telegram: { notify: () => new Promise(() => {}) } } })
})

test('revokes only endpoints in the authenticated account', async () => {
  const auth = new EndpointAuthenticator()
  auth.register('device_laptop', senderToken, 'account_one')
  auth.register('pwa_phone', recipientToken, 'account_one')
  auth.register('another_account', 'other_token_0123456789abcdef', 'account_two')
  await withServer(async (baseUrl) => {
    const ticketResponse = await fetch(`${baseUrl}/v1/realtime-ticket`, {
      method: 'POST',
      headers: { authorization: `Bearer ${recipientToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ cursor: 'empty' }),
    })
    assert.equal(ticketResponse.status, 201)
    const { ticket } = await ticketResponse.json()
    const socket = new WebSocket(`${baseUrl.replace('http:', 'ws:')}/v1/realtime?ticket=${encodeURIComponent(ticket)}`)
    await nextSocketMessage(socket)
    const closed = once(socket, 'close')
    const request = (endpointId) => fetch(`${baseUrl}/v1/endpoints/revoke`, {
      method: 'POST', headers: { authorization: `Bearer ${senderToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ endpoint_id: endpointId }),
    })
    assert.equal((await request('another_account')).status, 403)
    assert.equal((await request('pwa_phone')).status, 204)
    const [code] = await closed
    assert.equal(code, 1008)
    assert.equal(auth.authenticate(`Bearer ${recipientToken}`), null)
    assert.equal((await request('device_laptop')).status, 204)
    assert.equal(auth.authenticate(`Bearer ${senderToken}`), null)
  }, { authenticator: auth })
})

test('authenticates realtime availability, reconciles cursors, and keeps HTTP inbox fallback', { timeout: 5_000 }, async () => {
  await withServer(async (baseUrl) => {
    const initialInbox = await fetch(`${baseUrl}/v1/messages`, {
      headers: { authorization: `Bearer ${recipientToken}` },
    })
    const initial = await initialInbox.json()
    assert.equal(initial.cursor, 'empty')

    const ticketResponse = await fetch(`${baseUrl}/v1/realtime-ticket`, {
      method: 'POST',
      headers: { authorization: `Bearer ${recipientToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ cursor: initial.cursor }),
    })
    assert.equal(ticketResponse.status, 201)
    const { ticket } = await ticketResponse.json()
    const socket = new WebSocket(`${baseUrl.replace('http:', 'ws:')}/v1/realtime?ticket=${encodeURIComponent(ticket)}`)
    const connected = await nextSocketMessage(socket)
    assert.deepEqual(connected, { type: 'connected', cursor: 'empty', reconcile_required: false })

    const availability = nextSocketMessage(socket)
    const posted = await fetch(`${baseUrl}/v1/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${senderToken}`, 'content-type': 'application/json' },
      body: JSON.stringify(envelope({ message_id: 'message_realtime_01' })),
    })
    assert.equal(posted.status, 202)
    const available = await availability
    assert.equal(available.type, 'envelope_available')
    assert.notEqual(available.cursor, initial.cursor)

    const fallback = await fetch(`${baseUrl}/v1/messages`, {
      headers: { authorization: `Bearer ${recipientToken}` },
    })
    const fallbackBody = await fallback.json()
    assert.equal(fallbackBody.messages.length, 1)
    assert.equal(fallbackBody.cursor, available.cursor)
    socket.close()
    await once(socket, 'close')

    const reconnectTicket = await fetch(`${baseUrl}/v1/realtime-ticket`, {
      method: 'POST',
      headers: { authorization: `Bearer ${recipientToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ cursor: initial.cursor }),
    })
    const reconnectBody = await reconnectTicket.json()
    const reconnect = new WebSocket(`${baseUrl.replace('http:', 'ws:')}/v1/realtime?ticket=${encodeURIComponent(reconnectBody.ticket)}`)
    assert.equal((await nextSocketMessage(reconnect)).reconcile_required, true)
    reconnect.close()
    await once(reconnect, 'close')
  })
})

function nextSocketMessage(socket) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => { cleanup(); reject(new Error('Timed out waiting for realtime message.')) }, 2_000)
    const onMessage = (data) => { cleanup(); resolve(JSON.parse(data.toString())) }
    const onError = (error) => { cleanup(); reject(error) }
    const cleanup = () => { clearTimeout(timeout); socket.off('message', onMessage); socket.off('error', onError) }
    socket.once('message', onMessage)
    socket.once('error', onError)
  })
}

test('applies endpoint quota and audits encrypted control metadata', async () => {
  const audit = new InMemoryAuditLog()
  const scopes = []
  const limiter = { async take(scope) { scopes.push(scope); return true } }
  await withServer(async (baseUrl) => {
    const response = await fetch(`${baseUrl}/v1/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${senderToken}`, 'content-type': 'application/json' },
      body: JSON.stringify(envelope({ message_id: 'message_control_01', message_type_class: 'instruction', expires_at: '2026-11-30T04:40:00.000Z' })),
    })
    assert.equal(response.status, 202)
    assert.ok(scopes.includes('endpoint:device_laptop'))
    assert.deepEqual(audit.events.filter((event) => event.event_type === 'control_action').map((event) => event.details),
      [{ message_class: 'instruction', recipient_endpoint_id: 'pwa_phone' }])
  }, { auditLog: audit, rateLimiter: limiter })
})

test('completes provider-backed verification, recovery revocation, and re-pairing', async () => {
  const endpointAuth = new EndpointAuthenticator()
  const accounts = new AccountService(undefined, (accountId) => endpointAuth.revokeAccount(accountId))
  const pairing = new PairingService(endpointAuth)
  const notificationPreferences = new LocalNotificationPreferenceStore()
  const delivered = []
  const tokenDelivery = new ResendTokenDelivery({
    apiKey: 're_test',
    from: 'MindEdge <security@example.com>',
    publicAppUrl: 'https://app.mindedge.example',
    fetchImpl: async (_url, init) => {
      delivered.push(JSON.parse(init.body))
      return new Response(JSON.stringify({ id: `email_${delivered.length}` }), { status: 200 })
    },
  })

  await withServer(async (baseUrl) => {
    const registration = await fetch(`${baseUrl}/v1/accounts`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'rhys@example.com', password: 'a-strong-password-123' }),
    })
    assert.equal(registration.status, 201)
    const verificationToken = tokenFromDeliveredEmail(delivered.at(-1), 'verify')

    const verified = await fetch(`${baseUrl}/v1/accounts/verify`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: verificationToken }),
    })
    assert.equal(verified.status, 204)

    const login = await fetch(`${baseUrl}/v1/sessions`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'rhys@example.com', password: 'a-strong-password-123' }),
    })
    const session = await login.json()
    assert.equal(login.status, 200)
    await notificationPreferences.set(session.account_id, 'telegram')

    const started = await fetch(`${baseUrl}/v1/pairing/start`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ device_endpoint_id: 'device_new', device_name: 'Rhys Laptop', device_public_key: 'A'.repeat(120) }),
    })
    const challenge = await started.json()

    assert.equal((await fetch(`${baseUrl}/v1/pairing/claim`, {
      method: 'POST', headers: { authorization: `Bearer ${session.session_token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ pairing_id: challenge.pairingId, secret: challenge.secret, client_public_key: 'B'.repeat(120) }),
    })).status, 200)

    const deviceResponse = await fetch(`${baseUrl}/v1/pairing/device-confirm`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ pairing_id: challenge.pairingId, secret: challenge.secret }),
    })
    const deviceCredentials = await deviceResponse.json()
    assert.equal(typeof deviceCredentials.deviceToken, 'string')
    assert.equal(deviceCredentials.clientToken, undefined)

    const clientResponse = await fetch(`${baseUrl}/v1/pairing/client-complete`, {
      method: 'POST', headers: { authorization: `Bearer ${session.session_token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ pairing_id: challenge.pairingId }),
    })
    const clientCredentials = await clientResponse.json()
    assert.equal(typeof clientCredentials.clientToken, 'string')
    assert.equal(clientCredentials.deviceToken, undefined)

    const realtimeTicket = await fetch(`${baseUrl}/v1/realtime-ticket`, {
      method: 'POST', headers: { authorization: `Bearer ${clientCredentials.clientToken}`, 'content-type': 'application/json' },
      body: JSON.stringify({ cursor: 'empty' }),
    })
    assert.equal(realtimeTicket.status, 201)
    const { ticket: activeTicket } = await realtimeTicket.json()
    const realtimeSocket = new WebSocket(`${baseUrl.replace('http:', 'ws:')}/v1/realtime?ticket=${encodeURIComponent(activeTicket)}`)
    await nextSocketMessage(realtimeSocket)
    const socketClosed = once(realtimeSocket, 'close')

    await fetch(`${baseUrl}/v1/recovery`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'rhys@example.com' }),
    })
    const recoveryToken = tokenFromDeliveredEmail(delivered.at(-1), 'recovery')
    assert.equal((await fetch(`${baseUrl}/v1/recovery/complete`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: recoveryToken, password: 'a-new-strong-password-456' }),
    })).status, 204)
    assert.equal((await socketClosed)[0], 1008)
    assert.equal(await notificationPreferences.get(session.account_id), null)
    assert.equal(endpointAuth.authenticate(`Bearer ${deviceCredentials.deviceToken}`), null)
    assert.equal(endpointAuth.authenticate(`Bearer ${clientCredentials.clientToken}`), null)

    const newLogin = await fetch(`${baseUrl}/v1/sessions`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'rhys@example.com', password: 'a-new-strong-password-456' }),
    })
    const newSession = await newLogin.json()
    assert.equal(newLogin.status, 200)
    const restarted = await fetch(`${baseUrl}/v1/pairing/start`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ device_endpoint_id: 'device_repaired', device_name: 'Rhys Laptop', device_public_key: 'C'.repeat(120) }),
    })
    const newChallenge = await restarted.json()
    assert.equal((await fetch(`${baseUrl}/v1/pairing/claim`, {
      method: 'POST', headers: { authorization: `Bearer ${newSession.session_token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ pairing_id: newChallenge.pairingId, secret: newChallenge.secret, client_public_key: 'D'.repeat(120) }),
    })).status, 200)
  }, { authenticator: endpointAuth, accounts, pairing, tokenDelivery, notificationPreferences })
})

function tokenFromDeliveredEmail(email, parameter) {
  assert.ok(email?.text)
  const link = email.text.match(/https:\/\/\S+/)?.[0]
  assert.ok(link)
  const token = new URL(link).searchParams.get(parameter)
  assert.ok(token)
  return token
}

test('rejects missing authentication and sender impersonation', async () => {
  await withServer(async (baseUrl) => {
    assert.equal((await fetch(`${baseUrl}/v1/messages`)).status, 401)
    const response = await fetch(`${baseUrl}/v1/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${recipientToken}`, 'content-type': 'application/json' },
      body: JSON.stringify(envelope()),
    })
    assert.equal(response.status, 403)
  })
})

test('keeps recovery history encrypted and restricts it to the account session', async () => {
  const endpointAuth = new EndpointAuthenticator()
  const accounts = new AccountService(undefined, (accountId) => endpointAuth.revokeAccount(accountId))
  const registered = await accounts.register('history@example.com', 'a-strong-password-123')
  await accounts.verifyEmail(registered.verificationToken)
  const session = await accounts.login('history@example.com', 'a-strong-password-123')
  endpointAuth.register('device_history', senderToken, registered.accountId)
  const recoveryEnvelope = envelope({
    message_id: 'message_recovery_01',
    sender_endpoint_id: 'device_history',
    recipient_endpoint_id: `recovery_${registered.accountId}`,
  })

  await withServer(async (baseUrl) => {
    const posted = await fetch(`${baseUrl}/v1/messages`, {
      method: 'POST',
      headers: { authorization: `Bearer ${senderToken}`, 'content-type': 'application/json' },
      body: JSON.stringify(recoveryEnvelope),
    })
    assert.equal(posted.status, 202)
    assert.equal((await fetch(`${baseUrl}/v1/recovery/history`)).status, 401)

    const history = await fetch(`${baseUrl}/v1/recovery/history`, {
      headers: { authorization: `Bearer ${session.sessionToken}` },
    })
    assert.equal(history.status, 200)
    const body = await history.json()
    assert.equal(body.messages.length, 1)
    assert.equal(JSON.stringify(body).includes('Secret project task'), false)
  }, { authenticator: endpointAuth, accounts })
})

test('returns the same recovery response for known and unknown email addresses', async () => {
  const accounts = new AccountService()
  const registration = await accounts.register('known@example.com', 'a-strong-password-123')
  await accounts.verifyEmail(registration.verificationToken)
  const delivered = []
  const tokenDelivery = { sendVerification() {}, sendRecovery(_email, token) { delivered.push(token) } }
  await withServer(async (baseUrl) => {
    const request = (email) => fetch(`${baseUrl}/v1/recovery`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email }),
    })
    const known = await request('known@example.com')
    const unknown = await request('unknown@example.com')
    assert.equal(known.status, 202)
    assert.equal(unknown.status, 202)
    assert.deepEqual(await known.json(), await unknown.json())
    assert.equal(delivered.length, 1)
  }, { accounts, tokenDelivery })
})
