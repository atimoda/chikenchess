// Fencing (the Espada de esgrima, docs/mechanics/patio/fencing.md): a blade that hits with its point. Pure functions:
// where a thrust reaches, what a parry covers and how far the lunge goes. combat.ts keeps the state; the thrust's
// movement over time is a kind of blow (lib/pigchicken/swing.ts).
import type { ItemDef } from './items'
import { swingHitAt, SWING_PHASES, thrustReach, type Swing, type SwingKind } from './swing'

const DEG = Math.PI / 180

export const THRUST_WIDTH = 15 // px to each side of the blade that still touch (the point is thin, the hand is not exact)
export const TIP_SHARE = 0.6 // a touch from this share of the full reach on is a touch with the point (bônus de ponta)
export const PARRY_MISS = 0.45 // s before the next parry, when the last one caught nothing
export const LUNGE_SLIDE = 0.26 // s of the lunge in which the feet do not answer the movement keys
export const LUNGE_AIR = 0.55 // the share of the lunge's push she gets with no floor to push against

export const isThrust = (kind: SwingKind) => kind === 'thrust' || kind === 'disengage'

type RectBox = { l: number; r: number; t: number; b: number }
/**
 * How far along the line from (ox, oy) at `angle` it enters the box, `pad` px of width on each side included (0 when
 * it starts inside). null: it does not touch it within `reach`.
 */
export function thrustContact(ox: number, oy: number, angle: number, reach: number, box: RectBox, pad = THRUST_WIDTH): number | null {
  const dx = Math.cos(angle), dy = Math.sin(angle)
  let near = 0, far = reach
  for (const [o, d, lo, hi] of [[ox, dx, box.l - pad, box.r + pad], [oy, dy, box.t - pad, box.b + pad]] as const) {
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return null; continue }
    const a = (lo - o) / d, b = (hi - o) / d
    near = Math.max(near, Math.min(a, b)); far = Math.min(far, Math.max(a, b))
    if (near > far) return null
  }
  return near
}

/** The thrust hits from the end of the preparação to the end of the continuação: its reach now, null out of that time. */
export function thrustNow(sw: Pick<Swing, 't' | 'time' | 'hitAt' | 'reach' | 'range'>): number | null {
  const end = thrustEnd(sw.time)
  if (sw.t < sw.hitAt || sw.t > end) return null
  // the wing gives the way, the blade keeps its length
  return sw.reach - sw.range * (1 - thrustReach(sw.t, sw.time))
}
export const thrustEnd = (time: number) => swingHitAt(time) + time * (SWING_PHASES.strike + SWING_PHASES.follow)

/** The damage of a touch at `contact` px with a thrust of `reach` px: the point's bonus from TIP_SHARE on. */
export const isTipTouch = (contact: number, reach: number) => contact >= reach * TIP_SHARE

// ---------- the parry ----------
// one per player. parry: s left of the blade across; cool: s until another one may start; riposte: s left to answer
// the one it caught; caught: whether this parry caught something
export type Fence = { parry: number; time: number; cool: number; riposte: number; caught: boolean; angle: number; x: number; y: number; reach: number; arc: number; blow: Swing | null }
export const newFence = (): Fence => ({ parry: 0, time: 0, cool: 0, riposte: 0, caught: false, angle: 0, x: 0, y: 0, reach: 0, arc: 0, blow: null })

export function startParry(f: Fence, d: Pick<ItemDef, 'parryTime' | 'parryArc'>, blow: Swing) {
  f.parry = f.time = d.parryTime; f.caught = false; f.arc = d.parryArc * DEG; f.blow = blow
}
export function stepFence(f: Fence, dt: number) {
  f.cool = Math.max(0, f.cool - dt); f.riposte = Math.max(0, f.riposte - dt)
  if (f.parry <= 0) return
  f.parry -= dt
  if (f.parry <= 0) { f.parry = 0; f.blow = null; if (!f.caught) f.cool = PARRY_MISS }
}
/** Whether the parry up now stops something that comes from (x, y): in front of the blade, and never a disengage. */
export function parryStops(f: Fence | undefined, x: number, y: number, kind?: SwingKind) {
  if (!f || f.parry <= 0 || kind === 'disengage') return false
  const diff = Math.atan2(y - f.y, x - f.x) - f.angle
  return Math.abs(Math.atan2(Math.sin(diff), Math.cos(diff))) <= f.arc / 2
}
/** How far the parry is (0..1), for the blade's flick; null with no parry. */
export const parryProgress = (f: Fence | undefined) => f && f.parry > 0 ? 1 - f.parry / Math.max(1e-6, f.time) : null

// ---------- the lunge ----------
/** The push of a strong thrust let go with this charge (px/s): half of it with no charge, times the flecha's running. */
export function lungePush(d: Pick<ItemDef, 'lungeSpeed' | 'flecheMult'>, charge: number, angle: number, running: boolean) {
  const v = d.lungeSpeed * (0.5 + 0.5 * Math.max(0, Math.min(1, charge))) * (running ? d.flecheMult : 1)
  return { x: Math.cos(angle) * v, y: Math.sin(angle) * v }
}
