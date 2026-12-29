// Pig, posed anew in every frame: the game's own drawing (lib/chicken/beast-art.ts) taken apart, so that his ears fall,
// his brows ask, his lip trembles and the red blanket swings with him.
import { PIG, PIG_FRAME, PIG_STYLES } from '@/lib/chicken/beast-art'
import { LOOK_ART } from '@/lib/chicken/look-art'
import type { ArmsSpec, ArmSpec } from '@/lib/chicken/arm-rig'
import { clamp01, type Ctx } from '../timeline'
import { bend, drawing, paint, plain, soft, type Drawing, type Point, type Tone } from '../drawing'
import { eye, joint, leg, stand, type Foot, type Placing } from './rig'

const RAD = Math.PI / 180, S = PIG_STYLES[0], INK = { white: S.white, ink: S.pupil, skin: S.skin, line: '#b9574c' }
export type PigPose = Placing & {
  squat?: number; lean?: number
  neck?: Point; head?: number
  look?: Point; lid?: number; low?: number
  brow?: number; lift?: number // -1 sorry to 1 angry, and how much the brows go up
  smile?: number; open?: number; tremble?: number // the mouth: -1 to 1, 0 to 1
  ears?: number // 1 fallen, 0 up, -1 alert
  sniff?: number
  tail?: number; belly?: number
  near?: Point; far?: Point // where each hand goes from its place
  feet?: readonly [near: Foot, far: Foot]
  cape?: number // the blanket over his shoulders
  hold?: 'bowl' | ''; bowl?: number // degrees the bowl is turned
  grain?: boolean // one kernel in it
}
const NEAR = { drum: S.skin, shank: S.skin, wide: [18, 18, 17] as const }, FAR = { drum: '#d78070', shank: '#d78070', wide: [18, 18, 17] as const }
const HIPS: Point = [-36, -88], NAPE: Point = [300, 330], EARS = { near: [398, 96] as Point, far: [214, 140] as Point }

type Hand = { spec: ArmSpec; hand: Drawing; wrist: Drawing; hang: Drawing }
type Parts = { ears: Record<'near' | 'nearIn' | 'far' | 'farIn', ReturnType<typeof soft>>; body: Drawing; hoof: Drawing; farHoof: Drawing; near: Hand; far: Hand; head: Path2D; tuft: Path2D; tail: Path2D; cape: ReturnType<typeof soft>[] }
let parts: Parts | null = null
function made(): Parts {
  if (parts) return parts
  const arms = (LOOK_ART.art.wing['porco-rosa'] as { arms: ArmsSpec }).arms, hand = (spec: ArmSpec): Hand => ({ spec, hand: drawing(spec.hand), wrist: drawing(spec.wrist ?? ''), hang: drawing(spec.hang ?? '') })
  const hoof = (fill: string) => drawing(`<path d="M-9 -2 C -8 -6, 9 -6, 10 -2 L 11 6 L 2 6 L 0.5 2 L -1 6 L -10 6 Z" fill="${fill}"/>`)
  return parts = {
    ears: { near: soft(PIG.earNear), nearIn: soft(PIG.earNearIn), far: soft(PIG.earFar), farIn: soft(PIG.earFarIn) },
    body: drawing(`<path d="${PIG.body}" fill="${S.skin}"/><path d="${PIG.vestL}" fill="${S.vest}"/><path d="${PIG.vestR}" fill="${S.vest}"/>`),
    hoof: hoof(S.hoof), farHoof: hoof('#4a2321'), near: hand(arms.front), far: hand(arms.back),
    head: new Path2D(PIG.head), tuft: new Path2D('M282 56 C 278 38, 290 26, 304 28 C 298 36, 298 46, 302 54 Z M300 52 C 304 34, 318 22, 332 26 C 322 34, 318 44, 318 54 Z'), tail: new Path2D(PIG.tail),
    cape: ['M-54 -130C-88 -112 -112 -50 -118 8Q-92 22 -64 10Q-36 24 -12 12Q8 20 20 8C24 -34 10 -76 -2 -98C10 -108 24 -112 32 -121C6 -136 -30 -142 -54 -130Z', 'M-54 -130C-30 -142 6 -136 32 -121L25 -107C0 -120 -30 -127 -60 -112Z', 'M-80 -92Q-94 -42 -94 10', 'M-48 -104Q-56 -42 -54 14', 'M-17 -92Q-13 -40 -17 12', 'M-116 -6Q-92 8 -64 -4Q-36 10 -12 -2Q8 6 20 -6'].map(soft),
  }
}
const inFrame = (g: Ctx, draw: () => void) => { g.save(); g.scale(PIG_FRAME.s, PIG_FRAME.s); g.translate(-PIG_FRAME.x0, -PIG_FRAME.ground); draw(); g.restore() }

/** His head alone, in the picture's own units, turned around the nape. `late`: what the ears still have to turn. */
export function pigHead(g: Ctx, p: PigPose, late: number, tone: Tone = plain) {
  const art = made(), fallen = p.ears ?? 0, brow = p.brow ?? 0, lift = (p.lift ?? 0) * 14, sniff = p.sniff ?? 0
  const fill = (color: string, path: Path2D) => { g.fillStyle = tone(color); g.fill(path) }
  const line = (color: string, width: number, path: Path2D) => { g.strokeStyle = tone(color); g.lineWidth = width; g.stroke(path) }
  const far = bend(EARS.far, -Math.max(-14, fallen * 58) + late * 1.1, 150), near = bend(EARS.near, Math.max(-12, fallen * 62) + late * 1.1, 130)
  fill(S.skin, art.head); fill(S.skin, art.tuft)
  fill(S.skin, art.ears.far(far)); g.save(); g.globalAlpha *= .7; line(S.inner, 5, art.ears.farIn(far)); g.restore()
  g.save(); g.globalAlpha *= .85; g.fillStyle = tone(S.cheek); g.beginPath(); g.ellipse(254, 236, 34, 17, 0, 0, Math.PI * 2); g.fill(); g.restore()
  // the eyes
  const one = new Path2D(), two = new Path2D(); one.ellipse(306, 170, 36, 39, 0, 0, Math.PI * 2); two.ellipse(394, 144, 22, 30, 0, 0, Math.PI * 2)
  const look = p.look ?? [.58, .2]
  eye(g, one, [306, 170], [36, 39], [13, 17], { look, lid: p.lid, low: p.low, brow }, INK, tone)
  eye(g, two, [394, 144], [22, 30], [9, 14], { look: [look[0] * .75, look[1]], lid: p.lid, low: p.low, brow: -brow }, INK, tone)
  for (const [x, y, side, d] of [[280, 92, 1, 'M-18 8C-10 -4 4 -8 18 -4'], [377, 85, -1, 'M-17 1C-7 -7 7 -5 17 5']] as const) { g.save(); g.translate(x, y - lift); g.rotate(side * brow * 24 * RAD); line(S.brow, 7.5, new Path2D(d)); g.restore() }
  // the mouth: a line that smiles or falls, or open
  const smile = p.smile ?? .4, open = clamp01(p.open ?? 0), shiver = (p.tremble ?? 0) * 4, y0 = 252 - smile * 5, y1 = 270 - smile * 3, mid = 262 + smile * 26
  const mouth = new Path2D(); mouth.moveTo(304, y0); mouth.quadraticCurveTo(342 + shiver, mid + shiver, 384, y1)
  if (open > .04) {
    const jaw = new Path2D(mouth); jaw.bezierCurveTo(384, y1 + 42 * open, 366, mid + 56 * open, 346, mid + 56 * open); jaw.bezierCurveTo(322, mid + 54 * open, 306, y0 + 30 * open, 304, y0); jaw.closePath()
    fill(S.mouth, jaw); g.save(); g.clip(jaw); g.fillStyle = tone(S.tongue); g.beginPath(); g.ellipse(352, mid + 52 * open, 26, 20 * open + 4, .15, 0, Math.PI * 2); g.fill(); g.restore()
  }
  line(S.brow, 6, mouth)
  g.save(); g.translate(sniff * 5, -sniff * 6)
  g.fillStyle = tone(S.snout); g.beginPath(); g.ellipse(420, 222, 58 - sniff * 2, 50 + sniff * 2, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = tone(S.nostril); for (const [x, y] of [[398, 226], [441, 220]]) { g.beginPath(); g.ellipse(x, y, 10 + sniff * 2, 17 + sniff * 3, -8 * RAD, 0, Math.PI * 2); g.fill() }
  g.restore()
  fill(S.skin, art.ears.near(near)); fill(S.inner, art.ears.nearIn(near))
}
function arm(g: Ctx, { spec, hand, wrist, hang }: Hand, off: Point, swing: number, tone: Tone) {
  const to: Point = [spec.rest[0] + off[0], spec.rest[1] + off[1]], from = spec.shoulder, elbow = joint(from, to, spec.upper, spec.fore, spec.bend)
  const turn = Math.atan2(to[1] - elbow[1], to[0] - elbow[0])
  g.strokeStyle = tone(spec.color); g.lineWidth = spec.width; g.beginPath(); g.moveTo(from[0], from[1]); g.lineTo(elbow[0], elbow[1]); g.lineTo(to[0], to[1]); g.stroke()
  g.save(); g.translate(to[0], to[1])
  g.save(); g.rotate(turn + spec.handTurn * RAD); paint(g, hand, tone); g.restore()
  g.save(); g.rotate(turn); paint(g, wrist, tone); g.restore()
  g.save(); g.rotate(swing * RAD); paint(g, hang, tone); g.restore()
  g.restore()
}
function cape(g: Ctx, swing: number, flutter: number, tone: Tone) {
  const c = made().cape, to = (x: number, y: number): Point => { const k = Math.max(0, (y + 128) / 134); return [x - swing * k * k * 1.15 + Math.sin(flutter * 5 + x * .05) * 3 * k * k, y - 24 * k - Math.abs(swing) * k * .22 + Math.sin(flutter * 5 + x * .07) * 2 * k] }
  g.fillStyle = tone('#c4231a'); g.fill(c[0](to)); g.strokeStyle = tone('#8d140f'); g.lineWidth = 4; for (const fold of c.slice(2, 5)) g.stroke(fold(to))
  g.strokeStyle = tone('#f0b04a'); g.lineWidth = 3.4; g.setLineDash([7, 6]); g.stroke(c[5](to)); g.setLineDash([])
  g.fillStyle = tone('#e4473a'); g.fill(c[1](to)); g.fillStyle = tone('#f0b04a'); g.beginPath(); g.arc(24, -114, 5.4, 0, Math.PI * 2); g.fill()
}
/** A tin bowl (its middle at 0, 0), `corn` 0 to 1 full; `grain`: with a single kernel at the bottom. */
export function bowl(g: Ctx, corn: number, tone: Tone = plain, grain = false) {
  g.fillStyle = tone('#5f666f'); g.beginPath(); g.ellipse(0, -8, 25, 6, 0, 0, Math.PI * 2); g.fill()
  if (corn > 0) { g.fillStyle = tone('#ffd23c'); g.beginPath(); g.ellipse(0, -8 - corn * 4, 21, 5 + corn * 4, 0, 0, Math.PI * 2); g.fill() }
  if (grain) { g.fillStyle = tone('#ffd84a'); g.beginPath(); g.ellipse(3, -7, 4, 2.6, -.3, 0, Math.PI * 2); g.fill() }
  g.fillStyle = tone('#98a1ab'); g.beginPath(); g.moveTo(-25, -8); g.quadraticCurveTo(-20, 13, -9, 14); g.lineTo(9, 14); g.quadraticCurveTo(20, 13, 25, -8); g.ellipse(0, -8, 25, 6, 0, 0, Math.PI); g.fill()
  g.strokeStyle = tone('#c9d0d6'); g.lineWidth = 2; g.beginPath(); g.ellipse(0, -8, 25, 6, 0, 0, Math.PI); g.stroke()
}

/** What he wears: over his body (under the head and the hands), on his head (in the picture's units) and over it all. */
export type PigWear = { body?: (g: Ctx) => void; head?: (g: Ctx) => void; front?: (g: Ctx) => void }
export function pig(g: Ctx, t: number, act: (t: number) => PigPose, tone: Tone = plain, wear: PigWear = {}) {
  const p = act(t), before = act(t - .1), s = p.s ?? 1, face = p.flip ? -1 : 1
  const spin = ((p.head ?? 0) + (p.lean ?? 0) - (before.head ?? 0) - (before.lean ?? 0)) / .1, vx = (p.x - before.x) / .1 / s * face, vy = (p.y - before.y) / .1 / s + ((p.squat ?? 0) - (before.squat ?? 0)) * 400
  const late = Math.max(-22, Math.min(22, -spin * .07 - vx * .02 - vy * .02)), low = (p.squat ?? 0) * 36, lean = (p.lean ?? 0) * RAD, belly = 1 + (p.belly ?? 0) * .02
  const hip = (x: number): Point => { const dx = x - HIPS[0]; return [HIPS[0] + dx * Math.cos(lean), HIPS[1] + low + dx * Math.sin(lean) * .6] }
  const drawLeg = (x: number, foot: Foot | undefined, far: boolean) => {
    const [fx = 0, fy = 0, turn = 0] = foot ?? [], at: Point = [x + fx, -4 + fy]
    leg(g, hip(x), at, turn * .6, far ? FAR : NEAR, tone); g.save(); g.translate(at[0], at[1]); g.rotate(turn * .5 * RAD); paint(g, far ? made().farHoof : made().hoof, tone); g.restore()
  }
  stand(g, p, () => {
    drawLeg(-62, p.feet?.[1], true); drawLeg(-13, p.feet?.[0], false)
    g.save(); g.translate(HIPS[0], HIPS[1] + low); g.rotate(lean); g.translate(-HIPS[0], -HIPS[1])
    if (!p.cape) inFrame(g, () => { g.translate(90, 574); g.rotate(((p.tail ?? 0) + late * .6) * RAD); g.translate(-90, -574); g.strokeStyle = tone(S.skin); g.lineWidth = 15; g.stroke(made().tail) })
    inFrame(g, () => { g.translate(280, 540); g.scale(belly, belly); g.translate(-280, -540); paint(g, made().body, tone) })
    wear.body?.(g)
    if (p.cape) cape(g, Math.max(-20, Math.min(26, vx * .06 + (p.lean ?? 0) * .4)), t, tone)
    const swing = Math.max(-30, Math.min(30, vx * .08 - spin * .02))
    arm(g, made().far, p.far ?? [0, 0], swing, tone)
    inFrame(g, () => { const [nx, ny] = p.neck ?? [0, 0]; g.translate(NAPE[0] + nx / PIG_FRAME.s, NAPE[1] + ny / PIG_FRAME.s); g.rotate((p.head ?? 0) * RAD); g.translate(-NAPE[0], -NAPE[1]); pigHead(g, p, late, tone); wear.head?.(g) })
    arm(g, made().near, p.near ?? [0, 0], swing, tone)
    wear.front?.(g)
    // (what he holds is in front of all of him, a hand at each side)
    if (p.hold === 'bowl') { const at = bowlIn(p); g.save(); g.translate(at[0], at[1]); g.rotate((p.bowl ?? 0) * RAD); bowl(g, 0, tone, p.grain); g.restore() }
    g.restore()
  })
}
/** The middle of the bowl between his hands, before he leans. */
const bowlIn = (p: PigPose): Point => { const { far, near } = made(); return [(far.spec.rest[0] + (p.far?.[0] ?? 0) + near.spec.rest[0] + (p.near?.[0] ?? 0)) / 2, (far.spec.rest[1] + (p.far?.[1] ?? 0) + near.spec.rest[1] + (p.near?.[1] ?? 0)) / 2 + 2] }
/** Where the inside of the bowl he holds is on the stage. */
export function bowlAt(p: PigPose): Point {
  const [x, y] = bowlIn(p), a = (p.lean ?? 0) * RAD, dx = x - HIPS[0], dy = y - 9 - HIPS[1], s = p.s ?? 1
  return [p.x + (p.flip ? -s : s) * (HIPS[0] + dx * Math.cos(a) - dy * Math.sin(a)), p.y + s * (HIPS[1] + (p.squat ?? 0) * 36 + dx * Math.sin(a) + dy * Math.cos(a))]
}

const HILL = 'M-128 2C-134 -52 -96 -104 -34 -106C40 -108 104 -84 122 2Z'
/** Pig asleep on his side under the red blanket, the head to the right; `p`: his face. `rise`: how full of air he is (0 to 1).
 * `bubble`: the one at his nose, 0 to 1 (it bursts above 1). */
export function pigAsleep(g: Ctx, t: number, p: PigPose, rise: number, bubble: number, tone: Tone = plain) {
  stand(g, p, () => {
    const k = 1 + rise * .055, hill = soft(HILL)((x, y) => [x * (1 + rise * .008), y * k])
    g.save(); g.translate(100, -20); g.rotate((8 + (p.head ?? 0) + rise * -1.6) * RAD); g.scale(PIG_FRAME.s * .92, PIG_FRAME.s * .92); g.translate(-300, -262); pigHead(g, { ...p, ears: p.ears ?? .35 }, 0, tone)
    if (bubble > 0 && bubble <= 1) { const r = 6 + bubble * 34; g.globalAlpha *= .8; g.fillStyle = tone('#dff1ff'); g.beginPath(); g.arc(452 + r * .8, 244 + r * .3, r, 0, Math.PI * 2); g.fill(); g.globalAlpha /= .8; g.strokeStyle = tone('#ffffff'); g.lineWidth = 4; g.stroke(); g.beginPath(); g.arc(452 + r * .55, 244 + r * .05, r * .42, Math.PI, Math.PI * 1.5); g.stroke() }
    g.restore()
    g.fillStyle = tone('#c4231a'); g.fill(hill)
    g.save(); g.clip(hill)
    g.strokeStyle = tone('#8d140f'); g.lineWidth = 4.5; for (const d of ['M-86 -96Q-70 -44 -92 8', 'M-24 -116Q-6 -52 -24 8', 'M44 -104Q66 -48 50 8']) g.stroke(soft(d)((x, y) => [x, y * k]))
    g.fillStyle = tone('#d93a2c'); for (const [x, y] of [[-58, -60], [12, -74], [78, -46], [-108, -20], [-6, -24], [86, -8]]) { g.save(); g.translate(x, y * k); g.rotate(.2); g.fillRect(-11, -11, 22, 22); g.restore() }
    g.strokeStyle = tone('#f0b04a'); g.lineWidth = 6; g.setLineDash([12, 9]); g.beginPath(); g.moveTo(-130, -8); g.quadraticCurveTo(0, 2, 126, -8); g.stroke(); g.setLineDash([]); g.restore()
  })
}
