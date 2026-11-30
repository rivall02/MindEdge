import type { WakeSink } from './server.js'

/** Calls an operator-configured Wake-on-LAN gateway; acknowledgement never implies the device woke. */
export class WebhookWakeSink implements WakeSink {
  constructor(readonly webhookUrl: string, readonly bearerToken?: string) {}

  async requestWake(endpointId: string): Promise<'wake_signal_sent_unconfirmed' | 'wake_failed'> {
    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST', headers: {
          'content-type': 'application/json',
          ...(this.bearerToken ? { authorization: `Bearer ${this.bearerToken}` } : {}),
        },
        body: JSON.stringify({ endpoint_id: endpointId, action: 'wake' }),
      })
      return response.ok ? 'wake_signal_sent_unconfirmed' : 'wake_failed'
    } catch { return 'wake_failed' }
  }
}
