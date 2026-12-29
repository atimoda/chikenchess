// The character selection shown when the globe's portal takes her to the Pátio: a class (Chi, Pig, Ken, Muié, Homi), a
// race of that class (a breed of the Vestiário) and the Destreza split in three diagrams (instruments, weapons,
// abilities; dexterity.ts). Kept in this browser. The race becomes the player's look when the Pátio opens
// (takePickedLook); the abilities bend the class's numbers (roles.ts) on the globe, in the Pátio and online.
import { msg } from '../i18n'
import { LOOK_ART, type ChickenLook } from './look-art'
import { variantClass } from './beast-art'
import { evenLevels, normalizeLevels } from './dexterity'
import { liveDefault } from '../game-defaults'
import { ROLE_IDS, ROLE_LABEL, rolesOf, type RoleLevels } from './roles'

export type CharClassId = 'chi' | 'pig' | 'ken' | 'muie' | 'homi'
type Klass = ReturnType<typeof variantClass>
// the people of Homi (the rest of the people are Muié's)
const HOMI = /^humano-(homem|menino)(-|$)/
// each class with its base race (the first of its row) and the breeds it takes
export const CHAR_CLASSES: { id: CharClassId; klass: Klass; label: string; base: string; takes?: (id: string) => boolean }[] = [
  { id: 'chi', klass: 'galinha', label: 'Chi', base: 'caipira' },
  { id: 'pig', klass: 'porco', label: 'Pig', base: 'porco-rosa' },
  { id: 'ken', klass: 'raposa', label: 'Ken', base: 'raposa-vermelha' },
  { id: 'muie', klass: 'humano', label: 'Muié', base: 'humano-mulher', takes: id => !HOMI.test(id) },
  { id: 'homi', klass: 'humano', label: 'Homi', base: 'humano-homem', takes: id => HOMI.test(id) },
]
export const charClass = (id: CharClassId) => CHAR_CLASSES.find(c => c.id === id) ?? CHAR_CLASSES[0]
/** The class a breed belongs to. */
export const classOfBreed = (breed: string): CharClassId => CHAR_CLASSES.find(c => c.klass === variantClass(breed) && (!c.takes || c.takes(breed)))?.id ?? 'chi'
// what the selection calls a race where it differs from the Vestiário's name: inside Muié and Homi the grown-up zombie
// is just Zumbi, and the children's zombies Minina-zumbi and Minino-zumbi
const RACE_TITLE: Record<string, string> = {
  'humano-mulher-zumbi': 'Zumbi', 'humano-homem-zumbi': 'Zumbi', 'humano-menina-zumbi': 'Minina-zumbi', 'humano-menino-zumbi': 'Minino-zumbi',
}
/** A race's name in the selection: its own there (untranslated, as the people's), else its label to translate. */
export const raceTitle = (race: { id: string; label: string }) => RACE_TITLE[race.id] ?? race.label
/** The races of a class, its base race first. */
export function classRaces(id: CharClassId) {
  const list = LOOK_ART.BREEDS.filter(b => !b.npc && classOfBreed(b.id) === id)
  const base = list.find(b => b.id === charClass(id).base)
  return base ? [base, ...list.filter(b => b !== base)] : list
}

/** Where the races' row centres, in STEPs from the classes' centre: under the class picked (`at`, its index from the
 *  middle) as near as the honeycomb lets it, its tiles between two classes, not past the classes' row by more than
 *  half a tile; a row wider than the classes' stays in the middle. */
export function raceRowShift(n: number, at: number, classes: number): number {
  const half = (n - 1) / 2, edge = (classes - 1) / 2 + 0.5
  // the tiles' centres fall halfway between two classes' (those sit at j - (classes - 1) / 2)
  const fits = (c: number) => { const k = c - half - (classes - 1) / 2 - 0.5; return Math.abs(k - Math.round(k)) < 1e-9 }
  const room = edge - half
  let best: number | null = null
  for (let k = -2 * Math.ceil(edge); k <= 2 * Math.ceil(edge); k++) {
    const c = k / 2
    if (!fits(c) || Math.abs(c) > room + 1e-9) continue
    // nearest the class picked; between two as near, the one nearer the middle
    if (best === null || Math.abs(c - at) < Math.abs(best - at) - 1e-9 || (Math.abs(Math.abs(c - at) - Math.abs(best - at)) < 1e-9 && Math.abs(c) < Math.abs(best))) best = c
  }
  return best ?? (fits(0) ? 0 : 0.5)
}

// the three diagrams of Especialidade, each with its categories (ids are what is saved)
export type SpecialtyId = 'instruments' | 'weapons' | 'roles'
export const SPECIALTIES: { id: SpecialtyId; label: string; cats: { id: string; label: string }[] }[] = [
  { id: 'instruments', label: msg('Instrumentos'), cats: [
    { id: 'wind', label: msg('Sopros') }, { id: 'strings', label: msg('Cordas') }, { id: 'keys', label: msg('Teclas') }, { id: 'percussion', label: msg('Percussão') },
  ] },
  { id: 'weapons', label: msg('Armas'), cats: [
    { id: 'light', label: msg('Armas Leves') }, { id: 'heavy', label: msg('Pesadas') }, { id: 'utility', label: msg('Utilitárias') },
  ] },
  { id: 'roles', label: msg('Habilidades'), cats: ROLE_IDS.map(id => ({ id, label: ROLE_LABEL[id] })) },
]

// Especialidade de fábrica of each class (Instrumentos: Sopros, Cordas, Teclas, Percussão; Armas: Armas Leves, Pesadas,
// Utilitárias; Habilidades: Healer, Crowd Control, Tank, Fragger), in levels from 0 Desastre to 6 Virtuoso, each
// diagram adding up to 8 (dexterity.ts): Chi is a healer and an assassin, Pig a tank that holds the field with heavy
// weapons, Ken a fragger and a tank; Muié and Homi split their abilities evenly. Picking a class starts from it.
// These are the code's: the admin's "Salvar no game" on the selection saves the game's own (part 'classDex' of
// lib/game-defaults.ts), which CLASS_DEX follows.
export type ClassDex = Record<CharClassId, Record<SpecialtyId, number[]>>
export const CODE_CLASS_DEX: ClassDex = {
  chi: { instruments: [0, 3, 0, 5], weapons: [5, 0, 3], roles: [4, 0, 0, 4] },
  pig: { instruments: [5, 0, 2, 1], weapons: [0, 6, 2], roles: [0, 4, 4, 0] },
  ken: { instruments: [4, 4, 0, 0], weapons: [2, 1, 5], roles: [1, 0, 3, 4] },
  muie: { instruments: [0, 1, 6, 1], weapons: [3, 3, 2], roles: [2, 2, 2, 2] },
  homi: { instruments: [0, 2, 0, 6], weapons: [3, 3, 2], roles: [2, 2, 2, 2] },
}
/** The classes' Especialidade as a saved part reads: every class and diagram whole (a missing or broken one: the
 *  code's; percentages, saved before 29/12/2026: as levels). */
export function classDexOver(raw: unknown): ClassDex {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, Record<string, unknown> | undefined>
  return Object.fromEntries(CHAR_CLASSES.map(c => [c.id, Object.fromEntries(SPECIALTIES.map(s => {
    const v = r[c.id]?.[s.id]
    return [s.id, Array.isArray(v) && v.length === s.cats.length ? normalizeLevels(v, s.cats.length) : [...CODE_CLASS_DEX[c.id][s.id]]]
  }))])) as ClassDex
}
/** The game's Especialidade de fábrica of each class: the saved one, else the code's (kept current in place). */
export const CLASS_DEX: ClassDex = liveDefault('classDex', CODE_CLASS_DEX, classDexOver)
/** A class's Especialidade de fábrica (a copy). */
export const classDex = (id: CharClassId): Record<SpecialtyId, number[]> => Object.fromEntries(SPECIALTIES.map(s => [s.id, [...CLASS_DEX[id][s.id]]])) as Record<SpecialtyId, number[]>
/** The game's classes with this class's Especialidade in place of its own, as the part is saved. */
export const classDexWith = (all: ClassDex, id: CharClassId, dex: Record<SpecialtyId, number[]>): ClassDex => ({ ...classDexOver(all), [id]: classDexOver({ [id]: dex })[id] })

export type CharacterPick = { breed: string; dex: Record<SpecialtyId, number[]> }
const KEY = 'chickenchess:character-pick:v1'
const PENDING = 'chickenchess:character-pick-pending'

const breedExists = (id: unknown): id is string => typeof id === 'string' && LOOK_ART.BREEDS.some(b => b.id === id && !b.npc)
export const defaultDex = (): Record<SpecialtyId, number[]> => Object.fromEntries(SPECIALTIES.map(s => [s.id, evenLevels(s.cats.length)])) as Record<SpecialtyId, number[]>

/** A saved pick made whole and safe (an unknown race: the Caipira; diagrams saved as percentages, before 29/12/2026:
 *  as levels; broken ones: an even split). */
export function normalizePick(raw: unknown): CharacterPick {
  const r = (raw && typeof raw === 'object' ? raw : {}) as { breed?: unknown; dex?: Record<string, unknown> }
  const dex = r.dex && typeof r.dex === 'object' ? r.dex : {}
  return {
    breed: breedExists(r.breed) ? r.breed : 'caipira',
    dex: Object.fromEntries(SPECIALTIES.map(s => [s.id, normalizeLevels(dex[s.id], s.cats.length)])) as Record<SpecialtyId, number[]>,
  }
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
let rolesFor: CharacterPick | null = null, rolesNow: RoleLevels | null = null
export function pickRoles(p: CharacterPick | null = getCharacterPick()): RoleLevels | null {
  if (!p) return null
  if (p !== rolesFor) { rolesFor = p; rolesNow = rolesOf(p.dex.roles) }
  return rolesNow
}
