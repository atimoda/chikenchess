// Trombone de vara (docs/mechanics/patio/trombone.md): the rules of the slide, pure (no sound, no drawing).
//
// A trombone's tube only sounds the notes of its harmonic series (the partials: the lips pick one) and the slide
// makes the tube longer: each of its seven positions half a tone lower, the 7th a tritone under the 1st, with no
// frets between them (every pitch in between sounds, the glissando). In the game the aim is the slide: how high it
// points picks the partial (a band of the leque, the pedal at the bottom) and its reach the slide's position (near
// her the 1st, at the scale's edge the 7th: farther is lower, as the arm goes out). The pitch follows the slide
// without steps; the Encaixe pulls it to the nearest note in tune while the slide is still.
//   positions: on a real slide each one is ~6% farther than the one before (the tube grows by a semitone's ratio),
//     so here the slide's reach `x` (0 = 1st, 1 = 7th) gives the semitones under the open note as
//     12·log2(1 + x·(2^(6/12) − 1)): the marks spread out toward the 7th like the real ones.
//   valves (the Gatilho em Fá and the bass trombone's second valve): the tube is longer by the valves' semitones, so
//     the same slide lowers it less (a long tube grows less by the same length): on the F side the slide gives under
//     five semitones, not six. That is how it is on the real one, and it fills the gap under the 2nd partial.
//   inertia: the slide follows the aim a little late (SLIDE_LAG) and no faster than SLIDE_SPEED: a jump from the 1st
//     to the 7th goes through every pitch on the way.
//   the tongue: moving the slide fast (over the item's Língua, in positions a second) dips the note while it moves
//     and plays the new one cleanly when it stops; slowly, the note glides (the glissando).
//   fall and doit: letting go of the note with the slide going out fast makes it fall; coming in fast, rise.
import { SCALES, scaleNotes, type Zone } from './music'

// the partials the bands have, from the bottom (the pedal, the fundamental) up; the 7th, out of tune, is left out
export const SLIDE_PARTIALS = [1, 2, 3, 4, 5, 6, 8]
export const SLIDE_POSITIONS = 7
// the slide's whole way, in semitones (1st to 7th position)
export const SLIDE_SPAN = SLIDE_POSITIONS - 1
const SLIDE_RATIO = 2 ** (SLIDE_SPAN / 12) - 1
// the pedal speaks only from the 1st to the 4th position; its note in flight is this much bigger and pushes her
// back this much more
export const PEDAL_POSITIONS = 4, PEDAL_SIZE = 1.7, PEDAL_PUSH = 1.6
// where the slide's 1st position is along the scale's radius (the aim's reach), and where its 7th is
export const SLIDE_FROM = 0.2, SLIDE_TO = 0.95
// s the slide takes to follow the aim (time constant) and its fastest move (the whole slide a second, ×)
export const SLIDE_LAG = 0.045, SLIDE_SPEED = 7
// the Encaixe: how far (semitones) from a note in tune it pulls the slide's pitch, and the slide's speed (its whole
// way a second) from which it no longer pulls (the glissando runs free)
export const SNAP_WINDOW = 0.5, SNAP_FREE = 1.2
// the tongue's dip while the slide moves fast (of the note's loudness)
export const TONGUE_DIP = 0.3
// fall and doit: the slide's speed (its whole way a second) letting go that makes one, how far (semitones), how long
// (s); the doit rises less
export const FALL_SPEED = 2.2, FALL_SEMIS = 4, DOIT_SEMIS = 3, FALL_TIME = 0.28
// the lips flipping to another partial on a tied note: how far over the new note it starts (semitones)
export const LIP_FLIP = 0.4

/** The semitones a partial is over the fundamental, tempered (2nd: 12, 3rd: 19, 4th: 24, 5th: 28, 6th: 31, 8th: 36). */
export const partialSemis = (n: number) => Math.round(12 * Math.log2(Math.max(1, n)))
/** How much the slide out to `x` (0 = 1st position, 1 = 7th) lowers the open note, in semitones, with `valve` semitones of tube added. */
export function slideSemis(x: number, valve = 0) {
  const k = Math.max(0, Math.min(1, x))
  return 12 * Math.log2(1 + (k * SLIDE_RATIO) / 2 ** (Math.max(0, valve) / 12))
}
/** Where the slide is (0…1) for it to lower the open note by `semis`; more than 1: past the 7th, out of reach. */
export const slideFor = (semis: number, valve = 0) => ((2 ** (Math.max(0, semis) / 12) - 1) * 2 ** (Math.max(0, valve) / 12)) / SLIDE_RATIO
/** The slide (0…1) for the aim's reach: the 1st position at SLIDE_FROM, the 7th at SLIDE_TO. */
export const slideOfReach = (reach: number) => Math.max(0, Math.min(1, (reach - SLIDE_FROM) / (SLIDE_TO - SLIDE_FROM)))
/** The aim's reach for a place of the slide (the drawing's marks). */
export const reachOfSlide = (x: number) => SLIDE_FROM + Math.max(0, Math.min(1, x)) * (SLIDE_TO - SLIDE_FROM)

// one band: its partial, its open note (1st position), how far out the slide may go on it (the pedal: to the 4th
// position) and its notes in tune from the 1st position down (`at`: where the slide plays each)
export type SlideBand = { partial: number; open: number; reach: number; marks: { midi: number; at: number; pos: number }[] }
export type SlideLayout = { second: number; valve: number; bands: SlideBand[] }
// what the scale asks: where the slide is and how fast it moves (its whole way a second), the valves' semitones, the
// item's Encaixe (0…1), whether it plays the real B♭ trombone (Si♭ fixo) instead of tuning to the zone, and whether
// the pedal is on (the 1st band)
export type SlideShape = { x: number; v: number; valve: number; snap: number; fixed: boolean; pedal: boolean }
export const SLIDE_SHAPE: SlideShape = { x: 0, v: 0, valve: 0, snap: 0.6, fixed: false, pedal: true }

/**
 * The bands for the item's register: the 2nd partial (the open note players call the trombone's) is the zone's tonic
 * nearest the item's centre (from half an octave under it: B♭2 for a tenor in B♭ with octave −1), or B♭ itself with
 * Si♭ fixo; the valves lower every band by their semitones.
 */
export function slideLayout(zoneRoot: number, center: number, sh: Pick<SlideShape, 'valve' | 'fixed' | 'pedal'>): SlideLayout {
  const root = sh.fixed ? 10 : zoneRoot
  const lo = Math.round(center) - 6
  const second = lo + ((((root - lo) % 12) + 12) % 12)
  const valve = Math.max(0, sh.valve)
  const bands = SLIDE_PARTIALS.filter(n => sh.pedal || n > 1).map(n => {
    const open = second - 12 + partialSemis(n) - valve
    const reach = n === 1 ? Math.min(1, slideFor(PEDAL_POSITIONS - 1, valve)) : 1
    const deepest = slideSemis(reach, valve)
    const marks: SlideBand['marks'] = []
    for (let s = 0; s <= deepest + 1e-6; s++) marks.push({ midi: open - s, at: slideFor(s, valve), pos: s + 1 })
    return { partial: n, open, reach, marks }
  })
  return { second, valve, bands }
}
/**
 * Where the aim is on the bands' way (-1 the lowest … 1 the highest), from its direction (screen radians): on her
 * right the lowest points down and the highest up; on her left the mirror, the lowest up and the highest down.
 */
export function slideUp(angle: number) {
  const up = Math.max(-1, Math.min(1, -Math.sin(angle)))
  return Math.cos(angle) < 0 ? -up : up
}
/** The band for where the aim points (screen radians): on her right the lowest down, on her left the lowest up. */
export function slideBandAt(angle: number, bands: number) {
  if (bands <= 1) return 0
  const up = slideUp(angle)
  return Math.max(0, Math.min(bands - 1, Math.floor(((up + 1) / 2) * bands)))
}
/** The band's edges on the bands' way (-1 the lowest … 1 the highest, as slideUp), for the drawing. */
export const slideBandEdges = (k: number, bands: number): [number, number] => [(k / bands) * 2 - 1, ((k + 1) / bands) * 2 - 1]

/** The slide's raw pitch on a band (fractional MIDI note): the open note lowered by where the slide is (the pedal only to its 4th position). */
export const slidePitch = (band: SlideBand, x: number, valve: number) => band.open - slideSemis(Math.min(band.reach, Math.max(0, x)), valve)

/** The notes in tune on a band that the slide reaches: the zone's scale (snap: the item's Notas cromáticas off) or every semitone. */
export function slideTargets(band: SlideBand, zone: Pick<Zone, 'root' | 'scale'> | null, inKey: boolean) {
  const all = band.marks.map(m => m.midi)
  if (!inKey || !zone) return all
  const id = SCALES[zone.scale] ? zone.scale : 'major'
  const scale = new Set(scaleNotes(zone.root, id, Math.min(...all) - 1, Math.max(...all) + 1))
  return all.filter(m => scale.has(m))
}
/** The nearest note in tune to a pitch (null: none). */
export function nearestTarget(p: number, targets: readonly number[]) {
  let best: number | null = null
  for (const t of targets) if (best === null || Math.abs(t - p) < Math.abs(best - p)) best = t
  return best
}
/**
 * The Encaixe: the slide's pitch pulled toward the nearest note in tune within SNAP_WINDOW, as much as `snap`
 * (0…1) while the slide is still, less as it moves (none from SNAP_FREE on: the glissando runs free).
 */
export function snapPitch(p: number, targets: readonly number[], snap: number, speed: number) {
  const t = nearestTarget(p, targets)
  if (t === null || Math.abs(t - p) > SNAP_WINDOW) return p
  const still = 1 - Math.min(1, Math.abs(speed) / SNAP_FREE)
  return p + (t - p) * Math.max(0, Math.min(1, snap)) * still
}

/** The slide one frame on: toward `target` (0…1) a little late and no faster than SLIDE_SPEED; `v` its speed (its whole way a second, out positive). */
export function stepSlide(st: { x: number; v: number }, target: number, dt: number) {
  if (!(dt > 0)) return st
  const to = Math.max(0, Math.min(1, target))
  const want = (to - st.x) * (1 - Math.exp(-dt / SLIDE_LAG)), cap = SLIDE_SPEED * dt
  const move = Math.max(-cap, Math.min(cap, want))
  return { x: st.x + move, v: move / dt }
}
/** The slide's speed in positions a second. */
export const positionsPerSecond = (v: number) => Math.abs(v) * SLIDE_SPAN
/** Whether the slide moves fast enough for the tongue (the item's Língua, positions a second; 0: never). */
export const tongued = (v: number, tongue: number) => tongue > 0 && positionsPerSecond(v) >= tongue

/** What letting go of the note does to it: a fall (semitones down, negative) with the slide going out fast, a doit (up) coming in fast, else 0. */
export function fallOf(v: number) {
  if (v >= FALL_SPEED) return -FALL_SEMIS
  if (v <= -FALL_SPEED) return DOIT_SEMIS
  return 0
}

/**
 * The other places a note sounds on the slide (the alternate positions): every band and position where the slide
 * plays it, the one given first left out.
 */
export function alternatePositions(lay: SlideLayout, midi: number, skipBand = -1) {
  const out: { band: number; at: number; pos: number }[] = []
  lay.bands.forEach((b, k) => { if (k === skipBand) return; for (const m of b.marks) if (m.midi === midi) out.push({ band: k, at: m.at, pos: m.pos }) })
  return out
}

/** The valves' semitones for what she holds: Correr the 1st valve, Correr crouched both (0: none). */
export const valveSemis = (run: boolean, crouch: boolean, valve1: number, valve2: number) => (run && valve1 > 0 ? valve1 + (crouch ? Math.max(0, valve2) : 0) : 0)

/** The plunger mute over the bell, 0 open … 1 shut, one frame on toward shut or open (it closes faster than it opens: the “uá”). */
export function stepMute(m: number, shut: boolean, dt: number) {
  const k = 1 - Math.exp(-Math.max(0, dt) / (shut ? 0.05 : 0.12))
  return m + ((shut ? 1 : 0) - m) * k
}

/** The sad “uá-uá-uá-uáaa” when she falls holding a trombone: four notes down a semitone each from `top`, the last long (start s, length s). */
export function sadWah(top: number, beat = 0.45) {
  return [0, 1, 2, 3].map(i => ({ midi: top - i, at: i * beat, dur: i < 3 ? beat * 0.85 : beat * 3 }))
}
