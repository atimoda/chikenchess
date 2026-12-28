// Dinâmica pelo estado do boneco: what her body is doing (her stance) says what an instrument plays: it changes some of
// the instrument's numbers while she is in it (how many notes at once and their intervals, the register, the vibrato…)
// and may change how loud its notes are, from Pianississimo to Fortississimo (by default every stance is as loud). Each
// instrument has its own table (ItemDef.stances, Itens → Dinâmica pelo estado). Pure rules, no sound: the Pátio's combat (lib/pigchicken/combat.ts) applies them.
//   the dynamic multiplies the note's loudness on top of what already changes it (Volume pela distância, the depth
//   of a trigger): Forte is the loudness an instrument had before the dynamics, the others are softer or louder.
import { msg } from '../i18n'
import { SYNTH_KEYS } from './hand-synth'

// ---------- the dynamics ----------
export const DYNAMICS = ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'] as const
export type Dynamic = (typeof DYNAMICS)[number]
// a note's loudness (velocity) at each dynamic
export const DYNAMIC_VEL: Record<Dynamic, number> = { ppp: 0.14, pp: 0.24, p: 0.36, mp: 0.5, mf: 0.65, f: 0.8, ff: 0.9, fff: 1 }
// the orchestra's names (Italian in every language)
export const DYNAMIC_NAMES: Record<Dynamic, string> = {
  ppp: 'Pianississimo', pp: 'Pianissimo', p: 'Piano', mp: 'Mezzo-piano', mf: 'Mezzo-forte', f: 'Forte', ff: 'Fortissimo', fff: 'Fortississimo',
}
export const isDynamic = (v: unknown): v is Dynamic => typeof v === 'string' && (DYNAMICS as readonly string[]).includes(v)
/** What a dynamic does to a note's loudness: 1 at Forte (the loudness before the dynamics), up to 1.25 at fff. */
export const dynamicGain = (d: Dynamic) => DYNAMIC_VEL[d] / DYNAMIC_VEL.f

// ---------- the stances ----------
// in the order the panel lists them
export const STANCES = ['brood', 'crouch', 'crouchWalk', 'crouchRun', 'glide', 'idle', 'walk', 'run', 'jump', 'fly', 'slide'] as const
export type Stance = (typeof STANCES)[number]
export const STANCE_LABELS: Record<Stance, string> = {
  brood: msg('Chocando'), crouch: msg('Agachado'), crouchWalk: msg('Agachado andando'), crouchRun: msg('Agachado correndo'),
  glide: msg('Planando'), idle: msg('Parado'), walk: msg('Andando'), run: msg('Correndo'), jump: msg('Pulando'),
  fly: msg('Voando'), slide: msg('Slide'),
}
// the general rule: every instrument starts with it. What her body does never makes a note softer or louder by itself
// (walking and jumping are mostly just getting around); it changes what is played instead
export const DEFAULT_STANCE_DYNAMICS = Object.fromEntries(STANCES.map(s => [s, 'f'])) as Record<Stance, Dynamic>
/** Whether the stances change how loud an instrument plays: more than one dynamic in its table (its mark is shown). */
export const dynamicsVary = (table: StanceTable) => STANCES.some(s => table[s].dyn !== table.idle.dyn)
// the general rule until 24/12, to know a sheet saved before (lib/pigchicken/items.ts)
export const OLD_STANCE_DYNAMICS: Record<Stance, Dynamic> = {
  brood: 'ppp', crouch: 'pp', crouchWalk: 'mp', crouchRun: 'pp', glide: 'p', idle: 'mp', walk: 'mp', run: 'mf', jump: 'f', fly: 'ff', slide: 'fff',
}
// she counts as moving above this horizontal speed (px/s), as in the engine
export const STANCE_MOVING = 5

/**
 * Her stance from what the engine says of her body. `state`: the engine's state; `vx`, `vy`: her speed (px/s, down
 * positive); `run`: Correr held.
 *   in the air: Pular held is flying while she goes up and gliding while she comes down slowly; without it (or
 *   falling fast) she is jumping. On the ground: brooding, sliding, crouched (still, walking, or running with Correr
 *   held), running, walking; anything else (looking up, on a wall, carried, a portal) is standing still.
 */
export function stanceOf(body: { state: string; vx: number; vy?: number }, run = false): Stance {
  const s = body.state, moving = Math.abs(body.vx) > STANCE_MOVING
  if (s === 'brood' || s === 'shockingPrepare') return 'brood'
  if (s === 'slide') return 'slide'
  if (s === 'crouch') return moving ? (run ? 'crouchRun' : 'crouchWalk') : 'crouch'
  if (s === 'fly') return (body.vy ?? 0) > 0 ? 'glide' : 'fly'
  if (s === 'jump' || s === 'fastFall' || s === 'shockingAirPrepare' || s === 'shockingAirRelease' || s === 'shockingSpread') return 'jump'
  if (s === 'run') return 'run'
  if (s === 'walk') return 'walk'
  return 'idle'
}

// the movement binds held this frame (Chocar is `brood`, Agachar `crouch`; walk: Esquerda or Direita)
// (up: Olhar pra cima, the Clavemusicum's register)
export type MoveBinds = { run: boolean; crouch: boolean; brood: boolean; jump: boolean; walk: boolean; up?: boolean }
export const NO_MOVES: MoveBinds = { run: false, crouch: false, brood: false, jump: false, walk: false }
// sitting, Pular held this long (s) counts as flying (Pular held in the air)
export const SEATED_FLY_AFTER = 0.3

/**
 * Sitting at a fixed instrument nothing moves, so the binds held say the stance as if she did: Pular jumping (held
 * for SEATED_FLY_AFTER, flying), Chocar brooding, Agachar crouched (with Esquerda or Direita walking, and with Correr
 * too running), Correr running, Esquerda or Direita walking, nothing standing still. The order is the body's: in the
 * air first, then brooding (unless crouched), crouched, running. Gliding and the slide have no bind, unless `all`
 * (the Clavemusicum, where each stance is a chord): flying with Esquerda or Direita glides, and Agachar with Correr,
 * going nowhere, slides.
 */
export function bindStance(b: MoveBinds, jumpFor: number, all = false): Stance {
  if (b.jump) return jumpFor < SEATED_FLY_AFTER ? 'jump' : all && b.walk ? 'glide' : 'fly'
  if (b.brood && !b.crouch) return 'brood'
  if (b.crouch) return b.walk ? (b.run ? 'crouchRun' : 'crouchWalk') : all && b.run ? 'slide' : 'crouch'
  if (b.run) return 'run'
  return b.walk ? 'walk' : 'idle'
}

// ---------- an instrument's table ----------
// the numbers of an instrument a stance may change (keys of ItemDef; limits and units are the Itens panel's own)
// (chordType: the Acorde of an instrument on the Violão horizontal, lib/pigchicken/guitar-ring.ts)
// (pick: the Dedilhado; tuning: the Afinação of an instrument on the Violão scale, lib/pigchicken/guitar.ts)
// (the last ones are the Synth's: lib/pigchicken/hand-synth.ts; only an instrument with that voice lists them)
// (int2 … int4: the interval of each note over the aim's, noteFan: the angle between them, lib/pigchicken/chord-intervals.ts)
export const STANCE_PARAMS = ['pellets', 'int2', 'int3', 'int4', 'noteFan', 'strum', 'pick', 'chordType', 'slapPop', 'palmMute', 'gallop', 'tuning', 'rate', 'noteLen', 'octave', 'arpBeat', 'ringNotes', 'vibratoDepth', 'vibratoRate', 'tremolo', 'speed', 'damage', 'stun', 'recoilPush', 'chromatic', ...SYNTH_KEYS] as const
export type StanceParam = (typeof STANCE_PARAMS)[number]
export const isStanceParam = (v: unknown): v is StanceParam => typeof v === 'string' && (STANCE_PARAMS as readonly string[]).includes(v)
// the names that differ from the Itens panel's when the item is an instrument
export const STANCE_PARAM_LABELS: Partial<Record<StanceParam, string>> = { pellets: msg('Notas simultâneas'), speed: msg('Velocidade da nota') }
// one stance of an instrument: the dynamic of its notes and the numbers it changes while she is in it (a list, in
// the order of STANCE_PARAMS, one entry per number: the panels' saved levels keep a list whole, lib/pigchicken/
// patio-tuning.ts)
export type StanceSet = { key: StanceParam; value: number }
export type StanceRule = { dyn: Dynamic; set: StanceSet[] }
export type StanceTable = Record<Stance, StanceRule>

const setList = (values: Partial<Record<StanceParam, number>>): StanceSet[] =>
  STANCE_PARAMS.filter(k => values[k] !== undefined).map(k => ({ key: k, value: values[k]! }))

/** The general rule's table, with an instrument's own numbers per stance over it (`sets`). */
export const defaultStances = (sets: Partial<Record<Stance, Partial<Record<StanceParam, number>>>> = {}): StanceTable =>
  Object.fromEntries(STANCES.map(s => [s, { dyn: DEFAULT_STANCE_DYNAMICS[s], set: setList(sets[s] ?? {}) }])) as StanceTable

/** A stance's numbers with one more (or its new value), or without it (`value` undefined). */
export function withStanceSet(set: readonly StanceSet[], key: StanceParam, value: number | undefined): StanceSet[] {
  const values: Partial<Record<StanceParam, number>> = Object.fromEntries(set.map(e => [e.key, e.value]))
  if (value === undefined) delete values[key]; else values[key] = value
  return setList(values)
}

/**
 * A saved table over `base`, each value checked: an unknown dynamic keeps the base's; a stance's own list of numbers
 * replaces the base's whole (an unknown one is dropped, a repeated one counts once, the others go through `clamp`,
 * the Itens panel's limits).
 */
export function cleanStances(raw: unknown, base: StanceTable, clamp: (key: StanceParam, n: number) => number): StanceTable {
  const out = structuredClone(base)
  if (!raw || typeof raw !== 'object') return out
  for (const s of STANCES) {
    const r = (raw as Record<string, unknown>)[s]
    if (!r || typeof r !== 'object') continue
    const { dyn, set } = r as { dyn?: unknown; set?: unknown }
    if (isDynamic(dyn)) out[s].dyn = dyn
    if (Array.isArray(set)) {
      const values: Partial<Record<StanceParam, number>> = {}
      for (const e of set as unknown[]) {
        const { key, value } = (e && typeof e === 'object' ? e : {}) as { key?: unknown; value?: unknown }
        if (isStanceParam(key) && typeof value === 'number' && Number.isFinite(value)) values[key] = clamp(key, value)
      }
      out[s].set = setList(values)
    }
  }
  return out
}

/** An item as it plays in a stance: its own numbers with that stance's over them (the item itself when it changes none). */
export function stanceItem<T extends { stances: StanceTable }>(d: T, stance: Stance): T {
  const set = d.stances[stance]?.set
  return set?.length ? { ...d, ...Object.fromEntries(set.map(e => [e.key, e.value])) } : d
}
