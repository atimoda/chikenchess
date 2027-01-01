// As quatro vozes da esquina (Nova York 1961): neighbours sing from their windows, one house after another, each one a
// step higher. A chord is heard whole and then a voice goes out: the others go on, and she calls at the window that
// closes it again. The voices of a chord always live with one house between them. Who does not fit slams the window.
import { msg } from '../../i18n'
import { MAJOR, degreeMidi, tonicField } from './tones'
import type { Ctx, Cue, LessonGame, LessonValues, Sound } from './types'

/** The songs: the degree each chord stands on (0: the first). */
export const SONGS: Record<string, readonly number[]> = { doowop: [0, 5, 3, 4], pop: [0, 4, 5, 3], fourth: [0, 3, 4, 0], jazz: [1, 4, 0], long: [0, 5, 3, 4, 0, 5, 1, 4] }
const songOf = (v: LessonValues) => SONGS[v.song as string]
/** The houses: one for each note of the scale, going up. */
export const HOUSES = 12
export const houseCount = (v: LessonValues) => v.seventh ? 12 : 10
export const houseX = (i: number, n: number) => 105 + (i + 0.5) * 940 / n
export const windowY = (i: number) => 392 - i * 25
const midiOf = (v: LessonValues, house: number) => degreeMidi(55 + (Number(v.tonic) + 5) % 12, MAJOR, house)
/** What lights: a window by its house, and the bass down in the street. */
export const BASS = 90
const sung = (v: LessonValues, house: number, g = 0.6): Sound => ({ vox: 'aah', m: midiOf(v, house), g })
const bassOf = (v: LessonValues, root: number): Sound => ({ vox: 'bom', m: 36 + midiOf(v, root) % 12, g: 0.8 })
// q: [how many go on singing, then the houses of the chord: first those, then the ones that go out]
export const chordOf = (c: Ctx) => c.q.slice(1)
export const staying = (c: Ctx) => c.q.slice(1, 1 + c.q[0])
export const outOf = (c: Ctx) => c.q.slice(1 + c.q[0])
// s.at: the windows that answered: the house, or SHUT + the house of who did not fit
const SHUT = 50
export const answeredAt = (c: Ctx) => c.s.at.filter(h => h < SHUT)
export const shutAt = (c: Ctx) => c.s.at.filter(h => h >= SHUT).map(h => h - SHUT)
const same = (a: number, b: number) => (a - b) % 7 === 0
const missing = (c: Ctx) => outOf(c).filter(h => !answeredAt(c).some(a => same(a, h)))
const EACH = 0.5
const all = (v: LessonValues, houses: readonly number[], at: number, bass = true): Cue[] => [...(bass ? [{ at, i: BASS, s: bassOf(v, Math.min(...houses)) }] : []), ...houses.map(h => ({ at, i: h, s: sung(v, h, 0.5) }))]
/** When, as it is heard, the voices go out. */
export const goOutAt = (c: Ctx) => 0.3 + EACH * (chordOf(c).length + 1) + 1.3
export const chords: LessonGame = {
  id: 'chords', label: msg('As quatro vozes da esquina'), size: { w: 1150, h: 640 }, above: 90, hub: { x: 400, y: 120 },
  base: { rounds: 4, maxRounds: 8, misses: 5, lights: 2 },
  fields: [
    { kind: 'select', key: 'song', label: msg('Sequência de acordes'), group: 'music', value: 'doowop', options: { doowop: msg('Doo-wop: 1, 6, 4, 5'), pop: msg('Pop: 1, 5, 6, 4'), fourth: msg('Simples: 1, 4, 5, 1'), jazz: msg('Jazz: 2, 5, 1'), long: msg('Longa: 1, 6, 4, 5, 1, 6, 2, 5') } },
    { kind: 'select', key: 'out', label: msg('Vozes que faltam'), value: 'grow', options: { grow: msg('Uma no começo, duas no fim'), 1: msg('Sempre uma'), 2: msg('Sempre duas') } },
    tonicField(0),
    { kind: 'check', key: 'seventh', label: msg('Acordes com sétima'), group: 'music', value: false },
    { kind: 'check', key: 'names', label: msg('Nome da nota nas janelas'), group: 'help', value: false },
  ],
  rounds: v => songOf(v).length,
  question: (v, round, rand) => {
    const song = songOf(v), root = song[round % song.length], n = v.seventh ? 4 : 3, houses = Array.from({ length: n }, (_, j) => root + j * 2)
    const two = v.out === '2' || (v.out === 'grow' && round >= song.length / 2), out = two ? houses.slice(1) : [houses[round % 2 ? 1 + Math.floor(rand() * (n - 1)) : n - 1]]
    const stay = houses.filter(h => !out.slice(0, 2).includes(h))
    return [stay.length, ...stay, ...out.slice(0, 2)]
  },
  start: () => [],
  demo: c => {
    const houses = [...chordOf(c)].sort((a, b) => a - b)
    return [{ at: 0.3, i: BASS, s: bassOf(c.v, houses[0]) }, ...houses.map((h, k) => ({ at: 0.3 + EACH * (k + 1), i: h, s: sung(c.v, h, 0.7) })), ...all(c.v, houses, 0.3 + EACH * (houses.length + 1))]
  },
  demoTime: c => goOutAt(c) + 0.9,
  // the chord with its hole goes on, and closes as the voices come back
  loop: c => { const now = [...staying(c), ...answeredAt(c)]; return { time: 2.2, cues: [{ at: 0, i: BASS, s: bassOf(c.v, Math.min(...chordOf(c))) }, ...now.map(h => ({ at: 0.02, i: h, s: sung(c.v, h, 0.55) })), ...now.map(h => ({ at: 1.1, i: h, s: sung(c.v, h, 0.4) }))] } },
  spots: c => { const n = houseCount(c.v); return Array.from({ length: n }, (_, i) => ({ i, x: houseX(i, n), y: windowY(i) + 40, w: 940 / n, h: 190 })) },
  press: (c, i) => {
    if (c.s.at.includes(i) || c.s.at.includes(SHUT + i) || staying(c).some(h => same(h, i)) || answeredAt(c).some(h => same(h, i))) return 'none'
    if (!missing(c).some(h => same(h, i))) { c.s.at.push(SHUT + i); return 'miss' }
    c.s.at.push(i)
    return missing(c).length ? 'ok' : 'done'
  },
  sound: (c, i) => [sung(c.v, i, 0.85)],
  reward: c => all(c.v, [...staying(c), ...answeredAt(c)], 0),
  rewardTime: () => 1.7,
  finale: c => {
    const song = songOf(c.v), out: Cue[] = []
    for (let n = 0; n < song.length + 1; n++) {
      const root = song[n % song.length], houses = [0, 2, 4, 6].slice(0, c.v.seventh ? 4 : 3).map(j => root + j), at = n * 1.5, b = 36 + midiOf(c.v, root) % 12
      out.push(...all(c.v, houses, at))
      if (n < song.length) { out.push({ at: at + 0.75, s: { vox: 'bom', m: b, g: 0.6 } }, { at: at + 1.12, s: { vox: 'bom', m: b + 7, g: 0.6 } }); for (let k = 0; k < 4; k++) out.push({ at: at + k * 0.375, s: { kit: 'acoustic', row: k % 2 ? 'clap' : 'hat', g: 0.5 } }) }
    }
    return out
  },
  solve: c => { const h = missing(c)[0]; return h === undefined ? null : { i: h, x: 0 } },
}
/** The name of a house's note, by its place in the twelve. */
export const houseNote = (v: LessonValues, house: number) => midiOf(v, house) % 12
