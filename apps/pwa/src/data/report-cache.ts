import type { EncryptedEnvelope } from '@mindedge/contracts'

const databaseName = 'mindedge-report-cache'
const storeName = 'reports'

export class ReportCache {
  async save(envelope: EncryptedEnvelope): Promise<void> {
    const database = await openDatabase()
    await transactionPromise(database, 'readwrite', (store) => store.put(envelope, envelope.message_id))
  }

  async latestEnvelope(recipientEndpointId: string): Promise<EncryptedEnvelope | null> {
    const database = await openDatabase()
    const envelopes = await transactionPromise<EncryptedEnvelope[]>(database, 'readonly', (store) => store.getAll())
    return envelopes
      .filter((envelope) => envelope.recipient_endpoint_id === recipientEndpointId && Date.parse(envelope.expires_at) > Date.now())
      .sort((left, right) => right.created_at.localeCompare(left.created_at))[0] ?? null
  }

  async clear(): Promise<void> {
    const database = await openDatabase()
    await transactionPromise(database, 'readwrite', (store) => store.clear())
  }
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(new Error('Encrypted report cache could not be opened.', { cause: request.error }))
  })
}

function transactionPromise<T = void>(
  database: IDBDatabase,
  mode: IDBTransactionMode,
  operation: (store: IDBObjectStore) => IDBRequest,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(storeName, mode)
    const request = operation(transaction.objectStore(storeName))
    transaction.oncomplete = () => resolve(request.result as T)
    transaction.onerror = () => reject(new Error('Report cache operation failed.', { cause: transaction.error }))
    transaction.onabort = () => reject(new Error('Report cache operation was aborted.', { cause: transaction.error }))
  })
}
