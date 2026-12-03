// The Beija-flor-dourado in the world (lib/pigchicken/gold-bird.ts): its golden flower, and the bird itself while it
// is loose: the hummingbird of the souls' pixel art, in gold, with a glow and a trail of sparkles when it darts.
import { GOLD_BIRD_BOX } from "@/lib/pigchicken/gold-bird"
import { goldBirdsSeen, goldNestsSeen } from "@/lib/pigchicken/gold-bird-store"
import { entryOf } from "@/lib/pigchicken/soul-library"
import { GOLD_SOUL_COLOR, originOf } from "@/lib/pigchicken/souls"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { drawSoulArt } from "./soul-art"

type Ctx = CanvasRenderingContext2D

// the sparkles it leaves behind: where (world), how old (s)
const trail: { x: number; y: number; t: number }[] = []
const TRAIL_LIFE = 0.45
let lastT = 0

/** the flowers: a stem, two leaves and a golden flower; paler while its bird is away */
export function drawGoldFlowers(ctx: Ctx, camX: number, view: ViewRect, time = performance.now() / 1000) {
  for (const n of goldNestsSeen()) {
    const cx = n.x, top = n.y + 30, floor = top + GOLD_BIRD_BOX.h
    if (cx < view.x - 80 || cx > view.x + view.w + 80) continue
    const x = cx - camX, sway = Math.sin(time * 1.3 + cx * 0.01) * 3, hx = x + sway, hy = top + 16
    ctx.save()
    ctx.strokeStyle = "#3f8f4f"; ctx.lineWidth = 4; ctx.lineCap = "round"
    ctx.beginPath(); ctx.moveTo(x, floor); ctx.quadraticCurveTo(x - 6, (floor + hy) / 2, hx, hy + 10); ctx.stroke()
    ctx.fillStyle = "#4fa860"
    ctx.beginPath(); ctx.ellipse(x - 12, floor - 34, 12, 5, -0.5, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.ellipse(x + 10, floor - 52, 11, 4.5, 0.5, 0, Math.PI * 2); ctx.fill()
    ctx.globalAlpha = n.empty ? 0.45 : 1
    if (!n.empty) { ctx.shadowColor = "#ffd34a"; ctx.shadowBlur = 14 }
    ctx.fillStyle = GOLD_SOUL_COLOR
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + time * 0.2; ctx.beginPath(); ctx.ellipse(hx + Math.cos(a) * 9, hy + Math.sin(a) * 9, 8, 5, a, 0, Math.PI * 2); ctx.fill() }
    ctx.shadowBlur = 0
    ctx.fillStyle = "#8a5a00"; ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
}

/** the birds loose now, over everything of the scene */
export function drawGoldBirds(ctx: Ctx, camX: number, view: ViewRect, time = performance.now() / 1000) {
  const dt = Math.max(0, Math.min(0.1, time - lastT)); lastT = time
  for (let i = trail.length - 1; i >= 0; i--) if ((trail[i].t += dt) >= TRAIL_LIFE) trail.splice(i, 1)
  const look = entryOf(originOf("gold", "alive")).look
  for (const b of goldBirdsSeen()) {
    // (it bobs a little while it hovers)
    const y = b.y + (b.mode === "hover" || b.mode === "tired" ? Math.sin(time * 6 + b.n) * 3 : 0)
    if (Math.hypot(b.vx, b.vy) > 200 && trail.length < 160 && Math.random() < dt * 60) trail.push({ x: b.x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, t: 0 })
    if (b.x < view.x - 60 || b.x > view.x + view.w + 60) continue
    const x = b.x - camX
    ctx.save()
    const g = ctx.createRadialGradient(x, y, 2, x, y, 34)
    g.addColorStop(0, "rgba(255,225,120,0.55)"); g.addColorStop(1, "rgba(255,210,60,0)")
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 34, 0, Math.PI * 2); ctx.fill()
    // tired: it droops and its wings slow down
    if (b.mode === "tired") ctx.globalAlpha = 0.8
    drawSoulArt(ctx, x, y, b.face, b.mode === "tired" ? time * 0.35 : time, look)
    ctx.restore()
  }
  for (const s of trail) {
    if (s.x < view.x - 20 || s.x > view.x + view.w + 20) continue
    const k = 1 - s.t / TRAIL_LIFE
    ctx.globalAlpha = k * 0.9; ctx.fillStyle = "#fff3b0"
    ctx.fillRect(s.x - camX - 1.5 * k, s.y - 1.5 * k, 3 * k, 3 * k)
  }
  ctx.globalAlpha = 1
}
