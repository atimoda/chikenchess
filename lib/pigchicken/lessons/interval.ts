// As pontes de Veneza (Veneza 1725): two notes, one on each side of a canal. How far one is from the other is how many
// stones the bridge has. The wrong length falls in the water, and the canal rises.
import { msg } from '../../i18n'
import type { ScaleId } from '../music'
import { SCALES } from '../music'
import { degreeMidi, note, pick, row, scaleField, tonicField } from './tones'
import type { Ctx, Cue, LessonGame, LessonValues } from './types'

export const STONES = 8
export const stoneX = (n: number) => 285 + n * 90 // n: 1 to 8, the first one on her side
/** The note of the n-th stone. q: [the first note's degree, the stones, 1 up or -1 down] */
export const stoneMidi = (v: LessonValues, q: readonly number[], n: number) => degreeMidi(55 + (Number(v.tonic) + 5) % 12, SCALES[v.scale as ScaleId].steps, q[0] + (n - 1) * q[2])
const violin = (m: number, d = 0.6, g = 0.7) => note('violin', m, d, g)
const walk = (c: Ctx, gap: number) => Array.from({ length: c.q[1] }, (_, k) => ({ i: k + 1, s: violin(stoneMidi(c.v, c.q, k + 1), gap * 0.95, 0.55) }))
const EACH = 0.32
export const interval: LessonGame = {
  id: 'interval', label: msg('As pontes de Veneza'), size: { w: 1200, h: 600 }, hub: { x: 600, y: 170 },
  base: { rounds: 6, maxRounds: 12, misses: 5, lights: 2, again: 7 },
  fields: [
    { kind: 'range', key: 'from', label: msg('Menor ponte'), group: 'music', min: 2, max: 7, value: 2 },
    { kind: 'range', key: 'to', label: msg('Maior ponte'), hint: msg('Em notas, contando a primeira e a última: oito é uma oitava.'), group: 'music', min: 3, max: 8, value: 8 },
    { kind: 'select', key: 'way', label: msg('Direção'), group: 'music', value: 'up', options: { up: msg('Só subindo'), down: msg('Só descendo'), both: msg('Subindo e descendo') } },
    scaleField('major'), tonicField(2),
    { kind: 'check', key: 'numbers', label: msg('Pedras numeradas'), group: 'help', value: true },
  ],
  question: (v, _, rand) => {
    const lo = Math.min(v.from as number, v.to as number), hi = Math.max(v.from as number, v.to as number), down = v.way === 'down' || (v.way === 'both' && rand() < 0.5)
    return [down ? 5 + pick(rand, 4) : pick(rand, 4), lo + pick(rand, hi - lo + 1), down ? -1 : 1]
  },
  start: () => [],
  // with help, the notes between them are walked too, stone by stone
  demo: c => {
    const a = { i: 1, s: violin(stoneMidi(c.v, c.q, 1), 0.9) }, b = { i: 100, s: violin(stoneMidi(c.v, c.q, c.q[1]), 1.1) }
    const ends: Cue[] = [{ ...a, at: 0.3 }, { ...b, at: 1.2 }]
    return c.lit ? [...ends, ...row(walk(c, EACH), EACH, 2.5), { ...b, at: 2.7 + c.q[1] * EACH, i: 100 }] : ends
  },
  demoTime: c => c.lit ? 3.4 + c.q[1] * EACH : 2.4,
  spots: () => Array.from({ length: STONES - 1 }, (_, k) => ({ i: k + 2, x: stoneX(k + 2), y: 400, w: 88, h: 150 })),
  press: (c, i) => { c.s.at = [i]; return i === c.q[1] ? 'done' : 'miss' },
  sound: (c, i) => [violin(stoneMidi(c.v, c.q, i))],
  reward: c => [...row(walk(c, 0.2), 0.2), { at: c.q[1] * 0.2, i: 100, s: [violin(stoneMidi(c.v, c.q, 1), 0.9), violin(stoneMidi(c.v, c.q, c.q[1]), 0.9)] }],
  rewardTime: c => c.q[1] * 0.2 + 1.2,
  finale: () => [...row([62, 66, 69, 74, 73, 74, 69, 66, 67, 71, 74, 79, 78, 79, 81, 74].map(m => ({ s: violin(m, 0.2, 0.6) })), 0.17), ...[0, 1, 2].map(k => ({ at: 2.8 + k * 0.5, s: [note('bells', 86, 1, 0.6), note('bells', 74, 1, 0.5)] }))],
  solve: c => ({ i: c.q[1], x: 0 }),
  hear: (c, voice, midi) => {
    if (voice !== 'violin' && voice !== 'pizz') return -1
    const k = Array.from({ length: STONES - 1 }, (_, n) => n + 2).find(n => stoneMidi(c.v, c.q, n) === Math.round(midi))
    return k ?? -1
  },
}
