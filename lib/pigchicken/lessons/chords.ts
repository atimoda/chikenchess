// As quatro vozes da esquina (Nova York 1961): a crossing whose stripes are a keyboard and three singers over the bass.
// A chord is heard, voice by voice; she finds its keys, in any order and any octave. Each round is one chord of the
// song, and a wrong key shuts a window of the building.
import { msg } from '../../i18n'
import { MAJOR, tonicField } from './tones'
import type { Ctx, Cue, LessonGame, LessonValues, Sound } from './types'

/** The songs: the degree each chord stands on (0: the first). */
export const SONGS: Record<string, readonly number[]> = { doowop: [0, 5, 3, 4], pop: [0, 4, 5, 3], fourth: [0, 3, 4, 0], jazz: [1, 4, 0], long: [0, 5, 3, 4, 0, 5, 1, 4] }
export const KEY_COUNT = 17, LOW = 60
export const isBlack = (k: number) => [1, 3, 6, 8, 10].includes((LOW + k) % 12)
const WHITE = Array.from({ length: KEY_COUNT }, (_, k) => k).filter(k => !isBlack(k))
/** The keys, in px of the element: ten white and seven black. */
export const KEYS = { l: 100, top: 470, h: 170, white: 90, black: 54, blackH: 100 }
export function keyBox(k: number) {
  if (!isBlack(k)) return { x: KEYS.l + (WHITE.indexOf(k) + 0.5) * KEYS.white, y: KEYS.top + KEYS.h / 2, w: KEYS.white, h: KEYS.h }
  return { x: KEYS.l + (WHITE.indexOf(k - 1) + 1) * KEYS.white, y: KEYS.top + KEYS.blackH / 2, w: KEYS.black, h: KEYS.blackH }
}
const songOf = (v: LessonValues) => SONGS[v.song as string]
/** The chord on a degree of the key: the keys from its lowest note up, within the keyboard, and its bass. */
export function chordKeys(v: LessonValues, degree: number): { keys: number[]; bass: number } {
  const tonic = Number(v.tonic), n = v.seventh ? 4 : 3
  const notes = Array.from({ length: n }, (_, j) => { const d = degree + j * 2; return tonic + MAJOR[d % 7] + 12 * Math.floor(d / 7) })
  while (notes[0] >= 12) notes.forEach((_, j) => { notes[j] -= 12 })
  // (a chord that goes past the last key turns over)
  const keys = notes.map(k => k >= KEY_COUNT ? k - 12 : k).sort((a, b) => a - b)
  return { keys, bass: 36 + notes[0] % 12 }
}
const sung = (k: number, g = 0.7): Sound => ({ vox: 'aah', m: LOW + k, g })
/** The singers light by their voice: the bass, then the ones over it (their mouths open; the keys light apart). */
export const SINGER = 90
const GAP = 0.55
const chordCues = (keys: readonly number[], bass: number, at: number, light: boolean): Cue[] => [{ at, i: SINGER, s: { vox: 'bom', m: bass, g: 0.8 } }, ...keys.flatMap((k, j) => [{ at, ...(light ? { i: k } : {}), s: sung(k, 0.6) }, { at, i: SINGER + 1 + j }])]
export const chords: LessonGame = {
  id: 'chords', label: msg('As quatro vozes da esquina'), size: { w: 1100, h: 640 }, hub: { x: 550, y: 330 },
  base: { rounds: 4, maxRounds: 8, misses: 5, lights: 1, again: 8 },
  fields: [
    { kind: 'select', key: 'song', label: msg('Sequência de acordes'), group: 'music', value: 'doowop', options: { doowop: msg('Doo-wop: 1, 6, 4, 5'), pop: msg('Pop: 1, 5, 6, 4'), fourth: msg('Simples: 1, 4, 5, 1'), jazz: msg('Jazz: 2, 5, 1'), long: msg('Longa: 1, 6, 4, 5, 1, 6, 2, 5') } },
    tonicField(0),
    { kind: 'check', key: 'seventh', label: msg('Acordes com sétima'), group: 'music', value: false },
    { kind: 'check', key: 'names', label: msg('Nome da nota nas teclas'), group: 'help', value: true },
  ],
  rounds: v => songOf(v).length,
  question: (v, round) => { const { keys, bass } = chordKeys(v, songOf(v)[round % songOf(v).length]); return [bass, ...keys] },
  start: () => [],
  demo: c => {
    const [bass, ...keys] = c.q
    return [{ at: 0.3, i: SINGER, s: { vox: 'bom', m: bass, g: 0.9 } }, ...keys.flatMap((k, j) => [{ at: 0.3 + GAP * (j + 1), ...(c.lit ? { i: k } : {}), s: sung(k) }, { at: 0.3 + GAP * (j + 1), i: SINGER + 1 + j }]), ...chordCues(keys, bass, 0.5 + GAP * (keys.length + 1), c.lit)]
  },
  demoTime: c => 0.5 + GAP * c.q.length + 1.5,
  spots: () => [...Array.from({ length: KEY_COUNT }, (_, k) => k)].sort((a, b) => Number(isBlack(b)) - Number(isBlack(a))).map(k => ({ i: k, ...keyBox(k) })),
  // (s.at: the keys found)
  press: (c, i) => {
    const keys = c.q.slice(1), same = (a: number, b: number) => (a - b) % 12 === 0
    if (c.s.at.some(k => same(k, i))) return 'none'
    if (!keys.some(k => same(k, i))) return 'miss'
    c.s.at.push(i)
    return c.s.at.length === keys.length ? 'done' : 'ok'
  },
  sound: (_, i) => [sung(i)],
  reward: c => chordCues(c.s.at.length ? c.s.at : c.q.slice(1), c.q[0], 0, true),
  rewardTime: () => 1.7,
  finale: c => {
    const song = songOf(c.v), out: Cue[] = []
    for (let n = 0; n < song.length + 1; n++) {
      const { keys, bass } = chordKeys(c.v, song[n % song.length]), at = n * 1.5
      out.push(...chordCues(keys, bass, at, true))
      if (n < song.length) { out.push({ at: at + 0.75, s: { vox: 'bom', m: bass, g: 0.6 } }, { at: at + 1.12, s: { vox: 'bom', m: bass + 7, g: 0.6 } }); for (let b = 0; b < 4; b++) out.push({ at: at + b * 0.375, s: { kit: 'acoustic', row: b % 2 ? 'clap' : 'hat', g: 0.5 } }) }
    }
    return out
  },
  solve: c => { const k = c.q.slice(1).find(key => !c.s.at.some(a => (a - key) % 12 === 0)); return k === undefined ? null : { i: k, x: 0 } },
}
