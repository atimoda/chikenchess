// Nota sustentada no clique (the Trompete's; any instrument can opt in with ItemDef.sustain): pressing Atirar starts
// a note that does not end. It leaves the instrument slowly, drawing a trail behind it, for as long as Atirar is
// held; letting go (or the aim going into another cell of the scale, which starts the next note) lets it go: the
// sound stops, the trail stops growing and fades, and the note flies off at the item's own speed. Where the aim is
// when the note starts sets its loudness (Volume pela distância); moving the aim out towards the scale's edge, inside
// the same cell, slides the note up to the item's Slide máximo (slideMax, SUSTAIN_BEND by default) in semitones, and
// in towards her down as much, without touching its loudness (on the Registros, inside the note's band: its edges are
// the slide's ends). On the Gaita (slideWay) a draw note bends only down, whichever way the aim moves along its hole,
// and a blow note does not slide.
// Ligadura (ItemDef.legato): with Atirar still held, the next cell's note is tied to the one let go: it comes in with
// no attack (faded in on its sustain) while the other fades as long. Letting go and pressing again attacks.
// Fôlego (ItemDef.breath, s; 0 = off): the magazine becomes seconds of breath. The note held spends it (starting one
// costs nothing more), faster the louder her stance's dynamic (breathCost: Forte 1×, Fortississimo 1.3×); with no
// breath left the note is let go and she breathes in (the item's reload, with the sound of breathing in). The Gaita's
// draw notes are played breathing in: a held one gives the breath back as fast as a blow note spends it (breathStep).
// Início suave (ItemDef.softStart; the Nota sustentada and the Slide's beam alike): how near her the aim is when the
// note starts, inside the cell it was pressed in, sets how softly it comes in: at the cell's near end faded in over
// softTime s, at its far end at full strength at once, in between in proportion. A note tied to the one before it
// (Ligadura) is not a start: it keeps the tie's own fade. The Slide's beam leaves her as gradually (beamTime).
// Pure maths: no sound, no drawing, no combat state.
import { DYNAMICS, type Dynamic } from './stance-dynamics'

export const SUSTAIN_SPEED = 0.12 // the held note's speed, of the item's (the Trompete's 1300 px/s: about 156 px/s)
export const SUSTAIN_BEND = 2 // semitones the slide goes at most each way by default (a whole tone): the items' slideMax
export const BEND_DEG_PER_SEMI = 18 // degrees a held note's trajectory deflects per semitone of bend
// a bend this small (semitones) does not steer the note in flight at all, and from BEND_FULL on it steers in full: her
// body breathing, a step or a shaky hand never take a note off where she aims, a bend on purpose does
export const BEND_STILL = 0.25
export const BEND_FULL = 1
// the least room (part of the cell's stretch) the whole slide takes: a note begun by the edge, or by her, bends little
// instead of going all the way with a hair's move
export const SLIDE_ROOM = 0.2
export const BEND_MAX_DEG = 55 // cap so extreme bends never turn the note back on itself
export const SUSTAIN_RELEASE = 0.12 // s the sound takes to fade out once let go
// s a legato note (Ligadura) takes to fade in instead of attacking, and the note it is tied to to fade out
export const LEGATO_FADE = 0.07
export const TRAIL_GAP = 10 // px between two points of the trail
export const TRAIL_MAX = 90 // points the trail keeps at most (the oldest go first)
export const TRAIL_FADE = 0.6 // s the trail takes to fade once the note is let go
export const SUSTAIN_STALE = 0.25 // s without anyone holding it before a held note is let go anyway

/** Whether an item plays its notes this way: only on the arpeggiator's Nota única (the Slide holds its note in the
 * beam, the other modes keep playing on their own) and never the violin's bow (it plucks). */
export function sustainOn(d: { sustain?: boolean; instrument?: boolean; beam?: boolean; arp?: string }): boolean {
  return !!d.sustain && !!d.instrument && !d.beam && (d.arp ?? 'off') === 'off'
}

/** Whether an item holds a note for as long as Atirar is held: the Nota sustentada, or the Slide's beam. */
export function continuousOn(d: { sustain?: boolean; instrument?: boolean; beam?: boolean; arp?: string }): boolean {
  return sustainOn(d) || (!!d.instrument && d.arp === 'slide')
}

export const BEAM_HARD = 0.25 // the share of the beam's time it still takes with the hardest start

/** The stretch of reach (0 at her … 1 at the scale's edge) the cell under `r` covers in the aim's direction: walked
 * both ways from there until `cellAt` says another cell. */
export function cellReach(cellAt: (r: number) => string, r: number, step = 0.01): [number, number] {
  const at = clamp01(r), key = cellAt(at)
  let lo = at, hi = at
  while (lo > 0) { const n = Math.max(0, lo - step); if (cellAt(n) !== key) break; lo = n }
  while (hi < 1) { const n = Math.min(1, hi + step); if (cellAt(n) !== key) break; hi = n }
  return [lo, hi]
}

/** How hard a note starts with the aim at `r` in a cell from `lo` to `hi`: 0 at its near end … 1 at its far end. */
export function startForce(r: number, lo = 0, hi = 1): number {
  return hi - lo > 1e-6 ? clamp01((clamp01(r) - lo) / (hi - lo)) : 1
}

/** The fade-in (s) of a note started with that force. */
export const softFade = (force: number, time: number) => Math.max(0, time) * (1 - clamp01(force))

/** The time (s) the Slide's beam takes to go from her to where it ends, for a note started with that force. */
export const beamRise = (force: number, time: number) => Math.max(0, time) * (1 - (1 - BEAM_HARD) * clamp01(force))

/** Whether a sustained note spends the item's Fôlego (its magazine is seconds of breath). */
export function breathOn(d: { sustain?: boolean; instrument?: boolean; beam?: boolean; breath?: number }): boolean {
  return sustainOn(d) && (d.breath ?? 0) > 0
}

/** A breath in's share of its time spent before the air comes in, and how hard it slows down at the end. */
export const BREATH_FILL_DELAY = 0.15
export const BREATH_FILL_EASE = 2.5
/** How full the breath is `p` (0..1) of the way through a breath in (the reload of an item with Fôlego): nothing for a
 * moment (BREATH_FILL_DELAY), then the air comes in fast and slows down at the end, as a person breathing in. */
export function breathFill(p: number): number {
  const u = (clamp01(p) - BREATH_FILL_DELAY) / (1 - BREATH_FILL_DELAY)
  return u <= 0 ? 0 : 1 - Math.pow(1 - u, BREATH_FILL_EASE)
}

/** How fast a held note spends breath at a dynamic, Forte's being 1 (what every stance plays): 15% more per step,
 * 1.3× at Fortississimo, a quarter at Pianississimo. */
export function breathCost(dyn: Dynamic | null | undefined): number {
  const i = dyn ? DYNAMICS.indexOf(dyn) : -1
  return i < 0 ? 1 : 1 + (i - DYNAMICS.indexOf('f')) * 0.15
}

/** The magazine a held note spends in `dt` s: the whole of it (`mag`) in `breath` s at Forte. */
export function breathSpend(mag: number, breath: number, dyn: Dynamic | null | undefined, dt: number): number {
  if (!(breath > 0) || !(mag > 0) || !(dt > 0)) return 0
  return dt * mag / breath * breathCost(dyn)
}

/**
 * The slide, in semitones, for the aim's reach now (`r`, 0 at her … 1 at the scale's edge) when the note started at
 * `r0`: from there to the edge it rises to `range`, from there to her it falls to −`range`, in a straight line.
 * A note started on the edge has no room to rise, one started on her none to fall. `lo` … `hi`: the stretch of reach
 * the note's cell has (the Registros' band: its whole slide inside it), the whole radius by default.
 */
export function slideBend(r0: number, r: number, range = SUSTAIN_BEND, lo = 0, hi = 1): number {
  const l = clamp01(lo), h = Math.max(l, clamp01(hi))
  const a = Math.max(l, Math.min(h, clamp01(r0))), b = Math.max(l, Math.min(h, clamp01(r)))
  const least = SLIDE_ROOM * (h - l)
  if (b > a) return range * (b - a) / Math.max(least, h - a)
  if (b < a) return -range * (a - b) / Math.max(least, a - l)
  return 0
}

/** The slide as the cell lets it go (SlideWay of lib/pigchicken/instrument-scales.ts): `down` bends only down, as far
 * as the aim moved either way; `off` not at all. */
export function slideTo(way: 'both' | 'down' | 'off', bend: number): number {
  return way === 'off' ? 0 : way === 'down' ? -Math.abs(bend) : bend
}

/** The breath (the magazine) after `dt` s of a held note: spent (breathSpend), or given back up to `mag` when the note
 * is played breathing in (`inhale`, the Gaita's draw notes). */
export function breathStep(ammo: number, mag: number, breath: number, dyn: Dynamic | null | undefined, dt: number, inhale = false): number {
  const k = breathSpend(mag, breath, dyn, dt)
  return inhale ? Math.min(Math.max(mag, ammo), ammo + k) : Math.max(0, ammo - k)
}

/** Adds the note's place to its trail (flat x, y pairs) once it is TRAIL_GAP px from the last; keeps TRAIL_MAX. */
export function pushTrail(trail: number[], x: number, y: number, gap = TRAIL_GAP, max = TRAIL_MAX): void {
  const n = trail.length
  if (n >= 2 && Math.hypot(x - trail[n - 2], y - trail[n - 1]) < gap) return
  trail.push(x, y)
  if (trail.length > max * 2) trail.splice(0, trail.length - max * 2)
}

/** How much of a bend (semitones) steers the note in flight: none under BEND_STILL, all of it from BEND_FULL on. */
export function steerBend(semitones: number): number {
  const b = Math.abs(semitones)
  return b <= BEND_STILL ? 0 : b >= BEND_FULL ? semitones : Math.sign(semitones) * BEND_FULL * (b - BEND_STILL) / (BEND_FULL - BEND_STILL)
}

/** The velocity of a held note steered by its current pitch bend (semitones): bending up (> 0) curves upward on screen
 * (CCW shooting right, CW shooting left), bending down (< 0) curves downward, and 0 keeps the launch direction. */
export function bendVelocity(vx0: number, vy0: number, semitones: number): { vx: number; vy: number } {
  const speed = Math.hypot(vx0, vy0)
  if (!(speed > 0) || !Number.isFinite(semitones) || steerBend(semitones) === 0) return { vx: vx0, vy: vy0 }
  const a0 = Math.atan2(vy0, vx0)
  const sign = Math.cos(a0) < 0 ? 1 : -1
  const deg = Math.max(-BEND_MAX_DEG, Math.min(BEND_MAX_DEG, steerBend(semitones) * BEND_DEG_PER_SEMI))
  const a = a0 + sign * deg * (Math.PI / 180)
  return { vx: Math.cos(a) * speed, vy: Math.sin(a) * speed }
}

/** The velocity of a note let go: the same way it was going, at `speed`. */
export function releaseVelocity(vx: number, vy: number, speed: number): { vx: number; vy: number } {
  const len = Math.hypot(vx, vy)
  if (!(len > 0)) return { vx: speed, vy: 0 }
  return { vx: vx / len * speed, vy: vy / len * speed }
}

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1)
