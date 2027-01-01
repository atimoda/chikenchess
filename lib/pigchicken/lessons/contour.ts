// O tambor que fala (Lagos 1982): a talking drum says a phrase with no words, only going up, down or staying. Three
// buses stop, each with a line painted on its side: one of them is the way the voice went. The wrong bus says its own
// line, loses a passenger's patience and goes.
import { msg } from '../../i18n'
import { gapField, note, pick } from './tones'
import type { Ctx, Cue, LessonGame, LessonValues, Sound } from './types'

/** What lights: the drum's own note, by its place in the phrase. */
export const CONTOUR_NOTE = 100
export const MAX_BUSES = 4
export const contourMidi = (v: LessonValues, level: number) => 50 + level * (v.size as number)
// a drum's note: the skin's thump, and a voice that slides into its pitch
const talk = (m: number, d: number, g = 0.8, after = 0): Sound[] => [{ ...note('marimbula', m, d, g), after }, { drum: 'wood', g: g * 0.3, after }]
/** q: [which bus is right, how many they are, notes of each, then the heights of each bus's line] */
export const busCount = (c: Ctx) => c.q[1]
export const busLine = (c: Ctx, bus: number): readonly number[] => c.q.slice(3 + bus * c.q[2], 3 + (bus + 1) * c.q[2])
/** The buses already gone. */
export const busGone = (c: Ctx, bus: number) => ((c.s.at[0] ?? 0) >> bus & 1) === 1
export const BUS = { w: 320, h: 200, y: 398 }
export const busX = (i: number, n: number) => 690 + (i - (n - 1) / 2) * Math.min(330, 980 / n)
/** How fast a bus says its line. */
export const SAY = 0.22
const way = (line: readonly number[]) => line.slice(1).map((l, k) => Math.sign(l - line[k])).join()
function phrase(v: LessonValues, n: number, rand: () => number) {
  const levels = v.levels as number, out = [pick(rand, levels)]
  while (out.length < n) {
    const last = out[out.length - 1], next = pick(rand, levels)
    if (next === last && (!v.stay || (out.length > 1 && out[out.length - 2] === last))) continue
    out.push(next)
  }
  return out
}
const line = (c: Ctx) => busLine(c, c.q[0])
const gapOf = (c: Ctx) => c.v.gap as number
export const contour: LessonGame = {
  id: 'contour', label: msg('O tambor que fala'), size: { w: 1200, h: 600 }, above: 90, hub: { x: 690, y: 190 },
  base: { rounds: 5, maxRounds: 10, misses: 5, lights: 2, again: 5 },
  fields: [
    { kind: 'range', key: 'buses', label: msg('Ônibus para escolher'), min: 2, max: MAX_BUSES, value: 3 },
    { kind: 'range', key: 'length', label: msg('Notas na primeira frase'), min: 3, max: 10, value: 3 },
    { kind: 'range', key: 'grow', label: msg('Notas a mais por rodada'), min: 0, max: 3, value: 1 },
    { kind: 'range', key: 'levels', label: msg('Alturas do tambor'), hint: msg('De quantas alturas diferentes as frases são feitas.'), group: 'music', min: 2, max: 7, value: 3 },
    { kind: 'range', key: 'size', label: msg('Distância entre as alturas'), hint: msg('Em meios-tons: quanto menor, mais difícil de perceber.'), group: 'music', min: 1, max: 7, value: 5 },
    { kind: 'check', key: 'stay', label: msg('Notas que se repetem'), group: 'music', value: true },
    gapField(0.45),
  ],
  question: (v, round, rand) => {
    const n = Math.min(12, (v.length as number) + round * (v.grow as number)), lines: number[][] = []
    // (each one goes another way: where the voice goes, and not how far, tells them apart)
    for (let tries = 0; lines.length < (v.buses as number) && tries < 200; tries++) { const l = phrase(v, n, rand); if (new Set(l).size > 1 && !lines.some(o => way(o) === way(l))) lines.push(l) }
    return [pick(rand, lines.length), lines.length, n, ...lines.flat()]
  },
  start: () => [0],
  demo: c => line(c).map((l, k) => ({ at: (c.s.phase === 'show' ? 1.5 : 0.3) + k * gapOf(c), i: CONTOUR_NOTE + k, s: talk(contourMidi(c.v, l), gapOf(c) * 0.9) })),
  demoTime: c => (c.s.phase === 'show' ? 1.5 : 0.3) + c.q[2] * gapOf(c) + 0.3,
  spots: c => Array.from({ length: busCount(c) }, (_, i) => ({ i, x: busX(i, busCount(c)), y: BUS.y, w: Math.min(BUS.w, 960 / busCount(c)), h: BUS.h })).filter(o => !busGone(c, o.i)),
  press: (c, i) => {
    if (i === c.q[0]) return 'done'
    c.s.at[0] |= 1 << i
    return 'miss'
  },
  // the bus says the line on its side
  sound: (c, i) => i !== c.q[0] && c.s.phase !== 'won' ? busLine(c, i).flatMap((l, k) => talk(contourMidi(c.v, l), SAY, 0.7, k * SAY)) : [{ kit: 'afro', row: 'perc', g: 0.6 }],
  reward: c => line(c).map((l, k) => ({ at: k * SAY, i: CONTOUR_NOTE + k, s: [...talk(contourMidi(c.v, l), SAY), { vox: 'doo', m: contourMidi(c.v, l) + 12, g: 0.55 }] })),
  rewardTime: c => c.q[2] * SAY + 1.5,
  finale: () => {
    const tune = [0, 2, 2, 1, 2, 0, 1, 0], out: Cue[] = []
    for (let n = 0; n < 3; n++) tune.forEach((l, k) => out.push({ at: (n * 8 + k) * 0.24, s: n % 2 ? [{ vox: 'aah', m: 62 + l * 4, g: 0.6 }] : talk(50 + l * 4, 0.24) }, { at: (n * 8 + k) * 0.24, s: { kit: 'afro', row: k % 3 ? 'shaker' : 'perc', g: 0.5 } }))
    return out
  },
  solve: c => ({ i: c.q[0], x: 0 }),
}
