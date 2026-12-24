// Notas simultâneas by interval (Itens → Música and Dinâmica pelo estado): which notes sound with the aim's when an
// instrument plays more than one (ItemDef.int2 … int4, the 2nd to the 4th note), counted in degrees of the zone's key
// over the aim's note, so they are always in key: a third is major or minor as the key has it. 0 is Automático, the
// note the instrument's own chord would play there. Also how far apart the notes leave her (ItemDef.noteFan).
// Pure maths: no sound, no drawing, no combat state.
import { msg } from '../i18n'

export const INTERVAL_KEYS = ['int2', 'int3', 'int4'] as const
export type IntervalKey = (typeof INTERVAL_KEYS)[number]
export type Intervals = readonly [number, number, number]
export const isIntervalKey = (k: string): k is IntervalKey => (INTERVAL_KEYS as readonly string[]).includes(k)
/** The least Notas simultâneas a slot sounds with: 2 for the 2nd note … */
export const intervalNotes = (k: IntervalKey) => INTERVAL_KEYS.indexOf(k) + 2
// an octave under the aim's note … two octaves over it
export const INTERVAL_MIN = -7, INTERVAL_MAX = 14
export const intervalsOf = (d: Record<IntervalKey, number>): Intervals => [d.int2, d.int3, d.int4]

const NAMES = [
  msg('Automático (acorde)'), msg('Segunda'), msg('Terça'), msg('Quarta'), msg('Quinta'), msg('Sexta'), msg('Sétima'), msg('Oitava'),
  msg('Nona'), msg('Décima'), msg('Décima primeira'), msg('Décima segunda'), msg('Décima terceira'), msg('Décima quarta'), msg('Duas oitavas'),
]
/** How the panels write an interval (`label` translates, with values). */
export function intervalName(n: number, label: (text: string, values?: Record<string, string>) => string = s => s): string {
  const k = Math.max(INTERVAL_MIN, Math.min(INTERVAL_MAX, Math.round(n))), name = label(NAMES[Math.abs(k)])
  return k < 0 ? label(msg('{intervalo} abaixo'), { intervalo: name }).replace('{intervalo}', name) : name
}
/** Every choice of the panels: Automático, the ones over the note from the nearest, then the ones under it. */
export const INTERVALS: readonly number[] = [
  ...Array.from({ length: INTERVAL_MAX + 1 }, (_, i) => i), ...Array.from({ length: -INTERVAL_MIN }, (_, i) => -1 - i),
]

const pc = (m: number) => ((Math.round(m) % 12) + 12) % 12
// a root outside the key (or a key without seven notes): the major intervals with the minor seventh
const OUTSIDE = [0, 2, 4, 5, 7, 9, 10]
/** An interval in semitones: `degrees` of the key (`steps`: its seven-note scale from `tonic`) over `root`. */
export function intervalSemis(steps: readonly number[], tonic: number, root: number, degrees: number): number {
  const at = steps.length === 7 ? steps.indexOf(pc(root - tonic)) : -1
  const own = at < 0 ? OUTSIDE : steps, k = (at < 0 ? 0 : at) + Math.round(degrees)
  return own[((k % 7) + 7) % 7] + 12 * Math.floor(k / 7) - own[at < 0 ? 0 : at]
}

/**
 * The `n` notes sounding with the aim's note `root` first: each slot's own interval, or in Automático the next note of
 * the instrument's chord (`auto`) not taken yet. A note outside the instrument's `range` moves by octaves into it, past
 * one that already sounds. null: no slot in use asks for an interval (the instrument's chord as it is).
 */
export function intervalChord(steps: readonly number[], tonic: number, root: number, n: number, ints: Intervals, auto: readonly number[], range: readonly [number, number] | null = null): number[] | null {
  const slots = ints.slice(0, Math.max(0, Math.round(n) - 1))
  if (!slots.some(v => v)) return null
  const [lo, hi] = range ?? [-Infinity, Infinity]
  const asked = slots.map(v => (v ? root + intervalSemis(steps, tonic, root, v) : null))
  const out = [root], spare = [...auto].sort((a, b) => a - b).filter(m => m !== root && !asked.includes(m))
  for (const a of asked) {
    let m = a ?? spare.shift()
    if (m === undefined) continue
    while (m > hi) m -= 12
    while (m < lo) m += 12
    if (out.includes(m)) m = [m - 12, m + 12].find(o => o >= lo && o <= hi && !out.includes(o)) ?? m
    if (!out.includes(m)) out.push(m)
  }
  return out
}
