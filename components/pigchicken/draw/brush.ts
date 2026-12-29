// One drawing for both modes: what is written with a Brush goes to WebGL (gl/layer.ts) or, in the modo Clássico and where
// there is none, to the 2D canvas, with the same images and shapes. The pieces with detail are stamps: painted once in 2D,
// at the size they are shown, and only placed, turned and stretched from then on. x, y: the units of the canvas.
import { rgb, type GlStage } from "./gl/batch"
import type { GlLayer } from "./gl/layer"

type Ctx = CanvasRenderingContext2D
/** An image in its own units, inside the box (l, t) to (r, b). */
export type Stamp = { l: number; t: number; r: number; b: number; paint: (g: Ctx) => void; at?: Map<number, HTMLCanvasElement> }
export const stamp = (l: number, t: number, r: number, b: number, paint: (g: Ctx) => void): Stamp => ({ l, t, r, b, paint })
/** A canvas painted again as it changes; `again`: since it was last shown. */
export type Film = { l: number; t: number; per: number; canvas: HTMLCanvasElement; again: boolean }

// px of the image per unit: few sizes, so that the zoom does not paint it all again at each step
const FINE = [0.67, 1, 1.5, 2.25]
const fineFor = (z: number) => FINE.find(f => f >= z * 0.85) ?? FINE[FINE.length - 1]
function image(s: Stamp, fine: number) {
  s.at ??= new Map()
  let c = s.at.get(fine)
  if (!c) {
    c = document.createElement("canvas"); c.width = Math.ceil((s.r - s.l) * fine); c.height = Math.ceil((s.b - s.t) * fine)
    const g = c.getContext("2d")!
    g.scale(fine, fine); g.translate(-s.l, -s.t); g.lineCap = g.lineJoin = "round"
    s.paint(g); s.at.set(fine, c)
  }
  return c
}

const lights = new Map<string, Stamp>()
/** A soft light, or a puff of smoke, of radius 1. */
function light(color: string): Stamp {
  let s = lights.get(color)
  if (!s) {
    const [r, g, b] = rgb(color).map(v => Math.round(v * 255)), of = (a: number) => `rgba(${r},${g},${b},${a})`
    s = stamp(-32, -32, 32, 32, c => { const q = c.createRadialGradient(0, 0, 0, 0, 0, 32); for (const [at, a] of [[0, 1], [0.3, 0.62], [0.6, 0.24], [0.82, 0.06], [1, 0]]) q.addColorStop(at, of(a)); c.fillStyle = q; c.fillRect(-32, -32, 64, 64) })
    lights.set(color, s)
  }
  return s
}

type Matrix = [number, number, number, number, number, number]
export class Brush {
  /** over everything that is drawn next */
  alpha = 1
  readonly fine: number
  private m: Matrix = [1, 0, 0, 1, 0, 0]
  private kept: { m: Matrix; alpha: number }[] = []
  private base: DOMMatrix
  private faint: number
  constructor(private ctx: Ctx, private layer: GlLayer | null) { this.base = ctx.getTransform(); this.faint = ctx.globalAlpha; this.fine = fineFor(this.base.a) }

  /** Draws in a place of its own: at (x, y), turned and stretched there. */
  at(x: number, y: number, draw: () => void, turn = 0, sx = 1, sy = sx) {
    const [a, b, c, d, e, f] = this.m, k = Math.cos(turn), n = Math.sin(turn)
    this.kept.push({ m: this.m, alpha: this.alpha })
    this.m = [(a * k + c * n) * sx, (b * k + d * n) * sx, (c * k - a * n) * sy, (d * k - b * n) * sy, a * x + c * y + e, b * x + d * y + f]
    draw()
    const was = this.kept.pop()!
    this.m = was.m; this.alpha = was.alpha
  }
  private X(x: number, y: number) { const [a, , c, , e] = this.m, { at } = this.layer!; return at.x + (a * x + c * y + e) * at.z }
  private Y(x: number, y: number) { const [, b, , d, , f] = this.m, { at } = this.layer!; return at.y + (b * x + d * y + f) * at.z }
  private get wide() { const [a, b, c, d] = this.m; return Math.sqrt(Math.abs(a * d - b * c)) * this.layer!.at.z }
  private pen(alpha: number) { const { ctx, base } = this; ctx.setTransform(base); ctx.transform(...this.m); ctx.globalAlpha = this.faint * this.alpha * alpha; return ctx }
  private lay(c: HTMLCanvasElement, l: number, t: number, w: number, h: number, alpha: number, film: boolean, again: boolean) {
    if (!this.layer) { this.pen(alpha).drawImage(c, l, t, w, h); return }
    const [a, b, q, d] = this.m, { z } = this.layer.at, gl = this.layer.open(), x = this.X(l, t), y = this.Y(l, t)
    if (film) gl.film(c, x, y, a * w * z, b * w * z, q * h * z, d * h * z, this.alpha * alpha, again)
    else gl.image(c, x, y, a * w * z, b * w * z, q * h * z, d * h * z, this.alpha * alpha)
  }
  put(s: Stamp, x = 0, y = 0, alpha = 1) {
    if (alpha * this.alpha < 0.004) return
    const c = image(s, this.fine)
    this.lay(c, s.l + x, s.t + y, c.width / this.fine, c.height / this.fine, alpha, false, false)
  }
  film(f: Film, alpha = 1) { this.lay(f.canvas, f.l, f.t, f.canvas.width / f.per, f.canvas.height / f.per, alpha, true, f.again) }
  glow(x: number, y: number, r: number, color: string, alpha = 1) { if (alpha > 0.004) { const c = image(light(color), 1); this.lay(c, x - r, y - r, r * 2, r * 2, alpha, false, false) } }
  rect(x: number, y: number, w: number, h: number, color: string, alpha = 1) {
    if (w <= 0 || h <= 0) return
    if (!this.layer) { const g = this.pen(alpha); g.fillStyle = color; g.fillRect(x, y, w, h); return }
    const m = y + h / 2
    this.gl.bar(this.X(x, m), this.Y(x, m), this.X(x + w, m), this.Y(x + w, m), h * this.wide, rgb(color), this.alpha * alpha)
  }
  oval(x: number, y: number, rx: number, ry: number, color: string, alpha = 1) {
    if (!this.layer) { const g = this.pen(alpha); g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); return }
    const [a, b, c, d] = this.m, { z } = this.layer.at
    this.gl.oval(this.X(x, y), this.Y(x, y), a * rx * z, b * rx * z, c * ry * z, d * ry * z, rgb(color), this.alpha * alpha)
  }
  disc(x: number, y: number, r: number, color: string, alpha = 1) { this.oval(x, y, r, r, color, alpha) }
  /** A round-ended curve, or a straight line without (qx, qy). */
  line(w: number, color: string, x0: number, y0: number, x1: number, y1: number, qx = (x0 + x1) / 2, qy = (y0 + y1) / 2, alpha = 1) {
    if (!this.layer) { const g = this.pen(alpha); g.strokeStyle = color; g.lineWidth = w; g.lineCap = "round"; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(qx, qy, x1, y1); g.stroke(); return }
    this.gl.stroke(this.X(x0, y0), this.Y(x0, y0), this.X(qx, qy), this.Y(qx, qy), this.X(x1, y1), this.Y(x1, y1), w * this.wide, rgb(color), this.alpha * alpha)
  }
  private get gl(): GlStage { return this.layer!.open() }
  /** The 2D canvas as it was found. */
  done() { this.ctx.setTransform(this.base); this.ctx.globalAlpha = this.faint }
}
