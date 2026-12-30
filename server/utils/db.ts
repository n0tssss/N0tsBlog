import { openDatabase, databasePath, type DB } from '../database/connection'
import { seedPreview } from '../database/seed'

let connection: DB | undefined
let path: string | undefined
let expireAt = 0

export function useDb() {
  const config = useRuntimeConfig()
  const target = databasePath(config.databasePath || '.data/blog.sqlite')
  if (!connection) {
    connection = openDatabase(target)
    if (config.databasePath !== ':memory:' && process.env.NITRO_PRESET === 'preview-fixture') seedPreview(connection)
    path = target
    expireAt = Date.now() + 60_000
    if (!(process as { __n0tsDrainCleanup?: boolean }).__n0tsDrainCleanup) {
      ;(process as { __n0tsDrainCleanup?: boolean }).__n0tsDrainCleanup = true
      process.once('nuxt:shutdown', () => { connection?.checkpoint(); connection?.close(); connection = undefined })
    }
  }
  if (Date.now() > expireAt) {
    connection.run('DELETE FROM sessions WHERE expiresAt<=?', Date.now())
    connection.run('DELETE FROM reader_sessions WHERE expiresAt<=?', Date.now())
    connection.run('DELETE FROM challenges WHERE expiresAt<=?', Date.now())
    connection.run('DELETE FROM rate_limits WHERE resetsAt<=?', Date.now())
    expireAt = Date.now() + 60_000
  }
  return connection
}

/** One lightweight explicit invalidation. Payload size is bounded and never contains secrets. */
const publicCache = new Map<string, { value: unknown; until: number }>()
const maxPublicEntries = 64
const maxPublicEntriesSingle = 32
let generation = 0

export async function cachedPublic<T>(key: string, fn: () => T, ttl = 30_000): Promise<T> {
  const max = key.startsWith('article:') ? maxPublicEntriesSingle : maxPublicEntries
  const now = Date.now()
  const hit = publicCache.get(key)
  if (hit && hit.until > now) return hit.value as T
  const startGen = generation
  const data = await fn()
  if (startGen === generation) {
    if (publicCache.size >= max) {
      let first: string | undefined
      for (const [k, item] of publicCache) {
        if (item.until <= now) { publicCache.delete(k); continue }
        first ??= k
      }
      if (publicCache.size >= max && first) publicCache.delete(first)
    }
    publicCache.set(key, { value: data, until: now + ttl })
    if (publicCache.size > max * 3) publicCache.clear()
  }
  return data
}

export function invalidatePublic() { generation++; publicCache.clear() }
export function cacheStats() { return { entries: publicCache.size, generation } }
