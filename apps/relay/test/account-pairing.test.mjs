import assert from 'node:assert/strict'
import test from 'node:test'
import {
  AccountService,
  AuthenticationError,
  EmailNotVerifiedError,
  EndpointAuthenticator,
  PairingError,
  PairingPendingError,
  PairingService,
} from '../dist/index.js'

class TestClock {
  constructor(value) { this.value = new Date(value) }
  now() { return new Date(this.value) }
  advance(milliseconds) { this.value = new Date(this.value.getTime() + milliseconds) }
}

test('requires email verification and revokes sessions and endpoints after recovery', async () => {
  const clock = new TestClock('2026-11-30T04:30:00Z')
  const endpointAuth = new EndpointAuthenticator()
  const accounts = new AccountService(clock, (accountId) => endpointAuth.revokeAccount(accountId))
  const registered = await accounts.register('Rhys@Example.com', 'a-strong-password-123')
  await assert.rejects(accounts.login('rhys@example.com', 'a-strong-password-123'), EmailNotVerifiedError)
  accounts.verifyEmail(registered.verificationToken)
  assert.throws(() => accounts.verifyEmail(registered.verificationToken), AuthenticationError)

  const session = await accounts.login('rhys@example.com', 'a-strong-password-123')
  assert.equal(accounts.authenticateSession(session.sessionToken), registered.accountId)
  endpointAuth.register('device_old', 'old_endpoint_token_0123456789', registered.accountId)
  assert.equal(endpointAuth.authenticate('Bearer old_endpoint_token_0123456789'), 'device_old')
  const recoveryToken = accounts.requestRecovery('rhys@example.com')
  await accounts.recoverAccount(recoveryToken, 'a-new-strong-password-456')
  assert.equal(accounts.authenticateSession(session.sessionToken), null)
  assert.equal(endpointAuth.authenticate('Bearer old_endpoint_token_0123456789'), null)
})

test('requires both PWA claim and device confirmation and rejects QR replay', async () => {
  const clock = new TestClock('2026-11-30T04:30:00Z')
  const endpointAuth = new EndpointAuthenticator()
  const pairing = new PairingService(endpointAuth, clock)
  const devicePublicKey = 'A'.repeat(120)
  const clientPublicKey = 'B'.repeat(120)
  const challenge = pairing.start('device_laptop', 'Rhys Laptop', devicePublicKey)
  await assert.rejects(pairing.confirmOnDevice(challenge.pairingId, challenge.secret), PairingError)
  const claim = pairing.claim('account_rhys', challenge.pairingId, challenge.secret, clientPublicKey)
  assert.throws(() => pairing.completeForClient('account_rhys', challenge.pairingId), PairingPendingError)
  const deviceCompletion = await pairing.confirmOnDevice(challenge.pairingId, challenge.secret)
  const clientCompletion = pairing.completeForClient('account_rhys', challenge.pairingId)
  assert.equal(endpointAuth.authenticate(`Bearer ${deviceCompletion.deviceToken}`), 'device_laptop')
  assert.equal(endpointAuth.authenticate(`Bearer ${clientCompletion.clientToken}`), clientCompletion.clientEndpointId)
  assert.equal(deviceCompletion.clientEndpointId, claim.clientEndpointId)
  assert.equal(deviceCompletion.clientPublicKey, clientPublicKey)
  assert.equal(clientCompletion.devicePublicKey, devicePublicKey)
  await assert.rejects(pairing.confirmOnDevice(challenge.pairingId, challenge.secret), PairingError)
  assert.throws(() => pairing.completeForClient('account_rhys', challenge.pairingId), PairingError)
})

test('expires one-time pairing challenges', () => {
  const clock = new TestClock('2026-11-30T04:30:00Z')
  const pairing = new PairingService(new EndpointAuthenticator(), clock)
  const challenge = pairing.start('device_laptop', 'Rhys Laptop', 'A'.repeat(120))
  clock.advance(5 * 60 * 1000 + 1)
  assert.throws(() => pairing.claim('account_rhys', challenge.pairingId, challenge.secret, 'B'.repeat(120)), PairingError)
})

test('account sessions and hashed endpoint authentication survive service restart', async () => {
  const clock = new TestClock('2026-11-30T04:30:00Z')
  let endpointState
  const endpoints = new EndpointAuthenticator(undefined, (state) => { endpointState = state })
  let accountState
  const accounts = new AccountService(clock, () => undefined, undefined, (state) => { accountState = state })
  const registration = await accounts.register('restart@example.com', 'a-strong-password-123')
  accounts.verifyEmail(registration.verificationToken)
  const session = await accounts.login('restart@example.com', 'a-strong-password-123')
  endpoints.register('device_restart', 'endpoint_token_0123456789abcdef', registration.accountId)

  const restartedEndpoints = new EndpointAuthenticator(endpointState)
  const restartedAccounts = new AccountService(clock, () => undefined, accountState)
  assert.equal(restartedAccounts.authenticateSession(session.sessionToken), registration.accountId)
  assert.equal(restartedEndpoints.authenticate('Bearer endpoint_token_0123456789abcdef'), 'device_restart')
  assert.equal(JSON.stringify(endpointState).includes('endpoint_token_0123456789abcdef'), false)
})
