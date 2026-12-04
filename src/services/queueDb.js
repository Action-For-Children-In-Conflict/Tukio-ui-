// Tiny IndexedDB wrapper for the offline form queue.
const DB_NAME = 'tukio-offline'
const STORE = 'queue'

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1)
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true })
      }
    }
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function tx(store, mode, fn) {
  return openDb().then(
    (db) =>
      new Promise((resolve, reject) => {
        const t = db.transaction(STORE, mode)
        const result = fn(t.objectStore(STORE))
        t.oncomplete = () => {
          db.close()
          resolve(result?.result !== undefined ? result.result : result)
        }
        t.onerror = () => {
          db.close()
          reject(t.error)
        }
      })
  )
}

export const queueDb = {
  add(item) {
    // item: { endpoint, data, createdAt }
    return tx(STORE, 'readwrite', (s) => s.add(item))
  },
  all() {
    return tx(STORE, 'readonly', (s) => s.getAll())
  },
  count() {
    return tx(STORE, 'readonly', (s) => s.count())
  },
  remove(id) {
    return tx(STORE, 'readwrite', (s) => s.delete(id))
  },
  update(item) {
    return tx(STORE, 'readwrite', (s) => s.put(item))
  },
}
