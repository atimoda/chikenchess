// The Pílulas da Visão Matrix (lib/pigchicken/matrix-pill.ts) drawn in the world: a glossy capsule floating up and
// down a little in its box's middle, tilted, red or blue, with a soft glow of its colour. A taken one bursts into a
// ring of its colour and is gone until it comes back (then it fades in).
import { matrixPillBackFor, matrixPillOut, matrixPillTakenFor, matrixPills, type PillColor } from "@/lib/pigchicken/matrix-pill"
import { intersectsView, type ViewRect } from "@/lib/pigchicken/viewport"
import { type Ctx } from "./shared"

const COLORS: Record<PillColor, { light: string; mid: string; dark: string; glow: string }> = {
  red: { light: "#ff9a9a", mid: "#e3122a", dark: "#7d0614", glow: "#ff2b3d" },
  blue: { light: "#9ad2ff", mid: "#1667e8", dark: "#06307a", glow: "#3d8bff" },
}
const BURST_MS = 420

/** One capsule centred at (x, y): its length, tilt (radians) and colour. Also used by the editor's palette. */
export function drawCapsule(ctx: Ctx, x: number, y: number, len: number, tilt: number, color: PillColor, glow = 1) {
  const c = COLORS[color], r = len * 0.27, half = len / 2 - r
  ctx.save()
  ctx.translate(x, y); ctx.rotate(tilt)
  if (glow > 0) { ctx.shadowColor = c.glow; ctx.shadowBlur = len * 0.5 * glow }
  const g = ctx.createLinearGradient(0, -r, 0, r)
  g.addColorStop(0, c.light); g.addColorStop(0.45, c.mid); g.addColorStop(1, c.dark)
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(-half, 0, r, Math.PI / 2, Math.PI * 1.5)
  ctx.arc(half, 0, r, Math.PI * 1.5, Math.PI / 2)
  ctx.closePath(); ctx.fill()
  ctx.shadowBlur = 0
  // the seam in the middle and the shine along the top
  ctx.strokeStyle = "rgba(0,0,0,0.28)"; ctx.lineWidth = Math.max(1, len * 0.03)
  ctx.beginPath(); ctx.moveTo(0, -r * 0.96); ctx.lineTo(0, r * 0.96); ctx.stroke()
  ctx.fillStyle = "rgba(255,255,255,0.7)"
  ctx.beginPath(); ctx.ellipse(-half * 0.2, -r * 0.5, half * 1.05, r * 0.2, 0, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

export function drawMatrixPills(ctx: Ctx, camX: number, view: ViewRect) {
  const pills = matrixPills()
  if (!pills.length) return
  const now = performance.now(), t = now / 1000
  for (const p of pills) {
    if (!intersectsView(p, view, 40)) continue
    const x = p.x + p.w / 2 - camX, len = Math.min(p.w, p.h) * 0.62
    const ph = (p.x * 0.013) % (Math.PI * 2)
    const y = p.y + p.h / 2 + Math.sin(t * 2.2 + ph) * p.h * 0.08
    const since = matrixPillTakenFor(p.id, now)
    if (!matrixPillOut(p.id, now)) {
      // the burst: a ring of its colour that grows and fades
      if (since !== null && since < BURST_MS) {
        const k = since / BURST_MS
        ctx.save()
        ctx.globalAlpha = 1 - k
        ctx.strokeStyle = COLORS[p.params.color].glow; ctx.lineWidth = 4 * (1 - k) + 1
        ctx.shadowColor = COLORS[p.params.color].glow; ctx.shadowBlur = 14
        ctx.beginPath(); ctx.arc(x, y, len * (0.4 + k * 1.1), 0, Math.PI * 2); ctx.stroke()
        ctx.restore()
      }
      continue
    }
    ctx.save()
    // back from being taken: it fades in
    const backFor = matrixPillBackFor(p.id, now)
    if (backFor !== null && backFor < BURST_MS) ctx.globalAlpha = backFor / BURST_MS
    drawCapsule(ctx, x, y, len, -0.55 + Math.sin(t * 1.3 + ph) * 0.12, p.params.color, 0.8 + 0.2 * Math.sin(t * 3 + ph))
    ctx.restore()
  }
}
