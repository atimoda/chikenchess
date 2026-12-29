// A carreta de duas rodas (Santiago del Estero 1960): two drums, a wheel each. One counts two while the other counts
// three in the same time, and the cart only goes straight with both.
import { msg } from '../../i18n'
import { bpmField, bpmOf, lapTime, lapsOf, rhythmFields, rhythmPress, rhythmSolve, rhythmStart, rhythmTick, type Pattern } from './rhythm'
import type { Ctx, Cue, LessonGame, LessonValues, Sound } from './types'

export const RATIOS: Record<string, readonly [number, number]> = { '3:2': [2, 3], '4:3': [3, 4], '3:4': [4, 3], '5:4': [4, 5] }
/** The strokes of each wheel in a turn. */
export const wheelsOf = (v: LessonValues) => RATIOS[v.ratio as string]
/** Which wheels are hers in a round: one, the other, then both. */
export const minePoly = (v: LessonValues, round: number): readonly number[] => {
  const first = v.first === 'right' ? 1 : 0
  return round >= (v.alone as number) ? [0, 1] : [round % 2 ? 1 - first : first]
}
export function polyPattern(v: LessonValues, round: number, all = false): Pattern {
  const [a, b] = wheelsOf(v), steps = a * b, mine = all ? [0, 1] : minePoly(v, round)
  // (a turn has as many beats of the bpm as the left wheel has strokes)
  return { steps, step: 60 / bpmOf(v, round) / b, hits: [a, b].map((n, i) => mine.includes(i) ? Array.from({ length: n }, (_, k) => k * steps / n) : []) }
}
const pat = (c: Ctx) => polyPattern(c.v, c.s.round)
export const POLY_MARK = [100, 120]
const DRUM: readonly Sound[][] = [[{ drum: 'taiko', g: 0.9 }], [{ kit: 'soft', row: 'perc', g: 0.9 }, { drum: 'wood', g: 0.5 }]]
const strokes = (c: Ctx, which: (i: number) => boolean, played: boolean): Cue[] => {
  const p = polyPattern(c.v, c.s.round, true)
  return p.hits.flatMap((h, i) => which(i) ? h.map((k, n) => ({ at: k * p.step, i: POLY_MARK[i] + n, ...(played ? { s: DRUM[i] } : {}) })) : [])
}
function tune(p: Pattern, n: number): Cue[] {
  const beat = lapTime(p) / 6, notes = n % 2 ? [76, 74, 72, 71, 69, 0] : [69, 72, 76, 77, 76, 74]
  return [...notes.flatMap((m, k) => m ? [{ at: k * beat, s: { v: 'guitar', m, d: beat, g: 0.6 } as const }] : []), { at: 0, s: [45, 57, 60, 64].map(m => ({ v: 'guitar', m, d: beat * 2, g: 0.4 } as const)) }, { at: beat * 3, s: [40, 56, 59, 64].map(m => ({ v: 'guitar', m, d: beat * 2, g: 0.4 } as const)) }]
}

export const poly: LessonGame = {
  id: 'poly', label: msg('A carreta de duas rodas'), size: { w: 1200, h: 540 }, hub: { x: 600, y: 150 },
  base: { rounds: 4, maxRounds: 6, misses: 5, missesIn: 'round', lights: 3 },
  fields: [
    { kind: 'select', key: 'ratio', label: msg('Batidas das rodas'), group: 'music', value: '3:2', options: { '3:2': msg('2 na esquerda, 3 na direita'), '4:3': msg('3 na esquerda, 4 na direita'), '3:4': msg('4 na esquerda, 3 na direita'), '5:4': msg('4 na esquerda, 5 na direita') } },
    { kind: 'range', key: 'alone', label: msg('Rodadas com uma roda só'), min: 0, max: 4, value: 2 },
    { kind: 'select', key: 'first', label: msg('Roda que começa'), value: 'left', options: { left: msg('Esquerda'), right: msg('Direita') } },
    bpmField(66, 30, 140), ...rhythmFields({ laps: 5, window: 0.15 }),
  ],
  question: () => [],
  start: c => rhythmStart(pat(c)),
  demo: c => lapsOf(pat(c), c.v.demo as number, () => strokes(c, () => true, true)),
  demoTime: c => lapTime(pat(c)) * (c.v.demo as number),
  // the wheel that is not hers keeps its own time
  loop: c => ({ time: lapTime(pat(c)), cues: [...strokes(c, i => !minePoly(c.v, c.s.round).includes(i), true), ...(c.lit ? strokes(c, i => minePoly(c.v, c.s.round).includes(i), false) : [])] }),
  spots: c => (c.s.phase === 'won' ? [0, 1] : minePoly(c.v, c.s.round)).map(i => ({ i, x: i ? 850 : 350, y: 350, w: 280, h: 280, round: true })),
  press: (c, i, x) => rhythmPress(c, pat(c), i, x),
  tick: (c, grace) => rhythmTick(c, pat(c), grace),
  sound: (_, i) => DRUM[i] ?? DRUM[0],
  reward: c => { const p = pat(c); return [...tune(p, 0), ...strokes(c, () => true, true)] },
  rewardTime: c => lapTime(pat(c)),
  finale: c => { const p = pat(c); return lapsOf(p, 4, n => [...tune(p, n), ...strokes(c, () => true, true)]) },
  solve: c => rhythmSolve(c, pat(c)),
}
