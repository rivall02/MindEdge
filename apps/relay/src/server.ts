import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { AccountConflictError, AccountService, AuthenticationError, EmailNotVerifiedError } from './account-service.js'
import { type RelayStore, RelayPolicyError, RelayReplayError, RelayValidationError } from './relay-store.js'
import { PairingError, PairingPendingError, PairingService } from './pairing-service.js'
import { type AuditLog, NullAuditLog } from './audit-log.js'
import { PostgresAccountStore } from './postgres/postgres-account-store.js'
import { deliverOperationalAlert, type OperationalAlertSink } from './operational-monitor.js'
import { WebhookVerificationError } from './email-delivery.js'
import { cursorFor, RealtimeHub } from './realtime.js'
import type { NotificationChannel, NotificationPreferenceStore } from './notification-preferences.js'

const maximumBodyBytes = 256 * 1024

// ---------------------------------------------------------------------------
// Interfaces
// ---------------------------------------------------------------------------

export interface RelayServerOptions {
  store: RelayStore | AsyncRelayStore
  /**
   * Authenticator may be the in-memory EndpointAuthenticator (sync) or the
   * PostgresAuthenticatorStore (async). Both are accepted via the union below.
   */
  authenticator: SyncAuthenticator | AsyncAuthenticator
  accounts?: AccountService | PostgresAccountStore
  pairing?: PairingService
  tokenDelivery?: TokenDelivery
  allowedOrigin?: string
  trustProxy?: boolean
  /** Only the configured personal account may choose a provider destination on this relay. */
  notificationAccountId?: string
  notificationPreferences?: NotificationPreferenceStore
  notificationProviders?: Partial<Record<NotificationChannel, NotificationSink>>
  wake?: WakeSink
  /**
   * Optional durable rate limiter. When omitted, an in-process FixedWindowRateLimiter
   * is used (suitable for single-instance deployments).
   */
  rateLimiter?: AsyncRateLimiter
  /**
   * Optional durable audit log. When omitted, events are silently dropped via NullAuditLog.
   */
  auditLog?: AuditLog
  /** Metadata-only operator alerts. Delivery failure never blocks relay traffic. */
  operationalAlerts?: OperationalAlertSink
  /** Verified provider delivery/bounce webhook handler. */
  emailEvents?: EmailEventHandler
}

export interface AsyncRelayStore {
  put(value: unknown): Promise<import('@mindedge/contracts').EncryptedEnvelope>
  listForRecipient(recipientEndpointId: string): Promise<import('@mindedge/contracts').EncryptedEnvelope[]>
  deleteForRecipient(recipientEndpointId: string, messageId: string): Promise<boolean>
  purgeExpired(): Promise<number>
  size(): Promise<number>
}

/** Synchronous authenticator (in-memory EndpointAuthenticator). */
export interface SyncAuthenticator {
  authenticate(authorization: string | undefined): string | null
  accountForEndpoint(endpointId: string): string | null
  revokeEndpoint?(endpointId: string): boolean
}

/** Asynchronous authenticator (PostgresAuthenticatorStore). */
export interface AsyncAuthenticator {
  authenticate(authorization: string | undefined): Promise<string | null>
  accountForEndpoint(endpointId: string): Promise<string | null>
  revokeEndpoint?(endpointId: string): Promise<boolean>
}

export interface AsyncRateLimiter {
  take(scopeKey: string, limit: number, windowMs: number): Promise<boolean>
}

export interface TokenDelivery {
  sendVerification(email: string, token: string): void | Promise<void>
  sendRecovery(email: string, token: string): void | Promise<void>
}

export interface EmailEventHandler {
  handle(rawBody: Buffer, headers: IncomingMessage['headers']): Promise<void>
}

export interface NotificationSink {
  notify(trigger: { endpointId: string; kind: 'attention_required' }): void | Promise<void>
}

export interface WakeSink {
  requestWake(endpointId: string): Promise<'wake_signal_sent_unconfirmed' | 'wake_unsupported' | 'wake_failed'>
}

// ---------------------------------------------------------------------------
// Server factory
// ---------------------------------------------------------------------------

export function createRelayServer(options: RelayServerOptions): Server {
  const syncLimiter = new FixedWindowRateLimiter()
  const audit: AuditLog = options.auditLog ?? new NullAuditLog()
  const realtime = new RealtimeHub(options.store, (endpointId) => options.authenticator.accountForEndpoint(endpointId))
  const lastAttentionAt = new Map<string, number>()
  async function dispatchAttention(endpointId: string): Promise<void> {
    const accountId = await options.authenticator.accountForEndpoint(endpointId)
    if (!accountId || accountId !== options.notificationAccountId) return
    const channel = await options.notificationPreferences?.get(accountId)
    const provider = channel ? options.notificationProviders?.[channel] : undefined
    if (!provider) return
    const now = Date.now()
    if (now - (lastAttentionAt.get(accountId) ?? 0) < 5 * 60_000) return
    lastAttentionAt.set(accountId, now)
    void Promise.resolve().then(() => provider.notify({ endpointId, kind: 'attention_required' }))
      .catch(() => { console.warn('Generic notification delivery failed.') })
  }
  async function enforceQuota(scopeKey: string, limit: number, windowMs: number, actorType: 'ip' | 'account' | 'endpoint', actorId: string, response: ServerResponse, path: string): Promise<boolean> {
    const allowed = options.rateLimiter
      ? await options.rateLimiter.take(scopeKey, limit, windowMs)
      : syncLimiter.take(scopeKey, limit, windowMs)
    if (allowed) return true
    response.setHeader('retry-after', String(Math.ceil(windowMs / 1000)))
    await audit.record({ event_type: 'rate_limit_hit', actor_type: actorType, actor_id: actorId, details: { path, limit } })
    await deliverOperationalAlert(options.operationalAlerts, { kind: 'abuse_detected', scope: actorType, path })
    writeJson(response, 429, { error: 'rate_limited' })
    return false
  }

  const server = createServer(async (request, response) => {
    applyHeaders(response, options.allowedOrigin)
    if (request.method === 'OPTIONS') {
      response.writeHead(204).end()
      return
    }
    if (request.method === 'GET' && request.url === '/health') {
      writeJson(response, 200, { status: 'ok' })
      return
    }

    const path = new URL(request.url ?? '/', 'http://relay.local').pathname
    const clientIp = extractClientIp(request, options.trustProxy)
    const anonymous = anonymiseIp(clientIp)

    const sensitive = path === '/v1/sessions' || path.startsWith('/v1/recovery') || path.startsWith('/v1/accounts') || path === '/v1/notification-preference'
    const limit = sensitive ? 10 : 120
    const windowMs = sensitive ? 15 * 60_000 : 60_000
    const scopeKey = `${anonymous}:${path}`

    try {
      if (!await enforceQuota(scopeKey, limit, windowMs, 'ip', anonymous, response, path)) return
      if (await routePublic(request, response, options, clientIp, audit, enforceQuota, realtime)) return

      // Authenticator may be sync or async — await handles both.
      const endpointId = await options.authenticator.authenticate(request.headers.authorization)
      if (!endpointId) {
        await audit.record({
          event_type: 'auth_failed',
          actor_type: 'ip',
          client_ip: anonymous,
          details: { path },
        })
        writeJson(response, 401, { error: 'unauthorized' })
        return
      }
      if (!await enforceQuota(`endpoint:${endpointId}`, 600, 60_000, 'endpoint', endpointId, response, path)) return
      await routeAuthenticated(request, response, endpointId, options, audit, anonymous, realtime, dispatchAttention)
    } catch (error) {
      if (error instanceof RequestBodyError) writeJson(response, error.statusCode, { error: error.code })
      else if (error instanceof AccountConflictError) writeJson(response, 409, { error: 'account_exists' })
      else if (error instanceof EmailNotVerifiedError) writeJson(response, 403, { error: 'email_not_verified' })
      else if (error instanceof AuthenticationError) {
        await audit.record({
          event_type: 'login_failed',
          actor_type: 'ip',
          client_ip: anonymous,
          details: { path },
        })
        writeJson(response, 401, { error: 'authentication_failed' })
      }
      else if (error instanceof PairingPendingError) writeJson(response, 409, { error: 'device_confirmation_pending' })
      else if (error instanceof PairingError) writeJson(response, 400, { error: 'pairing_rejected' })
      else if (error instanceof TypeError) writeJson(response, 400, { error: 'invalid_input' })
      else if (error instanceof RelayValidationError) writeJson(response, 400, { error: 'invalid_envelope' })
      else if (error instanceof RelayPolicyError) writeJson(response, 422, { error: 'relay_policy_rejected' })
      else if (error instanceof RelayReplayError) writeJson(response, 409, { error: 'replay_rejected' })
      else if (error instanceof WebhookVerificationError) writeJson(response, 400, { error: 'invalid_webhook_signature' })
      else writeJson(response, 500, { error: 'internal_error' })
    }
  })
  realtime.attach(server)
  return server
}

// ---------------------------------------------------------------------------
// In-process fallback rate limiter (single-instance only)
// ---------------------------------------------------------------------------

class FixedWindowRateLimiter {
  readonly #windows = new Map<string, { startedAt: number; count: number }>()

  take(key: string, limit: number, windowMs: number, now = Date.now()): boolean {
    const current = this.#windows.get(key)
    if (!current || current.startedAt + windowMs <= now) {
      this.#windows.set(key, { startedAt: now, count: 1 })
      return true
    }
    current.count++
    return current.count <= limit
  }
}

// ---------------------------------------------------------------------------
// Route: public (unauthenticated) endpoints
// ---------------------------------------------------------------------------

async function routePublic(
  request: IncomingMessage,
  response: ServerResponse,
  options: RelayServerOptions,
  clientIp: string,
  audit: AuditLog,
  enforceQuota: (scopeKey: string, limit: number, windowMs: number, actorType: 'ip' | 'account' | 'endpoint', actorId: string, response: ServerResponse, path: string) => Promise<boolean>,
  realtime: RealtimeHub,
): Promise<boolean> {
  const path = new URL(request.url ?? '/', 'http://relay.local').pathname
  const anonymous = anonymiseIp(clientIp)
  const { accounts, pairing, tokenDelivery } = options

  if ((request.method === 'GET' || request.method === 'PUT') && path === '/v1/notification-preference' && accounts) {
    const accountId = await authenticateAccount(request, accounts)
    if (!await enforceQuota(`account:${accountId}`, 120, 15 * 60_000, 'account', accountId, response, path)) return true
    const available = accountId === options.notificationAccountId
      ? (['telegram', 'whatsapp'] as const).filter((channel) => !!options.notificationProviders?.[channel]) : []
    const preferences = options.notificationPreferences
    if (request.method === 'PUT') {
      const body = requireRecord(await readJsonBody(request))
      const channel = body.channel
      if (channel !== null && channel !== 'telegram' && channel !== 'whatsapp') throw new TypeError('Invalid notification channel.')
      if (channel !== null && !available.includes(channel)) {
        writeJson(response, 422, { error: 'channel_unavailable' })
        return true
      }
      if (!preferences) {
        writeJson(response, 503, { error: 'notifications_unavailable' })
        return true
      }
      await preferences.set(accountId, channel)
    }
    writeJson(response, 200, { channel: preferences ? await preferences.get(accountId) : null, available_channels: available })
    return true
  }

  if (request.method === 'POST' && path === '/v1/email-events/resend' && options.emailEvents) {
    await options.emailEvents.handle(await readRawBody(request), request.headers)
    response.writeHead(204).end()
    return true
  }

  if (request.method === 'POST' && path === '/v1/accounts' && accounts) {
    const body = requireRecord(await readJsonBody(request))
    const email = requireString(body.email)
    const registered = await accounts.register(email, requireString(body.password))
    await tokenDelivery?.sendVerification(email, registered.verificationToken)
    await audit.record({ event_type: 'account_registered', actor_type: 'ip', client_ip: anonymous })
    writeJson(response, 201, { account_id: registered.accountId, verification_required: true })
    return true
  }
  if (request.method === 'POST' && path === '/v1/accounts/verify' && accounts) {
    const body = requireRecord(await readJsonBody(request))
    await accounts.verifyEmail(requireString(body.token))
    await audit.record({ event_type: 'email_verified', actor_type: 'ip', client_ip: anonymous })
    response.writeHead(204).end()
    return true
  }
  if (request.method === 'POST' && path === '/v1/sessions' && accounts) {
    const body = requireRecord(await readJsonBody(request))
    const session = await accounts.login(requireString(body.email), requireString(body.password))
    if (!await enforceQuota(`account:${session.accountId}`, 120, 15 * 60_000, 'account', session.accountId, response, path)) return true
    await audit.record({
      event_type: 'login_success',
      actor_type: 'account',
      actor_id: session.accountId,
      client_ip: anonymous,
    })
    writeJson(response, 200, {
      account_id: session.accountId,
      session_token: session.sessionToken,
      expires_at: session.expiresAt,
    })
    return true
  }
  if (request.method === 'POST' && path === '/v1/recovery' && accounts) {
    const body = requireRecord(await readJsonBody(request))
    const email = requireString(body.email)
    const token = await accounts.requestRecovery(email)
    if (token) await tokenDelivery?.sendRecovery(email, token)
    await audit.record({ event_type: 'recovery_requested', actor_type: 'ip', client_ip: anonymous })
    writeJson(response, 202, { accepted: true })
    return true
  }
  if (request.method === 'POST' && path === '/v1/recovery/complete' && accounts) {
    const body = requireRecord(await readJsonBody(request))
    const accountId = accounts instanceof AccountService
      ? await accounts.recoverAccount(requireString(body.token), requireString(body.password))
      : (await accounts.completeRecovery(requireString(body.token), requireString(body.password))).accountId
    realtime.revokeAccount(accountId)
    await options.notificationPreferences?.set(accountId, null)
    await audit.record({ event_type: 'recovery_completed', actor_type: 'ip', client_ip: anonymous })
    await audit.record({ event_type: 'endpoint_revoked', actor_type: 'account', actor_id: accountId, client_ip: anonymous, details: { reason: 'account_recovery' } })
    response.writeHead(204).end()
    return true
  }
  if (request.method === 'GET' && path === '/v1/recovery/history' && accounts) {
    const accountId = await authenticateAccount(request, accounts)
    if (!await enforceQuota(`account:${accountId}`, 120, 15 * 60_000, 'account', accountId, response, path)) return true
    const messages = await options.store.listForRecipient(recoveryRecipient(accountId))
    await audit.record({
      event_type: 'recovery_history_accessed',
      actor_type: 'account',
      actor_id: accountId,
      client_ip: anonymous,
      details: { encrypted_message_count: messages.length },
    })
    writeJson(response, 200, { messages })
    return true
  }
  if (request.method === 'POST' && path === '/v1/pairing/start' && pairing) {
    const body = requireRecord(await readJsonBody(request))
    const challenge = pairing.start(requireString(body.device_endpoint_id), requireString(body.device_name), requireString(body.device_public_key))
    await audit.record({
      event_type: 'pairing_initiated',
      actor_type: 'endpoint',
      actor_id: requireString(body.device_endpoint_id),
      client_ip: anonymous,
    })
    writeJson(response, 201, challenge)
    return true
  }
  if (request.method === 'POST' && path === '/v1/pairing/claim' && pairing && accounts) {
    const accountId = await authenticateAccount(request, accounts)
    if (!await enforceQuota(`account:${accountId}`, 120, 15 * 60_000, 'account', accountId, response, path)) return true
    const body = requireRecord(await readJsonBody(request))
    const claim = await pairing.claim(accountId, requireString(body.pairing_id), requireString(body.secret), requireString(body.client_public_key))
    await audit.record({ event_type: 'pairing_confirmed', actor_type: 'account', actor_id: accountId, client_ip: anonymous })
    writeJson(response, 200, claim)
    return true
  }
  if (request.method === 'POST' && path === '/v1/pairing/device-confirm' && pairing) {
    const body = requireRecord(await readJsonBody(request))
    const result = await pairing.confirmOnDevice(requireString(body.pairing_id), requireString(body.secret))
    await audit.record({
      event_type: 'pairing_device_confirmed',
      actor_type: 'ip',
      client_ip: anonymous,
      details: { pairing_id: requireString(body.pairing_id) },
    })
    writeJson(response, 200, result)
    return true
  }
  if (request.method === 'POST' && path === '/v1/pairing/client-complete' && pairing && accounts) {
    const accountId = await authenticateAccount(request, accounts)
    if (!await enforceQuota(`account:${accountId}`, 120, 15 * 60_000, 'account', accountId, response, path)) return true
    const body = requireRecord(await readJsonBody(request))
    const result = await pairing.completeForClient(accountId, requireString(body.pairing_id))
    await audit.record({
      event_type: 'pairing_client_completed',
      actor_type: 'account',
      actor_id: accountId,
      client_ip: anonymous,
    })
    writeJson(response, 200, result)
    return true
  }

  return false
}

// ---------------------------------------------------------------------------
// Route: authenticated (endpoint-token) endpoints
// ---------------------------------------------------------------------------

async function routeAuthenticated(
  request: IncomingMessage,
  response: ServerResponse,
  endpointId: string,
  options: RelayServerOptions,
  audit: AuditLog,
  anonymousIp: string,
  realtime: RealtimeHub,
  dispatchAttention: (endpointId: string) => Promise<void>,
): Promise<void> {
  const { store, authenticator, wake } = options
  const url = new URL(request.url ?? '/', 'http://relay.local')
  const wakeMatch = request.method === 'POST' && url.pathname.match(/^\/v1\/wake\/([A-Za-z0-9_-]{1,128})$/u)
  if (request.method === 'POST' && url.pathname === '/v1/attention') {
    if ((await readRawBody(request)).length !== 0) throw new TypeError('Attention trigger must contain no project content.')
    await dispatchAttention(endpointId)
    writeJson(response, 202, { accepted: true })
    return
  }
  if (request.method === 'POST' && url.pathname === '/v1/endpoints/revoke') {
    const body = requireRecord(await readJsonBody(request))
    const target = requireString(body.endpoint_id)
    const accountId = await authenticator.accountForEndpoint(endpointId)
    if (!accountId || target !== endpointId && await authenticator.accountForEndpoint(target) !== accountId) {
      writeJson(response, 403, { error: 'target_mismatch' })
      return
    }
    await authenticator.revokeEndpoint?.(target)
    realtime.revokeEndpoint(target)
    await audit.record({ event_type: 'endpoint_revoked', actor_type: 'endpoint', actor_id: endpointId, details: { target_endpoint: target, reason: 'local_disable' } })
    response.writeHead(204).end()
    return
  }
  if (request.method === 'POST' && url.pathname === '/v1/realtime-ticket') {
    const body = requireRecord(await readJsonBody(request))
    const cursor = body.cursor === undefined ? undefined : requireString(body.cursor)
    if (cursor && cursor.length > 128) throw new TypeError('Realtime cursor is too long.')
    const issued = await realtime.issueTicket(endpointId, cursor)
    writeJson(response, 201, { ticket: issued.ticket, expires_at: issued.expiresAt })
    return
  }
  if (wakeMatch) {
    const targetEndpoint = wakeMatch[1]
    const accountId = await authenticator.accountForEndpoint(endpointId)
    const targetAccountId = await authenticator.accountForEndpoint(targetEndpoint)
    if (!accountId || targetAccountId !== accountId) {
      writeJson(response, 403, { error: 'target_mismatch' })
      return
    }
    const outcome = wake ? await wake.requestWake(targetEndpoint) : 'wake_unsupported'
    await audit.record({
      event_type: 'wake_requested',
      actor_type: 'endpoint',
      actor_id: endpointId,
      client_ip: anonymousIp,
      details: { target_endpoint: targetEndpoint, outcome },
    })
    writeJson(response, 202, { outcome })
    return
  }
  if (request.method === 'POST' && url.pathname === '/v1/messages') {
    const value = await readJsonBody(request)
    if (!isRecord(value) || value.sender_endpoint_id !== endpointId) {
      writeJson(response, 403, { error: 'sender_mismatch' })
      return
    }
    if (typeof value.recipient_endpoint_id === 'string' && value.recipient_endpoint_id.startsWith('recovery_')) {
      const accountId = await authenticator.accountForEndpoint(endpointId)
      if (!accountId || value.recipient_endpoint_id !== recoveryRecipient(accountId) || value.message_type_class !== 'report') {
        writeJson(response, 403, { error: 'target_mismatch' })
        return
      }
    }
    const stored = await store.put(value)
    await realtime.notify(stored.recipient_endpoint_id)
    if (stored.message_type_class === 'instruction' || stored.message_type_class === 'approval') {
      await audit.record({ event_type: 'control_action', actor_type: 'endpoint', actor_id: endpointId, client_ip: anonymousIp, details: { message_class: stored.message_type_class, recipient_endpoint_id: stored.recipient_endpoint_id } })
    }
    writeJson(response, 202, { message_id: stored.message_id })
    return
  }

  if (request.method === 'GET' && url.pathname === '/v1/messages') {
    const messages = await store.listForRecipient(endpointId)
    writeJson(response, 200, { messages, cursor: cursorFor(messages) })
    return
  }

  const deleteMatch = request.method === 'DELETE' && url.pathname.match(/^\/v1\/messages\/([A-Za-z0-9_-]{1,128})$/u)
  if (deleteMatch) {
    const deleted = await store.deleteForRecipient(endpointId, deleteMatch[1])
    response.writeHead(deleted ? 204 : 404).end()
    return
  }

  writeJson(response, 404, { error: 'not_found' })
}

function recoveryRecipient(accountId: string): string {
  return `recovery_${accountId}`
}

// ---------------------------------------------------------------------------
// IP helpers
// ---------------------------------------------------------------------------

/**
 * Extract the real client IP, honouring standard proxy headers.
 *
 * Trust order: X-Forwarded-For (first value) → CF-Connecting-IP → X-Real-IP → socket.
 *
 * IMPORTANT: Only enable proxy-header trust when the relay is running behind a
 * trusted reverse-proxy. For single-host deployments the socket address is authoritative.
 */
function extractClientIp(request: IncomingMessage, trustProxy = false): string {
  if (!trustProxy) return request.socket.remoteAddress ?? 'unknown'
  // X-Forwarded-For may be a comma-separated list; take the leftmost (client) entry.
  const xff = request.headers['x-forwarded-for']
  if (typeof xff === 'string') {
    const first = xff.split(',')[0].trim()
    if (isValidIp(first)) return first
  }
  const cf = request.headers['cf-connecting-ip']
  if (typeof cf === 'string' && isValidIp(cf.trim())) return cf.trim()
  const xri = request.headers['x-real-ip']
  if (typeof xri === 'string' && isValidIp(xri.trim())) return xri.trim()
  return request.socket.remoteAddress ?? 'unknown'
}

/** Validates that a string looks like a plain IPv4 or IPv6 address. */
function isValidIp(value: string): boolean {
  // IPv4
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(value)) return true
  // IPv6 (simplified; allows compressed forms)
  if (/^[0-9a-fA-F:]{2,39}$/.test(value)) return true
  return false
}

/**
 * Anonymise an IP address by zeroing the last octet (IPv4) or the last 64 bits (IPv6).
 * This reduces precision while still allowing per-subnet rate limiting.
 */
function anonymiseIp(ip: string): string {
  if (!ip || ip === 'unknown') return 'unknown'
  // IPv4: zero last octet
  const v4 = ip.match(/^(\d{1,3}\.\d{1,3}\.\d{1,3})\.\d{1,3}$/)
  if (v4) return `${v4[1]}.0`
  // IPv6: zero last four groups (keep first four)
  const v6parts = ip.split(':')
  if (v6parts.length >= 4) return `${v6parts.slice(0, 4).join(':')}:0:0:0:0`
  return ip  // fallback: return as-is (e.g. 'unknown' or malformed)
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
  const body = await readRawBody(request)
  try {
    return JSON.parse(body.toString('utf8')) as unknown
  } catch {
    throw new RequestBodyError(400, 'invalid_json')
  }
}

async function readRawBody(request: IncomingMessage): Promise<Buffer> {
  const declaredLength = Number(request.headers['content-length'] ?? 0)
  if (declaredLength > maximumBodyBytes) throw new RequestBodyError(413, 'body_too_large')

  const chunks: Buffer[] = []
  let length = 0
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    length += buffer.length
    if (length > maximumBodyBytes) throw new RequestBodyError(413, 'body_too_large')
    chunks.push(buffer)
  }

  return Buffer.concat(chunks)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function requireRecord(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) throw new TypeError('JSON object is required.')
  return value
}

function requireString(value: unknown): string {
  if (typeof value !== 'string' || value.length === 0) throw new TypeError('Non-empty string is required.')
  return value
}

async function authenticateAccount(request: IncomingMessage, accounts: AccountService | PostgresAccountStore): Promise<string> {
  const token = request.headers.authorization?.match(/^Bearer ([A-Za-z0-9._~-]+)$/u)?.[1]
  const accountId = token ? await accounts.authenticateSession(token) : null
  if (!accountId) throw new AuthenticationError()
  return accountId
}

function applyHeaders(response: ServerResponse, allowedOrigin?: string): void {
  response.setHeader('content-type', 'application/json; charset=utf-8')
  response.setHeader('cache-control', 'no-store')
  response.setHeader('x-content-type-options', 'nosniff')
  response.setHeader('referrer-policy', 'no-referrer')
  if (allowedOrigin) {
    response.setHeader('access-control-allow-origin', allowedOrigin)
    response.setHeader('access-control-allow-headers', 'authorization, content-type')
    response.setHeader('access-control-allow-methods', 'GET, POST, PUT, DELETE, OPTIONS')
    response.setHeader('vary', 'origin')
  }
}

function writeJson(response: ServerResponse, status: number, value: unknown): void {
  if (response.headersSent) return
  response.writeHead(status).end(JSON.stringify(value))
}

class RequestBodyError extends Error {
  constructor(readonly statusCode: number, readonly code: string) { super(code) }
}
