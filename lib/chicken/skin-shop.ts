// The Vestiário's shop: which items can be bought, for how many Piks, and what the player already bought.
// Up to Épica an item is bought; a Lendária one only comes from missions and achievements.
// A breed costs the sum of its parts still missing. What was bought is kept in this browser.
import type { ChickenSlot } from './look-art'
import type { Rarity } from './rarity'

export const SKIN_PRICE: Record<Rarity, number | null> = { comum: 50, incomum: 120, rara: 250, epica: 500, lendaria: null }
export type ShopItem = { slot: ChickenSlot; variant: string; rarity: Rarity }
export const shopKey = (slot: ChickenSlot, variant: string) => `${slot}:${variant}`

// the price of the missing parts together (a part or a whole breed); null if one of them can't be bought
export function shopPrice(items: ShopItem[]): number | null {
  let sum = 0
  for (const it of items) {
    const p = SKIN_PRICE[it.rarity]
    if (p == null) return null
    sum += p
  }
  return items.length ? sum : null
}

const KEY = 'chickenchess:chicken-vest-bought:v1'
const EMPTY: ReadonlySet<string> = new Set()
let bought: ReadonlySet<string> | null = null
const subs = new Set<() => void>()

function load(): ReadonlySet<string> {
  try {
    const raw = typeof window !== 'undefined' ? window.localStorage.getItem(KEY) : null
    const list = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(list) ? list.filter((k): k is string => typeof k === 'string') : [])
  } catch { return new Set() }
}

export const getBought = (): ReadonlySet<string> => (bought ??= load())
export const getBoughtServer = (): ReadonlySet<string> => EMPTY
// (what another tab of the game bought shows here too)
const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { bought = load(); subs.forEach(fn => fn()) } }
export function subscribeBought(fn: () => void) {
  if (!subs.size && typeof window !== 'undefined') window.addEventListener('storage', onStorage)
  subs.add(fn)
  return () => { subs.delete(fn); if (!subs.size && typeof window !== 'undefined') window.removeEventListener('storage', onStorage) }
}

export function buySkins(keys: string[]) {
  // (with what another tab bought meanwhile: nothing bought is ever taken away)
  const next = new Set([...getBought(), ...load()])
  keys.forEach(k => next.add(k))
  bought = next
  try { window.localStorage.setItem(KEY, JSON.stringify([...next])) } catch { /* storage unavailable */ }
  subs.forEach(fn => fn())
}
