// Chi, posed anew in every frame: the same drawing as in the game (Chi Caipira, lib/chicken/look-art.ts), with a neck
// that bends and stretches, eyes, a beak that opens, and a comb, a wattle and a tail that arrive a little late.
import { LOOK_ART } from '@/lib/chicken/look-art'
import { ITEM_SVG } from '@/lib/pigchicken/art'
import { clamp01, lerp, smooth, type Ctx } from '../timeline'
import { drawing, paint, plain, soft, type Drawing, type Point, type Tone } from '../drawing'
import { eye, leg, stand, stepOf, type Foot, type Placing } from './rig'

const RAD = Math.PI / 180, BREED = 'caipira'
export type ChiPose = Placing & {
  squat?: number // 0 to 1: how low the body is
  lean?: number // degrees, forward
  neck?: Point // where the head goes from its place
  head?: number // degrees, beak down
  look?: Point // where the eye looks, -1 to 1
  lid?: number; low?: number; brow?: number; wide?: number
  beak?: number // 0 shut to 1 wide open
  wing?: number; far?: number // degrees each wing is raised
  tail?: number // degrees
  feet?: readonly [near: Foot, far: Foot]
  puff?: number // feathers on end
  hold?: 'pistol' | 'across' | 'corn' | '' // ('across': bitten by the middle)
  tilt?: number // degrees the head is turned over on the neck, as hens do to look with one eye
}
const COLOR = { skin: '#f7b21b', deep: '#e8961a', red: '#f2522f', band: '#e5402a', cream: '#fff1b8', wing: '#fde68a', back: '#df8d17', white: '#fff8e1', ink: '#1f1a17', mouth: '#7a1f1a' }
const EYE = { white: COLOR.white, ink: COLOR.ink, skin: COLOR.skin, line: '#9a5a12' }
const NEAR = { drum: '#df8d17', shank: '#e5402a', wide: [6, 9, 4.5] as const }, FAR = { drum: '#c27510', shank: '#c2301f', wide: [6, 9, 4.5] as const }
/** The neck's ends at rest: in the chest and under the head. */
const CHEST: Point = [30, -119], TOP: Point = [41, -181], HIPS: Point = [-20, -88]

type Parts = Record<'torso' | 'wing' | 'tail' | 'comb' | 'face' | 'wattle' | 'pistol', Drawing> & { body: ReturnType<typeof soft>; open: Path2D; mark: Path2D; feather: Path2D; tip: Path2D }
let parts: Parts | null = null
function made(): Parts {
  if (parts) return parts
  const of = (slot: 'torso' | 'wing' | 'tail' | 'comb' | 'face' | 'wattle') => drawing((slot === 'wing' ? `<clipPath id="chk-wingClip"><path d="${LOOK_ART.WING}"/></clipPath>` : '') + LOOK_ART.art[slot][BREED].svg)
  return parts = {
    torso: of('torso'), wing: of('wing'), tail: of('tail'), comb: of('comb'), face: of('face'), wattle: of('wattle'), pistol: drawing(ITEM_SVG.pistol ?? ''),
    body: soft(/d="([^"]+)"/.exec(LOOK_ART.art.torso[BREED].svg ?? '')?.[1] ?? ''), open: new Path2D(LOOK_ART.WING), mark: new Path2D('M-3 -2.5L0 2.5L3 -2.5L0 -.5Z'), feather: new Path2D('M0 -7C-24 -12 -50 -9 -64 0C-50 8 -24 9 0 7Z'), tip: new Path2D('M-44 -8.4C-54 -6 -60 -3 -64 0C-59 3 -53 5.6 -43 7Q-50 0 -44 -8.4Z'),
  }
}
function wing(g: Ctx, raised: number, far: boolean, tone: Tone) {
  const p = made(), spread = smooth((Math.abs(raised) - 26) / 46)
  g.save(); g.translate(14, -120); g.rotate(raised * RAD); g.translate(-14, 120)
  if (far) g.translate(-4, -2)
  if (spread > 0) for (let i = 0; i < 6; i++) {
    const long = [.92, 1.06, 1.12, 1.06, .94, .78][i] * spread
    g.save(); g.translate(lerp(-26, 8, i / 5), lerp(-116, -80, i / 5)); g.rotate(lerp(18, -62, i / 5) * spread * RAD); g.scale(long, .95)
    g.fillStyle = tone(far ? COLOR.back : i % 2 ? COLOR.skin : COLOR.wing); g.fill(p.feather); g.fillStyle = tone(far ? '#a8321f' : COLOR.band); g.fill(p.tip); g.restore()
  }
  if (far) { g.fillStyle = tone(COLOR.back); g.fill(p.open) } else paint(g, p.wing, tone)
  g.restore()
}
/** The neck from the chest to the head, wherever that is, with its little feather marks along it. */
function neck(g: Ctx, to: Point, angle: number, tone: Tone, BASE: Point = CHEST, thick = 23) {
  const far = Math.hypot(to[0] - BASE[0], to[1] - BASE[1]), long = Math.max(0, far / 63 - 1), pull = far * .42
  const way = Math.atan2(to[1] - BASE[1], to[0] - BASE[0]), out = lerp(-80 * RAD, way, clamp01(long * .9) * .7), into = lerp((-82 + angle * .82) * RAD, way + .3, clamp01((to[1] - BASE[1]) / 70) * .85)
  const c1: Point = [BASE[0] + Math.cos(out) * pull, BASE[1] + Math.sin(out) * pull], c2: Point = [to[0] - Math.cos(into) * pull, to[1] - Math.sin(into) * pull]
  const at = (k: number): Point => { const u = 1 - k, a = u * u * u, b = 3 * u * u * k, c = 3 * u * k * k, d = k * k * k; return [a * BASE[0] + b * c1[0] + c * c2[0] + d * to[0], a * BASE[1] + b * c1[1] + c * c2[1] + d * to[1]] }
  const N = 26, mid = Array.from({ length: N + 1 }, (_, i) => at(i / N)), left: Point[] = [], right: Point[] = [], lengths = [0], dirs: number[] = []
  for (let i = 0; i <= N; i++) {
    const a = mid[Math.max(0, i - 1)], b = mid[Math.min(N, i + 1)], turn = Math.atan2(b[1] - a[1], b[0] - a[0]), wide = lerp(lerp(thick, 13.2, 1 - (1 - i / N) ** 2.1), 12, clamp01(long * .5) * Math.sin(i / N * Math.PI))
    if (i) lengths.push(lengths[i - 1] + Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]))
    dirs.push(turn); left.push([mid[i][0] + Math.sin(turn) * wide, mid[i][1] - Math.cos(turn) * wide]); right.push([mid[i][0] - Math.sin(turn) * wide, mid[i][1] + Math.cos(turn) * wide])
  }
  g.fillStyle = tone(COLOR.skin); g.beginPath(); g.moveTo(left[0][0], left[0][1])
  for (const p of left.slice(1)) g.lineTo(p[0], p[1])
  for (const p of right.reverse()) g.lineTo(p[0], p[1])
  g.closePath(); g.fill(); g.beginPath(); g.arc(BASE[0], BASE[1], thick, 0, Math.PI * 2); g.fill()
  const side = [5, -3, 1, 6, -6, 3, -2]
  for (let d = 9, i = 0; d < lengths[N] - 9; d += 8.4, i++) {
    let k = 0; while (lengths[k + 1] < d) k++
    const u = (d - lengths[k]) / (lengths[k + 1] - lengths[k]), x = lerp(mid[k][0], mid[k + 1][0], u), y = lerp(mid[k][1], mid[k + 1][1], u)
    g.save(); g.translate(x, y); g.rotate(dirs[k] + Math.PI / 2); g.translate(side[i % 7], 0); g.fillStyle = tone(i % 2 ? COLOR.cream : COLOR.band); g.fill(made().mark); g.restore()
  }
}
function head(g: Ctx, p: ChiPose, late: number, close: boolean, tone: Tone) {
  const art = made(), open = clamp01(p.beak ?? 0), wide = p.wide ?? 0
  if (open > .04) {
    g.fillStyle = tone(COLOR.mouth); g.beginPath(); g.moveTo(58, -194); g.lineTo(69, -190 - open * 3); g.lineTo(67, -185 + open * 6); g.lineTo(57, -181); g.fill()
    g.fillStyle = tone('#e8786a'); g.beginPath(); g.ellipse(63, -185 + open * 2.4, 5, 1.8, .35 * open, 0, Math.PI * 2); g.fill()
  }
  // the comb and the wattle arrive a little later than the head
  g.save(); g.translate(44, -203); g.rotate(-late * .8 * RAD); g.transform(1, 0, late * .012, 1, 0, 0); g.translate(-44, 203); paint(g, art.comb, tone); g.restore()
  paint(g, art.face, tone)
  if (close) {
    g.strokeStyle = tone(COLOR.deep); g.lineWidth = .9
    for (const [x, y] of [[33, -193], [30, -186], [36, -199], [41, -174], [34, -176], [48, -175], [29, -179]]) { g.beginPath(); g.moveTo(x - 2, y - 1.4); g.quadraticCurveTo(x, y + 1.6, x + 2.2, y - 1.2); g.stroke() }
  }
  for (const up of [false, true]) {
    g.save(); g.translate(59, -188); g.rotate((up ? -13 : 24) * open * RAD); g.translate(-59, 188); g.fillStyle = tone(up ? COLOR.red : '#d8431f'); g.beginPath()
    if (up) { g.moveTo(60, -194.4); g.quadraticCurveTo(69, -193, 76.4, -187.6); g.lineTo(60, -186.6) } else { g.moveTo(60, -188.6); g.lineTo(74, -187.4); g.lineTo(60, -181.6) }
    g.closePath(); g.fill()
    if (up && close) { g.fillStyle = tone('#a32c17'); g.beginPath(); g.ellipse(65, -190.8, 1.3, .7, -.35, 0, Math.PI * 2); g.fill(); g.strokeStyle = tone('#ff8a63'); g.lineWidth = .8; g.beginPath(); g.moveTo(61.5, -193); g.quadraticCurveTo(68, -192, 73, -189); g.stroke() }
    g.restore()
  }
  g.save(); g.translate(58, -180); g.rotate((late * 1.4 + open * 10) * RAD); g.translate(-58, 180); paint(g, art.wattle, tone); g.restore()
  const r = 4.7 + wide * 1.7, hole = new Path2D(); hole.arc(51, -192, r, 0, Math.PI * 2)
  if (close) { g.strokeStyle = tone(COLOR.deep); g.lineWidth = 1.1; g.beginPath(); g.arc(51, -192, r + 1, 0, Math.PI * 2); g.stroke() }
  eye(g, hole, [51, -192], [r, r], [2.9 - wide * .5, 2.9 - wide * .5], { look: p.look ?? [.25, 0], lid: p.lid, low: p.low, brow: p.brow }, EYE, tone, close ? 1.05 : .9)
  if (p.hold === 'pistol') { g.save(); g.translate(71, -187); g.rotate(6 * RAD); g.scale(1.22, 1.22); g.translate(-9, -9); paint(g, art.pistol, tone); g.restore() }
  else if (p.hold === 'across') { g.save(); g.translate(71, -187); g.rotate(94 * RAD); g.scale(1.35, -1.35); g.translate(-24, 6); paint(g, art.pistol, tone); g.restore() }
  else if (p.hold === 'corn') { g.fillStyle = tone('#ffe14a'); g.beginPath(); g.ellipse(75, -187, 3.4, 2.6, .4, 0, Math.PI * 2); g.fill() }
}

/** Where a point of the head (the beak's tip, unless told) is in the character's own space. */
export function chiHead(p: ChiPose, [x, y]: Point = [74, -188]): Point {
  const turn = (p.head ?? 0) * RAD, body = (p.lean ?? 0) * RAD, [nx, ny] = p.neck ?? [0, 0], dx = x - TOP[0], dy = y - TOP[1]
  const hx = TOP[0] + nx + dx * Math.cos(turn) - dy * Math.sin(turn) - HIPS[0], hy = TOP[1] + ny + dx * Math.sin(turn) + dy * Math.cos(turn) - HIPS[1]
  return [HIPS[0] + hx * Math.cos(body) - hy * Math.sin(body), HIPS[1] + (p.squat ?? 0) * 40 + hx * Math.sin(body) + hy * Math.cos(body)]
}
/** The same pose with the neck gone wherever it takes for the beak (or that point of the head) to be at `to`, in the character's own space. */
export function chiReach(p: ChiPose, to: Point, point?: Point): ChiPose {
  const [x, y] = chiHead({ ...p, neck: [0, 0] }, point), body = -(p.lean ?? 0) * RAD, dx = to[0] - x, dy = to[1] - y
  return { ...p, neck: [dx * Math.cos(body) - dy * Math.sin(body), dx * Math.sin(body) + dy * Math.cos(body)] }
}
/** Draws Chi at the second `t` of what `act` does. `close`: the camera is near enough to see the feathers. `only`: just
 * the neck and the head, coming out of `from` (her own space; else the chest), or just the body, when something is in between. `tail`: its own tone, for hens of another color. */
export function chi(g: Ctx, t: number, act: (t: number) => ChiPose, tone: Tone = plain, { close = false, only, from, tail = tone }: { close?: boolean; only?: 'neck' | 'body'; from?: Point; tail?: Tone } = {}) {
  const p = act(t), before = act(t - .08), s = p.s ?? 1, face = p.flip ? -1 : 1
  // how fast the head turns and the body goes: what hangs from them answers
  const spin = ((p.head ?? 0) + (p.lean ?? 0) - (before.head ?? 0) - (before.lean ?? 0)) / .08, vy = (p.y - before.y) / .08 / s + ((p.neck?.[1] ?? 0) - (before.neck?.[1] ?? 0)) / .08, vx = (p.x - before.x) / .08 / s * face
  const late = Math.max(-26, Math.min(26, spin * .05 + vx * .018 + vy * .014)), sag = Math.max(-24, Math.min(24, vy * .03 + vx * .02))
  const low = (p.squat ?? 0) * 40, lean = (p.lean ?? 0) * RAD, puff = 1 + (p.puff ?? 0) * .07
  const hip = (x: number): Point => { const dx = x - HIPS[0]; return [HIPS[0] + dx * Math.cos(lean), HIPS[1] + low + dx * Math.sin(lean)] }
  const drawLeg = (x: number, foot: Foot | undefined, look: typeof NEAR | typeof FAR) => {
    const [fx = 0, fy = 0, turn = 0] = foot ?? [], at: Point = [x + fx, -3 + fy]
    leg(g, hip(x), at, turn * .8, look, tone)
    g.strokeStyle = tone(look.shank); g.lineWidth = 4.5; g.save(); g.translate(at[0], at[1]); g.rotate(Math.max(-30, turn) * .7 * RAD); g.beginPath(); g.moveTo(15, 2); g.lineTo(0, 0); g.lineTo(10, 4); g.moveTo(0, 0); g.lineTo(-9, 2); g.stroke(); g.restore()
  }
  stand(g, p, () => {
    if (only !== 'neck') { drawLeg(-26, p.feet?.[1], FAR); drawLeg(-14, p.feet?.[0], NEAR) }
    g.save(); g.translate(HIPS[0], HIPS[1] + low); g.rotate(lean); g.scale(puff, puff); g.translate(-HIPS[0], -HIPS[1])
    if (only !== 'neck') {
      wing(g, p.far ?? p.wing ?? 0, true, tone)
      g.save(); g.translate(-52, -110); g.rotate(((p.tail ?? 0) + sag) * RAD); g.translate(52, 110); paint(g, made().tail, tail); g.restore()
      // the chest goes down with a neck that bends: at rest it reaches up into it
      const [nx, ny] = p.neck ?? [0, 0], bent = clamp01((ny + Math.abs(nx) * .4) / 60)
      g.fillStyle = tone(COLOR.skin); g.fill(made().body((x, y) => y < -121 && x > -6 ? [x, lerp(y, -119 - (28 - Math.abs(x - 28)) * .16, bent)] : [x, y])); paint(g, made().torso.slice(1), tone)
    }
    if (only !== 'body') {
      const to: Point = [TOP[0] + (p.neck?.[0] ?? 0), TOP[1] + (p.neck?.[1] ?? 0)], turn = p.head ?? 0
      if (from) { const dx = from[0] - HIPS[0], dy = from[1] - HIPS[1] - low; neck(g, to, turn, tone, [HIPS[0] + dx * Math.cos(lean) + dy * Math.sin(lean), HIPS[1] - dx * Math.sin(lean) + dy * Math.cos(lean)], 10) } else neck(g, to, turn, tone)
      g.save(); g.translate(to[0], to[1]); g.rotate(turn * RAD)
      if (p.tilt) g.transform(1, 0, Math.sin(p.tilt * RAD) * .25, Math.cos(p.tilt * RAD * .55), 0, 0)
      g.translate(-TOP[0], -TOP[1]); head(g, p, late, close, tone); g.restore()
    }
    if (only !== 'neck') wing(g, p.wing ?? 0, false, tone)
    g.restore()
  })
}
/** Her walk: the feet, and the head that stays behind and then catches up. `p`: steps done, in pairs. */
export function chiWalk(p: number, long = 46): Partial<ChiPose> {
  const beat = p * 2, k = beat - Math.floor(beat), thrust = k < .42 ? smooth(k / .42) : 1 - (k - .42) / .58
  return { feet: [stepOf(p, long, 20), stepOf(p + .5, long, 20)], squat: .05 + Math.abs(Math.sin(beat * Math.PI)) * .07, lean: 3 + Math.sin(beat * Math.PI * 2) * 1.6, neck: [lerp(-7, 12, thrust), lerp(1, -2, thrust)], head: lerp(3, -2, thrust), tail: Math.sin(beat * Math.PI * 2) * 5, wing: Math.sin(beat * Math.PI * 2) * 2 }
}
