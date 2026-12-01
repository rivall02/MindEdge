import type { AsyncRateLimiter, AsyncRelayStore } from './server.js'
import type { RelayStore } from './relay-store.js'

export type OperationalAlert =
  | { kind: 'health_snapshot'; status: 'ok'; queue_depth: number }
  | { kind: 'expiry_purge'; removed_count: number; queue_depth: number }
  | { kind: 'abuse_detected'; scope: 'ip' | 'account' | 'endpoint'; path: string }

export interface OperationalAlertSink {
  notify(alert: OperationalAlert): void | Promise<void>
}

/** Sends metadata-only operational events to an operator-controlled endpoint. */
export class WebhookOperationalAlertSink implements OperationalAlertSink {
  constructor(readonly webhookUrl: string, readonly bearerToken?: string) {}

  async notify(alert: OperationalAlert): Promise<void> {
    const response = await fetch(this.webhookUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(this.bearerToken ? { authorization: `Bearer ${this.bearerToken}` } : {}),
      },
      body: JSON.stringify({ service: 'mindedge-relay', ...alert }),
    })
    if (!response.ok) throw new Error(`Operational alert webhook failed with status ${response.status}.`)
  }
}

export interface PurgeableRateLimiter extends AsyncRateLimiter {
  purgeStale(maxAgeMs?: number): Promise<number>
}

export class RelayOperationalMonitor {
  constructor(
    readonly store: RelayStore | AsyncRelayStore,
    readonly alerts: OperationalAlertSink,
    readonly rateLimiter?: PurgeableRateLimiter,
  ) {}

  async sample(): Promise<{ queueDepth: number; expiredRemoved: number; staleLimitsRemoved: number }> {
    const expiredRemoved = await this.store.purgeExpired()
    const staleLimitsRemoved = this.rateLimiter ? await this.rateLimiter.purgeStale() : 0
    const queueDepth = typeof this.store.size === 'function'
      ? await this.store.size()
      : this.store.size

    if (expiredRemoved > 0) {
      await deliverOperationalAlert(this.alerts, {
        kind: 'expiry_purge',
        removed_count: expiredRemoved,
        queue_depth: queueDepth,
      })
    }
    await deliverOperationalAlert(this.alerts, { kind: 'health_snapshot', status: 'ok', queue_depth: queueDepth })
    return { queueDepth, expiredRemoved, staleLimitsRemoved }
  }
}

/** Alert delivery is best-effort and must never interrupt the encrypted relay path. */
export async function deliverOperationalAlert(sink: OperationalAlertSink | undefined, alert: OperationalAlert): Promise<void> {
  if (!sink) return
  try { await sink.notify(alert) }
  catch (error) {
    const message = error instanceof Error ? error.message : 'unknown failure'
    console.error(`MindEdge operational alert delivery failed: ${message}`)
  }
}
