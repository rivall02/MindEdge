import { useCallback, useEffect, useRef, useState } from 'react'
import { createVaultKey, openVault, purgeExpired, sealVault, MemoryError, VaultError, type MemoryRecord, type VaultKey } from '@mindedge/memory'
import { eraseSealedVault, readSealedVault, writeSealedVault } from './memory-store'

type Status = 'loading' | 'new' | 'locked' | 'open' | 'unavailable'
interface Open { vaultKey: VaultKey; records: MemoryRecord[]; revision: number }

export function useMemoryVault(owner: string | null) {
  const [status, setStatus] = useState<Status>('loading')
  const [records, setRecords] = useState<MemoryRecord[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const open = useRef<Open | null>(null)
  const queue = useRef<Promise<unknown>>(Promise.resolve())
  // Bumped on lock or account change so late async work cannot reopen a closed vault.
  const generation = useRef(0)

  const forget = useCallback(() => {
    generation.current += 1
    open.current = null
    setRecords([])
  }, [])

  const reload = useCallback(async () => {
    forget()
    if (!owner) return
    const current = generation.current
    setStatus('loading')
    try {
      const sealed = await readSealedVault(owner)
      if (current === generation.current) setStatus(sealed ? 'locked' : 'new')
    } catch {
      if (current === generation.current) setStatus('unavailable')
    }
  }, [owner, forget])

  useEffect(() => {
    setMessage(null)
    void reload()
    return forget
  }, [reload, forget])

  const attempt = useCallback((work: () => Promise<void>): Promise<boolean> => {
    const next = queue.current.then(async () => {
      setBusy(true)
      setMessage(null)
      try {
        await work()
        return true
      } catch (error) {
        setMessage(error instanceof MemoryError || error instanceof VaultError || error instanceof Error ? error.message : 'Memory storage operation failed.')
        return false
      } finally {
        setBusy(false)
      }
    })
    queue.current = next
    return next
  }, [])

  const persist = async (target: string, state: Open, next: MemoryRecord[], current: number) => {
    const sealed = await sealVault(state.vaultKey, next, state.revision + 1)
    if (current !== generation.current) return
    if (!await writeSealedVault(target, sealed, state.revision)) {
      await reload()
      throw new Error('Memory changed in another tab. Unlock it again.')
    }
    if (current !== generation.current) return
    open.current = { vaultKey: state.vaultKey, records: next, revision: sealed.revision }
    setRecords(next)
    setStatus('open')
  }

  const create = (passphrase: string) => attempt(async () => {
    if (!owner) return
    const current = generation.current
    const vaultKey = await createVaultKey(passphrase, owner)
    await persist(owner, { vaultKey, records: [], revision: 0 }, [], current)
  })

  const unlock = (passphrase: string) => attempt(async () => {
    if (!owner) return
    const current = generation.current
    const sealed = await readSealedVault(owner)
    if (!sealed) { setStatus('new'); return }
    const opened = await openVault(passphrase, owner, sealed)
    if (current !== generation.current) return
    const state = { ...opened, revision: sealed.revision }
    const kept = purgeExpired(state.records)
    if (kept.length !== state.records.length) return persist(owner, state, kept, current)
    open.current = state
    setRecords(kept)
    setStatus('open')
  })

  const change = (apply: (records: MemoryRecord[]) => MemoryRecord[]) => attempt(async () => {
    const state = open.current
    if (!owner || !state) throw new Error('Unlock memory first.')
    await persist(owner, state, apply(state.records), generation.current)
  })

  const lock = () => { forget(); setMessage(null); setStatus('locked') }

  const erase = () => attempt(async () => {
    if (!owner) return
    forget()
    await eraseSealedVault(owner)
    setStatus('new')
  })

  return { status, records, message, busy, create, unlock, change, lock, erase }
}

export type MemoryVault = ReturnType<typeof useMemoryVault>
