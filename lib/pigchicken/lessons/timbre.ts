// Os sons nos vidros (Tóquio 1991): a machine keeps a song's layers in jars. They all play and each jar beats with its
// own; then one of them goes silent and the jars stop beating. She opens the jar of the sound that is missing.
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
  drum: { icon: 'drum', color: '#e8574b', play: () => [0, 1].flatMap(b => [[b * 8, { kit: 'boombap', row: 'kick', g: 0.9 }], [b * 8 + 4, { kit: 'boombap', row: 'snare', g: 0.8 }], [b * 8 + 5, { kit: 'boombap', row: 'kick', g: 0.6 }]] as const) },
  bass: { icon: 'bass', color: '#7d5bd0', play: lap => [0, 1].flatMap(b => { const r = ROOTS[(lap * 2 + b) % 4]; return [[b * 8, note('ebass', r, 0.5, 0.8)], [b * 8 + 3, note('ebass', r, 0.25, 0.7)], [b * 8 + 6, note('ebass', r + 7, 0.3, 0.7)]] as const }) },
  keys: { icon: 'keys', color: '#2f9e77', play: lap => [0, 1].flatMap(b => { const c = CHORDS[(lap * 2 + b) % 4]; return [[b * 8 + 1, c.map(m => note('keys', m, 0.4, 0.4))], [b * 8 + 4, c.map(m => note('keys', m, 0.7, 0.4))]] as const }) },
  bell: { icon: 'bell', color: '#f2b632', play: lap => (lap % 2 ? [[0, 79], [3, 76], [6, 74], [8, 72], [11, 74], [14, 76]] : [[0, 84], [3, 83], [6, 79], [8, 81], [11, 79], [14, 76]]).map(([k, m]) => [k, note('bells', m, 0.4, 0.5)] as const) },
  shaker: { icon: 'shaker', color: '#3b8fd6', play: () => Array.from({ length: 16 }, (_, k) => [k, { kit: 'acoustic', row: 'shaker', g: k % 2 ? 0.75 : 0.45 }] as const) },
  flute: { icon: 'flute', color: '#e07ab0', play: lap => { const c = CHORDS[(lap * 2) % 4], d = CHORDS[(lap * 2 + 1) % 4]; return [[0, note('flute', c[2] + 12, 1.2, 0.5)], [8, note('flute', d[2] + 12, 1.2, 0.5)]] } },
  strings: { icon: 'strings', color: '#9a6b3f', play: lap => [0, 1].flatMap(b => { const c = CHORDS[(lap * 2 + b) % 4]; return Array.from({ length: 4 }, (_, k) => [b * 8 + k * 2, note('pizz', c[k % 3] + 12, 0.3, 0.6)] as const) }) },
}
const SETS: Record<string, readonly JarIcon[]> = { mixed: ['drum', 'bass', 'keys', 'bell', 'shaker', 'flute', 'strings'], close: ['keys', 'bell', 'strings', 'flute', 'bass', 'shaker', 'drum'] }
export const layersOf = (v: LessonValues): readonly Layer[] => SETS[v.set as string].slice(0, v.count as number).map(k => LAYERS[k])
export const jarX = (i: number, n: number) => 560 + (i - (n - 1) / 2) * 150
const STEPS = 16
const stepOf = (c: Ctx) => 30 / bpmOf(c.v, c.s.round), lapOf = (c: Ctx) => stepOf(c) * STEPS
/** A lap of the machine: the layers that play, their jars lit or not. */
const mix = (c: Ctx, lap: number, quiet: readonly number[], light: boolean): Cue[] =>
  layersOf(c.v).flatMap((l, i) => quiet.includes(i) ? [] : l.play(lap).map(([k, s]) => ({ at: k * stepOf(c), ...(light ? { i } : {}), s })))
// s.at: [the missing jars found, the jars opened by mistake in this round], each one a bit
const has = (mask: number, i: number) => (mask >> i & 1) === 1
const missing = (c: Ctx) => c.q.filter(i => !has(c.s.at[0], i))
/** The jars opened by mistake: cracked, and silent until the round ends. */
export const crackedJars = (c: Ctx) => layersOf(c.v).map((_, i) => i).filter(i => has(c.s.at[1] ?? 0, i))
export const timbre: LessonGame = {
  id: 'timbre', label: msg('Os sons nos vidros'), size: { w: 1120, h: 600 }, hub: { x: 560, y: 110 },
  base: { rounds: 5, maxRounds: 10, misses: 5, lights: 0 },
  fields: [
    { kind: 'range', key: 'count', label: msg('Quantos sons'), min: 3, max: 7, value: 5 },
    { kind: 'range', key: 'double', label: msg('Rodadas finais com dois sons a achar'), min: 0, max: 5, value: 1 },
    { kind: 'select', key: 'set', label: msg('Quais sons'), group: 'music', value: 'mixed', options: { mixed: msg('Bem diferentes'), close: msg('Parecidos') } },
    { ...bpmField(100, 60, 160) },
    { kind: 'range', key: 'faster', label: msg('Mais rápido a cada rodada'), group: 'music', min: 0, max: 30, value: 3, unit: 'bpm' },
    { kind: 'range', key: 'demo', label: msg('Voltas para ouvir antes'), group: 'help', min: 1, max: 4, value: 1 },
  ],
  question: (v, round, rand) => {
    const n = layersOf(v).length, first = pick(rand, n), two = round >= (v.rounds as number) - (v.double as number)
    return two ? [first, (first + 1 + pick(rand, n - 1)) % n] : [first]
  },
  start: () => [0, 0],
  demo: c => Array.from({ length: c.v.demo as number }, (_, lap) => mix(c, lap, [], true).map(q => ({ ...q, at: q.at + lap * lapOf(c) }))).flat(),
  demoTime: c => lapOf(c) * (c.v.demo as number),
  loop: (c, lap) => ({ time: lapOf(c), cues: mix(c, lap, [...missing(c), ...crackedJars(c)], c.lit) }),
  spots: c => layersOf(c.v).map((_, i, all) => ({ i, x: jarX(i, all.length), y: 400, w: 132, h: 220 })),
  press: (c, i) => {
    if (has(c.s.at[0] | c.s.at[1], i)) return 'none'
    if (!c.q.includes(i)) { c.s.at[1] |= 1 << i; return 'miss' }
    c.s.at[0] |= 1 << i
    return missing(c).length ? 'ok' : 'done'
  },
  sound: (c, i) => { const s = layersOf(c.v)[i].play(0)[0][1]; return Array.isArray(s) ? s : [s as Sound] },
  reward: c => mix(c, 0, [], true).filter(q => q.at < lapOf(c) / 2),
  rewardTime: c => lapOf(c) / 2,
  finale: () => WALTZ,
  solve: c => missing(c).length ? { i: missing(c)[0], x: 0 } : null,
}
// the last jar has a waltz in it, heard far away
const WALTZ: Cue[] = [0, 1, 2, 3].flatMap(n => {
  const b = 0.4, at = n * 3 * b, [bass, ...c] = [[48, 64, 67], [43, 62, 65], [43, 59, 65], [48, 64, 67]][n], tune = [[76, 79, 76], [74, 77, 74], [71, 74, 77], [72, 0, 0]][n]
  return [{ at, i: n, s: note('grandPiano', bass, 0.4, 0.5) }, ...[1, 2].map(k => ({ at: at + k * b, s: c.map(m => note('grandPiano', m, 0.3, 0.35)) })), ...tune.flatMap((m, k) => m ? [{ at: at + k * b, s: note('grandPiano', m, 0.5, 0.6) }] : [])]
})
