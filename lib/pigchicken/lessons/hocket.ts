// Metade para cada um (Ubud 1935): a ball of light goes back and forth between two players, and each one sends it back
// with the next note of the tune when it gets to their side. So one plays in the gaps of the other, and the tune is
// whole only with both. With one player near, the Pátio plays the other side.
import { msg } from '../../i18n'
import { bpmField, bpmOf, lapTime, lapsOf, markTime, rhythmFields, rhythmPress, rhythmSolve, rhythmStart, rhythmTick, type Pattern } from './rhythm'
import type { Ctx, Cue, LessonGame, LessonValues, Sound } from './types'

export const HOCKET_STEPS = 8
const HALVES: Record<string, readonly (readonly number[])[]> = {
  slow: [[0, 4], [2, 6]], turns: [[0, 2, 4, 6], [1, 3, 5, 7]], echo: [[0, 3, 6], [1, 4, 7]], fill: [[0, 3, 6], [1, 2, 4, 5, 7]],
}
// (one way in each round, from the steady one to the one full of corners)
const GROW = ['slow', 'echo', 'turns', 'fill']
export const halvesOf = (v: LessonValues, round: number) => HALVES[v.pattern === 'grow' ? GROW[round % GROW.length] : v.pattern as string]
/** Whose halves the players have: both with two of them near, or the left one. */
export const mineHocket = (c: Ctx): readonly number[] => c.v.players === '2' || (c.v.players === 'auto' && c.s.people > 1) ? [0, 1] : [0]
export const hocketWhole = (c: Ctx): Pattern => ({ steps: HOCKET_STEPS, step: 30 / bpmOf(c.v, c.s.round), hits: halvesOf(c.v, c.s.round) })
const pat = (c: Ctx): Pattern => { const p = hocketWhole(c), mine = mineHocket(c); return { ...p, hits: p.hits.map((h, i) => mine.includes(i) ? h : []) } }
/** Every stroke of the lap, in order: whose it is and its step. */
export const strokesOf = (p: Pattern) => p.hits.flatMap((h, i) => h.map(k => ({ i, k }))).sort((a, b) => a.k - b.k)
// a pelog, as near as the twelve notes get
const SCALE = [61, 62, 64, 68, 69, 73, 74, 76]
const LINE = [2, 3, 5, 4, 3, 1, 2, 0]
export const hocketNote = (k: number, lap: number) => SCALE[(LINE[k] + (lap % 4 === 3 ? 2 : 0)) % SCALE.length]
export const HOCKET_BAR = [100, 120]
const bar = (k: number, lap: number): Sound => ({ v: 'bells', m: hocketNote(k, lap) + 12, d: 0.35, g: 0.7 })
const strokes = (c: Ctx, which: readonly number[], played: boolean, lap: number): Cue[] => {
  const p = hocketWhole(c)
  return which.flatMap(i => p.hits[i].map(k => ({ at: k * p.step, i: HOCKET_BAR[i] + k, ...(played ? { s: bar(k, lap) } : {}) })))
}
const gongs = (p: Pattern, lap: number): Cue[] => [{ at: 0, s: { v: 'hang', m: lap % 2 ? 45 : 38, d: 2, g: 0.6 } }, { at: 4 * p.step, s: { kit: 'soft', row: 'tom', g: 0.4 } }]

export const hocket: LessonGame = {
  id: 'hocket', label: msg('Metade para cada um'), size: { w: 1200, h: 580 }, above: 100, hub: { x: 600, y: 330 },
  base: { rounds: 4, maxRounds: 6, misses: 6, missesIn: 'round', lights: 3 },
  fields: [
    { kind: 'select', key: 'players', label: msg('Jogadores'), hint: msg('Sozinho, o Pátio toca a outra metade.'), value: 'auto', options: { auto: msg('Um ou dois, quem estiver perto'), 1: msg('Sempre um'), 2: msg('Sempre dois') } },
    { kind: 'select', key: 'pattern', label: msg('Divisão das notas'), group: 'music', value: 'grow', options: { grow: msg('Uma em cada rodada'), slow: msg('Alternadas, devagar'), turns: msg('Alternadas'), echo: msg('Uma logo atrás da outra'), fill: msg('Uma preenche a outra') } },
    bpmField(84, 40, 180), ...rhythmFields({ laps: 4, window: 0.15, faster: 4 }),
  ],
  question: () => [],
  start: c => rhythmStart(pat(c)),
  demo: c => { const p = hocketWhole(c); return lapsOf(p, c.v.demo as number, n => [...gongs(p, n), ...strokes(c, [0, 1], true, n)]) },
  demoTime: c => lapTime(hocketWhole(c)) * (c.v.demo as number),
  loop: (c, lap) => {
    const p = hocketWhole(c), mine = mineHocket(c)
    return { time: lapTime(p), cues: [...gongs(p, lap), ...strokes(c, [0, 1].filter(i => !mine.includes(i)), true, lap)] }
  },
  spots: c => (c.s.phase === 'won' ? [0, 1] : mineHocket(c)).map(i => ({ i, x: i ? 880 : 320, y: 390, w: 540, h: 360 })),
  press: (c, i, x) => rhythmPress(c, pat(c), i, x),
  tick: (c, grace) => rhythmTick(c, pat(c), grace),
  // the note of the stroke nearest to the press, whatever it was
  sound: (c, i, x) => {
    const p = hocketWhole(c), at = c.s.phase === 'play' ? x : 0, lap = Math.floor(at / lapTime(p)), k = (at / p.step) % HOCKET_STEPS, far = (a: number) => Math.min(Math.abs(a - k), HOCKET_STEPS - Math.abs(a - k))
    return [bar([...p.hits[i]].sort((a, b) => far(a) - far(b))[0], lap)]
  },
  // (the bar it fell on shows it)
  mark: (c, i, x) => {
    const p = hocketWhole(c), k = (markTime(c, i, x) / p.step) % HOCKET_STEPS, far = (a: number) => Math.min(Math.abs(a - k), HOCKET_STEPS - Math.abs(a - k))
    const near = strokesOf(p).filter(s => i < 0 ? mineHocket(c).includes(s.i) : s.i === i).sort((a, b) => far(a.k) - far(b.k))[0]
    return near ? near.i * HOCKET_STEPS + near.k : 0
  },
  reward: c => { const p = hocketWhole(c); return [...gongs(p, 0), ...strokes(c, [0, 1], true, 0)] },
  rewardTime: c => lapTime(hocketWhole(c)),
  finale: c => { const p = hocketWhole(c); return lapsOf(p, 4, n => [...gongs(p, n), ...strokes(c, [0, 1], true, n)]) },
  solve: c => rhythmSolve(c, pat(c)),
}
