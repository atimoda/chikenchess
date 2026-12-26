// A humanoid (lib/chicken/humanoid.ts) drawn on the Pátio's canvas: the horde's zombies and the people they become.
// The same pieces the Vestiário's SVG figure is made of: the limbs, neck and hands are stroked straight from the
// pose's joints; the pieces with art of their own (head with hair and face, tunic, shoes) are painted once each on a
// small canvas and stamped at their joint. Two zombies with the same hair and face share the same head image.
import { HUMAN_SKEL, humanNodes, humanSolve, type HumanFace, type HumanJoints, type HumanPose, type HumanSkel, type HumanSpec } from "@/lib/chicken/humanoid"
import { type Ctx } from "./shared"

// image pixels per rig unit (a zombie is drawn at 0.6 of the rig; this holds a screen of twice the density)
const DENSITY = 1.25
type Box = [number, number, number, number]
export type HumanPiece =
  | { kind: "stroke"; color: string; width: number; dyn: (J: HumanJoints) => Record<string, string> }
  | { kind: "round"; rx: number; ry: number; fill: string; dyn: (J: HumanJoints) => Record<string, string> }
  | { kind: "art"; inner: string; box: Box; unit: number; dyn: (J: HumanJoints) => Record<string, string> }

// a map that forgets what was used longest ago
function lru<V>(max: number) {
  const m = new Map<string, V>()
  return {
    get(k: string) { const v = m.get(k); if (v !== undefined) { m.delete(k); m.set(k, v) } return v },
    set(k: string, v: V) { m.set(k, v); if (m.size > max) m.delete(m.keys().next().value as string) },
  }
}

// the art of a piece in its own units: the head around 0 0 with radius 1, the tunic from the pelvis, a foot from its ankle
function boxOf(key: string, sk: HumanSkel): { box: Box; unit: number } {
  if (key === "head") return { box: [-2.3, -2.5, 4.6, 4.8], unit: sk.headR }
  if (key === "torso" || key === "skirt") return { box: [-64, -(sk.torso + 16), 128, sk.torso + 108], unit: 1 }
  return { box: [-(sk.footBack + 3), -(sk.footH + 3), sk.footBack + sk.footFront + 6, sk.footH + sk.ankle + 6], unit: 1 }
}
const attrs = (s: string) => Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]])) as Record<string, string>

const compiled = lru<HumanPiece[]>(400)
const faceKey = (f: HumanFace) => `${f.mood ?? ""}|${(f.talk ?? 0) > 0.05 ? f.talk : 0}|${(f.blink ?? 0) > 0.8 ? 1 : 0}`
export function humanPieces(id: string, v: HumanSpec, face: HumanFace): HumanPiece[] {
  const key = `${id}|${faceKey(face)}`
  let list = compiled.get(key)
  if (list) return list
  const sk = HUMAN_SKEL[v.skel]
  list = humanNodes(v, face).map((n): HumanPiece => {
    const a = attrs(n.fixed)
    if (n.tag === "path") return { kind: "stroke", color: a.stroke, width: Number(a["stroke-width"]), dyn: n.dyn }
    if (n.tag === "circle") return { kind: "round", rx: Number(a.r), ry: Number(a.r), fill: a.fill, dyn: n.dyn }
    if (n.tag === "ellipse") return { kind: "round", rx: Number(a.rx), ry: Number(a.ry), fill: a.fill, dyn: n.dyn }
    return { kind: "art", inner: n.inner ?? "", ...boxOf(n.key.startsWith("foot") ? "foot" : n.key, sk), dyn: n.dyn }
  })
  compiled.set(key, list)
  return list
}

type Stamp = { canvas: HTMLCanvasElement | null; lit?: HTMLCanvasElement }
const stamps = lru<Stamp>(400)
const stampKey = (p: Extract<HumanPiece, { kind: "art" }>) => `${p.unit}|${p.box.join(" ")}|${p.inner}`
export function humanStamp(p: Extract<HumanPiece, { kind: "art" }>): HTMLCanvasElement | null {
  const key = stampKey(p)
  let s = stamps.get(key)
  if (!s) {
    const made: Stamp = { canvas: null }
    s = made
    stamps.set(key, s)
    const w = Math.ceil(p.box[2] * p.unit * DENSITY), h = Math.ceil(p.box[3] * p.unit * DENSITY)
    const img = new Image()
    img.onload = () => {
      const c = document.createElement("canvas")
      c.width = w; c.height = h
      c.getContext("2d")!.drawImage(img, 0, 0, w, h)
      made.canvas = c
    }
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${p.box.join(" ")}">${p.inner}</svg>`)
  }
  return s.canvas
}

// the flash of a blow without ctx.filter, which makes the browser paint a layer of its own for every piece: the images
// are brightened once, and each colour is a sum
const LIT = 2.2
function litStamp(p: Extract<HumanPiece, { kind: "art" }>): HTMLCanvasElement | null {
  const plain = humanStamp(p), s = stamps.get(stampKey(p))
  if (!plain || !s) return plain
  if (!s.lit) {
    const c = document.createElement("canvas"), g = c.getContext("2d")!
    c.width = plain.width; c.height = plain.height
    g.filter = `brightness(${LIT})`; g.drawImage(plain, 0, 0)
    s.lit = c
  }
  return s.lit
}
const litColors = new Map<string, string>()
function litColor(color: string) {
  let c = litColors.get(color)
  if (!c) {
    const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1] ?? /^#([0-9a-f]{3})$/i.exec(color)?.[1].replace(/./g, "$&$&")
    c = hex ? `rgb(${[0, 2, 4].map(i => Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * LIT))).join(" ")})` : color
    litColors.set(color, c)
  }
  return c
}

export const HUMAN_PLACE = /translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)(?: rotate\(([-\d.e]+)\))?(?: scale\(([-\d.e]+)\))?/

/** Starts painting the images a person needs with each of these faces, so a new face does not arrive late. */
export function warmHumanFigure(id: string, v: HumanSpec, faces: HumanFace[]) {
  for (const f of faces) for (const p of humanPieces(id, v, f)) if (p.kind === "art") humanStamp(p)
}

/**
 * Draws a person in a pose with its feet at x, y, turned to `dir` (-1: left), `scale` screen pixels per rig unit.
 * id: what tells this person from the others (its images are kept by it). False while its images are not ready
 * (nothing is drawn then). lit: in the flash of a blow.
 */
export function drawHumanFigure(ctx: Ctx, id: string, v: HumanSpec, pose: HumanPose, face: HumanFace, x: number, y: number, dir: number, scale: number, lit = false) {
  const list = humanPieces(id, v, face)
  let ready = true
  for (const p of list) if (p.kind === "art" && !humanStamp(p)) ready = false
  if (!ready) return false
  const J = humanSolve(HUMAN_SKEL[v.skel], pose)
  ctx.save()
  ctx.translate(x, y); ctx.scale(dir < 0 ? -scale : scale, scale)
  ctx.lineCap = "round"
  for (const p of list) {
    const d = p.dyn(J)
    if (p.kind === "stroke") { ctx.strokeStyle = lit ? litColor(p.color) : p.color; ctx.lineWidth = p.width; ctx.stroke(new Path2D(d.d)) }
    else if (p.kind === "round") { ctx.fillStyle = lit ? litColor(p.fill) : p.fill; ctx.beginPath(); ctx.ellipse(Number(d.cx), Number(d.cy), p.rx, p.ry, 0, 0, Math.PI * 2); ctx.fill() }
    else {
      const m = HUMAN_PLACE.exec(d.transform), img = lit ? litStamp(p) : humanStamp(p)
      if (!m || !img) continue
      ctx.save()
      ctx.translate(Number(m[1]), Number(m[2])); ctx.rotate((Number(m[3] ?? 0) * Math.PI) / 180); ctx.scale(p.unit, p.unit)
      ctx.drawImage(img, p.box[0], p.box[1], p.box[2], p.box[3])
      ctx.restore()
    }
  }
  ctx.restore()
  return true
}
