// The hummingbirds loose in the world (lib/pigchicken/gold-bird.ts): each one's flower, in its colours, and the bird
// itself while it is loose: the souls' own drawing, with a glow and a trail of sparkles when it darts.
import { GOLD_BIRD_BOX, type HummerId } from "@/lib/pigchicken/gold-bird"
import { goldBirdsSeen, goldNestsSeen } from "@/lib/pigchicken/gold-bird-store"
import { hummerEntry, type SoulLook } from "@/lib/pigchicken/soul-library"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { stampHalo } from "./pixel-sprite"
import { drawSoulArt } from "./soul-art"

type Ctx = CanvasRenderingContext2D

// the sparkles it leaves behind: where (world), how old (s)
const trail: { x: number; y: number; t: number; color: string }[] = []
const TRAIL_LIFE = 0.45
let lastT = 0

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const apart = (a: string, b: string) => { const p = rgb(a), q = rgb(b); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) }
/** The flower of a hummingbird, in its colours: the petals its back's and its belly's by turns, the middle its
 * throat's or its tail's (the one that stands out more from the petals). The Beija-flor-dourado's is all gold. */
export function flowerColours(kind: HummerId, look: SoulLook = hummerEntry(kind).look) {
  if (kind === "gold") return { petals: [look.body, look.body], middle: "#8a5a00", glow: look.throat ?? look.body }
  const petals = [look.body, look.belly], shows = (c: string) => Math.min(...petals.map(p => apart(p, c)))
  const throat = look.throat ?? look.belly, tail = look.tail ?? look.wing
  return { petals, middle: shows(throat) >= shows(tail) ? throat : tail, glow: look.cheek ?? look.belly }
}

/** the flowers: a stem, two leaves and a flower; paler while its bird is away */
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
    const c = flowerColours(n.params.kind)
    ctx.globalAlpha = n.empty ? 0.45 : 1
    if (!n.empty) { ctx.shadowColor = c.glow; ctx.shadowBlur = 14 }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + time * 0.2; ctx.fillStyle = c.petals[i % 2]; ctx.beginPath(); ctx.ellipse(hx + Math.cos(a) * 9, hy + Math.sin(a) * 9, 8, 5, a, 0, Math.PI * 2); ctx.fill() }
    ctx.shadowBlur = 0
    ctx.fillStyle = c.middle; ctx.beginPath(); ctx.arc(hx, hy, 5, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
}

/** the birds loose now, over everything of the scene */
export function drawGoldBirds(ctx: Ctx, camX: number, view: ViewRect, time = performance.now() / 1000) {
  const dt = Math.max(0, Math.min(0.1, time - lastT)); lastT = time
  for (let i = trail.length - 1; i >= 0; i--) if ((trail[i].t += dt) >= TRAIL_LIFE) trail.splice(i, 1)
  for (const b of goldBirdsSeen()) {
    const look = hummerEntry(b.kind).look, glow = flowerColours(b.kind, look).glow
    // (it bobs a little while it hovers)
    const y = b.y + (b.mode === "hover" || b.mode === "tired" ? Math.sin(time * 6 + b.n) * 3 : 0)
    if (Math.hypot(b.vx, b.vy) > 200 && trail.length < 160 && Math.random() < dt * 60) trail.push({ x: b.x + (Math.random() - 0.5) * 8, y: y + (Math.random() - 0.5) * 8, t: 0, color: glow })
    if (b.x < view.x - 60 || b.x > view.x + view.w + 60) continue
    const x = b.x - camX
    ctx.save()
    stampHalo(ctx, x, y, 40, `${glow}80`, `${glow}00`, 0.05)
    // tired: it droops and its wings slow down
    if (b.mode === "tired") ctx.globalAlpha = 0.8
    drawSoulArt(ctx, x, y, b.face, b.mode === "tired" ? time * 0.35 : time, look)
    ctx.restore()
  }
  for (const s of trail) {
    if (s.x < view.x - 20 || s.x > view.x + view.w + 20) continue
    const k = 1 - s.t / TRAIL_LIFE
    ctx.globalAlpha = k * 0.9; ctx.fillStyle = s.color
    ctx.fillRect(s.x - camX - 1.5 * k, s.y - 1.5 * k, 3 * k, 3 * k)
  }
  ctx.globalAlpha = 1
}
