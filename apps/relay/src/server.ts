import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http'
import { AccountConflictError, AccountService, AuthenticationError, EmailNotVerifiedError } from './account-service.js'
import { EndpointAuthenticator } from './endpoint-authenticator.js'
import { type RelayStore, RelayPolicyError, RelayReplayError, RelayValidationError } from './relay-store.js'
import { PairingError, PairingPendingError, PairingService } from './pairing-service.js'

const maximumBodyBytes = 256 * 1024

export interface RelayServerOptions {
  store: RelayStore
  authenticator: EndpointAuthenticator
  accounts?: AccountService
  pairing?: PairingService
  tokenDelivery?: TokenDelivery
  allowedOrigin?: string
  notifications?: NotificationSink
  wake?: WakeSink
}

export interface TokenDelivery {
  sendVerification(email: string, token: string): void | Promise<void>
  sendRecovery(email: string, token: string): void | Promise<void>
}

export interface NotificationSink {
  notify(trigger: { endpointId: string; kind: 'attention_required' }): void | Promise<void>
}

export interface WakeSink {
  requestWake(endpointId: string): Promise<'wake_signal_sent_unconfirmed' | 'wake_unsupported' | 'wake_failed'>
}

export function createRelayServer(options: RelayServerOptions): Server {
  const limiter = new FixedWindowRateLimiter()
  return createServer(async (request, response) => {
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
    const sensitive = path === '/v1/sessions' || path.startsWith('/v1/recovery') || path.startsWith('/v1/accounts')
    const limit = sensitive ? 10 : 120
    const windowMs = sensitive ? 15 * 60_000 : 60_000
    if (!limiter.take(`${request.socket.remoteAddress ?? 'unknown'}:${path}`, limit, windowMs)) {
      response.setHeader('retry-after', String(Math.ceil(windowMs / 1000)))
      writeJson(response, 429, { error: 'rate_limited' })
      return
    }

    try {
      if (await routePublic(request, response, options)) return
      const endpointId = options.authenticator.authenticate(request.headers.authorization)
      if (!endpointId) {
        writeJson(response, 401, { error: 'unauthorized' })
        return
      }
      await routeAuthenticated(request, response, endpointId, options.store, options.authenticator, options.notifications, options.wake)
    } catch (error) {
      if (error instanceof RequestBodyError) writeJson(response, error.statusCode, { error: error.code })
      else if (error instanceof AccountConflictError) writeJson(response, 409, { error: 'account_exists' })
      else if (error instanceof EmailNotVerifiedError) writeJson(response, 403, { error: 'email_not_verified' })
      else if (error instanceof AuthenticationError) writeJson(response, 401, { error: 'authentication_failed' })
      else if (error instanceof PairingPendingError) writeJson(response, 409, { error: 'device_confirmation_pending' })
      else if (error instanceof PairingError) writeJson(response, 400, { error: 'pairing_rejected' })
      else if (error instanceof TypeError) writeJson(response, 400, { error: 'invalid_input' })
      else if (error instanceof RelayValidationError) writeJson(response, 400, { error: 'invalid_envelope' })
      else if (error instanceof RelayPolicyError) writeJson(response, 422, { error: 'relay_policy_rejected' })
      else if (error instanceof RelayReplayError) writeJson(response, 409, { error: 'replay_rejected' })
      else writeJson(response, 500, { error: 'internal_error' })
    }
  })
}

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

async function routePublic(
  request: IncomingMessage,
  response: ServerResponse,
  options: RelayServerOptions,
): Promise<boolean> {
  const path = new URL(request.url ?? '/', 'http://relay.local').pathname
  const { accounts, pairing, tokenDelivery } = options

  if (request.method === 'POST' && path === '/v1/accounts' && accounts) {
    const body = requireRecord(await readJsonBody(request))
    const email = requireString(body.email)
    const registered = await accounts.register(email, requireString(body.password))
    await tokenDelivery?.sendVerification(email, registered.verificationToken)
    writeJson(response, 201, { account_id: registered.accountId, verification_required: true })
    return true
  }
  if (request.method === 'POST' && path === '/v1/accounts/verify' && accounts) {
    const body = requireRecord(await readJsonBody(request))
    accounts.verifyEmail(requireString(body.token))
    response.writeHead(204).end()
    return true
  }
  if (request.method === 'POST' && path === '/v1/sessions' && accounts) {
    const body = requireRecord(await readJsonBody(request))
    const session = await accounts.login(requireString(body.email), requireString(body.password))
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
    const token = accounts.requestRecovery(email)
    if (token) await tokenDelivery?.sendRecovery(email, token)
    writeJson(response, 202, { accepted: true })
    return true
  }
  if (request.method === 'POST' && path === '/v1/recovery/complete' && accounts) {
    const body = requireRecord(await readJsonBody(request))
    await accounts.recoverAccount(requireString(body.token), requireString(body.password))
    response.writeHead(204).end()
    return true
  }
  if (request.method === 'POST' && path === '/v1/pairing/start' && pairing) {
    const body = requireRecord(await readJsonBody(request))
    const challenge = pairing.start(requireString(body.device_endpoint_id), requireString(body.device_name), requireString(body.device_public_key))
    writeJson(response, 201, challenge)
    return true
  }
  if (request.method === 'POST' && path === '/v1/pairing/claim' && pairing && accounts) {
    const accountId = authenticateAccount(request, accounts)
    const body = requireRecord(await readJsonBody(request))
    writeJson(response, 200, pairing.claim(accountId, requireString(body.pairing_id), requireString(body.secret), requireString(body.client_public_key)))
    return true
  }
  if (request.method === 'POST' && path === '/v1/pairing/device-confirm' && pairing) {
    const body = requireRecord(await readJsonBody(request))
    writeJson(response, 200, pairing.confirmOnDevice(requireString(body.pairing_id), requireString(body.secret)))
    return true
  }
  if (request.method === 'POST' && path === '/v1/pairing/client-complete' && pairing && accounts) {
    const accountId = authenticateAccount(request, accounts)
    const body = requireRecord(await readJsonBody(request))
    writeJson(response, 200, pairing.completeForClient(accountId, requireString(body.pairing_id)))
    return true
  }

  return false
}

async function routeAuthenticated(
  request: IncomingMessage,
  response: ServerResponse,
  endpointId: string,
  store: RelayStore,
  authenticator: EndpointAuthenticator,
  notifications?: NotificationSink,
  wake?: WakeSink,
): Promise<void> {
  const url = new URL(request.url ?? '/', 'http://relay.local')
  const wakeMatch = request.method === 'POST' && url.pathname.match(/^\/v1\/wake\/([A-Za-z0-9_-]{1,128})$/u)
  if (wakeMatch) {
    const targetEndpoint = wakeMatch[1]
    const accountId = authenticator.accountForEndpoint(endpointId)
    if (!accountId || authenticator.accountForEndpoint(targetEndpoint) !== accountId) {
      writeJson(response, 403, { error: 'target_mismatch' })
      return
    }
    const outcome = wake ? await wake.requestWake(targetEndpoint) : 'wake_unsupported'
    writeJson(response, 202, { outcome })
    return
  }
  if (request.method === 'POST' && url.pathname === '/v1/messages') {
    const value = await readJsonBody(request)
    if (!isRecord(value) || value.sender_endpoint_id !== endpointId) {
      writeJson(response, 403, { error: 'sender_mismatch' })
      return
    }
    const stored = store.put(value)
    if (stored.message_type_class === 'approval') {
      await notifications?.notify({ endpointId: stored.recipient_endpoint_id, kind: 'attention_required' })
    }
    writeJson(response, 202, { message_id: stored.message_id })
    return
  }

  if (request.method === 'GET' && url.pathname === '/v1/messages') {
    writeJson(response, 200, { messages: store.listForRecipient(endpointId) })
    return
  }

  const deleteMatch = request.method === 'DELETE' && url.pathname.match(/^\/v1\/messages\/([A-Za-z0-9_-]{1,128})$/u)
  if (deleteMatch) {
    const deleted = store.deleteForRecipient(endpointId, deleteMatch[1])
    response.writeHead(deleted ? 204 : 404).end()
    return
  }

  writeJson(response, 404, { error: 'not_found' })
}

async function readJsonBody(request: IncomingMessage): Promise<unknown> {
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

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown
  } catch {
    throw new RequestBodyError(400, 'invalid_json')
  }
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

function authenticateAccount(request: IncomingMessage, accounts: AccountService): string {
  const token = request.headers.authorization?.match(/^Bearer ([A-Za-z0-9._~-]+)$/u)?.[1]
  const accountId = token ? accounts.authenticateSession(token) : null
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
    response.setHeader('access-control-allow-methods', 'GET, POST, DELETE, OPTIONS')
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
