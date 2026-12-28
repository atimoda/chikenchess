// The glow of the items lying on the floor (Configurações do Pátio → Brilho dos itens): a column of light standing
// over each item and a lit outline around it. amount (the maximum) is the glow with the boneco on the item; min, the
// glow at `distance` from it and beyond; in between it goes from one to the other. amount 0 is off; 100 is the full
// beam. Saved in the Pátio's settings.
// Each group of items has its own color: instruments, weapons, utilities (sports tools, magic, keys, the Grade de
// blocos' items, cages) and consumables (Bear Gummy, Cok).
import { msg } from '../i18n'
import { CONSUMABLE_IDS, FIXED_IDS, INSTRUMENT_IDS, WEAPON_IDS, type ItemId } from './items'

export type ItemGlowGroup = 'instrument' | 'weapon' | 'utility' | 'consumable'
export type ItemGlowColors = Record<ItemGlowGroup, string>
export type ItemGlow = { amount: number; min: number; distance: number; colors: ItemGlowColors }

export const ITEM_GLOW = { min: 0, max: 100, step: 1 } as const
// Distância do brilho (world units): where the glow has fallen to its minimum
export const ITEM_GLOW_DISTANCE = { min: 50, max: 3840, step: 10, default: 600 } as const
export const ITEM_GLOW_GROUPS: { id: ItemGlowGroup; label: string }[] = [
  { id: 'instrument', label: msg("Instrumentos") }, { id: 'weapon', label: msg("Armas") },
  { id: 'utility', label: msg("Utilitários") }, { id: 'consumable', label: msg("Consumíveis") },
]
export const ITEM_GLOW_COLORS: ItemGlowColors = { instrument: '#ffc93c', weapon: '#b05cff', utility: '#3d8bff', consumable: '#3ddc84' }
export const ITEM_GLOW_OFF: ItemGlow = { amount: 0, min: 0, distance: ITEM_GLOW_DISTANCE.default, colors: ITEM_GLOW_COLORS }
/** The game's default: what a new Pátio gets (data/pigchicken/default-patio.json) and the campaign's phases use. */
export const ITEM_GLOW_STANDARD: ItemGlow = { ...ITEM_GLOW_OFF, min: 33, amount: 100 }

const INSTRUMENTS = new Set<ItemId>([...INSTRUMENT_IDS, ...FIXED_IDS])
const WEAPONS = new Set<ItemId>(WEAPON_IDS)
const CONSUMABLES = new Set<ItemId>(CONSUMABLE_IDS)
export function itemGlowGroup(id: ItemId): ItemGlowGroup {
  return INSTRUMENTS.has(id) ? 'instrument' : WEAPONS.has(id) ? 'weapon' : CONSUMABLES.has(id) ? 'consumable' : 'utility'
}
export const itemGlowColor = (glow: ItemGlow, id: ItemId) => glow.colors[itemGlowGroup(id)]
export const sameItemGlowColors = (a: ItemGlowColors, b: ItemGlowColors = ITEM_GLOW_COLORS) => ITEM_GLOW_GROUPS.every(g => a[g.id] === b[g.id])

const HEX = /^#[0-9a-f]{6}$/i
const hex = (v: unknown) => typeof v === 'string' && HEX.test(v) ? v.toLowerCase() : undefined

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : undefined

// (a Pátio saved before the groups had one `color` for every item: it stays as the instruments' color; one saved
// before the distance had one amount: it is both the minimum and the maximum, the same glow everywhere)
export function normalizeItemGlow(raw: unknown): ItemGlow | undefined {
  const r = raw as { amount?: unknown; min?: unknown; distance?: unknown; color?: unknown; colors?: unknown } | null
  if (!r || typeof r !== 'object' || num(r.amount) === undefined) return undefined
  const amount = Math.round(clamp(r.amount as number, ITEM_GLOW.min, ITEM_GLOW.max))
  const min = Math.round(clamp(num(r.min) ?? amount, ITEM_GLOW.min, amount))
  const D = ITEM_GLOW_DISTANCE, distance = Math.round(clamp(num(r.distance) ?? D.default, D.min, D.max) / D.step) * D.step
  const saved = (r.colors && typeof r.colors === 'object' ? r.colors : {}) as Partial<Record<ItemGlowGroup, unknown>>
  const colors = { ...ITEM_GLOW_COLORS }
  for (const { id } of ITEM_GLOW_GROUPS) colors[id] = hex(saved[id]) ?? (id === 'instrument' ? hex(r.color) : undefined) ?? ITEM_GLOW_COLORS[id]
  return { amount, min, distance, colors }
}
/** Whether the glow is as a Pátio without it has it (off, default distance and colors): then it leaves the settings. */
export const itemGlowUnset = (g: ItemGlow) => g.amount === 0 && g.distance === ITEM_GLOW_DISTANCE.default && sameItemGlowColors(g.colors)

/** The amount (0–100) of an item's glow with the nearest boneco `d` world units away (null: no boneco, the maximum). */
export function itemGlowAt(glow: ItemGlow, d: number | null): number {
  if (d === null || !(glow.min < glow.amount)) return glow.amount
  const k = Math.max(0, Math.min(1, d / glow.distance))
  return glow.amount + (glow.min - glow.amount) * k
}

/** How the glow looks at an amount (1–100), or null when it is off. Low amounts are much softer than the top. */
export type ItemGlowLook = {
  beam: number; beamH: number; beamW: number // the column: opacity, height and width (world px)
  halo: number; haloR: number // the soft light around the item: opacity and blur radius (px)
  rim: number; rimW: number // the crisp outline: opacity and thickness (px)
  pool: number // the light on the floor under it
}
export function itemGlowLook(amount: number): ItemGlowLook | null {
  if (!(amount > 0)) return null
  const g = Math.min(1, amount / ITEM_GLOW.max)
  return {
    beam: 0.06 + 0.89 * g ** 1.4, beamH: 60 + 190 * g, beamW: 24 + 44 * g,
    halo: 0.25 + 0.75 * g, haloR: 3 + 10 * g,
    rim: 0.25 + 0.75 * g ** 1.2, rimW: 1 + 1.6 * g,
    pool: 0.12 + 0.5 * g,
  }
}
