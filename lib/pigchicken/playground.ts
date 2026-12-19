// Playground elements ("Parquinho" in Modo editor): Balanço (swing), Gangorra (seesaw),
// Escorregador (slide) and Trepa-trepa (monkeybars).
//
// Pure: parameters, normalization, geometry, colliders, pendulum physics (with pumping inertia and
// 360° loops), seesaw torque/catapult physics (driven by character weight), and slide chute curves.
// Runtime state and online sync live in playground-store.ts, the Parquinho frame loop in
// components/pigchicken/playground-play.ts, and canvas rendering in components/pigchicken/draw/playground.ts.
import { msg } from '../i18n'

export type PlaygroundKind = 'swing' | 'seesaw' | 'slide' | 'monkeybars' | 'starflyer'
export const isPlaygroundElement = (kind: string): kind is PlaygroundKind =>
  kind === 'swing' || kind === 'seesaw' || kind === 'slide' || kind === 'monkeybars' || kind === 'starflyer'

export type PlaygroundColor = 'classic' | 'ocean' | 'meadow'
export const PLAYGROUND_COLORS: Record<PlaygroundColor, string> = {
  classic: msg('Clássico'),
  ocean: msg('Azul e amarelo'),
  meadow: msg('Verde e laranja'),
}

export type PlaygroundPalette = {
  frame: string
  frameDark: string
  frameLight: string
  accent: string
  accentDark: string
  accentLight: string
  wood: string
  woodDark: string
  metal: string
  metalDark: string
}

export const PLAYGROUND_PALETTES: Record<PlaygroundColor, PlaygroundPalette> = {
  classic: {
    frame: '#d6453a', frameDark: '#9d2b23', frameLight: '#f3766c',
    accent: '#f0b429', accentDark: '#ba820e', accentLight: '#ffe07d',
    wood: '#c8874b', woodDark: '#8b5729',
    metal: '#c5ccd4', metalDark: '#6e7680',
  },
  ocean: {
    frame: '#2d74c4', frameDark: '#1b4f8c', frameLight: '#68a6ec',
    accent: '#f5c231', accentDark: '#bf8e0f', accentLight: '#ffe484',
    wood: '#d89b5b', woodDark: '#966432',
    metal: '#cfd8e3', metalDark: '#6f7c8a',
  },
  meadow: {
    frame: '#2e9957', frameDark: '#1c6b3b', frameLight: '#63cb89',
    accent: '#f07c2e', accentDark: '#b35012', accentLight: '#ffb073',
    wood: '#c58b4e', woodDark: '#855829',
    metal: '#cad2cf', metalDark: '#6c7773',
  },
}

const pick = <K extends string>(v: unknown, of: Record<K, string>, fallback: K): K =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(of, v) ? (v as K) : fallback

export type Box = { x: number; y: number; w: number; h: number }

// ============================================================================
// 1. BALANÇO (Swing)
// ============================================================================

export type SwingParams = {
  count: number // 1..4 swings hung side by side from the top beam (default 2)
  color: PlaygroundColor
  stiffness: number // 0..100% (default 50): higher = slower acceleration / stiffer swing
}

export const SWING_MIN_COUNT = 1
export const SWING_MAX_COUNT = 4
export const SWING_DEFAULT_COUNT = 2
export const PLAYGROUND_STIFFNESS_DEFAULT = 50
export const SWING_BOX = { w: 400, h: 320 } as const
export const SWING_MIN = { w: 160, h: 180 } as const
export const swingWidthForCount = (count: number) => 160 + Math.max(SWING_MIN_COUNT, Math.min(SWING_MAX_COUNT, Math.round(count))) * 120

const cleanStiffness = (v: unknown) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v / 5) * 5)) : PLAYGROUND_STIFFNESS_DEFAULT

export const defaultSwing = (): SwingParams => ({ count: SWING_DEFAULT_COUNT, color: 'classic', stiffness: PLAYGROUND_STIFFNESS_DEFAULT })
export function normalizeSwing(raw: unknown): SwingParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out = defaultSwing()
  if (typeof r.count === 'number' && Number.isFinite(r.count)) {
    out.count = Math.max(SWING_MIN_COUNT, Math.min(SWING_MAX_COUNT, Math.round(r.count)))
  }
  out.color = pick(r.color, PLAYGROUND_COLORS, out.color)
  out.stiffness = cleanStiffness(r.stiffness)
  return out
}

export type SwingSeatRun = {
  angle: number // radians; 0 = hanging straight down, + = right, - = left; unbounded so 360° loops accumulate smoothly
  omega: number // rad/s
  rider: string | null // who sits fixed on this seat (`pid:local`)
  face: 1 | -1 // direction the seated rider faces
}

export type SwingRun = {
  seats: SwingSeatRun[]
}

export const newSwingSeatRun = (): SwingSeatRun => ({ angle: 0, omega: 0, rider: null, face: 1 })
export const newSwingRun = (count: number): SwingRun => ({
  seats: Array.from({ length: Math.max(SWING_MIN_COUNT, Math.min(SWING_MAX_COUNT, Math.round(count))) }, newSwingSeatRun),
})

export function resizeSwingRun(run: SwingRun, count: number) {
  const n = Math.max(SWING_MIN_COUNT, Math.min(SWING_MAX_COUNT, Math.round(count)))
  while (run.seats.length < n) run.seats.push(newSwingSeatRun())
  if (run.seats.length > n) run.seats.length = n
}

export type SwingGeometry = {
  barY: number
  barL: number
  barR: number
  rope: number
  seatHalf: number
  pivots: number[] // world X of each swing pivot along the top beam
}

export function swingGeometry(b: Box, count: number): SwingGeometry {
  const n = Math.max(SWING_MIN_COUNT, Math.min(SWING_MAX_COUNT, Math.round(count)))
  const barY = b.y + Math.max(16, Math.min(34, b.h * 0.085))
  const legInset = Math.min(46, b.w * 0.14)
  const barL = b.x + legInset
  const barR = b.x + b.w - legInset
  const span = Math.max(40, barR - barL)
  const rope = Math.max(68, (b.y + b.h - barY) * 0.64)
  const seatHalf = Math.max(20, Math.min(36, span / (n * 2.8)))
  const pivots: number[] = []
  if (n === 1) {
    pivots.push((barL + barR) / 2)
  } else {
    const pad = Math.min(54, Math.max(24, span * 0.16))
    const inner = Math.max(10, span - pad * 2)
    for (let i = 0; i < n; i++) pivots.push(barL + pad + (inner * i) / (n - 1))
  }
  return { barY, barL, barR, rope, seatHalf, pivots }
}

/** World coordinates of a swing seat's center, plank endpoints, seated character anchor and tangential velocity. */
export function swingSeatPose(pivotX: number, barY: number, rope: number, seatHalf: number, angle: number, omega = 0) {
  const sin = Math.sin(angle), cos = Math.cos(angle)
  const cx = pivotX + rope * sin
  const cy = barY + rope * cos
  // unit tangent along the seat plank (tilted slightly with the chain while upright; rotates fully when seated)
  const tilt = -angle
  const tx = Math.cos(tilt), ty = Math.sin(tilt)
  const ax = cx - seatHalf * tx, ay = cy - seatHalf * ty
  const bx = cx + seatHalf * tx, by = cy + seatHalf * ty
  // feet anchor slightly above the plank along the rope toward the pivot
  const footX = cx - sin * 3
  const footY = cy - cos * 3
  // tangential velocity of the seat in world px/s
  const vx = rope * cos * omega
  const vy = -rope * sin * omega
  return { cx, cy, ax, ay, bx, by, footX, footY, rot: tilt, vx, vy, upright: cos > 0.35 }
}

/** Whether a standing body is close enough to a swing seat to step on it or press Usar to sit. */
export function nearSwingSeat(cx: number, cy: number, seatHalf: number, body: { x: number; y: number }, extra = 22) {
  return Math.abs(body.x - cx) <= seatHalf + extra && body.y >= cy - 42 && body.y <= cy + 32
}

/** Whether a grounded body is currently standing on top of a swing seat. */
export function standingOnSwingSeat(cx: number, cy: number, seatHalf: number, body: { x: number; y: number; grounded: boolean }) {
  return body.grounded && Math.abs(body.x - cx) <= seatHalf + 10 && Math.abs(body.y - cy) <= 22
}

// Pendulum constants (tuned so pumping back-and-forth reaches full 360° loops in ~4 cycles,
// while holding a single direction never loops)
const SWING_GRAVITY = 1480 // px/s²
const SWING_PUMP_ACCEL = 5.4 // rad/s² base pumping acceleration at 20 kg
const SWING_MAX_OMEGA = 11.5 // rad/s (~1.8 loops/s)
const SWING_IDLE_DAMP = 0.58 // /s when nobody is seated

export type SwingWalker = {
  vx: number
  weight: number
  /** > 0 when landing from a Chocar super-fall onto this swing seat (drop height in px) */
  diveDropH?: number
  /** horizontal offset from the seat center (world px) */
  dx?: number
}
export type SwingStepInput = {
  pump?: number // -1 left, +1 right, 0 none (when seated)
  riderWeight?: number // kg (when seated)
  walkers?: readonly SwingWalker[] // characters standing on the seat without sitting
  stiffness?: number // 0..100% (default 50): higher = slower acceleration / more resistance
}

/** Advances one swing seat's pendulum physics by `dt` seconds. */
export function swingSeatStep(seat: SwingSeatRun, rope: number, dt: number, env: SwingStepInput = {}) {
  if (dt <= 0) return
  const L = Math.max(60, rope)
  // sub-step for numerical stability at high angular speeds (360° loops)
  const steps = Math.max(1, Math.min(4, Math.ceil(dt / 0.008)))
  const h = dt / steps

  const riderW = Math.max(2, env.riderWeight ?? 20)
  const massK = Math.pow(riderW / 20, 0.3)
  const stiff = Math.max(0, Math.min(1, (env.stiffness ?? PLAYGROUND_STIFFNESS_DEFAULT) / 100))
  // 0% -> 1.45x (loose/quick), 50% -> 0.90x (gradual), 100% -> 0.35x (very stiff/slow buildup to 360°)
  const driveMult = 1.45 - 1.1 * stiff
  const seatedDampBase = 0.08 + 0.14 * stiff
  const idleDamp = SWING_IDLE_DAMP * (0.7 + 0.75 * stiff)

  // Immediate pendulum impulse when a character lands a Chocar super-fall onto an unoccupied swing seat
  if (!seat.rider && env.walkers && env.walkers.length) {
    for (const w of env.walkers) {
      if (!w.diveDropH || w.diveDropH <= 0) continue
      const wk = Math.pow(Math.max(2, w.weight) / 20, 0.38)
      const dir = Math.abs(w.vx) > 20 ? Math.sign(w.vx)
        : w.dx && Math.abs(w.dx) > 4 ? Math.sign(w.dx)
        : Math.abs(seat.omega) > 0.1 ? Math.sign(seat.omega)
        : Math.abs(seat.angle) > 0.05 ? Math.sign(seat.angle)
        : 1
      const kick = Math.min(5.8, (1.5 + w.diveDropH / 140) * wk * Math.max(0.45, driveMult))
      seat.omega = Math.max(-SWING_MAX_OMEGA, Math.min(SWING_MAX_OMEGA, seat.omega + dir * kick))
    }
  }

  for (let s = 0; s < steps; s++) {
    const sin = Math.sin(seat.angle), cos = Math.cos(seat.angle)
    // gravity restoring acceleration
    let alpha = -(SWING_GRAVITY / L) * sin

    if (seat.rider) {
      const pump = Math.max(-1, Math.min(1, env.pump ?? 0))
      if (pump !== 0) {
        // Horizontal push projected onto the circular tangent: pumping in rhythm with the swing
        // adds energy; holding one direction continuously cancels out over a cycle and cannot loop.
        const proj = pump * cos
        const inPhase = proj * seat.omega > 0.05
        const kick = Math.abs(seat.omega) < 0.7 && cos > 0.7 ? 1.15 : inPhase ? 1.32 : 0.78
        alpha += (proj * SWING_PUMP_ACCEL * driveMult * kick) / massK
      }
      // Seated damping: heavier characters have more inertia and lose speed a bit more slowly
      const damp = seatedDampBase / Math.sqrt(massK)
      seat.omega += alpha * h
      seat.omega *= Math.exp(-damp * h)
    } else {
      // Standing without sitting: walking along X pushes the swing in the direction the character walks
      const walkers = env.walkers
      if (walkers && walkers.length) {
        for (const w of walkers) {
          if (Math.abs(w.vx) < 8) continue
          const wk = Math.pow(Math.max(2, w.weight) / 20, 0.4)
          // target sway in the walking direction, scaled by walking speed, weight and stiffness
          const push = Math.max(-1.6, Math.min(1.6, w.vx / 260)) * cos
          alpha += push * 4.4 * Math.max(0.4, driveMult) * wk
        }
      }
      seat.omega += alpha * h
      seat.omega *= Math.exp(-idleDamp * h)
    }

    if (seat.omega > SWING_MAX_OMEGA) seat.omega = SWING_MAX_OMEGA
    else if (seat.omega < -SWING_MAX_OMEGA) seat.omega = -SWING_MAX_OMEGA

    seat.angle += seat.omega * h
  }

  // Keep unbounded angle in a reasonable range while empty so it settles cleanly at 0
  if (!seat.rider) {
    const wrapped = Math.atan2(Math.sin(seat.angle), Math.cos(seat.angle))
    if (Math.abs(seat.omega) < 0.015 && Math.abs(wrapped) < 0.006 && !(env.walkers && env.walkers.length)) {
      seat.angle = 0
      seat.omega = 0
    } else if (Math.abs(seat.angle) > Math.PI * 6 && Math.abs(seat.omega) < 1.5) {
      seat.angle = wrapped
    }
  }
}

/** Launch velocity when jumping off a swing seat (tangential velocity + upward hop boost). */
export function swingJumpVelocity(rope: number, angle: number, omega: number) {
  const { vx, vy } = swingSeatPose(0, 0, rope, 20, angle, omega)
  // Add a modest upward hop along the character's upright/world up so jumping at rest still hops nicely
  return {
    vx: Math.max(-1300, Math.min(1300, vx * 1.15)),
    vy: Math.max(-1200, Math.min(900, vy * 1.15 - 320)),
  }
}

// ============================================================================
// 2. GANGORRA (Seesaw)
// ============================================================================

export type SeesawParams = {
  color: PlaygroundColor
  stiffness: number // 0..100% (default 50): higher = stiffer pivot / slower tilt
}

export const SEESAW_BOX = { w: 460, h: 150 } as const
export const SEESAW_MIN = { w: 220, h: 90 } as const

export const defaultSeesaw = (): SeesawParams => ({ color: 'classic', stiffness: PLAYGROUND_STIFFNESS_DEFAULT })
export function normalizeSeesaw(raw: unknown): SeesawParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out = defaultSeesaw()
  out.color = pick(r.color, PLAYGROUND_COLORS, out.color)
  out.stiffness = cleanStiffness(r.stiffness)
  return out
}

export type SeesawRun = {
  angle: number // radians; + = right side down, - = left side down
  omega: number // rad/s
}

// Starts gently resting tilted to the left like a real empty seesaw
export const newSeesawRun = (): SeesawRun => ({ angle: -0.22, omega: 0 })

export type SeesawGeometry = {
  px: number // pivot world X
  py: number // pivot world Y
  fulcrumH: number
  halfLen: number
  maxAngle: number
  bumperH: number
}

export function seesawGeometry(b: Box): SeesawGeometry {
  const px = b.x + b.w / 2
  const fulcrumH = Math.max(42, Math.min(86, b.h * 0.56))
  const py = b.y + b.h - fulcrumH
  const halfLen = b.w * 0.46
  const bumperH = Math.max(12, Math.min(20, fulcrumH * 0.22))
  const maxSin = Math.max(0.16, Math.min(0.42, (fulcrumH - bumperH) / Math.max(60, halfLen)))
  const maxAngle = Math.asin(maxSin)
  return { px, py, fulcrumH, halfLen, maxAngle, bumperH }
}

/** Plank endpoints (world coords) at the current angle. */
export function seesawPlank(g: SeesawGeometry, angle: number) {
  const c = Math.cos(angle), s = Math.sin(angle)
  return {
    ax: g.px - g.halfLen * c,
    ay: g.py - g.halfLen * s,
    bx: g.px + g.halfLen * c,
    by: g.py + g.halfLen * s,
  }
}

/** World Y of the plank surface at world X (null if outside the plank). */
export function seesawSurfaceY(g: SeesawGeometry, angle: number, x: number, pad = 12): number | null {
  const dx = x - g.px
  const reach = g.halfLen * Math.cos(angle)
  if (Math.abs(dx) > reach + pad) return null
  const clamped = Math.max(-reach, Math.min(reach, dx))
  return g.py + clamped * Math.tan(angle)
}

export type SeesawRider = {
  id: string
  dx: number // world x - pivot x
  weight: number // kg
  landVy?: number // > 0 when the character just landed from a fall onto the plank
  /** > 0 when landing with Chocar held (super-queda): drop height relative to the seesaw center (px) */
  diveDropH?: number
}

export type SeesawCatapult = {
  id: string
  vx: number
  vy: number
}

const SEESAW_BASE_INERTIA = 16
const SEESAW_TORQUE_GAIN = 2.75

/** Effective weight multiplier from a Chocar super-fall drop height (px above the seesaw center). */
export const seesawDiveWeightMult = (diveDropH: number) =>
  diveDropH > 0 ? 1.5 + Math.min(6.5, diveDropH / 110) : 1

/**
 * Advances seesaw physics by `dt`.
 * Empty seesaws stay tilted on whichever side they stopped (like a real seesaw — no auto-level spring).
 * Landing with Chocar (super-queda) multiplies effective weight proportionally to the drop height
 * relative to the center, acting through the plank's lever arm.
 * Returns any riders catapulted off the rising side by a heavy slam on the opposite side.
 */
export function seesawStep(run: SeesawRun, g: SeesawGeometry, dt: number, riders: readonly SeesawRider[], stiffness = PLAYGROUND_STIFFNESS_DEFAULT): SeesawCatapult[] {
  if (dt <= 0) return []
  const launched: SeesawCatapult[] = []
  const stiff = Math.max(0, Math.min(1, stiffness / 100))
  // Centered on 50% (1.0x default): 0% is loose/fast, 100% is stiff/slow
  const torqueMult = stiff <= 0.5 ? 1.6 - 1.2 * stiff : 1.0 - 1.3 * (stiff - 0.5)
  const impactMult = stiff <= 0.5 ? 1.4 - 0.8 * stiff : 1.0 - 1.1 * (stiff - 0.5)
  let torque = 0
  let inertia = SEESAW_BASE_INERTIA * (stiff <= 0.5 ? 0.75 + 0.5 * stiff : 1.0 + 1.0 * (stiff - 0.5))
  let impactImpulse = 0

  for (const r of riders) {
    const w = Math.max(0, r.weight)
    const arm = Math.max(-1, Math.min(1, r.dx / Math.max(40, g.halfLen)))
    const diveH = Math.max(0, r.diveDropH ?? 0)
    // Extra leverage boost when diving onto a raised side above the pivot
    const endLift = diveH > 0 ? Math.max(0, -r.dx * Math.tan(run.angle)) : 0
    const diveMult = diveH > 0 ? seesawDiveWeightMult(diveH + endLift) : 1
    const effW = w * diveMult
    torque += effW * arm
    inertia += w * arm * arm * 0.65
    if (diveH > 0) {
      impactImpulse += effW * arm * (1.1 + Math.min(2.6, (r.landVy ?? 420) / 420) * 1.15) * impactMult
    } else if (r.landVy && r.landVy > 140) {
      impactImpulse += w * arm * Math.min(2.4, r.landVy / 480) * 1.45 * impactMult
    }
  }

  if (impactImpulse !== 0) {
    run.omega += impactImpulse / inertia
  }

  const alpha = (torque * SEESAW_TORQUE_GAIN * torqueMult) / inertia
  run.omega += alpha * dt
  // Natural bearing friction; increases with stiffness, higher when empty so it settles cleanly where it stopped
  const damp = (riders.length > 0 ? 1.0 : 2.4) + (stiff <= 0.5 ? stiff * 2.2 : 1.1 + (stiff - 0.5) * 4.4)
  run.omega *= Math.exp(-damp * dt)
  run.omega = Math.max(-8.5, Math.min(8.5, run.omega))

  const peakOmega = run.omega
  const next = run.angle + run.omega * dt

  const checkCatapult = (hitOmega: number) => {
    if (Math.abs(hitOmega) < 1.9) return
    for (const r of riders) {
      // Rider must be on the rising side (dx opposite to angular velocity) and away from the center
      if (r.dx * hitOmega >= 0) continue
      const arm = Math.abs(r.dx) / Math.max(40, g.halfLen)
      if (arm < 0.32) continue
      // Lighter riders get launched higher; very heavy riders resist launch
      const weightEase = Math.max(0.45, Math.min(1.45, Math.pow(20 / Math.max(4, r.weight), 0.35)))
      const upSpeed = Math.abs(hitOmega * r.dx) * 1.25 * weightEase
      if (upSpeed < 240) continue
      launched.push({
        id: r.id,
        vx: -Math.sign(r.dx) * Math.min(260, upSpeed * 0.32),
        vy: -Math.min(860, upSpeed),
      })
    }
  }

  if (next >= g.maxAngle) {
    run.angle = g.maxAngle
    if (peakOmega > 0) {
      checkCatapult(peakOmega)
      run.omega = peakOmega > 0.45 ? -peakOmega * 0.14 : 0
    }
  } else if (next <= -g.maxAngle) {
    run.angle = -g.maxAngle
    if (peakOmega < 0) {
      checkCatapult(peakOmega)
      run.omega = peakOmega < -0.45 ? -peakOmega * 0.14 : 0
    }
  } else {
    run.angle = next
  }

  if (!riders.length && Math.abs(run.omega) < 0.01) run.omega = 0
  return launched
}

// ============================================================================
// 3. ESCORREGADOR (Slide)
// ============================================================================

export type SlideParams = {
  color: PlaygroundColor
  flip: boolean // false: stairs left, chute slides right; true: mirrored
}

export const SLIDE_BOX = { w: 440, h: 260 } as const
export const SLIDE_MIN = { w: 220, h: 130 } as const

export const defaultSlide = (): SlideParams => ({ color: 'classic', flip: false })
export function normalizeSlide(raw: unknown): SlideParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out = defaultSlide()
  out.color = pick(r.color, PLAYGROUND_COLORS, out.color)
  if (typeof r.flip === 'boolean') out.flip = r.flip
  return out
}

export type SlideGeometry = {
  stairs: [number, number][] // walkable stair ramp in local coords [0..w, 0..h]
  platform: [number, number][] // flat top platform
  chute: [number, number][] // curved slide chute (9 points = 8 segments)
  handrail: [number, number][] // stair handrail + top safety rail (two-sided walkable/hangable wire)
  stepLines: [number, number][][] // individual horizontal stair treads (one-way floors)
  walls: [number, number][][] // climbable stair stringer and support posts
  steps: { x1: number; x2: number; y: number }[] // visual stair treads
}

/** Local geometry of the Escorregador in box units `[0..w, 0..h]`. */
export function slideGeometry(w: number, h: number, flip: boolean): SlideGeometry {
  const mx = (nx: number) => (flip ? w * (1 - nx) : w * nx)
  const my = (ny: number) => h * ny

  const stairBotX = 0.05, stairTopX = 0.27, topY = 0.21
  const platEndX = 0.41
  const chuteEndX = 0.96
  // Keep stair and chute bottoms above `h - 4` (never clipped against groundY) and close enough to ground to step onto with Up
  const chuteEndY = Math.min(h - 10, Math.max(h * 0.94, h - 15))
  const stairBotY = Math.min(h * 0.94, h - 10)

  const stairs: [number, number][] = [[mx(stairBotX), stairBotY], [mx(stairTopX), my(topY)]]
  const platform: [number, number][] = [[mx(stairTopX), my(topY)], [mx(platEndX), my(topY)]]
  const handrail: [number, number][] = [
    [mx(stairBotX), my(0.82)],
    [mx(stairTopX), my(0.06)],
    [mx(platEndX), my(0.06)],
  ]
  const chute: [number, number][] = []
  const segs = 8
  for (let i = 0; i <= segs; i++) {
    const t = i / segs
    const nx = platEndX + (chuteEndX - platEndX) * t
    // Concave curve: drops briskly from the top, then levels smoothly near the bottom
    const y = my(topY) + (chuteEndY - my(topY)) * (1 - Math.pow(1 - t, 1.85))
    chute.push([mx(nx), y])
  }

  const steps: { x1: number; x2: number; y: number }[] = []
  const stepLines: [number, number][][] = []
  const nSteps = Math.max(4, Math.min(8, Math.round(h / 36)))
  for (let i = 1; i <= nSteps; i++) {
    const t = i / (nSteps + 1)
    const cx = stairBotX + (stairTopX - stairBotX) * t
    const y = stairBotY + (my(topY) - stairBotY) * t
    const a = mx(cx - 0.025), b = mx(cx + 0.025)
    const x1 = Math.min(a, b), x2 = Math.max(a, b)
    steps.push({ x1, x2, y })
    stepLines.push([[x1 - 4, y - 3], [x2 + 4, y - 3]])
  }

  // Climbable stair stringer + top platform support posts + front safety rail post
  const walls: [number, number][][] = [
    [[mx(stairBotX), stairBotY], [mx(stairTopX), my(topY)]],
    [[mx(0.28), my(0.22)], [mx(0.28), Math.max(my(0.22) + 8, h - 4)]],
    [[mx(0.40), my(0.22)], [mx(0.40), Math.max(my(0.22) + 8, h - 4)]],
    [[mx(platEndX), my(0.06)], [mx(platEndX), my(0.22)]],
  ]

  // Ensure monotonic X order for collider lines (left to right)
  const sortLine = (pts: [number, number][]) => (pts[0][0] <= pts[pts.length - 1][0] ? pts : [...pts].reverse())
  return {
    stairs: sortLine(stairs),
    platform: sortLine(platform),
    chute: sortLine(chute),
    handrail: sortLine(handrail),
    stepLines,
    walls,
    steps,
  }
}

/**
 * Checks if a grounded character is currently on the slide's chute.
 * Returns the downhill acceleration (`dir` +1 right / -1 left, `accel` px/s², `maxSpeed`), or null.
 */
export function slideChuteSlopeAt(b: Box, flip: boolean, body: { x: number; y: number; grounded: boolean; weight: number }) {
  if (!body.grounded) return null
  const g = slideGeometry(b.w, b.h, flip)
  const lx = body.x - b.x, ly = body.y - b.y
  const pts = g.chute
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i]
    const minX = Math.min(ax, bx), maxX = Math.max(ax, bx)
    if (lx < minX - 4 || lx > maxX + 4) continue
    const t = maxX === minX ? 0 : Math.max(0, Math.min(1, (lx - ax) / (bx - ax)))
    const sy = ay + (by - ay) * t
    if (Math.abs(ly - sy) > 20) continue
    const slope = Math.abs(by - ay) / Math.max(1, Math.abs(bx - ax))
    // Subtle weight influence: heavier characters gain a bit more glide speed on the chute
    const wBoost = 0.92 + 0.08 * Math.pow(Math.max(4, body.weight) / 20, 0.35)
    const dir: 1 | -1 = flip ? -1 : 1
    const accel = Math.max(240, Math.min(1100, 420 + slope * 620)) * wBoost
    return { dir, accel, maxSpeed: 760 * wBoost, slope }
  }
  return null
}

// ============================================================================
// 4. TREPA-TREPA (Monkey bars / Climbing frame)
// ============================================================================

export type MonkeyBarsStyle = 'bridge' | 'arch' | 'pyramid'
export const MONKEY_BARS_STYLES: Record<MonkeyBarsStyle, string> = {
  bridge: msg('Ponte reta'),
  arch: msg('Arco'),
  pyramid: msg('Escada em pirâmide'),
}

export type MonkeyBarsParams = {
  color: PlaygroundColor
  style: MonkeyBarsStyle
}

export const MONKEY_BOX = { w: 460, h: 270 } as const
export const MONKEY_MIN = { w: 200, h: 140 } as const

export const defaultMonkeyBars = (): MonkeyBarsParams => ({ color: 'classic', style: 'bridge' })
export function normalizeMonkeyBars(raw: unknown): MonkeyBarsParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out = defaultMonkeyBars()
  out.color = pick(r.color, PLAYGROUND_COLORS, out.color)
  out.style = pick(r.style, MONKEY_BARS_STYLES, out.style)
  return out
}

export type MonkeyBarsGeometry = {
  /** Two-sided bars (walk on top AND hang underneath via data-chicken-wire) */
  wires: [number, number][][]
  /** One-way step rungs (so even Pig can climb up the sides) */
  rungs: [number, number][][]
  /** Climbable vertical side poles (data-chicken-wall) */
  poles: [number, number][][]
  /** Decorative cross-bars along the top span (visual rungs spaced evenly) */
  topNodes: [number, number][]
}

export function monkeyBarsGeometry(w: number, h: number, style: MonkeyBarsStyle): MonkeyBarsGeometry {
  const wires: [number, number][][] = []
  const rungs: [number, number][][] = []
  const poles: [number, number][][] = []
  const topNodes: [number, number][] = []

  const addLadder = (x1: number, x2: number, yTop: number, yBot: number, steps: number) => {
    poles.push([[x1, yTop], [x1, yBot]])
    poles.push([[x2, yTop], [x2, yBot]])
    for (let i = 1; i <= steps; i++) {
      const y = yTop + ((yBot - yTop) * i) / (steps + 1)
      rungs.push([[x1, y], [x2, y]])
    }
  }

  if (style === 'bridge') {
    const topY = h * 0.10, botY = h * 0.99
    const lw = Math.max(26, Math.min(48, w * 0.10))
    const l1 = w * 0.04, l2 = l1 + lw
    const r2 = w * 0.96, r1 = r2 - lw
    const steps = Math.max(3, Math.min(6, Math.round(h / 58)))
    addLadder(l1, l2, topY, botY, steps)
    addLadder(r1, r2, topY, botY, steps)
    // Main top horizontal monkey-bar span
    wires.push([[l1, topY], [r2, topY]])
    // Secondary mid bar for extra vertical play
    wires.push([[w * 0.25, h * 0.52], [w * 0.75, h * 0.52]])
    // Visual evenly-spaced overhead bars
    const nBars = Math.max(5, Math.min(12, Math.round((r1 - l2) / 36)))
    for (let i = 0; i <= nBars; i++) {
      topNodes.push([l2 + ((r1 - l2) * i) / nBars, topY])
    }
  } else if (style === 'arch') {
    const sideY = h * 0.36, peakY = h * 0.08, botY = h * 0.99
    const lw = Math.max(24, Math.min(44, w * 0.095))
    const l1 = w * 0.04, l2 = l1 + lw
    const r2 = w * 0.96, r1 = r2 - lw
    const steps = Math.max(2, Math.min(5, Math.round((botY - sideY) / 52)))
    addLadder(l1, l2, sideY, botY, steps)
    addLadder(r1, r2, sideY, botY, steps)
    // Smooth arch curve across the top
    const arch: [number, number][] = []
    const segs = 8
    for (let i = 0; i <= segs; i++) {
      const t = i / segs
      const x = l1 + (r2 - l1) * t
      const u = t * 2 - 1 // -1..1
      const y = peakY + (sideY - peakY) * (u * u)
      arch.push([x, y])
      topNodes.push([x, y])
    }
    wires.push(arch)
    // Low inner cross-bar
    wires.push([[w * 0.24, h * 0.58], [w * 0.76, h * 0.58]])
  } else {
    // pyramid: 3 stepped horizontal monkey-bar tiers connected by vertical poles and step rungs
    const botY = h * 0.99
    const tiers = [
      { l: w * 0.06, r: w * 0.94, y: h * 0.62 },
      { l: w * 0.20, r: w * 0.80, y: h * 0.36 },
      { l: w * 0.34, r: w * 0.66, y: h * 0.10 },
    ]
    for (const t of tiers) {
      wires.push([[t.l, t.y], [t.r, t.y]])
      poles.push([[t.l, t.y], [t.l, botY]])
      poles.push([[t.r, t.y], [t.r, botY]])
    }
    // Side rungs linking bottom -> tier 0 -> tier 1 -> tier 2
    rungs.push([[w * 0.06, h * 0.80], [w * 0.20, h * 0.80]])
    rungs.push([[w * 0.80, h * 0.80], [w * 0.94, h * 0.80]])
    rungs.push([[w * 0.12, h * 0.49], [w * 0.24, h * 0.49]])
    rungs.push([[w * 0.76, h * 0.49], [w * 0.88, h * 0.49]])
    rungs.push([[w * 0.26, h * 0.23], [w * 0.38, h * 0.23]])
    rungs.push([[w * 0.62, h * 0.23], [w * 0.74, h * 0.23]])
    // Top bar nodes on each tier
    for (const t of tiers) {
      const n = Math.max(3, Math.round((t.r - t.l) / 42))
      for (let i = 0; i <= n; i++) topNodes.push([t.l + ((t.r - t.l) * i) / n, t.y])
    }
  }

  return { wires, rungs, poles, topNodes }
}

/** Formats polyline(s) for `data-chicken-line` / `data-chicken-walls` attributes (box-local px). */
export const formatColliderLines = (lines: [number, number][][]) =>
  lines.map(line => line.map(([x, y]) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`).join(' ')).join('|')
