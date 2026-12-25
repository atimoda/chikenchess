// The official kits the admin saved from Creative ("Save DB"), held by city. They live in Supabase (public.city_kits,
// supabase/migrations/202612240001_city_kits.sql); a city never saved there uses the repository's kit (city-kits.ts).
// defaultCityKit is synchronous, so whoever opens a match, a lobby kit or a Creative kit awaits ensureCityKits first.
// Kits weigh hundreds of kB: each is downloaded once per revision and kept in this browser's IndexedDB.
// No Supabase client here: the modules that read kits load in tests and in the Functions' build too.

/* global process, fetch, indexedDB, IDBDatabase, IDBRequest */
export type HeldCityKit = { kit: unknown; revision: number }

const DB_NAME = 'chickenchess-city-kits', STORE = 'kits'
const REFRESH_AFTER_MS = 60_000
const TIMEOUT_MS = 6000

const held = new Map<string, HeldCityKit>()
const readFromDisk = new Set<string>()
const checkedAt = new Map<string, number>()
const requests = new Map<string, Promise<void>>()

/** The kit saved in the database for a city, as this browser holds it (null: never saved, or not read yet). */
export const heldCityKit = (cityId: string): HeldCityKit | null => held.get(cityId) ?? null

const supabaseUrl = () => process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
const supabaseKey = () => process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()
const online = () => typeof window !== 'undefined' && /^https?:\/\//.test(supabaseUrl() ?? '') && Boolean(supabaseKey())

/** Whether defaultCityKit is certainly the current official kit: the server answered, or this build has no server. */
export const cityKitChecked = (cityId: string) => !online() || checkedAt.has(cityId)

let database: Promise<IDBDatabase | null> | null = null
function openDatabase() {
  return database ??= new Promise(resolve => {
    try {
      const request = indexedDB.open(DB_NAME, 1)
      request.onupgradeneeded = () => { request.result.createObjectStore(STORE) }
      request.onsuccess = () => resolve(request.result)
      request.onerror = request.onblocked = () => resolve(null)
    } catch { resolve(null) }
  })
}
async function readDisk(cityId: string) {
  if (readFromDisk.has(cityId)) return
  readFromDisk.add(cityId)
  const db = await openDatabase()
  if (!db) return
  const value = await new Promise<unknown>(resolve => {
    try {
      const request: IDBRequest<unknown> = db.transaction(STORE).objectStore(STORE).get(cityId)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => resolve(null)
    } catch { resolve(null) }
  }) as HeldCityKit | null | undefined
  if (value && Number(value.revision) > 0 && value.kit && !held.has(cityId)) held.set(cityId, value)
}

/** Takes a version just read or just saved as the city's current one. */
export function adoptCityKit(cityId: string, saved: HeldCityKit) {
  held.set(cityId, saved)
  checkedAt.set(cityId, Date.now())
  if (typeof window === 'undefined') return
  void openDatabase().then(db => {
    try { db?.transaction(STORE, 'readwrite').objectStore(STORE).put(saved, cityId) } catch { /* storage unavailable */ }
  })
}

async function refresh(cityIds: string[]) {
  await Promise.all(cityIds.map(readDisk))
  const known = Object.fromEntries(cityIds.map(id => [id, held.get(id)?.revision ?? 0]))
  const key = supabaseKey()!
  const response = await fetch(`${supabaseUrl()}/rest/v1/rpc/city_kits`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_known: known }),
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`city_kits ${response.status}`)
  const rows = await response.json() as Record<string, { revision?: unknown; kit?: unknown }>
  for (const id of cityIds) {
    const row = rows[id]
    checkedAt.set(id, Date.now())
    if (row?.kit) adoptCityKit(id, { kit: row.kit, revision: Number(row.revision) })
  }
}

/** Brings the cities' saved kits up to date (one small request when nothing changed). Never rejects: offline or without
 *  the migration, the kits held here, or the repository's, stay. */
export async function ensureCityKits(cityIds: readonly (string | null | undefined)[], force = false): Promise<void> {
  if (!online()) return
  const ids = [...new Set(cityIds.filter((id): id is string => Boolean(id)))]
  const waiting = ids.flatMap(id => requests.get(id) ?? [])
  const due = ids.filter(id => !requests.has(id) && (force || Date.now() - (checkedAt.get(id) ?? -Infinity) >= REFRESH_AFTER_MS))
  if (due.length) {
    const request = refresh(due).catch(() => { /* keep what is held */ }).finally(() => { for (const id of due) requests.delete(id) })
    for (const id of due) requests.set(id, request)
    waiting.push(request)
  }
  await Promise.all(waiting)
}
