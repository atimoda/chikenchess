// Canvas 2D renderer for realistic fireworks (lib/pigchicken/fireworks.ts) and the Lançador de fogos element.
// Uses additive ("lighter") blending for incandescent cores, tapered trails, flashes and subtle illuminated smoke,
// avoiding expensive shadowBlur so it stays smooth across all graphic quality tiers.
import type { FireworkSystem } from "@/lib/pigchicken/fireworks"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import type { Ctx } from "./shared"

const inView = (x: number, y: number, view: ViewRect, pad = 120) =>
  x >= view.x - pad && x <= view.x + view.w + pad && y >= view.y - pad && y <= view.y + view.h + pad

export function drawFireworks(ctx: Ctx, sys: FireworkSystem, camX: number, view: ViewRect, nowSec = 0) {
  if (!sys.active) return
  ctx.save()

  // 1. Subtle illuminated smoke puffs (normal blending, behind the additive light)
  for (const f of sys.flashes) {
    if (f.t >= f.smokeLife) continue
    if (!inView(f.x, f.y, view, f.radius * 2)) continue
    const sx = f.x - camX
    const sy = f.y - f.t * 16
    const u = f.t / f.smokeLife
    const alpha = Math.sin(Math.min(1, u * 3) * Math.PI * 0.5) * (1 - u) * 0.08
    if (alpha <= 0.003) continue
    const rad = f.radius * (0.45 + 0.75 * u)
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad)
    const lit = f.t < f.life * 1.4
    g.addColorStop(0, lit ? f.color : "#b8c4d0")
    g.addColorStop(1, "rgba(0,0,0,0)")
    ctx.globalAlpha = alpha
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(sx, sy, rad, 0, Math.PI * 2)
    ctx.fill()
  }

  // 2. Additive light layer: flashes, rising rockets, gunpowder sparks and burst stars
  ctx.globalCompositeOperation = "lighter"
  ctx.lineCap = "round"

  // Burst flashes
  for (const f of sys.flashes) {
    if (f.t >= f.life) continue
    if (!inView(f.x, f.y, view, f.radius * 1.5)) continue
    const sx = f.x - camX
    const u = f.t / f.life
    const inv = 1 - u
    const rad = f.radius * (0.35 + 0.85 * Math.sqrt(u))
    const g = ctx.createRadialGradient(sx, f.y, 0, sx, f.y, rad)
    g.addColorStop(0, "#ffffff")
    g.addColorStop(0.28, f.color)
    g.addColorStop(1, "rgba(0,0,0,0)")
    ctx.globalAlpha = inv * inv * 0.75
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(sx, f.y, rad, 0, Math.PI * 2)
    ctx.fill()
  }

  // Rising rockets
  for (const r of sys.rockets) {
    if (!inView(r.x, r.y, view, 140)) continue
    const pts = r.trail
    const m = pts.length / 2
    if (m >= 2) {
      ctx.strokeStyle = "#ffd98e"
      for (let i = 1; i < m; i++) {
        const frac = i / (m - 1)
        ctx.globalAlpha = frac * frac * 0.75
        ctx.lineWidth = 1 + frac * 2.2
        ctx.beginPath()
        ctx.moveTo(pts[i * 2 - 2] - camX, pts[i * 2 - 1])
        ctx.lineTo(pts[i * 2] - camX, pts[i * 2 + 1])
        ctx.stroke()
      }
    }
    const sx = r.x - camX
    ctx.globalAlpha = 0.35
    ctx.fillStyle = "#ffbe55"
    ctx.beginPath()
    ctx.arc(sx, r.y, 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 0.95
    ctx.fillStyle = "#ffffff"
    ctx.beginPath()
    ctx.arc(sx, r.y, 2.6, 0, Math.PI * 2)
    ctx.fill()
  }

  // Gunpowder sparks
  for (const p of sys.sparks) {
    if (!inView(p.x, p.y, view, 40)) continue
    const k = p.life / p.maxLife
    const sx = p.x - camX
    ctx.globalAlpha = k * 0.85
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(sx, p.y, p.size * (0.4 + 0.6 * k), 0, Math.PI * 2)
    ctx.fill()
  }

  // Burst stars with tapered trails, soft glow, hot white core and organic twinkle
  for (const s of sys.stars) {
    if (!inView(s.x, s.y, view, 100)) continue
    const lifeFrac = Math.max(0, s.life / s.maxLife)
    const age = 1 - lifeFrac
    // Fade curve: bright most of its life, then smooth burn-out
    let alpha = lifeFrac > 0.35 ? 1 : Math.pow(lifeFrac / 0.35, 1.35)
    if (s.strobe) {
      alpha *= Math.sin(nowSec * 65 + s.phase) > -0.1 ? 1 : 0.15
    } else if (s.twinkle > 0 && age > 0.45) {
      const tw = 0.55 + 0.45 * Math.sin(nowSec * 28 + s.phase * 7)
      alpha *= 1 - s.twinkle * (age - 0.45) * 1.4 * (1 - tw)
    }
    alpha *= s.depth
    if (alpha <= 0.02) continue

    const pts = s.trail
    const m = pts.length / 2
    if (m >= 2) {
      ctx.strokeStyle = s.color
      for (let i = 1; i < m; i++) {
        const f = i / (m - 1)
        ctx.globalAlpha = alpha * f * f * 0.58
        ctx.lineWidth = Math.max(0.7, s.size * (0.2 + 0.72 * f))
        ctx.beginPath()
        ctx.moveTo(pts[i * 2 - 2] - camX, pts[i * 2 - 1])
        ctx.lineTo(pts[i * 2] - camX, pts[i * 2 + 1])
        ctx.stroke()
      }
    }

    const sx = s.x - camX
    const sz = s.size * (0.55 + 0.45 * lifeFrac)
    // Soft outer halo
    ctx.globalAlpha = alpha * 0.24
    ctx.fillStyle = s.color
    ctx.beginPath()
    ctx.arc(sx, s.y, sz * 2.8, 0, Math.PI * 2)
    ctx.fill()
    // Star body
    ctx.globalAlpha = Math.min(1, alpha * 0.92)
    ctx.fillStyle = s.color
    ctx.beginPath()
    ctx.arc(sx, s.y, sz, 0, Math.PI * 2)
    ctx.fill()
    // Hot incandescent core while young
    if (age < 0.65) {
      ctx.globalAlpha = Math.min(1, alpha * (1 - age / 0.65) * 0.95)
      ctx.fillStyle = s.core
      ctx.beginPath()
      ctx.arc(sx, s.y, sz * 0.52, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  ctx.restore()
}

// Draws the Lançador de fogos (mortar tube) in the world canvas
export function drawFireworkLauncher(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  firing = false,
  nowSec = 0,
) {
  ctx.save()
  ctx.translate(x, y)
  const cx = w / 2

  // Wooden base stand
  ctx.fillStyle = "#3a271c"
  ctx.strokeStyle = "#1c120d"
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(4, h - 14, w - 8, 14, 4)
  ctx.fill()
  ctx.stroke()

  // Mortar tube body (crimson-iron festive cylinder)
  const tw = 22, th = h - 12
  const tx = cx - tw / 2, ty = 2
  const grad = ctx.createLinearGradient(tx, 0, tx + tw, 0)
  grad.addColorStop(0, "#4a1925")
  grad.addColorStop(0.35, "#9e2a3b")
  grad.addColorStop(0.7, "#6b1d2b")
  grad.addColorStop(1, "#321019")
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.roundRect(tx, ty, tw, th, 4)
  ctx.fill()
  ctx.strokeStyle = "#1f0a10"
  ctx.lineWidth = 1.8
  ctx.stroke()

  // Golden bands
  ctx.fillStyle = "#e6b84c"
  ctx.fillRect(tx - 1, ty + 8, tw + 2, 4)
  ctx.fillRect(tx - 1, ty + th - 16, tw + 2, 4)

  // Rim at the mouth
  ctx.fillStyle = "#221a1e"
  ctx.beginPath()
  ctx.ellipse(cx, ty + 2, tw / 2 + 1, 4.5, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = "#e6b84c"
  ctx.lineWidth = 1.4
  ctx.stroke()

  // Small fuse spark on the side when firing or subtle ember
  if (firing) {
    const glow = 0.55 + 0.45 * Math.sin(nowSec * 36)
    ctx.globalCompositeOperation = "lighter"
    const mg = ctx.createRadialGradient(cx, ty + 2, 1, cx, ty + 2, 18)
    mg.addColorStop(0, "#ffffff")
    mg.addColorStop(0.4, "#ffd166")
    mg.addColorStop(1, "rgba(0,0,0,0)")
    ctx.globalAlpha = glow
    ctx.fillStyle = mg
    ctx.beginPath()
    ctx.arc(cx, ty + 2, 18, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
}
