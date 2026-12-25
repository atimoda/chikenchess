// The Batuta (docs/mechanics/patio/baton.md): a conductor's baton that sends back any nota de defesa that touches it.
// Pure: where the stick is and what touches it. combat.ts steps it (stepBaton) and rebates; the blows are the staffs'.
import type { ItemDef } from './items'
import { aimElevation, staffPose } from './staff-pose'

const DEG = Math.PI / 180
// how far from the stick a note still touches it (px, besides the note's own size): it is thin and the hand is not exact
export const BATON_PAD = 12
// a flick: the aim turning faster than this (rad/s); how long until another one is heard (s)
export const FLICK_SPEED = 16, FLICK_AIR = 0.28
// how much of the live drag's air is heard with it
export const BATON_AIR = 0.18

export type BatonLine = { x1: number; y1: number; x2: number; y2: number }
type BatonDef = Pick<ItemDef, 'length' | 'conducts' | 'gripX' | 'gripY' | 'staffX' | 'staffY' | 'staffAngle' | 'windX' | 'windY' | 'windAngle' | 'wingFlip' | 'grip2On' | 'grip2X' | 'grip2Y'>

/** The stick now, from the hand that holds it to its tip (world px). */
export function batonLine(d: BatonDef, shoulder: { x: number; y: number }, aimAngle: number, face: number, scale: number): BatonLine {
  const side = face < 0 ? -1 : 1, p = staffPose(d, 0, aimElevation(aimAngle, side))
  const tip = d.length - d.gripX
  return {
    x1: shoulder.x + p.x * side * scale, y1: shoulder.y + p.y * scale,
    x2: shoulder.x + (p.x + Math.cos(p.angle * DEG) * tip) * side * scale, y2: shoulder.y + (p.y + Math.sin(p.angle * DEG) * tip) * scale,
  }
}

/** Whether a note touches the stick, on the way it came in this step. */
export function batonTouches(l: BatonLine, n: { x: number; y: number; vx: number; vy: number; size: number }, dt: number) {
  const reach = n.size + BATON_PAD, steps = Math.min(8, 1 + Math.floor(Math.hypot(n.vx, n.vy) * dt / Math.max(1, reach)))
  const dx = l.x2 - l.x1, dy = l.y2 - l.y1, d2 = dx * dx + dy * dy || 1
  for (let i = 0; i < steps; i++) {
    const back = dt * i / steps, x = n.x - n.vx * back, y = n.y - n.vy * back
    const k = Math.max(0, Math.min(1, ((x - l.x1) * dx + (y - l.y1) * dy) / d2))
    if (Math.hypot(l.x1 + dx * k - x, l.y1 + dy * k - y) <= reach) return true
  }
  return false
}

export const isFlick = (from: number, to: number, dt: number) => dt > 0 && Math.abs(Math.atan2(Math.sin(to - from), Math.cos(to - from))) / dt >= FLICK_SPEED
