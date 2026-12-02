import type { EncryptedEnvelope } from '@mindedge/contracts'

export interface AccountSession {
  accountId: string
  sessionToken: string
  expiresAt: string
  relayUrl: string
}

export type NotificationChannel = 'telegram' | 'whatsapp'
export interface NotificationPreference {
  channel: NotificationChannel | null
  available_channels: NotificationChannel[]
}

export class AccountClient {
  readonly #baseUrl: string

  constructor(baseUrl: string) {
    this.#baseUrl = baseUrl.replace(/\/+$/u, '')
  }

  async register(email: string, password: string, signal?: AbortSignal): Promise<void> {
    const response = await this.#post('/v1/accounts', { email, password }, signal)
    if (response.status !== 201) throw await AccountClientError.fromResponse(response)
  }

  async login(email: string, password: string, signal?: AbortSignal): Promise<AccountSession> {
    const response = await this.#post('/v1/sessions', { email, password }, signal)
    if (!response.ok) throw await AccountClientError.fromResponse(response)
    const body = await response.json() as Record<string, unknown>
    if (typeof body.account_id !== 'string' || typeof body.session_token !== 'string' || typeof body.expires_at !== 'string') {
      throw new AccountClientError('The relay returned an invalid session.', 'invalid_response')
    }
    return {
      accountId: body.account_id,
      sessionToken: body.session_token,
      expiresAt: body.expires_at,
      relayUrl: this.#baseUrl,
    }
  }

  async verifyEmail(token: string, signal?: AbortSignal): Promise<void> {
    const response = await this.#post('/v1/accounts/verify', { token }, signal)
    if (response.status !== 204) throw await AccountClientError.fromResponse(response)
  }

  async requestRecovery(email: string, signal?: AbortSignal): Promise<void> {
    const response = await this.#post('/v1/recovery', { email }, signal)
    if (response.status !== 202) throw await AccountClientError.fromResponse(response)
  }

  async completeRecovery(token: string, password: string, signal?: AbortSignal): Promise<void> {
    const response = await this.#post('/v1/recovery/complete', { token, password }, signal)
    if (response.status !== 204) throw await AccountClientError.fromResponse(response)
  }

  async loadRecoveryHistory(session: AccountSession, signal?: AbortSignal): Promise<EncryptedEnvelope[]> {
    const response = await fetch(`${this.#baseUrl}/v1/recovery/history`, {
      headers: { authorization: `Bearer ${session.sessionToken}` },
      cache: 'no-store',
      signal,
    })
    if (!response.ok) throw await AccountClientError.fromResponse(response)
    const body = await response.json() as { messages?: unknown }
    if (!Array.isArray(body.messages)) throw new AccountClientError('Relay returned invalid recovery history.', 'invalid_response')
    return body.messages as EncryptedEnvelope[]
  }

  async notificationPreference(session: AccountSession, channel?: NotificationChannel | null, signal?: AbortSignal): Promise<NotificationPreference> {
    const response = await fetch(`${this.#baseUrl}/v1/notification-preference`, {
      method: channel === undefined ? 'GET' : 'PUT',
      headers: { authorization: `Bearer ${session.sessionToken}`, 'content-type': 'application/json' },
      ...(channel === undefined ? {} : { body: JSON.stringify({ channel }) }),
      cache: 'no-store', signal,
    })
    if (!response.ok) throw await AccountClientError.fromResponse(response)
    const body = await response.json() as NotificationPreference
    if ((body.channel !== null && body.channel !== 'telegram' && body.channel !== 'whatsapp') ||
        !Array.isArray(body.available_channels) || body.available_channels.some((item) => item !== 'telegram' && item !== 'whatsapp'))
      throw new AccountClientError('The relay returned invalid notification settings.', 'invalid_response')
    return body
  }

  #post(path: string, body: unknown, signal?: AbortSignal): Promise<Response> {
    return fetch(`${this.#baseUrl}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      signal,
    })
  }
}

export class AccountClientError extends Error {
  constructor(message: string, readonly code: string) {
    super(message)
    this.name = 'AccountClientError'
  }

  static async fromResponse(response: Response): Promise<AccountClientError> {
    const body = await response.json().catch(() => ({})) as { error?: string }
    if (body.error === 'email_not_verified') return new AccountClientError('Verify your email before signing in.', body.error)
    if (body.error === 'authentication_failed') return new AccountClientError('Email or password is incorrect.', body.error)
    if (body.error === 'account_exists') return new AccountClientError('An account already exists for this email.', body.error)
    if (body.error === 'channel_unavailable') return new AccountClientError('That messaging channel is not configured on this relay.', body.error)
    if (response.status === 429) return new AccountClientError('Too many attempts. Wait briefly, then try again.', 'rate_limited')
    if (response.status >= 500) return new AccountClientError('The relay is unavailable. Check the address and try again.', 'relay_unavailable')
    return new AccountClientError('The request could not be completed. Review the details and try again.', body.error ?? 'request_failed')
  }
}
