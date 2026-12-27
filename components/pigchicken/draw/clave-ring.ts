// The Clavemusicum's keyboard (lib/pigchicken/clave.ts) on the Escalas layer and in the Escalas panel's preview: the
// original's keys bent round her. The white keys are ivory, whole near her and narrow farther out; the black ones stand
// between them in tiers, each tier its own shade of wood, the ebony one the nearest to her. The keys of the zone's
// scale have a golden edge inside their own outline. On top: the key aimed at with the chord's name, the chord's other
// keys tinted, and each key flashing as its note sounds.
// What stands still is painted once into an image and only drawn again when something in it changes; each frame draws
// that image and the few keys lit.
import { CLAVE_FRONT, CLAVE_SHAPES, type ClaveShape } from "@/lib/pigchicken/clave"
import { RING_FLASH, type RingFlash } from "@/lib/pigchicken/guitar-ring"
import type { ClaveKey } from "@/lib/pigchicken/instrument-scales"
import { drumScreen } from "./drum-chart"

const IVORY = "#f1ead8", INK = "#33291f", TIERS = ["#231c20", "#3b2c31", "#5a4038", "#7a5a44"], LIT = "#ff7a59", TINT_WHITE = "#ffc9b8", TINT_BLACK = "#c4553a"

/** Where the keyboard goes for a player sitting at it with her shoulder at (x, y): round her, slid into the screen and,
 * bigger than it, shrunk until it fits whole. */
export function claveSeatFrame(x: number, y: number, r: number) {
  const s = drumScreen()
  if (!s) return { x, y, r }
  const w = s.r - s.l, h = s.b - s.t, k = w > 0 && h > 0 ? Math.min(r, w / 2, h / 2) : r
  return { x: Math.max(s.l + k, Math.min(s.r - k, x)), y: Math.max(s.t + k, Math.min(s.b - k, y)), r: k }
}

/** A key's outline round (x, y) with the keyboard's radius `r`. */
function trace(c: CanvasRenderingContext2D, s: ClaveShape, x: number, y: number, r: number) {
  c.beginPath()
  if (!s.white) { c.arc(x, y, s.r1 * r, s.a0, s.a1); c.arc(x, y, s.r0 * r, s.a1, s.a0, true); c.closePath(); return }
  const front = CLAVE_FRONT * r
  c.arc(x, y, s.r0 * r, s.a0, s.a1)
  c.arc(x, y, front, s.a1, s.b1, true)
  c.arc(x, y, s.r1 * r, s.b1, s.b0, true)
  c.arc(x, y, front, s.b0, s.a0, true)
  c.closePath()
}
/** Where a key's name goes and how big it may be. */
function spot(s: ClaveShape, x: number, y: number, r: number) {
  const at = s.reach * r, room = s.white ? 0.15 * r : Math.min((s.r1 - s.r0) * r * 0.8, at * (s.a1 - s.a0) * 0.42)
  return { x: x + Math.cos(s.angle) * at, y: y + Math.sin(s.angle) * at, size: Math.min(17, r * 0.052, room) }
}
const FONT = "ui-sans-serif, system-ui, sans-serif"

function still(c: CanvasRenderingContext2D, keys: ClaveKey[], marks: boolean, dim: boolean, lines: number, x: number, y: number, r: number) {
  c.textAlign = "center"; c.textBaseline = "middle"; c.lineJoin = "round"
  for (const s of CLAVE_SHAPES) {
    const k = keys[s.k]
    c.globalAlpha = dim && !k.inScale ? 0.35 : 1
    trace(c, s, x, y, r)
    c.fillStyle = s.white ? IVORY : TIERS[s.tier]; c.fill()
    c.lineWidth = Math.max(0.6, r * 0.003); c.strokeStyle = `rgba(20,14,12,${0.35 + 0.4 * lines})`; c.stroke()
  }
  for (const s of CLAVE_SHAPES) {
    const k = keys[s.k], at = spot(s, x, y, r)
    c.globalAlpha = dim && !k.inScale ? 0.35 : 1
    // (inside its outline: two neighbours of the scale each have their own, and one outside it has none)
    if (marks && k.inScale) { c.save(); trace(c, s, x, y, r); c.clip(); c.lineWidth = Math.max(3, r * 0.032); c.strokeStyle = `rgba(222,164,52,${0.6 + 0.4 * lines})`; c.stroke(); c.restore() }
    if (at.size >= 5) { c.fillStyle = s.white ? INK : IVORY; c.font = `600 ${at.size.toFixed(1)}px ${FONT}`; c.fillText(k.name, at.x, at.y) }
  }
  c.globalAlpha = 1
}

const images = new Map<string, HTMLCanvasElement>()
const IMAGES = 6

export type ClaveLook = {
  lit: number[] // the keys of the chord under the aim, the one aimed at first
  name: string // the chord's name
  flashes: readonly RingFlash[]
  said?: { text: string; left: number } | null // the register just chosen, over the keys above her
  marks: boolean // Notas da escala ressaltadas
  dim: boolean // Notas cromáticas off: the keys outside the zone's scale step back
}
/**
 * The keyboard centred at (cx, cy) with radius r (screen units). alpha: the layer's strength (the standby in it);
 * alphaOn: the same for the keys lit; lines: "Escalas (Linhas)".
 */
export function drawClave(ctx: CanvasRenderingContext2D, keys: ClaveKey[], look: ClaveLook, cx: number, cy: number, r: number, alpha = 1, lines = 1, alphaOn = alpha) {
  if (!(r > 4)) return
  ctx.save()
  const t = ctx.getTransform?.(), dpr = typeof document !== "undefined" && t ? Math.min(4, Math.hypot(t.a, t.b) || 1) : 0
  if (alpha > 0.003) {
    ctx.globalAlpha = Math.min(1, alpha)
    if (dpr) {
      const half = Math.ceil(r) + 3, px = Math.max(1, Math.round(half * 2 * dpr))
      const key = [px, r.toFixed(1), lines, look.marks, look.dim, keys.map(k => (k.inScale ? 1 : 0)).join("")].join("|")
      let img = images.get(key)
      if (!img) {
        // (the oldest one goes when there are too many: the zoom asks for a new size each step)
        if (images.size >= IMAGES) images.delete(images.keys().next().value!)
        img = document.createElement("canvas"); img.width = img.height = px
        const g = img.getContext("2d")
        if (g) { g.scale(px / (half * 2), px / (half * 2)); still(g, keys, look.marks, look.dim, lines, half, half, r) }
        images.set(key, img)
      }
      ctx.drawImage(img, cx - half, cy - half, half * 2, half * 2)
    } else still(ctx, keys, look.marks, look.dim, lines, cx, cy, r)
  }
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.lineJoin = "round"
  const name = (s: ClaveShape, text: string, ink: string) => {
    const at = spot(s, cx, cy, r)
    if (at.size >= 5) { ctx.fillStyle = ink; ctx.font = `600 ${at.size.toFixed(1)}px ${FONT}`; ctx.fillText(text, at.x, at.y) }
  }
  look.lit.forEach((k, i) => {
    const s = CLAVE_SHAPES[k]
    if (!s) return
    ctx.globalAlpha = Math.min(1, alphaOn)
    trace(ctx, s, cx, cy, r)
    ctx.fillStyle = i === 0 ? LIT : s.white ? TINT_WHITE : TINT_BLACK; ctx.fill()
    ctx.lineWidth = Math.max(1, r * 0.006); ctx.strokeStyle = i === 0 ? "#ffffff" : "rgba(20,14,12,0.6)"; ctx.stroke()
    if (i > 0) name(s, keys[k].name, s.white ? INK : "#ffffff")
  })
  for (const f of look.flashes) {
    const s = f.age < 0 ? undefined : CLAVE_SHAPES[f.cell]
    if (!s) continue
    const left = 1 - f.age / RING_FLASH
    ctx.globalAlpha = Math.max(0, Math.min(1, alphaOn * left))
    trace(ctx, s, cx, cy, r)
    ctx.fillStyle = "#fff3c4"; ctx.fill()
  }
  const outlined = (text: string, x: number, y: number, size: number, a: number) => {
    ctx.globalAlpha = Math.min(1, a)
    ctx.font = `700 ${size.toFixed(1)}px ${FONT}`
    ctx.lineWidth = Math.max(2.5, size * 0.24); ctx.strokeStyle = "rgba(30,12,6,0.9)"; ctx.fillStyle = "#ffffff"
    ctx.strokeText(text, x, y); ctx.fillText(text, x, y)
  }
  const root = CLAVE_SHAPES[look.lit[0]], size = Math.max(11, Math.min(20, r * 0.06))
  if (root) { const at = spot(root, cx, cy, r); outlined(look.name, at.x, at.y, size, alphaOn) }
  if (look.said) outlined(look.said.text, cx, cy - r * 0.62, size * 1.2, alphaOn * look.said.left * 3)
  ctx.restore()
}
