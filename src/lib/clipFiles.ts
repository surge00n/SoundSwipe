import { useEffect, useState } from 'react'

/**
 * Video files live in IndexedDB because localStorage is far too small for them.
 * This is on-device storage: moving clips to a server means replacing the four functions below.
 */
const DB = 'soundswipe-clips'
const FILES = 'files'

function run<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1)
    open.onupgradeneeded = () => open.result.createObjectStore(FILES)
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction(FILES, mode)
      const req = work(tx.objectStore(FILES))
      tx.oncomplete = () => {
        db.close()
        resolve(req.result)
      }
      tx.onabort = tx.onerror = () => {
        db.close()
        reject(tx.error ?? req.error)
      }
    }
  })
}

export async function saveClipFile(id: string, file: Blob) {
  await run('readwrite', s => s.put(file, id))
  // Ask the browser not to evict the videos when the device runs low on space.
  void navigator.storage?.persist?.().catch(() => false)
}
export const loadClipFile = (id: string) => run<Blob | undefined>('readonly', s => s.get(id))
export const deleteClipFile = (id: string) => run('readwrite', s => s.delete(id))
export const clearClipFiles = () => run('readwrite', s => s.clear())

/** Object URL for a stored clip. undefined while loading, null when the file is gone. */
export function useClipUrl(id: string, enabled: boolean) {
  const [url, setUrl] = useState<string | null | undefined>(undefined)
  useEffect(() => {
    if (!enabled) return
    let made: string | null = null
    let dead = false
    loadClipFile(id)
      .then(blob => {
        if (dead) return
        made = blob ? URL.createObjectURL(blob) : null
        setUrl(made)
      })
      .catch(() => !dead && setUrl(null))
    return () => {
      dead = true
      if (made) URL.revokeObjectURL(made)
      setUrl(undefined)
    }
  }, [id, enabled])
  return url
}
