// The Pátio's scenery in WebGL. The page keeps laying it out in HTML and SVG (patio-layout.tsx, parallax.tsx); here each
// of its pieces (a house, a lamp, a range of mountains) is turned into images, in tiles, only where the camera is near,
// and drawn on one canvas under the page's world. A piece drawn here hides its HTML. What sways is cut where it
// bends (scenery-motion.ts). What moves in another way, or is still being painted, stays HTML; as the page is over the
// canvas, whatever goes in front of it stays HTML too, so the order is always the page's.
import { cameraView, depthOffset, liveCamera, slideOf } from "@/lib/pigchicken/live-camera"
import { stageHeight, stageWidth } from "@/lib/stage-size"
import type { GlStage } from "./batch"
import { pieceOf, settingOf, type Piece, type Setting } from "./page-image"
import { MOVERS, RESTLESS_PARTS, STILL, VANE, after, driftAt, moved, moverOf, type Affine, type Mover } from "./scenery-motion"

type Box = { x: number; y: number; w: number; h: number }
type Slide = { x: number; y: number; rest: boolean }
/** One image of a piece: `side` world px of it, or as much as there is (w, h). tex null: nothing is drawn there. */
type Tile = { tex: WebGLTexture | null; px: number; py: number; w: number; h: number; seen: number }
type Level = { side: number; scale: number; tiles: Map<string, Tile> }
/** What is drawn in the scenery by its own code (the rain between the layers). */
export type Live = { can: () => boolean; draw: (gl: GlStage, W: number, H: number) => void }
type Unit = {
  nodes: Element[]
  /** where it is in the world with the camera at 0; null: not measured yet */
  box: Box | null
  slide: Slide
  /** it repeats from side to side every so many px (the sky) */
  period?: number
  /** how sharp it is worth being, at most */
  cap: number
  drift?: Drift
  live?: Live
  /** the thing it is a part of (a tree is its trunk, its crown and each petal), with the other parts of it */
  home?: HTMLElement
  mates?: Unit[]
  /** what moves it, from the outside in */
  movers?: Mover[]; under?: SVGGraphicsElement[]
  /** it moves by itself, or cannot be an image */
  moves: boolean
  /** changed: its HTML shows until it is painted again. aged: only its light did, the old images serve meanwhile */
  changed: number; aged: boolean
  marks: number[]
  fine: Level | null; coarse: Level | null; old: Level | null
  shown: boolean
  chunks: Map<string, { piece: Piece | null; seen: number; bad?: boolean }>
  edition: number
}
type Drift = { reach: number; time: number; animation: Animation | null }

const TILE = 512, CHUNK = 2048, GUTTER = 1, CRUMB = 4
const COARSE = { side: 1024, scale: 0.5 }
// ms of a frame that painting tiles may take (one is always painted), and what the images may weigh
const BUDGET = 5
export const SCENERY_BYTES = 112e6
const QUIET = 350
/** a piece that changes this many times in a second and a half moves by itself */
const RESTLESS = 5
const NOWHERE: Slide = { x: 0, y: 0, rest: false }
const all = "style, script", FILMS = "animate, animateTransform, canvas, video, iframe, input, textarea"
const near = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
const grown = (b: Box, x: number, y: number): Box => ({ x: b.x - x, y: b.y - y, w: b.w + 2 * x, h: b.h + 2 * y })

const live = new WeakMap<Element, Live>()
/** `el` of the scenery is drawn by `draw` when it is WebGL's turn (`taken(el)` says so). Gives back how to stop it. */
let lively = 0
export function drawsItself(el: Element, draw: Live) { live.set(el, draw); lively++; return () => { live.delete(el); lively++ } }
export const taken = (el: Element) => el.hasAttribute("data-gl")

export class SceneryPainter {
  /** pieces near the camera, and how many of them WebGL draws */
  seen = 0; drawn = 0; waiting = 0
  private units: Unit[] = []
  private by = new Map<Element, Unit>()
  private stale = true
  private watch: MutationObserver
  private setting: Setting | null = null
  private look = ""
  private busy = 0
  private sheet = document.createElement("canvas")
  private pen = this.sheet.getContext("2d", { willReadFrequently: true })!
  private crumb = small()
  private frame = 0
  private lastZoom = 1
  private last = 0
  private zoomed = 0
  private refused = false
  private lively = 0
  constructor(private world: HTMLElement, private gl: GlStage) {
    this.sheet.width = this.sheet.height = 1
    this.watch = new MutationObserver(list => this.changes(list))
    this.watch.observe(world, { subtree: true, childList: true, characterData: true, attributes: true })
    this.watch.observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class"] })
  }

  // ---------- what there is ----------
  private changes(list: MutationRecord[]) {
    const now = performance.now(), hit = new Set<Unit>()
    let root = false
    for (const m of list) {
      const el = m.target as Element
      if (m.type === "attributes") {
        if (m.attributeName === "data-gl" || m.attributeName === "data-patio-visible") continue
        if (el === document.documentElement) { root = true; continue }
        if (el === this.world || (m.attributeName === "style" && (slideOf(el as HTMLElement) || el.matches(`.scenery-wind-bend, ${VANE}`)))) continue
      }
      let u: Unit | undefined
      for (let at: Element | null = m.type === "characterData" ? el.parentElement : el; at && at !== this.world; at = at.parentElement) if ((u = this.by.get(at))) break
      if (u) { if (!u.live) hit.add(u); continue }
      if (m.type === "childList") { if (this.scenic(el)) this.stale = true }
      // a box round many pieces: their light changed
      else if (m.type === "attributes" && m.attributeName === "style") for (const o of this.units) if (el.contains(o.nodes[0])) { o.aged = true; o.changed = now }
    }
    if (root) { const look = this.lookNow(); if (look !== this.look) { this.look = look; this.setting = null; for (const u of this.units) { u.aged = true; u.changed = now } } }
    // the whole sky changing its hour is not each thing changing: what is painted serves until the new images come
    const light = hit.size > 6 && hit.size > this.units.length * 0.4
    for (const u of hit) {
      u.changed = now
      if (light) { u.aged = true; continue }
      u.marks = [...u.marks.filter(t => now - t < 1500), now]
      if (u.marks.length > RESTLESS) u.moves = true
      this.forget(u)
      if (u.mates) { for (const o of u.mates) { this.by.delete(o.nodes[0]); this.drop(o) } this.by.delete(u.home!); this.stale = true }
    }
  }
  private lookNow() { const s = document.documentElement.style; return ["--patio-sil", "--patio-horizon", "--patio-depth-contrast", "--patio-depth-light", "--patio-depth-grey"].map(k => s.getPropertyValue(k)).join() + document.documentElement.className }
  private scenic(el: Element) { return !el.closest("[data-chicken-platforms], [data-chicken-colliders], [data-scenery-over]") }

  /** The pieces, back to front, as the page has them now. */
  private survey() {
    this.stale = false
    const before = this.by, units: Unit[] = []
    this.by = new Map()
    const add = (nodes: Element[], more: Partial<Unit> = {}) => {
      let u = before.get(nodes[0])
      if (!u || u.nodes.length !== nodes.length) u = fresh(nodes)
      Object.assign(u, more)
      u.slide = slideAbove(nodes[0], this.world)
      for (const n of nodes) this.by.set(n, u)
      units.push(u)
    }
    // a tree is cut where it bends: what is under one bend is one image
    const cut = (el: HTMLElement) => {
      const had = before.get(el)?.mates
      const mates = had ?? this.partsOf(el)
      if (!mates) return false
      const s = slideAbove(el, this.world)
      for (const u of mates) { u.slide = s; for (const n of u.nodes) this.by.set(n, u); units.push(u) }
      if (mates[0]) this.by.set(el, mates[0])
      return true
    }
    const walk = (el: Element) => {
      if (el.matches(all) || el.hasAttribute("data-chicken-platforms") || el.hasAttribute("data-scenery-over") || el.hasAttribute("data-patio-limits")) return
      if (el.hasAttribute("data-scenery-period")) {
        const { sceneryPeriod, sceneryCap } = (el as HTMLElement).dataset
        add([el, ...(el.nextElementSibling?.hasAttribute("data-scenery-texture") ? [el.nextElementSibling] : [])], { period: Number(sceneryPeriod) || undefined, cap: Number(sceneryCap) || 4 }); return
      }
      if (el.hasAttribute("data-scenery-texture")) return
      if (live.has(el)) { add([el], { live: live.get(el) }); return }
      if (el.hasAttribute("data-mine-numbers")) { if (el.childElementCount) add([el], { moves: true, box: null }); return }
      if (el.hasAttribute("data-patio-visible") && [...el.children].some(k => live.has(k))) { for (const k of el.children) walk(k); return }
      if (el instanceof HTMLElement && el.dataset.patioVisible && el.querySelector(`${MOVERS}, ${RESTLESS_PARTS}`) && cut(el)) return
      if (el.hasAttribute("data-patio-visible") || el instanceof SVGElement) { add([el], el.classList.contains("px-cloud") ? { drift: driftOf(el as SVGElement) } : {}); return }
      const kids = [...el.children].filter(k => !k.matches(all))
      if (kids.length && (el.hasAttribute("data-scenery") || kids.some(k => k.matches("[data-patio-visible], svg, [data-scenery]") || k.querySelector("[data-patio-visible]")))) kids.forEach(walk)
      else add([el])
    }
    for (const el of this.world.children) walk(el)
    for (const u of before.values()) if (this.by.get(u.nodes[0]) !== u) this.drop(u)
    this.units = units
  }

  private partsOf(el: HTMLElement): Unit[] | null {
    // (half see-through as a whole: its parts would show through each other)
    for (let at: Element | null = el; at && at !== this.world; at = at.parentElement) if (getComputedStyle(at).opacity !== "1") return null
    const parts: { nodes: Element[]; under: Element[]; moves: boolean }[] = []
    const go = (node: Element, under: Element[]) => {
      if (node.matches(all) || node.matches("defs, clipPath, mask, title, desc, symbol")) return
      const chain = node.matches(MOVERS) ? [...under, node] : under
      const moves = node.matches(RESTLESS_PARTS)
      if (!moves && node.querySelector(`${MOVERS}, ${RESTLESS_PARTS}`)) { for (const k of node.children) go(k, chain); return }
      if (getComputedStyle(node).display === "none") return
      const last = parts.at(-1)
      if (last && last.moves === moves && last.under.length === chain.length && last.under.at(-1) === chain.at(-1)) last.nodes.push(node); else parts.push({ nodes: [node], under: chain, moves })
    }
    for (const k of el.children) go(k, [])
    if (parts.some(p => p.under.length > 0 && p.nodes.some(n => !(n instanceof SVGGraphicsElement)))) return null
    const mates: Unit[] = parts.map(p => ({ ...fresh(p.nodes), moves: p.moves, home: el, under: p.under as SVGGraphicsElement[] }))
    for (const u of mates) u.mates = mates
    return mates
  }
  /** The same for a part of a tree: from its own drawing, as it is swaying. */
  private measurePart(u: Unit) {
    const W = this.world.getBoundingClientRect(), z = liveCamera.zoom, o = depthOffset(1, true), rest = depthOffset(1), s = u.slide
    const known = new Map<Element, Affine>()
    const homeOf = (el: SVGGraphicsElement): Affine => {
      const svg = el.ownerSVGElement ?? el as unknown as SVGSVGElement
      let m = known.get(svg)
      if (!m) { const c = svg.getScreenCTM()!; known.set(svg, m = [c.a / z, c.b / z, c.c / z, c.d / z, (c.e - W.left) / z - s.x * o.x, (c.f - W.top) / z - s.y * (s.rest ? rest.y : o.y)]) }
      const way: DOMMatrix[] = []
      for (let at: Element | null = el; at && at !== svg; at = at.parentElement) { const t = at.matches(MOVERS) ? null : (at as SVGGraphicsElement).transform?.baseVal; if (t?.numberOfItems) for (let i = t.numberOfItems - 1; i >= 0; i--) way.unshift(t.getItem(i).matrix as unknown as DOMMatrix) }
      return way.reduce<Affine>((a, t) => after(a, [t.a, t.b, t.c, t.d, t.e, t.f]), m)
    }
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity
    for (const n of u.nodes as SVGGraphicsElement[]) {
      if (!(n instanceof SVGGraphicsElement) || !n.ownerSVGElement) {
        const q = (n as Element).getBoundingClientRect(), x = (q.left - W.left) / z - s.x * o.x, y = (q.top - W.top) / z - s.y * (s.rest ? rest.y : o.y)
        if (q.width) { l = Math.min(l, x); t = Math.min(t, y); r = Math.max(r, x + q.width / z); b = Math.max(b, y + q.height / z) }
        continue
      }
      const q = n.getBBox(), m = homeOf(n)
      for (const p of [moved(m, q.x, q.y), moved(m, q.x + q.width, q.y), moved(m, q.x, q.y + q.height), moved(m, q.x + q.width, q.y + q.height)]) { l = Math.min(l, p.x); t = Math.min(t, p.y); r = Math.max(r, p.x); b = Math.max(b, p.y) }
    }
    u.box = r < l ? { x: 0, y: 0, w: 0, h: 0 } : grown({ x: l, y: t, w: r - l, h: b - t }, 8, 8)
    u.movers = u.under!.map(el => moverOf(el, homeOf(el), el.ownerSVGElement!.viewBox.baseVal))
  }
  private measure(u: Unit) {
    if (u.under) { this.measurePart(u); return }
    const W = this.world.getBoundingClientRect(), z = liveCamera.zoom, o = depthOffset(1, true), rest = depthOffset(1)
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity
    for (const node of u.nodes) for (const el of [node, ...node.querySelectorAll("*")]) {
      if (el.closest("defs, clipPath, mask, pattern, style")) continue
      const q = el.getBoundingClientRect()
      if (!q.width && !q.height) continue
      l = Math.min(l, q.left); t = Math.min(t, q.top); r = Math.max(r, q.right); b = Math.max(b, q.bottom)
      // (what overflows a drawing that hides it is not seen)
      if (el === node && el instanceof SVGElement && getComputedStyle(el).overflow === "hidden") break
    }
    if (r < l) { u.box = { x: 0, y: 0, w: 0, h: 0 }; return }
    const s = u.slide, dx = s.x * o.x + (u.drift ? u.drift.reach * this.drift(u.drift) : 0), dy = s.y * (s.rest ? rest.y : o.y), wide = u.nodes[0].matches("[data-backdrop-layer], [data-scenery-period]"), pad = wide ? 0 : 24
    u.box = grown({ x: (l - W.left) / z - dx, y: (t - W.top) / z - dy, w: (r - l) / z, h: (b - t) / z }, pad, wide ? 2 : 24)
    // what an image cannot show, or shows only standing still
    const node = u.nodes[0]
    if (!u.live && !u.period) {
      const own = node.getAnimations?.({ subtree: true }).filter(a => !(u.drift && (a.effect as KeyframeEffect | null)?.target === node) && a.playState !== "finished") ?? []
      if (own.length || node.matches(FILMS) || node.querySelector(FILMS)) u.moves = true
    }
  }
  private drift(d: Drift) {
    const now = document.timeline.currentTime as number | null, at = d.animation?.startTime as number | null | undefined
    return driftAt((now ?? performance.now()) - (at ?? 0), d.time)
  }

  // ---------- images ----------
  private drop(u: Unit) { this.show(u, false); this.forget(u) }
  private forget(u: Unit) {
    u.edition++; u.chunks.clear(); u.box = null; u.aged = false
    for (const l of [u.fine, u.coarse, u.old]) if (l) this.clear(l)
    u.fine = u.coarse = u.old = null
  }
  private clear(l: Level) { for (const t of l.tiles.values()) if (t.tex) this.gl.deleteTile(t.tex, t.px, t.py); l.tiles.clear() }
  /** The images a view of it takes: which tiles, from first to last. */
  private span(u: Unit, side: number, v: Box) {
    const b = u.box!, x0 = Math.max(v.x, b.x), y0 = Math.max(v.y, b.y), x1 = Math.min(v.x + v.w, b.x + b.w), y1 = Math.min(v.y + v.h, b.y + b.h)
    return x1 <= x0 || y1 <= y0 ? null : { l: Math.floor((x0 - b.x) / side), t: Math.floor((y0 - b.y) / side), r: Math.ceil((x1 - b.x) / side) - 1, b: Math.ceil((y1 - b.y) / side) - 1 }
  }
  private name(u: Unit, side: number, c: number, r: number) { if (u.period) { const n = Math.round(u.period / side); c = ((c % n) + n) % n } return `${c},${r}` }
  private levelFor(u: Unit, z: number): { side: number; scale: number } {
    const scale = Math.min(u.cap, z * this.gl.density)
    let side = 32
    while (side * 2 * scale <= TILE * 1.001) side *= 2
    if (u.period) side = u.period / Math.max(1, Math.ceil(u.period / side))
    return { side, scale }
  }
  /** One tile, painted now; false: its piece of the page is not an image yet. */
  private paintTile(u: Unit, level: Level, c: number, r: number): boolean {
    const b = u.box!, { side, scale } = level, key = this.name(u, side, c, r)
    if (u.period) c = ((c % Math.round(u.period / side)) + Math.round(u.period / side)) % Math.round(u.period / side)
    // (a little of the neighbours all round, so no seam shows between two)
    const g = GUTTER / scale, x0 = c * side - g, y0 = r * side - g, k = (Math.ceil(side * scale) + 2 * GUTTER) / (side + 2 * g)
    // (where the piece ends, so does its last image)
    const cut = (from: number, whole: number) => Math.max(1, Math.min(Math.ceil(side * scale), Math.ceil((whole - from) * k))) + 2 * GUTTER
    const px = u.period ? Math.ceil(side * scale) + 2 * GUTTER : cut(c * side, b.w), py = cut(r * side, b.h), w = px / k - 2 * g, h = py / k - 2 * g
    const { sheet, pen } = this
    const c0 = Math.max(0, Math.floor(x0 / CHUNK)), c1 = Math.min(Math.ceil(b.w / CHUNK) - 1, Math.floor((x0 + side + 2 * g) / CHUNK)), r0 = Math.max(0, Math.floor(y0 / CHUNK)), r1 = Math.min(Math.ceil(b.h / CHUNK) - 1, Math.floor((y0 + side + 2 * g) / CHUNK))
    const parts: { p: Piece; x: number; y: number }[] = []
    let ready = true
    for (let i = c0; i <= c1; i++) for (let j = r0; j <= r1; j++) { const p = this.chunk(u, i, j); if (p) parts.push({ p, x: i * CHUNK, y: j * CHUNK }); else ready = false }
    // (what repeats begins where it ends: to the left of its first tile is the end of the piece before it)
    const turn = u.period && c === 0 && b.w >= u.period ? u.period : 0, ends: typeof parts = []
    if (turn) for (let j = r0; j <= r1; j++) { const i = Math.floor((turn - g) / CHUNK), p = this.chunk(u, i, j); if (p) ends.push({ p, x: i * CHUNK - turn, y: j * CHUNK }); else ready = false }
    if (!ready) return false
    if (sheet.width !== px || sheet.height !== py) { sheet.width = px; sheet.height = py } else { pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, px, py) }
    pen.setTransform(k, 0, 0, k, -x0 * k, -y0 * k)
    for (const { p, x, y } of parts) pen.drawImage(p.image, x, y, p.w, p.h)
    if (ends.length) {
      pen.save(); pen.beginPath(); pen.rect(-g, y0, g, side + 2 * g); pen.clip()
      for (const { p, x, y } of ends) pen.drawImage(p.image, x, y, p.w, p.h)
      pen.restore()
    }
    let empty = true, plain = true
    try {
      const bits = new Uint32Array(pen.getImageData(0, 0, px, py).data.buffer)
      for (let i = 0; i < bits.length && (empty || plain); i++) { if (bits[i] >>> 24) empty = false; if (bits[i] !== bits[0]) plain = false }
    } catch { this.refused = true; return false } // this browser does not let such an image be read
    // (one colour from side to side: a crumb of it is enough)
    if (plain && !empty) { this.crumb.pen.clearRect(0, 0, CRUMB, CRUMB); this.crumb.pen.drawImage(sheet, 0, 0, CRUMB, CRUMB, 0, 0, CRUMB, CRUMB) }
    const from = plain ? this.crumb.sheet : sheet
    level.tiles.set(key, { tex: empty ? null : this.gl.createTile(from), px: from.width, py: from.height, w, h, seen: this.frame })
    return true
  }
  private chunk(u: Unit, i: number, j: number): Piece | null {
    const key = `${i},${j}`, had = u.chunks.get(key)
    if (had) { had.seen = this.frame; if (had.bad) u.moves = true; return had.piece }
    if (this.busy >= 2) return null
    const b = u.box!, made: { piece: Piece | null; seen: number; bad?: boolean } = { piece: null, seen: this.frame }, edition = u.edition
    u.chunks.set(key, made); this.busy++
    this.setting ??= settingOf(this.world)
    pieceOf(u.nodes, this.world, b.x + i * CHUNK, b.y + j * CHUNK, Math.min(CHUNK, Math.ceil(b.w - i * CHUNK)), Math.min(CHUNK, Math.ceil(b.h - j * CHUNK)), el => !!slideOf(el as HTMLElement) || (!!u.drift && el === u.nodes[0]) || !!u.under?.includes(el as SVGGraphicsElement), this.setting)
      .then(p => { if (edition === u.edition) made.piece = p }, () => { made.bad = true }).finally(() => { this.busy-- })
    return null
  }

  // ---------- a frame ----------
  private show(u: Unit, to: boolean) { if (u.shown === to) return; u.shown = to; for (const n of u.nodes) n.toggleAttribute("data-gl", to) }
  /** All of it HTML again (split screen, the editor). */
  rest() { for (const u of this.units) this.show(u, false) }
  /** Draws what can be drawn; the rest is left to the page. */
  paint(now: number) {
    const { gl } = this, W = stageWidth(), H = stageHeight(), cam = liveCamera, z = cam.zoom, view = cameraView(cam)
    this.frame++
    if (this.refused) { this.rest(); return }
    if (this.stale || this.lively !== lively) { this.lively = lively; this.survey() }
    if (z !== this.lastZoom) { this.lastZoom = z; this.zoomed = now }
    const settled = now - this.zoomed > 160, o = depthOffset(1, true, cam), rest = depthOffset(1, false, cam)
    const front: { u: Unit; dx: number; dy: number; seen: boolean; v: Box; box: Box; m?: Affine; alpha?: number }[] = []
    // (measuring makes the browser lay the page out: a few in each frame)
    let measured = 0
    for (const u of this.units) {
      if (u.changed && !u.aged && now - u.changed < QUIET) { front.push({ u, dx: 0, dy: 0, seen: true, v: view, box: this.guess(u) ?? view }); continue }
      // (off the screen the page does not even lay it out)
      if (!u.box && (u.home ?? u.nodes[0]).getAttribute("data-patio-visible") === "false") { this.show(u, false); continue }
      if (!u.box) { if (u.moves && !u.live && !u.under) { const g = this.guess(u); front.push({ u, dx: 0, dy: 0, seen: !g || near(g, view), v: view, box: g ?? view }); continue } if (measured++ > 40) { front.push({ u, dx: 0, dy: 0, seen: true, v: view, box: view }); continue } this.measure(u) }
      const s = u.slide, dx = s.x * o.x + (u.drift ? u.drift.reach * this.drift(u.drift) : 0), dy = s.y * (s.rest ? rest.y : o.y), b = u.box!
      let box = u.live ? view : { x: b.x + dx, y: b.y + dy, w: b.w, h: b.h }, v = { x: view.x - dx, y: view.y - dy, w: view.w, h: view.h }, m: Affine | undefined, alpha = 1
      if (u.movers?.length && near(box, grown(view, view.w * .6 + b.h, view.h * .6 + b.h))) {
        m = STILL
        for (const by of u.movers) { const n = by.now(now); m = after(m, n.m); alpha *= n.alpha }
        // (how far it takes it: that much more of it may be seen)
        const far = Math.max(...[[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([x, y]) => { const p = moved(m!, x, y); return Math.max(Math.abs(p.x - x), Math.abs(p.y - y)) }))
        box = grown(box, far, far); v = grown(v, far, far)
      }
      if (u.live || near(box, grown(view, view.w * .6, view.h * .6))) front.push({ u, dx, dy, seen: u.live !== undefined || near(box, view), v, box, m, alpha })
      else { this.show(u, false); if (u.chunks.size) u.chunks.clear() }
    }
    // the images each needs
    const jobs: { u: Unit; level: Level; c: number; r: number; rank: number }[] = []
    let blockers: Box[] = []
    this.seen = this.drawn = this.waiting = 0
    const turn: typeof front = []
    for (const one of front) {
      const { u, seen, v, box } = one
      let can = false
      if (u.live) can = u.live.can()
      else if (!u.moves && u.box) {
        const want = this.levelFor(u, z), b = u.box
        if (!u.fine) u.fine = { ...want, tiles: new Map() }
        else if (settled && Math.abs(u.fine.scale / want.scale - 1) > .02 && !u.old) { u.old = u.fine; u.fine = { ...want, tiles: new Map() } }
        if (u.aged && u.fine.tiles.size && !u.old && now - u.changed > QUIET) { u.aged = false; u.edition++; u.chunks.clear(); if (u.coarse) this.clear(u.coarse); u.old = u.fine; u.fine = { side: u.old.side, scale: u.old.scale, tiles: new Map() } }
        if (!u.coarse) u.coarse = { side: u.period ? this.levelFor(u, .5).side : COARSE.side, scale: Math.min(COARSE.scale, u.cap), tiles: new Map() }
        const ask = (level: Level, where: Box, rank: number) => {
          const s = this.span(u, level.side, where)
          let whole = true
          if (s) for (let r = s.t; r <= s.b; r++) for (let c = s.l; c <= s.r; c++) { const t = level.tiles.get(this.name(u, level.side, c, r)); if (t) t.seen = this.frame; else { whole = false; jobs.push({ u, level, c, r, rank }) } }
          return whole
        }
        const fine = !seen || ask(u.fine, v, u.shown ? 1 : 0)
        const old = !!u.old && this.has(u, u.old, v), coarse = this.has(u, u.coarse, v)
        if (fine) { if (u.old && seen) { this.clear(u.old); u.old = null } }
        // the ones about to come in
        ask(u.fine, grown(v, v.w * .22, v.h * .12), 2); ask(u.coarse, grown(v, v.w * .6, v.h * .4), seen && !u.shown ? 3 : 2)
        can = b.w <= 0 || fine || old || u.shown && coarse
        if (seen && !fine) this.waiting++
      }
      if (!seen) { this.show(u, can && u.shown); continue }
      this.seen++
      if (can && blockers.length && blockers.some(o => near(o, box))) can = false
      if (can) { turn.push(one); this.drawn++ } else blockers.push(box)
      this.show(u, can)
    }
    blockers = []
    gl.begin(W, H, Math.min(2, Math.max(1, window.devicePixelRatio || 1)), null)
    const d = gl.density, snap = (n: number) => Math.round(n * d) / d
    for (const { u, dx, dy, v, m, alpha } of turn) {
      if (u.live) { u.live.draw(gl, W, H); continue }
      const b = u.box!, x = W / 2 * (1 - z) + (b.x + dx - cam.x) * z, y = H / 2 * (1 - z) + (b.y + dy + cam.y) * z
      // (on whole px of the screen, as sharp as it was painted)
      const sharp = u.fine && Math.abs(u.fine.scale - z * d) < 1e-3, ox = sharp ? snap(x) : x, oy = sharp ? snap(y) : y
      this.lay(u, v, ox, oy, z, m && { m, x: W / 2 * (1 - z) + (dx - cam.x) * z, y: H / 2 * (1 - z) + (dy + cam.y) * z, z }, alpha)
    }
    gl.end()
    // (the slower the frames, the more of each: a slow phone must not wait long with both drawings)
    this.work(jobs, Math.min(24, Math.max(BUDGET, (now - this.last) * .3))); this.last = now
    if (this.frame % 30 === 0 && gl.textureBytes > SCENERY_BYTES) this.lighten()
  }
  /** Where a piece not measured is, by what the page says of it. */
  private guess(u: Unit): Box | null {
    const el = u.home ?? u.nodes[0] as HTMLElement
    if (!u.moves && !u.changed || !el.style?.left) return null
    const W = this.world.getBoundingClientRect(), q = el.getBoundingClientRect(), z = liveCamera.zoom, pad = Math.max(60, q.width / z * .25)
    return q.width ? grown({ x: (q.left - W.left) / z, y: (q.top - W.top) / z, w: q.width / z, h: q.height / z }, pad, pad) : null
  }
  private has(u: Unit, level: Level, v: Box) {
    const s = this.span(u, level.side, v)
    if (s) for (let r = s.t; r <= s.b; r++) for (let c = s.l; c <= s.r; c++) if (!level.tiles.has(this.name(u, level.side, c, r))) return false
    return true
  }
  private lay(u: Unit, v: Box, ox: number, oy: number, z: number, bend: Bend | undefined, alpha = 1) {
    if (!alpha) return
    this.bend = bend; this.alpha = alpha
    const fine = u.fine!, s = this.span(u, fine.side, v)
    if (!s) return
    for (let r = s.t; r <= s.b; r++) for (let c = s.l; c <= s.r; c++) {
      const t = fine.tiles.get(this.name(u, fine.side, c, r)), x = c * fine.side, y = r * fine.side
      if (t) { if (t.tex) this.put(t, ox, oy, z, x, y, t.w, t.h, 0, 0); continue }
      // not painted yet at this sharpness: from the last one, or from the rough one
      for (const l of [u.old, u.coarse]) {
        if (!l || !this.has(u, l, { x: u.box!.x + x, y: u.box!.y + y, w: fine.side, h: fine.side })) continue
        const c0 = Math.floor(x / l.side + 1e-6), c1 = Math.ceil((x + fine.side) / l.side - 1e-6), r0 = Math.floor(y / l.side + 1e-6), r1 = Math.ceil((y + fine.side) / l.side - 1e-6)
        for (let i = c0; i < c1; i++) for (let j = r0; j < r1; j++) {
          const o = l.tiles.get(this.name(u, l.side, i, j))
          if (!o?.tex) continue
          o.seen = this.frame
          const xa = Math.max(x, i * l.side), ya = Math.max(y, j * l.side), xb = Math.min(x + fine.side, i * l.side + o.w), yb = Math.min(y + fine.side, j * l.side + o.h)
          if (xb > xa && yb > ya) this.put(o, ox, oy, z, xa, ya, xb - xa, yb - ya, xa - i * l.side, ya - j * l.side)
        }
        break
      }
    }
  }
  private bend: Bend | undefined
  private alpha = 1
  /** Part of an image (from u, v of it; world px) at x, y of its piece, whose corner is at ox, oy of the screen. */
  private put(t: Tile, ox: number, oy: number, z: number, x: number, y: number, w: number, h: number, u: number, v: number) {
    const gu = GUTTER / t.px, gv = GUTTER / t.py, ku = (1 - 2 * gu) / t.w, kv = (1 - 2 * gv) / t.h, b = this.bend
    let sx = ox + x * z, sy = oy + y * z, ax = w * z, ay = 0, bx = 0, by = h * z
    if (b) {
      const p = moved(b.m, (sx - b.x) / z, (sy - b.y) / z)
      sx = b.x + p.x * z; sy = b.y + p.y * z; ax = b.m[0] * w * z; ay = b.m[1] * w * z; bx = b.m[2] * h * z; by = b.m[3] * h * z
    }
    this.gl.cut(t.tex!, sx, sy, ax, ay, bx, by, gu + u * ku, gv + v * kv, w * ku, h * kv, this.alpha)
  }
  private work(jobs: { u: Unit; level: Level; c: number; r: number; rank: number }[], budget: number) {
    if (!jobs.length) return
    jobs.sort((a, b) => a.rank - b.rank)
    const until = performance.now() + budget
    let made = 0
    for (const { u, level, c, r } of jobs) {
      if (level.tiles.has(this.name(u, level.side, c, r)) || u.moves) continue
      if (this.paintTile(u, level, c, r)) made++
      if (made && performance.now() > until) break
      if (this.refused) return
    }
  }
  /** Too much is held: what was not seen for the longest goes. */
  private lighten() {
    const held: { l: Level; key: string; t: Tile }[] = []
    for (const u of this.units) for (const l of [u.fine, u.coarse, u.old]) if (l) for (const [key, t] of l.tiles) if (t.seen < this.frame - 60) held.push({ l, key, t })
    held.sort((a, b) => a.t.seen - b.t.seen)
    for (const { l, key, t } of held) { if (this.gl.textureBytes < SCENERY_BYTES * .8) break; if (t.tex) this.gl.deleteTile(t.tex, t.px, t.py); l.tiles.delete(key) }
  }
  release() { this.watch.disconnect(); for (const u of this.units) this.drop(u); this.units = []; this.by.clear() }
}
/** The bend of the moment (of the world's own coordinates), and where those start on the screen. */
type Bend = { m: Affine; x: number; y: number; z: number }
const fresh = (nodes: Element[]): Unit => ({ nodes, box: null, slide: NOWHERE, cap: 4, moves: false, changed: 0, aged: false, marks: [], fine: null, coarse: null, old: null, shown: false, chunks: new Map(), edition: 0 })
function slideAbove(el: Element, world: Element) {
  for (let at: Element | null = el; at && at !== world; at = at.parentElement) { const s = slideOf(at as HTMLElement); if (s) return s }
  return NOWHERE
}
function small() {
  const sheet = document.createElement("canvas")
  sheet.width = sheet.height = CRUMB
  return { sheet, pen: sheet.getContext("2d", { willReadFrequently: true })! }
}
function driftOf(el: SVGElement): Drift {
  return { reach: parseFloat(el.style.getPropertyValue("--a")) || 0, time: parseFloat(el.style.getPropertyValue("--d")) || 60, animation: el.getAnimations?.()[0] ?? null }
}
