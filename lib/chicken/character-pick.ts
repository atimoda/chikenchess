// The character selection shown when the globe's portal takes her to the Pátio: a class (Chi, Pig, Ken, Humano), a
// race of that class (a breed of the Vestiário) and the Destreza split in three diagrams (instruments, weapons,
// abilities; dexterity.ts). Kept in this browser. The race becomes the player's look when the Pátio opens
// (takePickedLook); the abilities bend the class's numbers (roles.ts) on the globe, in the Pátio and online.
import { msg } from '../i18n'
import { LOOK_ART, type ChickenLook } from './look-art'
import { variantClass } from './beast-art'
import { evenShares, normalizeShares } from './dexterity'
import { ROLE_IDS, ROLE_LABEL, rolesOf, type RoleShares } from './roles'

export type CharClassId = 'chi' | 'pig' | 'ken' | 'hum'
type Klass = ReturnType<typeof variantClass>
// each class with its base race (the first of its row)
export const CHAR_CLASSES: { id: CharClassId; klass: Klass; label: string; base: string }[] = [
  { id: 'chi', klass: 'galinha', label: 'Chi', base: 'caipira' },
  { id: 'pig', klass: 'porco', label: 'Pig', base: 'porco-rosa' },
  { id: 'ken', klass: 'raposa', label: 'Ken', base: 'raposa-vermelha' },
  { id: 'hum', klass: 'humano', label: msg('Humano'), base: 'humano-mulher' },
]
export const charClass = (id: CharClassId) => CHAR_CLASSES.find(c => c.id === id) ?? CHAR_CLASSES[0]
/** The class a breed belongs to. */
export const classOfBreed = (breed: string): CharClassId => CHAR_CLASSES.find(c => c.klass === variantClass(breed))?.id ?? 'chi'
/** The races of a class, its base race first. */
export function classRaces(id: CharClassId) {
  const c = charClass(id)
  const list = LOOK_ART.BREEDS.filter(b => b.klass === c.klass)
  const base = list.find(b => b.id === c.base)
  return base ? [base, ...list.filter(b => b !== base)] : list
}

// the three diagrams of Especialidade, each with its categories (ids are what is saved)
export type SpecialtyId = 'instruments' | 'weapons' | 'roles'
export const SPECIALTIES: { id: SpecialtyId; label: string; cats: { id: string; label: string }[] }[] = [
  { id: 'instruments', label: msg('Instrumentos'), cats: [
    { id: 'wind', label: msg('Sopros') }, { id: 'strings', label: msg('Cordas') }, { id: 'keys', label: msg('Teclas') }, { id: 'percussion', label: msg('Percussão') },
  ] },
  { id: 'weapons', label: msg('Armas'), cats: [
    { id: 'light', label: msg('Leves') }, { id: 'heavy', label: msg('Pesadas') }, { id: 'utility', label: msg('Utilitárias') },
  ] },
  { id: 'roles', label: msg('Habilidades'), cats: ROLE_IDS.map(id => ({ id, label: ROLE_LABEL[id] })) },
]

// Especialidade de fábrica of each class (Instrumentos: Sopros, Cordas, Teclas, Percussão; Armas: Leves, Pesadas,
// Utilitárias; Habilidades: Healer, Crowd Control, Tank, Fragger): Chi is a healer and an assassin with a bird's
// winds, Pig a tank that holds the field with the drums and heavy weapons, Ken a fragger with strings and light
// weapons; Humano splits evenly. Picking a class starts from it.
export const CLASS_DEX: Record<CharClassId, Record<SpecialtyId, number[]>> = {
  chi: { instruments: [40, 25, 20, 15], weapons: [50, 15, 35], roles: [47, 3, 3, 47] },
  pig: { instruments: [20, 15, 25, 40], weapons: [15, 50, 35], roles: [3, 47, 47, 3] },
  ken: { instruments: [25, 40, 20, 15], weapons: [50, 20, 30], roles: [15, 20, 15, 50] },
  hum: { instruments: [25, 25, 25, 25], weapons: [34, 33, 33], roles: [25, 25, 25, 25] },
}
/** A class's Especialidade de fábrica (a copy). */
export const classDex = (id: CharClassId): Record<SpecialtyId, number[]> => Object.fromEntries(SPECIALTIES.map(s => [s.id, [...CLASS_DEX[id][s.id]]])) as Record<SpecialtyId, number[]>

export type CharacterPick = { breed: string; dex: Record<SpecialtyId, number[]> }
const KEY = 'chickenchess:character-pick:v1'
const PENDING = 'chickenchess:character-pick-pending'

const breedExists = (id: unknown): id is string => typeof id === 'string' && LOOK_ART.BREEDS.some(b => b.id === id)
export const defaultDex = (): Record<SpecialtyId, number[]> => Object.fromEntries(SPECIALTIES.map(s => [s.id, evenShares(s.cats.length)])) as Record<SpecialtyId, number[]>

/** A saved pick made whole and safe (an unknown race: the Caipira; shares that do not add up: an even split). */
export function normalizePick(raw: unknown): CharacterPick {
  const r = (raw && typeof raw === 'object' ? raw : {}) as { breed?: unknown; dex?: Record<string, unknown> }
  const dex = r.dex && typeof r.dex === 'object' ? r.dex : {}
  return {
    breed: breedExists(r.breed) ? r.breed : 'caipira',
    dex: Object.fromEntries(SPECIALTIES.map(s => [s.id, normalizeShares(dex[s.id], s.cats.length)])) as Record<SpecialtyId, number[]>,
  }
}

/** The race a look is (its whole breed), else the base race of its class. */
export function breedOfLook(look: ChickenLook): string {
  const same = LOOK_ART.BREEDS.find(b => { const l = LOOK_ART.breedLook(b.id); return LOOK_ART.SLOTS.every(s => l[s.id] === look[s.id]) })
  return same?.id ?? charClass(classOfBreed(look.torso)).base
}

// ---------- kept in this browser ----------
let pick: CharacterPick | null = null
let loaded = false
const subs = new Set<() => void>()
function load() {
  if (loaded || typeof window === 'undefined') return
  loaded = true
  try {
    const raw = window.localStorage.getItem(KEY)
    pick = raw ? normalizePick(JSON.parse(raw)) : null
  } catch { pick = null }
}
/** The last confirmed pick; null: never chosen (the abilities do not bend anything). */
export function getCharacterPick(): CharacterPick | null { load(); return pick }
export function subscribeCharacterPick(fn: () => void) { subs.add(fn); return () => { subs.delete(fn) } }
/** Confirms a pick: kept, and its race waits to become the look of the next Pátio that opens. */
export function confirmCharacterPick(next: CharacterPick) {
  load()
  pick = normalizePick(next)
  try {
    window.localStorage.setItem(KEY, JSON.stringify(pick))
    window.sessionStorage.setItem(PENDING, pick.breed)
  } catch { /* storage unavailable */ }
  subs.forEach(fn => fn())
}
/** The race confirmed at the portal, once: the look the Pátio takes for Player 1 (null: nothing new). */
export function takePickedLook(): ChickenLook | null {
  try {
    const id = window.sessionStorage.getItem(PENDING)
    if (!id) return null
    window.sessionStorage.removeItem(PENDING)
    return breedExists(id) ? LOOK_ART.breedLook(id) : null
  } catch { return null }
}

// the abilities of a pick, as the engine takes them (stable object while the pick does not change)
let rolesFor: CharacterPick | null = null, rolesNow: RoleShares | null = null
export function pickRoles(p: CharacterPick | null = getCharacterPick()): RoleShares | null {
  if (!p) return null
  if (p !== rolesFor) { rolesFor = p; rolesNow = rolesOf(p.dex.roles) }
  return rolesNow
}
