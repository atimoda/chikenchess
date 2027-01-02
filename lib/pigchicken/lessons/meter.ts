// Passo longo, passo curto (Kalamata 1930): the kalamatianos, a dance in seven: one long step and two short ones. The
// dancers go over stones, far apart or close together, and she stamps each time they come down on one: how far apart the
// stones are is how long each step lasts. A wrong step takes the last dancer out of the line.
import { msg } from '../../i18n'
import { bpmField, bpmOf, lapTime, lapsDone, lapsOf, markTime, rhythmFields, rhythmPress, rhythmSolve, rhythmStart, rhythmTick, type Pattern } from './rhythm'
import type { Ctx, Cue, LessonGame, LessonValues, Sound } from './types'

/** The groups of each bar: how many quick beats each step lasts. */
export const METERS: Record<string, readonly number[]> = { seven: [3, 2, 2], sevenEnd: [2, 2, 3], five: [3, 2], nine: [2, 2, 2, 3], eight: [3, 3, 2], eleven: [2, 2, 3, 2, 2] }
export const groupsOf = (v: LessonValues) => METERS[v.pattern as string]
export function meterPattern(v: LessonValues, round: number): Pattern {
  const groups = groupsOf(v)
  return { steps: groups.reduce((a, b) => a + b, 0), step: 60 / bpmOf(v, round), hits: [groups.map((_, i) => groups.slice(0, i).reduce((a, b) => a + b, 0))] }
}
const pat = (c: Ctx) => meterPattern(c.v, c.s.round)
/** A stone lights by its step's place in the bar. */
export const METER_STONE = 100
const STEP: Sound[] = [{ drum: 'taiko', g: 0.75 }, { kit: 'acoustic', row: 'clap', g: 0.8 }]
// the lyra's tune on the scale of the dance (D minor with a raised fourth now and then)
const TUNE = [74, 76, 77, 76, 74, 73, 74, 77, 79, 81, 79, 77, 76, 77, 76, 74, 73, 70, 69, 70, 73, 74, 69, 70, 73, 74, 74, 74]
function band(p: Pattern, layers: number, lap: number): Cue[] {
  const out: Cue[] = [], starts = p.hits[0]
  for (let k = 0; k < p.steps; k++) out.push({ at: k * p.step, s: { kit: 'acoustic', row: 'shaker', g: starts.includes(k) ? 0.55 : 0.3 } })
  if (layers > 0) for (const k of starts) out.push({ at: k * p.step, s: { v: 'bass', m: k ? 45 : 38, d: p.step * 1.6, g: 0.6 } })
  if (layers > 1) for (const k of starts) out.push({ at: (k + 1) * p.step, s: [62, 65, 69].map(m => ({ v: 'guitar', m, d: p.step, g: 0.35 } as const)) })
  if (layers > 2) for (let k = 0; k < p.steps; k++) out.push({ at: k * p.step, s: { v: 'clarinet', m: TUNE[(lap * p.steps + k) % TUNE.length], d: p.step * 0.95, g: 0.45 } })
  return out
}
const stones = (p: Pattern, played: boolean): Cue[] => p.hits[0].map((k, n) => ({ at: k * p.step, i: METER_STONE + n, ...(played ? { s: STEP } : {}) }))

export const meter: LessonGame = {
  id: 'meter', label: msg('Passo longo, passo curto'), size: { w: 1150, h: 560 }, above: 100, hub: { x: 575, y: 190 },
  base: { rounds: 3, maxRounds: 6, misses: 6, missesIn: 'round', lights: 2 },
  fields: [
    { kind: 'select', key: 'pattern', label: msg('Compasso'), group: 'music', value: 'seven', options: { seven: msg('Sete: longo, curto, curto'), sevenEnd: msg('Sete: curto, curto, longo'), five: msg('Cinco: longo, curto'), eight: msg('Oito: longo, longo, curto'), nine: msg('Nove: três curtos e um longo'), eleven: msg('Onze: o longo no meio') } },
    bpmField(220, 120, 400), ...rhythmFields({ laps: 5, faster: 20, window: 0.13, demo: 3 }),
  ],
  question: () => [],
  start: c => rhythmStart(pat(c)),
  demo: c => { const p = pat(c); return lapsOf(p, c.v.demo as number, n => [...band(p, 1, n), ...stones(p, true)]) },
  demoTime: c => lapTime(pat(c)) * (c.v.demo as number),
  loop: (c, lap) => { const p = pat(c); return { time: lapTime(p), cues: [...band(p, c.s.round + Math.floor(lapsDone(c, p) / 2), lap), ...(c.lit ? stones(p, false) : [])] } },
  spots: () => [{ i: 0, x: 575, y: 340, w: 1150, h: 440 }],
  press: (c, i, x) => rhythmPress(c, pat(c), i, x),
  // (the stone it fell on, or the nearest one, shows it)
  mark: (c, i, x) => { const p = pat(c), { steps } = p, k = (markTime(c, i, x) / p.step) % steps, far = (a: number) => Math.min(Math.abs(a - k), steps - Math.abs(a - k)); return [...p.hits[0]].sort((a, b) => far(a) - far(b))[0] },
  tick: (c, grace) => rhythmTick(c, pat(c), grace),
  sound: () => STEP,
  reward: c => { const p = pat(c); return lapsOf(p, 2, n => [...band(p, 3, n), ...stones(p, true)]) },
  rewardTime: c => lapTime(pat(c)) * 2,
  finale: c => { const p = pat(c); return lapsOf(p, 4, n => [...band(p, 3, n), ...stones(p, true)]) },
  solve: c => rhythmSolve(c, pat(c)),
}
