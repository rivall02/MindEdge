import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { IncomingHttpHeaders } from 'node:http'
import type { AuditEventType, AuditLog } from './audit-log.js'

export type TokenEmailKind = 'verification' | 'recovery'

export interface EmailDeliveryObservation {
  event: 'attempt' | 'retry' | 'sent' | 'failed' | 'delivered' | 'delayed' | 'bounced'
  kind?: TokenEmailKind
  attempt?: number
  statusCode?: number
  providerMessageId?: string
}

export interface EmailDeliveryObserver {
  record(observation: EmailDeliveryObservation): void | Promise<void>
}

export interface ResendTokenDeliveryOptions {
  apiKey: string
  from: string
  publicAppUrl: string
  observer?: EmailDeliveryObserver
  fetchImpl?: typeof fetch
  sleep?: (milliseconds: number) => Promise<void>
  maximumAttempts?: number
}

export class ResendTokenDelivery {
  readonly #apiKey: string
  readonly #from: string
  readonly #appUrl: URL
  readonly #observer?: EmailDeliveryObserver
  readonly #fetch: typeof fetch
  readonly #sleep: (milliseconds: number) => Promise<void>
  readonly #maximumAttempts: number

  constructor(options: ResendTokenDeliveryOptions) {
    if (!options.apiKey || !options.from) throw new TypeError('Resend API key and sender are required.')
    this.#apiKey = options.apiKey
    this.#from = options.from
    this.#appUrl = requireHttpsUrl(options.publicAppUrl)
    this.#observer = options.observer
    this.#fetch = options.fetchImpl ?? fetch
    this.#sleep = options.sleep ?? ((milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds)))
    this.#maximumAttempts = options.maximumAttempts ?? 3
    if (!Number.isInteger(this.#maximumAttempts) || this.#maximumAttempts < 1 || this.#maximumAttempts > 5) {
      throw new TypeError('Email delivery attempts must be between 1 and 5.')
    }
  }

  sendVerification(email: string, token: string): Promise<void> {
    return this.#send('verification', email, token)
  }

  sendRecovery(email: string, token: string): Promise<void> {
    return this.#send('recovery', email, token)
  }

  async #send(kind: TokenEmailKind, email: string, token: string): Promise<void> {
    const link = new URL(this.#appUrl)
    link.searchParams.set(kind === 'verification' ? 'verify' : 'recovery', token)
    const copy = emailCopy(kind, link.toString())
    const idempotencyKey = `mindedge-${kind}-${createHash('sha256').update(token).digest('hex').slice(0, 32)}`
    const payload = JSON.stringify({
      from: this.#from,
      to: [email],
      subject: copy.subject,
      text: copy.text,
      html: copy.html,
      tags: [{ name: 'category', value: `mindedge_${kind}` }],
    })

    let lastStatus: number | undefined
    let finalAttempt = 0
    for (let attempt = 1; attempt <= this.#maximumAttempts; attempt++) {
      finalAttempt = attempt
      await this.#observe({ event: 'attempt', kind, attempt })
      try {
        const response = await this.#fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            authorization: `Bearer ${this.#apiKey}`,
            'content-type': 'application/json',
            'idempotency-key': idempotencyKey,
          },
          body: payload,
        })
        lastStatus = response.status
        const body = await response.json().catch(() => ({})) as { id?: unknown; name?: unknown; code?: unknown }
        if (response.ok && typeof body.id === 'string') {
          await this.#observe({ event: 'sent', kind, attempt, statusCode: response.status, providerMessageId: body.id })
          return
        }
        if (!isRetryable(response.status, body) || attempt === this.#maximumAttempts) break
      } catch {
        if (attempt === this.#maximumAttempts) break
      }
      await this.#observe({ event: 'retry', kind, attempt, statusCode: lastStatus })
      await this.#sleep(250 * 4 ** (attempt - 1))
    }

    await this.#observe({ event: 'failed', kind, attempt: finalAttempt, statusCode: lastStatus })
    throw new Error(`Email delivery failed${lastStatus ? ` with status ${lastStatus}` : ''}.`)
  }

  #observe(observation: EmailDeliveryObservation): Promise<void> {
    return Promise.resolve(this.#observer?.record(observation))
  }
}

export class AuditEmailDeliveryObserver implements EmailDeliveryObserver {
  constructor(readonly audit: AuditLog) {}

  record(observation: EmailDeliveryObservation): void | Promise<void> {
    const eventTypes: Record<EmailDeliveryObservation['event'], AuditEventType> = {
      attempt: 'email_delivery_attempt',
      retry: 'email_delivery_retry',
      sent: 'email_delivery_sent',
      failed: 'email_delivery_failed',
      delivered: 'email_delivery_delivered',
      delayed: 'email_delivery_delayed',
      bounced: 'email_delivery_bounced',
    }
    return this.audit.record({
      event_type: eventTypes[observation.event],
      actor_type: 'system',
      details: {
        kind: observation.kind,
        attempt: observation.attempt,
        status_code: observation.statusCode,
        provider_message_id: observation.providerMessageId,
      },
    })
  }
}

export class ConsoleEmailDeliveryObserver implements EmailDeliveryObserver {
  record(observation: EmailDeliveryObservation): void {
    console.info(JSON.stringify({ component: 'email_delivery', ...observation }))
  }
}

export class ResendWebhookHandler {
  readonly #secret: Buffer
  readonly #observer: EmailDeliveryObserver
  readonly #now: () => number

  constructor(signingSecret: string, observer: EmailDeliveryObserver, now: () => number = () => Date.now()) {
    if (!signingSecret.startsWith('whsec_')) throw new TypeError('Resend webhook secret must use whsec_ format.')
    this.#secret = Buffer.from(signingSecret.slice(6), 'base64')
    if (this.#secret.length < 24) throw new TypeError('Resend webhook secret is invalid.')
    this.#observer = observer
    this.#now = now
  }

  async handle(rawBody: Buffer, headers: IncomingHttpHeaders): Promise<void> {
    const messageId = singleHeader(headers['svix-id'])
    const timestamp = singleHeader(headers['svix-timestamp'])
    const signatures = singleHeader(headers['svix-signature'])
    if (!messageId || !timestamp || !signatures || messageId.includes('.')) throw new WebhookVerificationError()
    const timestampSeconds = Number(timestamp)
    if (!Number.isFinite(timestampSeconds) || Math.abs(this.#now() - timestampSeconds * 1000) > 5 * 60_000) {
      throw new WebhookVerificationError()
    }
    const expected = createHmac('sha256', this.#secret)
      .update(messageId).update('.').update(timestamp).update('.').update(rawBody).digest()
    const valid = signatures.split(' ').some((candidate) => {
      const [version, encoded] = candidate.split(',', 2)
      if (version !== 'v1' || !encoded) return false
      const supplied = Buffer.from(encoded, 'base64')
      return supplied.length === expected.length && timingSafeEqual(supplied, expected)
    })
    if (!valid) throw new WebhookVerificationError()

    let body: { type?: unknown; data?: { email_id?: unknown; tags?: unknown } }
    try {
      body = JSON.parse(rawBody.toString('utf8')) as typeof body
    } catch {
      throw new WebhookVerificationError()
    }
    const event = mapProviderEvent(body.type)
    if (!event) return
    await this.#observer.record({
      event,
      kind: readKind(body.data?.tags),
      providerMessageId: typeof body.data?.email_id === 'string' ? body.data.email_id : undefined,
    })
  }
}

export class WebhookVerificationError extends Error {
  constructor() { super('Email provider webhook verification failed.') }
}

function emailCopy(kind: TokenEmailKind, link: string): { subject: string; text: string; html: string } {
  const verification = kind === 'verification'
  const action = verification ? 'Verify email' : 'Recover account'
  const lifetime = verification ? '30 minutes' : '15 minutes'
  const intro = verification
    ? 'Verify your email address to finish setting up MindEdge.'
    : 'Use this link to choose a new MindEdge password. Completing recovery revokes every active session and paired device.'
  const safeLink = escapeHtml(link)
  return {
    subject: verification ? 'Verify your MindEdge email' : 'Recover your MindEdge account',
    text: `${intro}\n\n${action}: ${link}\n\nThis one-time link expires in ${lifetime}. If you did not request it, ignore this email.`,
    html: `<p>${escapeHtml(intro)}</p><p><a href="${safeLink}">${action}</a></p><p>This one-time link expires in ${lifetime}. If you did not request it, ignore this email.</p>`,
  }
}

function requireHttpsUrl(value: string): URL {
  const url = new URL(value)
  if (url.protocol !== 'https:' || url.username || url.password) throw new TypeError('Public app URL must be an HTTPS URL without credentials.')
  return url
}

function isRetryable(status: number, body: { name?: unknown; code?: unknown }): boolean {
  if (status === 408 || status === 429 || status >= 500) return true
  const code = typeof body.name === 'string' ? body.name : body.code
  return status === 409 && code === 'concurrent_idempotent_requests'
}

function singleHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

function mapProviderEvent(value: unknown): EmailDeliveryObservation['event'] | null {
  if (value === 'email.delivered') return 'delivered'
  if (value === 'email.delivery_delayed') return 'delayed'
  if (value === 'email.bounced' || value === 'email.failed' || value === 'email.suppressed') return 'bounced'
  return null
}

function readKind(tags: unknown): TokenEmailKind | undefined {
  if (Array.isArray(tags)) {
    const category = tags.find((tag) => tag && typeof tag === 'object' && (tag as Record<string, unknown>).name === 'category')
    return readKind({ category: category && (category as Record<string, unknown>).value })
  }
  if (!tags || typeof tags !== 'object') return undefined
  const value = (tags as Record<string, unknown>).category
  if (value === 'mindedge_verification') return 'verification'
  if (value === 'mindedge_recovery') return 'recovery'
  return undefined
}

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
}
