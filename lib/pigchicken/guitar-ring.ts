// The Violão horizontal (GuitarRingScale of lib/pigchicken/instrument-scales.ts): the same neck as the Violão's
// (lib/pigchicken/guitar.ts), bent round her: each string is a ring, the lowest one the outermost and the highest the
// nearest to her, and the frets go round clockwise from straight down (the nut), over her head, back to it. The aim's
// reach picks the string and its direction the fret. What sounds is a chord on the fret aimed at (its root), of the
// kind her stance asks for (ItemDef.chordType, "Acorde"), laid along that same string: each note as many frets from the
// root as it has semitones over it (a major one: 4 and 3 more). One note a crotchet, or all at once when she runs; each
// cell flashes as its note sounds.
// Pure maths: no sound, no drawing, no combat state. Angles are screen radians (π/2 = down).
import { msg } from '../i18n'
import { intervalSemis } from './chord-intervals'
import type { Stance } from './stance-dynamics'

const TAU = Math.PI * 2
/** Where the nearest string starts (fraction of the scale's radius, like the aim's reach): nearer her still plays it. */
export const RING_HOLE = 0.25
/** The fret (0 the open string) a direction is on, with how far round it is (fractional, in frets). */
export function ringFretPos(angle: number, frets: number): number {
  const turn = (angle - Math.PI / 2) / TAU
  return Math.min(frets - 1e-9, (turn - Math.floor(turn)) * frets)
}
/** The directions a fret covers (radians, a0 < a1, clockwise on the screen). */
export const ringFretEdges = (fret: number, frets: number): [number, number] => [Math.PI / 2 + (fret * TAU) / frets, Math.PI / 2 + ((fret + 1) * TAU) / frets]
/** Where a reach is across the strings, in strings from the lowest (0 at the edge … `strings` at the hole). */
export function ringAcross(reach: number, strings: number): number {
  const r = Number.isFinite(reach) ? Math.max(RING_HOLE, Math.min(1, reach)) : 1
  return ((1 - r) / (1 - RING_HOLE)) * strings
}
export const ringString = (reach: number, strings: number) => Math.min(strings - 1, Math.floor(ringAcross(reach, strings)))
/** The stretch of reach a string's ring covers. */
export const ringStringEdges = (string: number, strings: number): [number, number] => {
  const w = (1 - RING_HOLE) / strings
  return [1 - (string + 1) * w, 1 - string * w]
}

/** A kind of chord: its name in the panels, what follows the root's letter (cifra) and its notes over the root in the
 * order they are played: `notes` in semitones and `steps` in the Clavemusicum's 31 to the octave (null: the zone's key
 * says them). `fine`: a chord only the 31 notes have; elsewhere it is its nearest semitones. */
export type ChordType = { label: string; suffix: string; notes: readonly number[] | null; steps: readonly number[] | null; fine?: boolean }
// (saved by number: a new one goes at the end)
export const CHORD_TYPES: readonly ChordType[] = [
  { label: msg('Uma nota'), suffix: '', notes: [0], steps: [0] },
  { label: msg('Do tom'), suffix: '', notes: null, steps: null },
  { label: msg('Maior'), suffix: '', notes: [0, 4, 7], steps: [0, 10, 18] },
  { label: msg('Menor'), suffix: 'm', notes: [0, 3, 7], steps: [0, 8, 18] },
  { label: msg('Diminuto'), suffix: '°', notes: [0, 3, 6, 9], steps: [0, 8, 16, 23] },
  { label: msg('Aumentado'), suffix: '+', notes: [0, 4, 8], steps: [0, 10, 20] },
  { label: msg('Só a quinta'), suffix: '5', notes: [0, 7], steps: [0, 18] },
  { label: 'Sus2', suffix: 'sus2', notes: [0, 2, 7], steps: [0, 5, 18] },
  { label: 'Sus4', suffix: 'sus4', notes: [0, 5, 7], steps: [0, 13, 18] },
  { label: '6/9', suffix: '6/9', notes: [0, 4, 7, 9, 14], steps: [0, 10, 18, 23, 36] },
  { label: msg('Com sétima (7)'), suffix: '7', notes: [0, 4, 7, 10], steps: [0, 10, 18, 26] },
  { label: msg('Com sétima maior (7M)'), suffix: '7M', notes: [0, 4, 7, 11], steps: [0, 10, 18, 28] },
  { label: msg('Menor com sétima (m7)'), suffix: 'm7', notes: [0, 3, 7, 10], steps: [0, 8, 18, 26] },
  { label: msg('Meio-diminuto (ø)'), suffix: 'ø', notes: [0, 3, 6, 10], steps: [0, 8, 16, 26] },
  { label: msg('Com nona (add9)'), suffix: 'add9', notes: [0, 4, 7, 14], steps: [0, 10, 18, 36] },
  // the Clavemusicum's own (docs/mechanics/patio/clavemusicum.md)
  { label: msg('Sétima harmônica (7h)'), suffix: '7h', notes: [0, 4, 7, 10], steps: [0, 10, 18, 25], fine: true },
  { label: msg('Nona harmônica (9h)'), suffix: '9h', notes: [0, 4, 7, 10, 14], steps: [0, 10, 18, 25, 36], fine: true },
  { label: msg('Seis harmônicos (11h)'), suffix: '11h', notes: [0, 4, 7, 10, 14, 17], steps: [0, 10, 18, 25, 36, 45], fine: true },
  { label: msg('Submenor (m↓)'), suffix: 'm↓', notes: [0, 3, 7], steps: [0, 7, 18], fine: true },
  { label: msg('Submenor com sétima (m7↓)'), suffix: 'm7↓', notes: [0, 3, 7, 10], steps: [0, 7, 18, 25], fine: true },
  { label: msg('Neutro (n)'), suffix: 'n', notes: [0, 3, 7], steps: [0, 9, 18], fine: true },
  { label: msg('Neutro com sétima (n7)'), suffix: 'n7', notes: [0, 3, 7, 10], steps: [0, 9, 18, 27], fine: true },
  { label: msg('Supermaior (↑)'), suffix: '↑', notes: [0, 4, 7], steps: [0, 11, 18], fine: true },
  { label: msg('Diminuto suave (°7h)'), suffix: '°7h', notes: [0, 3, 6], steps: [0, 8, 15], fine: true },
  { label: msg('Diminuto de 31 (°31)'), suffix: '°31', notes: [0, 3, 6, 9], steps: [0, 7, 14, 21], fine: true },
]
export const CHORD = { one: 0, key: 1, major: 2, minor: 3, dim: 4, aug: 5, fifth: 6, sus2: 7, sus4: 8, sixNine: 9, seven: 10, majorSeven: 11, minorSeven: 12, halfDim: 13, add9: 14, sevenH: 15, nineH: 16, elevenH: 17, subminor: 18, subminorSeven: 19, neutral: 20, neutralSeven: 21, supermajor: 22, softDim: 23, dim31: 24 } as const
/** The kinds a panel offers: the 31-note ones only on the Clavemusicum (`fine`), or when it is the one chosen (`now`). */
export const chordChoices = (fine: boolean, now?: number) => CHORD_TYPES.flatMap((c, i) => (fine || !c.fine || i === now ? [{ value: i, label: c.label }] : []))
export const chordTypeAt = (i: number | undefined): ChordType => CHORD_TYPES[Number.isFinite(i) ? Math.max(0, Math.min(CHORD_TYPES.length - 1, Math.round(i!))) : 0]
/** How many notes a kind of chord has. */
export const chordSize = (i: number | undefined) => chordTypeAt(i).notes?.length ?? 3
/** A chord's notes in semitones over its root (`steps`: the key's seven-note scale from `tonic`, for the key's own). */
export const chordNotesOf = (i: number | undefined, steps: readonly number[], tonic: number, root: number): number[] =>
  [...(chordTypeAt(i).notes ?? [0, ...[2, 4].map(k => intervalSemis(steps, tonic, root, k))])]
/** What follows the root's letter in the chord's name (the key's own: by its third and its fifth). */
export function chordSuffix(i: number | undefined, notes: readonly number[]): string {
  const c = chordTypeAt(i)
  if (c.notes) return c.suffix
  return notes[2] === 6 ? '°' : notes[1] === 3 ? 'm' : ''
}

/** The stances that play the chord all at once (Correr held does it in any other). */
export const RING_STRUMS: readonly Stance[] = ['run', 'crouchRun', 'slide']
/** The notes of a chord played at once fly this many degrees apart for each fret between them. */
export const RING_FAN = 3
/** Running, a chord the aim was dragged into is brushed across the strings: the seconds between one note and the next. */
export const RING_BRUSH = 0.022
/** Which way a drag from one cell to another (`o<string>:<fret>`) brushes them: 1 low to high (toward her, or clockwise
 * along a string), -1 high to low (away from her, or the other way round), 0 neither. */
export function ringBrush(from: string, to: string, frets: number): -1 | 0 | 1 {
  const a = /^o(\d+):(\d+)$/.exec(from), b = /^o(\d+):(\d+)$/.exec(to)
  if (!a || !b) return 0
  const strings = Math.sign(+b[1] - +a[1])
  if (strings) return strings as -1 | 1
  const round = (((+b[2] - +a[2]) % frets) + frets) % frets
  return round === 0 ? 0 : round <= frets / 2 ? 1 : -1
}
/** How long a cell stays lit after its note sounds (s). */
export const RING_FLASH = 0.45
/** A note that sounded (or, with a negative age, is still to sound) on a cell of the ring. */
export type RingFlash = { cell: number; age: number }
/** The numbers of an instrument the ring does not use: the chord says how many notes, which and when. */
export const RING_UNUSED: readonly string[] = ['pellets', 'int2', 'int3', 'int4', 'noteFan', 'strum', 'pick']
/** An instrument as the ring plays it: as many notes as its chord has, a crotchet apart and each one right where she
 * aims, or (`together`) all at once in a fan, as far from each other as their frets. */
export function ringItem<T extends { chordType: number }>(d: T, together: boolean): T {
  const n = chordSize(d.chordType), wide = Math.max(...(chordTypeAt(d.chordType).notes ?? [7]))
  return {
    ...d, pellets: n, int2: 0, int3: 0, int4: 0, drone: false, strum: 0, pick: together ? 0 : 1, noteFan: together && n > 1 ? (RING_FAN * wide) / (n - 1) : 0,
    spreadBase: 0, spreadShot: 0, spreadMax: 0, spreadMove: 0, spreadAir: 0,
  }
}
