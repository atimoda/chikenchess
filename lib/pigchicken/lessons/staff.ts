// As ovelhas na pauta (Leipzig 1723): a fence of five wires is a staff and each sheep a note on it. She plays their
// notes on the bells under the fence, from left to right; the flute counts too. A wrong one snaps a wire.
import { msg } from '../../i18n'
import { MAJOR, degreeMidi, gapField, note, pick } from './tones'
import type { Ctx, Cue, LessonGame, LessonValues } from './types'

// nine places, from the lowest line to the highest: the note of the first one in each clef, by its degree over C
const CLEFS = { treble: { low: 2, octave: 60 }, bass: { low: 4, octave: 36 } } as const
export const PLACES = 9
/** The note of a place on the staff (0: the lowest line, 1: the space over it, and so on). */
export const placeMidi = (v: LessonValues, place: number) => { const c = CLEFS[v.clef as keyof typeof CLEFS]; return degreeMidi(c.octave, MAJOR, c.low + place) }
export const STAFF = { bottom: 366, gap: 26, l: 250, r: 1060 } // the lowest wire, and px from one place to the next
export const placeY = (place: number) => STAFF.bottom - place * STAFF.gap
export const sheepX = (k: number, n: number) => STAFF.l + (k + 0.5) * (STAFF.r - STAFF.l) / n
export const bellX = (i: number) => 250 + i * 87
const placesOf = (v: LessonValues) => Array.from({ length: PLACES }, (_, i) => i).filter(i => v.where === 'both' || (i % 2 === 0) === (v.where === 'lines'))
/** A sheep lights by its place in the row. */
export const SHEEP = 100
export const staff: LessonGame = {
  id: 'staff', label: msg('As ovelhas na pauta'), size: { w: 1200, h: 600 }, hub: { x: 600, y: 170 },
  base: { rounds: 4, maxRounds: 10, misses: 5, lights: 1, again: 10 },
  fields: [
    { kind: 'range', key: 'length', label: msg('Ovelhas na primeira rodada'), min: 2, max: 10, value: 4 },
    { kind: 'range', key: 'grow', label: msg('Ovelhas a mais por rodada'), min: 0, max: 3, value: 1 },
    { kind: 'select', key: 'where', label: msg('Onde elas ficam'), group: 'music', value: 'both', options: { both: msg('Nos arames e entre eles'), lines: msg('Só nos arames'), spaces: msg('Só entre os arames') } },
    { kind: 'select', key: 'clef', label: msg('Clave da pauta'), group: 'music', value: 'treble', options: { treble: msg('Clave de Sol'), bass: msg('Clave de Fá') } },
    { kind: 'range', key: 'leap', label: msg('Maior salto entre duas notas'), group: 'music', min: 1, max: 8, value: 3 },
    gapField(0.5),
    { kind: 'select', key: 'names', label: msg('Escrito nos sinos'), group: 'help', value: 'letters', options: { letters: msg('Nome da nota'), none: msg('Nada') } },
    { kind: 'check', key: 'flute', label: msg('Flauta também responde'), value: true },
  ],
  question: (v, round, rand) => {
    const at = placesOf(v), n = Math.min(12, (v.length as number) + round * (v.grow as number)), leap = Math.max(1, Math.round((v.leap as number) / (v.where === 'both' ? 1 : 2)))
    let k = pick(rand, at.length)
    return Array.from({ length: n }, () => {
      const here = at[k], step = 1 + pick(rand, leap), up = k + step >= at.length ? false : k - step < 0 ? true : rand() < 0.5
      k = Math.max(0, Math.min(at.length - 1, k + (up ? step : -step)))
      return here
    })
  },
  // (after the rounds with help the sheep are silent: only where they stand says the note)
  demo: c => c.q.map((p, k) => ({ at: 0.4 + k * (c.v.gap as number), i: SHEEP + k, ...(c.lit ? { s: note('oboe', placeMidi(c.v, p), (c.v.gap as number) * 0.9, 0.6) } : {}) })),
  demoTime: c => 0.7 + c.q.length * (c.v.gap as number),
  spots: () => Array.from({ length: PLACES }, (_, i) => ({ i, x: bellX(i), y: 500, w: 84, h: 150 })),
  press: (c, i) => { if (c.q[c.s.at[0]] !== i) return 'miss'; c.s.at[0]++; return c.s.at[0] >= c.q.length ? 'done' : 'ok' },
  sound: (c, i) => [note('flute', placeMidi(c.v, i), 0.6, 0.8), note('bells', placeMidi(c.v, i) + 12, 0.4, 0.3)],
  reward: c => c.q.map((p, k) => ({ at: k * 0.3, i: SHEEP + k, s: [note('oboe', placeMidi(c.v, p), 0.32, 0.6), note('bassoon', placeMidi(c.v, p) - 12, 0.32, 0.45)] })),
  rewardTime: c => c.q.length * 0.3 + 0.7,
  finale: () => MINUET,
  solve: c => c.s.at[0] < c.q.length ? { i: c.q[c.s.at[0]], x: 0 } : null,
  hear: (c, voice, midi) => {
    if (!c.v.flute || (voice !== 'flute' && voice !== 'nativeFlute')) return -1
    // (the octave does not count: the place that is asked wins over the one an octave off)
    const same = Array.from({ length: PLACES }, (_, i) => i).filter(i => (placeMidi(c.v, i) - Math.round(midi)) % 12 === 0)
    return same.includes(c.q[c.s.at[0]]) ? c.q[c.s.at[0]] : same[0] ?? (Math.round(midi) % PLACES)
  },
}
// the first bars of the Menuet in G (Petzold, in the Notebook for Anna Magdalena Bach): out of copyright
const MINUET: Cue[] = (() => {
  const b = 0.42, tune: [number, number][] = [[74, 1], [67, 0.5], [69, 0.5], [71, 0.5], [72, 0.5], [74, 1], [67, 1], [67, 1], [76, 1], [72, 0.5], [74, 0.5], [76, 0.5], [78, 0.5], [79, 1], [67, 1], [67, 1]]
  let t = 0
  const out: Cue[] = tune.map(([m, d]) => { const c = { at: t * b, s: note('oboe', m, d * b, 0.65) }; t += d; return c })
  ;[[55, 2], [57, 1], [59, 3], [60, 3], [59, 3]].reduce((at, [m, d]) => { out.push({ at: at * b, s: note('bassoon', m - 12, d * b, 0.55) }); return at + d }, 0)
  return out
})()
