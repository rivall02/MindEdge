import { appendFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AccountService, type AccountServiceState } from './account-service.js'
import { EndpointAuthenticator, type EndpointAuthState } from './endpoint-authenticator.js'
import { JsonStateFile } from './json-state-file.js'
import { PairingService } from './pairing-service.js'
import { LocalNotificationPreferenceStore, type NotificationPreferenceState, type NotificationPreferenceStore } from './notification-preferences.js'
import { PersistentRelayStore } from './persistent-relay-store.js'
import { createRelayServer, type TokenDelivery, type RelayServerOptions } from './server.js'
import { TelegramNotificationSink, WhatsAppTemplateNotificationSink } from './notification-sink.js'
import { WebhookWakeSink } from './wake-sink.js'
import { RelayOperationalMonitor, WebhookOperationalAlertSink } from './operational-monitor.js'
import {
  AuditEmailDeliveryObserver,
  ConsoleEmailDeliveryObserver,
  ResendTokenDelivery,
  ResendWebhookHandler,
  type EmailDeliveryObserver,
} from './email-delivery.js'
import {
  createDatabasePool,
  runMigrations,
  PostgresRelayStore,
  PostgresAccountStore,
  PostgresAuthenticatorStore,
  PostgresRateLimiter,
  PostgresAuditLog,
  PostgresNotificationPreferenceStore,
} from './postgres/index.js'

const dataDirectory = resolve(process.env.MINDEDGE_RELAY_DATA ?? join(process.cwd(), '.mindedge-relay'))
mkdirSync(dataDirectory, { recursive: true })

let store: RelayServerOptions['store']
let authenticator: EndpointAuthenticator | PostgresAuthenticatorStore
let accounts: NonNullable<RelayServerOptions['accounts']>
let pairing: PairingService
let rateLimiter: RelayServerOptions['rateLimiter']
let auditLog: RelayServerOptions['auditLog']
let notificationPreferences: NotificationPreferenceStore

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
  notificationPreferences = new PostgresNotificationPreferenceStore(dbPool)
} else {
  const endpointFile = new JsonStateFile<EndpointAuthState>(join(dataDirectory, 'endpoints.json'))
  const accountFile = new JsonStateFile<AccountServiceState>(join(dataDirectory, 'accounts.json'))
  authenticator = new EndpointAuthenticator(endpointFile.read(), (state) => endpointFile.write(state))
  accounts = new AccountService(undefined, (accountId) => authenticator.revokeAccount(accountId), accountFile.read(), (state) => accountFile.write(state))
  pairing = new PairingService(authenticator)
  store = new PersistentRelayStore(join(dataDirectory, 'ciphertext-queue.json'))
  const preferenceFile = new JsonStateFile<NotificationPreferenceState>(join(dataDirectory, 'notification-preferences.json'))
  notificationPreferences = new LocalNotificationPreferenceStore(preferenceFile.read(), (state) => preferenceFile.write(state))
}

const emailObserver: EmailDeliveryObserver = auditLog
  ? new AuditEmailDeliveryObserver(auditLog)
  : new ConsoleEmailDeliveryObserver()
const tokenDelivery = createTokenDelivery(dataDirectory, emailObserver)
const emailEvents = process.env.RESEND_WEBHOOK_SECRET
  ? new ResendWebhookHandler(process.env.RESEND_WEBHOOK_SECRET, emailObserver)
  : undefined
const notificationProviders: RelayServerOptions['notificationProviders'] = {}
if (process.env.MINDEDGE_TELEGRAM_BOT_TOKEN && process.env.MINDEDGE_TELEGRAM_CHAT_ID)
  notificationProviders.telegram = new TelegramNotificationSink(process.env.MINDEDGE_TELEGRAM_BOT_TOKEN, process.env.MINDEDGE_TELEGRAM_CHAT_ID)
if (process.env.MINDEDGE_WHATSAPP_ACCESS_TOKEN && process.env.MINDEDGE_WHATSAPP_PHONE_NUMBER_ID &&
    process.env.MINDEDGE_WHATSAPP_RECIPIENT && process.env.MINDEDGE_WHATSAPP_TEMPLATE_NAME &&
    process.env.MINDEDGE_WHATSAPP_TEMPLATE_LANGUAGE && process.env.MINDEDGE_WHATSAPP_GRAPH_API_VERSION)
  notificationProviders.whatsapp = new WhatsAppTemplateNotificationSink(process.env.MINDEDGE_WHATSAPP_ACCESS_TOKEN,
    process.env.MINDEDGE_WHATSAPP_PHONE_NUMBER_ID, process.env.MINDEDGE_WHATSAPP_RECIPIENT,
    process.env.MINDEDGE_WHATSAPP_TEMPLATE_NAME, process.env.MINDEDGE_WHATSAPP_TEMPLATE_LANGUAGE,
    process.env.MINDEDGE_WHATSAPP_GRAPH_API_VERSION)
const wake = process.env.MINDEDGE_WAKE_WEBHOOK
  ? new WebhookWakeSink(process.env.MINDEDGE_WAKE_WEBHOOK, process.env.MINDEDGE_WAKE_TOKEN)
  : undefined
const operationalAlerts = process.env.MINDEDGE_OPERATOR_ALERT_WEBHOOK
  ? new WebhookOperationalAlertSink(process.env.MINDEDGE_OPERATOR_ALERT_WEBHOOK, process.env.MINDEDGE_OPERATOR_ALERT_TOKEN)
  : undefined

const server = createRelayServer({
  store,
  authenticator,
  accounts,
  pairing,
  tokenDelivery,
  notificationAccountId: process.env.MINDEDGE_NOTIFICATION_ACCOUNT_ID,
  notificationPreferences,
  notificationProviders,
  wake,
  rateLimiter,
  auditLog,
  operationalAlerts,
  emailEvents,
  trustProxy: process.env.MINDEDGE_TRUST_PROXY === 'true',
  allowedOrigin: process.env.MINDEDGE_ALLOWED_ORIGIN,
})
const port = Number(process.env.PORT ?? 8787)
const host = process.env.HOST ?? '127.0.0.1'
const monitor = new RelayOperationalMonitor(store, operationalAlerts ?? { notify() { /* Maintenance still runs without an alert sink. */ } },
  rateLimiter instanceof PostgresRateLimiter ? rateLimiter : undefined)
const monitorIntervalMs = parseMonitorInterval(process.env.MINDEDGE_OPERATOR_HEALTH_INTERVAL_MS)
let monitorTimer: NodeJS.Timeout | undefined
server.listen(port, host, () => {
  console.log(`MindEdge relay listening on http://${host}:${port}`)
  void monitor.sample().catch(() => console.error('Relay maintenance failed.'))
  monitorTimer = setInterval(() => void monitor.sample().catch(() => console.error('Relay maintenance failed.')), monitorIntervalMs)
  monitorTimer.unref()
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    if (monitorTimer) clearInterval(monitorTimer)
    server.close(() => process.exit(0))
  })
}

function parseMonitorInterval(value: string | undefined): number {
  if (!value) return 5 * 60_000
  const parsed = Number(value)
  if (!Number.isFinite(parsed) || parsed < 10_000) throw new Error('MINDEDGE_OPERATOR_HEALTH_INTERVAL_MS must be at least 10000.')
  return parsed
}

function createTokenDelivery(directory: string, observer: EmailDeliveryObserver): TokenDelivery {
  if (process.env.RESEND_API_KEY) {
    return new ResendTokenDelivery({
      apiKey: process.env.RESEND_API_KEY,
      from: requireEnvironment('MINDEDGE_EMAIL_FROM'),
      publicAppUrl: requireEnvironment('MINDEDGE_PUBLIC_APP_URL'),
      observer,
    })
  }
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
  if ((process.env.HOST ?? '127.0.0.1') !== '127.0.0.1' && process.env.HOST !== 'localhost' &&
      process.env.MINDEDGE_ALLOW_DEVELOPMENT_OUTBOX !== 'true') {
    throw new Error('Public relay binding requires RESEND_API_KEY or MINDEDGE_TOKEN_DELIVERY_URL. Development outbox is disabled.')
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

function requireEnvironment(name: string): string {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is required when Resend email delivery is enabled.`)
  return value
}
