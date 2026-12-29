// A escada que falta degrau (Cairo 1960): a scale is a stair whose steps are not all as high. It is heard whole, and
// then she builds it: each time, which of the three stones comes next, the low one (half a tone), the middle one (a
// tone) or the tall one (a tone and a half). The wrong one crumbles.
import { msg } from '../../i18n'
import { gapField, note, row, tonicField } from './tones'
import type { VoiceId } from '../synth'
import type { Ctx, Cue, LessonGame, LessonValues } from './types'

/** The stairs, in half tones: each one adds up to the octave. */
export const STAIRS: Record<string, { label: string; steps: readonly number[] }> = {
  major: { label: msg('Maior'), steps: [2, 2, 1, 2, 2, 2, 1] },
  minor: { label: msg('Menor'), steps: [2, 1, 2, 2, 1, 2, 2] },
  hijaz: { label: msg('Hijaz'), steps: [1, 3, 1, 2, 1, 2, 2] },
  double: { label: msg('Hijaz duplo'), steps: [1, 3, 1, 2, 1, 3, 1] },
  phrygian: { label: msg('Frígia'), steps: [1, 2, 2, 2, 1, 2, 2] },
  harmonic: { label: msg('Menor harmônica'), steps: [2, 1, 2, 2, 1, 3, 1] },
  dorian: { label: msg('Dórica'), steps: [2, 1, 2, 2, 2, 1, 2] },
  penta: { label: msg('Pentatônica'), steps: [2, 2, 3, 2, 3] },
}
const PATHS: Record<string, readonly string[]> = { cairo: ['major', 'minor', 'hijaz', 'double'], west: ['major', 'minor', 'dorian', 'harmonic'], moods: ['major', 'hijaz', 'minor', 'phrygian'], short: ['penta', 'major', 'hijaz', 'minor'] }
export const stairOf = (v: LessonValues, round: number) => STAIRS[v.stair === 'path' ? PATHS[v.path as string][round % 4] : v.stair as string].steps
export const STAIR = { x: 240, wide: 546, rise: 27, foot: 560 }
/** How wide each step is: the stair always ends at the same door, however many it has. */
export const stepWide = (steps: readonly number[]) => STAIR.wide / Math.max(1, steps.length)
/** The top of the n-th step (0: the one she starts on). */
export const stepTop = (steps: readonly number[], n: number) => STAIR.foot - 40 - steps.slice(0, n).reduce((a, b) => a + b, 0) * STAIR.rise
export const stepX = (steps: readonly number[], n: number) => STAIR.x + n * stepWide(steps)
const SOUND = (c: Ctx, half: number, d = 0.5, g = 0.75) => note(c.v.voice as VoiceId, 57 + (Number(c.v.tonic) + 3) % 12 + half, d, g)
const heights = (q: readonly number[]) => q.reduce<number[]>((out, s) => [...out, out[out.length - 1] + s], [0])
export const SCALE_STEP = 100
const climb = (c: Ctx, gap: number, from = 0): Cue[] => row(heights(c.q).map((h, n) => ({ i: SCALE_STEP + n, s: SOUND(c, h, gap * 0.95) })), gap, from)
export const scale: LessonGame = {
  id: 'scale', label: msg('A escada que falta degrau'), size: { w: 1200, h: 640 }, hub: { x: 560, y: 150 },
  base: { rounds: 4, maxRounds: 8, misses: 5, lights: 1, again: 9 },
  fields: [
    { kind: 'select', key: 'stair', label: msg('Escala'), group: 'music', value: 'path', options: { path: msg('Uma em cada rodada'), ...Object.fromEntries(Object.entries(STAIRS).map(([k, s]) => [k, s.label])) } },
    { kind: 'select', key: 'path', label: msg('Caminho das escalas'), group: 'music', value: 'cairo', when: v => v.stair === 'path', options: { cairo: msg('Maior, menor, hijaz, hijaz duplo'), west: msg('Maior, menor, dórica, menor harmônica'), moods: msg('Maior, hijaz, menor, frígia'), short: msg('Pentatônica, maior, hijaz, menor') } },
    tonicField(2), gapField(0.4),
    { kind: 'select', key: 'voice', label: msg('Som das notas'), group: 'music', value: 'harp', options: { harp: msg('Harpa de Lira'), guitar: msg('Violão'), violin: msg('Violino'), flute: msg('Flauta'), oboe: msg('Oboé'), keys: msg('Teclado') } },
    { kind: 'check', key: 'part', label: msg('Repetir o próximo degrau'), hint: msg('Depois de cada pedra certa, os dois degraus seguintes soam de novo.'), group: 'help', value: true },
  ],
  question: (v, round) => [...stairOf(v, round)],
  demo: c => c.s.at[0] && c.v.part
    // (asked again in the middle, only from where she is)
    ? row([c.s.at[0], c.s.at[0] + 1].map(n => ({ i: SCALE_STEP + n, s: SOUND(c, heights(c.q)[Math.min(n, c.q.length)], 0.5) })), 0.5, 0.2)
    : climb(c, c.v.gap as number, 0.3),
  demoTime: c => c.s.at[0] && c.v.part ? 1.4 : 0.8 + (c.q.length + 1) * (c.v.gap as number),
  spots: () => [1, 2, 3].map(i => ({ i, x: 905 + (i - 1) * 100, y: 540, w: 96, h: 200 })),
  press: (c, i) => { if (c.q[c.s.at[0]] !== i) return 'miss'; c.s.at[0]++; return c.s.at[0] >= c.q.length ? 'done' : 'ok' },
  sound: (c, i) => [SOUND(c, (heights(c.q)[Math.min(c.s.at[0], c.q.length)]) + (c.s.phase === 'won' ? 0 : i), 0.6)],
  reward: c => [...climb(c, 0.17), ...row(heights(c.q).slice(0, -1).reverse().map((h, n, all) => ({ i: SCALE_STEP + all.length - 1 - n, s: SOUND(c, h, 0.17) })), 0.17, (c.q.length + 1) * 0.17)],
  rewardTime: c => (c.q.length * 2 + 1) * 0.17 + 0.6,
  finale: c => {
    const h = heights(STAIRS.hijaz.steps), tune = [4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3, 4, 4]
    return [...tune.map((n, k) => ({ at: k * 0.22, s: SOUND(c, h[n], 0.25) })), ...tune.map((_, k) => ({ at: k * 0.22, s: { kit: 'afro', row: k % 4 === 0 ? 'tom' : k % 2 ? 'shaker' : 'perc', g: 0.6 } as const })), { at: tune.length * 0.22, s: [0, 7, 12].map(d => SOUND(c, d, 1.6)) }]
  },
  solve: c => c.s.at[0] < c.q.length ? { i: c.q[c.s.at[0]], x: 0 } : null,
}
