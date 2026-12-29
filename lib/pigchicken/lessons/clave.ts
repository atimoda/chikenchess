// A roda da clave (Havana 1950): sixteen lamps go round and five of them are the clave. She claps on the five; the band
// comes in one by one. There is a couple on the floor for each mistake it stands, and each mistake sends one away. Any
// stroke off the clave is one, the first too: what the lamps show and what the couples do always agree.
import { msg } from '../../i18n'
import { bpmField, bpmOf, lapTime, lapsDone, lapsOf, rhythmFields, rhythmPress, rhythmSolve, rhythmStart, rhythmTick, type Pattern } from './rhythm'
import type { Ctx, Cue, LessonGame, LessonValues, Sound } from './types'

export const CLAVES: Record<string, readonly number[]> = {
  son32: [0, 3, 6, 10, 12], son23: [2, 4, 8, 11, 14], rumba32: [0, 3, 7, 10, 12], rumba23: [2, 4, 8, 11, 15], bossa: [0, 3, 6, 10, 13], tresillo: [0, 3, 6, 8, 11, 14],
}
export const CLAVE_STEPS = 16
const bitsOf = (n: number, steps: number) => Array.from({ length: steps }, (_, i) => i).filter(i => n & (1 << i))
export const clavePattern = (v: LessonValues, round: number): Pattern => ({
  steps: CLAVE_STEPS, step: 30 / bpmOf(v, round), hits: [v.pattern === 'own' ? bitsOf(v.steps as number, CLAVE_STEPS) : CLAVES[v.pattern as string]],
})
const pat = (c: Ctx) => clavePattern(c.v, c.s.round)
export const STICK: Sound = { kit: 'soft', row: 'perc', g: 1 }
/** The lamps light by their place; the sticks in the middle are the target 0, so they are 100 + place. */
export const CLAVE_LAMP = 100
// the band on two chords: maracas, congas, bass and a piano montuno, each one a layer
const BASS = [[3, 43], [6, 48], [11, 43], [14, 48]], MONTUNO: readonly (readonly [number, readonly number[]])[] = [[0, [60, 72]], [2, [63, 67]], [3, [60, 72]], [5, [63, 67]], [7, [62, 74]], [9, [65, 68]], [11, [62, 74]], [13, [65, 68]], [15, [60, 72]]]
function band(p: Pattern, layers: number): Cue[] {
  const out: Cue[] = [], at = (k: number, s: Sound | Sound[]) => out.push({ at: k * p.step, s })
  for (let k = 0; k < CLAVE_STEPS; k++) at(k, { kit: 'acoustic', row: 'shaker', g: k % 2 ? 0.35 : 0.6 })
  if (layers > 0) for (const [k, g, row] of [[2, 0.4, 'perc'], [3, 0.7, 'tom'], [6, 0.6, 'tom'], [7, 0.8, 'tom'], [10, 0.4, 'perc'], [11, 0.7, 'tom'], [14, 0.6, 'tom'], [15, 0.8, 'tom']] as const) at(k, { kit: 'funk', row, g })
  if (layers > 1) for (const [k, m] of BASS) at(k, { v: 'bass', m, d: p.step * 2.4, g: 0.7 })
  if (layers > 2) for (const [k, ms] of MONTUNO) at(k, ms.map(m => ({ v: 'keys', m, d: p.step * 0.8, g: 0.4 } as const)))
  if (layers > 3) at(0, { v: 'trumpet', m: 75, d: p.step * 3, g: 0.35 })
  return out
}
const lamps = (p: Pattern): Cue[] => p.hits[0].map(k => ({ at: k * p.step, i: CLAVE_LAMP + k, s: STICK }))

export const clave: LessonGame = {
  id: 'clave', label: msg('A roda da clave'), size: { w: 1100, h: 640 }, above: 100, hub: { x: 550, y: 262 },
  base: { rounds: 3, maxRounds: 6, misses: 5, missesIn: 'round', lights: 6 },
  fields: [
    { kind: 'select', key: 'pattern', label: msg('Clave'), group: 'music', value: 'son32', options: { son32: msg('Son 3-2'), son23: msg('Son 2-3'), rumba32: msg('Rumba 3-2'), rumba23: msg('Rumba 2-3'), bossa: msg('Bossa nova'), tresillo: msg('Tresillo'), own: msg('Desenhada') } },
    { kind: 'steps', key: 'steps', label: msg('Batidas da volta'), group: 'music', steps: CLAVE_STEPS, value: 0b1010001001001, when: v => v.pattern === 'own' },
    bpmField(132, 60, 220), ...rhythmFields({ laps: 4, faster: 8 }),
  ],
  question: () => [],
  start: c => rhythmStart(pat(c)),
  demo: c => { const p = pat(c); return lapsOf(p, c.v.demo as number, () => [...band(p, 0), ...lamps(p)]) },
  demoTime: c => lapTime(pat(c)) * (c.v.demo as number),
  loop: c => { const p = pat(c); return { time: lapTime(p), cues: band(p, c.s.round + lapsDone(c, p)) } },
  spots: () => [{ i: 0, x: 550, y: 262, w: 430, h: 430, round: true }],
  press: (c, i, x) => rhythmPress(c, pat(c), i, x, true), sticks: 0,
  tick: (c, grace) => rhythmTick(c, pat(c), grace),
  // right, or never played: the lamp of that stroke; wrong: the one the hand was on
  mark: (c, i, x, good) => { const p = pat(c), h = p.hits[0], n = CLAVE_STEPS; return good || i < 0 ? h[Math.max(0, c.s.at[1] - 1) % h.length] : ((Math.round(x / p.step) % n) + n) % n },
  sound: () => [STICK],
  reward: c => { const p = pat(c); return [...band(p, 4), ...lamps(p)] },
  rewardTime: c => lapTime(pat(c)),
  finale: c => { const p = pat(c); return lapsOf(p, 2, () => [...band(p, 4), ...lamps(p)]) },
  solve: c => rhythmSolve(c, pat(c)),
}
