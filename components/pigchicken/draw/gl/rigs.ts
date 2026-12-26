// The characters (players, bots, NPCs, chicks: lib/chicken/engine.ts) in WebGL. The engine keeps moving its SVG, which
// stays in the page for the measures and the pointer but unseen; here each piece of it that never changes by itself (a
// head, a torso, a wing, a hand, an item) is painted once as an image, and every frame only its place is read from the
// SVG's transforms. What an image cannot show (x-ray, a ghost's fading) or whose images are not
// ready yet is shown by the SVG itself, which looks the same.
import { mul, ONE, transformOf, type Mat } from "@/lib/svg-matrix"
import { rgb, type GlStage, type Region } from "./batch"

// ---------- the pieces painted once ----------
type Box = { x: number; y: number; w: number; h: number }
type Art = { markup: string; box: Box | null; step: number; asked: number; img: HTMLCanvasElement | null; at?: Region; seen: number; waits?: boolean; alone?: boolean }
// (the same piece on two characters is one image)
const arts = new Map<string, Art>()
const KEPT = 700
// how much finer each size of an image is than the one before
const STEP = 1.3
// the biggest side of a piece (px)
const SIDE = 1020
let clock = 0
// px of the canvas per px of the stage, now
let sharp = 1

const files = new Map<string, Promise<string>>()
// a picture inside a piece (an item's) goes along with it: an image has no way to ask for another file
function fileOf(href: string) {
  let f = files.get(href)
  if (!f) {
    f = fetch(href).then(r => r.blob()).then(b => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result as string); r.onerror = no; r.readAsDataURL(b) }))
    files.set(href, f)
  }
  return f
}
// the gradients, clips and patterns a piece names, wherever in the page they are
function defsOf(markup: string, had = new Set<string>()): string {
  let out = ""
  for (const [, id] of markup.matchAll(/(?:url\(["']?#|href="#)([\w-]+)/g)) {
    if (had.has(id) || markup.includes(`id="${id}"`)) continue
    had.add(id)
    const def = document.getElementById(id)?.outerHTML
    if (def) out += def + defsOf(def, had)
  }
  return out
}
// what waits to be painted. A new scene asks for hundreds of pieces at once, and each image costs the browser a document:
// they go together, some on each sheet, one sheet at a time; the SVGs show meanwhile
const wishes: Art[] = []
const SHEET = 1024
let busy = false, ready: (() => void) | null = null
const px = (n: number) => Math.max(1, Math.ceil(n))
function wish(art: Art) { if (!art.waits) { art.waits = true; wishes.push(art) } }
async function paintSheet() {
  busy = true
  const list: { art: Art; step: number; at: Region }[] = []
  let x = 0, y = 0, row = 0, wide = 0
  // (first what is not seen at all, then what only gets sharper)
  wishes.sort((a, b) => Number(!!a.img) - Number(!!b.img))
  while (wishes.length) {
    const art = wishes[0], k = STEP ** art.asked, w = px(art.box!.w * k), h = px(art.box!.h * k)
    if (x && x + w > SHEET) { y += row + 2; x = row = 0 }
    if (list.length && (y + h > SHEET || art.alone || list[0].art.alone)) break
    wishes.shift(); art.waits = false
    list.push({ art, step: art.asked, at: { x, y, w, h } })
    x += w + 2; row = Math.max(row, h); wide = Math.max(wide, x)
  }
  const high = y + row
  try {
    const had = new Set<string>()
    let defs = "", body = ""
    for (const { art, step, at } of list) {
      const k = STEP ** step, { box, markup } = art
      defs += defsOf(markup, had)
      body += `<svg x="${at.x}" y="${at.y}" width="${at.w}" height="${at.h}" viewBox="${box!.x} ${box!.y} ${at.w / k} ${at.h / k}">${markup}</svg>`
    }
    let inner = `<defs>${defs}</defs>${body}`
    for (const href of new Set([...inner.matchAll(/<image[^>]*? href="([^"]+)"/g)].map(m => m[1]))) if (!href.startsWith("data:")) inner = inner.replaceAll(`href="${href}"`, `href="${await fileOf(href)}"`)
    const img = new Image()
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${wide}" height="${high}">${inner}</svg>`)
    await img.decode()
    // (painted in the frame that comes, and not while the next one is being asked for)
    await new Promise<void>(r => { ready = r })
    const c = document.createElement("canvas")
    c.width = wide; c.height = high
    c.getContext("2d", { willReadFrequently: true })!.drawImage(img, 0, 0)
    for (const { art, step, at } of list) { art.img = c; art.at = at; art.step = step }
  } catch {
    // a piece that cannot be an image (its character stays SVG) must not take the others with it: they try again apart
    if (list.length > 1) for (const { art } of list) { art.alone = true; wish(art) }
  }
  busy = false
}
/** The piece's image fit for `scale` px a unit; null while it is being painted. */
function imageOf(art: Art, els: SVGGraphicsElement[], scale: number) {
  art.seen = clock
  if (!art.box) {
    let l = Infinity, t = Infinity, r = -Infinity, b = -Infinity
    for (const el of els) {
      if (!el.getBBox) continue // (a clip or a style among them)
      const q = el.getBBox(), m = transformOf(el.getAttribute("transform"))
      if (!q.width && !q.height) continue
      for (const [x, y] of [[q.x, q.y], [q.x + q.width, q.y], [q.x, q.y + q.height], [q.x + q.width, q.y + q.height]]) {
        const px = m[0] * x + m[2] * y + m[4], py = m[1] * x + m[3] * y + m[5]
        l = Math.min(l, px); r = Math.max(r, px); t = Math.min(t, py); b = Math.max(b, py)
      }
    }
    if (l > r) return false
    // (a box is of the shapes alone: their strokes go past it)
    const pad = Math.max(0, ...[...art.markup.matchAll(/stroke-width="([\d.]+)"/g)].map(m => Number(m[1]))) * 0.75 + 2 / scale
    art.box = { x: l - pad, y: t - pad, w: r - l + pad * 2, h: b - t + pad * 2 }
  }
  // finer when it is seen from nearer, a little before it needs it; coarser only when much farther
  const want = Math.min(Math.ceil(Math.log(scale) / Math.log(STEP)), Math.floor(Math.log(SIDE / Math.max(art.box.w, art.box.h)) / Math.log(STEP)))
  if (art.asked === NONE || (want > art.asked || want < art.asked - 2) && !art.waits) {
    art.asked = want
    wish(art)
  }
  return art.img
}
const NONE = -999
function artOf(markup: string) {
  let a = arts.get(markup)
  if (!a) {
    a = { markup, box: null, step: NONE, asked: NONE, img: null, seen: clock }
    arts.set(markup, a)
    if (arts.size > KEPT) for (const [k, o] of arts) if (o.seen < clock - 600) arts.delete(k)
  }
  return a
}

// ---------- the SVG as a tree of moving parts ----------
type Part = { el: SVGElement; kids: Kid[]; said: string | null; m: Mat }
type Kid = { part: Part } | { art: Art; els: SVGGraphicsElement[] } | { shape: SVGElement }
const MOVES = "[data-part],[data-h]"
const odd = (el: Element) => el.matches(MOVES) || !!el.querySelector(MOVES)
function partOf(el: SVGElement): Part {
  const kids: Kid[] = [], arm = /^arm[FB]$/.test(el.dataset.part ?? "")
  let run: SVGGraphicsElement[] = []
  const close = () => { if (run.length) kids.push({ art: artOf(run.map(e => e.outerHTML).join("")), els: run }); run = [] }
  for (const child of el.children as unknown as Iterable<SVGGraphicsElement>) {
    if (child.tagName === "defs") continue
    if (arm || odd(child)) { close(); kids.push(child.tagName === "g" ? { part: partOf(child) } : { shape: child }) } else run.push(child)
  }
  close()
  return { el, kids, said: null, m: ONE }
}

const num = (el: Element, name: string) => Number(el.getAttribute(name) ?? 0)
const NUMBERS = /-?[\d.]+(?:e-?\d+)?/g
/** A shape the engine changes every frame (an eye, a bar, a limb). False: not one that is known. */
function shape(gl: GlStage, el: SVGElement, m: Mat, alpha: number): boolean {
  const X = (x: number, y: number) => m[0] * x + m[2] * y + m[4], Y = (x: number, y: number) => m[1] * x + m[3] * y + m[5], k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]))
  alpha *= Number(el.getAttribute("opacity") ?? 1)
  if (alpha <= 0) return true
  const fill = el.getAttribute("fill")
  if (el.tagName === "circle" || el.tagName === "ellipse") {
    const cx = num(el, "cx"), cy = num(el, "cy"), r = num(el, "r"), rx = r || num(el, "rx"), ry = r || num(el, "ry")
    if (rx > 0 && ry > 0) gl.oval(X(cx, cy), Y(cx, cy), m[0] * rx, m[1] * rx, m[2] * ry, m[3] * ry, rgb(fill ?? "#000"), alpha)
    return true
  }
  if (el.tagName === "rect") {
    const x = num(el, "x"), y = num(el, "y") + num(el, "height") / 2, w = num(el, "width"), h = num(el, "height"), r = Math.min(num(el, "rx"), w / 2, h / 2)
    if (w > 0) gl.stroke(X(x + r, y), Y(x + r, y), X(x + w / 2, y), Y(x + w / 2, y), X(x + w - r, y), Y(x + w - r, y), h * k, rgb(fill ?? "#000"), alpha)
    return true
  }
  if (el.tagName !== "path") return false
  const d = el.getAttribute("d")
  if (!d) return true
  const n = d.match(NUMBERS)!.map(Number), color = rgb(el.getAttribute("stroke") ?? "#000"), width = num(el, "stroke-width") * k
  if (/[^MLQ\d\s.,e-]/.test(d) || (d.match(/M/g) ?? []).length > 1) return false
  if (d.includes("Q")) {
    if (n.length !== 6) return false
    gl.stroke(X(n[0], n[1]), Y(n[0], n[1]), X(n[2], n[3]), Y(n[2], n[3]), X(n[4], n[5]), Y(n[4], n[5]), width, color, alpha)
    return true
  }
  const butt = el.getAttribute("stroke-linecap") !== "round"
  for (let i = 0; i + 3 < n.length; i += 2) {
    const x0 = X(n[i], n[i + 1]), y0 = Y(n[i], n[i + 1]), x1 = X(n[i + 2], n[i + 3]), y1 = Y(n[i + 2], n[i + 3])
    if (butt) gl.bar(x0, y0, x1, y1, width, color, alpha); else gl.stroke(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1, width, color, alpha)
  }
  return true
}

// (left to the SVG: a filter, and a group half see-through, whose pieces would show one behind the other)
/** Draws a part, or (gl null) only says whether everything it shows is ready. */
function draw(gl: GlStage | null, p: Part, up: Mat, alpha: number): boolean {
  const { el } = p
  if (el.hasAttribute("filter")) return false
  const text = el.getAttribute("transform")
  if (text !== p.said) { p.said = text; p.m = transformOf(text) }
  const m = text ? mul(up, p.m) : up, own = el.getAttribute("opacity") ?? (el.style.opacity || "1")
  if (own !== "1") { if (Number(own) <= 0) return true; if (p.kids.length > 1) return false; alpha *= Number(own) }
  let ready = true // (every image that is missing is asked for at once)
  for (const kid of p.kids) {
    if ("part" in kid) { if (kid.part.el.style.display !== "none") ready = draw(gl, kid.part, m, alpha) && ready }
    else if ("shape" in kid) { if (kid.shape.style.display !== "none" && kid.shape.style.visibility !== "hidden" && gl) shape(gl, kid.shape, m, alpha) }
    else {
      const scale = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]))
      if (scale < 1e-3) continue
      const img = imageOf(kid.art, kid.els, scale * sharp), b = kid.art.box
      if (img === false) continue
      if (!img || !b) { ready = false; continue }
      if (!gl) continue
      const k = STEP ** kid.art.step, at = kid.art.at!, w = at.w / k, h = at.h / k
      gl.image(img, m[0] * b.x + m[2] * b.y + m[4], m[1] * b.x + m[3] * b.y + m[5], m[0] * w, m[1] * w, m[2] * h, m[3] * h, alpha, false, at)
    }
  }
  return ready
}

type Rig = { svg: SVGSVGElement; tree: Part; stale: Set<Element> | null; odd?: boolean; watch: MutationObserver; drawing: SVGElement; root: SVGElement; given: boolean }
/** The characters under some elements of the page, drawn by `gl`. */
export class RigPainter {
  private rigs = new Map<SVGSVGElement, Rig>()
  /** how many characters the last frame drew */
  drawn = 0

  private rigOf(svg: SVGSVGElement): Rig {
    let r = this.rigs.get(svg)
    if (!r) {
      const drawing = svg.querySelector<SVGElement>("[data-part=drawing]")!, rig: Rig = {
        svg, drawing, root: svg.querySelector<SVGElement>("[data-part=root]")!, tree: partOf(drawing), stale: null, given: false,
        watch: new MutationObserver(list => { rig.stale ??= new Set(); for (const m of list) rig.stale.add(m.type === "attributes" ? drawing : m.target as Element) }),
      }
      // (new pieces, or a colour of the legs; what moves every frame is read every frame)
      rig.watch.observe(drawing, { childList: true, subtree: true, attributes: true, attributeFilter: ["stroke", "stroke-width", "stroke-linecap"] })
      this.rigs.set(svg, r = rig)
    }
    if (r.stale) { this.renew(r, r.stale); r.stale = null }
    return r
  }
  private renew(r: Rig, stale: Set<Element>) {
    const walk = (p: Part): Part => {
      if (stale.has(p.el)) return partOf(p.el)
      p.kids = p.kids.map(k => "part" in k ? { part: walk(k.part) } : k)
      return p
    }
    r.tree = [...stale].every(el => (el as SVGElement).dataset.part || (el as SVGElement).dataset.h) ? walk(r.tree) : partOf(r.drawing)
  }
  private give(r: Rig, to: boolean) {
    const now = r.root.style.pointerEvents
    if (r.given !== to) { r.given = to; r.drawing.style.visibility = to ? "hidden" : "" }
    // she can still be picked up by the pointer
    if (to && now.toLowerCase() === "visiblepainted") r.root.style.pointerEvents = "painted"
    else if (!to && now === "painted") r.root.style.pointerEvents = "visiblePainted"
  }

  /** Draws them all, back to front. W, H: the stage (px), as given to gl.begin() with its density. */
  paint(gl: GlStage, svgs: Iterable<SVGSVGElement>, W: number, H: number) {
    sharp = gl.density
    clock++; this.drawn = 0
    if (ready) { const go = ready; ready = null; go() }
    const seen = new Set<SVGSVGElement>()
    for (const svg of svgs) {
      seen.add(svg)
      const r = this.rigOf(svg), wrap = svg.parentElement!
      if (wrap.style.visibility === "hidden" || svg.hasAttribute("data-patio-hidden")) { this.give(r, false); continue }
      const z = Number(/scale\(([\d.]+)\)/.exec(svg.style.transform)?.[1] ?? 1), base: Mat = [z, 0, 0, z, W / 2 * (1 - z), H / 2 * (1 - z)]
      const faded = wrap.style.opacity && Number(wrap.style.opacity) < 1 || wrap.style.filter || r.root.hasAttribute("filter")
      const mark = gl.mark()
      let ok = false
      try { ok = !faded && !r.odd && (r.given || draw(null, r.tree, base, 1)) && draw(gl, r.tree, base, 1) } catch (error) { r.odd = true; reportError(error) }
      // (one that was drawn is drawn again without asking first; if something of it is missing now, its SVG is back)
      if (!ok) gl.back(mark)
      this.give(r, ok)
      if (ok) this.drawn++
    }
    if (wishes.length && !busy) void paintSheet()
    for (const [svg, r] of this.rigs) if (!seen.has(svg)) { r.watch.disconnect(); this.give(r, false); this.rigs.delete(svg) }
  }
  /** Gives every character back to its SVG. */
  release() { for (const r of this.rigs.values()) { r.watch.disconnect(); this.give(r, false) } this.rigs.clear() }
}
