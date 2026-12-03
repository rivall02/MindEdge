// Runs the PostgreSQL stores against a real PostgreSQL engine, not a hand-written imitation.
// Default: PGlite (PostgreSQL compiled to WASM, single connection).
// With MINDEDGE_TEST_DATABASE_URL: a disposable database on a real server, including true concurrency.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import {
  createDatabasePool,
  runMigrations,
  PostgresRelayStore,
  PostgresAccountStore,
  PostgresAuthenticatorStore,
  PostgresRateLimiter,
  PostgresAuditLog,
  PostgresNotificationPreferenceStore,
} from '../dist/postgres/index.js'
import { RelayReplayError } from '../dist/relay-store.js'
import { AccountConflictError, AuthenticationError } from '../dist/account-service.js'

const migrations = fileURLToPath(new URL('../migrations/', import.meta.url))
const serverUrl = process.env.MINDEDGE_TEST_DATABASE_URL
const password = 'engine-test-password-123'
let db
let dispose

before(async () => {
  if (serverUrl) {
    const name = `mindedge_test_${randomBytes(6).toString('hex')}`
    const admin = createDatabasePool(serverUrl)
    await admin.query(`CREATE DATABASE ${name}`)
    const url = new URL(serverUrl)
    url.pathname = `/${name}`
    db = createDatabasePool(url.toString())
    dispose = async () => {
      await db.end()
      await admin.query(`DROP DATABASE ${name}`)
      await admin.end()
    }
  } else {
    db = await createEmbeddedPool()
    dispose = () => db.end()
  }
  await runMigrations(db, migrations)
})

after(async () => { await dispose?.() })

test('every migration applies once on a real PostgreSQL engine', async () => {
  assert.deepEqual(await runMigrations(db, migrations), [])
  const applied = await db.query('SELECT version FROM schema_migrations ORDER BY version')
  assert.equal(applied.rows.length, 3)
})

test('envelopes round-trip, reject replay, and purge on expiry', async () => {
  let now = new Date()
  const store = new PostgresRelayStore(db, { now: () => now })
  const envelope = {
    contract_kind: 'encrypted_envelope', protocol_version: '1.0', message_id: 'message_engine_01',
    sender_endpoint_id: 'device_engine', recipient_endpoint_id: 'client_engine', message_type_class: 'report',
    created_at: now.toISOString(), expires_at: new Date(now.getTime() + 60_000).toISOString(),
    sequence_or_nonce: 'AAECAwQFBgcICQoLDA0ODw', ciphertext: 'Y2lwaGVydGV4dA', authentication_data: 'YXV0aGVudGljYXRpb24',
  }
  await store.put(envelope)
  await assert.rejects(() => store.put(envelope), RelayReplayError)
  assert.deepEqual(await store.listForRecipient('client_engine'), [envelope])
  assert.deepEqual(await store.listForRecipient('client_other'), [])
  assert.equal(await store.deleteForRecipient('client_other', envelope.message_id), false)
  now = new Date(now.getTime() + 120_000)
  assert.equal(await store.purgeExpired(), 1)
})

test('recovery revokes every session and endpoint and the token works once', async () => {
  const accounts = new PostgresAccountStore(db)
  const endpoints = new PostgresAuthenticatorStore(db)
  const { accountId, verificationToken } = await accounts.register('recovery@example.test', password)
  await accounts.verifyEmail(verificationToken)
  const { sessionToken } = await accounts.login('recovery@example.test', password)
  const endpointToken = randomBytes(32).toString('base64url')
  await endpoints.register('device_recovery', endpointToken, accountId)
  assert.equal(await endpoints.authenticate(`Bearer ${endpointToken}`), 'device_recovery')

  const recovery = await accounts.requestRecovery('recovery@example.test')
  await accounts.completeRecovery(recovery, 'replacement-password-456')
  assert.equal(await accounts.authenticateSession(sessionToken), null)
  assert.equal(await endpoints.authenticate(`Bearer ${endpointToken}`), null)
  await assert.rejects(() => accounts.completeRecovery(recovery, 'third-password-789012'), AuthenticationError)
})

test('simultaneous registration of one email yields one account and one conflict', async () => {
  const accounts = new PostgresAccountStore(db)
  const results = await Promise.allSettled([
    accounts.register('race@example.test', password),
    accounts.register('race@example.test', password),
  ])
  assert.equal(results.filter((item) => item.status === 'fulfilled').length, 1)
  assert.ok(results.find((item) => item.status === 'rejected').reason instanceof AccountConflictError)
})

test('a recovery token cannot be consumed twice concurrently', async () => {
  const accounts = new PostgresAccountStore(db)
  const { verificationToken } = await accounts.register('double@example.test', password)
  await accounts.verifyEmail(verificationToken)
  const recovery = await accounts.requestRecovery('double@example.test')
  const results = await Promise.allSettled([
    accounts.completeRecovery(recovery, 'first-replacement-password'),
    accounts.completeRecovery(recovery, 'second-replacement-password'),
  ])
  assert.equal(results.filter((item) => item.status === 'fulfilled').length, 1)
})

test('rate limit, audit sanitising, and notification consent persist', async () => {
  const limiter = new PostgresRateLimiter(db)
  const taken = []
  for (let index = 0; index < 3; index += 1) taken.push(await limiter.take('engine:login', 2, 3_600_000))
  assert.deepEqual(taken, [true, true, false])

  await new PostgresAuditLog(db).record({ event_type: 'engine_check', actor_type: 'system', details: { session_token: 'must-not-persist', count: 1 } })
  const audit = await db.query("SELECT details FROM security_audit_events WHERE event_type = 'engine_check'")
  assert.deepEqual(audit.rows[0].details, { count: 1 })

  const accounts = new PostgresAccountStore(db)
  const { accountId } = await accounts.register('consent@example.test', password)
  const preferences = new PostgresNotificationPreferenceStore(db)
  assert.equal(await preferences.get(accountId), null)
  await preferences.set(accountId, 'telegram')
  assert.equal(await preferences.get(accountId), 'telegram')
  await preferences.set(accountId, null)
  assert.equal(await preferences.get(accountId), null)
})

async function createEmbeddedPool() {
  const { PGlite } = await import('@electric-sql/pglite')
  const engine = new PGlite()
  let queue = Promise.resolve()
  const lock = async () => {
    let release
    const previous = queue
    queue = new Promise((resolve) => { release = resolve })
    await previous
    return release
  }
  const run = async (text, values) => {
    // Migrations are multi-statement scripts, which only exec() accepts.
    const result = values ? await engine.query(text, values) : (await engine.exec(text)).at(-1)
    const rows = result?.rows ?? []
    return { rows, rowCount: result?.affectedRows || rows.length }
  }
  return {
    async query(text, values) {
      const release = await lock()
      try { return await run(text, values) } finally { release() }
    },
    async connect() {
      const release = await lock()
      return { query: run, release }
    },
    end: () => engine.close(),
  }
}
