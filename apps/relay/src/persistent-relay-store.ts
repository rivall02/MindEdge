import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import type { EncryptedEnvelope } from '@mindedge/contracts'
import { InMemoryRelayStore, type RelayClock, type RelayStore } from './relay-store.js'
import { RelayPolicyError } from './relay-store.js'

export class PersistentRelayStore implements RelayStore {
  readonly #path: string
  readonly #memory: InMemoryRelayStore

  constructor(path: string, clock?: RelayClock) {
    this.#path = path
    this.#memory = new InMemoryRelayStore(clock)
    this.#load()
  }

  put(value: unknown): EncryptedEnvelope {
    const stored = this.#memory.put(value)
    this.#persist()
    return stored
  }

  listForRecipient(recipientEndpointId: string): EncryptedEnvelope[] {
    const before = this.#memory.size
    const result = this.#memory.listForRecipient(recipientEndpointId)
    if (this.#memory.size !== before) this.#persist()
    return result
  }

  deleteForRecipient(recipientEndpointId: string, messageId: string): boolean {
    const deleted = this.#memory.deleteForRecipient(recipientEndpointId, messageId)
    if (deleted) this.#persist()
    return deleted
  }

  purgeExpired(): number {
    const removed = this.#memory.purgeExpired()
    if (removed) this.#persist()
    return removed
  }

  get size(): number { return this.#memory.size }

  #load(): void {
    let parsed: unknown
    try { parsed = JSON.parse(readFileSync(this.#path, 'utf8')) }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
      throw error
    }
    if (!Array.isArray(parsed)) throw new Error('Persistent relay queue is invalid.')
    for (const candidate of parsed) {
      try { this.#memory.put(candidate) }
      catch (error) {
        if (!(error instanceof RelayPolicyError)) throw error
      }
    }
    this.#persist()
  }

  #persist(): void {
    mkdirSync(dirname(this.#path), { recursive: true })
    const temporary = `${this.#path}.${process.pid}.tmp`
    writeFileSync(temporary, JSON.stringify(this.#memory.snapshot()), { encoding: 'utf8', mode: 0o600 })
    renameSync(temporary, this.#path)
  }
}
