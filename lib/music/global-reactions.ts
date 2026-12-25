import { useSyncExternalStore } from 'react'
import { gameDefaultHeld, onGameDefault, refreshGameDefaults } from '../game-defaults'
import { defaultGlobalReactions, REACTION_PRESET_REVISION, reactionsSchema, TRIGGERS, type Reactions, type Trigger } from './reactions'

/** Personal edits of the global States & Events set. The official set is the one saved in the database ("Salvar no
 *  game", part 'reactions' of lib/game-defaults.ts), else the repository's data/music/reactions.json. */
export const GLOBAL_REACTIONS_STORAGE = 'chickenchess:reactions:global:v1'

const listeners = new Set<() => void>()
let cached: { raw: string | null; official: Reactions; value: Reactions } | null = null

function readRaw() {
  try { return typeof window === 'undefined' ? null : window.localStorage.getItem(GLOBAL_REACTIONS_STORAGE) } catch { return null }
}

/** A set as it is written, in this browser and in the database, with the triggers it knew. */
export const globalReactionsFile = (value: Reactions) => ({ revision: REACTION_PRESET_REVISION, knownTriggers: Object.keys(TRIGGERS) as Trigger[], ...value })

let official: { source: unknown; value: Reactions } | null = null
/** The official set every kit follows (the same object until a new one arrives). */
export function officialGlobalReactions(): Reactions {
  const source = gameDefaultHeld('reactions')?.value ?? null
  if (!official || official.source !== source) official = { source, value: source ? readSet(source, defaultGlobalReactions()) : defaultGlobalReactions() }
  return official.value
}

export function parseGlobalReactions(raw: string | null): Reactions {
  if (!raw) return officialGlobalReactions()
  try { return readSet(JSON.parse(raw), officialGlobalReactions()) } catch { return officialGlobalReactions() }
}

/** Reads a written set; triggers it did not know, or all of it when invalid, come from `base`. */
export function readSet(source: unknown, base: Reactions): Reactions {
  try {
    const data = source as { revision?: string; knownTriggers?: string[]; minimumPieces?: unknown; thresholds?: unknown; rules?: unknown }
    const parsed = reactionsSchema.parse({ minimumPieces: data.minimumPieces, thresholds: data.thresholds, rules: data.rules })
    // Triggers added after the save start from the official rules; authored ones stay untouched.
    // Saves list the triggers they knew, so a new trigger is recognised without a revision bump.
    if (data.revision !== REACTION_PRESET_REVISION || Array.isArray(data.knownTriggers)) {
      const known = new Set<string>(data.knownTriggers ?? parsed.rules.map(rule => rule.trigger))
      parsed.rules.push(...base.rules.filter(rule => !known.has(rule.trigger)))
    }
    return parsed
  } catch { return base }
}

export function loadGlobalReactions(): Reactions {
  const raw = readRaw()
  const official = officialGlobalReactions()
  if (!cached || cached.raw !== raw || cached.official !== official) {
    const value = parseGlobalReactions(raw)
    // Once the official set carries these edits (saved to the game), drop the personal copy.
    if (raw && isOfficialGlobalReactions(value)) {
      try { window.localStorage.removeItem(GLOBAL_REACTIONS_STORAGE) } catch { /* keep using the equal copy */ }
      cached = { raw: readRaw(), official, value }
    } else cached = { raw, official, value }
  }
  return cached.value
}

export function isOfficialGlobalReactions(value: Reactions) {
  return JSON.stringify(reactionsSchema.parse(value)) === JSON.stringify(officialGlobalReactions())
}

export function saveGlobalReactions(value: Reactions | null) {
  try {
    if (!value || isOfficialGlobalReactions(value)) window.localStorage.removeItem(GLOBAL_REACTIONS_STORAGE)
    else window.localStorage.setItem(GLOBAL_REACTIONS_STORAGE, JSON.stringify(globalReactionsFile(value)))
  } catch { /* Unavailable storage keeps the edit for this page only. */ const official = officialGlobalReactions(); cached = { raw: readRaw(), official, value: value ?? official } }
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => { if (event.key === GLOBAL_REACTIONS_STORAGE) listener() }
  window.addEventListener('storage', onStorage)
  const offDefault = onGameDefault('reactions', listener)
  void refreshGameDefaults()
  return () => { offDefault(); listeners.delete(listener); window.removeEventListener('storage', onStorage) }
}

const serverSnapshot = defaultGlobalReactions()
/** Every kit (Creative, campaign and online) resolves its rules against this shared set. */
export function useGlobalReactions(): Reactions {
  return useSyncExternalStore(subscribe, loadGlobalReactions, () => serverSnapshot)
}
