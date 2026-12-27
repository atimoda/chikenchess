// The WebGL side of the horde's figures, the common aliens, the blood and the feathers: the same poses, images, sizes and
// colours as their 2D drawing (../creatures.ts, ../human-figure.ts, ../enemy-effects.ts), handed to a GlStage. A change
// of look in one goes in the other. x, y: the units of the 2D drawing; `at` takes them to the canvas.
import { HORDE_SCALE } from "@/lib/chicken/humanoid-horde"
import { HUMAN_SKEL, humanSolve, type HumanFace, type HumanPose, type HumanSpec } from "@/lib/chicken/humanoid"
import { MUSIC_BAR } from "@/lib/pigchicken/note-force"
import type { Combat, Target } from "@/lib/pigchicken/combat"
import { ALIEN_FRAMES, ALIEN_PIXEL } from "@/lib/pigchicken/enemies"
import { FEATHER_FADES, STAIN_FADES, STAIN_LASTS, EnemyEffects, type Feather } from "@/lib/pigchicken/enemy-effects"
import { lookDir, lookRows, nearestPoint } from "@/lib/pigchicken/eyes"
import { hordeNow, lookTargets, personNow, warmHorde } from "../creatures"
import { drawFeathers } from "../enemy-effects"
import { HUMAN_PLACE, humanPieces, humanStamp } from "../human-figure"
import { pixelSprite } from "../pixel-sprite"
import { rgb, type GlStage, type RGB } from "./batch"
import type { Place } from "./layer"

// the numbers of a path the figure writes ("M a b Q c d e f" or "M a b L c d")
const nums: number[] = []
function read(d: string) {
  nums.length = 0
  let n = 0, frac = 0, sign = 1, on = false
  for (let i = 0; i <= d.length; i++) {
    const c = i < d.length ? d.charCodeAt(i) : 32
    if (c >= 48 && c <= 57) { on = true; if (frac) { n += (c - 48) * frac; frac /= 10 } else n = n * 10 + c - 48 }
    else if (c === 46) frac = 0.1
    else { if (on) { nums.push(n * sign); n = 0; frac = 0; sign = 1; on = false } if (c === 45) sign = -1 }
  }
  return nums
}

// the shape of a figure's image blurred by `soft` px of the image, at a quarter of its size (white on clear), with
// `pad` px of the image around it. One in so many sizes: the zoom moves by little steps
type Soft = { img: HTMLCanvasElement; pad: number }
const softs = new WeakMap<HTMLCanvasElement, Map<number, Soft>>()
function softOf(img: HTMLCanvasElement, soft: number): Soft {
  let by = softs.get(img)
  if (!by) { by = new Map(); softs.set(img, by) }
  const step = Math.round(Math.log(Math.max(0.5, soft)) / Math.log(1.25))
  let s = by.get(step)
  if (!s) {
    const px = 1.25 ** step, pad = Math.ceil(px * 3 / 4) * 4, c = document.createElement("canvas"), far = 4096
    c.width = Math.ceil((img.width + pad * 2) / 4); c.height = Math.ceil((img.height + pad * 2) / 4)
    const g = c.getContext("2d")!
    g.shadowColor = "#fff"; g.shadowBlur = px / 2; g.shadowOffsetX = far
    g.drawImage(img, pad / 4 - far, pad / 4, img.width / 4, img.height / 4)
    s = { img: c, pad }
    by.set(step, s)
  }
  return s
}

/** The light around a figure (what a drop-shadow draws behind each of its pieces); soft: how blurred, in px of the canvas. */
export type Glow = { color: RGB; soft: number }
/** A person in a pose with its feet at x, y (px of the canvas); false while its images are not ready. */
export function glHuman(gl: GlStage, id: string, v: HumanSpec, pose: HumanPose, face: HumanFace, x: number, y: number, dir: number, s: number, alpha: number, glow: Glow | null = null) {
  const list = humanPieces(id, v, face)
  for (const p of list) if (p.kind === "art" && !humanStamp(p)) return false
  const J = humanSolve(HUMAN_SKEL[v.skel], pose), sx = dir < 0 ? -s : s
  for (const p of list) {
    const d = p.dyn(J)
    if (p.kind === "stroke") {
      const n = read(d.d), [x0, y0] = n, curved = n.length > 4, x2 = curved ? n[4] : n[2], y2 = curved ? n[5] : n[3]
      const qx = curved ? n[2] : (x0 + x2) / 2, qy = curved ? n[3] : (y0 + y2) / 2
      const X0 = x + x0 * sx, Y0 = y + y0 * s, QX = x + qx * sx, QY = y + qy * s, X2 = x + x2 * sx, Y2 = y + y2 * s
      if (glow) gl.stroke(X0, Y0, QX, QY, X2, Y2, p.width * s, glow.color, alpha, glow.soft)
      gl.stroke(X0, Y0, QX, QY, X2, Y2, p.width * s, rgb(p.color), alpha)
    } else if (p.kind === "round") {
      const cx = x + Number(d.cx) * sx, cy = y + Number(d.cy) * s
      if (glow) gl.halo(cx, cy, Math.sqrt(p.rx * p.ry) * s, glow.soft, glow.color, alpha)
      gl.ellipse(cx, cy, p.rx * s, p.ry * s, rgb(p.fill), alpha)
    }
    else {
      const m = HUMAN_PLACE.exec(d.transform), img = humanStamp(p)
      if (!m || !img) continue
      const a = Number(m[3] ?? 0) * Math.PI / 180, c = Math.cos(a) * p.unit, n = Math.sin(a) * p.unit, [bx, by, bw, bh] = p.box
      const mx = Number(m[1]), my = Number(m[2])
      if (glow) {
        const per = img.width / bw, soft = softOf(img, glow.soft * per / (p.unit * s)), l = bx - soft.pad / per, t = by - soft.pad / per, w = soft.img.width * 4 / per, h = soft.img.height * 4 / per
        gl.glow(soft.img, x + (mx + l * c - t * n) * sx, y + (my + l * n + t * c) * s, w * c * sx, w * n * s, -h * n * sx, h * c * s, glow.color, alpha)
      }
      gl.image(img, x + (mx + bx * c - by * n) * sx, y + (my + bx * n + by * c) * s, bw * c * sx, bw * n * s, -bh * n * sx, bh * c * s, alpha)
    }
  }
  return true
}

const BLACK: RGB = [0, 0, 0], LIFE = rgb("#7bd88f"), HARMONY = ["#7b8cff", "#c77dff", "#ff6b9a"].map(rgb), STEPS = 16
// harmonyBar of ../creatures.ts, its blend of colours in steps
function glHarmony(gl: GlStage, g: Target, x: number, y: number, w: number, z: number) {
  const v = g.harmony ?? 0
  if (v <= 0) return
  gl.rect(x - w / 2 * z, y, w * z, 5 * z, BLACK, 0.5)
  const full = Math.min(1, v / MUSIC_BAR)
  for (let i = 0; i < STEPS && i / STEPS < full; i++) {
    const a = i / STEPS, k = (a + 0.5 / STEPS) * 2, [p, q] = k < 1 ? [HARMONY[0], HARMONY[1]] : [HARMONY[1], HARMONY[2]], f = k % 1
    gl.rect(x + (a - 0.5) * w * z, y, (Math.min(full, a + 1 / STEPS) - a) * w * z, 5 * z, [0, 1, 2].map(c => p[c] + (q[c] - p[c]) * f) as unknown as RGB)
  }
}

export function glZombie(gl: GlStage, g: Target, gx: number, at: Place, alpha = 1) {
  const h = hordeNow(g)
  if (!h) return
  warmHorde(h)
  const { z } = at, x = at.x + gx * z, y = at.y + g.y * z
  // the flash of a blow is white, or in the note's colour with its light around; shocked, only the light
  const glow = g.tint && (g.flash > 0 || (g.stun ?? 0) > 0) ? { color: rgb(g.tint), soft: g.flash > 0 ? 10 : 6 } : null
  gl.bright = g.flash > 0 ? (g.tint ? 1.5 : 2.2) : 1
  glHuman(gl, h.id, h.v, h.frame.pose, h.frame.face, x, y, g.face, HORDE_SCALE * z, alpha, glow)
  gl.bright = 1
  if (g.state === "dead") return
  if (g.hp < g.maxHp) {
    gl.rect(x - 22 * z, y - (g.h + 16) * z, 44 * z, 5 * z, BLACK, 0.5)
    gl.rect(x - 22 * z, y - (g.h + 16) * z, 44 * z * Math.max(0, g.hp / g.maxHp), 5 * z, LIFE)
  }
  glHarmony(gl, g, x, y - (g.h + 9) * z, 44, z)
}

export function glPerson(gl: GlStage, c: Critter, gx: number, at: Place) {
  const p = personNow(c)
  if (p) glHuman(gl, p.id, p.v, p.frame.pose, p.frame.face, at.x + gx * at.z, at.y + c.y * at.z, c.face, HORDE_SCALE * at.z, 1)
}

export function glAlien(gl: GlStage, g: Target, gx: number, at: Place) {
  const { color } = g.data as { color: string }, middle = { x: g.x, y: g.y - g.h / 2 }, look = lookDir(middle, nearestPoint(middle, lookTargets)), { z } = at
  const frame = lookRows(ALIEN_FRAMES[Math.floor(g.animT / 0.4) % 2], look), flash = g.flash > 0 ? (g.tint ?? "#ffffff") : null, blink = Math.floor(g.animT * 2) % 9 === 0
  const sprite = pixelSprite(frame, flash ? `f${flash}` : `${color}|${blink ? 1 : 0}`, () => flash ? () => flash : ch => ch === "w" ? (blink ? color : "#f4f1e8") : ch === "o" ? "#101018" : color)
  const p = ALIEN_PIXEL * z, top = at.y + (g.y - g.h) * z
  gl.image(sprite, at.x + (gx - g.w / 2) * z, top, sprite.width * p, 0, 0, sprite.height * p, g.deadT > 0 ? Math.max(0, g.deadT / 0.35) * 0.6 : 1, true)
  if (g.deadT <= 0) glHarmony(gl, g, at.x + gx * z, top - 9 * z, g.w, z)
}

type Critter = Combat["critters"][number]
type Visible = (x: number, y: number, w: number, h: number) => boolean
const POOL: readonly (readonly [string, number, number, number, number])[] = [
  ["#66132a", 0, 0, 49, 7], ["#66132a", -21, 3, 23, 6], ["#66132a", 27, 2, 29, 4], ["#a5172c", -2, 0, 45, 5], ["#a5172c", -19, 4, 21, 4],
  ["#a5172c", 29, 2, 24, 2.5], ["#d94346", -18, 6, 11, 0.8], ["#d94346", 25, 3, 5, 0.65],
]
/** What lies on the floor, under the fighters: stains, pieces of robots and the fallen. */
export function glFloor(gl: GlStage, fx: EnemyEffects, camX: number, at: Place, visible: Visible, foeVisible?: (room: string | null | undefined) => boolean) {
  const { z } = at, X = (x: number) => at.x + (x - camX) * z
  for (const m of fx.stains) if (visible(m.x, m.y + 8, 24, 16)) gl.ellipse(X(m.x), at.y + (m.y + 1) * z, m.w / 2 * z, Math.max(0.8, m.w * 0.15) * z, rgb(m.color), 0.85 * Math.min(1, (STAIN_LASTS - m.age) / STAIN_FADES))
  for (const p of fx.pieces) {
    if (!visible(p.x, p.y, 16, 16)) continue
    const s = Math.round(p.size), x = at.x + Math.round(p.x - camX - s / 2) * z, y = at.y + (Math.round(p.y) - s) * z
    gl.rect(x, y, s * z, s * z, rgb(p.color)); gl.rect(x, y + (s - 1) * z, s * z, z, BLACK, 0.38)
  }
  for (const { body, age } of fx.bodies) {
    if (foeVisible && !foeVisible(body.room)) continue
    if (!visible(body.x, body.y + 20, 320, 180)) continue
    const alpha = Math.min(1, (fx.settings.bodySeconds - age) / 0.45), s = body.h / 134 * Math.sqrt(fx.settings.pool / 100) * (1 - Math.exp(-age * 1.35)) * z
    if (age && fx.settings.pool) for (const [c, x, y, rx, ry] of POOL) gl.ellipse(X(body.x - body.face * body.h * 0.24) + x * s, at.y + body.y * z + y * s, rx * s, ry * s, rgb(c), alpha)
    glZombie(gl, body, body.x - camX, at, alpha)
  }
}

// a feather as the game draws it, once for each shape and colour, one unit = PLUME px
const PLUME = 40, plumes = new Map<string, HTMLCanvasElement>()
function plume(f: Feather) {
  const key = `${f.vane}|${f.color}`
  let c = plumes.get(key)
  if (!c) {
    c = document.createElement("canvas"); c.width = c.height = PLUME * 1.3
    const still = { feathers: [{ ...f, x: PLUME * 0.65, y: PLUME * 0.65, size: PLUME, angle: 0, roll: 0, resting: false, age: 0 }] } as unknown as EnemyEffects
    drawFeathers(c.getContext("2d")!, still, 0, () => true)
    plumes.set(key, c)
  }
  return c
}
/** What flies, over the fighters. */
export function glFlying(gl: GlStage, fx: EnemyEffects, camX: number, at: Place, visible: Visible) {
  const { z } = at
  for (const d of fx.drops) {
    if (!visible(d.x, d.y + 12, 32, 32)) continue
    const tail = Math.min(0.033, d.age, 0.012 + 0.021 * Math.max(0, 1 - d.age * 4)), x = at.x + (d.x - camX) * z, y = at.y + d.y * z, x2 = x - d.vx * tail * z, y2 = y - d.vy * tail * z
    gl.stroke(x, y, (x + x2) / 2, (y + y2) / 2, x2, y2, d.size * z, rgb(d.color))
  }
  for (const f of fx.feathers) {
    if (!visible(f.x, f.y + 24, 48, 48)) continue
    const flat = f.resting ? Math.min(1, f.age / 0.18) : 0, lies = Math.round(f.angle / Math.PI) * Math.PI, a = f.angle + (lies - f.angle) * flat
    const sx = f.size * z * 1.3, sy = sx * (0.3 + 0.7 * Math.abs(Math.cos(f.roll))) * (1 - 0.35 * flat), c = Math.cos(a), s = Math.sin(a)
    const x = at.x + (f.x - camX) * z, y = at.y + (f.y - 1.5 * flat) * z
    gl.image(plume(f), x - (c * sx - s * sy) / 2, y - (s * sx + c * sy) / 2, c * sx, s * sx, -s * sy, c * sy, f.resting ? Math.max(0, Math.min(1, (f.stays + FEATHER_FADES - f.age) / FEATHER_FADES)) : 1)
  }
}
