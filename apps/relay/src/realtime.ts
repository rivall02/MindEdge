import { createHash, randomBytes } from 'node:crypto'
import type { IncomingMessage, Server } from 'node:http'
import type { Duplex } from 'node:stream'
import type { EncryptedEnvelope } from '@mindedge/contracts'
import { WebSocket, WebSocketServer } from 'ws'
import type { AsyncRelayStore } from './server.js'
import type { RelayStore } from './relay-store.js'

type RealtimeStore = RelayStore | AsyncRelayStore

interface TicketRecord {
  endpointId: string
  accountId: string | null
  cursor: string
  expiresAt: number
}

interface LiveSocket extends WebSocket {
  isAlive: boolean
  endpointId: string
  accountId: string | null
}

export class RealtimeHub {
  readonly #store: RealtimeStore
  readonly #tickets = new Map<string, TicketRecord>()
  readonly #sockets = new Map<string, Set<LiveSocket>>()
  readonly #webSockets = new WebSocketServer({ noServer: true })
  #heartbeat?: NodeJS.Timeout
  readonly #cursors = new Map<string, string>()

  constructor(store: RealtimeStore, readonly accountForEndpoint: (endpointId: string) => string | null | Promise<string | null> = () => null) {
    this.#store = store
  }

  attach(server: Server): void {
    server.on('upgrade', (request, socket, head) => void this.#upgrade(request, socket, head))
    this.#heartbeat = setInterval(() => this.#ping(), 25_000)
    this.#heartbeat.unref()
    server.on('close', () => {
      if (this.#heartbeat) clearInterval(this.#heartbeat)
      this.#webSockets.close()
    })
  }

  async issueTicket(endpointId: string, clientCursor?: string): Promise<{ ticket: string; expiresAt: string }> {
    const ticket = randomBytes(32).toString('base64url')
    const expiresAt = Date.now() + 60_000
    const cursor = clientCursor ?? await this.cursorFor(endpointId)
    this.#tickets.set(hash(ticket), { endpointId, accountId: await this.accountForEndpoint(endpointId), cursor, expiresAt })
    this.#purgeTickets()
    return { ticket, expiresAt: new Date(expiresAt).toISOString() }
  }

  async cursorFor(endpointId: string): Promise<string> {
    return cursorFor(await this.#store.listForRecipient(endpointId))
  }

  async notify(endpointId: string): Promise<void> {
    const cursor = await this.cursorFor(endpointId)
    if (cursor === this.#cursors.get(endpointId)) return
    this.#cursors.set(endpointId, cursor)
    this.#broadcast(endpointId, { type: 'envelope_available', cursor })
  }

  revokeEndpoint(endpointId: string): void {
    for (const [ticket, record] of this.#tickets)
      if (record.endpointId === endpointId) this.#tickets.delete(ticket)
    for (const socket of this.#sockets.get(endpointId) ?? []) socket.close(1008, 'endpoint_revoked')
    this.#sockets.delete(endpointId)
    this.#cursors.delete(endpointId)
  }

  revokeAccount(accountId: string): void {
    for (const [ticket, record] of this.#tickets)
      if (record.accountId === accountId) this.#tickets.delete(ticket)
    for (const [endpointId, sockets] of this.#sockets)
      if ([...sockets].some((socket) => socket.accountId === accountId)) this.revokeEndpoint(endpointId)
  }

  async #upgrade(request: IncomingMessage, socket: Duplex, head: Buffer): Promise<void> {
    const url = new URL(request.url ?? '/', 'http://relay.local')
    if (url.pathname !== '/v1/realtime') return rejectUpgrade(socket, 404)
    const ticket = url.searchParams.get('ticket')
    const record = ticket ? this.#tickets.get(hash(ticket)) : undefined
    if (!ticket || !record || record.expiresAt <= Date.now()) return rejectUpgrade(socket, 401)
    this.#tickets.delete(hash(ticket))

    this.#webSockets.handleUpgrade(request, socket, head, (plainSocket) => {
      const live = plainSocket as LiveSocket
      live.isAlive = true
      live.endpointId = record.endpointId
      live.accountId = record.accountId
      live.on('pong', () => { live.isAlive = true })
      live.on('close', () => this.#remove(live))
      const endpointSockets = this.#sockets.get(record.endpointId) ?? new Set<LiveSocket>()
      endpointSockets.add(live)
      this.#sockets.set(record.endpointId, endpointSockets)
      void this.cursorFor(record.endpointId).then((cursor) => {
        send(live, { type: 'connected', cursor, reconcile_required: cursor !== record.cursor })
      }).catch(() => live.close(1011, 'reconciliation_failed'))
    })
  }

  #broadcast(endpointId: string, value: unknown): void {
    for (const socket of this.#sockets.get(endpointId) ?? []) send(socket, value)
  }

  #remove(socket: LiveSocket): void {
    const endpointSockets = this.#sockets.get(socket.endpointId)
    endpointSockets?.delete(socket)
    if (endpointSockets?.size === 0) this.#sockets.delete(socket.endpointId)
  }

  #ping(): void {
    for (const endpointSockets of this.#sockets.values()) {
      for (const socket of endpointSockets) {
        if (!socket.isAlive) {
          socket.terminate()
          continue
        }
        socket.isAlive = false
        socket.ping()
      }
    }
  }

  #purgeTickets(): void {
    const now = Date.now()
    for (const [key, record] of this.#tickets) if (record.expiresAt <= now) this.#tickets.delete(key)
  }
}

export function cursorFor(messages: EncryptedEnvelope[]): string {
  if (messages.length === 0) return 'empty'
  const digest = createHash('sha256')
  for (const message of messages) digest.update(message.message_id).update('\0')
  return digest.digest('base64url').slice(0, 32)
}

function hash(value: string): string {
  return createHash('sha256').update(value).digest('base64url')
}

function send(socket: WebSocket, value: unknown): void {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(value))
}

function rejectUpgrade(socket: Duplex, status: 401 | 404): void {
  const label = status === 401 ? 'Unauthorized' : 'Not Found'
  socket.write(`HTTP/1.1 ${status} ${label}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`)
  socket.destroy()
}
