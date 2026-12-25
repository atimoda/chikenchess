// What the three beasts of the story share: how a pose is written, how they go from one to the next, legs that keep
// their feet where they step, and eyes that look, blink and mean it.
import { lerp, smooth, type Ctx } from '../timeline'
import type { Point, Tone } from '../drawing'

const RAD = Math.PI / 180
export type Placing = { x: number; y: number; s?: number; flip?: boolean; r?: number; sx?: number; sy?: number }
/** A foot: how far from where it rests (up is negative) and how many degrees it is turned (heel up is positive). */
export type Foot = readonly [x: number, y: number, r?: number]

export const back = (k: number) => { const v = Math.max(0, Math.min(1, k)) - 1; return 1 + 2.2 * v * v * v + 1.2 * v * v }
export const snap = (k: number) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3)
export const drop = (k: number) => { const v = Math.max(0, Math.min(1, k)); return v * v }

type Fields = Record<string, unknown>
const REST: Fields = { s: 1, sx: 1, sy: 1 }
const blend = (a: unknown, b: unknown, k: number): unknown => {
  if (Array.isArray(a) || Array.isArray(b)) { const from = (a ?? []) as unknown[], to = (b ?? []) as unknown[]; return Array.from({ length: Math.max(from.length, to.length) }, (_, i) => blend(from[i], to[i], k)) }
  if (typeof a === 'number' || typeof b === 'number') return lerp((a as number | undefined) ?? 0, (b as number | undefined) ?? 0, k)
  return k < .5 ? a : b
}
/** From pose to pose: each one is reached at its second, `take` seconds after leaving the one before, and held until the
 * next asks for it. What a pose does not say is at rest: 0, or 1 for a size. */
export function acting<P extends object>(t: number, list: readonly (readonly [at: number, pose: P, take?: number, ease?: (k: number) => number])[]): P {
  let now = list[0][1]
  for (let i = 1; i < list.length; i++) {
    const [at, pose, take = .35, ease = smooth] = list[i], start = Math.max(at - take, list[i - 1][0])
    if (t <= start) break
    if (t >= at) { now = pose; continue }
    const k = ease((t - start) / (at - start)), from = now as Fields, to = pose as Fields, out: Fields = {}
    for (const key of new Set([...Object.keys(from), ...Object.keys(to)])) out[key] = blend(from[key] ?? REST[key], to[key] ?? REST[key], k)
    return out as P
  }
  return now
}

/** Eyes close for a moment at these seconds (0 open, 1 closed). */
export const blinks = (t: number, at: readonly number[], long = .17) => at.reduce((most, s) => Math.max(most, t > s && t < s + long ? Math.sin((t - s) / long * Math.PI) ** .6 : 0), 0)
/** A trembling that dies out after `from`. */
export const shaken = (t: number, from: number, hz = 9, fade = 4) => t < from ? 0 : Math.exp(-(t - from) * fade) * Math.sin((t - from) * hz * Math.PI * 2)

/** Two bones from `a` to `c`: where the joint between them is (`side`: 1 forward, -1 back). They stretch to reach. */
export function joint(a: Point, c: Point, one: number, two: number, side: number): Point {
  const dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy) || .01, most = one + two, k = Math.max(1, d / most), l1 = one * k, l2 = two * k
  const along = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), turn = Math.atan2(dy, dx) - side * Math.acos(along)
  return [a[0] + Math.cos(turn) * l1, a[1] + Math.sin(turn) * l1]
}
export type LegLook = { drum: string; shank: string; wide: readonly [number, number, number] }
/** A leg of the game's rig (thigh, drum and shin) from the hip to a foot at `foot`; returns how much the foot is turned. */
export function leg(g: Ctx, hip: Point, foot: Point, turn: number, look: LegLook, tone: Tone) {
  const tilt = (2.4 + Math.max(-34, Math.min(40, (hip[0] - foot[0]) * .5)) + turn) * RAD
  const ankle: Point = [foot[0] + Math.sin(tilt) * 40, foot[1] - Math.cos(tilt) * 40], knee = joint(hip, ankle, 30, 32, 1)
  const line = (color: string, width: number, ...p: Point[]) => { g.strokeStyle = tone(color); g.lineWidth = width; g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (const q of p.slice(1)) g.lineTo(q[0], q[1]); g.stroke() }
  line(look.drum, look.wide[0], hip, knee); line(look.drum, look.wide[1], knee, ankle); // (a thick leg ends inside its hoof)
  const end = Math.max(0, look.wide[2] - 6) / 2 / 40; line(look.shank, look.wide[2], ankle, [lerp(foot[0], ankle[0], end), lerp(foot[1], ankle[1], end)])
}
/** Where a foot is in a step (`p` 0 to 1): on the ground going back, then up and forward. `long`: the step, `high`: how much it lifts. */
export function stepOf(p: number, long: number, high: number, ground = .56): Foot {
  const k = p - Math.floor(p)
  if (k < ground) return [lerp(long / 2, -long / 2, k / ground), 0, k > ground * .72 ? (k / ground - .72) * 90 : 0]
  const u = (k - ground) / (1 - ground)
  return [lerp(-long / 2, long / 2, smooth(u)), -Math.sin(u * Math.PI) * high, lerp(25, -16, u) * (1 - u * .3)]
}

export type EyeLook = { white: string; ink: string; skin: string; line: string }
/** An eye inside `path` (its middle at x, y): the pupil goes to `look`, the lid comes down by `lid`, tilted by `brow`
 * (1: angry, the nose's side lower; -1: sorry). */
export function eye(g: Ctx, path: Path2D, [x, y]: Point, [rx, ry]: Point, pupil: Point, { look = [0, 0], lid = 0, low = 0, brow = 0, slit = 0 }: { look?: readonly number[]; lid?: number; low?: number; brow?: number; slit?: number }, colors: EyeLook, tone: Tone, shine = 1) {
  if (lid > .93) {
    g.strokeStyle = tone(colors.line); g.lineWidth = ry * .26; g.beginPath(); g.moveTo(x - rx * .95, y + ry * .1); g.quadraticCurveTo(x, y + ry * .75, x + rx * .95, y + ry * .05); g.stroke()
    return
  }
  g.save(); g.clip(path)
  g.fillStyle = tone(colors.white); g.fillRect(x - rx * 1.3, y - ry * 1.3, rx * 2.6, ry * 2.6)
  const px = x + look[0] * (rx - pupil[0] * .72), py = y + look[1] * (ry - pupil[1] * .72)
  g.fillStyle = tone(colors.ink); g.beginPath(); g.ellipse(px, py, pupil[0] * (1 - slit * .62), pupil[1] * (1 + slit * .15), 0, 0, Math.PI * 2); g.fill()
  if (shine) { g.fillStyle = tone('#ffffff'); g.beginPath(); g.ellipse(px - pupil[0] * .32, py - pupil[1] * .42, pupil[0] * .3 * shine, pupil[0] * .3 * shine, 0, 0, Math.PI * 2); g.fill() }
  const cover = (edge: number, tilt: number, up: boolean) => {
    g.save(); g.translate(x, edge); g.rotate(tilt * RAD); g.fillStyle = tone(colors.skin); g.fillRect(-rx * 2.2, up ? -ry * 4 : 0, rx * 4.4, ry * 4)
    g.strokeStyle = tone(colors.line); g.lineWidth = Math.max(rx, ry) * .17; g.beginPath(); g.moveTo(-rx * 2, 0); g.lineTo(rx * 2, 0); g.stroke(); g.restore()
  }
  if (lid > .02) cover(y - ry * 1.05 + ry * 2.1 * lid, brow * 20, true)
  if (low > .02) cover(y + ry * 1.05 - ry * 2.1 * low, -brow * 8, false)
  g.restore()
}
/** Enters a character's own space: its feet at x, y. */
export function stand(g: Ctx, { x, y, s = 1, flip, r = 0, sx = 1, sy = 1 }: Placing, draw: () => void) {
  g.save(); g.translate(x, y); if (r) g.rotate(r * RAD); g.scale((flip ? -s : s) * sx, s * sy); g.lineCap = g.lineJoin = 'round'
  draw()
  g.restore()
}
