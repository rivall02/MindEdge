import assert from 'node:assert/strict'
import http from 'node:http'
import test from 'node:test'
import { once } from 'node:events'
import {
  RelayOperationalMonitor,
  WebhookOperationalAlertSink,
} from '../dist/operational-monitor.js'

test('operational monitor reports queue health, expiry purge, and stale limiter cleanup', async () => {
  const alerts = []
  const store = {
    async purgeExpired() { return 2 },
    async size() { return 4 },
  }
  const limiter = {
    async take() { return true },
    async purgeStale() { return 3 },
  }
  const monitor = new RelayOperationalMonitor(store, { notify(alert) { alerts.push(alert) } }, limiter)

  assert.deepEqual(await monitor.sample(), { queueDepth: 4, expiredRemoved: 2, staleLimitsRemoved: 3 })
  assert.deepEqual(alerts, [
    { kind: 'expiry_purge', removed_count: 2, queue_depth: 4 },
    { kind: 'health_snapshot', status: 'ok', queue_depth: 4 },
  ])
})

test('operational webhook sends only the supplied metadata event', async () => {
  let received
  const receiver = http.createServer((request, response) => {
    let body = ''
    request.setEncoding('utf8')
    request.on('data', (chunk) => { body += chunk })
    request.on('end', () => {
      received = { authorization: request.headers.authorization, body: JSON.parse(body) }
      response.writeHead(204).end()
    })
  })
  receiver.listen(0, '127.0.0.1')
  await once(receiver, 'listening')
  const { port } = receiver.address()
  try {
    const sink = new WebhookOperationalAlertSink(`http://127.0.0.1:${port}/operator`, 'operator-test-token')
    await sink.notify({ kind: 'abuse_detected', scope: 'ip', path: '/v1/sessions' })
    assert.deepEqual(received, {
      authorization: 'Bearer operator-test-token',
      body: { service: 'mindedge-relay', kind: 'abuse_detected', scope: 'ip', path: '/v1/sessions' },
    })
    assert.equal(JSON.stringify(received).includes('password'), false)
    assert.equal(JSON.stringify(received).includes('ciphertext'), false)
  } finally {
    receiver.close()
    await once(receiver, 'close')
  }
})
