// The Clavemusicum's keyboard (ClaveScale of lib/pigchicken/instrument-scales.ts): the keys of Vito Trasuntino's
// Clavemusicum Omnitonum (Venice, 1606), 31 to the octave, bent round her. Two octaves and a last C start straight down
// and go up clockwise. As on the original, the seven white keys are whole near her and narrow farther out, where the
// split black keys stand between them in up to four tiers, one behind the other: the aim's direction and reach pick a key.
// The 31 notes are equal steps (2^(1/31), about 39 hundredths of a semitone): a semitone is two or three of them, so
// there are notes between the piano's. The zone's tonic is in tune with the rest of the game and the others are counted
// from it, so a chord sounds the same on any of them.
// What a key plays in each stance, its chord (ItemDef.chordType, "Acorde") and how it is spread in time are the Violão
// horizontal's (lib/pigchicken/guitar-ring.ts).
// Pure maths: no sound, no drawing, no combat state. Angles are screen radians (π/2 = down), reach a fraction of the
// scale's radius.
import { msg } from '../i18n'

const TAU = Math.PI * 2
/** Notes in an octave. */
export const CLAVE_NOTES = 31
/** Semitones in one of its steps. */
export const CLAVE_STEP = 12 / CLAVE_NOTES
/** The keys: two octaves and the C over them (0 the lowest C). */
export const CLAVE_KEYS = 2 * CLAVE_NOTES + 1
/** Each note's name from C up, as on Vicentino's keyboards: a dot over the letter is one step up. */
export const CLAVE_NAMES: readonly string[] = 'C Ċ C♯ D♭ Ḋ♭ D Ḋ D♯ E♭ Ė♭ E Ė E♯ F Ḟ F♯ G♭ Ġ♭ G Ġ G♯ A♭ Ȧ♭ A Ȧ A♯ B♭ Ḃ♭ B Ḃ B♯'.split(' ')
// the step of each of the piano's twelve notes, spelled as the scales' LETTERS (C C♯ D E♭ E F F♯ G A♭ A B♭ B)
const PC_STEP = [0, 2, 5, 8, 10, 13, 15, 18, 21, 23, 26, 28]
// the steps of each semitone over a chord's or a scale's root (♭2 2 ♭3 3 4 ♯4 5 ♭6 6 ♭7 7)
const SEMI_STEP = [0, 3, 5, 8, 10, 13, 15, 18, 21, 23, 26, 28]
const mod = (n: number, m: number) => ((n % m) + m) % m

/** Some semitones over a root in steps: the ones of a scale or a chord. The sixth is an augmented fourth beside a fifth
 * (F♯ over C) and a diminished fifth without one (G♭). */
export function claveSteps(semis: readonly number[]): number[] {
  const fifth = semis.some(s => mod(s, 12) === 7)
  return semis.map(s => Math.floor(s / 12) * CLAVE_NOTES + (mod(s, 12) === 6 && !fifth ? 16 : SEMI_STEP[mod(s, 12)]))
}

// ---------- the tuning ----------
/** The MIDI note (fractional) of key `k` with the lowest C at `low` and the zone's tonic `root`. */
export function claveMidi(k: number, low: number, root: number) {
  const pc = mod(root, 12)
  return low + pc + (k - PC_STEP[pc]) * CLAVE_STEP
}
/** The key nearest a note (it may be past the last one). */
export function claveKeyOf(midi: number, low: number, root: number) {
  const pc = mod(root, 12)
  return Math.round((midi - low - pc) / CLAVE_STEP) + PC_STEP[pc]
}
/** The notes of a scale on the tonic, as places in the octave (0..30, C = 0). */
export const claveOwn = (steps: readonly number[], root: number) => new Set(claveSteps(steps).map(s => mod(PC_STEP[mod(root, 12)] + s, CLAVE_NOTES)))
export const claveName = (k: number) => CLAVE_NAMES[mod(k, CLAVE_NOTES)]
/** Where a note past the last key shows: on the same letter, an octave down (its sound is not moved). */
export function claveShown(k: number) {
  while (k >= CLAVE_KEYS) k -= CLAVE_NOTES
  while (k < 0) k += CLAVE_NOTES
  return k
}

// ---------- the ring ----------
/** Where the keys start: nearer her still plays them. */
export const CLAVE_HOLE = 0.25
/** Up to here only the white keys, whole; from here on the black ones stand between them. */
export const CLAVE_FRONT = 0.52
// how much of the turn the keys take, in steps: two octaves, the last C and the room between it and the first
const TURN = 66, PAD = 2
// each white key: its note and where it starts and ends, in steps from C
const WHITES: readonly (readonly [number, number, number])[] = [[0, -1.5, 2.5], [5, 2.5, 7.5], [10, 7.5, 11.5], [13, 11.5, 15.5], [18, 15.5, 20.5], [23, 20.5, 25.5], [28, 25.5, 29.5]]
// each column of black keys: its middle, half its width and its notes, from the nearest to her out
const BLACKS: readonly { at: number; half: number; notes: readonly number[] }[] = [
  { at: 2.5, half: 1.45, notes: [2, 3, 1, 4] }, { at: 7.5, half: 1.45, notes: [8, 7, 6, 9] }, { at: 11.5, half: 1, notes: [12, 11] },
  { at: 15.5, half: 1.45, notes: [15, 16, 14, 17] }, { at: 20.5, half: 1.45, notes: [20, 21, 19, 22] }, { at: 25.5, half: 1.45, notes: [26, 25, 24, 27] },
  { at: 29.5, half: 1, notes: [30, 29] },
]
const angleOf = (s: number) => Math.PI / 2 + ((s + PAD) / TURN) * TAU
/** A key's shape: from r0 to r1 between the directions a0 and a1 (clockwise); a white one is that near her and, past
 * CLAVE_FRONT, only from b0 to b1 (between the columns beside it). `tier`: a black key's, 0 the nearest to her … 3. */
export type ClaveShape = { k: number; white: boolean; tier: number; a0: number; a1: number; r0: number; r1: number; b0: number; b1: number; angle: number; reach: number }
export const CLAVE_SHAPES: readonly ClaveShape[] = (() => {
  const out: ClaveShape[] = []
  const half = (edge: number) => BLACKS.find(b => b.at === mod(edge, CLAVE_NOTES))?.half ?? 0
  for (let o = 0; o <= 2; o++) for (const [s, from, to] of WHITES) {
    if (o === 2 && s > 0) break
    const k = s + o * CLAVE_NOTES
    const l = k === 0 ? -PAD : from + o * CLAVE_NOTES, r = o === 2 ? TURN - PAD : to + o * CLAVE_NOTES
    out.push({ k, white: true, tier: -1, a0: angleOf(l), a1: angleOf(r), r0: CLAVE_HOLE, r1: 1, b0: angleOf(l + (k === 0 ? 0 : half(l))), b1: angleOf(r - (o === 2 ? 0 : half(r))), angle: angleOf(k), reach: (CLAVE_HOLE + CLAVE_FRONT) / 2 })
  }
  for (let o = 0; o < 2; o++) for (const b of BLACKS) b.notes.forEach((s, i) => {
    const n = b.notes.length, w = (1 - CLAVE_FRONT) / n, r0 = CLAVE_FRONT + i * w, at = b.at + o * CLAVE_NOTES, a0 = angleOf(at - b.half), a1 = angleOf(at + b.half)
    out.push({ k: s + o * CLAVE_NOTES, white: false, tier: n === 2 ? i * 2 : i, a0, a1, r0, r1: r0 + w, b0: a0, b1: a1, angle: angleOf(at), reach: r0 + w / 2 })
  })
  return out.sort((a, b) => a.k - b.k)
})()

/** How far round a direction is, in steps from the lowest C (−2 … 64). */
export function clavePos(angle: number) {
  const turn = (angle - Math.PI / 2) / TAU
  return (turn - Math.floor(turn)) * TURN - PAD
}
/** The key under the aim; with no distance (`free`: the keys, a stick at rest) a white one. */
export function claveTouch(angle: number, reach: number, free = false): number {
  const s = clavePos(angle), r = Number.isFinite(reach) ? Math.min(1 - 1e-9, Math.max(0, reach)) : 1 - 1e-9
  if (!free && r >= CLAVE_FRONT) for (let o = 0; o < 2; o++) for (const b of BLACKS) {
    if (Math.abs(s - b.at - o * CLAVE_NOTES) >= b.half) continue
    return b.notes[Math.floor(((r - CLAVE_FRONT) / (1 - CLAVE_FRONT)) * b.notes.length)] + o * CLAVE_NOTES
  }
  for (let o = 0; o < 2; o++) for (const [k, from, to] of WHITES) if (s >= (k === 0 && o === 0 ? -PAD : from + o * CLAVE_NOTES) && s < to + o * CLAVE_NOTES) return k + o * CLAVE_NOTES
  return CLAVE_KEYS - 1
}
/** The stretch of reach a key covers in the aim's direction. */
export function claveBand(k: number, angle: number): [number, number] {
  const c = CLAVE_SHAPES[k]
  if (!c.white) return [c.r0, c.r1]
  const s = clavePos(angle), under = BLACKS.some(b => Math.abs(mod(s, CLAVE_NOTES) - b.at) < b.half) && s < 2 * CLAVE_NOTES - 0.5 && s > 0
  return under ? [0, CLAVE_FRONT] : [0, 1]
}
/** Which way a drag from one key to another (`k<key>`) brushes a chord: 1 up the keyboard, -1 down, 0 neither. */
export function claveBrush(from: string, to: string): -1 | 0 | 1 {
  const a = /^k(\d+)$/.exec(from), b = /^k(\d+)$/.exec(to)
  return a && b ? (Math.sign(+b[1] - +a[1]) as -1 | 0 | 1) : 0
}

// ---------- the registers ----------
/** Its three registers, an octave apart (Olhar pra cima goes to the next one): the lowest key C2, C3 or C4. */
export const CLAVE_REGISTERS = [0, 1, -1] as const
/** How long a register's name shows once chosen (s). */
export const REGISTER_SAID = 0.9
export const REGISTER_NAMES: Record<number, string> = { [-1]: msg('Registro grave'), 0: msg('Registro médio'), 1: msg('Registro agudo') }
/** The register after this one. */
export const nextRegister = (r: number) => CLAVE_REGISTERS[(CLAVE_REGISTERS.indexOf(r as 0) + 1) % CLAVE_REGISTERS.length]
