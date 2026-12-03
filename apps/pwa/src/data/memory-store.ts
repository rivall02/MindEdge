import type { SealedVault } from '@mindedge/memory'

// Holds only sealed (encrypted) vaults. Plaintext memory never reaches browser storage.
const databaseName = 'mindedge-memory'
const storeName = 'vaults'

export async function readSealedVault(owner: string): Promise<SealedVault | null> {
  return run<SealedVault | null>('readonly', (store, done) => {
    const request = store.get(owner)
    request.onsuccess = () => done((request.result as SealedVault | undefined) ?? null)
  })
}

/** Writes only if the stored revision is still the one we read, so another tab is never silently overwritten. */
export async function writeSealedVault(owner: string, sealed: SealedVault, expectedRevision: number): Promise<boolean> {
  return run<boolean>('readwrite', (store, done) => {
    const request = store.get(owner)
    request.onsuccess = () => {
      const current = (request.result as SealedVault | undefined)?.revision ?? 0
      if (current !== expectedRevision) return done(false)
      store.put(sealed, owner)
      done(true)
    }
  })
}

export async function eraseSealedVault(owner: string): Promise<void> {
  await run<void>('readwrite', (store, done) => { store.delete(owner); done() })
}

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore, done: (value: T) => void) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(databaseName, 1)
    open.onupgradeneeded = () => { open.result.createObjectStore(storeName) }
    open.onerror = () => reject(new Error('Memory storage could not be opened.', { cause: open.error }))
    open.onsuccess = () => {
      const database = open.result
      const transaction = database.transaction(storeName, mode)
      let result: T
      transaction.oncomplete = () => { database.close(); resolve(result) }
      transaction.onabort = () => { database.close(); reject(new Error('Memory storage operation failed.', { cause: transaction.error })) }
      work(transaction.objectStore(storeName), (value) => { result = value })
    }
  })
}
