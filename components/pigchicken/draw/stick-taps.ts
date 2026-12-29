// The short white strokes round the Baquetas each time they knock (lib/pigchicken/sticks.ts): where the sound comes from.
import { TAP_MARK_TIME, type StickTap } from "@/lib/pigchicken/sticks"
import { intersectsView, type ViewRect } from "@/lib/pigchicken/viewport"
import { Pen, drawShapes, ease, glShapes, noise, type Shape } from "../lessons/pen"
import type { GlLayer } from "./gl/layer"
import type { Ctx } from "./shared"

const STROKES = 7
function shapes(taps: readonly StickTap[], view: ViewRect): Shape[] {
  const p = new Pen(0, 0)
  for (const s of taps) {
    if (!intersectsView({ x: s.x - 60, y: s.y - 60, w: 120, h: 120 }, view, 0)) continue
    const u = s.t / TAP_MARK_TIME, near = (13 + 15 * ease(u)) * s.k, far = near + 13 * (1 - u * 0.7) * s.k
    for (let i = 0; i < STROKES; i++) {
      // a fan over the sticks, a little different each time
      const a = -Math.PI / 2 + (i - (STROKES - 1) / 2) * 0.62 + (noise(s.seed + i) - 0.5) * 0.24, c = Math.cos(a), n = Math.sin(a), long = 0.75 + noise(s.seed + i * 3) * 0.5
      p.line(s.x + c * near, s.y + n * near, s.x + c * (near + (far - near) * long), s.y + n * (near + (far - near) * long), "#ffffff", 2.6 * s.k, 1 - u * u)
    }
  }
  return p.out
}
export function drawStickTaps(ctx: Ctx, layer: GlLayer | null, taps: readonly StickTap[], camX: number, view: ViewRect) {
  const list = taps.length ? shapes(taps, view) : []
  if (!list.length) return
  if (layer) glShapes(layer.open(), list, camX, layer.at); else drawShapes(ctx, list, camX)
}
