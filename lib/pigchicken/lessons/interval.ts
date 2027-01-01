// As pontes de Veneza (Veneza 1725): two notes, one on each side of a canal. She holds the bridge and it grows stone by
// stone, each stone the next note of the scale; she lets go when it gets to the note of the other side. So how far apart
// two notes are is how long the bridge is. With no help, fog hides how far the other side is: only the notes say it.
import { msg } from '../../i18n'
import type { ScaleId } from '../music'
import { SCALES } from '../music'
import { degreeMidi, note, pick, row, scaleField, tonicField } from './tones'
import type { Ctx, Cue, LessonGame, LessonValues } from './types'

export const STONES = 8
/** Where the n-th stone is (1: the first, on her side): each one a step away and a step up, or down. */
export const stoneX = (n: number) => 285 + n * 82
export const stoneY = (n: number, dir: number) => (dir > 0 ? 440 : 350) - dir * (n - 1) * 13
/** The note of the n-th stone. q: [the first note's degree, the stones, 1 up or -1 down] */
export const stoneMidi = (v: LessonValues, q: readonly number[], n: number) => degreeMidi(55 + (Number(v.tonic) + 5) % 12, SCALES[v.scale as ScaleId].steps, q[0] + (n - 1) * q[2])
/** How many stones a bridge held for `x` of the whole time has. */
export const stonesAt = (x: number) => Math.max(1, Math.min(STONES, 1 + Math.floor(x * STONES + 0.0001)))
/** What lights: a stone by its number, and who plays on each side. */
export const NEAR_SIDE = 90, FAR_SIDE = 91
const violin = (m: number, d = 0.6, g = 0.7) => note('violin', m, d, g)
const walk = (c: Ctx, gap: number) => Array.from({ length: c.q[1] }, (_, k) => ({ i: k + 1, s: violin(stoneMidi(c.v, c.q, k + 1), gap * 0.95, 0.55) }))
const EACH = 0.34
export const interval: LessonGame = {
  id: 'interval', label: msg('As pontes de Veneza'), size: { w: 1200, h: 600 }, above: 90, hub: { x: 660, y: 170 },
  base: { rounds: 6, maxRounds: 12, misses: 5, lights: 3, again: 7 },
  fields: [
    { kind: 'range', key: 'from', label: msg('Menor ponte'), group: 'music', min: 2, max: 7, value: 2 },
    { kind: 'range', key: 'to', label: msg('Maior ponte'), hint: msg('Em notas, contando a primeira e a última: oito é uma oitava.'), group: 'music', min: 3, max: 8, value: 8 },
    { kind: 'range', key: 'pace', label: msg('Tempo de cada pedra'), hint: msg('Quanto a ponte leva para crescer uma nota.'), min: 0.25, max: 1.2, step: 0.05, value: 0.55, unit: 's' },
    { kind: 'select', key: 'way', label: msg('Direção'), group: 'music', value: 'up', options: { up: msg('Só subindo'), down: msg('Só descendo'), both: msg('Subindo e descendo') } },
    scaleField('major'), tonicField(2),
  ],
  // (the first bridges are short ones: each round lets them be two stones longer)
  question: (v, round, rand) => {
    const lo = Math.min(v.from as number, v.to as number), hi = Math.max(v.from as number, v.to as number), top = Math.min(hi, lo + 2 + round * 2), down = v.way === 'down' || (v.way === 'both' && rand() < 0.5)
    return [down ? 5 + pick(rand, 4) : pick(rand, 4), lo + pick(rand, top - lo + 1), down ? -1 : 1]
  },
  start: () => [],
  // with help, the bridge she will make shows for a moment, stone by stone
  demo: c => {
    const a = { i: NEAR_SIDE, s: violin(stoneMidi(c.v, c.q, 1), 0.9) }, b = { i: FAR_SIDE, s: violin(stoneMidi(c.v, c.q, c.q[1]), 1.1) }
    const ends: Cue[] = [{ ...a, at: 0.3 }, { ...b, at: 1.3 }]
    return c.lit && c.s.phase === 'show' ? [...ends, ...row(walk(c, EACH), EACH, 2.7)] : ends
  },
  demoTime: c => c.lit && c.s.phase === 'show' ? 3.3 + c.q[1] * EACH : 2.5,
  spots: () => [{ i: 0, x: 660, y: 410, w: 800, h: 340, from: 660, hold: 'charge' }],
  holdTime: v => (v.pace as number) * STONES,
  // (s.at: the stones of the last bridge)
  press: (c, _, x) => { const n = stonesAt(x); c.s.at = [n]; return n === c.q[1] ? 'done' : 'miss' },
  drones: c => c.s.hold && c.s.phase === 'play' ? [{ v: 'violin', m: stoneMidi(c.v, c.q, stonesAt(c.s.hold.x)), g: 0.6 }] : [],
  sound: () => [{ drum: 'wood', g: 0.6 }],
  reward: c => [...row(walk(c, 0.2), 0.2), { at: c.q[1] * 0.2, i: FAR_SIDE, s: [violin(stoneMidi(c.v, c.q, 1), 0.9), violin(stoneMidi(c.v, c.q, c.q[1]), 0.9)] }],
  rewardTime: c => c.q[1] * 0.2 + 1.4,
  finale: () => [...row([62, 66, 69, 74, 73, 74, 69, 66, 67, 71, 74, 79, 78, 79, 81, 74].map(m => ({ s: violin(m, 0.2, 0.6) })), 0.17), ...[0, 1, 2].map(k => ({ at: 2.8 + k * 0.5, s: [note('bells', 86, 1, 0.6), note('bells', 74, 1, 0.5)] }))],
  solve: c => ({ i: 0, x: (c.q[1] - 0.5) / STONES }),
}
