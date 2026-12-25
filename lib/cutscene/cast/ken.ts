// Ken, posed anew in every frame: the game's own red fox (lib/chicken/beast-art.ts) taken apart, with ears that turn to
// a noise, a tail that follows him like a flag and eyes that go from sly to round to a hunter's.
import { FOX, FOX_FRAME, FOX_STYLES } from '@/lib/chicken/beast-art'
import { LOOK_ART } from '@/lib/chicken/look-art'
import type { ArmsSpec, ArmSpec } from '@/lib/chicken/arm-rig'
import { clamp01, lerp, type Ctx } from '../timeline'
import { bend, drawing, paint, plain, soft, type Drawing, type Point, type Tone } from '../drawing'
import { joint, leg, stand, stepOf, type Foot, type Placing } from './rig'

const RAD = Math.PI / 180, S = FOX_STYLES[0]
export type KenPose = Placing & {
  squat?: number; lean?: number
  neck?: Point; head?: number
  look?: Point; lid?: number; low?: number
  wide?: number; hunt?: number // the eyes: 0 sly to 1 round, and how much of a hunter's
  brow?: number; lift?: number // -1 sorry to 1 angry, and how much the brows go up
  smile?: number; open?: number; tongue?: number
  ears?: number; ear?: number // 1 fallen, 0 up; a twitch of the near one (degrees)
  sniff?: number
  tail?: number; wag?: number // degrees up, and how much it waves
  near?: Point; far?: Point // where each hand goes from its place
  feet?: readonly [near: Foot, far: Foot]
  wet?: number
}
const NEAR = { drum: S.coat, shank: S.dark, wide: [11, 9, 8] as const }, FAR = { drum: '#cc6d1a', shank: '#4d241b', wide: [11, 9, 8] as const }
const HIPS: Point = [0, -80], NAPE: Point = [404, 344]
const EAR_A = { base: [311, 218] as Point, art: [[S.coat, FOX.earA], [S.tip, 'M200 0L300 0L300 70L236 196L200 196Z'], [S.band, 'M200 196L236 196L300 70L300 100L248 214L200 214Z'], [S.cream, FOX.earAIn]] as const }
const EAR_B = { base: [453, 188] as Point, art: [[S.coat, FOX.earB], [S.tip, 'M400 0L520 0L520 40L420 120L400 120Z'], [S.band, 'M400 120L420 120L470 80L470 200L400 200Z'], [S.cream, FOX.earBIn]] as const }
/** Each eye, sly and round: from one corner to the other over the top, and back under. */
const EYES = [
  { sly: [364, 262, 374, 250, 408, 246, 426, 258, 418, 278, 384, 284, 364, 262], round: [344, 254, 344, 196, 438, 192, 438, 250, 438, 304, 346, 308, 344, 254], iris: [403, 265, 17], lash: 'M0 0L-13 -7', line: 8 },
  { sly: [474, 258, 480, 246, 498, 244, 506, 254, 502, 270, 484, 272, 474, 258], round: [472, 250, 472, 204, 532, 202, 532, 246, 532, 288, 472, 292, 472, 250], iris: [494, 259, 11.5], lash: '', line: 6.5 },
] as const

type Hand = { spec: ArmSpec; hand: Drawing }
type Ear = { base: Point; clip: ReturnType<typeof soft>; art: { color: string; path: ReturnType<typeof soft> }[] }
type Parts = { torso: Drawing; tail: ReturnType<typeof soft>; tip: ReturnType<typeof soft>; paw: Drawing; farPaw: Drawing; near: Hand; far: Hand; a: Ear; b: Ear; dome: Path2D; mask: Path2D; tuft: Path2D; nose: Path2D }
let parts: Parts | null = null
function made(): Parts {
  if (parts) return parts
  const arms = (LOOK_ART.art.wing['raposa-vermelha'] as { arms: ArmsSpec }).arms, paw = (fill: string) => drawing(`<path d="M-8 -3 C -5 -7, 9 -7, 14 -2 C 16 1, 15 5, 11 5 L -9 5 C -12 4, -11 -1, -8 -3 Z" fill="${fill}"/>`)
  const ear = ({ base, art }: typeof EAR_A | typeof EAR_B): Ear => ({ base, clip: soft(art[0][1]), art: art.map(([color, d]) => ({ color, path: soft(d) })) })
  return parts = {
    torso: drawing(`<path d="${FOX.neck}" fill="${S.coat}"/><path d="${FOX.torso}" fill="${S.coat}"/><path d="${FOX.bib}" fill="${S.cream}"/><path d="${FOX.hipTuft}" fill="${S.coat}"/>`),
    tail: soft(FOX.tail), tip: soft(FOX.tailTip), paw: paw(S.dark), farPaw: paw('#4d241b'), near: { spec: arms.front, hand: drawing(arms.front.hand) }, far: { spec: arms.back, hand: drawing(arms.back.hand) }, a: ear(EAR_A), b: ear(EAR_B),
    dome: new Path2D(FOX.dome), mask: new Path2D(FOX.mask), tuft: new Path2D('M420 154 C 430 140, 446 138, 454 146 C 442 146, 434 152, 430 160 Z'), nose: new Path2D('M476 292 C 490 286, 506 288, 512 294 C 506 306, 496 312, 490 314 C 482 308, 476 300, 476 292 Z'),
  }
}
const inFrame = (g: Ctx, draw: () => void) => { g.save(); g.scale(FOX_FRAME.s, FOX_FRAME.s); g.translate(-FOX_FRAME.x0, -FOX_FRAME.ground); draw(); g.restore() }

function ear(g: Ctx, e: Ear, turn: number, tone: Tone) {
  const to = bend(e.base, turn, 170), edge = e.clip(to)
  g.fillStyle = tone(e.art[0].color); g.fill(edge); g.save(); g.clip(edge)
  for (const { color, path } of e.art.slice(1)) { g.fillStyle = tone(color); g.fill(path(to)) }
  g.restore()
}
/** His head alone, in the picture's own units. `late`: what the ears still have to turn. */
export function kenHead(g: Ctx, p: KenPose, late: number, close: boolean, tone: Tone = plain) {
  const art = made(), fallen = p.ears ?? 0, wide = clamp01(p.wide ?? 0), hunt = clamp01(p.hunt ?? 0), brow = p.brow ?? 0, look = p.look ?? [.35, .1], lid = clamp01(p.lid ?? 0), low = clamp01(p.low ?? 0)
  const fill = (color: string, path: Path2D) => { g.fillStyle = tone(color); g.fill(path) }
  const line = (color: string, width: number, path: Path2D) => { g.strokeStyle = tone(color); g.lineWidth = width; g.stroke(path) }
  ear(g, art.a, -fallen * 46 + late + (p.ear ?? 0), tone); ear(g, art.b, fallen * 40 + late, tone)
  fill(S.coat, art.dome); fill(S.cream, art.mask); fill(S.coat, art.tuft)
  if (close) { g.strokeStyle = tone(S.band); g.lineWidth = 4; for (const [x, y, a] of [[300, 236, .3], [330, 202, .2], [288, 262, .5], [360, 176, 0], [340, 232, .3]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 17 * Math.cos(a - .9), y + 17 * Math.sin(a - .9)); g.stroke() } }
  for (const [i, e] of EYES.entries()) {
    const c = e.sly.map((v, k) => lerp(v, e.round[k], wide)), shut = lid > .93, path = new Path2D()
    path.moveTo(c[0], c[1]); path.bezierCurveTo(c[2], c[3], c[4], c[5], c[6], c[7]); path.bezierCurveTo(c[8], c[9], c[10], c[11], c[12], c[13]); path.closePath()
    const cx = (c[0] + c[6]) / 2, cy = (c[1] + c[7]) / 2, top = (c[3] + c[5]) / 2 * .75 + cy * .25, under = (c[9] + c[11]) / 2 * .75 + cy * .25, half = (c[6] - c[0]) / 2
    if (shut) { const s = new Path2D(); s.moveTo(c[0] + 2, cy + 2); s.quadraticCurveTo(cx, cy + 20, c[6] - 2, cy + 1); line(S.lid, e.line, s); continue }
    g.save(); g.clip(path); g.fillStyle = tone(S.cream); g.fillRect(c[0] - 20, top - 20, half * 2 + 40, under - top + 40)
    const r = e.iris[2] * lerp(1, 1.12, wide) * lerp(1, 1.22, hunt), rest = [e.iris[0] - (EYES[i].sly[0] + EYES[i].sly[6]) / 2, 5], ix = lerp(cx + rest[0], cx, wide * .7) + (look[0] - .35) * half * .62, iy = lerp(cy + rest[1], (top + under) / 2, wide) + (look[1] - .1) * (under - top) * .32
    const dot = (color: string, rx: number, ry = rx, dx = 0, dy = 0) => { g.fillStyle = tone(color); g.beginPath(); g.ellipse(ix + dx, iy + dy, rx, ry, 0, 0, Math.PI * 2); g.fill() }
    if (hunt > .02 || close) { dot(hunt > .02 ? '#f0a52c' : '#6b3419', r); if (close) dot(hunt > .02 ? '#ffcf5a' : '#8a4a24', r * .8, r * .55, 0, r * .3); dot(S.iris, lerp(r * .74, r * .2, hunt), r * lerp(.74, .94, hunt)) } else dot(S.iris, r)
    if (wide > .15 || close) dot('#ffffff', r * .26, r * .26, -r * .34, -r * .4)
    const cover = (edge: number, tilt: number, up: boolean) => { g.save(); g.translate(cx, edge); g.rotate(tilt * RAD); g.fillStyle = tone(up || i ? S.coat : S.cream); g.fillRect(-half * 2.4, up ? -120 : 0, half * 4.8, 120); g.strokeStyle = tone(S.lid); g.lineWidth = e.line * .8; g.beginPath(); g.moveTo(-half * 2, 0); g.lineTo(half * 2, 0); g.stroke(); g.restore() }
    if (lid > .02) cover(lerp(top, under, lid), (i ? -1 : 1) * brow * 13, true)
    if (low > .02) cover(lerp(under, top, low), 0, false)
    g.restore()
    const upper = new Path2D(); upper.moveTo(c[0] - 6, c[1] - 1); upper.bezierCurveTo(c[2] - 2, c[3] - 5, c[4] + 2, c[5] - 5, c[6] + 5, c[7] - 2); line(S.lid, e.line, upper)
    if (e.lash) { g.save(); g.translate(c[0] - 6, c[1] - 2); line(S.lid, 5.5, new Path2D(e.lash)); g.restore() }
    if (wide > .3) { const lower = new Path2D(); lower.moveTo(c[6], c[7]); lower.bezierCurveTo(c[8], c[9], c[10], c[11], c[12], c[13]); g.save(); g.globalAlpha *= (wide - .3) * .8; line(S.lid, 3.4, lower); g.restore() }
  }
  const up = (p.lift ?? 0) * 13 + wide * 26
  for (const [x, y, side, d, w] of [[399, 208, 1, 'M-15 0C-5 -8 9 -4 15 6', 6], [489, 210, -1, 'M-9 0C-3 -6 5 -4 9 4', 5]] as const) { g.save(); g.translate(x, y - up); g.rotate(side * brow * 26 * RAD); line(S.lid, w, new Path2D(d)); g.restore() }
  // the mouth
  const smile = p.smile ?? .5, open = clamp01(p.open ?? 0), mouth = new Path2D(), y0 = 322 - smile * 7, y1 = 324 - smile * 6, sag = 322 + smile * 18
  mouth.moveTo(408, y0); mouth.bezierCurveTo(424, sag, 454, sag + 3, 474, y1)
  if (open > .04) {
    const jaw = new Path2D(mouth); jaw.bezierCurveTo(472, y1 + 30 * open, 452, sag + 44 * open, 438, sag + 44 * open); jaw.bezierCurveTo(420, sag + 42 * open, 410, y0 + 22 * open, 408, y0); jaw.closePath()
    fill('#6e1f1c', jaw); g.save(); g.clip(jaw); g.fillStyle = tone('#e2706a'); g.beginPath(); g.ellipse(444, sag + 40 * open, 20, 15 * open + 3, .1, 0, Math.PI * 2); g.fill(); g.fillStyle = tone('#fff8ea'); g.beginPath(); g.moveTo(420, y0 + 2); g.lineTo(427, y0 + 16); g.lineTo(433, y0 + 5); g.moveTo(456, y1 + 3); g.lineTo(461, y1 + 15); g.lineTo(467, y1 + 1); g.fill(); g.restore()
  }
  line(S.lid, 4.5, mouth)
  if ((p.tongue ?? 0) > 0) { const k = p.tongue!; g.fillStyle = tone('#e2706a'); g.beginPath(); g.ellipse(lerp(430, 478, k), lerp(330, 312, k), 17, 9, lerp(.3, -.7, k), 0, Math.PI * 2); g.fill() }
  g.save(); g.translate((p.sniff ?? 0) * 3, -(p.sniff ?? 0) * 5); fill(S.nose, art.nose); if (close || wide) { g.fillStyle = tone('#8a5a50'); g.beginPath(); g.ellipse(490, 294, 6, 2.6, -.1, 0, Math.PI * 2); g.fill() } g.restore()
}
function arm(g: Ctx, { spec, hand }: Hand, off: Point, tone: Tone) {
  const to: Point = [spec.rest[0] + off[0], spec.rest[1] + off[1]], from = spec.shoulder, elbow = joint(from, to, spec.upper, spec.fore, spec.bend)
  g.strokeStyle = tone(spec.color); g.lineWidth = spec.width; g.beginPath(); g.moveTo(from[0], from[1]); g.lineTo(elbow[0], elbow[1]); g.lineTo(to[0], to[1]); g.stroke()
  g.save(); g.translate(to[0], to[1]); g.rotate(Math.atan2(to[1] - elbow[1], to[0] - elbow[0])); paint(g, hand, tone); g.restore()
}
/** The tail, bent a little more at each stretch of it. `turn`: degrees; `wave`: the ripple that runs along it. */
function tail(g: Ctx, turn: number, wave: number, t: number, tone: Tone) {
  const root: Point = [334, 622], to = (x: number, y: number): Point => { const far = Math.hypot(x - root[0], y - root[1]), a = (turn * Math.min(1.2, far / 300) + Math.sin(t * 7 - far * .014) * wave * Math.min(1, far / 260)) * RAD, dx = x - root[0], dy = y - root[1]; return [root[0] + dx * Math.cos(a) - dy * Math.sin(a), root[1] + dx * Math.sin(a) + dy * Math.cos(a)] }
  const edge = made().tail(to)
  g.fillStyle = tone(S.coat); g.fill(edge); g.save(); g.clip(edge); g.fillStyle = tone(S.tail); g.fill(made().tip(to)); g.restore()
}

export function ken(g: Ctx, t: number, act: (t: number) => KenPose, tone: Tone = plain, { close = false, only }: { close?: boolean; only?: 'head' } = {}) {
  const p = act(t), before = act(t - .1), s = p.s ?? 1, face = p.flip ? -1 : 1
  const spin = ((p.head ?? 0) + (p.lean ?? 0) - (before.head ?? 0) - (before.lean ?? 0)) / .1, vx = (p.x - before.x) / .1 / s * face, vy = (p.y - before.y) / .1 / s + ((p.squat ?? 0) - (before.squat ?? 0)) * 380
  const late = Math.max(-24, Math.min(24, -spin * .06 - vx * .012 - vy * .02)), low = (p.squat ?? 0) * 42, lean = (p.lean ?? 0) * RAD
  const hip = (x: number): Point => { const dx = x - HIPS[0]; return [HIPS[0] + dx * Math.cos(lean), HIPS[1] - 8 + low + dx * Math.sin(lean) * .6] }
  const drawLeg = (x: number, foot: Foot | undefined, far: boolean) => {
    const [fx = 0, fy = 0, turn = 0] = foot ?? [], at: Point = [x + fx, -4 + fy]
    leg(g, hip(x), at, turn * .7, far ? FAR : NEAR, tone); g.save(); g.translate(at[0], at[1]); g.rotate(turn * .7 * RAD); paint(g, far ? made().farPaw : made().paw, tone); g.restore()
  }
  stand(g, p, () => {
    const body = (draw: () => void) => { g.save(); g.translate(HIPS[0], HIPS[1] + low); g.rotate(lean); g.translate(-HIPS[0], -HIPS[1]); draw(); g.restore() }
    if (!only) {
      body(() => inFrame(g, () => tail(g, (p.tail ?? 0) + Math.max(-40, Math.min(46, vx * .09 - vy * .04)), 3 + (p.wag ?? 0), t, tone)))
      drawLeg(8, p.feet?.[1], true); drawLeg(-6, p.feet?.[0], false)
    }
    body(() => {
      if (!only) { inFrame(g, () => paint(g, made().torso, tone)); arm(g, made().far, p.far ?? [0, 0], tone) }
      inFrame(g, () => { const [nx, ny] = p.neck ?? [0, 0]; g.translate(NAPE[0] + nx / FOX_FRAME.s, NAPE[1] + ny / FOX_FRAME.s); g.rotate((p.head ?? 0) * RAD); g.translate(-NAPE[0], -NAPE[1]); kenHead(g, p, late, close, tone) })
      if (!only) arm(g, made().near, p.near ?? [0, 0], tone)
    })
  })
}
/** Where a hand has to go from its place to be at `to`, a point of his own space, in this pose. */
export function kenHold(p: KenPose, to: Point, hand: 'near' | 'far' = 'near'): Point {
  const [rx, ry] = made()[hand].spec.rest, a = -(p.lean ?? 0) * RAD, dx = to[0] - HIPS[0], dy = to[1] - HIPS[1] - (p.squat ?? 0) * 42
  return [HIPS[0] + dx * Math.cos(a) - dy * Math.sin(a) - rx, HIPS[1] + dx * Math.sin(a) + dy * Math.cos(a) - ry]
}
/** His run. `p`: strides done. */
export function kenRun(p: number, long = 84): Partial<KenPose> {
  const beat = Math.sin(p * Math.PI * 4), swing = Math.sin(p * Math.PI * 2)
  return { feet: [stepOf(p, long, 34, .4), stepOf(p + .5, long, 34, .4)], lean: 20 + beat * 3, squat: .1 + beat * .08, head: -16 - beat * 3, near: [6 - swing * 24, -8 - Math.abs(swing) * 8], far: [18 + swing * 24, -6 - Math.abs(swing) * 8], tail: 26 + beat * 8, wag: 6 }
}

/** Ken curled up on a seat, the tail over his nose; `rise`: his breath (0 to 1), `up`: his head raised off the tail (0 to 1). */
export function kenCurled(g: Ctx, t: number, p: KenPose, rise: number, up: number, tone: Tone = plain, close = false) {
  stand(g, p, () => {
    const k = 1 + rise * .035
    g.fillStyle = tone(S.coat); g.beginPath(); g.moveTo(-82, 0); g.bezierCurveTo(-96, -58 * k, -44, -92 * k, 12, -84 * k); g.bezierCurveTo(64, -78 * k, 88, -40 * k, 80, 0); g.closePath(); g.fill()
    g.strokeStyle = tone(S.band); g.lineWidth = 3; g.beginPath(); g.moveTo(-54, -10); g.quadraticCurveTo(-50, -52 * k, -8, -52 * k); g.stroke()
    const headAt = () => { g.save(); g.translate(44, -26 - up * 34); g.rotate((lerp(16, -2, up) + (p.head ?? 0) - rise * 1.5) * RAD); g.scale(FOX_FRAME.s, FOX_FRAME.s); g.translate(-404, -286); kenHead(g, { ...p, ears: p.ears ?? lerp(.5, 0, up) }, 0, close, tone); g.restore() }
    headAt()
    // the tail comes round the front, its white tip under the chin
    const wag = Math.sin(t * 1.3) * 1.5
    const curl = new Path2D(); curl.moveTo(-84, -6); curl.bezierCurveTo(-60, -34, 0, -30 + wag, 40, -20 + wag); curl.bezierCurveTo(66, -14 + wag, 86, -20 + wag, 96, -6); curl.bezierCurveTo(84, 14, 20, 14, -30, 10); curl.bezierCurveTo(-64, 8, -80, 4, -84, -6); curl.closePath()
    g.fillStyle = tone('#e2781d'); g.fill(curl); g.save(); g.clip(curl); g.fillStyle = tone(S.tail); g.beginPath(); g.moveTo(42, -40); g.lineTo(54, -20); g.lineTo(44, -12); g.lineTo(58, -2); g.lineTo(46, 20); g.lineTo(120, 30); g.lineTo(120, -40); g.fill(); g.restore()
  })
}
