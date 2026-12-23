// The weather on a canvas: the drops of each kind of rain, the gusts' streaks and leaves, the hurricane's funnel, the
// far lightning and the eggs of the rain of eggs (whole, broken and golden).
import type { WeatherPlay } from "@/components/pigchicken/weather-play"
import { boltPath } from "@/lib/pigchicken/shock"
import { spinRadiusAt, type Gust, type RainKind, type Spin } from "@/lib/pigchicken/weather"
import { WORLD_GROUND_Y } from "@/lib/pigchicken/world"

type Ctx = CanvasRenderingContext2D
export type Drop = { x: number; y: number; z: number; s: number }
export type View = { x: number; y: number; w: number; h: number }
const NOTE_COLORS = ["#ff6b81", "#ffd166", "#7bd88f", "#4cc9f0", "#c77dff"]
// how fast each kind falls (1: water), its colour and how opaque
export const DROP: Record<RainKind, { fall: number; color: string; alpha: number; count: number }> = {
  water: { fall: 1, color: "#c4d8ee", alpha: 0.5, count: 1 },
  acid: { fall: 0.85, color: "#b4f04a", alpha: 0.55, count: 0.9 },
  notes: { fall: 0.3, color: "#ffffff", alpha: 0.85, count: 0.22 },
  hail: { fall: 1.15, color: "#eef7ff", alpha: 0.9, count: 0.5 },
  eggs: { fall: 0.9, color: "#cfe0ee", alpha: 0.4, count: 0.6 },
}

/** The drops of one plane, all in one go. size: how near the plane is (0 far to 1 front); vx, vy: their speed (px/s). */
export function drawDrops(ctx: Ctx, kind: RainKind, drops: readonly Drop[], n: number, size: number, level: number, vx: number, vy: number) {
  const d = DROP[kind], speed = Math.hypot(vx, vy) || 1, ux = vx / speed, uy = vy / speed
  ctx.globalAlpha = d.alpha * level * (0.45 + 0.55 * size)
  if (kind === "notes") {
    ctx.textAlign = "center"; ctx.textBaseline = "middle"
    for (let c = 0; c < NOTE_COLORS.length; c++) {
      ctx.fillStyle = NOTE_COLORS[c]
      ctx.font = `bold ${Math.round(9 + 17 * size)}px sans-serif`
      for (let i = c; i < n; i += NOTE_COLORS.length) ctx.fillText(i % 2 ? "♪" : "♫", drops[i].x, drops[i].y)
    }
    return
  }
  if (kind === "hail") {
    ctx.fillStyle = d.color; ctx.beginPath()
    for (let i = 0; i < n; i++) { const o = drops[i], r = (0.8 + 2.6 * size) * (0.6 + 0.6 * o.z); ctx.moveTo(o.x + r, o.y); ctx.arc(o.x, o.y, r, 0, 6.283) }
    ctx.fill()
    return
  }
  ctx.strokeStyle = d.color; ctx.lineCap = "round"; ctx.lineWidth = 0.7 + 1.2 * size
  ctx.beginPath()
  for (let i = 0; i < n; i++) { const o = drops[i], len = (7 + 30 * size) * (0.6 + 0.7 * o.z); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x - ux * len, o.y - uy * len) }
  ctx.stroke()
}
/** Small splashes where the rain meets the ground (y on the screen). */
export function drawSplashes(ctx: Ctx, kind: RainKind, W: number, y: number, level: number, zoom: number, t: number) {
  if (kind === "notes" || level <= 0) return
  const n = Math.round(W / 26 * level), beat = Math.floor(t * 9), k = t * 9 - beat
  ctx.globalAlpha = 0.5 * (1 - k) * level; ctx.strokeStyle = DROP[kind].color; ctx.lineWidth = 1.1
  ctx.beginPath()
  for (let i = 0; i < n; i++) {
    const h = Math.sin(i * 127.1 + beat * 311.7) * 43758.5, x = (h - Math.floor(h)) * W, r = (2 + 5 * k) * zoom
    if (kind === "hail") { const up = Math.sin(k * 3.14) * 14 * zoom; ctx.moveTo(x + 1.5, y - up); ctx.arc(x, y - up, 1.8, 0, 6.283); continue }
    ctx.moveTo(x + r, y); ctx.ellipse(x, y, r, r * 0.35, 0, 0, 6.283)
  }
  ctx.stroke()
}

/** A gust, in world units: long curved streaks of air and a few leaves that go with it. */
export function drawGust(ctx: Ctx, g: Gust, t: number, view: View) {
  if (g.x + g.rx * 1.6 < view.x || g.x - g.rx * 1.6 > view.x + view.w) return
  const dir = Math.sign(g.vx) || 1, strong = Math.min(1.3, Math.abs(g.vx) / 760)
  ctx.lineCap = "round"; ctx.strokeStyle = "#eaf3f7"
  for (let i = 0; i < 26; i++) {
    const a = Math.sin(g.seed + i * 12.9) * 0.5 + 0.5, b = Math.sin(g.seed * 1.3 + i * 78.2) * 0.5 + 0.5
    const run = (a + t * (0.5 + 0.5 * b) * strong) % 1, x = g.x + dir * (run * 2 - 1) * g.rx * 1.2, y = g.y + (b * 2 - 1) * g.ry
    // strongest in the middle of the gust
    const k = Math.exp(-(((x - g.x) / g.rx) ** 2 + ((y - g.y) / g.ry) ** 2))
    const len = (90 + 150 * a) * strong * dir
    ctx.globalAlpha = 0.7 * g.level * k * Math.sin(Math.PI * run)
    ctx.lineWidth = 1.2 + 2 * k
    ctx.beginPath(); ctx.moveTo(x - len, y); ctx.bezierCurveTo(x - len * 0.6, y - 12, x - len * 0.3, y + 10, x, y)
    // some of them curl at the tip
    if (i % 4 === 0) ctx.arc(x, y - 12, 12, Math.PI / 2, dir > 0 ? -Math.PI * 0.9 : Math.PI * 1.9, dir > 0)
    ctx.stroke()
  }
  for (let i = 0; i < 7; i++) {
    const a = Math.sin(g.seed * 2.1 + i * 33.7) * 0.5 + 0.5, run = (a + t * 0.9 * strong) % 1
    const x = g.x + dir * (run * 2 - 1) * g.rx, y = g.y + Math.sin(run * 9 + i) * g.ry * 0.5
    ctx.save(); ctx.globalAlpha = 0.85 * g.level * Math.sin(Math.PI * run); ctx.fillStyle = i % 2 ? "#7d9a4a" : "#b98a3c"
    ctx.translate(x, y); ctx.rotate(t * 9 + i * 2); ctx.beginPath(); ctx.ellipse(0, 0, 8, 3.2, 0, 0, 6.283); ctx.fill(); ctx.restore()
  }
}

/** The hurricane, in world units: rings of dust turning round its axis, wider at the top, and what it carries. */
export function drawSpin(ctx: Ctx, s: Spin, t: number, view: View) {
  if (s.x + s.r * 1.5 < view.x || s.x - s.r * 1.5 > view.x + view.w) return
  const rings = 24
  ctx.save(); ctx.lineCap = "round"
  for (let i = rings; i >= 0; i--) {
    const k = i / rings, y = WORLD_GROUND_Y - k * s.h, r = spinRadiusAt(s, y), sway = Math.sin(t * 1.6 + k * 4) * 26 * k
    const turn = -t * s.w * (1.5 - 0.6 * k) + i * 0.9, ry = Math.max(6, r * 0.17)
    ctx.globalAlpha = 0.13 * s.level; ctx.fillStyle = "#8f98a6"
    ctx.beginPath(); ctx.ellipse(s.x + sway, y, r, ry, 0, 0, 6.283); ctx.fill()
    ctx.globalAlpha = 0.55 * s.level; ctx.strokeStyle = i % 3 ? "#c3cad3" : "#7b8593"; ctx.lineWidth = 3 + 4 * k
    ctx.beginPath(); ctx.ellipse(s.x + sway, y, r, ry, 0, turn, turn + 1.7); ctx.stroke()
    ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(s.x + sway, y, r * 0.8, ry * 0.8, 0, turn + 3, turn + 4.6); ctx.stroke()
  }
  for (let i = 0; i < 26; i++) {
    const k = ((i * 0.618) + t * 0.12) % 1, y = WORLD_GROUND_Y - k * s.h, r = spinRadiusAt(s, y), a = t * s.w * 1.1 + i * 2.4
    const depth = Math.sin(a)
    ctx.globalAlpha = (0.55 + 0.35 * depth) * s.level * Math.sin(Math.PI * k); ctx.fillStyle = i % 3 ? "#6b5a45" : "#7d9a4a"
    ctx.save(); ctx.translate(s.x + Math.cos(a) * r * 1.05, y + depth * r * 0.17); ctx.rotate(a * 2); ctx.fillRect(-6, -2.5, 12, 5); ctx.restore()
  }
  // the dust at its foot
  ctx.globalAlpha = 0.3 * s.level; ctx.fillStyle = "#a39781"
  for (let i = 0; i < 7; i++) { const a = t * s.w * 0.7 + i; ctx.beginPath(); ctx.ellipse(s.x + Math.cos(a) * s.r * 0.45, WORLD_GROUND_Y - 12 - 10 * Math.sin(a * 1.3), 60, 22, 0, 0, 6.283); ctx.fill() }
  ctx.restore()
}

/** A lightning far behind, on the screen: from the top down to y. k: 0 (just fell) to 1 (gone). */
export function drawFarBolt(ctx: Ctx, x: number, y: number, seed: number, k: number, now: number) {
  const { main, forks } = boltPath(x + (seed % 160) - 80, -20, x, y, seed, Math.floor(now / 70), 0.12)
  const line = (pts: { x: number; y: number }[]) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke() }
  ctx.globalAlpha = 1 - k * k; ctx.lineCap = "round"; ctx.lineJoin = "round"
  ctx.strokeStyle = "rgba(170,160,255,0.45)"; ctx.lineWidth = 7; line(main)
  ctx.strokeStyle = "#f4f1ff"; ctx.lineWidth = 2; line(main); ctx.lineWidth = 1; forks.forEach(line)
}

/** The eggs in the air and the broken ones on the ground. */
export function drawEggs(ctx: Ctx, w: WeatherPlay, camX: number, view: View) {
  const seen = (x: number) => x > view.x - 60 && x < view.x + view.w + 60
  for (const s of w.splats) {
    if (!seen(s.x)) continue
    const k = Math.min(1, s.t / 0.12), x = s.x - camX
    ctx.save(); ctx.globalAlpha = Math.min(1, (9 - s.t) / 2)
    ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.beginPath(); ctx.ellipse(x, s.y - 2, 34 * k, 5, 0, 0, 6.283); ctx.fill()
    ctx.fillStyle = "#ffc52e"; ctx.beginPath(); ctx.ellipse(x + (s.seed % 16) - 8, s.y - 4, 11 * k, 5, 0, 0, 6.283); ctx.fill()
    ctx.restore()
  }
  for (const e of w.eggs) {
    if (!seen(e.x)) continue
    ctx.save(); ctx.translate(e.x - camX, e.y); ctx.rotate(e.y / 130 + e.seed)
    ctx.fillStyle = e.gold ? "#ffd23f" : "#fff6e6"; ctx.strokeStyle = e.gold ? "#a87400" : "#b9a98c"; ctx.lineWidth = 1.5
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 12, 0, 0, 6.283); ctx.fill(); ctx.stroke(); ctx.restore()
  }
}
