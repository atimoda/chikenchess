// As ovelhas na pauta (Leipzig 1723): a fence of five wires is a staff. One sheep comes at a time, sings its note and has
// its name on it, and she presses the wire, or the gap between two wires, where that note lives. In their places they
// are the tune, from left to right. With help every place has its name on the post; later, only the clef's own.
import { msg } from '../../i18n'
import { MAJOR, degreeMidi, note, pick } from './tones'
import type { Cue, LessonGame, LessonValues } from './types'

// nine places, from the lowest line to the highest: the note of the first one in each clef, by its degree over C
const CLEFS = { treble: { low: 2, octave: 60 }, bass: { low: 4, octave: 36 } } as const
export const PLACES = 9
/** The note of a place on the staff (0: the lowest line, 1: the space over it, and so on). */
export const placeMidi = (v: LessonValues, place: number) => { const c = CLEFS[v.clef as keyof typeof CLEFS]; return degreeMidi(c.octave, MAJOR, c.low + place) }
export const STAFF = { bottom: 424, gap: 34, l: 330, r: 1010 } // the lowest wire, px from one place to the next, and where the tune goes
export const placeY = (place: number) => STAFF.bottom - place * STAFF.gap
export const sheepX = (k: number, n: number) => STAFF.l + (k + 0.5) * (STAFF.r - STAFF.l) / n
/** The place the clef itself names: Sol, or Fá. */
export const clefPlace = (v: LessonValues) => v.clef === 'bass' ? 6 : 2
const placesOf = (v: LessonValues) => Array.from({ length: PLACES }, (_, i) => i).filter(i => v.where === 'both' || (i % 2 === 0) === (v.where === 'lines'))
// the tune of the Menuet below, as far as it stays on the nine places
const TUNES = [[6, 2, 3, 4, 5], [7, 5, 6, 7], [5, 6, 5, 4, 3], [4, 5, 4, 3, 2]]
/** The sheep that sings now lights with this; once they all stand in their places, each by its own after it. */
export const SHEEP = 100
export const staff: LessonGame = {
  id: 'staff', label: msg('As ovelhas na pauta'), size: { w: 1200, h: 600 }, above: 90, hub: { x: 670, y: 90 },
  base: { rounds: 4, maxRounds: 10, misses: 5, lights: 2, again: 7 }, ask: true,
  fields: [
    { kind: 'select', key: 'tune', label: msg('Melodia'), group: 'music', value: 'minuet', options: { minuet: msg('Minueto em Sol'), random: msg('Sorteada') } },
    { kind: 'range', key: 'length', label: msg('Ovelhas na primeira rodada'), min: 2, max: 10, value: 4, when: v => v.tune === 'random' },
    { kind: 'range', key: 'grow', label: msg('Ovelhas a mais por rodada'), min: 0, max: 3, value: 1, when: v => v.tune === 'random' },
    { kind: 'select', key: 'where', label: msg('Onde elas ficam'), group: 'music', value: 'both', options: { both: msg('Nos arames e entre eles'), lines: msg('Só nos arames'), spaces: msg('Só entre os arames') }, when: v => v.tune === 'random' },
    { kind: 'range', key: 'leap', label: msg('Maior salto entre duas notas'), group: 'music', min: 1, max: 8, value: 3, when: v => v.tune === 'random' },
    { kind: 'select', key: 'clef', label: msg('Clave da pauta'), group: 'music', value: 'treble', options: { treble: msg('Clave de Sol'), bass: msg('Clave de Fá') } },
    { kind: 'check', key: 'names', label: msg('Nome da nota na ovelha'), hint: msg('Sem o nome, só o som diz qual é a nota.'), group: 'help', value: true },
    { kind: 'check', key: 'flute', label: msg('Flauta também responde'), value: true },
  ],
  question: (v, round, rand) => {
    if (v.tune === 'minuet') return [...TUNES[round % TUNES.length]]
    const at = placesOf(v), n = Math.min(12, (v.length as number) + round * (v.grow as number)), leap = Math.max(1, Math.round((v.leap as number) / (v.where === 'both' ? 1 : 2)))
    let k = pick(rand, at.length)
    return Array.from({ length: n }, () => {
      const here = at[k], step = 1 + pick(rand, leap), up = k + step >= at.length ? false : k - step < 0 ? true : rand() < 0.5
      k = Math.max(0, Math.min(at.length - 1, k + (up ? step : -step)))
      return here
    })
  },
  // the sheep that is asked now comes and sings (s.at: how many are in their places)
  demo: c => { const place = c.q[c.s.at[0] ?? 0]; return place === undefined ? [] : [{ at: c.s.phase === 'show' ? 1.1 : 0.35, i: SHEEP, s: note('oboe', placeMidi(c.v, place), 0.8, 0.7) }] },
  demoTime: c => c.s.phase === 'show' ? 1.8 : 1.2,
  // (Usar: the farther to the right she stands, the higher the place)
  spots: () => Array.from({ length: PLACES }, (_, i) => ({ i, x: 670, y: placeY(i), w: 900, h: STAFF.gap, from: 270 + i * 100 })),
  press: (c, i) => { if (c.q[c.s.at[0]] !== i) return 'miss'; c.s.at[0]++; return c.s.at[0] >= c.q.length ? 'done' : 'ok' },
  sound: (c, i) => [note('flute', placeMidi(c.v, i), 0.6, 0.8), note('harp', placeMidi(c.v, i), 0.6, 0.5)],
  reward: c => c.q.map((p, k) => ({ at: k * 0.34, i: SHEEP + 1 + k, s: [note('oboe', placeMidi(c.v, p), 0.36, 0.65), note('bassoon', placeMidi(c.v, p) - 12, 0.36, 0.45)] })),
  rewardTime: c => c.q.length * 0.34 + 0.8,
  finale: () => MINUET,
  solve: c => c.s.at[0] < c.q.length ? { i: c.q[c.s.at[0]], x: 0 } : null,
  hear: (c, voice, midi) => {
    if (!c.v.flute || (voice !== 'flute' && voice !== 'nativeFlute')) return -1
    // (the octave does not count: the place that is asked wins over the one an octave off)
    const same = Array.from({ length: PLACES }, (_, i) => i).filter(i => (placeMidi(c.v, i) - Math.round(midi)) % 12 === 0)
    const asked = c.q[c.s.at[0]]
    if (same.length) return same.includes(asked) ? asked : same[0]
    // (a note that is not on the staff is wrong: the nearest place shows it, never the one that is asked)
    const far = (i: number) => { const d = (((placeMidi(c.v, i) - Math.round(midi)) % 12) + 12) % 12; return Math.min(d, 12 - d) }
    return Array.from({ length: PLACES }, (_, i) => i).filter(i => i !== asked).reduce((a, b) => far(b) < far(a) ? b : a)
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
