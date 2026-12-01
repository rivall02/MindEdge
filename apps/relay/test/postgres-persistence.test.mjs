import test from 'node:test'
import assert from 'node:assert/strict'
import { join } from 'node:path'
import {
  runMigrations,
  PostgresRelayStore,
  PostgresAccountStore,
  PostgresAuthenticatorStore,
  withTransaction,
} from '../dist/postgres/index.js'
import { RelayPolicyError, RelayReplayError, RelayValidationError } from '../dist/relay-store.js'
import { AuthenticationError, EmailNotVerifiedError } from '../dist/account-service.js'

// In-memory DatabaseClient that simulates PostgreSQL transactional behavior & constraints
class MockPostgresDatabase {
  tables = new Map()
  #inTransaction = false
  #transactionSnapshot = null

  constructor() {
    this.#reset()
  }

  async connect() { return { query: (text, values) => this.query(text, values), release() {} } }

  #reset() {
    this.tables = new Map([
      ['schema_migrations', []],
      ['accounts', []],
      ['account_sessions', []],
      ['account_tokens', []],
      ['endpoint_credentials', []],
      ['pairing_challenges', []],
      ['ciphertext_envelopes', []],
      ['security_audit_events', []],
    ])
  }

  async query(text, values = []) {
    const trimmed = text.trim()

    if (trimmed === 'BEGIN') {
      this.#inTransaction = true
      this.#transactionSnapshot = new Map(
        [...this.tables.entries()].map(([k, v]) => [k, structuredClone(v)])
      )
      return { rows: [], rowCount: 0 }
    }
    if (trimmed === 'COMMIT') {
      this.#inTransaction = false
      this.#transactionSnapshot = null
      return { rows: [], rowCount: 0 }
    }
    if (trimmed === 'ROLLBACK') {
      if (this.#transactionSnapshot) {
        this.tables = this.#transactionSnapshot
      }
      this.#inTransaction = false
      this.#transactionSnapshot = null
      return { rows: [], rowCount: 0 }
    }

    // DDL / Comments
    if (trimmed.startsWith('--') || trimmed.startsWith('CREATE') || trimmed.includes('CREATE TABLE') || trimmed.includes('CREATE INDEX')) {
      return { rows: [], rowCount: 0 }
    }

    // SCHEMA_MIGRATIONS
    if (trimmed.includes('SELECT version FROM schema_migrations')) {
      const rows = this.tables.get('schema_migrations').map((r) => ({ version: r.version }))
      return { rows, rowCount: rows.length }
    }
    if (trimmed.startsWith('INSERT INTO schema_migrations')) {
      const version = values[0]
      this.tables.get('schema_migrations').push({ version, applied_at: new Date() })
      return { rows: [], rowCount: 1 }
    }

    // CIPHERTEXT_ENVELOPES
    if (trimmed.startsWith('INSERT INTO ciphertext_envelopes')) {
      const [
        message_id, contract_kind, protocol_version, sender_endpoint_id, recipient_endpoint_id,
        message_type_class, created_at, expires_at, sequence_or_nonce, ciphertext, authentication_data,
      ] = values

      const table = this.tables.get('ciphertext_envelopes')
      if (table.some((r) => r.message_id === message_id)) {
        const error = new Error('duplicate key value violates unique constraint "ciphertext_envelopes_pkey"')
        error.code = '23505'
        throw error
      }

      table.push({
        message_id, contract_kind, protocol_version, sender_endpoint_id, recipient_endpoint_id,
        message_type_class, created_at, expires_at, sequence_or_nonce, ciphertext, authentication_data,
        deleted_by_recipient: false, stored_at: new Date(),
      })
      return { rows: [], rowCount: 1 }
    }

    if (trimmed.includes('FROM ciphertext_envelopes') && trimmed.includes('WHERE recipient_endpoint_id = $1')) {
      const [recipient_id, nowIso] = values
      const now = new Date(nowIso).getTime()
      const rows = this.tables.get('ciphertext_envelopes').filter(
        (r) => r.recipient_endpoint_id === recipient_id &&
               !r.deleted_by_recipient &&
               new Date(r.expires_at).getTime() > now
      )
      return { rows, rowCount: rows.length }
    }

    if (trimmed.startsWith('UPDATE ciphertext_envelopes') && trimmed.includes('SET deleted_by_recipient = TRUE')) {
      const [message_id, recipient_id] = values
      const table = this.tables.get('ciphertext_envelopes')
      let count = 0
      for (const row of table) {
        if (row.message_id === message_id && row.recipient_endpoint_id === recipient_id && !row.deleted_by_recipient) {
          row.deleted_by_recipient = true
          count++
        }
      }
      return { rows: [], rowCount: count }
    }

    if (trimmed.startsWith('DELETE FROM ciphertext_envelopes WHERE expires_at <=')) {
      const [nowIso] = values
      const now = new Date(nowIso).getTime()
      const table = this.tables.get('ciphertext_envelopes')
      const initial = table.length
      this.tables.set('ciphertext_envelopes', table.filter((r) => new Date(r.expires_at).getTime() > now))
      return { rows: [], rowCount: initial - this.tables.get('ciphertext_envelopes').length }
    }

    if (trimmed.includes('COUNT(*)::text as count FROM ciphertext_envelopes')) {
      const [nowIso] = values
      const now = new Date(nowIso).getTime()
      const count = this.tables.get('ciphertext_envelopes').filter(
        (r) => !r.deleted_by_recipient && new Date(r.expires_at).getTime() > now
      ).length
      return { rows: [{ count: String(count) }], rowCount: 1 }
    }

    // ACCOUNTS
    if (trimmed.startsWith('SELECT account_id, security_version FROM accounts WHERE email = $1;')) {
      const email = values[0]
      const rows = this.tables.get('accounts').filter((r) => r.email === email).map((r) => ({ account_id: r.account_id, security_version: r.security_version }))
      return { rows, rowCount: rows.length }
    }

    if (trimmed.startsWith('SELECT account_id FROM accounts WHERE email = $1;')) {
      const email = values[0]
      const rows = this.tables.get('accounts').filter((r) => r.email === email)
      return { rows, rowCount: rows.length }
    }

    if (trimmed.startsWith('INSERT INTO accounts')) {
      const [account_id, email, password_salt, password_hash] = values
      const table = this.tables.get('accounts')
      if (table.some((r) => r.email === email)) {
        const error = new Error('duplicate key email')
        error.code = '23505'
        throw error
      }
      table.push({
        account_id, email, password_salt, password_hash,
        verified: false, security_version: 1, created_at: new Date(),
      })
      return { rows: [], rowCount: 1 }
    }

    if (trimmed.startsWith('SELECT account_id, password_salt, password_hash, verified, security_version FROM accounts WHERE email = $1;')) {
      const email = values[0]
      const rows = this.tables.get('accounts').filter((r) => r.email === email)
      return { rows, rowCount: rows.length }
    }

    if (trimmed.startsWith('SELECT security_version FROM accounts WHERE account_id = $1;')) {
      const account_id = values[0]
      const rows = this.tables.get('accounts').filter((r) => r.account_id === account_id).map((r) => ({ security_version: r.security_version }))
      return { rows, rowCount: rows.length }
    }

    if (trimmed.startsWith('SELECT verified FROM accounts WHERE account_id = $1;')) {
      const account_id = values[0]
      const rows = this.tables.get('accounts').filter((r) => r.account_id === account_id).map((r) => ({ verified: r.verified }))
      return { rows, rowCount: rows.length }
    }

    if (trimmed.startsWith('UPDATE accounts SET verified = TRUE')) {
      const account_id = values[0]
      const acc = this.tables.get('accounts').find((r) => r.account_id === account_id)
      if (acc) acc.verified = true
      return { rows: [], rowCount: acc ? 1 : 0 }
    }

    if (trimmed.startsWith('UPDATE accounts') && trimmed.includes('SET password_salt = $1')) {
      const [password_salt, password_hash, security_version, account_id] = values
      const acc = this.tables.get('accounts').find((r) => r.account_id === account_id)
      if (acc) {
        acc.password_salt = password_salt
        acc.password_hash = password_hash
        acc.security_version = security_version
      }
      return { rows: [], rowCount: acc ? 1 : 0 }
    }

    // ACCOUNT_TOKENS
    if (trimmed.startsWith('INSERT INTO account_tokens')) {
      let token, token_type, account_id, security_version, expires_at
      if (trimmed.includes("'verification'")) {
        token_type = 'verification'
        token = values[0]
        account_id = values[1]
        security_version = 1
        expires_at = values[2]
      } else if (trimmed.includes("'recovery'")) {
        token_type = 'recovery'
        token = values[0]
        account_id = values[1]
        security_version = values[2]
        expires_at = values[3]
      } else {
        [token, token_type, account_id, security_version, expires_at] = values
      }
      this.tables.get('account_tokens').push({
        token, token_type, account_id, security_version, expires_at,
      })
      return { rows: [], rowCount: 1 }
    }

    if (trimmed.includes('FROM account_tokens') && trimmed.includes('WHERE token = $1')) {
      const [token, nowIso] = values
      const now = new Date(nowIso).getTime()
      const rows = this.tables.get('account_tokens').filter(
        (r) => r.token === token && new Date(r.expires_at).getTime() > now
      )
      return { rows, rowCount: rows.length }
    }

    if (trimmed.startsWith('DELETE FROM account_tokens WHERE token = $1;')) {
      const token = values[0]
      const initial = this.tables.get('account_tokens').length
      this.tables.set('account_tokens', this.tables.get('account_tokens').filter((r) => r.token !== token))
      return { rows: [], rowCount: initial - this.tables.get('account_tokens').length }
    }

    if (trimmed.startsWith('DELETE FROM account_tokens WHERE account_id = $1;')) {
      const account_id = values[0]
      const initial = this.tables.get('account_tokens').length
      this.tables.set('account_tokens', this.tables.get('account_tokens').filter((r) => r.account_id !== account_id))
      return { rows: [], rowCount: initial - this.tables.get('account_tokens').length }
    }

    // ACCOUNT_SESSIONS
    if (trimmed.startsWith('INSERT INTO account_sessions')) {
      const [session_token, account_id, security_version, expires_at] = values
      this.tables.get('account_sessions').push({
        session_token, account_id, security_version, expires_at,
      })
      return { rows: [], rowCount: 1 }
    }

    if (trimmed.includes('FROM account_sessions s') && trimmed.includes('JOIN accounts a')) {
      const [session_token, nowIso] = values
      const now = new Date(nowIso).getTime()
      const session = this.tables.get('account_sessions').find(
        (s) => s.session_token === session_token && new Date(s.expires_at).getTime() > now
      )
      if (!session) return { rows: [], rowCount: 0 }
      const account = this.tables.get('accounts').find((a) => a.account_id === session.account_id)
      if (!account) return { rows: [], rowCount: 0 }
      return {
        rows: [{
          account_id: session.account_id,
          security_version: session.security_version,
          current_version: account.security_version,
        }],
        rowCount: 1,
      }
    }

    if (trimmed.startsWith('DELETE FROM account_sessions WHERE account_id = $1;')) {
      const account_id = values[0]
      const initial = this.tables.get('account_sessions').length
      this.tables.set('account_sessions', this.tables.get('account_sessions').filter((r) => r.account_id !== account_id))
      return { rows: [], rowCount: initial - this.tables.get('account_sessions').length }
    }

    // ENDPOINT_CREDENTIALS
    if (trimmed.startsWith('INSERT INTO endpoint_credentials')) {
      const [endpoint_id, token_hash, account_id] = values
      const table = this.tables.get('endpoint_credentials')
      const existing = table.find((r) => r.endpoint_id === endpoint_id)
      if (existing) {
        existing.token_hash = token_hash
        existing.account_id = account_id
        existing.revoked = false
      } else {
        table.push({ endpoint_id, token_hash, account_id, revoked: false })
      }
      return { rows: [], rowCount: 1 }
    }

    if (trimmed.startsWith('SELECT endpoint_id, token_hash FROM endpoint_credentials WHERE revoked = FALSE;')) {
      const rows = this.tables.get('endpoint_credentials').filter((r) => !r.revoked)
      return { rows, rowCount: rows.length }
    }

    if (trimmed.startsWith('UPDATE endpoint_credentials') && trimmed.includes('SET revoked = TRUE')) {
      const account_id = values[0]
      let count = 0
      for (const row of this.tables.get('endpoint_credentials')) {
        if (row.account_id === account_id && !row.revoked) {
          row.revoked = true
          count++
        }
      }
      return { rows: [], rowCount: count }
    }

    if (trimmed.startsWith('SELECT account_id FROM endpoint_credentials WHERE endpoint_id = $1 AND revoked = FALSE;')) {
      const endpoint_id = values[0]
      const row = this.tables.get('endpoint_credentials').find((r) => r.endpoint_id === endpoint_id && !r.revoked)
      return { rows: row ? [{ account_id: row.account_id }] : [], rowCount: row ? 1 : 0 }
    }

    throw new Error(`Unhandled SQL in MockPostgresDatabase: ${trimmed}`)
  }
}

test('transaction uses one checked-out connection and rolls back before release', async () => {
  const calls = []
  const pool = {
    async query() { throw new Error('pool query must not run inside transaction') },
    async connect() {
      calls.push('connect')
      return {
        async query(sql) { calls.push(sql); return { rows: [], rowCount: 0 } },
        release() { calls.push('release') },
      }
    },
  }
  await assert.rejects(withTransaction(pool, async (client) => {
    await client.query('UPDATE accounts SET verified = TRUE')
    throw new Error('failure')
  }), /failure/)
  assert.deepEqual(calls, ['connect', 'BEGIN', 'UPDATE accounts SET verified = TRUE', 'ROLLBACK', 'release'])
})

test('runMigrations executes pending SQL migrations and is idempotent', async () => {
  const db = new MockPostgresDatabase()
  const migrationsDir = join(process.cwd(), 'migrations')

  const firstRun = await runMigrations(db, migrationsDir)
  assert.ok(firstRun.length > 0, 'Should execute migration 001')
  assert.ok(firstRun.includes('001_initial_schema.sql'))

  const secondRun = await runMigrations(db, migrationsDir)
  assert.equal(secondRun.length, 0, 'Subsequent run should execute 0 migrations')
})

test('PostgresRelayStore rejects duplicate message_ids with RelayReplayError (transactional replay protection)', async () => {
  const db = new MockPostgresDatabase()
  const store = new PostgresRelayStore(db)

  const envelope = {
    contract_kind: 'encrypted_envelope',
    protocol_version: '1.0',
    message_id: 'msg_01J00000000000000000000001',
    sender_endpoint_id: 'ep_sender1',
    recipient_endpoint_id: 'ep_recipient1',
    message_type_class: 'report',
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 60_000).toISOString(),
    sequence_or_nonce: 'AAECAwQFBgcICQoLDA0ODw',
    ciphertext: 'dGVzdGNpcGhlcnRleHQ',
    authentication_data: 'dGVzdGF1dGh0YWcxMjM0',
  }

  const stored = await store.put(envelope)
  assert.equal(stored.message_id, envelope.message_id)

  await assert.rejects(
    async () => store.put(envelope),
    RelayReplayError,
    'Duplicate envelope should be rejected with RelayReplayError'
  )
})

test('PostgresRelayStore rejects envelopes with plaintext or invalid format', async () => {
  const db = new MockPostgresDatabase()
  const store = new PostgresRelayStore(db)

  await assert.rejects(
    async () => store.put({ ...{}, message_id: 'bad', plaintext: 'leak' }),
    RelayValidationError
  )
})

test('PostgresRelayStore enforces retention purge and recipient deletion', async () => {
  let currentTime = new Date('2026-11-30T12:00:00Z')
  const clock = { now: () => currentTime }
  const db = new MockPostgresDatabase()
  const store = new PostgresRelayStore(db, clock)

  await store.put({
    contract_kind: 'encrypted_envelope',
    protocol_version: '1.0',
    message_id: 'msg_active',
    sender_endpoint_id: 'ep_sender',
    recipient_endpoint_id: 'ep_recipient',
    message_type_class: 'report',
    created_at: currentTime.toISOString(),
    expires_at: new Date(currentTime.getTime() + 10_000).toISOString(),
    sequence_or_nonce: 'AAECAwQFBgcICQoLDA0ODw',
    ciphertext: 'Y2lwaGVy',
    authentication_data: 'dGFnMTIzNDU',
  })

  await store.put({
    contract_kind: 'encrypted_envelope',
    protocol_version: '1.0',
    message_id: 'msg_will_expire',
    sender_endpoint_id: 'ep_sender',
    recipient_endpoint_id: 'ep_recipient',
    message_type_class: 'instruction',
    created_at: currentTime.toISOString(),
    expires_at: new Date(currentTime.getTime() + 2_000).toISOString(),
    sequence_or_nonce: 'AAECAwQFBgcICQoLDA0ODw',
    ciphertext: 'Y2lwaGVyMg',
    authentication_data: 'dGFnMTIzNDU',
  })

  let list = await store.listForRecipient('ep_recipient')
  assert.equal(list.length, 2)

  // Advance time past expiry of second message
  currentTime = new Date(currentTime.getTime() + 5_000)
  list = await store.listForRecipient('ep_recipient')
  assert.equal(list.length, 1)
  assert.equal(list[0].message_id, 'msg_active')

  // Recipient deletes msg_active
  const deleted = await store.deleteForRecipient('ep_recipient', 'msg_active')
  assert.equal(deleted, true)

  list = await store.listForRecipient('ep_recipient')
  assert.equal(list.length, 0)
})

test('PostgresAccountStore: registration, verification, and transactional recovery revocation', async () => {
  const db = new MockPostgresDatabase()
  const authStore = new PostgresAuthenticatorStore(db)
  const accountStore = new PostgresAccountStore(db)

  // Register
  const { accountId, verificationToken } = await accountStore.register('user@example.com', 'supersecretpassword123')
  assert.ok(accountId.startsWith('account_'))
  assert.equal(await accountStore.isVerified(accountId), false)

  // Unverified login fails
  await assert.rejects(
    async () => accountStore.login('user@example.com', 'supersecretpassword123'),
    EmailNotVerifiedError
  )

  // Verify email
  await accountStore.verifyEmail(verificationToken)
  assert.equal(await accountStore.isVerified(accountId), true)

  // Verified login succeeds
  const { sessionToken } = await accountStore.login('user@example.com', 'supersecretpassword123')
  assert.equal(await accountStore.authenticateSession(sessionToken), accountId)

  // Register paired endpoints
  await authStore.register('ep_device_1', 'token_abcdefghijklmnopqrstuvwxyz123', accountId)
  await authStore.register('ep_pwa_1', 'token_9876543210zyxwvutsrqponmlkj', accountId)

  assert.equal(await authStore.authenticate('Bearer token_abcdefghijklmnopqrstuvwxyz123'), 'ep_device_1')
  assert.equal(await authStore.authenticate('Bearer token_9876543210zyxwvutsrqponmlkj'), 'ep_pwa_1')

  // Request recovery
  const recoveryToken = await accountStore.requestRecovery('user@example.com')
  assert.ok(recoveryToken)

  // Complete recovery: changes password, increments security_version, and revokes sessions and endpoints in a transaction
  await accountStore.completeRecovery(recoveryToken, 'newsupersecretpassword456')

  // 1. Old session is revoked
  assert.equal(await accountStore.authenticateSession(sessionToken), null)

  // 2. Old password fails
  await assert.rejects(
    async () => accountStore.login('user@example.com', 'supersecretpassword123'),
    AuthenticationError
  )

  // 3. New password succeeds
  const newLogin = await accountStore.login('user@example.com', 'newsupersecretpassword456')
  assert.equal(await accountStore.authenticateSession(newLogin.sessionToken), accountId)

  // 4. Old paired endpoints are revoked and can no longer authenticate
  assert.equal(await authStore.authenticate('Bearer token_abcdefghijklmnopqrstuvwxyz123'), null)
  assert.equal(await authStore.authenticate('Bearer token_9876543210zyxwvutsrqponmlkj'), null)
})
