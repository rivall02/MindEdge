import type { NotificationSink } from './server.js'

const genericMessage = 'A MindEdge project needs attention. Open MindEdge to review it securely.'

/** Opt-in generic webhook integration. No project content or ciphertext is forwarded. */
export class GenericWebhookNotificationSink implements NotificationSink {
  constructor(readonly webhookUrl: string, readonly bearerToken?: string) {}

  async notify(trigger: { endpointId: string; kind: 'attention_required' }): Promise<void> {
    const response = await fetch(this.webhookUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(this.bearerToken ? { authorization: `Bearer ${this.bearerToken}` } : {}),
      },
      body: JSON.stringify({ channel_event: trigger.kind, endpoint_id: trigger.endpointId, message: genericMessage }),
    })
    if (!response.ok) throw new Error(`Notification webhook failed with status ${response.status}.`)
  }
}

export { genericMessage }
