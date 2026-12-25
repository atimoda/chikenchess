// Drawings as lists of shapes: SVG markup read once, then painted straight on the canvas at any size and in any pose,
// so that a character can be drawn anew in every frame. A tone recolors whatever is painted (the night, a lamp); `lit`
// paints something apart first, to shade it as one piece: the light from one side, the edge that catches it.
import { STAGE, type Ctx } from './timeline'

export type Point = readonly [x: number, y: number]
export type Shape = { path: Path2D; fill?: string; stroke?: string; width: number; alpha: number; clip?: Path2D }
export type Drawing = readonly Shape[]
/** What a color becomes under a light. */
export type Tone = (color: string) => string

const NUMBER = /-?(?:\d+\.?\d*|\.\d+)(?:e-?\d+)?/g
const numbers = (text: string) => (text.match(NUMBER) ?? []).map(Number)

function moved(from: DOMMatrix, transform: string | null) {
  let m = from
  for (const [, op, args] of (transform ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const n = numbers(args)
    if (op === 'translate') m = m.translate(n[0], n[1] ?? 0)
    else if (op === 'scale') m = m.scale(n[0], n[1] ?? n[0])
    else if (op === 'rotate') m = n.length > 2 ? m.translate(n[1], n[2]).rotate(n[0]).translate(-n[1], -n[2]) : m.rotate(n[0])
  }
  return m
}
function outline(el: Element): Path2D | null {
  const n = (name: string, or = 0) => Number(el.getAttribute(name) ?? or), path = new Path2D()
  switch (el.localName) {
    case 'path': return new Path2D(el.getAttribute('d') ?? '')
    case 'rect': { const w = n('width'), h = n('height'); path.roundRect(n('x'), n('y'), w, h, Math.min(n('rx'), w / 2, h / 2)); return path }
    case 'circle': path.arc(n('cx'), n('cy'), n('r'), 0, Math.PI * 2); return path
    case 'ellipse': path.ellipse(n('cx'), n('cy'), n('rx'), n('ry'), 0, 0, Math.PI * 2); return path
  }
  return null
}
const placed = (path: Path2D, m: DOMMatrix) => { const out = new Path2D(); out.addPath(path, m); return out }

type Ink = { fill: string; stroke: string; width: number; alpha: number; clip?: Path2D }
/** SVG markup (paths, rects, circles, ellipses, groups, clips) as shapes, every transform already applied. */
export function drawing(markup: string): Drawing {
  const doc = new DOMParser().parseFromString(`<svg xmlns="http://www.w3.org/2000/svg">${markup}</svg>`, 'image/svg+xml'), out: Shape[] = []
  const read = (el: Element, from: DOMMatrix, over: Ink) => {
    if (el.localName === 'defs' || el.localName === 'clipPath') return
    const m = moved(from, el.getAttribute('transform')), a = (name: string) => el.getAttribute(name)
    const ink: Ink = { fill: a('fill') ?? over.fill, stroke: a('stroke') ?? over.stroke, width: Number(a('stroke-width') ?? over.width), alpha: over.alpha * Number(a('opacity') ?? 1), clip: over.clip }
    const clip = /url\(#([^)]+)\)/.exec(a('clip-path') ?? '')?.[1], held = clip ? doc.getElementById(clip)?.firstElementChild : null, edge = held && outline(held)
    if (edge) ink.clip = placed(edge, moved(m, held.getAttribute('transform')))
    const path = outline(el)
    if (path) out.push({ path: placed(path, m), fill: ink.fill === 'none' ? undefined : ink.fill, stroke: ink.stroke === 'none' ? undefined : ink.stroke, width: ink.width * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)), alpha: ink.alpha, clip: ink.clip })
    for (const child of el.children) read(child, m, ink)
  }
  read(doc.documentElement, new DOMMatrix(), { fill: '#000', stroke: 'none', width: 1, alpha: 1 })
  return out
}
export function paint(g: Ctx, shapes: Drawing, tone: Tone = plain) {
  for (const s of shapes) {
    if (s.clip || s.alpha < 1) { g.save(); if (s.clip) g.clip(s.clip); g.globalAlpha *= s.alpha }
    if (s.fill) { g.fillStyle = tone(s.fill); g.fill(s.path) }
    if (s.stroke) { g.strokeStyle = tone(s.stroke); g.lineWidth = s.width; g.stroke(s.path) }
    if (s.clip || s.alpha < 1) g.restore()
  }
}

/** A path of M, L, C, Q and Z (all absolute) whose points can be moved: a tail that bends, an ear that falls. */
export function soft(d: string) {
  const steps = [...d.matchAll(/([MLCQZ])([^MLCQZ]*)/gi)].map(([, op, args]) => ({ op: op.toUpperCase(), n: numbers(args) }))
  return (to: (x: number, y: number) => Point) => {
    const path = new Path2D()
    for (const { op, n } of steps) {
      if (op === 'Z') { path.closePath(); continue }
      const size = op === 'C' ? 6 : op === 'Q' ? 4 : 2
      for (let i = 0; i + size <= n.length; i += size) {
        const p: number[] = []
        for (let k = i; k < i + size; k += 2) p.push(...to(n[k], n[k + 1]))
        if (op === 'M' && i === 0) path.moveTo(p[0], p[1])
        else if (op === 'C') path.bezierCurveTo(p[0], p[1], p[2], p[3], p[4], p[5])
        else if (op === 'Q') path.quadraticCurveTo(p[0], p[1], p[2], p[3])
        else path.lineTo(p[0], p[1])
      }
    }
    return path
  }
}
/** Turns a point around `at`, further the farther it is (`full`: the distance that turns the whole angle). */
export function bend([ax, ay]: Point, deg: number, full: number) {
  return (x: number, y: number): Point => {
    const dx = x - ax, dy = y - ay, a = deg * Math.PI / 180 * Math.min(1.25, Math.hypot(dx, dy) / full), c = Math.cos(a), s = Math.sin(a)
    return [ax + dx * c - dy * s, ay + dx * s + dy * c]
  }
}

// ---------- light ----------
export const plain: Tone = color => color
const rgb = (color: string) => {
  if (color[0] === '#') { const full = color.length < 7 ? [...color.slice(1)].map(c => c + c).join('') : color.slice(1); return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16)) }
  return numbers(color).slice(0, 3)
}
const remembered = (make: Tone): Tone => { const known = new Map<string, string>(); return color => { let out = known.get(color); if (!out) known.set(color, out = make(color)); return out } }
/** Every color multiplied by a light and pulled `mix` of the way to `into` (the air between, the night). */
export const under = (light: string, into = '#000000', mix = 0): Tone => {
  const l = rgb(light), to = rgb(into)
  return remembered(color => { const c = rgb(color); return `rgb(${c.map((v, i) => Math.round(v * l[i] / 255 * (1 - mix) + to[i] * mix)).join(',')})` })
}
/** Everything the same color: a shape against the light. */
export const shape = (color: string): Tone => () => color

const sheets = new WeakMap<HTMLCanvasElement, [Ctx, Ctx]>()
/** Two blank canvases as big as this one, kept for it. */
function sheetsOf(g: Ctx): [Ctx, Ctx] {
  let two = sheets.get(g.canvas)
  if (!two) {
    two = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = g.canvas.width; c.height = g.canvas.height; const s = c.getContext('2d')!; s.lineCap = s.lineJoin = 'round'; return s }) as [Ctx, Ctx]
    sheets.set(g.canvas, two)
  }
  return two
}
export type Light = {
  /** a color laid over everything, 0 to 1 */
  veil?: readonly [color: string, strength: number]
  /** the light's color and strength on the side it comes from (degrees: 0 from the right, 90 from below, -90 from above), fading across */
  key?: readonly [color: string, strength: number, from: number]
  /** the edge it draws there, `wide` stage units */
  rim?: readonly [color: string, strength: number, wide: number]
  alpha?: number
}
/** Paints `draw` as one piece inside `box` (its own units), lit: nothing of it shows through itself, and light falls on it whole. */
export function lit(g: Ctx, [bx, by, bw, bh]: readonly [number, number, number, number], light: Light, draw: (g: Ctx) => void) {
  const m = g.getTransform(), { width: W, height: H } = g.canvas, unit = H / STAGE.h
  const xs = [bx, bx + bw, bx, bx + bw].map((x, i) => m.a * x + m.c * (i < 2 ? by : by + bh) + m.e), ys = [bx, bx + bw, bx, bx + bw].map((x, i) => m.b * x + m.d * (i < 2 ? by : by + bh) + m.f)
  const x = Math.max(0, Math.floor(Math.min(...xs))), y = Math.max(0, Math.floor(Math.min(...ys))), w = Math.min(W, Math.ceil(Math.max(...xs))) - x, h = Math.min(H, Math.ceil(Math.max(...ys))) - y
  if (w <= 0 || h <= 0) return
  const [a, b] = sheetsOf(g), alpha = light.alpha ?? 1
  a.save(); a.setTransform(1, 0, 0, 1, 0, 0); a.clearRect(x, y, w, h); a.beginPath(); a.rect(x, y, w, h); a.clip()
  a.save(); a.setTransform(m); draw(a); a.restore()
  const from = (light.key?.[2] ?? 0) * Math.PI / 180, cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, far = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2.6
  a.globalCompositeOperation = 'source-atop'
  if (light.veil) { a.globalAlpha = light.veil[1]; a.fillStyle = light.veil[0]; a.fillRect(x, y, w, h) }
  if (light.key) {
    const [color, strength] = light.key, fall = a.createLinearGradient(cx + Math.cos(from) * far, cy + Math.sin(from) * far, cx - Math.cos(from) * far, cy - Math.sin(from) * far), c = rgb(color).join(',')
    fall.addColorStop(0, `rgba(${c},1)`); fall.addColorStop(.5, `rgba(${c},.35)`); fall.addColorStop(1, `rgba(${c},0)`)
    a.globalAlpha = strength; a.fillStyle = fall; a.fillRect(x, y, w, h)
  }
  if (light.rim) {
    // what is left of the outline after taking away the same outline moved off the light
    const [color, strength, wide] = light.rim, dx = -Math.cos(from) * wide * unit, dy = -Math.sin(from) * wide * unit
    b.save(); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(x, y, w, h); b.beginPath(); b.rect(x, y, w, h); b.clip()
    b.drawImage(a.canvas, x, y, w, h, x, y, w, h); b.globalCompositeOperation = 'source-in'; b.fillStyle = color; b.fillRect(x, y, w, h)
    b.globalCompositeOperation = 'destination-out'; b.drawImage(a.canvas, x, y, w, h, x + dx, y + dy, w, h); b.restore()
    a.globalAlpha = strength; a.drawImage(b.canvas, x, y, w, h, x, y, w, h)
  }
  a.restore()
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha *= alpha; g.drawImage(a.canvas, x, y, w, h, x, y, w, h); g.restore()
}
