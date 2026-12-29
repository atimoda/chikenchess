// O tambor que fala (Lagos 1982): far away a talking drum says a phrase. She answers with hers, note by note: it went up,
// it stayed or it went down. A wrong one bends the radio's mast.
import { msg } from '../../i18n'
import { gapField, note, pick } from './tones'
import type { Ctx, Cue, LessonGame, LessonValues, Sound } from './types'

/** Her three drums: tight goes up, loose goes down. */
export const DOWN = 0, STAY = 1, UP = 2
export const CONTOUR_NOTE = 100
export const contourMidi = (v: LessonValues, level: number) => 50 + level * (v.size as number)
// a drum's note: the skin's thump, and a voice that slides into its pitch
const talk = (m: number, d: number, g = 0.8): Sound[] => [note('marimbula', m, d, g), { drum: 'wood', g: g * 0.3 }]
export const contour: LessonGame = {
  id: 'contour', label: msg('O tambor que fala'), size: { w: 1150, h: 600 }, hub: { x: 575, y: 200 },
  base: { rounds: 5, maxRounds: 10, misses: 5, lights: 2, again: 8 },
  fields: [
    { kind: 'range', key: 'length', label: msg('Notas na primeira frase'), min: 3, max: 10, value: 4 },
    { kind: 'range', key: 'grow', label: msg('Notas a mais por rodada'), min: 0, max: 3, value: 1 },
    { kind: 'range', key: 'levels', label: msg('Alturas do tambor'), hint: msg('De quantas alturas diferentes as frases são feitas.'), group: 'music', min: 2, max: 7, value: 3 },
    { kind: 'range', key: 'size', label: msg('Distância entre as alturas'), hint: msg('Em meios-tons: quanto menor, mais difícil de perceber.'), group: 'music', min: 1, max: 7, value: 4 },
    { kind: 'check', key: 'stay', label: msg('Notas que se repetem'), group: 'music', value: true },
    gapField(0.4),
  ],
  question: (v, round, rand) => {
    const n = Math.min(14, (v.length as number) + round * (v.grow as number)), levels = v.levels as number, out = [pick(rand, levels)]
    while (out.length < n) {
      const last = out[out.length - 1], next = pick(rand, levels)
      if (next === last && (!v.stay || (out.length > 1 && out[out.length - 2] === last))) continue
      out.push(next)
    }
    return out
  },
  // (s.at: the notes answered; the first one is given)
  start: () => [1],
  demo: c => c.q.map((l, k) => ({ at: 0.4 + k * (c.v.gap as number), i: CONTOUR_NOTE + k, s: talk(contourMidi(c.v, l), (c.v.gap as number) * 0.9) })),
  demoTime: c => 0.4 + c.q.length * (c.v.gap as number) + 0.5,
  spots: () => [DOWN, STAY, UP].map(i => ({ i, x: 395 + i * 180, y: 480, w: 160, h: 220 })),
  press: (c, i) => {
    const k = c.s.at[0], went = Math.sign(c.q[k] - c.q[k - 1]) + 1
    if (i !== went) return 'miss'
    c.s.at[0]++
    return c.s.at[0] >= c.q.length ? 'done' : 'ok'
  },
  // right, it says the phrase's own note; wrong, the way she sent it
  sound: (c, i) => {
    const k = Math.min(c.s.at[0], c.q.length - 1), from = c.q[Math.max(0, k - 1)], right = c.s.phase === 'play' && Math.sign(c.q[k] - from) + 1 === i
    return talk(contourMidi(c.v, right ? c.q[k] : from + i - 1), 0.4, 0.9)
  },
  reward: c => c.q.map((l, k) => ({ at: k * 0.24, i: CONTOUR_NOTE + k, s: [...talk(contourMidi(c.v, l), 0.24), { vox: 'doo', m: contourMidi(c.v, l) + 12, g: 0.55 }] })),
  rewardTime: c => c.q.length * 0.24 + 0.6,
  finale: () => {
    const phrase = [0, 2, 2, 1, 2, 0, 1, 0], out: Cue[] = []
    for (let n = 0; n < 3; n++) phrase.forEach((l, k) => out.push({ at: (n * 8 + k) * 0.24, s: n % 2 ? [{ vox: 'aah', m: 62 + l * 4, g: 0.6 }] : talk(50 + l * 4, 0.24) }, { at: (n * 8 + k) * 0.24, s: { kit: 'afro', row: k % 3 ? 'shaker' : 'perc', g: 0.5 } }))
    return out
  },
  solve: c => { const k = c.s.at[0]; return k < c.q.length ? { i: Math.sign(c.q[k] - c.q[k - 1]) + 1, x: 0 } : null },
}
