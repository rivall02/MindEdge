// Transparent memory, following .intro/docs/MEMORY_SYSTEM.md:
// Candidate -> Validated -> Stored -> Re-evaluated -> Updated / Archived / Deleted.
// Every function is pure: it returns a new list and never mutates its input.

export const memoryTypes = [
  'short_term', 'long_term', 'episodic', 'semantic', 'procedural', 'error', 'device', 'project', 'preference',
] as const
export type MemoryType = typeof memoryTypes[number]

export type MemoryScope = { kind: 'user' } | { kind: 'project' | 'device'; id: string }
export type MemorySource = { kind: 'user' } | { kind: 'report'; reportId: string; projectId: string; reportedAt: string }
export type Confidence = 'low' | 'medium' | 'high'
export type Sensitivity = 'normal' | 'sensitive'
export type MemoryStatus = 'candidate' | 'active' | 'archived'

export interface MemoryRecord {
  id: string
  type: MemoryType
  content: string
  /** Why this memory exists, shown to the user. */
  purpose: string
  source: MemorySource
  scope: MemoryScope
  confidence: Confidence
  sensitivity: Sensitivity
  status: MemoryStatus
  createdAt: string
  lastValidatedAt?: string
  expiresAt?: string
  corrections: { previousContent: string; correctedAt: string }[]
}

export interface MemoryDraft {
  type: MemoryType
  content: string
  purpose: string
  source: MemorySource
  scope?: MemoryScope
  sensitivity?: Sensitivity
  expiresAt?: string
}

export class MemoryError extends Error {
  constructor(readonly code: 'empty' | 'too_long' | 'secret' | 'missing' | 'invalid_state', message: string) {
    super(message)
  }
}

export const maximumContentLength = 2000

// A safety net for obvious credentials, not a guarantee that no secret can be stored.
const secretPatterns = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/u,
  /\b(?:sk|rk|pk)-[A-Za-z0-9_-]{16,}/u,
  /\bgh[pousr]_[A-Za-z0-9]{20,}/u,
  /\bgithub_pat_[A-Za-z0-9_]{20,}/u,
  /\bAKIA[0-9A-Z]{16}\b/u,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}/u,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/u,
  /\bBearer\s+[A-Za-z0-9._~+/-]{20,}/iu,
  /\b(?:password|passwd|kata sandi|secret|token|api[_ -]?key)\s*[:=]\s*\S{6,}/iu,
  /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@]+:[^\s/@]+@/iu,
]

export function containsSecret(text: string): boolean {
  return secretPatterns.some((pattern) => pattern.test(text))
}

function cleanText(value: string): string {
  const text = value.trim()
  if (!text) throw new MemoryError('empty', 'Memory content cannot be empty.')
  if (text.length > maximumContentLength) throw new MemoryError('too_long', 'Memory content is too long.')
  if (containsSecret(text)) throw new MemoryError('secret', 'This looks like a credential or secret, so it was not stored.')
  return text
}

/** Anything not typed by the user starts as a candidate and is not used until approved. */
export function addMemory(records: readonly MemoryRecord[], draft: MemoryDraft, now = new Date()): MemoryRecord[] {
  const byUser = draft.source.kind === 'user'
  const timestamp = now.toISOString()
  const record: MemoryRecord = {
    id: `memory_${globalThis.crypto.randomUUID().replaceAll('-', '')}`,
    type: draft.type,
    content: cleanText(draft.content),
    purpose: cleanText(draft.purpose),
    source: { ...draft.source },
    scope: draft.scope ? { ...draft.scope } : { kind: 'user' },
    confidence: byUser ? 'high' : 'low',
    sensitivity: draft.sensitivity ?? 'normal',
    status: byUser ? 'active' : 'candidate',
    createdAt: timestamp,
    ...(byUser ? { lastValidatedAt: timestamp } : {}),
    ...(draft.expiresAt ? { expiresAt: draft.expiresAt } : {}),
    corrections: [],
  }
  return [record, ...records]
}

function update(records: readonly MemoryRecord[], id: string, change: (record: MemoryRecord) => MemoryRecord): MemoryRecord[] {
  if (!records.some((record) => record.id === id)) throw new MemoryError('missing', 'Memory was not found.')
  return records.map((record) => record.id === id ? change(record) : record)
}

export function approveMemory(records: readonly MemoryRecord[], id: string, now = new Date()): MemoryRecord[] {
  return update(records, id, (record) => {
    if (record.status !== 'candidate') throw new MemoryError('invalid_state', 'Only a suggestion can be approved.')
    return { ...record, status: 'active', confidence: 'medium', lastValidatedAt: now.toISOString() }
  })
}

export function correctMemory(records: readonly MemoryRecord[], id: string, content: string, now = new Date()): MemoryRecord[] {
  const text = cleanText(content)
  const timestamp = now.toISOString()
  return update(records, id, (record) => record.content === text ? record : {
    ...record,
    content: text,
    confidence: 'high',
    status: 'active',
    lastValidatedAt: timestamp,
    corrections: [...record.corrections, { previousContent: record.content, correctedAt: timestamp }],
  })
}

export function setArchived(records: readonly MemoryRecord[], id: string, archived: boolean): MemoryRecord[] {
  return update(records, id, (record) => {
    if (record.status === 'candidate') throw new MemoryError('invalid_state', 'Approve or delete a suggestion first.')
    return { ...record, status: archived ? 'archived' : 'active' }
  })
}

/** Deletion removes the record and its correction history. */
export function deleteMemory(records: readonly MemoryRecord[], id: string): MemoryRecord[] {
  return records.filter((record) => record.id !== id)
}

export function purgeExpired(records: readonly MemoryRecord[], now = new Date()): MemoryRecord[] {
  return records.filter((record) => !record.expiresAt || Date.parse(record.expiresAt) > now.getTime())
}

/** The only view intelligence features may read: approved, unexpired, and inside the requested scope. */
export function retrieveMemories(records: readonly MemoryRecord[], scope: MemoryScope, now = new Date()): MemoryRecord[] {
  return purgeExpired(records, now).filter((record) => record.status === 'active' && (
    record.scope.kind === 'user' || (scope.kind !== 'user' && record.scope.kind === scope.kind && record.scope.id === scope.id)
  ))
}

export function exportMemories(records: readonly MemoryRecord[], now = new Date()): string {
  return JSON.stringify({ format: 'mindedge-memory', version: 1, exportedAt: now.toISOString(), memories: records }, null, 2)
}
