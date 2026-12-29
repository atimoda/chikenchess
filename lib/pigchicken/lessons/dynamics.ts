// A neve que escuta (Copenhague 1869): the notes play themselves; how strong is up to her. Lanterns on the slope say how
// strong each one is, from a whisper to full. Too strong lets the snow go; too soft does not light the lantern.
import { msg } from '../../i18n'
import { note } from './tones'
import type { Ctx, Cue, LessonGame, LessonValues } from './types'

// phrases on a grand piano, in A minor (each round takes one), and the shapes their strength draws, from 0 to 1
const PHRASES = [[69, 72, 76, 74, 72, 71, 69], [76, 77, 76, 74, 72, 74, 71], [64, 69, 72, 76, 81, 80, 76], [81, 79, 77, 76, 74, 72, 69]]
const SHAPES: Record<string, (u: number, n: number) => number> = { grow: u => u, fade: u => 1 - u, hill: u => 1 - Math.abs(u * 2 - 1), valley: u => Math.abs(u * 2 - 1), echo: (_, n) => n % 2 ? 0.15 : 0.9 }
const ORDER = ['grow', 'fade', 'hill', 'echo', 'valley']
export const LANTERN = 100
/** The strength of a note, from 0 to 1. q: hundredths, one for each lantern. */
export const wantedOf = (c: Ctx, k: number) => c.q[k] / 100
const noteOf = (c: Ctx, k: number) => PHRASES[c.s.round % PHRASES.length][k % 7]
const played = (c: Ctx, k: number, x: number, d = 0.9) => [note('grandPiano', noteOf(c, k), d, 0.12 + 0.88 * x), ...(k % 2 ? [] : [note('grandPiano', noteOf(c, k) - 24, d, 0.08 + 0.6 * x)])]
export const lanternAt = (k: number, n: number) => { const u = n > 1 ? k / (n - 1) : 0; return { x: 440 + u * 690, y: 400 - u * 190 - Math.sin(u * Math.PI) * 26 } }
export const dynamics: LessonGame = {
  id: 'dynamics', label: msg('A neve que escuta'), size: { w: 1250, h: 600 }, hub: { x: 625, y: 300 },
  base: { rounds: 4, maxRounds: 10, misses: 5, lights: 2, again: 10 },
  fields: [
    { kind: 'range', key: 'length', label: msg('Notas da frase'), min: 3, max: 7, value: 5 },
    { kind: 'select', key: 'shape', label: msg('Desenho da força'), group: 'music', value: 'each', options: { each: msg('Um em cada rodada'), grow: msg('Crescendo'), fade: msg('Diminuindo'), hill: msg('Cresce e diminui'), valley: msg('Diminui e cresce'), echo: msg('Forte e eco') } },
    { kind: 'range', key: 'near', label: msg('Folga da força'), hint: msg('Quanto a força pode passar ou faltar.'), min: 5, max: 50, value: 20, unit: '%' },
    { kind: 'range', key: 'charge', label: msg('Tempo até a força cheia'), min: 0.4, max: 3, step: 0.1, value: 1.1, unit: 's' },
    { kind: 'range', key: 'gap', label: msg('Tempo entre as notas'), group: 'music', min: 0.15, max: 1.5, step: 0.05, value: 0.55, unit: 's' },
  ],
  question: (v, round) => {
    const n = v.length as number, f = SHAPES[v.shape === 'each' ? ORDER[round % ORDER.length] : v.shape as string]
    return Array.from({ length: n }, (_, k) => Math.round((0.06 + 0.9 * f(n > 1 ? k / (n - 1) : 0, k)) * 100))
  },
  demo: c => c.q.map((_, k) => ({ at: 0.4 + k * (c.v.gap as number), i: LANTERN + k, s: played(c, k, wantedOf(c, k)) })),
  demoTime: c => 0.9 + c.q.length * (c.v.gap as number),
  spots: () => [{ i: 0, x: 215, y: 480, w: 330, h: 240, hold: 'charge' }],
  holdTime: v => v.charge as number,
  press: (c, _, x) => {
    const off = x - wantedOf(c, c.s.at[0]), near = (c.v.near as number) / 100
    if (off > near) return 'miss'
    if (off < -near) return 'soft'
    c.s.at[0]++
    return c.s.at[0] >= c.q.length ? 'done' : 'ok'
  },
  sound: (c, _, x) => played(c, Math.min(c.s.at[0], c.q.length - 1), x),
  reward: c => c.q.map((_, k) => ({ at: k * 0.34, i: LANTERN + k, s: played(c, k, wantedOf(c, k), 0.5) })),
  rewardTime: c => c.q.length * 0.34 + 1,
  finale: () => {
    const out: Cue[] = [], up = [57, 60, 64, 69, 72, 76, 81, 84, 88]
    up.forEach((m, k) => out.push({ at: k * 0.16, i: LANTERN + k, s: note('grandPiano', m, 1.2, 0.15 + k * 0.09) }))
    return [...out, { at: 1.6, s: [45, 57, 64, 69, 72, 76, 81].map(m => note('grandPiano', m, 2.4, 0.8)) }]
  },
  solve: c => c.s.at[0] < c.q.length ? { i: 0, x: wantedOf(c, c.s.at[0]) } : null,
}
