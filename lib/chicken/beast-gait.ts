// How Pig and Ken move: a mammal's legs and arms, on the chicken rig's joints. Each leg is thigh, shank and the long
// foot of an animal that walks on its toes: the knee points forward and the hock back, and the pose says where the
// paw is, how steep the long foot stands and how the paw is turned. The walks are cycles that run with the ground
// covered (the paw that is down does not slide), with the arms against the legs. Pure numbers, rig units and degrees:
// the engine (engine.ts, beastAnimate) picks the pose of each frame, blends the changes and draws it.
import type { ArmPose } from './arm-rig'

export type BeastKind = 'pig' | 'fox'
// x: ahead of its hip; y: above the ground; shin: where the long foot points from the hock (90: straight down, over 90:
// the heel raised behind); toe: the paw's pitch (positive: the tip down)
export type BeastLeg = { x: number; y: number; shin: number; toe: number }
// drop: the hips' fall; sway: the body moved ahead; neck and head: over the body's lean
export type BeastPose = { drop: number; sway: number; lean: number; neck: number; head: number; tail: number; F: BeastLeg; B: BeastLeg; armF: ArmPose; armB: ArmPose }

const DEG = 180 / Math.PI, TAU = Math.PI * 2
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const smooth = (u: number) => u * u * (3 - 2 * u)
const lerp = (a: number, b: number, u: number) => a + (b - a) * u
const leg = (x: number, y = 0, shin = 80, toe = 0): BeastLeg => ({ x, y, shin, toe })
const arm = (a: number, b: number): ArmPose => ({ a, b })

// ---------- the leg's joints ----------
const THIGH = 30, SHANK = 32, FOOT = 40, HIP = -88
// the paw's joint over the sole, and from it to the tip that stays down when the heel leaves
const SOLE = 4, TIP = 12
/** The rig's four turns (thigh, shank, long foot, paw) of a leg whose hip is `shift` lower than at rest. */
export function beastLegAngles(l: BeastLeg, shift: number): [number, number, number, number] {
  const hy = HIP + shift
  let px = l.x, py = -SOLE - l.y
  // the paw no farther from the hip than the leg is long
  const far = Math.hypot(px, py - hy), max = THIGH + SHANK + FOOT - 1
  if (far > max) { px *= max / far; py = hy + (py - hy) * max / far }
  // the hock where the long foot puts it; if the thigh and the shank do not get there, the foot gives way toward the hip
  const line = Math.atan2(py - hy, px) * DEG
  const hockAt = (a: number) => [px - FOOT * Math.cos(a / DEG), py - FOOT * Math.sin(a / DEG)]
  const fits = (a: number) => { const [x, y] = hockAt(a); return Math.hypot(x, y - hy) <= THIGH + SHANK - 0.5 }
  let shin = l.shin
  if (!fits(shin)) { let lo = 0, hi = 1; for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (fits(lerp(l.shin, line, m))) hi = m; else lo = m } shin = lerp(l.shin, line, hi) }
  const [ax, ay] = hockAt(shin), d = clamp(Math.hypot(ax, ay - hy), SHANK - THIGH + 0.5, THIGH + SHANK - 0.3)
  // the knee ahead of the line from the hip to the hock
  const thigh = Math.atan2(ay - hy, ax) * DEG - Math.acos(clamp((THIGH * THIGH + d * d - SHANK * SHANK) / (2 * THIGH * d), -1, 1)) * DEG
  const kx = THIGH * Math.cos(thigh / DEG), ky = hy + THIGH * Math.sin(thigh / DEG)
  const shank = Math.atan2(ay - ky, ax - kx) * DEG
  return [thigh - 90, shank - thigh, shin - shank, l.toe - (shin - 90)]
}

// ---------- walks ----------
// stride: how far a paw goes back on the ground; duty: the share of the cycle it is down; lift: how high it comes
// forward; hit, mid, off, fold: the long foot landing, under the body, leaving and folded in the air; toeHit, toeOff:
// the paw landing (tip up) and leaving; drop, bob: the hips lower, and their rise and fall (spring: lowest over the
// planted paw, a run; else highest there, a walk); rock: the body tipping from one step to the other; arm, armBase,
// elbow, elbowSwing: the arms; tail: how far it swings; nod: the head answering each step
type Gait = {
  stride: number; duty: number; lift: number; hit: number; mid: number; off: number; fold: number; toeHit: number; toeOff: number
  drop: number; bob: number; spring?: boolean; lean: number; rock: number; nod: number
  arm: number; armBase: number; elbow: number; elbowSwing: number; tail: number; tailBase: number
}
export type BeastGaitId = 'walk' | 'run' | 'crouch'
export const BEAST_GAITS: Record<BeastKind, Record<BeastGaitId, Gait>> = {
  // Ken: long, light steps on the tips of his paws, the tail trailing the hips
  fox: {
    walk: { stride: 84, duty: 0.56, lift: 13, hit: 62, mid: 80, off: 120, fold: 142, toeHit: -14, toeOff: 40, drop: -3, bob: 3, lean: 3, rock: 1, nod: 1.5, arm: 27, armBase: 2, elbow: 24, elbowSwing: 16, tail: 7, tailBase: 2 },
    run: { stride: 98, duty: 0.34, lift: 27, hit: 66, mid: 84, off: 128, fold: 172, toeHit: -10, toeOff: 52, drop: 3, bob: 5, spring: true, lean: 15, rock: 1, nod: 2, arm: 52, armBase: 4, elbow: 76, elbowSwing: 18, tail: 9, tailBase: -16 },
    crouch: { stride: 54, duty: 0.64, lift: 10, hit: 58, mid: 74, off: 106, fold: 124, toeHit: -6, toeOff: 26, drop: 0, bob: 1.5, lean: 17, rock: 0.5, nod: 1, arm: 14, armBase: 18, elbow: 62, elbowSwing: 8, tail: 5, tailBase: 8 },
  },
  // Pig: short quick steps under a heavy belly that goes from side to side
  pig: {
    walk: { stride: 58, duty: 0.58, lift: 11, hit: 74, mid: 84, off: 112, fold: 130, toeHit: -12, toeOff: 30, drop: 2, bob: 2.5, lean: 1, rock: 3.4, nod: 2, arm: 24, armBase: 4, elbow: 20, elbowSwing: 12, tail: 14, tailBase: 0 },
    run: { stride: 70, duty: 0.42, lift: 19, hit: 72, mid: 84, off: 120, fold: 150, toeHit: -10, toeOff: 40, drop: 4, bob: 5, spring: true, lean: 9, rock: 3, nod: 2.5, arm: 36, armBase: 2, elbow: 52, elbowSwing: 14, tail: 20, tailBase: -8 },
    crouch: { stride: 40, duty: 0.66, lift: 7, hit: 74, mid: 84, off: 102, fold: 112, toeHit: -4, toeOff: 16, drop: 0, bob: 1.5, lean: 7, rock: 3, nod: 1, arm: 10, armBase: 22, elbow: 58, elbowSwing: 6, tail: 10, tailBase: 4 },
  },
}
// the far shoulder is drawn ahead of the near one: the arms swing a little apart, or both hands would meet on the belly
const OPEN = 9
// steps a second each body is at ease with: slower she shortens the step, faster she lengthens it and leaves the ground sooner
const EASY = 1.9, HURRY = 3
/** How the step answers the speed (rig units/s): the ground one cycle covers, the stride's share and the time down. */
export function beastStep(kind: BeastKind, id: BeastGaitId, speed: number, tempo = 1) {
  const G = BEAST_GAITS[kind][id], base = G.stride / G.duty * tempo, rate = speed / base
  const short = clamp(Math.sqrt(rate / EASY), 0.4, 1), long = Math.max(1, Math.pow(rate / HURRY, 0.6))
  return { cycle: base * short * long, stride: short, duty: Math.max(0.2, G.duty / (long * tempo)) }
}
/** The pose of a walk at phase p (0 to 1); step: beastStep's; feel: the panel's own bob, rock and lean over the ones here. */
export function beastGait(kind: BeastKind, id: BeastGaitId, p: number, step: { stride: number; duty: number } = { stride: 1, duty: BEAST_GAITS[kind][id].duty }, feel = { bob: 1, rock: 1, lean: 1 }): BeastPose {
  const G = BEAST_GAITS[kind][id], half = G.stride * step.stride / 2, duty = step.duty
  const legAt = (ph: number): BeastLeg => {
    ph = ((ph % 1) + 1) % 1
    if (ph < duty) {
      const u = ph / duty, roll = u > 0.6 ? smooth((u - 0.6) / 0.4) : 0
      const toe = u < 0.16 ? G.toeHit * (1 - u / 0.16) : G.toeOff * roll
      // the heel leaves first: the tip stays where it is and the joint goes up and over it
      return { x: half - 2 * half * u + (roll ? TIP * (1 - Math.cos(toe / DEG)) : 0), y: roll ? TIP * Math.sin(toe / DEG) : 0, shin: u < 0.5 ? lerp(G.hit, G.mid, smooth(u * 2)) : lerp(G.mid, G.off, smooth(u * 2 - 1)), toe }
    }
    const u = (ph - duty) / (1 - duty), x0 = -half + TIP * (1 - Math.cos(G.toeOff / DEG)), y0 = TIP * Math.sin(G.toeOff / DEG)
    // folding up behind, passing under the body and reaching out to land
    const shin = u < 0.35 ? lerp(G.off, G.fold, smooth(u / 0.35)) : lerp(G.fold, G.hit, smooth((u - 0.35) / 0.65))
    return { x: lerp(x0, half, smooth(Math.pow(u, 1.15))), y: y0 * (1 - u) * (1 - u) + G.lift * step.stride * Math.sin(Math.PI * Math.pow(u, 0.72)), shin, toe: u < 0.3 ? lerp(G.toeOff, G.toeOff * 1.25, u / 0.3) : lerp(G.toeOff * 1.25, G.toeHit, smooth((u - 0.3) / 0.7)) }
  }
  const beat = Math.cos(2 * TAU * (p - duty / 2)), cs = Math.cos(TAU * p), late = Math.cos(TAU * p - 0.7), tip = Math.sin(TAU * p)
  const lean = G.lean * (id === 'run' ? feel.lean : 1) + G.rock * feel.rock * tip
  return {
    drop: G.drop + G.bob * feel.bob * beat * (G.spring ? 1 : -1), sway: 0, lean,
    neck: -lean * 0.55, head: -lean * 0.2 + G.nod * Math.cos(2 * TAU * (p - duty / 2) - 0.9),
    tail: G.tailBase + G.tail * Math.sin(2 * TAU * (p - duty / 2) - 1.1) * 0.5 + G.tail * 0.5 * Math.sin(TAU * p - 0.8),
    F: legAt(p), B: legAt(p + 0.5),
    armF: arm(G.armBase + OPEN - G.arm * late * step.stride, G.elbow + G.elbowSwing * (1 - cs) / 2), armB: arm(G.armBase - OPEN + G.arm * late * step.stride, G.elbow + G.elbowSwing * (1 + cs) / 2),
  }
}

// ---------- held poses ----------
type Pose = Partial<BeastPose>
const REST: BeastPose = { drop: 0, sway: 0, lean: 0, neck: 0, head: 0, tail: 0, F: leg(0), B: leg(0), armF: arm(0, 0), armB: arm(0, 0) }
const POSES: Record<BeastKind, Record<'stand' | 'crouch' | 'brood' | 'slide' | 'rise' | 'top' | 'fall' | 'dive' | 'glide' | 'land' | 'brake', Pose>> = {
  fox: {
    stand: { drop: -10, F: leg(-7, 0, 88), B: leg(7, 0, 82) },
    crouch: { lean: 15, neck: -8, head: -5, tail: 10, F: leg(6, 0, 70), B: leg(-8, 0, 76), armF: arm(16, 64), armB: arm(30, 58) },
    brood: { lean: 20, neck: -12, head: -8, tail: 22, F: leg(12, 0, 66), B: leg(-14, 0, 78), armF: arm(8, 86), armB: arm(26, 78) },
    slide: { lean: -20, neck: 9, head: 8, tail: -22, F: leg(56, 1, 34, -22), B: leg(8, 2, 60, 0), armF: arm(62, 28), armB: arm(-54, 12) },
    rise: { lean: 9, neck: -6, head: -8, tail: 26, F: leg(-30, -4, 116, 58), B: leg(24, 34, 104, 28), armF: arm(120, 26), armB: arm(-38, 30) },
    top: { lean: 4, neck: -3, head: 0, tail: 4, F: leg(-20, 22, 150, 58), B: leg(24, 26, 88, 16), armF: arm(76, 34), armB: arm(-46, 34) },
    fall: { lean: -3, neck: 3, head: 10, tail: -30, F: leg(-8, 9, 98, 26), B: leg(16, 2, 70, 6), armF: arm(104, 26), armB: arm(-82, 24) },
    dive: { lean: 8, neck: 2, head: 12, tail: -34, F: leg(-4, 6, 96, 44), B: leg(6, 12, 102, 48), armF: arm(160, 12), armB: arm(-150, 14) },
    glide: { lean: 6, neck: -4, head: 2, F: leg(-10, 8, 112, 40), B: leg(8, 12, 98, 30), armF: arm(88, 20), armB: arm(-70, 22) },
    land: { drop: 24, lean: 19, neck: -8, head: 4, tail: 24, F: leg(-6, 0, 72), B: leg(10, 0, 62), armF: arm(38, 46), armB: arm(-24, 48) },
    brake: { drop: 10, sway: -5, lean: -13, neck: 7, head: 5, tail: 18, F: leg(2, 0, 66), B: leg(36, 0, 48, -10), armF: arm(48, 30), armB: arm(-36, 34) },
  },
  pig: {
    stand: { F: leg(0, 0, 86), B: leg(0, 0, 86) },
    crouch: { lean: 6, neck: -3, head: -3, tail: 6, F: leg(3, 0, 80), B: leg(-3, 0, 80), armF: arm(20, 58), armB: arm(28, 56) },
    // Guarda: planted low behind both forearms
    brood: { lean: 4, neck: -2, head: 2, tail: 4, F: leg(6, 0, 80), B: leg(-8, 0, 84), armF: arm(26, 104), armB: arm(36, 98) },
    slide: { lean: -8, neck: 3, head: 4, tail: -14, F: leg(42, 1, 40, -20), B: leg(26, 2, 56, -8), armF: arm(58, 32), armB: arm(-46, 14) },
    rise: { lean: 5, neck: -4, head: -6, tail: 20, F: leg(-20, -2, 112, 48), B: leg(20, 20, 98, 20), armF: arm(104, 30), armB: arm(-34, 34) },
    top: { lean: 2, neck: -2, head: 0, F: leg(-14, 14, 126, 44), B: leg(18, 16, 88, 12), armF: arm(70, 36), armB: arm(-42, 36) },
    fall: { lean: -4, neck: 3, head: 9, tail: -24, F: leg(-10, 5, 98, 22), B: leg(14, 1, 74, 6), armF: arm(112, 26), armB: arm(-88, 26) },
    dive: { lean: 5, neck: 2, head: 11, tail: -26, F: leg(-6, 8, 94, 30), B: leg(8, 8, 94, 30), armF: arm(150, 14), armB: arm(-140, 16) },
    glide: { lean: 2, F: leg(-10, 8, 104, 30), B: leg(10, 8, 88, 18), armF: arm(80, 26), armB: arm(-60, 28) },
    land: { drop: 17, lean: 11, neck: -5, head: 6, tail: 20, F: leg(-6, 0, 78), B: leg(8, 0, 74), armF: arm(44, 44), armB: arm(-30, 44) },
    brake: { drop: 6, sway: -4, lean: -8, neck: 3, head: 4, tail: 16, F: leg(4, 0, 74), B: leg(26, 0, 56, -10), armF: arm(50, 32), armB: arm(-38, 34) },
  },
}
/** A pose between two (u: 0 to 1). */
export function beastBlend(a: BeastPose, b: BeastPose, u: number): BeastPose {
  const mix = <T extends Record<string, number>>(x: T, y: T) => Object.fromEntries(Object.keys(y).map(k => [k, lerp(x[k], y[k], u)])) as T
  const num = (k: 'drop' | 'sway' | 'lean' | 'neck' | 'head' | 'tail') => lerp(a[k], b[k], u)
  return { drop: num('drop'), sway: num('sway'), lean: num('lean'), neck: num('neck'), head: num('head'), tail: num('tail'), F: mix(a.F, b.F), B: mix(a.B, b.B), armF: mix(a.armF, b.armF), armB: mix(a.armB, b.armB) }
}
export type BeastArms = { front: ArmPose; back: ArmPose }
/** A pose by name; standing, the arms are the drawing's own (rest). */
export const beastHeld = (kind: BeastKind, id: keyof (typeof POSES)['fox'], rest: BeastArms): BeastPose => ({ ...REST, armF: rest.front, armB: rest.back, ...POSES[kind][id] })
/** The walk an engine state goes with, if it walks. */
export const beastGaitOf = (state: string, moving: boolean): BeastGaitId | null =>
  state === 'run' ? 'run' : state === 'walk' ? 'walk' : moving && (state === 'crouch' || state === 'brood') ? 'crouch' : null
/** The pose of an engine state that does not walk (t: seconds; vy: px/s, up is negative); null: the engine's own (a wall, a seat, a hand holding her). */
export function beastState(kind: BeastKind, state: string, vy: number, t: number, rest: BeastArms): BeastPose | null {
  const held = (id: keyof (typeof POSES)['fox']) => beastHeld(kind, id, rest)
  const breathe = (p: BeastPose, k = 1): BeastPose => {
    const br = Math.sin(t * 2.3), wag = Math.sin(t * 1.5) + 0.35 * Math.sin(t * 4.1)
    return { ...p, drop: p.drop + br * 0.7 * k, lean: p.lean + br * 0.5 * k, neck: p.neck - br * 0.6 * k, tail: p.tail + wag * (kind === 'fox' ? 5 : 9) * k, armF: arm(p.armF.a - br * 1.5 * k, p.armF.b), armB: arm(p.armB.a + br * 1.5 * k, p.armB.b) }
  }
  if (state === 'idle' || state === 'lookUp') return breathe(held('stand'))
  if (state === 'crouch' || state === 'brood') return breathe(held(state), 0.7)
  if (state === 'slide') return held('slide')
  if (state === 'fastFall') return held('dive')
  if (state === 'fly' && kind === 'fox') {
    const g = held('glide'), sw = Math.sin(t * 7)
    return { ...g, lean: g.lean + sw * 1.5, F: { ...g.F, x: g.F.x + sw * 5 }, B: { ...g.B, x: g.B.x - sw * 5 } }
  }
  if (state === 'jump' || state === 'fly') {
    const s = clamp(vy / 420, -1, 1)
    return beastBlend(held('top'), held(s < 0 ? 'rise' : 'fall'), smooth(Math.abs(s)))
  }
  return null
}
// seconds: from one movement to the next, out of the crouch of a landing, out of the brake after a run
export const BEAST_FEEL = { mix: 0.13, land: 0.24, brake: 0.32 }
