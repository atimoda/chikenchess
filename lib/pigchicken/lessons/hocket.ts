// Metade para cada um (Ubud 1935): two players share one tune. Each one has every other note, and only together it is
// whole. With one player near, the Pátio plays the other half.
import { msg } from '../../i18n'
import { bpmField, bpmOf, lapTime, lapsOf, rhythmFields, rhythmPress, rhythmSolve, rhythmStart, rhythmTick, type Pattern } from './rhythm'
import type { Ctx, Cue, LessonGame, LessonValues, Sound } from './types'

export const HOCKET_STEPS = 8
const HALVES: Record<string, readonly (readonly number[])[]> = {
  echo: [[0, 3, 6], [1, 4, 7]], turns: [[0, 2, 4, 6], [1, 3, 5, 7]], fill: [[0, 3, 6], [1, 2, 4, 5, 7]], slow: [[0, 4], [2, 6]],
}
export const halvesOf = (v: LessonValues) => HALVES[v.pattern as string]
/** Whose halves the players have in this round: both with two of them near, or one, changing sides. */
export const mineHocket = (c: Ctx): readonly number[] => {
  const two = c.v.players === '2' || (c.v.players === 'auto' && c.s.people > 1)
  return two ? [0, 1] : [c.s.round % 2]
}
const whole = (c: Ctx): Pattern => ({ steps: HOCKET_STEPS, step: 30 / bpmOf(c.v, c.s.round), hits: halvesOf(c.v) })
const pat = (c: Ctx): Pattern => { const p = whole(c), mine = mineHocket(c); return { ...p, hits: p.hits.map((h, i) => mine.includes(i) ? h : []) } }
// a pelog, as near as the twelve notes get
const SCALE = [61, 62, 64, 68, 69, 73, 74, 76]
const LINE = [2, 3, 5, 4, 3, 1, 2, 0]
export const hocketNote = (k: number, lap: number) => SCALE[(LINE[k] + (lap % 4 === 3 ? 2 : 0)) % SCALE.length]
export const HOCKET_BAR = [100, 120]
const bar = (k: number, lap: number): Sound => ({ v: 'bells', m: hocketNote(k, lap) + 12, d: 0.35, g: 0.7 })
const strokes = (c: Ctx, which: readonly number[], played: boolean, lap: number): Cue[] => {
  const p = whole(c)
  return which.flatMap(i => p.hits[i].map(k => ({ at: k * p.step, i: HOCKET_BAR[i] + k, ...(played ? { s: bar(k, lap) } : {}) })))
}
const gongs = (p: Pattern, lap: number): Cue[] => [{ at: 0, s: { v: 'hang', m: lap % 2 ? 45 : 38, d: 2, g: 0.6 } }, { at: 4 * p.step, s: { kit: 'soft', row: 'tom', g: 0.4 } }]

export const hocket: LessonGame = {
  id: 'hocket', label: msg('Metade para cada um'), size: { w: 1200, h: 580 }, hub: { x: 600, y: 330 },
  base: { rounds: 4, maxRounds: 6, misses: 6, missesIn: 'round', lights: 2 },
  fields: [
    { kind: 'select', key: 'players', label: msg('Jogadores'), hint: msg('Sozinho, o Pátio toca a outra metade.'), value: 'auto', options: { auto: msg('Um ou dois, quem estiver perto'), 1: msg('Sempre um'), 2: msg('Sempre dois') } },
    { kind: 'select', key: 'pattern', label: msg('Divisão das notas'), group: 'music', value: 'echo', options: { slow: msg('Alternadas, devagar'), turns: msg('Alternadas'), echo: msg('Uma logo atrás da outra'), fill: msg('Uma preenche a outra') } },
    bpmField(92, 40, 180), ...rhythmFields({ laps: 5, window: 0.13, faster: 4 }),
  ],
  question: () => [],
  start: c => rhythmStart(pat(c)),
  demo: c => { const p = whole(c); return lapsOf(p, c.v.demo as number, n => [...gongs(p, n), ...strokes(c, n || c.s.round ? [0, 1] : mineHocket(c), true, n)]) },
  demoTime: c => lapTime(whole(c)) * (c.v.demo as number),
  loop: (c, lap) => {
    const p = whole(c), mine = mineHocket(c)
    return { time: lapTime(p), cues: [...gongs(p, lap), ...strokes(c, [0, 1].filter(i => !mine.includes(i)), true, lap), ...(c.lit ? strokes(c, mine, false, lap) : [])] }
  },
  spots: c => (c.s.phase === 'won' ? [0, 1] : mineHocket(c)).map(i => ({ i, x: i ? 900 : 300, y: 455, w: 380, h: 190 })),
  press: (c, i, x) => rhythmPress(c, pat(c), i, x),
  tick: (c, grace) => rhythmTick(c, pat(c), grace),
  // the note of the stroke nearest to the press, whatever it was
  sound: (c, i, x) => {
    const p = whole(c), at = c.s.phase === 'play' ? x : 0, lap = Math.floor(at / lapTime(p)), k = (at / p.step) % HOCKET_STEPS
    const near = [...p.hits[i]].sort((a, b) => Math.abs(a - k) - Math.abs(b - k))[0]
    return [bar(near, lap)]
  },
  reward: c => { const p = whole(c); return [...gongs(p, 0), ...strokes(c, [0, 1], true, 0)] },
  rewardTime: c => lapTime(whole(c)),
  finale: c => { const p = whole(c); return lapsOf(p, 4, n => [...gongs(p, n), ...strokes(c, [0, 1], true, n)]) },
  solve: c => rhythmSolve(c, pat(c)),
}
