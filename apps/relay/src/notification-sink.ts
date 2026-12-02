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

async function sendWithRetry(url: string, headers: Record<string, string>, body: unknown, fetchImpl: typeof fetch): Promise<void> {
  for (let attempt = 0; attempt < 3; attempt++) {
    let response: Response
    try {
      response = await fetchImpl(url, {
        method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(10_000),
      })
    } catch {
      if (attempt === 2) throw new Error('Notification provider is unavailable.')
      await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)))
      continue
    }
    if (response.ok) return
    if (attempt === 2 || response.status !== 429 && response.status < 500)
      throw new Error(`Notification provider rejected the generic trigger (${response.status}).`)
    await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)))
  }
}

export class TelegramNotificationSink implements NotificationSink {
  constructor(readonly botToken: string, readonly chatId: string, readonly fetchImpl: typeof fetch = fetch) {
    if (!botToken || !chatId) throw new TypeError('Telegram bot token and chat ID are required.')
  }

  async notify(_trigger: { endpointId: string; kind: 'attention_required' }): Promise<void> {
    await sendWithRetry(`https://api.telegram.org/bot${this.botToken}/sendMessage`,
      { 'content-type': 'application/json' }, { chat_id: this.chatId, text: genericMessage }, this.fetchImpl)
  }
}

export class WhatsAppTemplateNotificationSink implements NotificationSink {
  constructor(readonly accessToken: string, readonly phoneNumberId: string, readonly recipient: string,
    readonly templateName: string, readonly templateLanguage: string, readonly graphApiVersion: string,
    readonly fetchImpl: typeof fetch = fetch) {
    if (![accessToken, phoneNumberId, recipient, templateName, templateLanguage].every(Boolean) ||
        !/^v\d+\.\d+$/u.test(graphApiVersion)) throw new TypeError('Complete WhatsApp template configuration is required.')
  }

  async notify(_trigger: { endpointId: string; kind: 'attention_required' }): Promise<void> {
    await sendWithRetry(`https://graph.facebook.com/${this.graphApiVersion}/${encodeURIComponent(this.phoneNumberId)}/messages`,
      { 'content-type': 'application/json', authorization: `Bearer ${this.accessToken}` },
      { messaging_product: 'whatsapp', to: this.recipient, type: 'template',
        template: { name: this.templateName, language: { code: this.templateLanguage } } }, this.fetchImpl)
  }
}
