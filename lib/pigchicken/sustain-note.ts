// Nota sustentada no clique (the Trompete's; any instrument can opt in with ItemDef.sustain): pressing Atirar starts
// a note that does not end. It leaves the instrument slowly, drawing a trail behind it, for as long as Atirar is
// held; letting go (or the aim going into another cell of the scale, which starts the next note) lets it go: the
// sound stops, the trail stops growing and fades, and the note flies off at the item's own speed. Where the aim is
// when the note starts sets its loudness (Volume pela distância); moving the aim out towards the scale's edge, inside
// the same cell, slides the note up to SUSTAIN_BEND semitones, and in towards her down as much, without touching its
// loudness. Pure maths: no sound, no drawing, no combat state.

export const SUSTAIN_SPEED = 0.12 // the held note's speed, of the item's (the Trompete's 1300 px/s: about 156 px/s)
export const SUSTAIN_BEND = 2 // semitones the slide goes at most each way (a whole tone)
export const SUSTAIN_RELEASE = 0.12 // s the sound takes to fade out once let go
export const TRAIL_GAP = 10 // px between two points of the trail
export const TRAIL_MAX = 90 // points the trail keeps at most (the oldest go first)
export const TRAIL_FADE = 0.6 // s the trail takes to fade once the note is let go
export const SUSTAIN_STALE = 0.25 // s without anyone holding it before a held note is let go anyway

/** Whether an item plays its notes this way (the violin's beam has its own held note). */
export function sustainOn(d: { sustain?: boolean; instrument?: boolean; beam?: boolean }): boolean {
  return !!d.sustain && !!d.instrument && !d.beam
}

/**
 * The slide, in semitones, for the aim's reach now (`r`, 0 at her … 1 at the scale's edge) when the note started at
 * `r0`: from there to the edge it rises to `range`, from there to her it falls to −`range`, in a straight line.
 * A note started on the edge has no room to rise, one started on her none to fall.
 */
export function slideBend(r0: number, r: number, range = SUSTAIN_BEND): number {
  const a = clamp01(r0), b = clamp01(r)
  if (b > a) return a >= 1 ? 0 : range * (b - a) / (1 - a)
  if (b < a) return a <= 0 ? 0 : -range * (a - b) / a
  return 0
}

/** Adds the note's place to its trail (flat x, y pairs) once it is TRAIL_GAP px from the last; keeps TRAIL_MAX. */
export function pushTrail(trail: number[], x: number, y: number, gap = TRAIL_GAP, max = TRAIL_MAX): void {
  const n = trail.length
  if (n >= 2 && Math.hypot(x - trail[n - 2], y - trail[n - 1]) < gap) return
  trail.push(x, y)
  if (trail.length > max * 2) trail.splice(0, trail.length - max * 2)
}

/** The velocity of a note let go: the same way it was going, at `speed`. */
export function releaseVelocity(vx: number, vy: number, speed: number): { vx: number; vy: number } {
  const len = Math.hypot(vx, vy)
  if (!(len > 0)) return { vx: speed, vy: 0 }
  return { vx: vx / len * speed, vy: vy / len * speed }
}

const clamp01 = (v: number) => (Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1)
