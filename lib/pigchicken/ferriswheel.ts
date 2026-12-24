// Giant Fairground Ferris Wheel (Roda-gigante) — inspired by the Edinburgh Big Wheel & classic European Riesenrad.
//
// Pure: parameters, normalization, A-frame truss & rim geometry, damped pendulum gondola sway,
// boarding/cruise/parking automatic cycle, continuous spin mode, full manual directional pilot controls
// (2D tangential W/A/S/D torque around the wheel, Shift boost, direction reversal with configurable abruptness),
// rider influence, jump/dismount launch velocities, and scenic camera targets.
// Runtime state and online sync live in playground-store.ts, frame loop in components/pigchicken/playground-play.ts,
// and canvas rendering in components/pigchicken/draw/ferriswheel.ts.
import { msg } from '../i18n'
import type { Box } from './playground'

export type FerrisMode = 'auto' | 'always' | 'manual'
export const FERRIS_MODES: Record<FerrisMode, string> = {
  auto: msg('Automático ao embarcar'),
  always: msg('Sempre rodando'),
  manual: msg('Manual'),
}

export type FerrisTheme = 'edinburgh' | 'royal' | 'classic'
export const FERRIS_THEMES: Record<FerrisTheme, string> = {
  edinburgh: msg('Natal de Edimburgo'),
  royal: msg('Noite Real'),
  classic: msg('Clássico Parque'),
}

export type FerrisPalette = {
  steel: string
  steelDark: string
  steelLight: string
  hub: string
  hubDark: string
  trim: string
  deck: string
  deckDark: string
  bulbA: string
  bulbB: string
  star: string
  cabins: readonly { body: string; dark: string; roof: string; trim: string }[]
}

export const FERRIS_PALETTES: Record<FerrisTheme, FerrisPalette> = {
  edinburgh: {
    steel: '#f3efe6', steelDark: '#9e978a', steelLight: '#ffffff',
    hub: '#a81c28', hubDark: '#690f18', trim: '#f2c14e',
    deck: '#5c3a24', deckDark: '#382112',
    bulbA: '#ffe599', bulbB: '#ffbe4f', star: '#fff0a6',
    cabins: [
      { body: '#b92230', dark: '#75121c', roof: '#8f1622', trim: '#f5cb5c' },
      { body: '#1f6a4a', dark: '#11402c', roof: '#165239', trim: '#f5cb5c' },
    ],
  },
  royal: {
    steel: '#dce6f5', steelDark: '#7589a6', steelLight: '#f6faff',
    hub: '#19376d', hubDark: '#0d2044', trim: '#f5cb5c',
    deck: '#3b4252', deckDark: '#232833',
    bulbA: '#fff0b3', bulbB: '#89d4ff', star: '#fff2b2',
    cabins: [
      { body: '#244b8f', dark: '#132a54', roof: '#19376d', trim: '#f5cb5c' },
      { body: '#4c3880', dark: '#2c1e50', roof: '#3b2966', trim: '#e5e9f2' },
    ],
  },
  classic: {
    steel: '#f6f2e9', steelDark: '#9e9686', steelLight: '#ffffff',
    hub: '#d6453a', hubDark: '#8f251e', trim: '#f5c231',
    deck: '#7c4f2b', deckDark: '#4d2f18',
    bulbA: '#ffe57f', bulbB: '#ff7066', star: '#ffe57f',
    cabins: [
      { body: '#d6453a', dark: '#8f251e', roof: '#b53228', trim: '#f5c231' },
      { body: '#2d74c4', dark: '#1a4980', roof: '#215ba0', trim: '#f5c231' },
      { body: '#2b9348', dark: '#195e2d', roof: '#207538', trim: '#ffe57f' },
      { body: '#e09f3e', dark: '#9e6819', roof: '#c48326', trim: '#fff3c4' },
    ],
  },
}

export type FerrisParams = {
  mode: FerrisMode
  cabins: number // 6..20 double-seat gondolas (12..40 seats), default 12
  spinSpeed: number // deg/s base cruise speed (6..120, default 24)
  turns: number // full revolutions per auto cycle (1..6, default 2)
  boardDelay: number // s waiting for more riders after 1st boards (0..15, default 3)
  riderInfluence: number // 0..100% boost/brake exerted by each rider in auto modes (default 15)
  manualResponse: number // 10..200% accel/brake/inversion responsiveness in manual mode (default 100)
  cabinSwing: number // 0..100% gondola pendulum sway liveliness (default 50)
  cameraZoomOut: number // 0..70% zoom-out near top of the wheel (default 24)
  cameraFollowCabin: number // 0..100% horizontal camera follow of rider's cabin (default 45)
  cameraLookDown: number // 0..300 px downward panoramic framing at the peak (default 90)
  cameraSmooth: number // 0.2..4.0 s smoothing time constant for ride camera effects (default 1.2)
  flipOnTurn: boolean // invert rider facing side on turns (default false)
  theme: FerrisTheme
}

export type FerrisNumber =
  | 'cabins' | 'spinSpeed' | 'turns' | 'boardDelay'
  | 'riderInfluence' | 'manualResponse' | 'cabinSwing'
  | 'cameraZoomOut' | 'cameraFollowCabin' | 'cameraLookDown' | 'cameraSmooth'

export const FERRIS_BOX = { w: 1100, h: 1260 } as const
export const FERRIS_MIN = { w: 420, h: 480 } as const

export const FERRIS_DEFAULTS: FerrisParams = {
  mode: 'auto',
  cabins: 12,
  spinSpeed: 24,
  turns: 2,
  boardDelay: 3,
  riderInfluence: 15,
  manualResponse: 100,
  cabinSwing: 50,
  cameraZoomOut: 24,
  cameraFollowCabin: 45,
  cameraLookDown: 90,
  cameraSmooth: 1.2,
  flipOnTurn: false,
  theme: 'edinburgh',
}

export const FERRIS_RANGES: Record<FerrisNumber, { min: number; max: number; step: number }> = {
  cabins: { min: 6, max: 20, step: 1 },
  spinSpeed: { min: 6, max: 120, step: 2 },
  turns: { min: 1, max: 6, step: 1 },
  boardDelay: { min: 0, max: 15, step: 0.5 },
  riderInfluence: { min: 0, max: 100, step: 5 },
  manualResponse: { min: 10, max: 200, step: 5 },
  cabinSwing: { min: 0, max: 100, step: 5 },
  cameraZoomOut: { min: 0, max: 70, step: 2 },
  cameraFollowCabin: { min: 0, max: 100, step: 5 },
  cameraLookDown: { min: 0, max: 300, step: 10 },
  cameraSmooth: { min: 0.2, max: 4.0, step: 0.1 },
}

const snap = (v: number, r: { min: number; max: number; step: number }) =>
  Math.round(Math.max(r.min, Math.min(r.max, Math.round(v / r.step) * r.step)) * 1000) / 1000

const pick = <K extends string>(v: unknown, of: Record<K, string>, fallback: K): K =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(of, v) ? (v as K) : fallback

export const defaultFerris = (): FerrisParams => ({ ...FERRIS_DEFAULTS })

export function normalizeFerris(raw: unknown): FerrisParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out = defaultFerris()
  for (const k of Object.keys(FERRIS_RANGES) as FerrisNumber[]) {
    const v = r[k]
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = snap(v, FERRIS_RANGES[k])
  }
  out.mode = pick(r.mode, FERRIS_MODES, out.mode)
  out.theme = pick(r.theme, FERRIS_THEMES, out.theme)
  if (typeof r.flipOnTurn === 'boolean') out.flipOnTurn = r.flipOnTurn
  return out
}

// ---------- geometry & gondola projection ----------

const TAU = Math.PI * 2
const DEG = Math.PI / 180

/** Boarding interaction radius around each Ferris wheel cabin (world px). */
export const FERRIS_BOARD_R = 64

export type FerrisGeometry = {
  cx: number // wheel center world X
  botY: number // ground world Y
  topY: number // box top world Y
  deckY: number // raised boarding station floor world Y
  deckH: number
  deckHalfW: number
  stairOuterW: number
  hubY: number // central axle world Y
  hubR: number // central hub medallion radius
  wheelR: number // outer rim radius where cabins hang
  innerR: number // inner structural truss ring radius
  legSpread: number // half-span of A-frame legs at the ground
  cabinW: number // gondola width
  cabinH: number // gondola height from pivot pin to cabin floor
  hangLen: number // distance from pivot pin to seat bench floor
}

export function ferrisGeometry(b: Box): FerrisGeometry {
  const cx = b.x + b.w / 2
  const botY = b.y + b.h
  const topY = b.y
  const deckH = Math.max(30, Math.min(50, b.h * 0.042))
  const deckY = botY - deckH
  const minDim = Math.min(b.w, b.h)
  const cabinW = Math.max(48, Math.min(68, minDim * 0.062))
  const cabinH = Math.max(46, Math.min(68, minDim * 0.064))
  const hangLen = cabinH * 0.78
  const maxRByW = b.w * 0.43 - cabinW * 0.35
  const maxRByH = (deckY - topY - cabinH - 32) / 2
  const wheelR = Math.max(110, Math.min(maxRByW, maxRByH))
  const innerR = wheelR * 0.86
  const hubY = deckY - 8 - cabinH - wheelR
  const hubR = Math.max(22, Math.min(54, wheelR * 0.115))
  const legSpread = Math.min(b.w * 0.44, wheelR * 0.74)
  const deckHalfW = Math.max(92, Math.min(legSpread * 0.62, 210))
  const stairOuterW = deckHalfW + Math.max(36, Math.min(64, b.w * 0.062))
  return { cx, botY, topY, deckY, deckH, deckHalfW, stairOuterW, hubY, hubR, wheelR, innerR, legSpread, cabinW, cabinH, hangLen }
}

/** Static box-local colliders: boarding deck, side stairs, hub ledge, and climbable A-frame support legs. */
export function ferrisColliders(w: number, h: number): { floors: [number, number][][]; walls: [number, number][][] } {
  const g = ferrisGeometry({ x: 0, y: 0, w, h })
  const stairBotY = Math.min(h - 10, h * 0.992)
  const legBotY = Math.min(h - 10, h * 0.992)
  const floors: [number, number][][] = [
    [[g.cx - g.stairOuterW, stairBotY], [g.cx - g.deckHalfW, g.deckY]],
    [[g.cx - g.deckHalfW, g.deckY], [g.cx + g.deckHalfW, g.deckY]],
    [[g.cx + g.deckHalfW, g.deckY], [g.cx + g.stairOuterW, stairBotY]],
    // Walkable ledge on top of the central axle hub
    [[g.cx - g.hubR * 0.9, g.hubY - g.hubR * 0.85], [g.cx + g.hubR * 0.9, g.hubY - g.hubR * 0.85]],
  ]
  const walls: [number, number][][] = [
    // Climbable A-frame support legs from ground to central axle
    [[g.cx - g.legSpread * 0.92, legBotY], [g.cx - g.hubR * 0.35, g.hubY]],
    [[g.cx + g.legSpread * 0.92, legBotY], [g.cx + g.hubR * 0.35, g.hubY]],
  ]
  return { floors, walls }
}

export type FerrisCabinPose = {
  cabinIndex: number
  theta: number // wheel azimuth (rad); +PI/2 = bottom boarding station, -PI/2 = peak
  pinX: number // pivot pin on outer wheel rim (world X)
  pinY: number // pivot pin on outer wheel rim (world Y)
  cabinX: number // cabin bench center world X
  cabinY: number // cabin bench center world Y
  rock: number // gondola pendulum tilt (rad)
  vx: number // cabin world horizontal velocity px/s
  vy: number // cabin world vertical velocity px/s
  /** Height fraction [0..1] where 0 = bottom station and 1 = peak of the wheel */
  heightFrac: number
  /** Side-by-side double seat anchors (world feet) */
  slots: [
    { x: number; y: number; face: 1 | -1 },
    { x: number; y: number; face: 1 | -1 },
  ]
}

/** Computes exact pose of gondola `cabinIndex` (0..cabins-1). Cabin 0 rests at the bottom station when `spin = 0`. */
export function ferrisCabinPose(
  g: FerrisGeometry,
  cabins: number,
  cabinIndex: number,
  spin: number,
  omega: number,
  rock = 0,
  rockVel = 0,
  flipOnTurn = false,
  defaultFace: 1 | -1 = 1,
): FerrisCabinPose {
  const theta = spin + (cabinIndex / Math.max(1, cabins)) * TAU + Math.PI / 2
  const c = Math.cos(theta), s = Math.sin(theta)
  const pinX = g.cx + g.wheelR * c
  const pinY = g.hubY + g.wheelR * s

  // Exact Canvas rotate(rock) around (pinX, pinY):
  // local (lx, ly) -> world (pinX + lx*cosR - ly*sinR, pinY + lx*sinR + ly*cosR)
  const cosR = Math.cos(rock), sinR = Math.sin(rock)
  const hang = g.hangLen
  const cabinX = pinX - hang * sinR
  const cabinY = pinY + hang * cosR

  // Tangential wheel velocity + pendulum swing velocity
  const vx = -g.wheelR * s * omega - hang * cosR * rockVel
  const vy = g.wheelR * c * omega - hang * sinR * rockVel

  const heightFrac = Math.max(0, Math.min(1, (1 - s) * 0.5))
  const sep = Math.min(16, g.cabinW * 0.26)
  const seatLy = hang - 3
  const face: 1 | -1 = flipOnTurn
    ? (Math.abs(vx) > 15 ? (vx >= 0 ? 1 : -1) : (c >= 0 ? -1 : 1))
    : defaultFace

  return {
    cabinIndex,
    theta,
    pinX,
    pinY,
    cabinX,
    cabinY,
    rock,
    vx,
    vy,
    heightFrac,
    slots: [
      { x: pinX - sep * cosR - seatLy * sinR, y: pinY - sep * sinR + seatLy * cosR, face },
      { x: pinX + sep * cosR - seatLy * sinR, y: pinY + sep * sinR + seatLy * cosR, face },
    ],
  }
}

/** Launch velocity when pressing Pular from a Ferris wheel cabin (strong tangential fling + upward hop). */
export function ferrisJumpVelocity(pose: FerrisCabinPose) {
  return {
    vx: Math.max(-1450, Math.min(1450, pose.vx * 1.25)),
    vy: Math.max(-1200, Math.min(850, pose.vy * 1.05 - 380)),
  }
}

/** Gentler launch velocity when pressing Usar (E) from a Ferris wheel cabin (preserves momentum, softer than Pular). */
export function ferrisDismountVelocity(pose: FerrisCabinPose) {
  return {
    vx: Math.max(-1000, Math.min(1000, pose.vx * 0.72)),
    vy: Math.max(-750, Math.min(600, pose.vy * 0.65 - 165)),
  }
}

// ---------- runtime state & physics ----------

export type FerrisPhase = 'idle' | 'boarding' | 'turning' | 'stopping' | 'manual'
export const FERRIS_PHASES: readonly FerrisPhase[] = ['idle', 'boarding', 'turning', 'stopping', 'manual']

export type FerrisRun = {
  phase: FerrisPhase
  spin: number // radians
  omega: number // rad/s (signed)
  traveled: number // radians covered in current auto cycle
  timer: number // s remaining in boarding / cooldown
  cooldown: number // s pause at station before auto-restarting if riders stay seated
  rock: number[] // per-cabin pendulum angle (rad)
  rockVel: number[] // per-cabin pendulum angular velocity (rad/s)
  riders: (string | null)[] // length = cabins * 2; index = cabinIdx * 2 + slot (0 | 1)
  pilot: string | null // commander in manual mode (first seated rider; auto-reassigned on exit)
}

export const newFerrisRun = (p: FerrisParams): FerrisRun => ({
  phase: p.mode === 'manual' ? 'manual' : p.mode === 'always' ? 'turning' : 'idle',
  spin: 0,
  omega: 0,
  traveled: 0,
  timer: 0,
  cooldown: 0,
  rock: Array.from({ length: p.cabins }, () => 0),
  rockVel: Array.from({ length: p.cabins }, () => 0),
  riders: Array.from({ length: p.cabins * 2 }, () => null),
  pilot: null,
})

export function resizeFerrisRun(run: FerrisRun, cabins: number) {
  const n = Math.max(6, Math.min(20, Math.round(cabins)))
  while (run.rock.length < n) run.rock.push(0)
  while (run.rockVel.length < n) run.rockVel.push(0)
  if (run.rock.length > n) run.rock.length = n
  if (run.rockVel.length > n) run.rockVel.length = n
  const seats = n * 2
  while (run.riders.length < seats) run.riders.push(null)
  if (run.riders.length > seats) run.riders.length = seats
  if (run.pilot && !run.riders.includes(run.pilot)) {
    run.pilot = run.riders.find(Boolean) ?? null
  }
}

export type FerrisRiderInput = {
  steer: number // -1 left, +1 right, 0 none
  climb: number // -1 down, +1 up, 0 none
  boost: boolean // Shift / Correr held
}

const toward = (v: number, to: number, step: number) =>
  v < to ? Math.min(to, v + step) : Math.max(to, v - step)

/**
 * Advances one Ferris wheel by `dt` seconds.
 * - `auto`: idle -> boarding countdown -> turning for `turns` full revolutions -> stopping cleanly at station -> idle
 * - `always`: continuous smooth rotation (with riderInfluence)
 * - `manual`: pilot drives the wheel in any direction via 2D tangential input (Left/Right/Up/Down aligned with the
 *   pilot's cabin position on the wheel) + Shift boost (2.0×), scaled by `manualResponse`.
 */
export function ferrisStep(
  run: FerrisRun,
  p: FerrisParams,
  g: FerrisGeometry,
  dt: number,
  inputs: ReadonlyMap<string, FerrisRiderInput> = new Map(),
) {
  if (dt <= 0) return
  resizeFerrisRun(run, p.cabins)

  const seated = run.riders.filter((r): r is string => r !== null)
  const hasRiders = seated.length > 0
  if (run.pilot && !seated.includes(run.pilot)) run.pilot = seated[0] ?? null
  if (!run.pilot && hasRiders) run.pilot = seated[0]

  const baseOmega = p.spinSpeed * DEG // rad/s
  const prevOmega = run.omega

  // 2D tangential projection of (steer, climb) at a rider's current cabin angle `theta`:
  // Screen velocity of cabin is (-R*sin(theta)*omega, +R*cos(theta)*omega), while climb=+1 is screen Up (-Y).
  // Pushing screen-right (+1) pushes positive omega on top (-sin > 0) and negative omega on bottom (-sin < 0).
  // Pushing screen-up (+1) pushes positive omega on left (-cos > 0) and negative omega on right (-cos < 0).
  const seatTorque = (seatIdx: number, inp: FerrisRiderInput) => {
    const cabinIdx = Math.floor(seatIdx / 2)
    const theta = run.spin + (cabinIdx / Math.max(1, p.cabins)) * TAU + Math.PI / 2
    const proj = inp.steer * -Math.sin(theta) + inp.climb * -Math.cos(theta)
    return Math.max(-1, Math.min(1, proj * 1.35))
  }

  // Aggregate rider influence in automatic modes
  let netInf = 0
  if (p.mode !== 'manual' && p.riderInfluence > 0 && hasRiders) {
    const per = p.riderInfluence / 100
    for (let idx = 0; idx < run.riders.length; idx++) {
      const who = run.riders[idx]
      if (!who) continue
      const inp = inputs.get(who)
      if (!inp) continue
      const hasDir = inp.steer !== 0 || inp.climb !== 0
      const aligned = hasDir ? seatTorque(idx, inp) : (inp.boost ? 1 : 0)
      const boostMul = inp.boost && aligned > 0 ? 1.45 : 1
      netInf += aligned * per * boostMul
    }
    netInf = Math.max(-0.7, Math.min(1.0, netInf))
  }
  const autoTargetOmega = baseOmega * Math.max(0.2, 1 + netInf)

  if (p.mode === 'manual') {
    run.phase = 'manual'
    const pilotIdx = run.pilot ? run.riders.indexOf(run.pilot) : -1
    const pilotIn = run.pilot ? inputs.get(run.pilot) : undefined
    const resp = Math.max(0.1, Math.min(2.0, p.manualResponse / 100))
    const boost = !!pilotIn?.boost
    const maxOmega = baseOmega * (boost ? 2.0 : 1.0)

    if (hasRiders && pilotIn && pilotIdx >= 0 && (pilotIn.steer !== 0 || pilotIn.climb !== 0)) {
      const eff = seatTorque(pilotIdx, pilotIn)
      if (Math.abs(eff) > 0.08) {
        const want = Math.sign(eff) * maxOmega
        const reversing = run.omega * eff < -0.02
        const rate = (reversing ? 2.2 : 1.15) * resp * (boost ? 1.4 : 1) * Math.max(0.35, Math.abs(eff)) * Math.max(0.6, baseOmega)
        run.omega = toward(run.omega, want, rate * dt)
      }
    } else if (hasRiders && pilotIn?.boost && Math.abs(run.omega) > 0.05) {
      // Holding Shift alone boosts in the current spin direction
      const want = Math.sign(run.omega) * maxOmega
      run.omega = toward(run.omega, want, 1.0 * resp * Math.max(0.6, baseOmega) * dt)
    } else {
      // Gentle rotational inertia drag when controls are released
      const drag = 0.24 * Math.sqrt(resp) * Math.max(0.5, baseOmega)
      run.omega = toward(run.omega, 0, drag * dt)
    }
  } else {
    if (run.phase === 'manual') run.phase = p.mode === 'always' ? 'turning' : (Math.abs(run.omega) > 0.05 ? 'stopping' : 'idle')
    if (run.cooldown > 0) run.cooldown = Math.max(0, run.cooldown - dt)

    if (run.phase === 'idle') {
      run.omega = toward(run.omega, 0, Math.max(0.5, baseOmega * 1.2) * dt)
      run.traveled = 0
      if (p.mode === 'always') {
        run.phase = 'turning'
      } else if (hasRiders && run.cooldown <= 0) {
        if (p.boardDelay <= 0) { run.phase = 'turning'; run.traveled = 0 }
        else { run.phase = 'boarding'; run.timer = p.boardDelay }
      }
    } else if (run.phase === 'boarding') {
      run.omega = toward(run.omega, 0, Math.max(0.5, baseOmega * 1.2) * dt)
      if (p.mode === 'auto' && !hasRiders) {
        run.phase = 'idle'; run.timer = 0
      } else {
        run.timer = Math.min(run.timer, p.boardDelay) - dt
        if (run.timer <= 0) { run.timer = 0; run.traveled = 0; run.phase = 'turning' }
      }
    } else if (run.phase === 'turning') {
      run.omega = toward(run.omega, autoTargetOmega, Math.max(0.25, baseOmega * 0.55) * dt)
      if (p.mode === 'auto') {
        run.traveled += Math.abs(run.omega) * dt
        const goalRad = p.turns * TAU
        if (run.traveled >= goalRad - Math.min(0.65, baseOmega * 0.7)) {
          run.phase = 'stopping'
        }
      }
    } else if (run.phase === 'stopping') {
      if (p.mode === 'always') {
        run.phase = 'turning'
      } else {
        // Ease down until the next gondola aligns cleanly with the bottom boarding station
        const stepAngle = TAU / Math.max(1, p.cabins)
        const rem = stepAngle - (((run.spin % stepAngle) + stepAngle) % stepAngle)
        const dist = rem < 0.015 ? 0 : rem
        const wantOmega = dist > 0.015 ? Math.min(baseOmega * 0.55, Math.max(0.08, dist * 1.15)) : 0
        run.omega = toward(run.omega, wantOmega, Math.max(0.35, baseOmega * 0.85) * dt)
        if (dist <= Math.abs(run.omega) * dt + 0.015) {
          run.spin += rem < stepAngle * 0.99 ? rem : 0
          run.omega = 0
          run.traveled = 0
          run.phase = 'idle'
          run.cooldown = 3
        }
      }
    }
  }

  run.spin += run.omega * dt
  if (Math.abs(run.spin) > TAU * 1000) run.spin %= TAU

  // Update each gondola's damped pendulum sway (driven by wheel angular accel, centrifugal kick & rider wiggle)
  const alpha = (run.omega - prevOmega) / dt
  const swingScale = Math.max(0, Math.min(1, p.cabinSwing / 100))
  const gEff = 280 / Math.max(32, g.hangLen) // natural pendulum frequency^2
  for (let i = 0; i < p.cabins; i++) {
    if (swingScale <= 0.001) {
      run.rock[i] = 0; run.rockVel[i] = 0
      continue
    }
    const theta = run.spin + (i / Math.max(1, p.cabins)) * TAU + Math.PI / 2
    // Inertial tangential + centripetal horizontal acceleration at the rim pin shakes the hanging cabin
    const axPin = (-g.wheelR * Math.sin(theta) * alpha - g.wheelR * Math.cos(theta) * run.omega * run.omega)
    let drive = (axPin / Math.max(90, g.hangLen * 11)) * swingScale
    // Seated riders nudging Left/Right gently rock their own gondola!
    for (const slot of [0, 1]) {
      const who = run.riders[i * 2 + slot]
      if (!who) continue
      const inp = inputs.get(who)
      if (inp && inp.steer !== 0) drive += inp.steer * 1.65 * swingScale
    }
    const rockAlpha = -gEff * Math.sin(run.rock[i]) + drive
    run.rockVel[i] += rockAlpha * dt
    run.rockVel[i] *= Math.exp(-dt * (2.6 - swingScale * 0.9))
    run.rock[i] = Math.max(-0.68, Math.min(0.68, run.rock[i] + run.rockVel[i] * dt))
    if (Math.abs(run.rock[i]) < 0.001 && Math.abs(run.rockVel[i]) < 0.002 && Math.abs(drive) < 0.01) {
      run.rock[i] = 0; run.rockVel[i] = 0
    }
  }
}

/** Computes scenic camera effect targets for a rider currently seated in a Ferris wheel cabin. */
export function ferrisCameraTarget(
  p: FerrisParams,
  g: FerrisGeometry,
  pose: FerrisCabinPose,
) {
  const hFrac = pose.heightFrac
  const zoomMult = 1 - (p.cameraZoomOut / 100) * hFrac
  const focusX = g.cx + (pose.cabinX - g.cx) * (p.cameraFollowCabin / 100)
  const lookDown = p.cameraLookDown * hFrac
  return { zoomMult, focusX, lookDown, smooth: p.cameraSmooth }
}
