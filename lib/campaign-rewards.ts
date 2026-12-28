// What a phase of the campaign gives (docs/mechanics/patio/campaign-rewards.md): winning the match on its table gives
// one of the city's skins (and, against the NPC that challenges there, the piece of clothing it offers), its challenge one of the city's accessories, drawn among the ones the player does not have
// yet, and both together the city's kit. What was won is kept in this browser, the skins and the accessories with what
// the Vestiário's shop sold. The prizes wait in a queue for their ceremony (components/pigchicken/phase-prizes.tsx).
import { ACCESSORIES, type AccessorySlot } from './chicken/accessories'
import { LOOK_ART } from './chicken/look-art'
import { buySkins, getBought, shopKey } from './chicken/skin-shop'
import { depositGoldenEggs } from './game-progression'

export type Prize =
  | { kind: 'skin'; id: string }
  | { kind: 'accessory'; slot: AccessorySlot; id: string }
  | { kind: 'eggs'; n: number }
  | { kind: 'kit'; cityId: string }
export type Piece = { slot: AccessorySlot; id: string }
// host: what the NPC that challenges at the phase's table gives to who beats it
type CityPrizes = { skins: readonly string[]; accessories: readonly Piece[]; host?: Piece }
/** The golden eggs of a challenge done without firing a shot, once per phase. */
export const NO_SHOT_EGGS = 5
export const CITY_PRIZES: Readonly<Record<string, CityPrizes>> = {
  'dortmund-1966': {
    skins: ['chi-estreia', 'chi-valsa'],
    accessories: [{ slot: 'hat', id: 'usher' }, { slot: 'glasses', id: 'opera' }, { slot: 'shoes', id: 'spats' }],
    host: { slot: 'hat', id: 'caretaker' },
  },
}
export const cityPrizes = (cityId: string): CityPrizes | null => Object.hasOwn(CITY_PRIZES, cityId) ? CITY_PRIZES[cityId] : null
export const skinKeys = (id: string) => LOOK_ART.SLOTS.map(s => shopKey(s.id, id))
export const accessoryKey = (slot: AccessorySlot, id: string) => `${slot}:${id}`
export const prizeLabel = (p: Prize): string =>
  p.kind === 'skin' ? LOOK_ART.BREEDS.find(b => b.id === p.id)?.label ?? '' : p.kind === 'accessory' ? ACCESSORIES[p.slot].find(a => a.id === p.id)?.label ?? '' : ''

// ---------- what this browser has done of each phase ----------
type Done = { match?: true; challenge?: true; clean?: true; kit?: true }
const KEY = 'chickenchess:campaign-phases:v1'
function read(): Record<string, Done> {
  try {
    const v: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? '{}')
    return v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, Done> : {}
  } catch { return {} }
}
export const phaseDone = (cityId: string): Done => { const all = read(); return Object.hasOwn(all, cityId) ? { ...all[cityId] } : {} }
function mark(cityId: string, what: keyof Done) {
  const all = read()
  all[cityId] = { ...(Object.hasOwn(all, cityId) ? all[cityId] : {}), [what]: true }
  try { window.localStorage.setItem(KEY, JSON.stringify(all)) } catch { /* storage unavailable: this visit has it */ }
  return all[cityId]
}

// ---------- the ceremony's queue ----------
let queue: readonly Prize[] = [], turn = 0
const NONE: readonly Prize[] = []
const subs = new Set<() => void>()
const change = (next: readonly Prize[]) => { queue = next; subs.forEach(f => f()) }
export const prizeQueue = {
  subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f) } },
  get: () => queue, server: () => NONE,
  /** Which one of this visit's prizes is on now. */
  turn: () => turn,
  shown: () => { turn++; change(queue.slice(1)) },
}

const draw = <T>(list: readonly T[], rand: () => number): T | null => list.length ? list[Math.min(list.length - 1, Math.floor(rand() * list.length))] : null
function give(cityId: string, done: Done, prizes: Prize[]) {
  if (done.match && done.challenge && !done.kit) { mark(cityId, 'kit'); prizes.push({ kind: 'kit', cityId }) }
  if (prizes.length) change([...queue, ...prizes])
  return prizes
}
/** A piece of clothing won outside a phase (lib/chess-prizes.ts), with its ceremony; false: the player had it. */
export function winPiece(piece: Piece): boolean {
  const key = accessoryKey(piece.slot, piece.id)
  if (getBought().has(key)) return false
  buySkins([key]); change([...queue, { kind: 'accessory', ...piece }])
  return true
}
/** The match on the phase's table was won against the bot; host: the bot was the NPC that challenges there. */
export function winPhaseMatch(cityId: string, host = false, rand: () => number = Math.random): Prize[] {
  const city = cityPrizes(cityId)
  if (!city) return []
  const has = getBought(), id = draw(city.skins.filter(s => !skinKeys(s).every(k => has.has(k))), rand)
  const prizes: Prize[] = []
  if (host && city.host && !has.has(accessoryKey(city.host.slot, city.host.id))) { buySkins([accessoryKey(city.host.slot, city.host.id)]); prizes.push({ kind: 'accessory', ...city.host }) }
  if (id) { buySkins(skinKeys(id)); prizes.push({ kind: 'skin', id }) }
  return give(cityId, mark(cityId, 'match'), prizes)
}
/** The phase's challenge was done (Dortmund: the hall full). clean: without firing a shot in it. */
export function winPhaseChallenge(cityId: string, clean: boolean, rand: () => number = Math.random): Prize[] {
  const city = cityPrizes(cityId)
  if (!city) return []
  const has = getBought(), a = draw(city.accessories.filter(x => !has.has(accessoryKey(x.slot, x.id))), rand), prizes: Prize[] = []
  if (a) { buySkins([accessoryKey(a.slot, a.id)]); prizes.push({ kind: 'accessory', ...a }) }
  if (clean && !phaseDone(cityId).clean) { mark(cityId, 'clean'); depositGoldenEggs(NO_SHOT_EGGS); prizes.push({ kind: 'eggs', n: NO_SHOT_EGGS }) }
  return give(cityId, mark(cityId, 'challenge'), prizes)
}
