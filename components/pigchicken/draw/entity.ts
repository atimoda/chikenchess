// The Entities in the world (lib/pigchicken/entity.ts): the Fogueira da Miração, the pixel body that hovers over it,
// the Expansão (the pixels scatter while the parts fly in), the face of loose parts with its echoes, and its name
// with one dot a voice. The parts come from one sprite sheet, each drawn with its own place, turn and size.
import { DEGREE_COLORS } from "@/lib/pigchicken/music"
import { EXPAND_TIME, COLLAPSE_TIME, PIXEL_HOVER, WAKE_KNOCKS, activeVoices, assembled, echoSpot, faceMiddle, partPose, partSpot, voiceTuned, type Entity } from "@/lib/pigchicken/entity"
import { t as tr } from "@/lib/i18n"
import type { ViewRect } from "@/lib/pigchicken/viewport"

type Ctx = CanvasRenderingContext2D

const images = new Map<string, HTMLImageElement>()
const image = (src: string) => {
  let im = images.get(src)
  if (!im) { im = new Image(); im.decoding = "async"; im.src = src; images.set(src, im) }
  return im.complete && im.naturalWidth > 0 ? im : null
}
const hash = (i: number, k: number) => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) }

// the Fogueira: three stones and a flame in the colours of the scale, taller while the Entity is awake
function drawFire(ctx: Ctx, x: number, floor: number, time: number, awake: number) {
  ctx.save()
  ctx.fillStyle = "#4a3f52"
  for (const [dx, w] of [[-26, 22], [0, 26], [26, 22]] as const) { ctx.beginPath(); ctx.ellipse(x + dx, floor - 7, w / 2, 9, 0, 0, Math.PI * 2); ctx.fill() }
  ctx.globalCompositeOperation = "lighter"
  for (let i = 0; i < 5; i++) {
    const k = (time * (0.9 + 0.2 * i) + i * 0.37) % 1, h = (46 + 60 * awake) * (0.5 + 0.5 * hash(i, 3))
    const fx = x + Math.sin(time * 3 + i * 2.1) * 7 + (i - 2) * 7, fy = floor - 12 - k * h
    ctx.globalAlpha = (1 - k) * 0.75
    ctx.fillStyle = DEGREE_COLORS[(i * 2 + Math.floor(time * 0.5)) % DEGREE_COLORS.length]
    ctx.beginPath(); ctx.ellipse(fx, fy, 9 * (1 - k) + 3, 15 * (1 - k) + 4, 0, 0, Math.PI * 2); ctx.fill()
  }
  ctx.restore()
}

// the pixel body, whole or scattering in blocks (k: 0 whole … 1 gone)
function drawPixels(ctx: Ctx, im: HTMLImageElement, cx: number, cy: number, scale: number, k: number, seed: number) {
  const w = im.naturalWidth, h = im.naturalHeight
  ctx.save(); ctx.imageSmoothingEnabled = false
  if (k <= 0) { ctx.drawImage(im, Math.round(cx - w * scale / 2), Math.round(cy - h * scale / 2), w * scale, h * scale); ctx.restore(); return }
  const B = 6
  ctx.globalAlpha = Math.max(0, 1 - k * 1.15)
  for (let by = 0; by < h; by += B) for (let bx = 0; bx < w; bx += B) {
    const i = by * 31 + bx + seed, a = hash(i, 1) * Math.PI * 2, far = (0.3 + 0.7 * hash(i, 2)) * k * 240
    const x = cx + (bx - w / 2) * scale * (1 + k * 1.6) + Math.cos(a) * far, y = cy + (by - h / 2) * scale * (1 + k * 1.6) + Math.sin(a) * far
    ctx.drawImage(im, bx, by, Math.min(B, w - bx), Math.min(B, h - by), Math.round(x), Math.round(y), B * scale, B * scale)
  }
  ctx.restore()
}

export function drawEntities(ctx: Ctx, entities: Iterable<Entity>, camX: number, view: ViewRect) {
  for (const e of entities) {
    const { def, state: s } = e
    const span = def.w * def.scale
    if (s.x < view.x - span || s.x > view.x + view.w + span) continue
    const X = (x: number) => x - camX
    const asm = assembled(s), awake = s.phase === "pixel" ? 0 : 1
    drawFire(ctx, X(s.x), s.y, s.t, Math.max(awake, s.knocks / WAKE_KNOCKS))
    const pixel = image(def.pixel), atlas = image(def.atlas), echo = image(def.echo)
    const beatPhase = s.beat - Math.floor(s.beat), pulse = Math.exp(-beatPhase * 5)

    // ---------- the face of loose parts ----------
    if (asm > 0.02 && atlas) {
      const m = faceMiddle(def, s), ox = X(m.x) - def.w * def.scale / 2, oy = m.y - def.h * def.scale / 2
      ctx.save()
      // the light behind it: the Miração
      const g = ctx.createRadialGradient(X(m.x), m.y, 20, X(m.x), m.y, span * 0.85)
      const hue = (s.t * 24) % 360
      g.addColorStop(0, `hsla(${hue}, 80%, 60%, ${0.28 * asm * (0.8 + 0.2 * pulse)})`); g.addColorStop(1, `hsla(${(hue + 60) % 360}, 80%, 50%, 0)`)
      ctx.fillStyle = g; ctx.fillRect(X(m.x) - span, m.y - span, span * 2, span * 2)
      ctx.translate(ox, oy); ctx.scale(def.scale, def.scale)
      ctx.globalAlpha = asm
      const [bx, by, bw, bh] = def.base
      ctx.drawImage(atlas, bx, by, bw, bh, 0, 0, bw, bh)
      def.parts.forEach((p, i) => {
        const pose = partPose(def, i, s)
        ctx.save()
        ctx.globalAlpha = pose.alpha
        ctx.translate(pose.pivot.x + pose.dx, pose.pivot.y + pose.dy); ctx.rotate(pose.rot * Math.PI / 180); ctx.scale(pose.sx, pose.sy)
        ctx.drawImage(atlas, p.r[0], p.r[1], p.r[2], p.r[3], p.x - pose.pivot.x, p.y - pose.pivot.y, p.r[2], p.r[3])
        ctx.restore()
      })
      ctx.restore()
      // each voice: a ring that fills with its harmony while it sings, a soft glow once tuned
      if (s.phase === "battle" || s.phase === "tuned") {
        const open = s.phase === "battle" ? activeVoices(def, s) : []
        def.voices.forEach((v, vi) => {
          const spot = partSpot(def, def.parts.findIndex(p => p.key === v.part), s), x = X(spot.x), tuned = voiceTuned(s, vi)
          if (!tuned && !open.includes(vi)) return
          ctx.save()
          const color = DEGREE_COLORS[(vi * 2) % DEGREE_COLORS.length]
          if (tuned || s.flash[vi] > 0) {
            ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = tuned ? 0.22 + 0.16 * pulse : Math.min(0.6, s.flash[vi] * 2)
            const gg = ctx.createRadialGradient(x, spot.y, 2, x, spot.y, spot.r * 1.5)
            gg.addColorStop(0, tuned ? "#ffe9a8" : color); gg.addColorStop(1, "rgba(0,0,0,0)")
            ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, spot.y, spot.r * 1.5, 0, Math.PI * 2); ctx.fill()
          }
          if (!tuned) {
            ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 0.9; ctx.lineCap = "round"
            ctx.strokeStyle = "rgba(20,12,32,0.55)"; ctx.lineWidth = 7
            ctx.beginPath(); ctx.arc(x, spot.y, spot.r + 8, 0, Math.PI * 2); ctx.stroke()
            if (s.harmony[vi] > 0) {
              ctx.strokeStyle = color; ctx.lineWidth = 4
              ctx.beginPath(); ctx.arc(x, spot.y, spot.r + 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s.harmony[vi]); ctx.stroke()
            }
          }
          ctx.restore()
        })
      }
      // the echoes: small pixel copies of it circling the face
      if (echo && s.phase === "battle") {
        for (const ec of s.echoes) {
          if (ec.deadT > 0) continue
          const p = echoSpot(def, s, ec), q = def.echoScale
          drawPixels(ctx, echo, Math.round(X(p.x) / q) * q, Math.round((p.y + 3 * Math.sin(s.t * 5 + ec.angle)) / q) * q, q, 0, 0)
        }
      }
      // its name and one dot a voice
      if (s.phase === "battle" || s.phase === "tuned") {
        const top = oy - 34, n = def.voices.length
        ctx.save()
        ctx.font = "700 18px system-ui, sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(20,12,32,0.8)"; ctx.fillStyle = "#fff4d6"
        ctx.strokeText(tr(def.name), X(m.x), top); ctx.fillText(tr(def.name), X(m.x), top)
        for (let i = 0; i < n; i++) {
          const dx = X(m.x) + (i - (n - 1) / 2) * 16
          ctx.beginPath(); ctx.arc(dx, top + 14, 5, 0, Math.PI * 2)
          ctx.fillStyle = voiceTuned(s, i) ? "#ffd166" : "rgba(20,12,32,0.7)"; ctx.fill()
          ctx.strokeStyle = "#fff4d6"; ctx.lineWidth = 1.5; ctx.stroke()
        }
        ctx.restore()
      }
    }

    // ---------- the pixel body: at rest, scattering in the Expansão, gathering again ----------
    if (pixel && asm < 0.98) {
      const q = def.pixelScale, cy = s.y - PIXEL_HOVER
      if (s.phase === "pixel") {
        const bob = Math.round(Math.sin(Math.PI * s.beat) * 2) * q, jolt = s.knockT > 0 ? Math.round(Math.sin(s.t * 40) * Math.min(1, s.knocks) * 2) * q : 0
        if (s.done) {
          ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = 0.35 + 0.15 * pulse
          const gg = ctx.createRadialGradient(X(s.x), cy, 4, X(s.x), cy, 150)
          gg.addColorStop(0, "#ffd166"); gg.addColorStop(1, "rgba(0,0,0,0)")
          ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(X(s.x), cy, 150, 0, Math.PI * 2); ctx.fill(); ctx.restore()
        }
        drawPixels(ctx, pixel, X(s.x) + jolt, cy + bob, q, 0, 0)
      } else if (s.phase === "expanding") drawPixels(ctx, pixel, X(s.x), cy, q, Math.min(1, s.phaseT / (EXPAND_TIME * 0.8)), 1)
      else if (s.phase === "collapsing") drawPixels(ctx, pixel, X(s.x), cy, q, 1 - Math.min(1, s.phaseT / COLLAPSE_TIME), 2)
    }
  }
}
