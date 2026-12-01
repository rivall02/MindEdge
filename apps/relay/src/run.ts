import { appendFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AccountService, type AccountServiceState } from './account-service.js'
import { EndpointAuthenticator, type EndpointAuthState } from './endpoint-authenticator.js'
import { JsonStateFile } from './json-state-file.js'
import { PairingService } from './pairing-service.js'
import { PersistentRelayStore } from './persistent-relay-store.js'
import { createRelayServer, type TokenDelivery, type RelayServerOptions } from './server.js'
import { GenericWebhookNotificationSink } from './notification-sink.js'
import { WebhookWakeSink } from './wake-sink.js'
import {
  createDatabasePool,
  runMigrations,
  PostgresRelayStore,
  PostgresAccountStore,
  PostgresAuthenticatorStore,
  PostgresRateLimiter,
  PostgresAuditLog,
} from './postgres/index.js'

const dataDirectory = resolve(process.env.MINDEDGE_RELAY_DATA ?? join(process.cwd(), '.mindedge-relay'))
mkdirSync(dataDirectory, { recursive: true })

let store: RelayServerOptions['store']
let authenticator: EndpointAuthenticator | PostgresAuthenticatorStore
let accounts: NonNullable<RelayServerOptions['accounts']>
let pairing: PairingService
let rateLimiter: RelayServerOptions['rateLimiter']
let auditLog: RelayServerOptions['auditLog']

if (process.env.DATABASE_URL) {
  console.log('MindEdge relay: initializing PostgreSQL persistence...')
  const dbPool = createDatabasePool(process.env.DATABASE_URL)
  const migrationsDir = fileURLToPath(new URL('../migrations/', import.meta.url))
  await runMigrations(dbPool, migrationsDir)
  console.log('MindEdge relay: PostgreSQL migrations applied.')

  store = new PostgresRelayStore(dbPool)
  authenticator = new PostgresAuthenticatorStore(dbPool)
  accounts = new PostgresAccountStore(dbPool)
  pairing = new PairingService(authenticator)
  rateLimiter = new PostgresRateLimiter(dbPool)
  auditLog = new PostgresAuditLog(dbPool)
} else {
  const endpointFile = new JsonStateFile<EndpointAuthState>(join(dataDirectory, 'endpoints.json'))
  const accountFile = new JsonStateFile<AccountServiceState>(join(dataDirectory, 'accounts.json'))
  authenticator = new EndpointAuthenticator(endpointFile.read(), (state) => endpointFile.write(state))
  accounts = new AccountService(undefined, (accountId) => authenticator.revokeAccount(accountId), accountFile.read(), (state) => accountFile.write(state))
  pairing = new PairingService(authenticator)
  store = new PersistentRelayStore(join(dataDirectory, 'ciphertext-queue.json'))
}

const tokenDelivery = createTokenDelivery(dataDirectory)
const notifications = process.env.MINDEDGE_NOTIFICATION_WEBHOOK
  ? new GenericWebhookNotificationSink(process.env.MINDEDGE_NOTIFICATION_WEBHOOK, process.env.MINDEDGE_NOTIFICATION_TOKEN)
  : undefined
const wake = process.env.MINDEDGE_WAKE_WEBHOOK
  ? new WebhookWakeSink(process.env.MINDEDGE_WAKE_WEBHOOK, process.env.MINDEDGE_WAKE_TOKEN)
  : undefined

const server = createRelayServer({
  store,
  authenticator,
  accounts,
  pairing,
  tokenDelivery,
  notifications,
  wake,
  rateLimiter,
  auditLog,
  trustProxy: process.env.MINDEDGE_TRUST_PROXY === 'true',
  allowedOrigin: process.env.MINDEDGE_ALLOWED_ORIGIN,
})
const port = Number(process.env.PORT ?? 8787)
const host = process.env.HOST ?? '127.0.0.1'
server.listen(port, host, () => console.log(`MindEdge relay listening on http://${host}:${port}`))

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => server.close(() => process.exit(0)))
}

function createTokenDelivery(directory: string): TokenDelivery {
  const webhook = process.env.MINDEDGE_TOKEN_DELIVERY_URL
  if (webhook) {
    const send = async (type: 'verification' | 'recovery', email: string, token: string) => {
      const response = await fetch(webhook, {
        method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type, email, token }),
      })
      if (!response.ok) throw new Error(`Token delivery webhook failed with status ${response.status}.`)
    }
    return {
      sendVerification: (email, token) => send('verification', email, token),
      sendRecovery: (email, token) => send('recovery', email, token),
    }
  }
  const outbox = join(directory, 'development-token-outbox.jsonl')
  console.warn(`No token-delivery webhook configured; verification/recovery tokens will be written to ${outbox}`)
  const write = (type: string, email: string, token: string) => appendFileSync(outbox,
    `${JSON.stringify({ type, email, token, createdAt: new Date().toISOString() })}\n`, { encoding: 'utf8', mode: 0o600 })
  return {
    sendVerification: (email, token) => write('verification', email, token),
    sendRecovery: (email, token) => write('recovery', email, token),
  }
}
