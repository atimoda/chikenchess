// The song of the Fábrica de mostarda, one voice for each machine: an original piece for eight machines in the spirit
// of the first electronic bands of Düsseldorf (a straight motorik beat, an octave bass, a staccato flute), eight bars
// round, E dorian. Every part is written here; none quotes a record.
import type { MachineId } from './factory-building'
import type { Drum, VoiceId } from './synth'

/** beat: from the start of the eight bars; midi 0: a drum. */
export type ScoreNote = { beat: number; dur: number; midi: number; vel: number; voice: VoiceId | Drum }
export const FACTORY_BARS = 8, FACTORY_BPM = 118
/** The bass note of each bar: E for four bars, G for two, A for two (the zone's chords follow it). */
const ROOTS = [40, 40, 40, 40, 43, 43, 45, 45]
const CHORDS = [[52, 59, 62], [52, 59, 62], [52, 57, 62], [52, 59, 64], [55, 59, 62], [55, 59, 64], [57, 61, 64], [57, 61, 66]]
const E = 0.5, S = 0.25

const bars = (f: (bar: number) => ScoreNote[]): ScoreNote[] => Array.from({ length: FACTORY_BARS }, (_, b) => f(b).map(n => ({ ...n, beat: n.beat + b * 4 }))).flat()
const drum = (voice: Drum, beat: number, vel: number): ScoreNote => ({ beat, dur: S, midi: 0, vel, voice })
/** One line a bar: the steps of a grid, a number (semitones over the base), `-` (goes on) or `.` (rest). */
function line(text: string, step: number, base: number, voice: VoiceId, vel: number, short = 1): ScoreNote[] {
  const out: ScoreNote[] = []
  text.split('|').forEach((bar, b) => bar.trim().split(/\s+/).forEach((c, i) => {
    if (c === '.') return
    if (c === '-') { const last = out[out.length - 1]; if (last) last.dur += step; return }
    out.push({ beat: b * 4 + i * step, dur: step * short, midi: base + Number(c), vel: vel * (i % 4 === 0 ? 1 : 0.82), voice })
  }))
  return out
}

const PARTS: Record<MachineId, ScoreNote[]> = {
  // the kick on every eighth but the snare's, the one of the bar a little stronger: it never fills, it only goes on
  press: bars(() => [[0, 0.9], [0.5, 0.55], [1.5, 0.6], [2, 0.8], [2.5, 0.55], [3.5, 0.6]].map(([b, v]) => drum('kick', b, v))),
  stamp: bars(b => [drum('snare', 1, 0.6), drum('snare', 3, 0.66), ...(b % 4 === 3 ? [drum('snare', 3.75, 0.3)] : [])]),
  valve: bars(() => Array.from({ length: 8 }, (_, i) => drum(i === 1 || i === 5 ? 'openHat' : 'hat', i * E, i % 2 ? 0.3 : 0.42))),
  rollers: bars(b => [0, null, 0, 12, null, 0, ROOTS[b] === 43 ? 9 : 10, 12].flatMap((n, i): ScoreNote[] => n === null ? [] : [{ beat: i * E, dur: E * 0.7, midi: ROOTS[b] + n, vel: i ? 0.62 : 0.78, voice: 'bass' }])),
  clock: bars(b => [{ beat: 2, dur: 0.5, midi: 88, vel: 0.34, voice: 'bells' }, ...(b % 2 ? [{ beat: 3.5, dur: 0.3, midi: 83, vel: 0.24, voice: 'bells' } as ScoreNote] : [])]),
  // three notes going round over four: the pattern falls on another place of each beat
  lamps: bars(b => Array.from({ length: 16 }, (_, i): ScoreNote => { const c = CHORDS[b]; return { beat: i * S, dur: S * 0.6, midi: c[(i + b * 16) % 3] + 24, vel: i % 6 === 0 ? 0.3 : 0.19, voice: 'chip' } })),
  compressor: bars(b => CHORDS[b].map((midi, i): ScoreNote => ({ beat: 0, dur: b % 2 ? 3.2 : 4, midi: midi + 12, vel: 0.3 - i * 0.03, voice: 'keys' }))),
  // short breaths, all tongue: a call that climbs a step late, its answer, then the same thing lifted by the chords
  whistle: line([
    '7 . 7 . 10 . 7 .', '. 5 . 7 . 3 0 .', '7 . 7 . 10 . 12 .', '. 14 . 12 10 - . 7',
    '10 . 10 . 14 . 10 .', '. 7 . 10 . 7 3 .', '9 . 9 . 12 . 14 .', '. 17 . 14 12 9 - .',
  ].join('|'), E, 64, 'flute', 0.62, 0.42),
}
export const factoryPart = (id: MachineId): readonly ScoreNote[] => PARTS[id]
/** What a machine that is not in time yet says when its mouth opens: the first sound of its voice, alone. */
export const machineCall = (id: MachineId): ScoreNote => PARTS[id][0]
/** The notes of a machine's part between two points of the song (beats, open at the start). */
export function partBetween(id: MachineId, from: number, to: number): { note: ScoreNote; at: number }[] {
  const span = FACTORY_BARS * 4, out: { note: ScoreNote; at: number }[] = []
  for (let r = Math.floor(from / span); r <= Math.floor(to / span); r++) for (const note of PARTS[id]) { const at = r * span + note.beat; if (at > from && at <= to) out.push({ note, at }) }
  return out
}
