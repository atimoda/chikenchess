// The rain of draw/weather.ts in WebGL: the drops that are streaks (water, acid, eggs) and the hail. The rain of notes
// is written with letters and stays in 2D.
import type { RainKind } from "@/lib/pigchicken/weather"
import { DROP, type Drop } from "../weather"
import { rgb, type GlStage } from "./batch"
import type { Place } from "./layer"

/** As drawDrops, over a canvas placed at `at`; false: this kind is not drawn here. */
export function glDrops(gl: GlStage, at: Place, kind: RainKind, drops: readonly Drop[], n: number, size: number, level: number, vx: number, vy: number) {
  if (kind === "notes") return false
  const d = DROP[kind], c = rgb(d.color), alpha = d.alpha * level * (0.45 + 0.55 * size), { x, y, z } = at
  if (kind === "hail") {
    for (let i = 0; i < n; i++) { const o = drops[i], r = (0.8 + 2.6 * size) * (0.6 + 0.6 * o.z) * z; gl.ellipse(x + o.x * z, y + o.y * z, r, r, c, alpha) }
    return true
  }
  const speed = Math.hypot(vx, vy) || 1, k = (7 + 30 * size) * z / speed, w = (0.7 + 1.2 * size) * z
  for (let i = 0; i < n; i++) {
    const o = drops[i], len = k * (0.6 + 0.7 * o.z), dx = vx * len, dy = vy * len, px = x + o.x * z, py = y + o.y * z
    gl.stroke(px, py, px - dx / 2, py - dy / 2, px - dx, py - dy, w, c, alpha)
  }
  return true
}
