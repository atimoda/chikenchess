// O trem dos doze compassos (Chicago 1958): a train goes through the twelve bars of a blues, on three tracks: the first
// chord, the fourth and the fifth. The board shows the way once; then she sets the switch before each bar. The wrong
// track loses a wagon.
import { msg } from '../../i18n'
import { bpmField, bpmOf } from './rhythm'
import { note, tonicField } from './tones'
import type { Ctx, Cue, LessonGame, LessonValues, Verdict } from './types'

export const FORMS: Record<string, readonly number[]> = {
  twelve: [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 1], turn: [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 5], quick: [1, 4, 1, 1, 4, 4, 1, 1, 5, 4, 1, 1], eight: [1, 5, 4, 4, 1, 5, 1, 5],
}
export const formOf = (v: LessonValues) => FORMS[v.form as string]
export const barTime = (c: Ctx) => 240 / bpmOf(c.v, c.s.round)
/** The three switches, by what they choose. */
export const TRACKS = [1, 4, 5]
export const BLUES_BAR = 100
const over = (chord: number) => chord === 1 ? 0 : chord === 4 ? 5 : 7
export const rootOf = (v: LessonValues, chord: number) => { const m = 40 + (Number(v.tonic) - 4 + 12) % 12 + over(chord); return m > 50 ? m - 12 : m }
/** One bar of the band: a shuffle, the walking bass (hers: it only plays in the presentation) and the piano. */
function bar(c: Ctx, chord: number, at: number, bass: boolean, last = false): Cue[] {
  const beat = barTime(c) / 4, out: Cue[] = [], root = rootOf(c.v, chord), hi = 60 + (root % 12)
  for (let b = 0; b < 4; b++) {
    out.push({ at: at + b * beat, s: [{ kit: 'jazz', row: 'hat', g: 0.7 }, ...(b % 2 ? [{ kit: 'acoustic', row: 'snare', g: 0.55 } as const] : [{ kit: 'acoustic', row: 'kick', g: 0.6 } as const])] })
    out.push({ at: at + (b + 2 / 3) * beat, s: { kit: 'jazz', row: 'hat', g: 0.4 } })
    if (bass) out.push({ at: at + b * beat, s: note('ebass', root + [0, 4, 7, 9][b], beat * 0.9, 0.75) })
  }
  for (const b of [2 / 3, 2]) out.push({ at: at + b * beat, s: [hi + 4, hi + 10, hi + 14].map(m => note('keys', m > 76 ? m - 12 : m, beat * 0.4, 0.4)) })
  if (last) out.push({ at: at + 2 * beat, s: note('harmonica', hi + 12, beat * 1.6, 0.5) })
  return out
}
const LEAD = 1 // bars of count-in
const chorus = (c: Ctx, bass: boolean): Cue[] => formOf(c.v).flatMap((chord, n) => [{ at: n * barTime(c), i: BLUES_BAR + n }, ...bar(c, chord, n * barTime(c), bass, n % 4 === 3)])
export const bluesBarNow = (c: Ctx) => c.s.t / barTime(c) - LEAD
// s.at: [the switch set, the bars judged]
const judgeBar = (c: Ctx): Verdict => {
  const form = formOf(c.v), right = form[c.s.at[1]] === c.s.at[0]
  c.s.at[1]++
  if (!right) c.s.at[0] = form[c.s.at[1] - 1] // (the band takes the train back to its track)
  // (the last bar ends the round, right or wrong)
  const over = c.s.at[1] >= form.length
  return right ? (over ? 'done' : 'ok') : over ? 'last' : 'miss'
}
export const blues: LessonGame = {
  id: 'blues', label: msg('O trem dos doze compassos'), size: { w: 1300, h: 640 }, hub: { x: 650, y: 330 },
  base: { rounds: 2, maxRounds: 6, misses: 4, missesIn: 'round', lights: 1 },
  fields: [
    { kind: 'select', key: 'form', label: msg('Caminho dos acordes'), group: 'music', value: 'twelve', options: { twelve: msg('Doze compassos'), quick: msg('Doze, com o 4 no segundo'), turn: msg('Doze, com o 5 no fim'), eight: msg('Oito compassos') } },
    tonicField(4), bpmField(132, 70, 220),
    { kind: 'range', key: 'faster', label: msg('Mais rápido a cada rodada'), group: 'music', min: 0, max: 30, value: 6, unit: 'bpm' },
    { kind: 'range', key: 'late', label: msg('Folga depois do compasso'), hint: msg('Quanto o desvio ainda aceita depois que o compasso começa.'), min: 0, max: 0.6, step: 0.05, value: 0.25, unit: 's' },
    { kind: 'check', key: 'intro', label: msg('Tocar o caminho inteiro antes'), group: 'help', value: true },
  ],
  question: v => [...formOf(v)],
  start: () => [1, 0],
  demo: c => chorus(c, true),
  demoTime: c => c.v.intro && !c.s.round ? formOf(c.v).length * barTime(c) : 0,
  loop: c => ({ time: barTime(c) * (formOf(c.v).length + LEAD + 1), cues: [
    ...[0, 1, 2, 3].map(b => ({ at: b * barTime(c) / 4, s: { kit: 'soft', row: 'perc', g: 0.8 } as const })),
    ...chorus(c, false).map(q => ({ ...q, at: q.at + LEAD * barTime(c) })) ] }),
  spots: () => TRACKS.map((t, n) => ({ i: t, x: 450 + n * 200, y: 550, w: 150, h: 170 })),
  press: (c, i) => { c.s.at[0] = i; return 'none' },
  tick: (c, grace) => c.s.at[1] < formOf(c.v).length && bluesBarNow(c) * barTime(c) >= c.s.at[1] * barTime(c) + (c.v.late as number) + grace ? judgeBar(c) : 'none',
  sound: (c, i) => [note('ebass', rootOf(c.v, i), barTime(c) * 0.6, 0.9)],
  reward: c => bar(c, 1, 0, true, true),
  rewardTime: c => barTime(c),
  finale: c => chorus(c, true).filter(q => q.at < barTime(c) * 4),
  solve: c => { const n = c.s.at[1]; return n >= c.q.length || c.s.at[0] === c.q[n] ? null : { i: c.q[n], x: 0 } },
}
