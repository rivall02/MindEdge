export type NotificationChannel = 'telegram' | 'whatsapp'

export interface NotificationPreferenceStore {
  get(accountId: string): Promise<NotificationChannel | null>
  set(accountId: string, channel: NotificationChannel | null): Promise<void>
}

export interface NotificationPreferenceState {
  schemaVersion: 1
  selections: Record<string, NotificationChannel>
}

/** Account consent defaults to off. No address, phone number, or provider secret is stored here. */
export class LocalNotificationPreferenceStore implements NotificationPreferenceStore {
  readonly #selections: Map<string, NotificationChannel>

  constructor(initial?: NotificationPreferenceState, readonly onChange: (state: NotificationPreferenceState) => void = () => undefined) {
    if (initial && initial.schemaVersion !== 1) throw new Error('Unsupported notification preference schema.')
    this.#selections = new Map(Object.entries(initial?.selections ?? {})
      .filter((entry): entry is [string, NotificationChannel] => entry[1] === 'telegram' || entry[1] === 'whatsapp'))
  }

  async get(accountId: string): Promise<NotificationChannel | null> {
    return this.#selections.get(accountId) ?? null
  }

  async set(accountId: string, channel: NotificationChannel | null): Promise<void> {
    if (channel === null) this.#selections.delete(accountId)
    else this.#selections.set(accountId, channel)
    this.onChange({ schemaVersion: 1, selections: Object.fromEntries(this.#selections) })
  }
}
