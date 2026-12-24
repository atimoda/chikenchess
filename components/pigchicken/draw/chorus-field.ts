// The field round a player in the Refrão (lib/pigchicken/groove.ts): a magnetic bubble the size of what sends the notes
// back. It shrinks with the bar and goes out close to her body; where a note bounced off, its edge lights up.
import type { ChorusField } from "@/lib/pigchicken/groove"

type Hit = { dir: number; t: number }
const EDGE = "#b45cff", LIGHT = "#f4e4ff", TURN = Math.PI * 2, LINES = 4

/** beatPhase: 0..1 in the beat, the bubble breathes with it (only the light: its edge stays where the notes turn). */
export function drawChorusField(ctx: CanvasRenderingContext2D, f: ChorusField & { hits?: readonly Hit[] }, camX: number, now: number, beatPhase: number) {
  if (f.alpha <= 0) return
  const x = f.x - camX, pulse = 1 - beatPhase
  ctx.save()
  ctx.lineCap = "round"
  const glow = ctx.createRadialGradient(x, f.y, f.r * 0.35, x, f.y, f.r)
  glow.addColorStop(0, "rgba(180,92,255,0)"); glow.addColorStop(0.75, "rgba(180,92,255,0.12)"); glow.addColorStop(1, "rgba(180,92,255,0.42)")
  ctx.globalAlpha = f.alpha * (0.75 + 0.25 * pulse)
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, TURN); ctx.fill()
  // the lines of force from pole to pole, turning round her
  ctx.strokeStyle = EDGE; ctx.lineWidth = 1.5
  for (let i = 0; i < LINES; i++) {
    const c = Math.cos(now / 900 + i * Math.PI / LINES)
    ctx.globalAlpha = f.alpha * (0.2 + 0.25 * (1 - Math.abs(c)))
    ctx.beginPath(); ctx.ellipse(x, f.y, f.r * Math.abs(c), f.r, 0, 0, TURN); ctx.stroke()
  }
  ctx.globalAlpha = f.alpha * 0.9; ctx.lineWidth = 3 + 1.5 * pulse
  ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, TURN); ctx.stroke()
  ctx.globalAlpha = f.alpha * 0.9; ctx.strokeStyle = LIGHT; ctx.lineWidth = 1.2
  ctx.beginPath(); ctx.arc(x, f.y, f.r, 0, TURN); ctx.stroke()
  for (const h of f.hits ?? []) {
    const k = Math.min(1, h.t / 0.4), half = 0.25 + 0.5 * k
    ctx.globalAlpha = f.alpha * (1 - k); ctx.lineWidth = 9 * (1 - k) + 2
    ctx.beginPath(); ctx.arc(x, f.y, f.r + 10 * k, h.dir - half, h.dir + half); ctx.stroke()
  }
  ctx.restore()
}
