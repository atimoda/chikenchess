// The Harpejji's board (the scale of lib/pigchicken/instrument-scales.ts, HarpejjiScale): a tapping instrument's
// parallel strings with frets under them. Neighbouring strings are a whole tone apart and each fret a semitone, so
// the board is isomorphic: a chord or a scale has the same shape of cells wherever it starts. Around her the strings
// go out of her shoulder in every direction (on the real instrument they run away from the player): the aim's
// direction picks the string, the lowest pointing down and the others going up clockwise, and its reach the fret,
// one ring each, higher away from her. The lowest string's first fret is the zone's tonic, so another zone moves
// every note and leaves the shapes where they were.
// Pure maths: no sound, no drawing, no combat state. Angles are screen radians (π/2 = down).

export const HARPEJJI_STRINGS_MIN = 8, HARPEJJI_STRINGS_MAX = 24
export const HARPEJJI_FRETS_MIN = 2, HARPEJJI_FRETS_MAX = 8
// 12 strings like the smallest real one (the U12), and the four frets a hand covers without moving
export const HARPEJJI_DEFAULT = { boardStrings: 12, boardFrets: 4 }
// where the first fret starts (fraction of the scale's radius, like the aim's reach): nearer her, it still plays it
export const BOARD_NUT = 0.28
// semitones between two neighbouring strings
export const STRING_STEP = 2
// how far the aim moves across a string (in its slice's half width) before the note starts to bend: a still hand
// stays in tune
export const BEND_DEAD = 0.15

const TAU = Math.PI * 2
const pc = (m: number) => ((m % 12) + 12) % 12
const int = (v: number, lo: number, hi: number, d: number) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d)

export const boardStrings = (v: number) => int(v, HARPEJJI_STRINGS_MIN, HARPEJJI_STRINGS_MAX, HARPEJJI_DEFAULT.boardStrings)
export const boardFrets = (v: number) => int(v, HARPEJJI_FRETS_MIN, HARPEJJI_FRETS_MAX, HARPEJJI_DEFAULT.boardFrets)

/** Semitones from the board's lowest note (first string, first fret) to its highest (last string, last fret). */
export const boardTop = (strings: number, frets: number) => STRING_STEP * (strings - 1) + frets - 1

/** The board's lowest note: the zone's tonic (`root`) placed so the board sits around `centre` (the item's register:
 * C3 for a 12 × 4 board in C around middle C, which then goes up to C♯5). */
export function boardLow(root: number, centre: number, strings: number, frets: number): number {
  const from = Math.round(centre) - Math.round(boardTop(strings, frets) / 2) - 6
  return from + pc(root - from)
}

/** The note of a cell. */
export const boardNote = (low: number, string: number, fret: number) => low + STRING_STEP * string + fret

/** The direction a string points (the middle of its slice): the lowest starts straight down and they go up
 * clockwise, so the seam between the highest and the lowest is at the ground. */
export const stringAngle = (i: number, strings: number) => Math.PI / 2 + ((i + 0.5) * TAU) / strings

/** The string whose slice holds a direction. */
export function stringAt(angle: number, strings: number): number {
  const a = (((angle - Math.PI / 2) % TAU) + TAU) % TAU
  return Math.min(strings - 1, Math.floor((a / TAU) * strings))
}

/** The stretch of the aim's reach a fret's ring covers (`nut`: where the first one starts; the Violão's neck,
 * lib/pigchicken/guitar.ts, has its own). */
export function fretRing(fret: number, frets: number, nut = BOARD_NUT): [number, number] {
  const w = (1 - nut) / frets
  return [nut + fret * w, nut + (fret + 1) * w]
}

/** The fret under a reach: before the first one it is still the first, past the last one the last. */
export function fretAt(reach: number, frets: number, nut = BOARD_NUT): number {
  const r = Number.isFinite(reach) ? reach : 1
  return Math.max(0, Math.min(frets - 1, Math.floor(((r - nut) / (1 - nut)) * frets)))
}

/** An aim with no distance (the keys): the string's lowest fret whose note is in the scale (`inScale` by pitch
 * class); the first fret when none is. Over the strings that is the scale's own path on the board. */
export function openFret(low: number, string: number, frets: number, inScale: (pitchClass: number) => boolean): number {
  for (let f = 0; f < frets; f++) if (inScale(pc(boardNote(low, string, f)))) return f
  return 0
}

// the degrees a chord stacks over its root as it grows: the fifth first (two notes are a power chord), then the
// third, the seventh, the ninth…
const STACK = [0, 4, 2, 6, 8, 10, 12]
// a root outside the key: the major chord's own shape, with the minor seventh (a passing dominant)
const OUTSIDE = [0, 7, 4, 10, 14, 17, 21]

/**
 * The chord of `n` notes on a root, in semitones over it, low to high: thirds stacked inside the key (`steps`: its
 * seven-note scale from `tonic`), so the root's own chord of the key (in C: C on a C, Dm on a D, B° on a B). A root
 * that is not in the key takes the major shape.
 */
export function chordShape(steps: readonly number[], tonic: number, root: number, n: number): number[] {
  const k = steps.length === 7 ? steps.indexOf(pc(root - tonic)) : -1
  const count = Math.max(1, Math.min(STACK.length, Math.round(n)))
  const over = k < 0
    ? OUTSIDE.slice(0, count)
    : STACK.slice(0, count).map(d => steps[(k + d) % 7] + 12 * Math.floor((k + d) / 7) - steps[k])
  return over.sort((a, b) => a - b)
}

/** A chord's notes kept on the board: one over its top comes down by octaves (an inversion); no note twice. */
export function fitBoard(notes: readonly number[], low: number, strings: number, frets: number): number[] {
  const top = low + boardTop(strings, frets)
  const out: number[] = []
  for (let m of notes) {
    while (m > top) m -= 12
    if (m >= low && !out.includes(m)) out.push(m)
  }
  return out
}

/** The cell that plays `midi` nearest to a cell (the fewest frets away, then the fewest strings): where a chord's
 * note falls under the hand. null: the board has no such note. */
export function cellNear(midi: number, low: number, string: number, fret: number, strings: number, frets: number): { string: number; fret: number } | null {
  let best: { string: number; fret: number } | null = null, score = Infinity
  for (let f = 0; f < frets; f++) {
    const over = midi - low - f
    if (over < 0 || over % STRING_STEP) continue
    const s = over / STRING_STEP
    if (s >= strings) continue
    // (a tie goes to the fret farther from her: the shapes as they are taught)
    const d = Math.abs(f - fret) * 100 + Math.abs(s - string) - (f > fret ? 0.5 : 0)
    if (d < score) { score = d; best = { string: s, fret: f } }
  }
  return best
}

/**
 * The bend of a held note, 0 to 1 of the item's Slide máximo: a string pushed sideways only goes up, whichever side.
 * `a0`: the aim's direction when the note began; `a`: now; `half`: half a string's slice (radians). Nothing inside
 * BEND_DEAD, then straight up to the whole bend half a slice away.
 */
export function sideBend(a0: number, a: number, half: number, dead = BEND_DEAD): number {
  if (!(half > 0) || !Number.isFinite(a0) || !Number.isFinite(a)) return 0
  let d = Math.abs(a - a0) % TAU
  if (d > Math.PI) d = TAU - d
  const u = d / half
  return u <= dead ? 0 : Math.min(1, (u - dead) / (1 - dead))
}
