// The games played in time (clave, meter, poly, hocket): a pattern goes round and round and each target has its own
// strokes in it. The round starts to count at the first press: until then the pattern just goes round. A stroke with no
// press, or a press with no stroke, is a mistake; a press a little off takes the nearest stroke, so it is one mistake
// and not two.
import { msg } from '../../i18n'
import type { Ctx, Cue, LessonField, LessonValues, Verdict } from './types'

/** hits[i]: the steps of the target i, in a lap of `steps`; step: s. */
export type Pattern = { steps: number; step: number; hits: readonly (readonly number[])[] }
export const bpmField = (value: number, min = 50, max = 200): LessonField => ({ kind: 'range', key: 'bpm', label: msg('Velocidade'), group: 'music', min, max, value, unit: 'bpm' })
export const rhythmFields = (o: { faster?: number; laps: number; window?: number; demo?: number }): LessonField[] => [
  { kind: 'range', key: 'laps', label: msg('Voltas por rodada'), hint: msg('Quantas voltas seguidas é preciso tocar.'), min: 1, max: 16, value: o.laps },
  { kind: 'range', key: 'window', label: msg('Folga de tempo'), hint: msg('Quanto uma batida pode chegar antes ou depois.'), min: 0.05, max: 0.3, step: 0.01, value: o.window ?? 0.14, unit: 's' },
  { kind: 'range', key: 'demo', label: msg('Voltas para ouvir antes'), group: 'help', min: 0, max: 8, value: o.demo ?? 2 },
  { kind: 'range', key: 'faster', label: msg('Mais rápido a cada rodada'), group: 'music', min: 0, max: 30, value: o.faster ?? 0, unit: 'bpm' },
]
export const bpmOf = (v: LessonValues, round: number) => (v.bpm as number) + round * (v.faster as number)
export const lapTime = (p: Pattern) => p.steps * p.step
/** When the k-th stroke of a target comes, from the start of the round. */
export const hitTime = (p: Pattern, i: number, k: number) => { const h = p.hits[i]; return (Math.floor(k / h.length) * p.steps + h[k % h.length]) * p.step }

// s.at: [whether it began, then for each target: the stroke awaited and the one it ends at]
export const rhythmStart = (p: Pattern) => [0, ...p.hits.flatMap(() => [0, 0])]
const over = (p: Pattern, at: readonly number[]) => p.hits.every((h, i) => !h.length || at[1 + i * 2] >= at[2 + i * 2])
/** strict: a press off the strokes is a mistake before the first right one too. */
export function rhythmPress(c: Ctx, p: Pattern, i: number, x: number, strict = false): Verdict {
  const { at, t } = c.s, w = c.v.window as number, time = Math.max(t - 0.6, Math.min(t + 0.25, x)), h = p.hits[i]
  if (!h?.length) return 'none'
  if (!at[0]) {
    // the first press that falls on a stroke starts it, for every target
    let k = 0
    while (hitTime(p, i, k) < time - w) k++
    // (a press from before her turn, or on the turn itself, that falls on no stroke does not count)
    if (Math.abs(hitTime(p, i, k) - time) > w) return x < w ? 'none' : strict ? 'miss' : 'soft'
    at[0] = 1
    p.hits.forEach((o, j) => {
      let n = 0
      if (o.length) while (hitTime(p, j, n) < (j === i ? hitTime(p, i, k) - 0.001 : time + 0.3)) n++
      at[1 + j * 2] = n; at[2 + j * 2] = n + o.length * (c.v.laps as number)
    })
  }
  const k = at[1 + i * 2], due = hitTime(p, i, k), off = time - due
  if (k > 0 && Math.abs(time - hitTime(p, i, k - 1)) <= w && Math.abs(off) > w) return 'none'
  if (k >= at[2 + i * 2]) return 'none'
  if (Math.abs(off) <= w) { at[1 + i * 2]++; return over(p, at) ? 'done' : 'ok' }
  if (Math.abs(off) < w * 2) at[1 + i * 2]++
  return over(p, at) ? 'last' : 'miss'
}
export function rhythmTick(c: Ctx, p: Pattern, grace: number): Verdict {
  const { at, t } = c.s, w = c.v.window as number
  if (!at[0]) return 'none'
  let missed = false
  p.hits.forEach((h, i) => { while (h.length && at[1 + i * 2] < at[2 + i * 2] && hitTime(p, i, at[1 + i * 2]) < t - w - grace) { at[1 + i * 2]++; missed = true } })
  return missed ? (over(p, at) ? 'last' : 'miss') : 'none'
}
/** How many whole laps have been played since the first press. */
export const lapsDone = (c: Ctx, p: Pattern) => {
  const i = p.hits.findIndex(h => h.length)
  return c.s.at[0] && i >= 0 ? Math.floor((c.v.laps as number) - (c.s.at[2 + i * 2] - c.s.at[1 + i * 2]) / p.hits[i].length + 0.001) : 0
}
export const rhythmSolve = (c: Ctx, p: Pattern): { i: number; x: number; at: number } | null => {
  let best: { i: number; x: number; at: number } | null = null
  p.hits.forEach((h, i) => {
    if (!h.length) return
    let k = c.s.at[1 + i * 2]
    if (!c.s.at[0]) { k = 0; while (hitTime(p, i, k) < c.s.t - 0.03) k++ } else if (k >= c.s.at[2 + i * 2]) return
    const at = hitTime(p, i, k)
    if (!best || at < best.at) best = { i, x: at, at }
  })
  return best
}
/** The cues of `laps` laps in a row. */
export const lapsOf = (p: Pattern, laps: number, lap: (n: number) => readonly Cue[]): Cue[] =>
  Array.from({ length: laps }, (_, n) => lap(n).map(q => ({ ...q, at: q.at + n * lapTime(p) }))).flat()
/** The time of the stroke a mark is about: the press itself, or (i: -1) the one given up on, a window ago. */
export const markTime = (c: Ctx, i: number, x: number) => Math.max(0, i < 0 ? x - (c.v.window as number) : x)
/** Where the lap is now, in steps. */
export const stepNow = (p: Pattern, t: number) => (t / p.step) % p.steps
