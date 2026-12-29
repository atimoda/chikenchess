// What the Jogos musicais draw with: each frame a game puts its shapes in a list, in the element's px, and the list is
// laid in WebGL or, where there is none (Desenho: Clássico), by the 2D canvas. Whatever has detail is painted once in a
// small canvas (`piece`) and then only laid, turned or faded.
import { HUMAN_SKEL, humanFigure, humanHeight, type HumanFace, type HumanPose, type HumanSpec } from "@/lib/chicken/humanoid"
import type { ChickenLook } from "@/lib/chicken/look-art"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { rgb, type GlStage } from "../draw/gl/batch"
import type { Place } from "../draw/gl/layer"
import type { Ctx } from "../draw/shared"

export type Shape = { x: number; y: number; alpha: number } & (
  | { img: HTMLCanvasElement; w: number; h: number; a: number; flip: boolean }
  | { line: string; to: [number, number]; mid: [number, number]; width: number }
  | { arc: string; r: number; from: number; till: number; width: number }
  | { rect: string; w: number; h: number }
  | { oval: string; rx: number; ry: number })

const kept = new Map<string, HTMLCanvasElement>()
// px of a piece's canvas per world px: close to what the screen shows
let sharp = 1
export const sharpFor = (z: number) => { sharp = z <= 0.6 ? 0.75 : z <= 1.1 ? 1.25 : 2 }
/** Something painted once: paint gets a canvas of w × h px whose 0, 0 is its middle. */
export function piece(key: string, w: number, h: number, paint: (g: Ctx) => void) {
  const id = `${key}@${sharp}`, was = kept.get(id)
  if (was) return was
  if (kept.size > 1200) kept.clear()
  const c = document.createElement("canvas"); c.width = Math.ceil(w * sharp); c.height = Math.ceil(h * sharp)
  const g = c.getContext("2d")!; g.scale(sharp, sharp); g.translate(w / 2, h / 2); g.lineCap = "round"; g.lineJoin = "round"; paint(g); kept.set(id, c)
  return c
}
const drawings = new Map<string, HTMLCanvasElement | null>(), lastOf = new Map<string, HTMLCanvasElement>()
/** An SVG drawing as a piece; null until the browser has read it (a texture is made of a canvas once). */
function svgPiece(key: string, w: number, h: number, view: string, markup: () => string) {
  const id = `${key}@${sharp}`, was = drawings.get(id)
  // (read again for a nearer view, the one of before stays meanwhile)
  if (was !== undefined) return was ?? lastOf.get(key) ?? null
  if (drawings.size > 900) { drawings.clear(); lastOf.clear() }
  drawings.set(id, null)
  const W = Math.ceil(w * sharp), H = Math.ceil(h * sharp), img = new Image()
  img.onload = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; c.getContext("2d")!.drawImage(img, 0, 0, W, H); drawings.set(id, c); lastOf.set(key, c) }
  img.src = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="${view}">${markup()}</svg>`)}`
  return lastOf.get(key) ?? null
}

export const SANS = "system-ui, -apple-system, 'Segoe UI', sans-serif"
export const INK = "#2b1a14"
export const noise = (n: number) => { const v = Math.sin(n * 91.7 + 47.3) * 24634.6345; return v - Math.floor(v) }
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
export const ease = (u: number) => { const k = clamp01(u); return k * k * (3 - 2 * k) }
export const mixN = (a: number, b: number, u: number) => a + (b - a) * u
/** From 1 to 0 in `time` s after something lit up. */
export const glowOf = (age: number, time = 0.45) => clamp01(1 - age / time)
/** A hop, in px, after something lit up. */
export const hopOf = (age: number, high = 18, time = 0.36) => age < time ? Math.sin(Math.PI * age / time) * high : 0
export function text(g: Ctx, s: string, x: number, y: number, size: number, color: string, o: { weight?: number; edge?: string; max?: number } = {}) {
  g.textAlign = "center"; g.textBaseline = "middle"
  let px = size
  do g.font = `${o.weight ?? 800} ${px--}px ${SANS}`; while (o.max && px > 8 && g.measureText(s).width > o.max)
  if (o.edge) { g.lineWidth = size / 5; g.strokeStyle = o.edge; g.strokeText(s, x, y) }
  g.fillStyle = color; g.fillText(s, x, y)
}
export const poly = (g: Ctx, pts: readonly (readonly [number, number])[], fill?: string, line?: string, width = 3) => {
  g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath()
  if (fill) { g.fillStyle = fill; g.fill() }
  if (line) { g.strokeStyle = line; g.lineWidth = width; g.stroke() }
}
export const disc = (g: Ctx, x: number, y: number, rx: number, fill: string, ry = rx) => { g.fillStyle = fill; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill() }
export const box = (g: Ctx, x: number, y: number, w: number, h: number, r: number, fill?: string, line?: string, width = 3) => {
  g.beginPath(); g.roundRect(x, y, w, h, r)
  if (fill) { g.fillStyle = fill; g.fill() }
  if (line) { g.strokeStyle = line; g.lineWidth = width; g.stroke() }
}

type Lay = { a?: number; alpha?: number; k?: number; flip?: boolean }
export class Pen {
  readonly out: Shape[] = []
  constructor(readonly ox: number, readonly oy: number) {}
  img(img: HTMLCanvasElement | null, w: number, h: number, x: number, y: number, o: Lay = {}) {
    const alpha = o.alpha ?? 1, k = o.k ?? 1
    if (img && alpha > 0.01 && k > 0.01) this.out.push({ img, x: this.ox + x, y: this.oy + y, w: w * k, h: h * k, a: o.a ?? 0, flip: !!o.flip, alpha })
  }
  /** A piece laid by its middle. */
  put(key: string, w: number, h: number, paint: (g: Ctx) => void, x: number, y: number, o: Lay = {}) { if ((o.alpha ?? 1) > 0.01) this.img(piece(key, w, h, paint), w, h, x, y, o) }
  line(x0: number, y0: number, x1: number, y1: number, line: string, width: number, alpha = 1, mid?: [number, number]) {
    if (alpha > 0.01) this.out.push({ line, x: this.ox + x0, y: this.oy + y0, to: [this.ox + x1, this.oy + y1], mid: mid ? [this.ox + mid[0], this.oy + mid[1]] : [this.ox + (x0 + x1) / 2, this.oy + (y0 + y1) / 2], width, alpha })
  }
  arc(x: number, y: number, r: number, from: number, till: number, arc: string, width: number, alpha = 1) { if (alpha > 0.01 && r > 0) this.out.push({ arc, x: this.ox + x, y: this.oy + y, r, from, till, width, alpha }) }
  ring(x: number, y: number, r: number, color: string, width: number, alpha = 1) { this.arc(x, y, r, 0, Math.PI * 2, color, width, alpha) }
  rect(x: number, y: number, w: number, h: number, rect: string, alpha = 1) { if (alpha > 0.01 && w > 0 && h > 0) this.out.push({ rect, x: this.ox + x, y: this.oy + y, w, h, alpha }) }
  oval(x: number, y: number, rx: number, ry: number, oval: string, alpha = 1) { if (alpha > 0.01 && rx > 0 && ry > 0) this.out.push({ oval, x: this.ox + x, y: this.oy + y, rx, ry, alpha }) }
  /** A soft light round a point. */
  glow(x: number, y: number, r: number, color: string, alpha = 1) {
    if (alpha <= 0.01) return
    this.put(`glow:${color}`, 128, 128, g => { const s = g.createRadialGradient(0, 0, 4, 0, 0, 64); s.addColorStop(0, `${color}ee`); s.addColorStop(0.35, `${color}88`); s.addColorStop(1, `${color}00`); g.fillStyle = s; g.fillRect(-64, -64, 128, 128) }, x, y, { k: r / 64, alpha })
  }
  /** A ring that opens and goes, after something lit up. */
  ripple(x: number, y: number, r: number, age: number, color: string, time = 0.5) { if (age < time) this.ring(x, y, r + age / time * 26, color, 3, (1 - age / time) * 0.9) }
  /** What is written on a small sign. */
  word(s: string, x: number, y: number, size: number, color: string, o: Lay & { edge?: string } = {}) { this.put(`word:${s}:${size}:${color}:${o.edge ?? ""}`, s.length * size * 0.8 + 16, size * 1.7, g => text(g, s, 0, 0, size, color, { edge: o.edge }), x, y, o) }
  /** A person, by where the feet stand. pose: its name (one picture for each) and the pose itself. */
  person(id: string, spec: HumanSpec, x: number, foot: number, o: Lay & { tall?: number; pose?: [string, () => HumanPose]; face?: HumanFace } = {}) {
    const top = humanHeight(HUMAN_SKEL[spec.skel]), k = (o.tall ?? 128) / top, vw = 260, vh = top + 70, w = vw * k, h = vh * k
    const key = `who:${id}:${o.pose?.[0] ?? ""}:${o.face?.mood ?? ""}${o.face?.talk ?? ""}${o.face?.blink ?? ""}:${Math.round(w)}`
    this.img(svgPiece(key, w, h, `${-vw / 2} ${-top - 50} ${vw} ${vh}`, () => humanFigure(spec, o.pose?.[1](), o.face)), w, h, x, foot + (20 * k) - h / 2, o)
  }
  /** One of the game's own animals, standing. */
  animal(breed: string, x: number, foot: number, o: Lay & { tall?: number } = {}) {
    const k = (o.tall ?? 110) / 235, w = 300 * k, h = 290 * k
    this.img(svgPiece(`animal:${breed}:${Math.round(w)}`, w, h, "-160 -270 300 290", () => LOOK_ART.compose(LOOK_ART.breedLook(breed) as ChickenLook)), w, h, x, foot + 20 * k - h / 2, o)
  }
}

/** A person of a crowd: the clothes and the skin are all that changes. */
export const personOf = (breed: "humano-homem" | "humano-mulher" | "humano-menina" | "humano-menino", o: { skin?: string; top?: string; band?: string; plain?: boolean; legs?: string; shoes?: string; hair?: Partial<HumanSpec["hair"]> } = {}): HumanSpec => {
  const s = LOOK_ART.person(LOOK_ART.breedLook(breed))!
  return {
    ...s, skin: o.skin ?? s.skin, hair: { ...s.hair, ...o.hair }, sleeveColor: o.top ?? s.sleeveColor,
    top: { ...s.top, color: o.top ?? s.top.color, band: o.band ?? s.top.band, ...(o.plain || o.top ? { pattern: undefined } : {}) },
    legs: { ...s.legs, color: o.legs ?? s.legs.color, shoes: o.shoes ?? s.legs.shoes },
  }
}

export function glShapes(gl: GlStage, list: readonly Shape[], camX: number, at: Place) {
  const z = at.z, X = (x: number) => at.x + (x - camX) * z, Y = (y: number) => at.y + y * z
  for (const s of list) {
    if ("line" in s) gl.stroke(X(s.x), Y(s.y), X(s.mid[0]), Y(s.mid[1]), X(s.to[0]), Y(s.to[1]), s.width * z, rgb(s.line), s.alpha)
    else if ("arc" in s) gl.arc(X(s.x), Y(s.y), s.r * z, s.from, s.till, s.width * z, rgb(s.arc), s.alpha)
    else if ("rect" in s) gl.rect(X(s.x), Y(s.y), s.w * z, s.h * z, rgb(s.rect), s.alpha)
    else if ("oval" in s) gl.ellipse(X(s.x), Y(s.y), s.rx * z, s.ry * z, rgb(s.oval), s.alpha)
    else {
      const w = s.flip ? -s.w : s.w, cos = Math.cos(s.a) * z, sin = Math.sin(s.a) * z, ax = w * cos, ay = w * sin, bx = -s.h * sin, by = s.h * cos
      gl.image(s.img, X(s.x) - (ax + bx) / 2, Y(s.y) - (ay + by) / 2, ax, ay, bx, by, s.alpha)
    }
  }
}
export function drawShapes(ctx: Ctx, list: readonly Shape[], camX: number) {
  ctx.save(); ctx.lineCap = "round"
  const whole = ctx.globalAlpha
  for (const s of list) {
    const x = s.x - camX
    ctx.globalAlpha = whole * s.alpha
    if ("line" in s) { ctx.strokeStyle = s.line; ctx.lineWidth = s.width; ctx.beginPath(); ctx.moveTo(x, s.y); ctx.quadraticCurveTo(s.mid[0] - camX, s.mid[1], s.to[0] - camX, s.to[1]); ctx.stroke() }
    else if ("arc" in s) { ctx.strokeStyle = s.arc; ctx.lineWidth = s.width; ctx.beginPath(); ctx.arc(x, s.y, s.r, s.from, s.till); ctx.stroke() }
    else if ("rect" in s) { ctx.fillStyle = s.rect; ctx.fillRect(x, s.y, s.w, s.h) }
    else if ("oval" in s) { ctx.fillStyle = s.oval; ctx.beginPath(); ctx.ellipse(x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2); ctx.fill() }
    else if (!s.a && !s.flip) ctx.drawImage(s.img, x - s.w / 2, s.y - s.h / 2, s.w, s.h)
    else { ctx.save(); ctx.translate(x, s.y); ctx.rotate(s.a); if (s.flip) ctx.scale(-1, 1); ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h); ctx.restore() }
  }
  ctx.restore()
}
