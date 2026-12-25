// Canvases for whatever is painted apart before it goes on the stage: a character that the light falls on as one piece,
// a street seen out of focus. A graphics card takes in and gives back the whole of a canvas each time the drawing goes
// from one to another, so these are only as big as what is painted on them, whatever the size of the screen.
import { STAGE, type Ctx } from './timeline'

const SIDES = [64, 96, 128, 192, 256, 384, 512, 768, 1024, 1536, 2048, 3072, 4096], KEPT = 24
const idle: Ctx[] = [], units = new WeakMap<HTMLCanvasElement, number>()
const side = (n: number, most: number) => Math.min(SIDES.find(s => s >= n) ?? Infinity, Math.max(most, Math.ceil(n)))
const blank = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d')!; g.lineCap = g.lineJoin = 'round'; return g }

/** Canvas pixels per stage unit on the stage this canvas is for. */
export const unitOf = (g: Ctx) => units.get(g.canvas) ?? g.canvas.height / STAGE.h
type Box = readonly [x: number, y: number, w: number, h: number]
/** The whole pixels of `g` that a box (its own units) takes, and the box itself among them. */
export function pixelsOf(g: Ctx, [bx, by, bw, bh]: Box) {
  const m = g.getTransform(), xs = [bx, bx + bw, bx, bx + bw].map((x, i) => m.a * x + m.c * (i < 2 ? by : by + bh) + m.e), ys = [bx, bx + bw, bx, bx + bw].map((x, i) => m.b * x + m.d * (i < 2 ? by : by + bh) + m.f)
  const l = Math.min(...xs), r = Math.max(...xs), top = Math.min(...ys), foot = Math.max(...ys), x = Math.max(0, Math.floor(l)), y = Math.max(0, Math.floor(top))
  return { x, y, w: Math.min(g.canvas.width, Math.ceil(r)) - x, h: Math.min(g.canvas.height, Math.ceil(foot)) - y, l, r, top, foot }
}
/** Lends `use` a blank canvas of w × h pixels, or a little more, to paint something apart for `g`. */
export function apart(g: Ctx, w: number, h: number, use: (spare: Ctx) => void) {
  const W = side(w, g.canvas.width), H = side(h, g.canvas.height), at = idle.findIndex(s => s.canvas.width === W && s.canvas.height === H)
  const spare = at < 0 ? blank(W, H) : idle.splice(at, 1)[0]
  // (all of it: what is wiped whole does not have to be brought back first)
  spare.clearRect(0, 0, W, H); units.set(spare.canvas, unitOf(g))
  spare.save(); use(spare); spare.restore()
  idle.push(spare)
  if (idle.length > KEPT) { const c = idle.shift()!.canvas; c.width = c.height = 0 }
}

/** Lends `use` what `from` has in its first w × h pixels, grown little by little until a last step of twice its size, or
 * so, makes it `W` wide. A few pixels seen that big have to be smooth: the browser's own fine smoothing reads sixteen of
 * them for each one it paints (a whole stage took a good card 30 ms), and its plain one, repeated, rounds them as well. */
export function grown(g: Ctx, from: HTMLCanvasElement, w: number, h: number, W: number, use: (grown: HTMLCanvasElement, w: number, h: number) => void) {
  if (w * 2.2 >= W) { use(from, w, h); return }
  apart(g, w * 2, h * 2, b => { b.drawImage(from, 0, 0, w, h, 0, 0, w * 2, h * 2); grown(g, b.canvas, w * 2, h * 2, W, use) })
}

type Stamp = { g: Ctx; key: string }
const stamps = new Map<string, Stamp>()
/** What `draw` paints inside `box` (its own units), kept under `name` until `key` changes or it is seen from much nearer
 * or farther: for somebody small in a crowd, who can hold a pose for a few frames while they come closer. */
export function stamp(g: Ctx, name: string, key: number, [x, y, w, h]: Box, draw: (g: Ctx) => void) {
  const m = g.getTransform(), px = Math.hypot(m.a, m.b), fine = 2 ** (Math.ceil(Math.log2(px) * 2) / 2), W = Math.max(1, Math.ceil(w * fine)), H = Math.max(1, Math.ceil(h * fine)), now = `${key} ${W}`
  let s = stamps.get(name)
  if (!s) stamps.set(name, s = { g: blank(W, H), key: '' })
  if (s.key !== now) {
    s.key = now
    if (s.g.canvas.width !== W || s.g.canvas.height !== H) { s.g.canvas.width = W; s.g.canvas.height = H; s.g.lineCap = s.g.lineJoin = 'round' } else { s.g.setTransform(1, 0, 0, 1, 0, 0); s.g.clearRect(0, 0, W, H) }
    units.set(s.g.canvas, unitOf(g) * fine / px); s.g.setTransform(fine, 0, 0, fine, -x * fine, -y * fine); draw(s.g)
  }
  g.drawImage(s.g.canvas, x, y, W / fine, H / fine)
}
