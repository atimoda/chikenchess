// Photorealistic Canvas 2D renderer for fireworks (lib/pigchicken/fireworks.ts) and the Lançador de fogos element.
// Uses cached offscreen optical-bloom sprites, additive ("lighter") blending, dual-layer incandescent trails,
// color-shifting crossfades, subtle starburst diffraction flares, ambient sky glow and dynamically lit smoke puffs.
import type { FireworkSystem } from "@/lib/pigchicken/fireworks"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import type { Ctx } from "./shared"

const inView = (x: number, y: number, view: ViewRect, pad = 160) =>
  x >= view.x - pad && x <= view.x + view.w + pad && y >= view.y - pad && y <= view.y + view.h + pad

// ---------- Offscreen optical-bloom sprite cache ----------
// Drawing pre-rendered Gaussian radial glow sprites is both far softer/more cinematic AND much faster than
// calling createRadialGradient or shadowBlur per particle.
const SPRITE_SIZE = 64
const glowCache = new Map<string, HTMLCanvasElement>()

function parseHex(hex: string): [number, number, number] {
  const h = hex.startsWith("#") ? hex.slice(1) : hex
  if (h.length === 3) {
    return [parseInt(h[0] + h[0], 16) || 255, parseInt(h[1] + h[1], 16) || 255, parseInt(h[2] + h[2], 16) || 255]
  }
  if (h.length >= 6) {
    return [parseInt(h.slice(0, 2), 16) || 0, parseInt(h.slice(2, 4), 16) || 0, parseInt(h.slice(4, 6), 16) || 0]
  }
  return [255, 224, 140]
}

function getGlowSprite(color: string): HTMLCanvasElement | null {
  if (typeof document === "undefined") return null
  const hit = glowCache.get(color)
  if (hit) return hit
  if (glowCache.size >= 64) {
    const first = glowCache.keys().next().value
    if (first) glowCache.delete(first)
  }
  const c = document.createElement("canvas")
  c.width = SPRITE_SIZE
  c.height = SPRITE_SIZE
  const gctx = c.getContext("2d")
  if (!gctx) return null
  const half = SPRITE_SIZE / 2
  const [r, g, b] = parseHex(color)
  const grad = gctx.createRadialGradient(half, half, 0, half, half, half)
  grad.addColorStop(0.0, "rgba(255, 255, 255, 1)")
  grad.addColorStop(0.14, `rgba(${Math.min(255, r + 90)}, ${Math.min(255, g + 90)}, ${Math.min(255, b + 90)}, 0.95)`)
  grad.addColorStop(0.32, `rgba(${r}, ${g}, ${b}, 0.52)`)
  grad.addColorStop(0.62, `rgba(${r}, ${g}, ${b}, 0.14)`)
  grad.addColorStop(1.0, `rgba(${r}, ${g}, ${b}, 0)`)
  gctx.fillStyle = grad
  gctx.fillRect(0, 0, SPRITE_SIZE, SPRITE_SIZE)
  glowCache.set(color, c)
  return c
}

// Draws a thin 4-point optical diffraction cross (starburst) for bright bursts & peak stars
function drawStarburst(ctx: Ctx, x: number, y: number, len: number, color: string, alpha: number) {
  if (alpha <= 0.02 || len < 4) return
  ctx.globalAlpha = alpha
  ctx.strokeStyle = color
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(x - len, y); ctx.lineTo(x + len, y)
  ctx.moveTo(x, y - len); ctx.lineTo(x, y + len)
  ctx.stroke()
  ctx.globalAlpha = alpha * 0.55
  ctx.strokeStyle = "#ffffff"
  ctx.lineWidth = 1
  const d = len * 0.45
  ctx.beginPath()
  ctx.moveTo(x - d, y - d); ctx.lineTo(x + d, y + d)
  ctx.moveTo(x - d, y + d); ctx.lineTo(x + d, y - d)
  ctx.stroke()
}

export function drawFireworks(ctx: Ctx, sys: FireworkSystem, camX: number, view: ViewRect, nowSec = 0) {
  if (!sys.active) return
  ctx.save()

  // 1. Multi-puff volumetric smoke clouds (normal blending, behind the additive light)
  // Older smoke puffs catch light from nearby newly exploding shells!
  for (const f of sys.flashes) {
    if (f.t >= f.smokeLife) continue
    if (!inView(f.x, f.y, view, f.radius * 2.5)) continue
    const u = f.t / f.smokeLife
    const fadeIn = Math.min(1, u * 4.5)
    const fadeOut = Math.pow(1 - u, 1.4)
    const baseAlpha = fadeIn * fadeOut * (f.skyGlow ? 0.085 : 0.055)
    if (baseAlpha <= 0.003) continue

    // Check if this puff is illuminated by itself or a nearby active flash
    let litColor = f.t < f.life * 1.8 ? f.color : ""
    let litStrength = f.t < f.life * 1.8 ? (1 - f.t / (f.life * 1.8)) : 0
    if (litStrength < 0.7) {
      for (const other of sys.flashes) {
        if (other === f || other.t >= other.life * 1.5 || !other.skyGlow) continue
        const dist = Math.hypot(other.x - f.x, other.y - f.y)
        if (dist < 460) {
          const s = (1 - dist / 460) * (1 - other.t / (other.life * 1.5))
          if (s > litStrength) { litStrength = s; litColor = other.color }
        }
      }
    }

    const sx = f.x - camX
    const sy = f.y - f.t * 14
    const rad = f.radius * (0.48 + 0.85 * Math.sqrt(u))
    const puffs = f.skyGlow ? 3 : 1
    for (let p = 0; p < puffs; p++) {
      const ang = p * 2.1 + (f.x * 0.01)
      const ox = p === 0 ? 0 : Math.cos(ang) * rad * 0.34
      const oy = p === 0 ? 0 : Math.sin(ang) * rad * 0.22
      const pr = rad * (p === 0 ? 1 : 0.72)
      const g = ctx.createRadialGradient(sx + ox, sy + oy, 0, sx + ox, sy + oy, pr)
      g.addColorStop(0, litStrength > 0.12 && litColor ? litColor : "#9aa8b8")
      g.addColorStop(0.55, litStrength > 0.25 && litColor ? litColor : "#6e7a8a")
      g.addColorStop(1, "rgba(0,0,0,0)")
      ctx.globalAlpha = baseAlpha * (1 + litStrength * 0.8) * (p === 0 ? 1 : 0.65)
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.arc(sx + ox, sy + oy, pr, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // 2. Additive light layer: ambient sky glow, burst flashes, rising rockets, glitter sparks and bloom stars
  ctx.globalCompositeOperation = "lighter"
  ctx.lineCap = "round"
  ctx.lineJoin = "round"

  // Burst flashes + ambient sky illumination + diffraction starburst
  for (const f of sys.flashes) {
    if (f.t >= f.life) continue
    if (!inView(f.x, f.y, view, f.radius * 3.2)) continue
    const sx = f.x - camX
    const u = f.t / f.life
    const inv = 1 - u

    // Soft ambient sky glow illuminating surrounding sky/clouds
    if (f.skyGlow) {
      const skyR = f.radius * (2.6 + 0.9 * u)
      const sg = ctx.createRadialGradient(sx, f.y, 0, sx, f.y, skyR)
      sg.addColorStop(0, f.color)
      sg.addColorStop(0.45, f.color)
      sg.addColorStop(1, "rgba(0,0,0,0)")
      ctx.globalAlpha = inv * 0.16
      ctx.fillStyle = sg
      ctx.beginPath()
      ctx.arc(sx, f.y, skyR, 0, Math.PI * 2)
      ctx.fill()
    }

    // Core detonation flash
    const rad = f.radius * (0.32 + 0.88 * Math.sqrt(u))
    const g = ctx.createRadialGradient(sx, f.y, 0, sx, f.y, rad)
    g.addColorStop(0, "#ffffff")
    g.addColorStop(0.22, "#fff5db")
    g.addColorStop(0.42, f.color)
    g.addColorStop(1, "rgba(0,0,0,0)")
    ctx.globalAlpha = inv * inv * 0.88
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(sx, f.y, rad, 0, Math.PI * 2)
    ctx.fill()

    // Crisp optical starburst on initial detonation
    if (f.skyGlow && u < 0.65) {
      drawStarburst(ctx, sx, f.y, f.radius * (0.45 + 0.55 * u), f.color, Math.pow(1 - u / 0.65, 1.5) * 0.65)
    }
  }

  // Rising rockets with glowing golden charcoal tails
  const rocketSprite = getGlowSprite("#ffbe55")
  for (const r of sys.rockets) {
    if (!inView(r.x, r.y, view, 160)) continue
    const pts = r.trail
    const m = pts.length / 2
    if (m >= 2) {
      // Soft outer warm glow ribbon
      ctx.strokeStyle = "#ff9a3c"
      for (let i = 1; i < m; i++) {
        const frac = i / (m - 1)
        ctx.globalAlpha = frac * frac * 0.28
        ctx.lineWidth = (r.heavyTail ? 5.5 : 3.6) * frac
        ctx.beginPath()
        ctx.moveTo(pts[i * 2 - 2] - camX, pts[i * 2 - 1])
        ctx.lineTo(pts[i * 2] - camX, pts[i * 2 + 1])
        ctx.stroke()
      }
      // Hot golden-white core streak
      for (let i = 1; i < m; i++) {
        const frac = i / (m - 1)
        ctx.strokeStyle = frac > 0.72 ? "#fff4d4" : "#ffd078"
        ctx.globalAlpha = frac * frac * 0.88
        ctx.lineWidth = (r.heavyTail ? 2.8 : 1.9) * (0.3 + 0.7 * frac)
        ctx.beginPath()
        ctx.moveTo(pts[i * 2 - 2] - camX, pts[i * 2 - 1])
        ctx.lineTo(pts[i * 2] - camX, pts[i * 2 + 1])
        ctx.stroke()
      }
    }
    const sx = r.x - camX
    const glowR = r.heavyTail ? 16 : 12
    if (rocketSprite) {
      ctx.globalAlpha = 0.92
      ctx.drawImage(rocketSprite, sx - glowR, r.y - glowR, glowR * 2, glowR * 2)
    } else {
      ctx.globalAlpha = 0.95
      ctx.fillStyle = "#ffffff"
      ctx.beginPath()
      ctx.arc(sx, r.y, 2.8, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Glitter & charcoal sparks (streaked along velocity + organic twinkle)
  for (const p of sys.sparks) {
    if (!inView(p.x, p.y, view, 50)) continue
    const k = p.life / p.maxLife
    let a = k * k * 0.92
    if (p.twinkle) a *= 0.4 + 0.6 * Math.abs(Math.sin(nowSec * 42 + p.x * 0.37 + p.y * 0.19))
    if (a <= 0.03) continue
    const sx = p.x - camX
    const sz = p.size * (0.45 + 0.55 * k)
    // Tiny directional ember streak
    ctx.globalAlpha = a * 0.65
    ctx.strokeStyle = p.color
    ctx.lineWidth = Math.max(0.8, sz * 0.75)
    ctx.beginPath()
    ctx.moveTo(sx - p.vx * 0.022, p.y - p.vy * 0.022)
    ctx.lineTo(sx, p.y)
    ctx.stroke()
    // Bright pinpoint tip
    ctx.globalAlpha = Math.min(1, a)
    ctx.fillStyle = k > 0.65 ? "#ffffff" : p.color
    ctx.beginPath()
    ctx.arc(sx, p.y, sz * 0.62, 0, Math.PI * 2)
    ctx.fill()
  }

  // Burst stars: dual-layer glowing tails, color-shift optical bloom sprites and micro diffraction crosses
  for (const s of sys.stars) {
    if (!inView(s.x, s.y, view, 120)) continue
    const lifeFrac = Math.max(0, s.life / s.maxLife)
    const age = 1 - lifeFrac
    // Smooth burn-out curve
    let alpha = lifeFrac > 0.32 ? 1 : Math.pow(lifeFrac / 0.32, 1.45)
    let strobeFlash = false
    if (s.strobe) {
      const on = Math.sin(nowSec * 72 + s.phase) > -0.15
      alpha *= on ? 1.15 : 0.1
      strobeFlash = on
    } else if (s.strobeLate && age > 0.62) {
      const on = Math.sin(nowSec * 48 + s.phase * 5) > 0.05
      alpha *= on ? 1.12 : 0.18
      strobeFlash = on
    } else if (s.twinkle > 0 && age > 0.42) {
      const tw = 0.52 + 0.48 * Math.sin(nowSec * 30 + s.phase * 7)
      alpha *= 1 - s.twinkle * (age - 0.42) * 1.45 * (1 - tw)
    }
    alpha *= s.depth
    if (alpha <= 0.02) continue

    // Color shift factor: transitions smoothly from `s.color` to `s.colorEnd` across age 0.45..0.85
    const shift = s.colorEnd !== s.color ? Math.max(0, Math.min(1, (age - 0.45) / 0.4)) : 0

    // Dual-layer tapered tail
    const pts = s.trail
    const m = pts.length / 2
    if (m >= 2) {
      // Soft outer glow sheath along the tail
      ctx.strokeStyle = shift > 0.6 ? s.colorEnd : s.tailColor
      for (let i = 1; i < m; i++) {
        const f = i / (m - 1)
        const f2 = f * f
        ctx.globalAlpha = Math.min(1, alpha * f2 * 0.22)
        ctx.lineWidth = Math.max(1.2, s.size * (0.5 + 1.45 * f))
        ctx.beginPath()
        ctx.moveTo(pts[i * 2 - 2] - camX, pts[i * 2 - 1])
        ctx.lineTo(pts[i * 2] - camX, pts[i * 2 + 1])
        ctx.stroke()
      }
      // Crisp hot core ribbon
      for (let i = 1; i < m; i++) {
        const f = i / (m - 1)
        const f2 = f * f
        ctx.strokeStyle = f > 0.82 && age < 0.5 ? s.core : (shift > 0.5 ? s.colorEnd : s.tailColor)
        ctx.globalAlpha = Math.min(1, alpha * f2 * 0.74)
        ctx.lineWidth = Math.max(0.7, s.size * (0.18 + 0.66 * f))
        ctx.beginPath()
        ctx.moveTo(pts[i * 2 - 2] - camX, pts[i * 2 - 1])
        ctx.lineTo(pts[i * 2] - camX, pts[i * 2 + 1])
        ctx.stroke()
      }
    }

    const sx = s.x - camX
    const sz = s.size * (0.58 + 0.42 * lifeFrac) * (strobeFlash ? 1.25 : 1)
    const bloomR = sz * 4.4

    const sp1 = getGlowSprite(s.color)
    if (sp1) {
      if (shift < 0.99) {
        ctx.globalAlpha = Math.min(1, alpha * (1 - shift))
        ctx.drawImage(sp1, sx - bloomR, s.y - bloomR, bloomR * 2, bloomR * 2)
      }
      if (shift > 0.01) {
        const sp2 = getGlowSprite(s.colorEnd)
        if (sp2) {
          ctx.globalAlpha = Math.min(1, alpha * shift)
          ctx.drawImage(sp2, sx - bloomR, s.y - bloomR, bloomR * 2, bloomR * 2)
        }
      }
    } else {
      ctx.globalAlpha = Math.min(1, alpha * 0.92)
      ctx.fillStyle = shift > 0.5 ? s.colorEnd : s.color
      ctx.beginPath()
      ctx.arc(sx, s.y, sz, 0, Math.PI * 2)
      ctx.fill()
    }

    // Extra pinpoint white-hot core on young or strobing stars
    if (age < 0.55 || strobeFlash) {
      ctx.globalAlpha = Math.min(1, alpha * (strobeFlash ? 0.95 : (1 - age / 0.55) * 0.85))
      ctx.fillStyle = s.core
      ctx.beginPath()
      ctx.arc(sx, s.y, Math.max(1.1, sz * 0.48), 0, Math.PI * 2)
      ctx.fill()
    }

    // Subtle 4-point diffraction twinkle on flagship stars
    if (s.flare && age < 0.65) {
      const fl = sz * (3.2 + 1.4 * Math.sin(nowSec * 24 + s.phase))
      drawStarburst(ctx, sx, s.y, fl, shift > 0.5 ? s.colorEnd : s.color, alpha * (1 - age / 0.65) * 0.45)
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

  // Warm glowing ember at the mouth while launching a salvo
  if (firing) {
    const glow = 0.55 + 0.45 * Math.sin(nowSec * 36)
    ctx.globalCompositeOperation = "lighter"
    const mg = ctx.createRadialGradient(cx, ty + 2, 1, cx, ty + 2, 22)
    mg.addColorStop(0, "#ffffff")
    mg.addColorStop(0.4, "#ffd166")
    mg.addColorStop(1, "rgba(0,0,0,0)")
    ctx.globalAlpha = glow
    ctx.fillStyle = mg
    ctx.beginPath()
    ctx.arc(cx, ty + 2, 22, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
}
