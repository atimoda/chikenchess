// What every place of a cutscene is made with: scenery painted once and kept, a camera that moves over it at different
// depths, and what a night needs: lamps, rain, wet ground that gives it all back, smoke, shadows under whoever stands.
// Everything is a pure function of the time, so any instant can be drawn alone.
import { STAGE, chanceAt, clamp01, lerp, smooth, type Ctx } from './timeline'
import { apart, grown, pixelsOf, unitOf } from './apart'
import type { Point } from './drawing'

export type Box = readonly [x: number, y: number, w: number, h: number]
export type Sheet = { image: HTMLCanvasElement; box: Box }
/** Paints something once, `scale` pixels per unit, `blur` units out of focus. */
export function sheet(box: Box, scale: number, draw: (g: Ctx) => void, blur = 0): Sheet {
  const [x, y, w, h] = box, image = document.createElement('canvas')
  image.width = Math.ceil(w * scale); image.height = Math.ceil(h * scale)
  const g = image.getContext('2d')!
  g.setTransform(scale, 0, 0, scale, -x * scale, -y * scale); g.lineCap = g.lineJoin = 'round'
  draw(g)
  if (!blur) return { image, box }
  // (out of focus by making it small and big again: the same everywhere, whether or not the canvas has filters)
  const soft = document.createElement('canvas'), k = Math.min(1, 1.6 / (blur * scale))
  soft.width = Math.max(2, Math.round(image.width * k)); soft.height = Math.max(2, Math.round(image.height * k))
  let from: HTMLCanvasElement = image
  for (let half = .5; half > k; half *= .5) from = shrunk(from, image.width * half, image.height * half)
  const s = soft.getContext('2d')!; s.imageSmoothingQuality = 'high'; s.drawImage(from, 0, 0, soft.width, soft.height)
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) { s.globalAlpha = .32; s.drawImage(shrunk(soft, soft.width, soft.height), dx, dy) }
  return { image: soft, box }
}
function shrunk(from: HTMLCanvasElement, w: number, h: number) {
  const c = document.createElement('canvas'); c.width = Math.max(2, Math.round(w)); c.height = Math.max(2, Math.round(h))
  const g = c.getContext('2d')!; g.imageSmoothingQuality = 'high'; g.drawImage(from, 0, 0, c.width, c.height)
  return c
}
export const lay = (g: Ctx, { image, box: [x, y, w, h] }: Sheet, dx = 0, dy = 0) => g.drawImage(image, x + dx, y + dy, w, h)

// ---------- the camera ----------
/** The point of the world in the middle of the stage, how close, how tilted (degrees). */
export type View = { x: number; y: number; zoom: number; roll?: number }
const CX = STAGE.w / 2, CY = STAGE.h / 2
/** Draws in the world as the camera sees it. `depth`: how much of the camera's way this layer answers (1: the world
 * itself, less: farther), measured from `home`. */
export function camera(g: Ctx, v: View, draw: (g: Ctx) => void, depth = 1, home: Point = [v.x, v.y]) {
  const zoom = depth === 1 ? v.zoom : 1 + (v.zoom - 1) * lerp(.55, 1, Math.min(1, depth))
  g.save(); g.translate(CX, CY); if (v.roll) g.rotate(v.roll * Math.PI / 180); g.scale(zoom, zoom)
  g.translate(-(home[0] + (v.x - home[0]) * depth), -(home[1] + (v.y - home[1]) * depth)); draw(g); g.restore()
}
/** Where a point of the world falls on the stage. */
export const seen = (v: View, x: number, y: number): Point => {
  const a = (v.roll ?? 0) * Math.PI / 180, dx = (x - v.x) * v.zoom, dy = (y - v.y) * v.zoom
  return [CX + dx * Math.cos(a) - dy * Math.sin(a), CY + dx * Math.sin(a) + dy * Math.cos(a)]
}
/** The camera from view to view, each reached at its second and left `take` seconds before the next. */
export function shots(t: number, list: readonly (readonly [at: number, view: View, take?: number])[]): View {
  let now = list[0][1]
  for (let i = 1; i < list.length; i++) {
    const [at, view, take = 1] = list[i], start = Math.max(at - take, list[i - 1][0])
    if (t <= start) break
    if (t >= at) { now = view; continue }
    const u = (t - start) / (at - start), k = u * u * u * (u * (u * 6 - 15) + 10)
    return { x: lerp(now.x, view.x, k), y: lerp(now.y, view.y, k), zoom: Math.exp(lerp(Math.log(now.zoom), Math.log(view.zoom), k)), roll: lerp(now.roll ?? 0, view.roll ?? 0, k) }
  }
  return now
}
/** The breath of a hand that holds the camera, and its shake after a blow. */
export const held = (v: View, t: number, much = 1, shake = 0): View => ({
  x: v.x + (Math.sin(t * .83) * 2.6 + Math.sin(t * 1.71 + 1) * 1.4) * much / v.zoom + Math.sin(t * 71) * shake / v.zoom,
  y: v.y + (Math.sin(t * .97 + 2) * 2 + Math.sin(t * 2.03) * 1.1) * much / v.zoom + Math.sin(t * 83 + 1) * shake / v.zoom,
  zoom: v.zoom, roll: (v.roll ?? 0) + Math.sin(t * .61) * .12 * much + Math.sin(t * 57) * shake * .02,
})

// ---------- light ----------
const parsed = new Map<string, string>()
const rgb = (hex: string) => { let c = parsed.get(hex); if (!c) parsed.set(hex, c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(',')); return c }
/** Light around a lamp, added to what is there. */
export function glow(g: Ctx, x: number, y: number, r: number, color: string, strength: number, flat = 1) {
  if (strength <= .004 || r <= 0) return
  const c = rgb(color), fall = g.createRadialGradient(0, 0, 0, 0, 0, r)
  fall.addColorStop(0, `rgba(${c},${strength})`); fall.addColorStop(.18, `rgba(${c},${strength * .56})`); fall.addColorStop(.45, `rgba(${c},${strength * .19})`); fall.addColorStop(.75, `rgba(${c},${strength * .045})`); fall.addColorStop(1, `rgba(${c},0)`)
  g.save(); g.globalCompositeOperation = 'lighter'; g.translate(x, y); g.scale(1, flat); g.fillStyle = fall; g.fillRect(-r, -r, r * 2, r * 2); g.restore()
}
/** The light that leaves (x, y) toward `deg`, `long` units far, opening from `from` to `to` units wide. */
export function beam(g: Ctx, x: number, y: number, deg: number, long: number, from: number, to: number, color: string, strength: number, mode: GlobalCompositeOperation = 'lighter') {
  if (strength <= .004) return
  const c = rgb(color)
  g.save(); g.globalCompositeOperation = mode; g.translate(x, y); g.rotate(deg * Math.PI / 180)
  for (const [wide, part] of [[1, .42], [.8, .33], [.58, .25]] as const) {
    const fall = g.createLinearGradient(0, 0, long, 0)
    fall.addColorStop(0, `rgba(${c},${strength * part})`); fall.addColorStop(.35, `rgba(${c},${strength * part * .5})`); fall.addColorStop(1, `rgba(${c},0)`)
    g.fillStyle = fall; g.beginPath(); g.moveTo(0, -from / 2); g.lineTo(long, -to * wide / 2); g.lineTo(long, to * wide / 2); g.lineTo(0, from / 2); g.fill()
  }
  g.restore()
}
/** The shadow under whoever stands there. */
export function shade(g: Ctx, x: number, y: number, rx: number, ry: number, dark = .5, color = '#03050d') {
  const c = rgb(color), fall = g.createRadialGradient(0, 0, 0, 0, 0, 1)
  fall.addColorStop(0, `rgba(${c},${dark})`); fall.addColorStop(.55, `rgba(${c},${dark * .62})`); fall.addColorStop(1, `rgba(${c},0)`)
  g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = fall; g.fillRect(-1, -1, 2, 2); g.restore()
}
/** Darkens the stage toward its corners. */
export function vignette(g: Ctx, dark = .6, inner = .42) {
  const fall = g.createRadialGradient(CX, CY, STAGE.h * inner, CX, CY, STAGE.h * 1.06)
  fall.addColorStop(0, 'rgba(2,4,12,0)'); fall.addColorStop(.6, `rgba(2,4,12,${dark * .45})`); fall.addColorStop(1, `rgba(2,4,12,${dark})`)
  g.fillStyle = fall; g.fillRect(0, 0, STAGE.w, STAGE.h)
}
/** A color over the whole stage. */
export function veil(g: Ctx, color: string, alpha: number, mode: GlobalCompositeOperation = 'source-over') {
  if (alpha <= .003) return
  g.save(); g.globalAlpha *= Math.min(1, alpha); g.globalCompositeOperation = mode; g.fillStyle = color; g.fillRect(-20, -20, STAGE.w + 40, STAGE.h + 40); g.restore()
}
/** Lightning at these seconds: how bright the sky is now (0 to 1), with its second flicker. */
export const lightning = (t: number, at: readonly number[]) => at.reduce((most, s) => { const d = t - s; return Math.max(most, d < 0 || d > 1.1 ? 0 : d < .05 ? d / .05 : d < .13 ? 1 - (d - .05) * 9 : d < .19 ? .3 + (d - .13) * 10 : .9 * Math.exp(-(d - .19) * 5)) }, 0)
/** The film's black bands above and below, open (0) to closed (1). */
export function bars(g: Ctx, k = 1) { const h = 58 * k; if (h < .5) return; g.fillStyle = '#000'; g.fillRect(-20, -20, STAGE.w + 40, h + 20); g.fillRect(-20, STAGE.h - h, STAGE.w + 40, h + 20) }

// ---------- shadows on a wall ----------
/** Light that falls on something and what stands in its way: `lit` paints the thing as it is under the light, `light`
 * where the light falls (what it paints is lit), `shadows` whoever is before the lamp (any color). `soft`: how blurred. */
export function shadowPlay(g: Ctx, lit: (g: Ctx) => void, light: (g: Ctx) => void, shadows: (g: Ctx) => void, { alpha = 1, soft = 6, dark = .92 } = {}) {
  if (alpha <= .004) return
  const m = g.getTransform(), { width: W, height: H } = g.canvas, k = Math.min(.5, 1.5 / soft), w = Math.ceil(W * k), h = Math.ceil(H * k), small = new DOMMatrix([k, 0, 0, k, 0, 0]).multiply(m)
  apart(g, W, H, a => {
    a.save(); a.setTransform(m); lit(a); a.restore()
    // (the light and the shadows meet while they are small: the whole stage is painted with them once)
    apart(g, w, h, b => {
      b.save(); b.setTransform(small); light(b); b.restore()
      apart(g, w, h, c => {
        c.setTransform(small); shadows(c); b.globalCompositeOperation = 'destination-out'; b.globalAlpha = 1 - (1 - dark) ** .25; const off = soft * W / STAGE.w * .4 * k
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) b.drawImage(c.canvas, 0, 0, w, h, dx * off, dy * off, w, h)
      })
      a.globalCompositeOperation = 'destination-in'; a.drawImage(b.canvas, 0, 0, w, h, 0, 0, W, H)
    })
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha *= alpha; g.drawImage(a.canvas, 0, 0, W, H, 0, 0, W, H); g.restore()
  })
}

// ---------- focus ----------
/** Draws as one layer seen `k` sharp (1: in focus, .05: only its lights), with its own alpha and blending. `box`: all the
 * room it takes, when that is not the whole stage. */
export function through(g: Ctx, k: number, draw: (g: Ctx) => void, alpha = 1, mode: GlobalCompositeOperation = 'source-over', box?: Box) {
  if (alpha <= .004) return
  const { x, y, w: W, h: H } = box ? pixelsOf(g, box) : { x: 0, y: 0, w: g.canvas.width, h: g.canvas.height }
  if (W <= 0 || H <= 0) return
  const w = Math.max(8, Math.ceil(W * k)), h = Math.max(5, Math.ceil(H * k)), small = new DOMMatrix([w / W, 0, 0, h / H, -x * w / W, -y * h / H]).multiply(g.getTransform())
  apart(g, w, h, b => {
    b.setTransform(small); draw(b); b.setTransform(1, 0, 0, 1, 0, 0)
    grown(g, b.canvas, w, h, W, (big, bw, bh) => {
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha *= alpha; g.globalCompositeOperation = mode
      if (k < .4) { const o = .5 / k; g.globalAlpha *= .5; for (const at of [-o, o]) g.drawImage(big, 0, 0, bw, bh, x + at, y + at, W, H) } else g.drawImage(big, 0, 0, bw, bh, x, y, W, H)
      g.restore()
    })
  })
}

/** What is already on the canvas goes by too fast to be seen: `px` stage units of blur along the way it goes. */
export function smear(g: Ctx, px: number) {
  if (px < 1) return
  const { canvas } = g, { width: W, height: H } = canvas, long = px * unitOf(g)
  // (so long a blur needs few pixels along it: the picture is made narrow, half and half again, smeared there and pulled back)
  const narrow = (from: HTMLCanvasElement, w: number) => {
    if (W / w * 24 < long && w > 96) { const half = Math.ceil(w / 2); apart(g, half, H, b => { b.drawImage(from, 0, 0, w, H, 0, 0, half, H); narrow(b.canvas, half) }); return }
    const pass = (from: HTMLCanvasElement, off: number) => {
      if (off > .7) { apart(g, w, H, b => { b.drawImage(from, 0, 0, w, H, 0, 0, w, H); b.globalAlpha = .5; b.drawImage(from, 0, 0, w, H, off, 0, w, H); pass(b.canvas, off / 2) }); return }
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(from, 0, 0, w, H, 0, 0, W, H); g.restore()
    }
    pass(from, long * w / W / 2)
  }
  narrow(canvas, W)
}

// ---------- rain ----------
const wrap = (v: number, size: number) => ((v % size) + size) % size
/** Rain between the camera and the world. `near`: 0 far away to 2 right in front of the lens; `pan`: how far the camera
 * went (stage units); `slant`: sideways per unit fallen. */
export function rain(g: Ctx, t: number, near: 0 | 1 | 2, { pan = 0, slant = -.16, strength = 1, color = '#c3d4ff' }: { pan?: number; slant?: number; strength?: number; color?: string } = {}) {
  const [many, long, wide, alpha, fast, follow] = ([[190, 24, 1, .2, 1150, .35], [80, 66, 1.7, .2, 1700, .8], [13, 250, 5, .085, 2900, 1.7]] as const)[near], W = STAGE.w + 500, H = STAGE.h + long + 260
  g.save(); g.globalAlpha *= alpha * strength; g.strokeStyle = color; g.lineWidth = wide; g.lineCap = 'round'; g.beginPath()
  for (let i = 0; i < many; i++) {
    const a = chanceAt(i * 1.31 + near * 57), b = chanceAt(i * 2.17 + near * 91), y = wrap(b * H + t * fast * (.85 + a * .3), H) - 130, x = wrap(chanceAt(i * 3.7 + near) * W + y * slant - pan * follow, W) - 250, l = long * (.6 + b * .7)
    g.moveTo(x, y); g.lineTo(x - slant * l, y - l)
  }
  g.stroke(); g.restore()
}
/** Drops that hit the ground of the world between x0..x1 and y0..y1: a ring that opens, a crown that jumps. */
export function splashes(g: Ctx, t: number, [x0, y0, w, h]: Box, many: number, { size = 1, strength = 1, color = '#c9d8ff', seed = 0 } = {}) {
  for (let i = 0; i < many; i++) {
    const long = .42 + chanceAt(i * 3.3 + seed) * .4, at = t / long + chanceAt(i * 5.1 + seed), n = Math.floor(at), k = at - n, x = x0 + chanceAt(i * 7.7 + n * 1.37 + seed) * w, down = chanceAt(i * 9.1 + n * 2.11 + seed), y = y0 + down * h, s = size * (.55 + down * .75)
    g.globalAlpha = (1 - k) * .5 * strength; g.strokeStyle = color; g.lineWidth = 1.3 * s; g.beginPath(); g.ellipse(x, y, (2 + k * 15) * s, (.8 + k * 4.6) * s, 0, 0, Math.PI * 2); g.stroke()
    if (k < .55) { const j = k / .55; g.fillStyle = color; for (const side of [-1, .2, 1]) { g.beginPath(); g.arc(x + side * j * 9 * s, y - Math.sin(j * Math.PI) * (13 - Math.abs(side) * 4) * s, 1.4 * s, 0, Math.PI * 2); g.fill() } }
  }
  g.globalAlpha = 1
}
/** Drops falling one after another from the points of an edge. */
export function drips(g: Ctx, t: number, points: readonly Point[], fall: number, { every = .8, color = '#c9d8ff', strength = 1 } = {}) {
  g.save(); g.strokeStyle = g.fillStyle = color; g.lineCap = 'round'
  for (const [i, [x, y]] of points.entries()) {
    const long = every * (.7 + chanceAt(i * 4.3 + x) * .9), k = wrap(t / long + chanceAt(i * 8.1 + y), 1), grow = clamp01(k / .4), d = clamp01((k - .4) / .6), drop = d * d * fall
    g.globalAlpha = .5 * strength
    if (d <= 0) { g.beginPath(); g.arc(x, y + grow * 2, .6 + grow * 1.8, 0, Math.PI * 2); g.fill() } else { g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y + drop); g.lineTo(x, y + Math.max(0, drop - 4 - d * 18)); g.stroke() }
  }
  g.restore()
}

// ---------- water ----------
let still: Ctx | null = null
/** The wet ground below `line` (stage units) gives back what the canvas shows above it, broken by the rain. `inside`:
 * only there (a path in stage units); `squeeze`: how much shorter the image is than what it mirrors. */
export function mirror(g: Ctx, t: number, line: number, deep: number, { alpha = .5, wave = 5, squeeze = 1, inside, x = 0, w = STAGE.w }: { alpha?: number; wave?: number; squeeze?: number; inside?: Path2D; x?: number; w?: number } = {}) {
  const unit = unitOf(g), from = Math.max(0, line - deep * squeeze), high = line - from
  if (line <= 4 || line >= STAGE.h || high < 4) return
  if (!still) still = document.createElement('canvas').getContext('2d')!
  const W = Math.ceil(w * unit / 2), H = Math.ceil(high * unit / 2)
  if (still.canvas.width < W || still.canvas.height < H) { still.canvas.width = Math.max(W, still.canvas.width); still.canvas.height = Math.max(H, still.canvas.height) }
  still.globalCompositeOperation = 'copy'; still.drawImage(g.canvas, x * unit, from * unit, w * unit, high * unit, 0, 0, W, H)
  const slices = Math.min(64, Math.ceil(Math.min(deep, STAGE.h - line) / 4.5)), each = Math.min(deep, STAGE.h - line) / slices
  g.save(); if (inside) g.clip(inside)
  const base = g.globalAlpha
  for (let i = 0; i < slices; i++) {
    const down = i / slices, sy = (high - (i + 1) * each * squeeze) * unit / 2, sh = each * squeeze * unit / 2
    if (sy < 0) break
    const off = (Math.sin(i * 1.13 + t * 7) + Math.sin(i * .47 - t * 4.3) * .8 + Math.sin(i * 2.3 + t * 11) * .5) * wave * (.25 + down)
    g.globalAlpha = base * alpha * (1 - down * .78); g.drawImage(still.canvas, 0, sy, W, sh, x + off, line + i * each, w, each + .7)
  }
  g.restore()
}

// ---------- air ----------
const clouds = new Map<string, HTMLCanvasElement>()
/** A soft puff, `r` in radius. */
export function puff(g: Ctx, x: number, y: number, r: number, color: string, alpha: number, turn = 0) {
  if (alpha <= .004) return
  let c = clouds.get(color)
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = 160; const p = c.getContext('2d')!, k = rgb(color)
    for (let i = 0; i < 15; i++) { const a = chanceAt(i * 3.1) * Math.PI * 2, d = 40 * Math.sqrt(chanceAt(i * 7.3)), px = 80 + Math.cos(a) * d, py = 80 + Math.sin(a) * d, pr = 24 + chanceAt(i * 1.9) * 16, f = p.createRadialGradient(px, py, 0, px, py, pr); f.addColorStop(0, `rgba(${k},.3)`); f.addColorStop(.6, `rgba(${k},.13)`); f.addColorStop(1, `rgba(${k},0)`); p.fillStyle = f; p.fillRect(0, 0, 160, 160) }
    clouds.set(color, c)
  }
  g.save(); g.globalAlpha *= Math.min(1, alpha); g.translate(x, y); if (turn) g.rotate(turn); g.drawImage(c, -r * 1.35, -r * 1.35, r * 2.7, r * 2.7); g.restore()
}
/** Smoke that keeps coming out of a point: each puff grows, rises and is carried by `wind` (units per second). */
export function smoke(g: Ctx, t: number, x: number, y: number, { from = 0, to = Infinity, every = .16, life = 1.8, rise = 60, wind = -40, size = 10, grow = 42, color = '#aab2c4', alpha = .5 } = {}) {
  for (let i = Math.ceil(Math.max(from, t - life) / every); i * every <= Math.min(t, to); i++) {
    const age = t - i * every, k = age / life, a = chanceAt(i * 1.7), b = chanceAt(i * 3.9)
    puff(g, x + wind * age * (.8 + a * .4) + Math.sin(age * 3 + a * 9) * 5 * k, y - rise * age * (.8 + b * .4) * (1 - k * .25), size + grow * Math.sqrt(k), color, alpha * Math.min(1, k * 9) * (1 - k) ** 1.4, a * 6 + age * (a - .5))
  }
}
/** Feathers thrown at the second `at`, tumbling down slowly. */
export function feathers(g: Ctx, t: number, at: number, x: number, y: number, many: number, { spread = 220, up = 260, life = 2.4, size = 1, colors = ['#f7b21b', '#fde68a', '#e5402a'], floor = Infinity } = {}) {
  const d = t - at
  if (d < 0 || d > life) return
  for (let i = 0; i < many; i++) {
    const a = chanceAt(i * 2.9 + at) * 2 - 1, b = chanceAt(i * 5.3 + at), slow = 1 - Math.exp(-d * 3.4), px = x + a * spread * slow + Math.sin(d * 3.2 + i * 1.7) * 13, py = Math.min(floor, y - (.35 + b * .75) * up * slow + d * d * 26 + d * 46), landed = py >= floor
    g.save(); g.globalAlpha *= clamp01((life - d) / .6); g.translate(px, py); g.rotate(landed ? a : Math.sin(d * 3.6 + i) * 1.1 + a * 2); g.scale(size * (.8 + b * .5), size * (.8 + b * .5)); g.fillStyle = colors[i % colors.length]
    g.beginPath(); g.moveTo(-13, 0); g.quadraticCurveTo(-3, -7, 13, -1); g.quadraticCurveTo(-1, 6, -13, 0); g.fill(); g.restore()
  }
}

// ---------- scenery ----------
/** Straight-edged shape. */
export function poly(g: Ctx, color: string, ...p: readonly Point[]) { g.fillStyle = color; g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (const q of p.slice(1)) g.lineTo(q[0], q[1]); g.closePath(); g.fill() }
export function line(g: Ctx, color: string, width: number, ...p: readonly Point[]) { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (const q of p.slice(1)) g.lineTo(q[0], q[1]); g.stroke() }
export function rect(g: Ctx, color: string, x: number, y: number, w: number, h: number, r = 0) { g.fillStyle = color; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
export const down = (g: Ctx, y0: number, y1: number, ...stops: readonly string[]) => { const f = g.createLinearGradient(0, y0, 0, y1); stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c)); return f }
export const across = (g: Ctx, x0: number, x1: number, ...stops: readonly string[]) => { const f = g.createLinearGradient(x0, 0, x1, 0); stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c)); return f }
/** One of these, always the same for the same seed. */
export const pick = <T>(list: readonly T[], seed: number) => list[Math.floor(chanceAt(seed) * list.length) % list.length]
/** 0 to 1 and back, smoothly, between two seconds. */
export const during = (t: number, a: number, b: number, edge = .25) => smooth((t - a) / edge) * smooth((b - t) / edge)
