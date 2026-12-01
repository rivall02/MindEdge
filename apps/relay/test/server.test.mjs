import assert from 'node:assert/strict'
import test from 'node:test'
import { once } from 'node:events'
import {
  AccountService,
  createRelayServer,
  EndpointAuthenticator,
  InMemoryRelayStore,
  PairingService,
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

test('completes account verification and distributes pairing credentials to each endpoint', async () => {
  const endpointAuth = new EndpointAuthenticator()
  const accounts = new AccountService(undefined, (accountId) => endpointAuth.revokeAccount(accountId))
  const pairing = new PairingService(endpointAuth)
  const delivered = { verification: null, recovery: null }
  const tokenDelivery = {
    sendVerification: (_email, token) => { delivered.verification = token },
    sendRecovery: (_email, token) => { delivered.recovery = token },
  }

  await withServer(async (baseUrl) => {
    const registration = await fetch(`${baseUrl}/v1/accounts`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'rhys@example.com', password: 'a-strong-password-123' }),
    })
    assert.equal(registration.status, 201)
    assert.ok(delivered.verification)

    const verified = await fetch(`${baseUrl}/v1/accounts/verify`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: delivered.verification }),
    })
    assert.equal(verified.status, 204)

    const login = await fetch(`${baseUrl}/v1/sessions`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'rhys@example.com', password: 'a-strong-password-123' }),
    })
    const session = await login.json()
    assert.equal(login.status, 200)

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

    await fetch(`${baseUrl}/v1/recovery`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'rhys@example.com' }),
    })
    assert.ok(delivered.recovery)
    assert.equal((await fetch(`${baseUrl}/v1/recovery/complete`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ token: delivered.recovery, password: 'a-new-strong-password-456' }),
    })).status, 204)
    assert.equal(endpointAuth.authenticate(`Bearer ${deviceCredentials.deviceToken}`), null)
    assert.equal(endpointAuth.authenticate(`Bearer ${clientCredentials.clientToken}`), null)
  }, { authenticator: endpointAuth, accounts, pairing, tokenDelivery })
})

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
