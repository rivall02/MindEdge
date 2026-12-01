import assert from 'node:assert/strict'
import http from 'node:http'
import { describe, it } from 'node:test'
import { InMemoryAuditLog } from '../dist/audit-log.js'
import { PostgresAuditLog, sanitiseDetails } from '../dist/postgres/postgres-audit-log.js'
import { PostgresRateLimiter } from '../dist/postgres/postgres-rate-limiter.js'
import { createRelayServer } from '../dist/server.js'
import { InMemoryRelayStore } from '../dist/relay-store.js'
import { EndpointAuthenticator } from '../dist/endpoint-authenticator.js'

// ---------------------------------------------------------------------------
// InMemoryAuditLog
// ---------------------------------------------------------------------------

describe('InMemoryAuditLog', () => {
  it('records events in order', () => {
    const log = new InMemoryAuditLog()
    log.record({ event_type: 'login_failed', actor_type: 'ip', client_ip: '10.0.0.0' })
    log.record({ event_type: 'rate_limit_hit', actor_type: 'ip', client_ip: '10.0.0.0', details: { path: '/v1/sessions', limit: 10 } })
    assert.equal(log.events.length, 2)
    assert.equal(log.events[0].event_type, 'login_failed')
    assert.equal(log.events[1].event_type, 'rate_limit_hit')
    assert.deepEqual(log.events[1].details, { path: '/v1/sessions', limit: 10 })
  })
})

// ---------------------------------------------------------------------------
// sanitiseDetails
// ---------------------------------------------------------------------------

describe('sanitiseDetails', () => {
  it('returns null for undefined', () => {
    assert.equal(sanitiseDetails(undefined), null)
  })

  it('returns null for empty object', () => {
    assert.equal(sanitiseDetails({}), null)
  })

  it('strips sensitive keys', () => {
    const result = sanitiseDetails({ path: '/login', token: 'secret', password: 'hunter2', limit: 10 })
    assert.ok(result)
    assert.equal('path' in result, true)
    assert.equal('limit' in result, true)
    assert.equal('token' in result, false)
    assert.equal('password' in result, false)
  })

  it('strips keys that contain sensitive substrings', () => {
    const result = sanitiseDetails({ recovery_token: 'abc', session_id: 'xyz', count: 5 })
    assert.ok(result)
    assert.equal('recovery_token' in result, false)
    assert.equal('session_id' in result, false)
    assert.equal('count' in result, true)
  })

  it('allows safe keys through', () => {
    const result = sanitiseDetails({ path: '/v1/sessions', reason: 'expired', code: 429 })
    assert.deepEqual(result, { path: '/v1/sessions', reason: 'expired', code: 429 })
  })
})

// ---------------------------------------------------------------------------
// Helpers for HTTP server tests
// ---------------------------------------------------------------------------

function makeServer(auditLog, extraOptions = {}) {
  const store = new InMemoryRelayStore()
  const authenticator = new EndpointAuthenticator()
  return createRelayServer({ store, authenticator, auditLog, ...extraOptions })
}

function listenOnFreePort(server) {
  return new Promise((resolve, reject) => {
    server.listen(0, '127.0.0.1', () => {
      resolve(server.address().port)
    })
    server.once('error', reject)
  })
}

function makeRequest(port, method, path, body = null, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const bodyBuffer = body ? Buffer.from(JSON.stringify(body)) : null
    const headers = { ...extraHeaders }
    if (bodyBuffer) {
      headers['content-type'] = 'application/json'
      headers['content-length'] = String(bodyBuffer.length)
    }
    const req = http.request({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      let data = ''
      res.on('data', (chunk) => { data += chunk })
      res.on('end', () => {
        resolve({ status: res.statusCode, body: data ? JSON.parse(data) : null, headers: res.headers })
      })
    })
    req.on('error', reject)
    if (bodyBuffer) req.write(bodyBuffer)
    req.end()
  })
}

// ---------------------------------------------------------------------------
// Server audit log integration
// ---------------------------------------------------------------------------

describe('server audit log integration', () => {
  it('records rate_limit_hit when over limit', async () => {
    const audit = new InMemoryAuditLog()
    const operatorEvents = []
    const server = makeServer(audit, { operationalAlerts: { notify(alert) { operatorEvents.push(alert) } } })
    const port = await listenOnFreePort(server)

    // Make 12 requests to /v1/sessions (limit = 10 per 15 min)
    let rateLimitedCount = 0
    for (let i = 0; i < 12; i++) {
      const result = await makeRequest(port, 'POST', '/v1/sessions', {})
      if (result.status === 429) rateLimitedCount++
    }

    assert.ok(rateLimitedCount >= 1, `Expected at least 1 rate-limited response, got ${rateLimitedCount}`)
    const rateLimitEvents = audit.events.filter(e => e.event_type === 'rate_limit_hit')
    assert.ok(rateLimitEvents.length >= 1, 'Expected at least one rate_limit_hit audit event')
    assert.equal(rateLimitEvents[0].actor_type, 'ip')
    assert.ok(operatorEvents.some((event) => event.kind === 'abuse_detected' && event.scope === 'ip' && event.path === '/v1/sessions'))
    assert.equal(operatorEvents.some((event) => 'actor_id' in event || 'client_ip' in event), false)

    await new Promise(resolve => server.close(resolve))
  })

  it('records auth_failed on missing authorization', async () => {
    const audit = new InMemoryAuditLog()
    const server = makeServer(audit)
    const port = await listenOnFreePort(server)

    await makeRequest(port, 'GET', '/v1/messages')

    const authFailEvents = audit.events.filter(e => e.event_type === 'auth_failed')
    assert.ok(authFailEvents.length >= 1, 'Expected at least one auth_failed audit event')

    await new Promise(resolve => server.close(resolve))
  })

  it('/health returns queue_depth without sensitive info', async () => {
    const audit = new InMemoryAuditLog()
    const server = makeServer(audit)
    const port = await listenOnFreePort(server)

    const result = await makeRequest(port, 'GET', '/health')

    assert.equal(result.status, 200)
    assert.equal(result.body.status, 'ok')
    assert.equal(typeof result.body.queue_depth, 'number')
    // Must NOT expose sensitive keys
    assert.equal('accounts' in result.body, false)
    assert.equal('endpoints' in result.body, false)
    assert.equal('config' in result.body, false)

    await new Promise(resolve => server.close(resolve))
  })
})

// ---------------------------------------------------------------------------
// PostgresRateLimiter — tested via MockDB
// ---------------------------------------------------------------------------

class MockRateLimitDb {
  constructor() {
    this._rows = new Map()
  }

  async query(sql, values) {
    if (sql.includes('INSERT INTO rate_limit_windows')) {
      const [scopeKey, windowStart] = values
      const existing = this._rows.get(scopeKey)
      let newCount
      if (!existing || existing.window_start !== windowStart) {
        newCount = 1
      } else {
        newCount = existing.count + 1
      }
      this._rows.set(scopeKey, { scope_key: scopeKey, window_start: windowStart, count: newCount })
      return { rows: [{ count: newCount }], rowCount: 1 }
    }
    if (sql.includes('DELETE FROM rate_limit_windows')) {
      return { rows: [], rowCount: 0 }
    }
    return { rows: [], rowCount: 0 }
  }
}

describe('PostgresRateLimiter', () => {
  it('allows requests under the limit', async () => {
    const db = new MockRateLimitDb()
    const limiter = new PostgresRateLimiter(db)

    for (let i = 0; i < 5; i++) {
      const allowed = await limiter.take('login:ip:192.168.1.0', 5, 60_000)
      assert.ok(allowed, `Request ${i + 1} should be allowed`)
    }
  })

  it('blocks requests over the limit', async () => {
    const db = new MockRateLimitDb()
    const limiter = new PostgresRateLimiter(db)

    let blocked = 0
    for (let i = 0; i < 8; i++) {
      const allowed = await limiter.take('login:ip:10.0.0.0', 5, 60_000)
      if (!allowed) blocked++
    }
    assert.ok(blocked >= 3, `Expected at least 3 blocked requests, got ${blocked}`)
  })

  it('allows again in a fresh window (fresh db)', async () => {
    // Simulate a new window by using a fresh MockDB (no prior state)
    const db = new MockRateLimitDb()
    const limiter = new PostgresRateLimiter(db)
    const allowed = await limiter.take('test:ip:1.2.3.0', 5, 1000)
    assert.ok(allowed, 'Fresh window should allow request')
  })
})
