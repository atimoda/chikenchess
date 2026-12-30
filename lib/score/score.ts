// Partituras: a written piece, one part per instrument, and how it is performed. Pure (no sound): a part's sound is in
// lib/score/instruments.ts, the scheduler in lib/score/player.ts, who plays what in lib/score/performers.ts and the
// pieces in data/scores/*.json (written by scripts/score-from-midi.cjs from a MIDI file and a recipe of what a MIDI
// does not say). docs/mechanics/scores.md.
import type { ScoreInstrumentId } from './instruments'

// beats are quarter notes from the start of the piece. A note: [beat, length in beats, MIDI]
export type ScoreNote = [number, number, number]
// a trill sign over a note that starts at `beat`: 'prall' is the short one (upper, note, upper, then the note), 'trill'
// goes on through most of the note; `upper` the note above it
export type ScoreTrill = [beat: number, midi: number, upper: number, kind: 'prall' | 'trill']
export type ScorePart = {
  id: string
  instrument: ScoreInstrumentId
  notes: ScoreNote[]
  // the beats whose chord is rolled, from its lowest note up
  rolls?: number[]
  trills?: ScoreTrill[]
  // [beat, 0..1]: how loud, a straight line between two marks (none: DEFAULT_VEL)
  dynamics?: [number, number][]
}
export type Score = {
  id: string
  workId: import('./catalog').WorkId
  title: string
  composer: string
  // where the notes come from, and their terms
  source: string
  // beats in a bar
  meter: number
  // the length in beats
  beats: number
  // [beat, quarter notes a minute], a straight line between two marks; constant before the first and after the last
  tempo: [number, number][]
  parts: ScorePart[]
}

/** One note as it sounds: seconds from the start, the part it belongs to. */
export type PlayedNote = { written: ScoreNote; part: string; at: number; dur: number; midi: number; vel: number }
export type Performance = { seconds: number; notes: PlayedNote[] }

export const DEFAULT_VEL = 0.7
// a rolled chord: seconds between two of its notes, and the most the whole roll takes; a trill's notes (seconds each)
// and the share of a long trill's note spent on it
export const ROLL_STEP = 0.045, ROLL_MAX = 0.24, TRILL_STEP = 0.085, TRILL_SHARE = 0.6
// a key played again while it is down goes up this long before (seconds)
export const REPEAT_GAP = 0.05

const along = (marks: [number, number][], beat: number) => {
  if (beat <= marks[0][0]) return marks[0][1]
  for (let i = 1; i < marks.length; i++) {
    const [b1, v1] = marks[i], [b0, v0] = marks[i - 1]
    if (beat < b1) return v0 + (v1 - v0) * (beat - b0) / (b1 - b0)
  }
  return marks[marks.length - 1][1]
}

/** Seconds from the start of the piece to a beat. */
export function secondsAt(score: Pick<Score, 'tempo'>, beat: number): number {
  const marks = score.tempo
  let t = 0, from = 0, bpm = marks[0][1]
  const span = (beats: number, a: number, b: number) => 60 * beats * (Math.abs(a - b) < 1e-9 ? 1 / a : Math.log(b / a) / (b - a))
  for (const [b, v] of marks) {
    if (b >= beat) return t + span(beat - from, bpm, along(marks, beat))
    t += span(b - from, bpm, v)
    from = b; bpm = v
  }
  return t + 60 * (beat - from) / bpm
}

/** The piece as it is played: rolls, trills, tempo and dynamics turned into notes in seconds, in order. */
export function perform(score: Score): Performance {
  const at = (beat: number) => secondsAt(score, beat), out: PlayedNote[] = []
  for (const part of score.parts) {
    const rolls = new Set(part.rolls), late = new Map<ScoreNote, number>()
    for (const beat of rolls) {
      const chord = part.notes.filter(n => n[0] === beat).sort((a, b) => a[2] - b[2])
      const step = Math.min(ROLL_STEP, ROLL_MAX / Math.max(1, chord.length - 1))
      chord.forEach((n, i) => late.set(n, i * step))
    }
    const notes: PlayedNote[] = []
    for (const n of part.notes) {
      const [beat, beats, midi] = n
      const start = at(beat) + (late.get(n) ?? 0), end = at(beat + beats)
      const vel = part.dynamics?.length ? along(part.dynamics, beat) : DEFAULT_VEL
      const put = (from: number, to: number, m: number) => { if (to - from > 0.01) notes.push({ written: n, part: part.id, at: from, dur: to - from, midi: m, vel }) }
      const trill = part.trills?.find(t => t[0] === beat && t[1] === midi)
      if (!trill) { put(start, end, midi); continue }
      // an even number of notes, so the last of them is the upper one and it settles on the note itself
      const room = Math.floor((end - start) * (trill[3] === 'trill' ? TRILL_SHARE : 0.8) / TRILL_STEP / 2) * 2
      const shakes = trill[3] === 'trill' ? Math.max(2, room) : Math.min(4, Math.max(2, room))
      for (let i = 0; i < shakes - 1; i++) put(start + i * TRILL_STEP, start + (i + 1) * TRILL_STEP, i % 2 ? midi : trill[2])
      put(start + (shakes - 1) * TRILL_STEP, end, midi)
    }
    // one key is one sound: pressed again it goes up first, and two voices on it at once are one note
    const byKey = new Map<number, PlayedNote[]>()
    for (const n of notes.sort((a, b) => a.at - b.at)) {
      const list = byKey.get(n.midi) ?? []; byKey.set(n.midi, list)
      const last = list[list.length - 1]
      if (last && n.at < last.at + REPEAT_GAP) { last.dur = Math.max(last.dur, n.at + n.dur - last.at); continue }
      if (last && last.at + last.dur > n.at - REPEAT_GAP) last.dur = Math.max(0.03, n.at - REPEAT_GAP - last.at)
      list.push(n)
    }
    for (const list of byKey.values()) out.push(...list)
  }
  out.sort((a, b) => a.at - b.at || a.midi - b.midi)
  return { seconds: at(score.beats), notes: out }
}

/** What is wrong with a score file (empty: nothing). `known`: the instruments there are. */
export function scoreProblems(score: Score, known: readonly string[]): string[] {
  const bad: string[] = []
  if (!score.tempo.length || score.tempo.some(([, v], i) => !(v > 0) || (i > 0 && score.tempo[i][0] <= score.tempo[i - 1][0]))) bad.push('tempo')
  if (new Set(score.parts.map(p => p.id)).size !== score.parts.length) bad.push('two parts with one id')
  for (const p of score.parts) {
    if (!known.includes(p.instrument)) bad.push(`${p.id}: no instrument ${p.instrument}`)
    for (const [b, d, m] of p.notes) if (!(b >= 0) || !(d > 0) || b + d > score.beats + 1e-6 || !Number.isInteger(m) || m < 0 || m > 127) bad.push(`${p.id}: note ${b} ${d} ${m}`)
    for (const b of p.rolls ?? []) if (p.notes.filter(n => n[0] === b).length < 2) bad.push(`${p.id}: no chord to roll at ${b}`)
    for (const [b, m] of p.trills ?? []) if (!p.notes.some(n => n[0] === b && n[2] === m)) bad.push(`${p.id}: no note ${m} to trill at ${b}`)
  }
  return bad
}
