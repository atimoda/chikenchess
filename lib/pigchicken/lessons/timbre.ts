// Os sons nos vidros (Tóquio 1991): a machine keeps one instrument in each jar. Music plays, and she opens the jars of
// the instruments that are in it: one alone at first, then two together, then three. Each one found comes out louder and
// goes on dancing in its jar; a wrong one cracks and a customer leaves.
import { msg } from '../../i18n'
import { bpmField, bpmOf } from './rhythm'
import { note, pick } from './tones'
import type { Ctx, Cue, LessonGame, LessonValues, Sound } from './types'

/** What a jar shows it has. */
export type JarIcon = 'drum' | 'bass' | 'keys' | 'bell' | 'shaker' | 'flute' | 'strings'
export type Layer = { icon: JarIcon; color: string; play(lap: number): readonly (readonly [number, Sound | readonly Sound[]])[] }
// two bars of eight steps each; four chords: Am F C G
const ROOTS = [45, 41, 48, 43], CHORDS = [[57, 60, 64], [57, 60, 65], [55, 60, 64], [55, 59, 62]]
const LAYERS: Record<JarIcon, Layer> = {
  drum: { icon: 'drum', color: '#f0813a', play: () => [0, 1].flatMap(b => [[b * 8, { kit: 'boombap', row: 'kick', g: 0.9 }], [b * 8 + 4, { kit: 'boombap', row: 'snare', g: 0.8 }], [b * 8 + 5, { kit: 'boombap', row: 'kick', g: 0.6 }]] as const) },
  bass: { icon: 'bass', color: '#7d5bd0', play: lap => [0, 1].flatMap(b => { const r = ROOTS[(lap * 2 + b) % 4]; return [[b * 8, note('ebass', r, 0.5, 0.8)], [b * 8 + 3, note('ebass', r, 0.25, 0.7)], [b * 8 + 6, note('ebass', r + 7, 0.3, 0.7)]] as const }) },
  keys: { icon: 'keys', color: '#2f9e77', play: lap => [0, 1].flatMap(b => { const c = CHORDS[(lap * 2 + b) % 4]; return [[b * 8 + 1, c.map(m => note('keys', m, 0.4, 0.4))], [b * 8 + 4, c.map(m => note('keys', m, 0.7, 0.4))]] as const }) },
  bell: { icon: 'bell', color: '#f2b632', play: lap => (lap % 2 ? [[0, 79], [3, 76], [6, 74], [8, 72], [11, 74], [14, 76]] : [[0, 84], [3, 83], [6, 79], [8, 81], [11, 79], [14, 76]]).map(([k, m]) => [k, note('bells', m, 0.4, 0.5)] as const) },
  shaker: { icon: 'shaker', color: '#3b8fd6', play: () => Array.from({ length: 16 }, (_, k) => [k, { kit: 'acoustic', row: 'shaker', g: k % 2 ? 0.75 : 0.45 }] as const) },
  flute: { icon: 'flute', color: '#e07ab0', play: lap => { const c = CHORDS[(lap * 2) % 4], d = CHORDS[(lap * 2 + 1) % 4]; return [[0, note('flute', c[2] + 12, 1.2, 0.5)], [8, note('flute', d[2] + 12, 1.2, 0.5)]] } },
  strings: { icon: 'strings', color: '#9a6b3f', play: lap => [0, 1].flatMap(b => { const c = CHORDS[(lap * 2 + b) % 4]; return Array.from({ length: 4 }, (_, k) => [b * 8 + k * 2, note('pizz', c[k % 3] + 12, 0.3, 0.6)] as const) }) },
}
const SETS: Record<string, readonly JarIcon[]> = { mixed: ['drum', 'bass', 'keys', 'bell', 'shaker', 'flute', 'strings'], close: ['keys', 'bell', 'strings', 'flute', 'bass', 'shaker', 'drum'] }
export const layersOf = (v: LessonValues): readonly Layer[] => SETS[v.set as string].slice(0, v.count as number).map(k => LAYERS[k])
export const jarX = (i: number, n: number) => 560 + (i - (n - 1) / 2) * 140
export const JAR_Y = 350
const STEPS = 16
const stepOf = (c: Ctx) => 30 / bpmOf(c.v, c.s.round), lapOf = (c: Ctx) => stepOf(c) * STEPS
const louder = (s: Sound | readonly Sound[], k: number): Sound[] => (Array.isArray(s) ? s : [s as Sound]).map(q => ({ ...q, g: Math.min(1, (q.g ?? 0.7) * k) }))
/** A lap of the machine: the instruments that play; the ones found louder. */
const mix = (c: Ctx, lap: number, found: readonly number[]): Cue[] =>
  layersOf(c.v).flatMap((l, i) => !c.q.includes(i) ? [] : l.play(lap).map(([k, s]) => ({ at: k * stepOf(c), i, s: louder(s, found.includes(i) ? 1.15 : 0.85) })))
// s.at: [the jars found, the jars opened by mistake in this round], each one a bit
const has = (mask: number, i: number) => (mask >> i & 1) === 1
const bits = (c: Ctx, k: number) => layersOf(c.v).map((_, i) => i).filter(i => has(c.s.at[k] ?? 0, i))
export const foundJars = (c: Ctx) => bits(c, 0)
/** The jars opened by mistake: cracked until the round ends. */
export const crackedJars = (c: Ctx) => bits(c, 1)
const missing = (c: Ctx) => c.q.filter(i => !has(c.s.at[0], i))
export const timbre: LessonGame = {
  id: 'timbre', label: msg('Os sons nos vidros'), size: { w: 1120, h: 600 }, above: 90, hub: { x: 560, y: 110 },
  base: { rounds: 5, maxRounds: 10, misses: 5, lights: 1 },
  fields: [
    { kind: 'range', key: 'count', label: msg('Quantos vidros'), min: 3, max: 7, value: 5 },
    { kind: 'range', key: 'start', label: msg('Sons tocando na primeira rodada'), min: 1, max: 6, value: 1 },
    { kind: 'range', key: 'grow', label: msg('Sons a mais por rodada'), min: 0, max: 2, step: 0.5, value: 0.5 },
    { kind: 'select', key: 'set', label: msg('Quais sons'), group: 'music', value: 'mixed', options: { mixed: msg('Bem diferentes'), close: msg('Parecidos') } },
    { ...bpmField(100, 60, 160) },
    { kind: 'range', key: 'faster', label: msg('Mais rápido a cada rodada'), group: 'music', min: 0, max: 30, value: 3, unit: 'bpm' },
  ],
  // (one jar at least never plays)
  question: (v, round, rand) => {
    const n = layersOf(v).length, many = Math.max(1, Math.min(n - 1, Math.floor((v.start as number) + round * (v.grow as number)))), left = Array.from({ length: n }, (_, i) => i)
    return Array.from({ length: many }, () => left.splice(pick(rand, left.length), 1)[0])
  },
  start: () => [0, 0],
  // the music goes on all the time: nothing has to be kept in mind
  demo: () => [], demoTime: () => 0,
  loop: (c, lap) => ({ time: lapOf(c), cues: mix(c, lap, foundJars(c)) }),
  spots: c => layersOf(c.v).map((_, i, all) => ({ i, x: jarX(i, all.length), y: JAR_Y, w: 132, h: 220 })),
  press: (c, i) => {
    if (has(c.s.at[0] | c.s.at[1], i)) return 'none'
    if (!c.q.includes(i)) { c.s.at[1] |= 1 << i; return 'miss' }
    c.s.at[0] |= 1 << i
    return missing(c).length ? 'ok' : 'done'
  },
  sound: (c, i) => louder(layersOf(c.v)[i].play(0)[0][1], 1.3),
  reward: c => mix(c, 0, c.q).filter(q => q.at < lapOf(c) / 2),
  rewardTime: c => lapOf(c) / 2,
  finale: () => WALTZ,
  solve: c => missing(c).length ? { i: missing(c)[0], x: 0 } : null,
}
// the last jar has a waltz in it, heard far away
const WALTZ: Cue[] = [0, 1, 2, 3].flatMap(n => {
  const b = 0.4, at = n * 3 * b, [bass, ...c] = [[48, 64, 67], [43, 62, 65], [43, 59, 65], [48, 64, 67]][n], tune = [[76, 79, 76], [74, 77, 74], [71, 74, 77], [72, 0, 0]][n]
  return [{ at, i: n, s: note('grandPiano', bass, 0.4, 0.5) }, ...[1, 2].map(k => ({ at: at + k * b, s: c.map(m => note('grandPiano', m, 0.3, 0.35)) })), ...tune.flatMap((m, k) => m ? [{ at: at + k * b, s: note('grandPiano', m, 0.5, 0.6) }] : [])]
})
