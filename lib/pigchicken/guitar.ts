// The Violão's neck (the scale of lib/pigchicken/instrument-scales.ts, GuitarScale): its strings (six by default, four
// to eight: Cordas), each one a small fan on each side of her (how high the aim points picks the string; on her right
// the lowest points down and the highest up, on her left the other way round, the lowest up), cut in frets by the
// aim's reach (the first is the open string; higher away from her). With the item's Notas cromáticas on it is a real
// neck: a semitone a fret, the strings on the real notes of the Afinação (the standard one E2 A2 D3 G3 B3 E4 with
// the Violão's own Registro), whatever the zone. With them off, the frets walk the zone's own scale, a degree each,
// so every fret is in key; going from a string to the next goes up the interval the real strings have between them,
// counted in degrees of the zone's scale (a fourth is 3 degrees of a seven-note scale, a major third 2), and each
// tuning's own tonic (the low E of the standard one, the D of Drop D, the G of Open G) is the zone's tonic.
// Several notes at once are a chord as a guitar voices it from the fret aimed at: root, fifth, octave, tenth.
// Pure maths: no sound, no drawing, no combat state. Angles are screen radians (π/2 = down).
import { msg } from '../i18n'

export const GUITAR_STRINGS = 6
// a bass's strings (the scales Baixo vertical and Baixo horizontal)
export const BASS_STRINGS = 4, BASS_STRINGS_MAX = 6
export const GUITAR_STRINGS_MIN = 4, GUITAR_STRINGS_MAX = 8
export const GUITAR_FRETS_MIN = 4, GUITAR_FRETS_MAX = 19
// six strings of twelve frets: the open string and eleven frets (an octave with the next string's)
export const GUITAR_DEFAULT = { guitarFrets: 12, guitarStrings: GUITAR_STRINGS }
// where the first rung starts (fraction of the scale's radius, like the aim's reach): nearer her, it still plays it
export const GUITAR_NUT = 0.16

/**
 * A tuning. `open`: each string's note, low to high, in semitones over the standard tuning's lowest string (its low
 * E); `tonic`: the note the tuning is in, on the same ruler (it is the zone's tonic). `notes`: the real strings.
 */
export type GuitarTuning = { id: string; label: string; notes: string; open: readonly number[]; tonic: number }
// the standard one first, then the alternate tunings played most. Tunings that only move every string by the same
// amount (half a step down, D standard, Drop C) are not here: the tonic follows the zone, so they would sound alike;
// for the same reason Open E is Open D's entry and Open A is Open G's
export const GUITAR_TUNINGS: readonly GuitarTuning[] = [
  { id: 'standard', label: msg('Padrão'), notes: 'E A D G B E', open: [0, 5, 10, 15, 19, 24], tonic: 0 },
  { id: 'dropD', label: 'Drop D', notes: 'D A D G B E', open: [-2, 5, 10, 15, 19, 24], tonic: -2 },
  { id: 'doubleDropD', label: 'Double drop D', notes: 'D A D G B D', open: [-2, 5, 10, 15, 19, 22], tonic: -2 },
  { id: 'dadgad', label: 'DADGAD', notes: 'D A D G A D', open: [-2, 5, 10, 15, 17, 22], tonic: -2 },
  { id: 'openD', label: 'Open D / Open E', notes: 'D A D F♯ A D', open: [-2, 5, 10, 14, 17, 22], tonic: -2 },
  { id: 'openG', label: 'Open G / Open A', notes: 'D G D G B D', open: [-2, 3, 10, 15, 19, 22], tonic: 3 },
  { id: 'openC', label: 'Open C', notes: 'C G C G C E', open: [-4, 3, 8, 15, 20, 24], tonic: -4 },
  { id: 'fourths', label: msg('Quartas'), notes: 'E A D G C F', open: [0, 5, 10, 15, 20, 25], tonic: 0 },
]
/** A tuning by its number (an item's Afinação): the standard one for a number that is none. */
export const tuningAt = (i: number | undefined): GuitarTuning => GUITAR_TUNINGS[Number.isFinite(i) ? Math.max(0, Math.min(GUITAR_TUNINGS.length - 1, Math.round(i!))) : 0]
/** A tuning's number by its id (-1: none). */
export const tuningIndex = (id: string) => GUITAR_TUNINGS.findIndex(t => t.id === id)
/** "Padrão (E A D G B E)": how the panels name a tuning (`label` already translated). */
export const tuningName = (i: number, label: (text: string) => string = s => s, strings = GUITAR_STRINGS) => { const t = tuningAt(i); return `${label(t.label)} (${t.notes.split(' ').slice(0, strings).join(' ')})` }

const pc = (m: number) => ((m % 12) + 12) % 12
const int = (v: number, lo: number, hi: number, d: number) => (Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : d)
export const guitarFrets = (v: number) => int(v, GUITAR_FRETS_MIN, GUITAR_FRETS_MAX, GUITAR_DEFAULT.guitarFrets)
export const guitarStrings = (v: number) => int(v, GUITAR_STRINGS_MIN, GUITAR_STRINGS_MAX, GUITAR_DEFAULT.guitarStrings)

/**
 * A tuning's open strings for a neck of `n` strings (Cordas), low to high, on the tuning's ruler: fewer than six
 * leave out the highest ones (four are the bass's lowest four), a 7th string goes a fourth under the lowest (the
 * seven-string's low B) and an 8th a fourth over the highest.
 */
export function openStrings(tuning: GuitarTuning, n = GUITAR_STRINGS): number[] {
  const open = [...tuning.open], k = guitarStrings(n)
  if (k <= open.length) return open.slice(0, k)
  open.unshift(open[0] - 5)
  if (k > open.length) open.push(open[open.length - 1] + 5)
  return open
}
/**
 * A bass's open strings in a tuning, low to high: the tuning's lowest four (an octave down by the item's Registro), a
 * 5th string a fourth under them (the five-string's low B) and a 6th a fourth over (its high C).
 */
export function bassStrings(tuning: GuitarTuning, n = BASS_STRINGS): number[] {
  const open = tuning.open.slice(0, BASS_STRINGS)
  if (n > 4) open.unshift(open[0] - 5)
  if (n > 5) open.push(open[open.length - 1] + 5)
  return open
}
/** The tunings that differ on a bass's four strings (their numbers): Double drop D there is Drop D again. */
export const BASS_TUNINGS: readonly number[] = GUITAR_TUNINGS.map((_, i) => i).filter(i => GUITAR_TUNINGS.findIndex(t => String(bassStrings(t)) === String(bassStrings(GUITAR_TUNINGS[i]))) === i)
// the standard tuning's low E (MIDI), the ruler's 0
const LOW_E = 40
/** The real note of the ruler's 0 (the standard tuning's low E) for an item's register (`centre`: around C3 for
 * the Violão's own, which gives E2): the E in the octave from an octave under `centre`. */
export const lowE = (centre: number) => { const from = Math.round(centre) - 12; return from + pc(LOW_E - from) }
/** A fret's note on the chromatic neck: the open string's real note and a semitone a fret. */
export const chromaticNote = (centre: number, open: readonly number[], string: number, fret: number) => lowE(centre) + open[string] + fret

// an interval's size by its name (unison, second, third…) for each number of semitones inside an octave
const GENERIC = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6]
/**
 * An interval (semitones, any sign) as degrees of a scale (`steps`: its notes in semitones over the tonic). A note
 * the scale has is its own degree; otherwise, on a seven-note scale, the interval's name says it (a fourth is 3
 * degrees, a third 2, major or minor) and, on a shorter one (a pentatonic, the blues), the scale's nearest note (the
 * one under it on a tie). Whole octaves are as many degrees as the scale has notes.
 */
export function intervalDegrees(semis: number, steps: readonly number[]): number {
  const n = steps.length, oct = Math.floor(semis / 12), rem = semis - 12 * oct
  const exact = steps.indexOf(rem)
  if (exact >= 0) return oct * n + exact
  if (n === 7) return oct * n + GENERIC[rem]
  let best = 0, dist = Infinity
  for (let k = 0; k <= n; k++) { const d = Math.abs((k === n ? 12 : steps[k]) - rem); if (d < dist) { dist = d; best = k } }
  return oct * n + best
}

/** The note `k` degrees of the scale over `tonic` (a MIDI note; `k` may be negative). */
export function degreeNote(tonic: number, steps: readonly number[], k: number): number {
  const n = steps.length, o = Math.floor(k / n)
  return tonic + 12 * o + steps[k - o * n]
}

/** Each open string, low to high, in degrees of the scale over the tuning's tonic. */
export const stringDegrees = (tuning: GuitarTuning, steps: readonly number[], strings = GUITAR_STRINGS, open = openStrings(tuning, strings)): number[] => open.map(o => intervalDegrees(o - tuning.tonic, steps))

/**
 * The tonic the strings are counted from: the zone's (`root`) placed so the lowest open string sits in the octave
 * under the item's register (`centre`; with the Violão's own, around C3, a zone in E gives the real E2 A2 D3 G3 B3 E4).
 */
export function guitarTonic(root: number, centre: number, degrees: readonly number[], steps: readonly number[]): number {
  const from = Math.round(centre) - 12, low = Math.min(...degrees)
  const tonic = from + pc(root - from)
  return degreeNote(tonic, steps, low) < from ? tonic + 12 : tonic
}

/** The note of a rung: `fret` degrees of the scale over the string's open note. */
export const guitarNote = (tonic: number, steps: readonly number[], degrees: readonly number[], string: number, fret: number) => degreeNote(tonic, steps, degrees[string] + fret)

// how high a direction points, from -π/2 (straight down) to π/2 (straight up)
const elevation = (angle: number) => Math.asin(Math.max(-1, Math.min(1, -Math.sin(angle))))
// whether a direction is on her right on the screen (straight up and down count as the right)
const onRight = (angle: number) => Math.cos(angle) >= -1e-9
/**
 * Where a direction is across the strings, in strings (0 … `strings`): on her right the lowest string's fan starts
 * straight down and the height goes up the strings; on her left it is the other way round (the lowest string's fan
 * starts straight up). The string under it is its whole part; the string's line is at its middle (x.5).
 */
export const guitarAcross = (angle: number, strings = GUITAR_STRINGS): number => {
  const el = elevation(angle)
  return Math.max(0, Math.min(strings, (((onRight(angle) ? el : -el) + Math.PI / 2) / Math.PI) * strings))
}
/** The string whose fan holds a direction and the normalized position across it (0..1, 0.5 at the string line,
 * from the lower string's side to the higher's). */
export function guitarStringPos(angle: number, strings = GUITAR_STRINGS): { string: number; u: number } {
  const pos = guitarAcross(angle, strings)
  const string = Math.max(0, Math.min(strings - 1, Math.floor(pos)))
  return { string, u: Math.max(0, Math.min(1, pos - string)) }
}
/** The string whose fan holds a direction: equal fans from straight down to straight up (the lowest at the bottom
 * on her right and at the top on her left). */
export const guitarStringAt = (angle: number, strings = GUITAR_STRINGS): number => guitarStringPos(angle, strings).string
/** The stretch of height (elevation, -π/2 … π/2) a string's fan covers on her right (on her left, the same mirrored
 * upside down). */
export const stringSpan = (i: number, strings = GUITAR_STRINGS): [number, number] => [-Math.PI / 2 + (i * Math.PI) / strings, -Math.PI / 2 + ((i + 1) * Math.PI) / strings]
/** A height on her right as a direction on a side (the drawing; `right`: her right on the screen; on the left the
 * height is turned upside down, so the lowest string goes on top). */
export const sideAngle = (el: number, right: boolean) => (right ? -el : Math.PI - el)
/** The direction a string points on a side: the middle of its fan. */
export const guitarStringAngle = (i: number, right = true, strings = GUITAR_STRINGS) => { const [a, b] = stringSpan(i, strings); return sideAngle((a + b) / 2, right) }
/** The direction `u` across a string's fan points (0..1 from the lower string's side, 0.5 its line). */
export const guitarAcrossAngle = (i: number, u: number, right = true, strings = GUITAR_STRINGS) => { const [a, b] = stringSpan(i, strings); return sideAngle(a + (b - a) * u, right) }

/**
 * The bend of a held note moved across its string (the Violão's tremolo), -1 … 1 of the item's Slide máximo:
 * toward the higher string it goes up, toward the lower down. `x0`: where across the strings it began
 * (guitarAcross), `x`: now. Nothing inside `dead` of the way to the fan's edge, then straight to the whole bend a
 * little before the edge (9/10 of the way; at least a quarter of a fan away, for a note that began near it).
 */
export function acrossBend(x0: number, x: number, dead = 0.12): number {
  if (!Number.isFinite(x0) || !Number.isFinite(x)) return 0
  const u0 = x0 - Math.floor(x0), dx = x - x0
  const span = Math.max(0.25, dx >= 0 ? 1 - u0 : u0) * 0.9, p = Math.min(1, Math.abs(dx) / span)
  return p <= dead ? 0 : Math.sign(dx) * (p - dead) / (1 - dead)
}

// a chord's degrees over its root as a guitar voices it (the E shape of a barre chord: root, fifth, octave, tenth,
// fifth, root), and which of them sound as it grows: two notes are a power chord, three an open triad (the third on
// top, so the chord says whether it is major or minor), then one more string each
const VOICING = [0, 4, 7, 9, 11, 14]
const TAKE: Record<number, number[]> = { 1: [0], 2: [0, 1], 3: [0, 1, 3] }
// a root outside the key: the major chord's own shape
const OUTSIDE = [0, 7, 12, 16, 19, 24]

/**
 * The chord of `n` notes on a root, in semitones over it, low to high (the order a thumb and three fingers pick
 * them): the root's own chord of the key (`steps`: its seven-note scale from `tonic`; in C: C on a C, Dm on a D). A
 * root that is not in the key, or a key without seven notes, takes the major shape.
 */
export function guitarChord(steps: readonly number[], tonic: number, root: number, n: number): number[] {
  const count = Math.max(1, Math.min(VOICING.length, Math.round(n)))
  const which = TAKE[count] ?? VOICING.slice(0, count).map((_, i) => i)
  const k = steps.length === 7 ? steps.indexOf(pc(root - tonic)) : -1
  return which.map(i => (k < 0 ? OUTSIDE[i] : steps[(k + VOICING[i]) % 7] + 12 * Math.floor((k + VOICING[i]) / 7) - steps[k]))
}

/** A chord's notes kept under the neck's highest note: one over it comes down by octaves, past a note the chord
 * already has (an inversion, with as many notes as were asked). */
export function fitNeck(notes: readonly number[], top: number): number[] {
  const out: number[] = []
  for (let m of notes) {
    while (m > top || out.includes(m)) m -= 12
    out.push(m)
  }
  return out
}

// ---------- Dedilhado (an item's `pick`) ----------
// Correr held picks this much faster
export const PICK_RUN = 0.5
/** Seconds between the notes of a picked chord: `beats` of the song at its tempo (`spb`: seconds per beat), less with Correr held. */
export const pickGap = (beats: number, spb: number, run = false) => Math.max(0, beats) * spb * (run ? PICK_RUN : 1)
// the note values the panels offer (beats; 0: the chord is strummed, the item's Rasgueado)
export const PICKS: { value: number; label: string }[] = [
  { value: 0, label: msg('Desligado (rasgueado)') }, { value: 0.125, label: msg('Fusa') }, { value: 0.25, label: msg('Semicolcheia') }, { value: 0.5, label: msg('Colcheia') }, { value: 1, label: msg('Semínima') },
]
/** How the panels write a Dedilhado (`label` translates): the note value's name, or the beats. */
export const pickName = (beats: number, label: (text: string) => string = s => s) => { const p = PICKS.find(o => o.value === beats); return p ? label(p.label) : `${beats}` }

// ---------- a game event's tuning ----------
// what a game event asked for: an instrument's tuning (by item id; '*': every instrument's) over its own, until it is
// taken back. It is not saved: it lasts while the page is open
const events = new Map<string, number>()
/**
 * A game event changes the tuning: `tuning` is a tuning's id or number (null: back to the instrument's own);
 * `item`: the instrument's id (none: every instrument on the Violão scale).
 */
export function setTuningEvent(tuning: string | number | null, item = '*') {
  const i = typeof tuning === 'string' ? tuningIndex(tuning) : tuning
  if (i === null || !Number.isFinite(i) || i < 0 || i >= GUITAR_TUNINGS.length) events.delete(item)
  else events.set(item, Math.round(i))
}
/** Every event's tuning taken back. */
export const clearTuningEvents = () => events.clear()
/** The tuning an instrument plays in now: the event's for it, the event's for all, or its own. */
export const tuningNow = (item: string, own: number) => events.get(item) ?? events.get('*') ?? own
