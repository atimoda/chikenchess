// The Campo de força round a bass's note (lib/pigchicken/bass-field.ts), as wide as it really reaches: a thin ring in the
// note's colour and the waves that leave it ahead, like the air in front of a subwoofer. The shapes are worked out once
// (fieldArcs) and painted in WebGL, or by the canvas where there is none (Desenho: Clássico), with the same look.
import type { Combat } from "@/lib/pigchicken/combat"
import { rgb, type GlStage } from "./gl/batch"
import type { Place } from "./gl/layer"
import type { Ctx } from "./shared"

type Bullet = Combat["bullets"][number]
type Arc = { r: number; from: number; to: number; width: number; alpha: number }

const WAVES = 3, SPREAD = 0.95, RATE = 2.2, DISC = 0.1
/** How far from its middle the field of a note reaches; 0: it carries none. */
export const fieldReach = (b: Bullet) => b.field ? b.size + b.field.r : 0
/** Where its middle is: the note, or who played it (the palm mute's, round them). */
export const fieldMiddle = (b: Bullet): { x: number; y: number } => b.field?.round ?? b
// (the waves go the way it pushes: a pop's, up)
const heading = (b: Bullet) => b.field?.up ? -Math.PI / 2 : Math.atan2(b.vy, b.vx)

/** The ring and its waves at a moment (s): each wave leaves the note and fades as it gets to the edge. */
function fieldArcs(b: Bullet, t: number): Arc[] {
  const to = fieldReach(b), a = heading(b)
  if (b.field?.round) {
    // round who plays: one wave all round, out to the edge while the note lasts, the ring fading with it
    const p = Math.min(1, b.dist / b.range), out = 1 - (1 - p) ** 2
    return [{ r: to, from: -Math.PI, to: Math.PI, width: 1.5, alpha: 0.35 * (1 - p) }, { r: to * (0.3 + 0.7 * out), from: -Math.PI, to: Math.PI, width: 4, alpha: 0.7 * (1 - p) }]
  }
  const arcs: Arc[] = [{ r: to, from: a - Math.PI, to: a + Math.PI, width: 1.5, alpha: 0.35 }]
  for (let i = 0; i < WAVES; i++) {
    const p = (t * RATE + i / WAVES) % 1
    arcs.push({ r: b.size + (to - b.size) * p, from: a - SPREAD, to: a + SPREAD, width: 3, alpha: 0.75 * (1 - p) * Math.min(1, p * 5) })
  }
  return arcs
}

// how strong its disc is: a round one's goes with the note
const disc = (b: Bullet) => b.field?.round ? DISC * Math.max(0, 1 - b.dist / b.range) : DISC

/** In WebGL, x: its middle's place on the view. */
export function glForceField(gl: GlStage, b: Bullet, x: number, at: Place, t: number) {
  const c = rgb(b.note!.color), z = at.z, cx = at.x + x * z, cy = at.y + fieldMiddle(b).y * z, R = fieldReach(b) * z
  gl.ellipse(cx, cy, R, R, c, disc(b))
  for (const arc of fieldArcs(b, t)) gl.arc(cx, cy, arc.r * z, arc.from, arc.to, arc.width * z, c, arc.alpha)
}

/** By the canvas. */
export function drawForceField(ctx: Ctx, b: Bullet, x: number, t: number) {
  ctx.save()
  const alpha = ctx.globalAlpha, y = fieldMiddle(b).y
  ctx.fillStyle = ctx.strokeStyle = b.note!.color; ctx.lineCap = "round"
  ctx.globalAlpha = alpha * disc(b)
  ctx.beginPath(); ctx.arc(x, y, fieldReach(b), 0, Math.PI * 2); ctx.fill()
  for (const arc of fieldArcs(b, t)) {
    ctx.globalAlpha = alpha * arc.alpha; ctx.lineWidth = arc.width
    ctx.beginPath(); ctx.arc(x, y, arc.r, arc.from, arc.to); ctx.stroke()
  }
  ctx.restore()
}
