// Around the World Star Flyer — replica of the Edinburgh Christmas Market giant rotating swing tower.
//
// Pure: parameters, normalization, 2.5D conical-pendulum projection for double seats (4..12 pairs = 8..24 seats),
// boarding/ascent/cruise/descent cycle, automatic rider influence, full manual pilot controls (climb, spin,
// Shift boost, direction reversal with configurable abruptness) and configurable camera effects.
// Runtime state and online sync live in playground-store.ts, frame loop in components/pigchicken/playground-play.ts,
// and canvas rendering in components/pigchicken/draw/starflyer.ts.
import { msg } from '../i18n'
import type { Box } from './playground'

export type StarFlyerMode = 'auto' | 'always' | 'manual'
export const STARFLYER_MODES: Record<StarFlyerMode, string> = {
  auto: msg('Automático ao embarcar'),
  always: msg('Sempre rodando'),
  manual: msg('Manual'),
}

export type StarFlyerTheme = 'edinburgh' | 'royal' | 'classic'
export const STARFLYER_THEMES: Record<StarFlyerTheme, string> = {
  edinburgh: msg('Natal de Edimburgo'),
  royal: msg('Noite Real'),
  classic: msg('Clássico Parque'),
}

export type StarFlyerPalette = {
  tower: string
  towerDark: string
  towerLight: string
  crown: string
  crownDark: string
  crownTrim: string
  seat: string
  seatDark: string
  seatTrim: string
  deck: string
  deckDark: string
  bulbA: string
  bulbB: string
  star: string
}

export const STARFLYER_PALETTES: Record<StarFlyerTheme, StarFlyerPalette> = {
  edinburgh: {
    tower: '#f3efe6', towerDark: '#a9a295', towerLight: '#ffffff',
    crown: '#a81c28', crownDark: '#690f18', crownTrim: '#f2c14e',
    seat: '#b92230', seatDark: '#75121c', seatTrim: '#f5cb5c',
    deck: '#5c3a24', deckDark: '#382112',
    bulbA: '#ffe599', bulbB: '#ffbe4f', star: '#fff0a6',
  },
  royal: {
    tower: '#dce6f5', towerDark: '#7c90ad', towerLight: '#f6faff',
    crown: '#19376d', crownDark: '#0d2044', crownTrim: '#f5cb5c',
    seat: '#244b8f', seatDark: '#132a54', seatTrim: '#e5e9f2',
    deck: '#3b4252', deckDark: '#232833',
    bulbA: '#fff0b3', bulbB: '#89d4ff', star: '#fff2b2',
  },
  classic: {
    tower: '#f6f2e9', towerDark: '#a69e8e', towerLight: '#ffffff',
    crown: '#d6453a', crownDark: '#8f251e', crownTrim: '#f5c231',
    seat: '#2d74c4', seatDark: '#1a4980', seatTrim: '#f5c231',
    deck: '#7c4f2b', deckDark: '#4d2f18',
    bulbA: '#ffe57f', bulbB: '#ff7066', star: '#ffe57f',
  },
}

export type StarFlyerParams = {
  mode: StarFlyerMode
  pairs: number // 4..12 double-chair pairs (8..24 seats), default 8
  chainLength: number // 60..500 px suspension chain length (default 240)
  spinSpeed: number // deg/s base cruise speed (30..220, default 110)
  climbSpeed: number // px/s elevator speed (40..400, default 130)
  topTime: number // s cruising at the top (4..30, default 12)
  boardDelay: number // s waiting for more riders after 1st boards (0..15, default 4)
  riderInfluence: number // 0..100% boost/brake exerted by each rider in auto modes (default 15)
  manualResponse: number // 10..200% accel/brake/inversion responsiveness in manual mode (default 100)
  cameraZoomOut: number // 0..70% zoom-out at full height (default 22)
  cameraFollowChair: number // 0..100% horizontal camera follow of chair orbit (default 35)
  cameraLookDown: number // 0..300 px downward panoramic framing at the top (default 80)
  cameraSmooth: number // 0.2..4.0 s smoothing time constant for ride camera effects (default 1.2)
  flipOnTurn: boolean // invert rider facing side on turns (default false)
  theme: StarFlyerTheme
}

export type StarFlyerNumber =
  | 'pairs' | 'chainLength' | 'spinSpeed' | 'climbSpeed' | 'topTime' | 'boardDelay'
  | 'riderInfluence' | 'manualResponse'
  | 'cameraZoomOut' | 'cameraFollowChair' | 'cameraLookDown' | 'cameraSmooth'

export const STARFLYER_BOX = { w: 760, h: 1800 } as const
export const STARFLYER_MIN = { w: 320, h: 520 } as const

export const STARFLYER_DEFAULTS: StarFlyerParams = {
  mode: 'auto',
  pairs: 8,
  chainLength: 240,
  spinSpeed: 110,
  climbSpeed: 130,
  topTime: 12,
  boardDelay: 4,
  riderInfluence: 15,
  manualResponse: 100,
  cameraZoomOut: 22,
  cameraFollowChair: 35,
  cameraLookDown: 80,
  cameraSmooth: 1.2,
  flipOnTurn: false,
  theme: 'edinburgh',
}

export const STARFLYER_RANGES: Record<StarFlyerNumber, { min: number; max: number; step: number }> = {
  pairs: { min: 4, max: 12, step: 1 },
  chainLength: { min: 60, max: 500, step: 10 },
  spinSpeed: { min: 30, max: 220, step: 5 },
  climbSpeed: { min: 40, max: 400, step: 10 },
  topTime: { min: 4, max: 30, step: 1 },
  boardDelay: { min: 0, max: 15, step: 0.5 },
  riderInfluence: { min: 0, max: 100, step: 5 },
  manualResponse: { min: 10, max: 200, step: 5 },
  cameraZoomOut: { min: 0, max: 70, step: 2 },
  cameraFollowChair: { min: 0, max: 100, step: 5 },
  cameraLookDown: { min: 0, max: 300, step: 10 },
  cameraSmooth: { min: 0.2, max: 4.0, step: 0.1 },
}

const snap = (v: number, r: { min: number; max: number; step: number }) =>
  Math.round(Math.max(r.min, Math.min(r.max, Math.round(v / r.step) * r.step)) * 1000) / 1000

const pick = <K extends string>(v: unknown, of: Record<K, string>, fallback: K): K =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(of, v) ? (v as K) : fallback

export const defaultStarFlyer = (): StarFlyerParams => ({ ...STARFLYER_DEFAULTS })

export function normalizeStarFlyer(raw: unknown): StarFlyerParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out = defaultStarFlyer()
  for (const k of Object.keys(STARFLYER_RANGES) as StarFlyerNumber[]) {
    const v = r[k]
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = snap(v, STARFLYER_RANGES[k])
  }
  out.mode = pick(r.mode, STARFLYER_MODES, out.mode)
  out.theme = pick(r.theme, STARFLYER_THEMES, out.theme)
  if (typeof r.flipOnTurn === 'boolean') out.flipOnTurn = r.flipOnTurn
  return out
}

// ---------- geometry & 2.5D projection ----------

const TAU = Math.PI * 2
const DEG = Math.PI / 180

export type StarFlyerGeometry = {
  cx: number // tower center world X
  botY: number // ground world Y
  topY: number // tower top world Y
  deckY: number // boarding platform floor world Y
  deckH: number
  deckHalfW: number
  stairOuterW: number
  topCapH: number
  mastW: number
  ringR: number // crown circular rim horizontal radius (shared by drawCrown and chain anchors)
  ringRy: number // crown circular rim vertical ellipse radius (shared by drawCrown and chain anchors)
  rimDrop: number // vertical offset from crownY to the lower circular attachment rim
  chainLen: number
  crownBotY: number // crown world Y at height = 0
  crownTopY: number // crown world Y at height = 1
  travelPx: number // vertical travel distance in px
}

export function starFlyerGeometry(b: Box, chainLength = STARFLYER_DEFAULTS.chainLength): StarFlyerGeometry {
  const cx = b.x + b.w / 2
  const botY = b.y + b.h
  const topY = b.y
  const deckH = Math.max(28, Math.min(46, b.h * 0.032))
  const deckY = botY - deckH
  const deckHalfW = Math.max(90, Math.min(b.w * 0.31, 235))
  const stairOuterW = deckHalfW + Math.max(36, Math.min(68, b.w * 0.085))
  const topCapH = Math.max(66, Math.min(130, b.h * 0.075))
  const mastW = Math.max(26, Math.min(54, b.w * 0.072))
  const ringR = Math.max(60, Math.min(b.w * 0.19, 144))
  const ringRy = ringR * 0.16
  const rimDrop = 10
  // Honor configured chainLength while keeping room for tower travel on very short resized towers
  const maxFitChain = Math.max(80, (deckY - (topY + topCapH + 60)) * 0.72)
  const chainLen = Math.max(60, Math.min(500, Math.min(chainLength, maxFitChain)))
  const crownBotY = deckY - chainLen - rimDrop - 26
  const crownTopY = Math.min(crownBotY - 40, topY + topCapH + 34)
  const travelPx = Math.max(40, crownBotY - crownTopY)
  return { cx, botY, topY, deckY, deckH, deckHalfW, stairOuterW, topCapH, mastW, ringR, ringRy, rimDrop, chainLen, crownBotY, crownTopY, travelPx }
}

/** Static box-local colliders for the Star Flyer: boarding deck, side stairs, tower top ledge and climbable mast. */
export function starFlyerColliders(w: number, h: number, chainLength = STARFLYER_DEFAULTS.chainLength): { floors: [number, number][][]; walls: [number, number][][] } {
  const g = starFlyerGeometry({ x: 0, y: 0, w, h }, chainLength)
  const stairBotY = Math.min(h - 10, h * 0.992)
  const floors: [number, number][][] = [
    // Left stair up to deck
    [[g.cx - g.stairOuterW, stairBotY], [g.cx - g.deckHalfW, g.deckY]],
    // Boarding deck across the base
    [[g.cx - g.deckHalfW, g.deckY], [g.cx + g.deckHalfW, g.deckY]],
    // Right stair down from deck
    [[g.cx + g.deckHalfW, g.deckY], [g.cx + g.stairOuterW, stairBotY]],
    // Top pinnacle platform right below the star finial
    [[g.cx - g.mastW * 0.85, g.topY + g.topCapH * 0.55], [g.cx + g.mastW * 0.85, g.topY + g.topCapH * 0.55]],
  ]
  const walls: [number, number][][] = [
    // Climbable lattice tower mast edges
    [[g.cx - g.mastW * 0.5, g.topY + g.topCapH * 0.55], [g.cx - g.mastW * 0.5, g.deckY]],
    [[g.cx + g.mastW * 0.5, g.topY + g.topCapH * 0.55], [g.cx + g.mastW * 0.5, g.deckY]],
  ]
  return { floors, walls }
}

export type StarFlyerChairPose = {
  pairIndex: number
  phi: number // azimuth angle (rad); sin(phi) >= 0 is near/front, < 0 is far/back
  depth: number // sin(phi) in [-1..1]
  inFront: boolean
  persp: number // perspective scale ~0.92..1.08
  attachX: number // crown rim center attachment world X
  attachY: number // crown rim center attachment world Y
  attachLX: number // left chain attachment directly on the circular crown rim
  attachLY: number
  attachRX: number // right chain attachment directly on the circular crown rim
  attachRY: number
  chairX: number // double-chair center world X
  chairY: number // double-chair center world Y
  rot: number // chair & rider tilt in radians (centrifugal lean)
  vx: number // tangential screen velocity px/s
  vy: number // vertical screen velocity px/s
  /** Seat anchor (world feet) for slot 0 (left/inner) and slot 1 (right/outer) of the double bench */
  slots: [
    { x: number; y: number; face: 1 | -1 },
    { x: number; y: number; face: 1 | -1 },
  ]
}

export function starFlyerCrownY(g: StarFlyerGeometry, height: number) {
  return g.crownBotY - g.travelPx * Math.max(0, Math.min(1, height))
}

/** Computes the 2.5D projected pose of double-chair pair `pairIndex` (0..pairs-1). */
export function starFlyerChairPose(
  g: StarFlyerGeometry,
  pairs: number,
  pairIndex: number,
  height: number,
  spin: number,
  omega: number,
  flare: number,
  crownVy = 0,
  flipOnTurn = false,
  defaultFace: 1 | -1 = 1,
): StarFlyerChairPose {
  const phi = spin + (pairIndex / Math.max(1, pairs)) * TAU
  const c = Math.cos(phi), s = Math.sin(phi)
  const depth = s
  const persp = 1 + depth * 0.08
  const crownY = starFlyerCrownY(g, height)
  const rimY = crownY + g.rimDrop

  // Exact circular crown rim attachment points matching drawCrown's ellipse `(cx + ringR*cos(a), rimY + ringRy*sin(a))`
  const attachX = g.cx + g.ringR * c
  const attachY = rimY + g.ringRy * s
  const dPhi = 0.11
  const a1 = phi - dPhi, a2 = phi + dPhi
  const p1x = g.cx + g.ringR * Math.cos(a1), p1y = rimY + g.ringRy * Math.sin(a1)
  const p2x = g.cx + g.ringR * Math.cos(a2), p2y = rimY + g.ringRy * Math.sin(a2)
  // Keep attachL on the screen-left side and attachR on the screen-right side so chains never cross each other
  const [attachLX, attachLY, attachRX, attachRY] = p1x <= p2x ? [p1x, p1y, p2x, p2y] : [p2x, p2y, p1x, p1y]

  const r = g.ringR + g.chainLen * Math.sin(flare)
  const drop = g.chainLen * Math.cos(flare)

  const chairX = g.cx + r * c * persp
  const chairY = rimY + drop + r * 0.16 * depth

  // Projected chain lean relative to vertical: positive when swung out right, negative when left
  const dx = chairX - attachX
  const dy = Math.max(12, chairY - attachY)
  const rot = -Math.atan2(dx, dy)

  // Tangential screen velocity: d/dt(r * cos(phi)) = -r * sin(phi) * omega
  const vx = -r * s * omega * persp
  const vy = crownVy + r * 0.16 * c * omega

  // Side-by-side double seat slots along the rotated bench axis (exact Canvas rotate(rot) frame)
  const cosR = Math.cos(rot), sinR = Math.sin(rot)
  const sep = 15 * persp
  // Local bench surface sits at ly = -2: world = (chairX + lx*cosR - ly*sinR, chairY + lx*sinR + ly*cosR)
  const liftX = 2 * sinR, liftY = -2 * cosR
  const face: 1 | -1 = flipOnTurn
    ? (Math.abs(vx) > 25 ? (vx >= 0 ? 1 : -1) : (c >= 0 ? -1 : 1))
    : defaultFace

  return {
    pairIndex,
    phi,
    depth,
    inFront: depth >= 0,
    persp,
    attachX,
    attachY,
    attachLX,
    attachLY,
    attachRX,
    attachRY,
    chairX,
    chairY,
    rot,
    vx,
    vy,
    slots: [
      { x: chairX - sep * cosR + liftX, y: chairY - sep * sinR + liftY, face },
      { x: chairX + sep * cosR + liftX, y: chairY + sep * sinR + liftY, face },
    ],
  }
}

/** Boarding interaction radius around each Star Flyer double chair (world px). */
export const STARFLYER_BOARD_R = 64

/** Launch velocity when pressing Pular from a Star Flyer chair (tangential speed + centrifugal sling + upward hop). */
export function starFlyerJumpVelocity(pose: StarFlyerChairPose, omega: number) {
  const sling = Math.cos(pose.phi) * Math.min(340, Math.abs(omega) * 115)
  const spinLift = Math.min(180, Math.abs(omega) * 55)
  return {
    vx: Math.max(-1500, Math.min(1500, pose.vx * 1.25 + sling)),
    vy: Math.max(-1200, Math.min(800, pose.vy - 380 - spinLift)),
  }
}

/** Gentler launch velocity when pressing Usar (E) from a Star Flyer chair (keeps momentum, softer than Pular). */
export function starFlyerDismountVelocity(pose: StarFlyerChairPose, omega: number) {
  const sling = Math.cos(pose.phi) * Math.min(200, Math.abs(omega) * 65)
  return {
    vx: Math.max(-1050, Math.min(1050, pose.vx * 0.72 + sling)),
    vy: Math.max(-750, Math.min(600, pose.vy * 0.65 - 165)),
  }
}

// ---------- runtime state & physics ----------

export type StarFlyerPhase = 'idle' | 'boarding' | 'rising' | 'top' | 'lowering' | 'manual'
export const STARFLYER_PHASES: readonly StarFlyerPhase[] = ['idle', 'boarding', 'rising', 'top', 'lowering', 'manual']

export type StarFlyerRun = {
  phase: StarFlyerPhase
  height: number // 0..1
  heightVel: number // normalized /s
  spin: number // radians
  omega: number // rad/s (signed)
  flare: number // radians outward chain angle (0..1.15)
  timer: number // s remaining in boarding / top / cooldown
  cooldown: number // s pause after landing before auto-restarting if riders stay seated
  emptyT: number // s completely empty in manual mode (gently returns to deck after 2s)
  riders: (string | null)[] // length = pairs * 2; index = pairIdx * 2 + slot (0 | 1)
  pilot: string | null // commander in manual mode (first seated rider; auto-reassigned on exit)
}

export const newStarFlyerRun = (p: StarFlyerParams): StarFlyerRun => ({
  phase: p.mode === 'manual' ? 'manual' : p.mode === 'always' ? 'rising' : 'idle',
  height: 0,
  heightVel: 0,
  spin: 0,
  omega: 0,
  flare: 0,
  timer: 0,
  cooldown: 0,
  emptyT: 0,
  riders: Array.from({ length: p.pairs * 2 }, () => null),
  pilot: null,
})

export function resizeStarFlyerRun(run: StarFlyerRun, pairs: number) {
  const n = Math.max(4, Math.min(12, Math.round(pairs))) * 2
  while (run.riders.length < n) run.riders.push(null)
  if (run.riders.length > n) run.riders.length = n
  if (run.pilot && !run.riders.includes(run.pilot)) {
    run.pilot = run.riders.find(Boolean) ?? null
  }
}

export type StarFlyerRiderInput = {
  steer: number // -1 left, +1 right, 0 none
  climb: number // -1 down, +1 up, 0 none
  boost: boolean // Shift / Correr held
}

const toward = (v: number, to: number, step: number) =>
  v < to ? Math.min(to, v + step) : Math.max(to, v - step)

/** Target centrifugal flare angle (radians) for angular speed `omega` and tower chain length. */
export function targetStarFlyerFlare(omega: number, chainLen: number) {
  const w2 = omega * omega
  const scale = Math.max(0.75, Math.min(1.25, chainLen / 200))
  return Math.min(1.12, (w2 / (w2 + 2.35 / scale)) * 1.18)
}

/**
 * Advances one Star Flyer by `dt` seconds.
 * - `auto`: idle -> boarding countdown -> rising -> top cruise -> lowering -> idle (with riderInfluence boost/brake)
 * - `always`: continuous rising -> top -> lowering -> short bottom pause loop (with riderInfluence)
 * - `manual`: pilot controls climb (up/down), spin & direction reversal (left/right), and Shift boost,
 *   scaled by `manualResponse`. Empty manual rides coast down to the deck after 2 s so players can board again.
 */
export function starFlyerStep(
  run: StarFlyerRun,
  p: StarFlyerParams,
  g: StarFlyerGeometry,
  dt: number,
  inputs: ReadonlyMap<string, StarFlyerRiderInput> = new Map(),
) {
  if (dt <= 0) return
  const seated = run.riders.filter((r): r is string => r !== null)
  const hasRiders = seated.length > 0
  if (run.pilot && !seated.includes(run.pilot)) run.pilot = seated[0] ?? null
  if (!run.pilot && hasRiders) run.pilot = seated[0]

  const baseOmega = p.spinSpeed * DEG // rad/s
  const maxClimbNorm = p.climbSpeed / Math.max(80, g.travelPx)

  // Direction projection for a rider seated at `seatIdx`:
  // Screen horizontal velocity is `vx = -r * sin(phi) * omega`.
  // Thus pushing screen-right (+1) accelerates positive omega when moving left->right (-sin(phi) > 0)
  // and brakes it when moving right->left (-sin(phi) < 0), flipping naturally as the chair rounds each side.
  const seatProj = (seatIdx: number) => {
    const pairIdx = Math.floor(seatIdx / 2)
    const phi = run.spin + (pairIdx / Math.max(1, p.pairs)) * TAU
    return Math.max(-1, Math.min(1, -Math.sin(phi) * 2.2))
  }

  // Compute aggregate rider influence in automatic modes
  let netInf = 0
  if (p.mode !== 'manual' && p.riderInfluence > 0 && hasRiders) {
    const per = p.riderInfluence / 100
    for (let idx = 0; idx < run.riders.length; idx++) {
      const who = run.riders[idx]
      if (!who) continue
      const inp = inputs.get(who)
      if (!inp) continue
      const proj = seatProj(idx)
      // Holding steer aligned with screen travel accelerates; opposite brakes. Shift alone boosts in spin direction.
      const aligned = inp.steer !== 0 ? inp.steer * proj : (inp.boost ? 1 : 0)
      const boostMul = inp.boost && aligned > 0 ? 1.35 : 1
      netInf += aligned * per * boostMul
    }
    netInf = Math.max(-0.65, Math.min(0.85, netInf))
  }
  const autoTargetOmega = baseOmega * Math.max(0.25, 1 + netInf)

  if (p.mode === 'manual') {
    run.phase = 'manual'
    const pilotIdx = run.pilot ? run.riders.indexOf(run.pilot) : -1
    const pilotIn = run.pilot ? inputs.get(run.pilot) : undefined
    const resp = Math.max(0.1, Math.min(2.0, p.manualResponse / 100))
    const boost = !!pilotIn?.boost
    const maxOmega = baseOmega * (boost ? 1.65 : 1.0)

    if (hasRiders && pilotIn && pilotIdx >= 0) {
      run.emptyT = 0
      // Horizontal spin control aligned with the pilot chair's current side of the orbit:
      // going left->right: Right accelerates / Left brakes & inverts; going right->left: Left accelerates / Right brakes & inverts
      if (pilotIn.steer !== 0) {
        const pairIdx = Math.floor(pilotIdx / 2)
        const phi = run.spin + (pairIdx / Math.max(1, p.pairs)) * TAU
        const rawProj = Math.max(-1, Math.min(1, -Math.sin(phi) * 2.2))
        // If starting from dead rest right at a side turnaround edge (cos ~= ±1), pushing inward launches cleanly into the matching half
        const cosPhi = Math.cos(phi)
        const deadLaunch = Math.abs(run.omega) <= 0.15 && pilotIn.steer * cosPhi <= 0 ? -pilotIn.steer * (cosPhi >= 0 ? 1 : -1) : 0
        const effDir = Math.abs(rawProj) > 0.15 ? pilotIn.steer * rawProj : deadLaunch
        if (effDir !== 0) {
          const want = Math.sign(effDir) * maxOmega
          const reversing = run.omega * effDir < -0.05
          const rate = (reversing ? 2.6 : 1.45) * resp * (boost ? 1.35 : 1) * Math.max(0.35, Math.abs(effDir))
          run.omega = toward(run.omega, want, rate * dt)
        }
      } else {
        // Gentle coasting friction when pilot releases left/right
        const drag = 0.38 * Math.sqrt(resp)
        run.omega = toward(run.omega, 0, drag * dt)
      }
      // Vertical elevator control (Up / Down)
      const wantV = pilotIn.climb * maxClimbNorm * (boost ? 1.35 : 1)
      const vAccel = maxClimbNorm * (1.8 * resp)
      run.heightVel = toward(run.heightVel, wantV, vAccel * dt)
      run.height += run.heightVel * dt
    } else {
      // Nobody seated: coast spin to rest; after 2s empty, lower crown gently back to deck
      run.emptyT += dt
      run.omega = toward(run.omega, 0, 0.7 * dt)
      if (run.emptyT >= 2 && run.height > 0) {
        const wantV = -maxClimbNorm * 0.75
        run.heightVel = toward(run.heightVel, wantV, maxClimbNorm * 1.4 * dt)
        run.height += run.heightVel * dt
      } else {
        run.heightVel = toward(run.heightVel, 0, maxClimbNorm * 2 * dt)
      }
    }
    if (run.height <= 0) { run.height = 0; if (run.heightVel < 0) run.heightVel = 0 }
    if (run.height >= 1) { run.height = 1; if (run.heightVel > 0) run.heightVel = 0 }
  } else {
    // Sync phase if mode switched from manual
    if (run.phase === 'manual') run.phase = p.mode === 'always' ? 'rising' : (run.height > 0.02 ? 'lowering' : 'idle')
    if (run.cooldown > 0) run.cooldown = Math.max(0, run.cooldown - dt)

    if (run.phase === 'idle') {
      run.height = 0; run.heightVel = 0
      run.omega = toward(run.omega, 0, 1.4 * dt)
      if (p.mode === 'always') {
        run.phase = 'rising'
      } else if (hasRiders && run.cooldown <= 0) {
        if (p.boardDelay <= 0) { run.phase = 'rising' }
        else { run.phase = 'boarding'; run.timer = p.boardDelay }
      }
    } else if (run.phase === 'boarding') {
      run.height = 0; run.heightVel = 0
      run.omega = toward(run.omega, 0, 1.4 * dt)
      if (p.mode === 'auto' && !hasRiders) {
        run.phase = 'idle'; run.timer = 0
      } else {
        run.timer = Math.min(run.timer, p.boardDelay) - dt
        if (run.timer <= 0) { run.timer = 0; run.phase = 'rising' }
      }
    } else if (run.phase === 'rising') {
      // Spin up smoothly while climbing to the top
      run.omega = toward(run.omega, autoTargetOmega, Math.max(0.5, baseOmega * 0.48) * dt)
      const left = 1 - run.height
      const ease = Math.min(1, Math.max(0.22, Math.sqrt(left * 5)))
      const wantV = maxClimbNorm * ease
      run.heightVel = toward(run.heightVel, wantV, maxClimbNorm * 1.4 * dt)
      run.height = Math.min(1, run.height + run.heightVel * dt)
      if (run.height >= 0.998) {
        run.height = 1; run.heightVel = 0
        run.phase = 'top'; run.timer = p.topTime
      }
    } else if (run.phase === 'top') {
      run.height = 1; run.heightVel = 0
      run.omega = toward(run.omega, autoTargetOmega, Math.max(0.6, baseOmega * 0.7) * dt)
      run.timer = Math.min(run.timer, p.topTime) - dt
      if (run.timer <= 0) { run.timer = 0; run.phase = 'lowering' }
    } else if (run.phase === 'lowering') {
      const ease = Math.min(1, Math.max(0.22, Math.sqrt(Math.max(0, run.height) * 5)))
      const wantV = -maxClimbNorm * ease
      run.heightVel = toward(run.heightVel, wantV, maxClimbNorm * 1.4 * dt)
      run.height = Math.max(0, run.height + run.heightVel * dt)
      // Taper spin down gracefully during final 40% of descent
      const spinScale = Math.min(1, run.height / 0.4)
      run.omega = toward(run.omega, autoTargetOmega * spinScale, Math.max(0.65, baseOmega * 0.55) * dt)
      if (run.height <= 0.002 && Math.abs(run.omega) <= 0.06) {
        run.height = 0; run.heightVel = 0; run.omega = 0
        if (p.mode === 'always') {
          run.phase = 'boarding'; run.timer = 3
        } else {
          run.phase = 'idle'; run.cooldown = 3
        }
      }
    }
  }

  run.spin += run.omega * dt
  // Keep spin bounded over long sessions
  if (Math.abs(run.spin) > TAU * 1000) run.spin %= TAU

  // Smooth centrifugal flare response
  const wantFlare = targetStarFlyerFlare(run.omega, g.chainLen)
  run.flare += (wantFlare - run.flare) * Math.min(1, dt * 3.6)
  if (Math.abs(run.omega) < 0.01 && run.flare < 0.004) run.flare = 0
}

/** Computes the camera effect targets for a rider currently seated on a Star Flyer. */
export function starFlyerCameraTarget(
  p: StarFlyerParams,
  g: StarFlyerGeometry,
  height: number,
  omega: number,
  chairX: number,
) {
  const baseOmega = Math.max(0.3, p.spinSpeed * DEG)
  const spinFrac = Math.min(1.2, Math.abs(omega) / baseOmega)
  const hFrac = Math.max(0, Math.min(1, height))
  // Gentle zoom-out starts slightly on spin-up and reaches full configured % at top height
  const zoomDrive = Math.min(1, Math.max(hFrac, spinFrac * 0.25))
  const zoomMult = 1 - (p.cameraZoomOut / 100) * zoomDrive
  const focusX = g.cx + (chairX - g.cx) * (p.cameraFollowChair / 100)
  const lookDown = p.cameraLookDown * hFrac
  return { zoomMult, focusX, lookDown, smooth: p.cameraSmooth }
}
