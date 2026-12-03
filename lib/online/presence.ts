// Friend presence: which accepted friends have the game open now (supabase/migrations/202612030001_friend_presence.sql).
// One call does both jobs: it stamps this account as seen and answers with the friends seen lately. The page calls
// it once a minute while visible (hooks/use-friend-presence.ts); the friends list reads the answer from here.
import { getOnlineClient, onlineRpc } from './client'

export const PRESENCE_BEAT_MS = 60_000
// opening the friends list asks again, unless the last answer is this fresh
export const PRESENCE_FRESH_MS = 10_000

/** null: not known (not asked yet, no answer, or a server without the migration) */
export type FriendPresence = ReadonlySet<string> | null

let presence: FriendPresence = null
let owner: string | null = null
let lastBeat = 0
let running: Promise<void> | null = null
// a server without the presence migration is not asked again on this page
let missing = false
const listeners = new Set<() => void>()

export const getFriendPresence = () => presence
export function subscribeFriendPresence(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }
function set(next: FriendPresence) {
  if (samePresence(presence, next)) return
  presence = next
  listeners.forEach(fn => fn())
}

export function samePresence(a: FriendPresence, b: FriendPresence): boolean {
  if (a === b) return true
  if (!a || !b || a.size !== b.size) return false
  for (const id of a) if (!b.has(id)) return false
  return true
}

/** The server's answer as a set of account ids; anything else is "not known". */
export function readPresence(answer: unknown): FriendPresence {
  return Array.isArray(answer) ? new Set(answer.filter((id): id is string => typeof id === 'string')) : null
}

/** A server without the presence migration: the function is not there. */
export function presenceMissing(cause: unknown): boolean {
  const code = typeof cause === 'object' && cause ? String((cause as { code?: unknown }).code ?? '') : ''
  const text = typeof cause === 'object' && cause && 'message' in cause ? String((cause as { message?: unknown }).message ?? '') : ''
  return code === 'PGRST202' || code === '42883' || (/online_presence/.test(text) && /not find|does not exist/i.test(text))
}

/** Stamps this account as seen and reads which friends are online. Skipped when the last answer is newer than
 * `freshMs`; a failure leaves what was known. */
export function beatPresence(userId: string, freshMs = 0, now = Date.now()): Promise<void> {
  if (missing) return Promise.resolve()
  if (owner !== userId) { owner = userId; lastBeat = 0; set(null) }
  if (running) return running
  if (now - lastBeat < freshMs) return Promise.resolve()
  running = (async () => {
    try {
      const session = (await getOnlineClient()?.auth.getSession())?.data.session
      if (session?.user.id !== userId) return
      const next = readPresence(await onlineRpc<unknown>('online_presence'))
      if (owner !== userId) return
      lastBeat = Date.now()
      set(next)
    } catch (cause) {
      if (presenceMissing(cause)) { missing = true; set(null) }
    } finally {
      running = null
    }
  })()
  return running
}

/** The account left this page (signed out or switched): what was known is of nobody now. */
export function clearPresence() {
  owner = null
  lastBeat = 0
  set(null)
}
