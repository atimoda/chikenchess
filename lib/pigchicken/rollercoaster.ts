// Customizable 2D Roller Coaster (Montanha-russa) for the Pátio Parquinho:
// Pure geometry, centripetal Catmull-Rom track spline with optional 2.5D rear return loop,
// 4 visual styles (Madeira Clássica, Feira de Edimburgo, Aço Moderno, Trem de Mina),
// segment types (Normal, Estação, Corrente de subida, Acelerador, Freio),
// preset layouts & modular piece stamps (+ Subida, + Queda, + Morro, + Looping 360°, + Acelerador, + Freio),
// arc-length physics with real gravity, rollback, articulated multi-car train (4 seats in a row by default),
// track walkable/wire colliders, car knockback, jump/dismount launch velocities, and scenic camera targets.
import { msg } from '../i18n'
import type { Box } from './playground'

export type CoasterStyle = 'wooden' | 'edinburgh' | 'steel' | 'mine'
export const COASTER_STYLES: Record<CoasterStyle, string> = {
  wooden: msg('Madeira Clássica'),
  edinburgh: msg('Feira de Edimburgo'),
  steel: msg('Aço Moderno'),
  mine: msg('Trem de Mina'),
}

export type CoasterMode = 'auto' | 'always' | 'manual'
export const COASTER_MODES: Record<CoasterMode, string> = {
  auto: msg('Automático ao embarcar'),
  always: msg('Sempre rodando'),
  manual: msg('Manual'),
}

export type CoasterSegKind = 'normal' | 'station' | 'lift' | 'boost' | 'brake'
export const COASTER_SEG_KINDS: Record<CoasterSegKind, string> = {
  normal: msg('Normal'),
  station: msg('Estação'),
  lift: msg('Corrente de subida'),
  boost: msg('Acelerador'),
  brake: msg('Freio'),
}

export const COASTER_SEG_COLORS: Record<CoasterSegKind, string> = {
  normal: '#ffd166',
  station: '#6ee7b7',
  lift: '#fb923c',
  boost: '#38bdf8',
  brake: '#f87171',
}

export type CoasterPresetId = 'complete' | 'classic' | 'loop' | 'shuttle'
export const COASTER_PRESETS: Record<CoasterPresetId, string> = {
  complete: msg('Completa'),
  classic: msg('Clássica'),
  loop: msg('Looping Duplo'),
  shuttle: msg('Lançamento (Vai-e-Volta)'),
}

export type CoasterLoopShape = 'round' | 'teardrop'
export const COASTER_LOOP_SHAPES: Record<CoasterLoopShape, string> = {
  round: msg('Redondo'),
  teardrop: msg('Gota (clássico)'),
}

export type CoasterPieceId = 'lift' | 'drop' | 'hill' | 'loop' | 'boost' | 'brake'

export type CoasterPalette = {
  rail: string
  railLight: string
  railDark: string
  spine: string
  tie: string
  pillar: string
  pillarDark: string
  pillarLight: string
  deck: string
  deckDark: string
  accent: string
  accentDark: string
  trim: string
  carBody: string
  carDark: string
  carStripe: string
  lights?: { bulbA: string; bulbB: string }
  lanterns?: boolean
}

export const COASTER_PALETTES: Record<CoasterStyle, CoasterPalette> = {
  wooden: {
    rail: '#8d99ae', railLight: '#edf2f4', railDark: '#3f4756',
    spine: '#b0713b', tie: '#6e4220',
    pillar: '#c68b53', pillarDark: '#6b421f', pillarLight: '#e3b37c',
    deck: '#7d4b26', deckDark: '#472812',
    accent: '#c1292e', accentDark: '#7a1518', trim: '#f4c95d',
    carBody: '#c92a2a', carDark: '#781515', carStripe: '#f8e6b8',
  },
  edinburgh: {
    rail: '#f3efe6', railLight: '#ffffff', railDark: '#8f8779',
    spine: '#a81c28', tie: '#690f18',
    pillar: '#ede8dc', pillarDark: '#968f82', pillarLight: '#ffffff',
    deck: '#5c3a24', deckDark: '#382112',
    accent: '#a81c28', accentDark: '#690f18', trim: '#f2c14e',
    carBody: '#b92230', carDark: '#6e1019', carStripe: '#f5cb5c',
    lights: { bulbA: '#ffe599', bulbB: '#ffbe4f' },
  },
  steel: {
    rail: '#e63946', railLight: '#ff7582', railDark: '#941b25',
    spine: '#f4a261', tie: '#d62828',
    pillar: '#355070', pillarDark: '#1c2b3d', pillarLight: '#6d8cb0',
    deck: '#334155', deckDark: '#1e293b',
    accent: '#00b4d8', accentDark: '#006d85', trim: '#ffd166',
    carBody: '#0096c7', carDark: '#024d6b', carStripe: '#ffd166',
  },
  mine: {
    rail: '#78716c', railLight: '#d6d3d1', railDark: '#292524',
    spine: '#57534e', tie: '#451a03',
    pillar: '#784824', pillarDark: '#3f220e', pillarLight: '#a1673a',
    deck: '#5c361a', deckDark: '#331c0b',
    accent: '#b45309', accentDark: '#713205', trim: '#fbbf24',
    carBody: '#57534e', carDark: '#292524', carStripe: '#d97706',
    lanterns: true,
  },
}

export type CoasterNode = {
  /** Normalized X (0..1) inside the element box */
  x: number
  /** Normalized Y (0..1) inside the element box */
  y: number
  /** Track type of the segment leaving this node toward the next node */
  seg: CoasterSegKind
}

export type CoasterParams = {
  style: CoasterStyle
  mode: CoasterMode
  loopShape: CoasterLoopShape // 'round' (circular 360°) | 'teardrop' (clothoid)
  closed: boolean // true: continuous circuit with 2.5D rear return; false: open shuttle/boomerang
  cars: number // 1..6 articulated single-seat cars in a row (default 4 = 4 seats in sequence)
  liftSpeed: number // 80..360 px/s minimum lift-hill chain speed
  boostSpeed: number // 360..1400 px/s target launch/boost speed
  gravity: number // 200..1200 px/s^2 tangential gravity scale
  laps: number // 1..5 laps per auto cycle
  boardDelay: number // 0..15 s waiting at station after 1st rider boards
  riderInfluence: number // 0..100% boost/brake exerted by riders in auto modes
  manualResponse: number // 10..200% throttle/brake/reverse responsiveness in manual mode
  cameraZoomOut: number // 0..70% zoom-out at speed & height
  cameraFollowCar: number // 0..100% horizontal follow of rider's car
  cameraLookAhead: number // 0..320 px look-ahead in direction of travel
  cameraSmooth: number // 0.2..4.0 s camera transition smoothing
  nodes: CoasterNode[]
}

export type CoasterNumber =
  | 'cars' | 'liftSpeed' | 'boostSpeed' | 'gravity' | 'laps' | 'boardDelay'
  | 'riderInfluence' | 'manualResponse'
  | 'cameraZoomOut' | 'cameraFollowCar' | 'cameraLookAhead' | 'cameraSmooth'

export const COASTER_BOX = { w: 2800, h: 820 } as const
export const COASTER_MIN = { w: 480, h: 240 } as const
export const COASTER_MIN_NODES = 3
export const COASTER_MAX_NODES = 96
export const COASTER_BOARD_R = 64
export const COASTER_CAR_SPACING = 46

export const COASTER_RANGES: Record<CoasterNumber, { min: number; max: number; step: number }> = {
  cars: { min: 1, max: 6, step: 1 },
  liftSpeed: { min: 80, max: 360, step: 10 },
  boostSpeed: { min: 360, max: 1400, step: 20 },
  gravity: { min: 200, max: 1200, step: 20 },
  laps: { min: 1, max: 5, step: 1 },
  boardDelay: { min: 0, max: 15, step: 0.5 },
  riderInfluence: { min: 0, max: 100, step: 5 },
  manualResponse: { min: 10, max: 200, step: 5 },
  cameraZoomOut: { min: 0, max: 70, step: 2 },
  cameraFollowCar: { min: 0, max: 100, step: 5 },
  cameraLookAhead: { min: 0, max: 320, step: 10 },
  cameraSmooth: { min: 0.2, max: 4.0, step: 0.1 },
}

const snap = (v: number, r: { min: number; max: number; step: number }) =>
  Math.round(Math.max(r.min, Math.min(r.max, Math.round(v / r.step) * r.step)) * 1000) / 1000

const pick = <K extends string>(v: unknown, of: Record<K, string>, fallback: K): K =>
  typeof v === 'string' && Object.prototype.hasOwnProperty.call(of, v) ? (v as K) : fallback

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const r4 = (v: number) => Math.round(v * 10000) / 10000

/**
 * Generates an 8-point (9-node) 360° vertical loop ring in world coordinates around center `(cx, baseY - radius)`:
 * - `'round'`: true geometric circle (`width === height === 2 * radius`), smooth circular Catmull-Rom curve.
 * - `'teardrop'`: classic clothoid teardrop (tighter curvature at the apex).
 */
export function makeLoopRing(
  cx: number,
  baseY: number,
  radius: number,
  shape: CoasterLoopShape = 'round',
): WorldCoasterNode[] {
  const r = Math.max(60, radius)
  const cy = baseY - r
  const s45 = Math.SQRT1_2
  const entrySep = Math.max(8, Math.min(18, r * 0.08))
  if (shape === 'teardrop') {
    const rxMid = r * 0.80
    const rxTop = r * 0.66
    const ryTop = r * 1.12
    return [
      { x: Math.round(cx - entrySep), y: Math.round(baseY), seg: 'normal' },
      { x: Math.round(cx + rxMid * s45), y: Math.round(cy + r * 0.68), seg: 'normal' },
      { x: Math.round(cx + rxMid), y: Math.round(cy + r * 0.06), seg: 'normal' },
      { x: Math.round(cx + rxTop * s45), y: Math.round(cy - ryTop * 0.62), seg: 'normal' },
      { x: Math.round(cx), y: Math.round(cy - ryTop), seg: 'normal' },
      { x: Math.round(cx - rxTop * s45), y: Math.round(cy - ryTop * 0.62), seg: 'normal' },
      { x: Math.round(cx - rxMid), y: Math.round(cy + r * 0.06), seg: 'normal' },
      { x: Math.round(cx - rxMid * s45), y: Math.round(cy + r * 0.68), seg: 'normal' },
      { x: Math.round(cx + entrySep), y: Math.round(baseY), seg: 'normal' },
    ]
  }
  // True circular 360° loop: 8 evenly-spaced 45° stations around `(cx, cy)`
  return [
    { x: Math.round(cx - entrySep), y: Math.round(baseY), seg: 'normal' },
    { x: Math.round(cx + r * s45), y: Math.round(cy + r * s45), seg: 'normal' },
    { x: Math.round(cx + r), y: Math.round(cy), seg: 'normal' },
    { x: Math.round(cx + r * s45), y: Math.round(cy - r * s45), seg: 'normal' },
    { x: Math.round(cx), y: Math.round(cy - r), seg: 'normal' },
    { x: Math.round(cx - r * s45), y: Math.round(cy - r * s45), seg: 'normal' },
    { x: Math.round(cx - r), y: Math.round(cy), seg: 'normal' },
    { x: Math.round(cx - r * s45), y: Math.round(cy + r * s45), seg: 'normal' },
    { x: Math.round(cx + entrySep), y: Math.round(baseY), seg: 'normal' },
  ]
}

const normWorld = (w: number, h: number, pts: readonly WorldCoasterNode[]): CoasterNode[] =>
  pts.map(p => ({ x: r4(clamp01(p.x / w)), y: r4(clamp01(p.y / h)), seg: p.seg }))

function buildPresetNodes(id: CoasterPresetId, loopShape: CoasterLoopShape): { closed: boolean; w: number; h: number; nodes: CoasterNode[] } {
  if (id === 'complete') {
    const w = COASTER_BOX.w, h = COASTER_BOX.h
    const pts: WorldCoasterNode[] = [
      { x: 90, y: 740, seg: 'station' },
      { x: 360, y: 740, seg: 'lift' },
      { x: 770, y: 110, seg: 'normal' },
      { x: 880, y: 125, seg: 'normal' },
      { x: 1090, y: 725, seg: 'boost' },
      { x: 1330, y: 725, seg: 'normal' },
      ...makeLoopRing(1520, 725, 140, loopShape),
      { x: 1715, y: 725, seg: 'normal' },
      { x: 1900, y: 360, seg: 'normal' },
      { x: 2110, y: 725, seg: 'normal' },
      { x: 2285, y: 500, seg: 'normal' },
      { x: 2450, y: 740, seg: 'brake' },
      { x: 2680, y: 740, seg: 'normal' },
    ]
    return { closed: true, w, h, nodes: normWorld(w, h, pts) }
  }
  if (id === 'classic') {
    const w = 2000, h = 680
    return {
      closed: true,
      w,
      h,
      nodes: [
        { x: 0.04, y: 0.88, seg: 'station' },
        { x: 0.17, y: 0.88, seg: 'lift' },
        { x: 0.34, y: 0.14, seg: 'normal' },
        { x: 0.43, y: 0.22, seg: 'normal' },
        { x: 0.53, y: 0.84, seg: 'normal' },
        { x: 0.65, y: 0.36, seg: 'normal' },
        { x: 0.76, y: 0.82, seg: 'normal' },
        { x: 0.85, y: 0.56, seg: 'normal' },
        { x: 0.92, y: 0.88, seg: 'brake' },
        { x: 0.96, y: 0.88, seg: 'normal' },
      ],
    }
  }
  if (id === 'loop') {
    const w = 2900, h = 820
    const pts: WorldCoasterNode[] = [
      { x: 90, y: 745, seg: 'station' },
      { x: 340, y: 745, seg: 'lift' },
      { x: 740, y: 100, seg: 'normal' },
      { x: 850, y: 120, seg: 'normal' },
      { x: 1040, y: 730, seg: 'boost' },
      { x: 1250, y: 730, seg: 'normal' },
      ...makeLoopRing(1435, 730, 140, loopShape),
      { x: 1625, y: 730, seg: 'boost' },
      { x: 1790, y: 730, seg: 'normal' },
      ...makeLoopRing(1975, 730, 130, loopShape),
      { x: 2170, y: 730, seg: 'normal' },
      { x: 2340, y: 455, seg: 'normal' },
      { x: 2530, y: 745, seg: 'brake' },
      { x: 2780, y: 745, seg: 'normal' },
    ]
    return { closed: true, w, h, nodes: normWorld(w, h, pts) }
  }
  // shuttle (open boomerang with 360° loop & tall spikes at both ends)
  const w = 2100, h = 780
  const pts: WorldCoasterNode[] = [
    { x: 95, y: 120, seg: 'normal' },
    { x: 195, y: 530, seg: 'normal' },
    { x: 350, y: 705, seg: 'station' },
    { x: 610, y: 705, seg: 'boost' },
    { x: 870, y: 705, seg: 'normal' },
    ...makeLoopRing(1060, 705, 135, loopShape),
    { x: 1280, y: 705, seg: 'normal' },
    { x: 1580, y: 660, seg: 'normal' },
    { x: 1840, y: 460, seg: 'normal' },
    { x: 1990, y: 110, seg: 'normal' },
  ]
  return { closed: false, w, h, nodes: normWorld(w, h, pts) }
}

export const COASTER_DEFAULTS: Omit<CoasterParams, 'nodes'> = {
  style: 'wooden',
  mode: 'auto',
  loopShape: 'round',
  closed: true,
  cars: 4,
  liftSpeed: 180,
  boostSpeed: 840,
  gravity: 640,
  laps: 2,
  boardDelay: 3,
  riderInfluence: 15,
  manualResponse: 100,
  cameraZoomOut: 24,
  cameraFollowCar: 85,
  cameraLookAhead: 130,
  cameraSmooth: 0.7,
}

export function coasterPreset(
  id: CoasterPresetId,
  loopShape: CoasterLoopShape = COASTER_DEFAULTS.loopShape,
): { w: number; h: number; params: CoasterParams } {
  const p = buildPresetNodes(id, loopShape)
  return {
    w: p.w,
    h: p.h,
    params: {
      ...COASTER_DEFAULTS,
      loopShape,
      closed: p.closed,
      nodes: p.nodes.map(n => ({ ...n })),
    },
  }
}

export const defaultCoaster = (): CoasterParams => coasterPreset('complete', 'round').params

export function normalizeCoaster(raw: unknown): CoasterParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const out = defaultCoaster()
  for (const k of Object.keys(COASTER_RANGES) as CoasterNumber[]) {
    const v = r[k]
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = snap(v, COASTER_RANGES[k])
  }
  out.style = pick(r.style, COASTER_STYLES, out.style)
  out.mode = pick(r.mode, COASTER_MODES, out.mode)
  out.loopShape = pick(r.loopShape, COASTER_LOOP_SHAPES, out.loopShape)
  if (typeof r.closed === 'boolean') out.closed = r.closed
  if (Array.isArray(r.nodes)) {
    const clean: CoasterNode[] = []
    for (const item of r.nodes.slice(0, COASTER_MAX_NODES)) {
      if (!item || typeof item !== 'object') continue
      const o = item as Record<string, unknown>
      if (typeof o.x !== 'number' || !Number.isFinite(o.x) || typeof o.y !== 'number' || !Number.isFinite(o.y)) continue
      clean.push({
        x: r4(clamp01(o.x)),
        y: r4(clamp01(o.y)),
        seg: pick(o.seg, COASTER_SEG_KINDS, 'normal'),
      })
    }
    if (clean.length >= COASTER_MIN_NODES) out.nodes = clean
  }
  // Ensure at least one station segment exists
  if (!out.nodes.some((n, i) => i < out.nodes.length - 1 && n.seg === 'station')) {
    out.nodes[0].seg = 'station'
  }
  return out
}

// ---------- world node editing & box fitting ----------

export type WorldCoasterNode = { x: number; y: number; seg: CoasterSegKind }

export function coasterWorldNodes(box: Box, nodes: readonly CoasterNode[]): WorldCoasterNode[] {
  return nodes.map(n => ({ x: box.x + n.x * box.w, y: box.y + n.y * box.h, seg: n.seg }))
}

/** Refits the element box around world nodes (keeping bottom margin for deck/ground clearance) and re-normalizes them. */
export function fitCoaster(
  world: readonly WorldCoasterNode[],
  minW: number = COASTER_MIN.w,
  minH: number = COASTER_MIN.h,
): { x: number; y: number; w: number; h: number; nodes: CoasterNode[] } {
  const padX = 56
  const padTop = 64
  const padBot = 52
  const xs = world.map(p => p.x)
  const ys = world.map(p => p.y)
  const minX = Math.min(...xs) - padX
  const maxX = Math.max(...xs) + padX
  const minY = Math.min(...ys) - padTop
  const maxY = Math.max(...ys) + padBot
  const rawW = maxX - minX
  const rawH = maxY - minY
  const w = Math.max(minW, Math.round(rawW))
  const h = Math.max(minH, Math.round(rawH))
  const x = Math.round(minX - (w - rawW) / 2)
  const y = Math.round(minY - (h - rawH))
  return {
    x,
    y,
    w,
    h,
    nodes: world.map(p => ({
      x: r4(clamp01((p.x - x) / w)),
      y: r4(clamp01((p.y - y) / h)),
      seg: p.seg,
    })),
  }
}

export function insertCoasterNode(world: readonly WorldCoasterNode[], afterIndex: number, pt: { x: number; y: number }): WorldCoasterNode[] | null {
  if (world.length >= COASTER_MAX_NODES) return null
  const i = Math.max(0, Math.min(world.length - 1, afterIndex))
  const seg = world[i].seg === 'station' ? 'normal' : world[i].seg
  const next = world.slice()
  next.splice(i + 1, 0, { x: pt.x, y: pt.y, seg })
  return next
}

export function removeCoasterNode(world: readonly WorldCoasterNode[], index: number): WorldCoasterNode[] | null {
  if (world.length <= COASTER_MIN_NODES || index < 0 || index >= world.length) return null
  const next = world.filter((_, i) => i !== index)
  if (!next.some((n, i) => i < next.length - 1 && n.seg === 'station')) next[0] = { ...next[0], seg: 'station' }
  return next
}

/** Inserts a ready-made track piece (lift, drop, hill, 360° loop, boost, brake) right after `afterIndex`. */
export function stampCoasterPiece(
  world: readonly WorldCoasterNode[],
  afterIndex: number,
  piece: CoasterPieceId,
  loopShape: CoasterLoopShape = 'round',
): { nodes: WorldCoasterNode[]; focusIndex: number } | null {
  const i = Math.max(0, Math.min(world.length - 1, afterIndex))
  const a = world[i]
  const ax = a.x, ay = a.y
  let add: WorldCoasterNode[] = []
  let shiftX = 0
  let shiftY = 0
  let anchorSeg: CoasterSegKind | null = null

  if (piece === 'lift') {
    anchorSeg = 'lift'
    add = [
      { x: ax + 240, y: ay - 220, seg: 'normal' },
      { x: ax + 340, y: ay - 220, seg: 'normal' },
    ]
    shiftX = 340; shiftY = -220
  } else if (piece === 'drop') {
    anchorSeg = 'normal'
    add = [
      { x: ax + 140, y: ay + 120, seg: 'normal' },
      { x: ax + 280, y: ay + 240, seg: 'normal' },
      { x: ax + 410, y: ay + 240, seg: 'normal' },
    ]
    shiftX = 410; shiftY = 240
  } else if (piece === 'hill') {
    anchorSeg = 'normal'
    add = [
      { x: ax + 180, y: ay - 150, seg: 'normal' },
      { x: ax + 360, y: ay, seg: 'normal' },
    ]
    shiftX = 360; shiftY = 0
  } else if (piece === 'loop') {
    anchorSeg = 'normal'
    // Round circular or classic clothoid teardrop 360° vertical loop
    const r = 140
    add = [
      ...makeLoopRing(ax + r + 50, ay, r, loopShape),
      { x: ax + (r + 50) * 2, y: ay, seg: 'normal' },
    ]
    shiftX = (r + 50) * 2; shiftY = 0
  } else if (piece === 'boost') {
    anchorSeg = 'boost'
    add = [
      { x: ax + 240, y: ay, seg: 'normal' },
    ]
    shiftX = 240; shiftY = 0
  } else if (piece === 'brake') {
    anchorSeg = 'brake'
    add = [
      { x: ax + 200, y: ay, seg: 'normal' },
    ]
    shiftX = 200; shiftY = 0
  }

  if (world.length + add.length > COASTER_MAX_NODES) return null
  const out = world.map((n, idx) => {
    if (idx === i && anchorSeg && n.seg !== 'station') return { ...n, seg: anchorSeg }
    if (idx > i) return { ...n, x: n.x + shiftX, y: n.y + shiftY }
    return { ...n }
  })
  out.splice(i + 1, 0, ...add)
  return { nodes: out, focusIndex: i + add.length }
}

/**
 * Reshapes every 360° vertical loop currently present in `world` into `'round'` (true circle) or `'teardrop'` (clothoid),
 * preserving each loop's center, height and surrounding track segments.
 */
export function reshapeCoasterLoops(
  world: readonly WorldCoasterNode[],
  shape: CoasterLoopShape,
): WorldCoasterNode[] {
  const out: WorldCoasterNode[] = []
  let i = 0
  while (i < world.length) {
    // A vertical loop starts at `i` only when the very next node rises meaningfully upward from `i`
    const rising = i + 1 < world.length && world[i + 1].y < world[i].y - 18
    let backIdx = -1
    if (rising) {
      for (let j = i + 2; j < Math.min(world.length - 1, i + 7); j++) {
        if (world[j].x < world[j - 1].x - 12 && world[j].y < world[i].y - 50) {
          backIdx = j
          break
        }
      }
    }
    if (backIdx > i) {
      // Find where the loop descends back to base level going rightward again
      let endIdx = -1
      let minY = world[backIdx].y
      let minX = world[backIdx].x
      let maxX = world[backIdx].x
      for (let k = i; k < Math.min(world.length, i + 11); k++) {
        if (world[k].y < minY) minY = world[k].y
        if (world[k].x < minX) minX = world[k].x
        if (world[k].x > maxX) maxX = world[k].x
        if (k > backIdx && world[k].y >= world[i].y - 24 && (k + 1 >= world.length || world[k + 1].x > world[k].x + 12)) {
          endIdx = k
          break
        }
      }
      if (endIdx > backIdx && world[i].y - minY >= 110) {
        const baseY = (world[i].y + world[endIdx].y) * 0.5
        const cx = (minX + maxX) * 0.5
        const rawH = baseY - minY
        const wasTeardrop = (maxX - minX) < rawH * 0.9
        const r = Math.max(70, rawH / (wasTeardrop ? 2.12 : 2))
        const ring = makeLoopRing(cx, baseY, r, shape)
        if (out.length + ring.length + (world.length - 1 - endIdx) <= COASTER_MAX_NODES) {
          out.push(...ring)
          i = endIdx + 1
          continue
        }
      }
    }
    out.push({ ...world[i] })
    i++
  }
  return out
}

// ---------- spline sampling & arc-length parameterization ----------

export type TrackSample = {
  x: number
  y: number
  s: number // cumulative arc length (px)
  tx: number // unit forward tangent X
  ty: number // unit forward tangent Y
  seg: CoasterSegKind | 'return'
  segIndex: number // node index (0..N-2) on front track, or -1 on rear return
  inBack: boolean // true on 2.5D rear return track of closed circuits
}

export type CoasterTrack = {
  samples: TrackSample[]
  frontLen: number // arc length of editable front track
  totalLen: number // total arc length (including 2.5D rear return when closed)
  closed: boolean
  stationStart: number // arc length where station segment starts
  stationEnd: number // arc length where station segment ends
  stationMid: number // park target s for the lead car
  stationX1: number
  stationX2: number
  stationY: number
  minY: number
  maxY: number
  botY: number
}

/** Centripetal Catmull-Rom point evaluation (alpha = 0.5) between p1 and p2 for t in [0..1]. */
function catmullRom(
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  p3: { x: number; y: number },
  t: number,
): { x: number; y: number } {
  const dist = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Math.max(1e-3, Math.hypot(b.x - a.x, b.y - a.y))
  const t0 = 0
  const t1 = t0 + Math.sqrt(dist(p0, p1))
  const t2 = t1 + Math.sqrt(dist(p1, p2))
  const t3 = t2 + Math.sqrt(dist(p2, p3))
  const u = t1 + (t2 - t1) * t
  const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, ta: number, tb: number) => {
    const f = (u - ta) / Math.max(1e-5, tb - ta)
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }
  }
  const a1 = lerp(p0, p1, t0, t1)
  const a2 = lerp(p1, p2, t1, t2)
  const a3 = lerp(p2, p3, t2, t3)
  const b1 = lerp(a1, a2, t0, t2)
  const b2 = lerp(a2, a3, t1, t3)
  return lerp(b1, b2, t1, t2)
}

/** Builds the sampled arc-length spline (front editable track + optional 2.5D rear return loop). */
export function buildCoasterTrack(box: Box, params: CoasterParams): CoasterTrack {
  const world = coasterWorldNodes(box, params.nodes)
  const n = world.length
  const raw: { x: number; y: number; seg: CoasterSegKind | 'return'; segIndex: number; inBack: boolean }[] = []

  // Front editable track: centripetal Catmull-Rom through world[0..n-1]
  for (let i = 0; i < n - 1; i++) {
    const p1 = world[i]
    const p2 = world[i + 1]
    const p0 = i > 0 ? world[i - 1] : { x: 2 * p1.x - p2.x, y: 2 * p1.y - p2.y }
    const p3 = i + 2 < n ? world[i + 2] : { x: 2 * p2.x - p1.x, y: 2 * p2.y - p1.y }
    const segLen = Math.hypot(p2.x - p1.x, p2.y - p1.y)
    const steps = Math.max(10, Math.min(28, Math.round(segLen / 18)))
    for (let k = 0; k < steps; k++) {
      if (i > 0 && k === 0) continue
      const pt = catmullRom(p0, p1, p2, p3, k / steps)
      raw.push({ x: pt.x, y: pt.y, seg: p1.seg, segIndex: i, inBack: false })
    }
  }
  const last = world[n - 1]
  raw.push({ x: last.x, y: last.y, seg: world[n - 2].seg, segIndex: n - 2, inBack: false })
  const frontCount = raw.length

  // Closed circuit: smooth 2.5D rear return track from last node back to node 0
  if (params.closed && n >= 3) {
    const first = world[0]
    const turnR = Math.max(26, Math.min(58, box.w * 0.032))
    const retSteps = Math.max(24, Math.min(80, Math.round(Math.hypot(last.x - first.x, last.y - first.y) / 28)))
    // Right 180° banked hairpin into background
    const rightArc = 8
    for (let k = 1; k <= rightArc; k++) {
      const a = (k / rightArc) * Math.PI
      const x = last.x + Math.sin(a) * turnR
      const y = last.y + (1 - Math.cos(a)) * 4
      raw.push({ x, y, seg: 'return', segIndex: -1, inBack: k > rightArc / 2 })
    }
    // Smooth rear return line back to left hairpin entry
    for (let k = 1; k < retSteps; k++) {
      const u = k / retSteps
      // Smoothstep easing on vertical height transition
      const sy = u * u * (3 - 2 * u)
      const x = last.x + (first.x - last.x) * u
      const y = (last.y + 8) + ((first.y + 8) - (last.y + 8)) * sy
      raw.push({ x, y, seg: 'return', segIndex: -1, inBack: true })
    }
    // Left 180° banked hairpin returning to the front station entrance
    const leftArc = 8
    for (let k = 0; k <= leftArc; k++) {
      const a = (k / leftArc) * Math.PI
      const x = first.x - Math.sin(a) * turnR
      const y = first.y + (1 + Math.cos(a)) * 4
      raw.push({ x, y, seg: 'return', segIndex: -1, inBack: k < leftArc / 2 })
    }
  }

  // Compute cumulative arc length and smooth unit tangents
  const samples: TrackSample[] = []
  let s = 0
  let frontLen = 0
  let minY = Infinity
  let maxY = -Infinity
  for (let i = 0; i < raw.length; i++) {
    const cur = raw[i]
    if (i > 0) s += Math.hypot(cur.x - raw[i - 1].x, cur.y - raw[i - 1].y)
    if (i === frontCount - 1) frontLen = s
    const prev = raw[Math.max(0, i - 1)]
    const next = raw[Math.min(raw.length - 1, i + 1)]
    let dx = next.x - prev.x
    let dy = next.y - prev.y
    const len = Math.hypot(dx, dy)
    if (len < 1e-4) { dx = 1; dy = 0 } else { dx /= len; dy /= len }
    if (!cur.inBack) {
      if (cur.y < minY) minY = cur.y
      if (cur.y > maxY) maxY = cur.y
    }
    samples.push({ x: cur.x, y: cur.y, s, tx: dx, ty: dy, seg: cur.seg, segIndex: cur.segIndex, inBack: cur.inBack })
  }
  const totalLen = s
  if (!params.closed) frontLen = totalLen

  // Locate station span (for boarding platform drawing, colliders, and auto-parking)
  const stSamples = samples.filter(sp => sp.seg === 'station')
  const stFirst = stSamples[0] ?? samples[0]
  const stLast = stSamples[stSamples.length - 1] ?? samples[Math.min(samples.length - 1, 12)]
  const stationStart = stFirst.s
  const stationEnd = Math.max(stationStart + 40, stLast.s)
  const trainLen = (params.cars - 1) * COASTER_CAR_SPACING
  const stationMid = Math.min(frontLen - 10, Math.max(stationStart + trainLen * 0.5 + 20, (stationStart + stationEnd) * 0.55))

  return {
    samples,
    frontLen,
    totalLen,
    closed: params.closed,
    stationStart,
    stationEnd,
    stationMid,
    stationX1: Math.min(stFirst.x, stLast.x),
    stationX2: Math.max(stFirst.x, stLast.x),
    stationY: (stFirst.y + stLast.y) * 0.5,
    minY: Number.isFinite(minY) ? minY : box.y,
    maxY: Number.isFinite(maxY) ? maxY : box.y + box.h,
    botY: box.y + box.h,
  }
}

export type SampledPoint = {
  x: number
  y: number
  tx: number
  ty: number
  rot: number
  face: 1 | -1
  seg: CoasterSegKind | 'return'
  inBack: boolean
  /** Exact seat anchor world coordinates (feet of seated rider) */
  seatX: number
  seatY: number
}

/** Samples exact position, tangent, car rotation & rider seat coordinates at arc length `s`. */
export function sampleCoasterTrack(track: CoasterTrack, rawS: number): SampledPoint {
  const { samples, totalLen, closed } = track
  if (!samples.length) {
    return { x: 0, y: 0, tx: 1, ty: 0, rot: 0, face: 1, seg: 'normal', inBack: false, seatX: 0, seatY: -10 }
  }
  let s = rawS
  if (closed && totalLen > 0) {
    s = ((s % totalLen) + totalLen) % totalLen
  } else {
    s = Math.max(0, Math.min(totalLen, s))
  }

  // Binary search in samples
  let lo = 0, hi = samples.length - 1
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1
    if (samples[mid].s <= s) lo = mid
    else hi = mid
  }
  const a = samples[lo], b = samples[hi]
  const span = Math.max(1e-5, b.s - a.s)
  const u = Math.max(0, Math.min(1, (s - a.s) / span))
  const x = a.x + (b.x - a.x) * u
  const y = a.y + (b.y - a.y) * u
  let tx = a.tx + (b.tx - a.tx) * u
  let ty = a.ty + (b.ty - a.ty) * u
  const len = Math.hypot(tx, ty)
  if (len > 1e-4) { tx /= len; ty /= len } else { tx = 1; ty = 0 }
  const inBack = u < 0.5 ? a.inBack : b.inBack
  const seg = u < 0.5 ? a.seg : b.seg

  // Car orientation & seat offset (10 px above rail floor in car's local frame)
  const seatLift = 11
  let rot: number
  let face: 1 | -1
  let seatX: number
  let seatY: number
  if (inBack) {
    // Rear return track keeps cars upright while gliding right-to-left behind the structure
    rot = Math.atan2(-ty, -tx)
    face = -1
    seatX = x + Math.sin(rot) * seatLift
    seatY = y - Math.cos(rot) * seatLift
  } else {
    // Front track: full 360° tangent rotation (upright on hills, genuinely upside-down at loop apex!)
    rot = Math.atan2(ty, tx)
    face = 1
    seatX = x + ty * seatLift
    seatY = y - tx * seatLift
  }
  return { x, y, tx, ty, rot, face, seg, inBack, seatX, seatY }
}

/** Finds the nearest front track segment to a world point (used by the track editor to insert nodes). */
export function nearestCoasterSegment(
  world: readonly WorldCoasterNode[],
  px: number,
  py: number,
): { segIndex: number; point: { x: number; y: number }; dist: number } {
  let best = { segIndex: 0, point: { x: px, y: py }, dist: Infinity }
  for (let i = 0; i < world.length - 1; i++) {
    const a = world[i], b = world[i + 1]
    const abx = b.x - a.x, aby = b.y - a.y
    const ab2 = abx * abx + aby * aby || 1
    const t = Math.max(0, Math.min(1, ((px - a.x) * abx + (py - a.y) * aby) / ab2))
    const qx = a.x + abx * t, qy = a.y + aby * t
    const d = Math.hypot(px - qx, py - qy)
    if (d < best.dist) best = { segIndex: i, point: { x: qx, y: qy }, dist: d }
  }
  return best
}

// ---------- static track & station colliders ----------

/**
 * Box-local colliders for walking & running on the roller coaster:
 * - `floors`: boarding station deck + side stairs + all upright track runs (`data-chicken-line`)
 * - `wires`: inverted upper arcs of 360° loops (`data-chicken-wire`, two-sided so birds can walk on top or hang under!)
 */
export function coasterColliders(
  w: number,
  h: number,
  params: CoasterParams,
): { floors: [number, number][][]; wires: [number, number][][] } {
  const box = { x: 0, y: 0, w, h }
  const track = buildCoasterTrack(box, params)
  const clampY = (y: number) => Math.min(h - 6, y)
  const floors: [number, number][][] = []
  const wires: [number, number][][] = []

  // Boarding station deck + side stairs
  const deckY = clampY(track.stationY + 14)
  const deckL = Math.max(8, track.stationX1 - 22)
  const deckR = Math.min(w - 8, track.stationX2 + 22)
  const stairW = Math.min(54, Math.max(28, (h - deckY) * 1.1))
  const botY = Math.min(h - 8, h * 0.992)
  floors.push([[deckL, deckY], [deckR, deckY]])
  if (botY - deckY > 10) {
    if (deckL - stairW >= 4) floors.push([[deckL - stairW, botY], [deckL, deckY]])
    if (deckR + stairW <= w - 4) floors.push([[deckR, deckY], [deckR + stairW, botY]])
  }

  // Split front track into continuous upright floor runs (`tx >= 0.15`) and inverted/steep wire runs (`tx <= -0.15`)
  let curFloor: [number, number][] = []
  let curWire: [number, number][] = []
  const flushFloor = () => { if (curFloor.length >= 2) floors.push(curFloor); curFloor = [] }
  const flushWire = () => { if (curWire.length >= 2) wires.push(curWire); curWire = [] }

  // Subsample every ~2nd sample so DOM collider attributes stay compact & crisp
  const front = track.samples.filter(sp => !sp.inBack)
  for (let i = 0; i < front.length; i++) {
    const sp = front[i]
    const keep = i === 0 || i === front.length - 1 || i % 2 === 0
    if (!keep) continue
    const pt: [number, number] = [Math.round(sp.x * 10) / 10, Math.round(clampY(sp.y) * 10) / 10]
    if (sp.tx >= 0.15) {
      flushWire()
      curFloor.push(pt)
    } else if (sp.tx <= -0.15) {
      flushFloor()
      curWire.push(pt)
    } else {
      flushFloor()
      flushWire()
    }
  }
  flushFloor()
  flushWire()

  return { floors, wires }
}

// ---------- train car poses, launches & knockback ----------

export type CoasterCarPose = {
  carIndex: number
  s: number
  x: number
  y: number
  seatX: number
  seatY: number
  rot: number
  face: 1 | -1
  vx: number
  vy: number
  inBack: boolean
  seg: CoasterSegKind | 'return'
}

export function coasterCarPoses(track: CoasterTrack, params: CoasterParams, leadS: number, speed: number): CoasterCarPose[] {
  const out: CoasterCarPose[] = []
  const count = Math.max(1, Math.min(6, Math.round(params.cars)))
  for (let i = 0; i < count; i++) {
    const s = leadS - i * COASTER_CAR_SPACING
    const pt = sampleCoasterTrack(track, s)
    out.push({
      carIndex: i,
      s,
      x: pt.x,
      y: pt.y,
      seatX: pt.seatX,
      seatY: pt.seatY,
      rot: pt.rot,
      face: pt.face,
      vx: pt.tx * speed,
      vy: pt.ty * speed,
      inBack: pt.inBack,
      seg: pt.seg,
    })
  }
  return out
}

/** Strong tangential launch velocity when pressing Pular from a roller coaster seat. */
export function coasterJumpVelocity(car: CoasterCarPose) {
  const vyCarry = car.vy < 0 ? car.vy * 1.05 : car.vy * 0.45
  return {
    vx: Math.max(-1550, Math.min(1550, car.vx * 1.12)),
    vy: Math.max(-1250, Math.min(420, vyCarry - 420)),
  }
}

/** Gentler momentum release when pressing Usar (E) from a roller coaster seat. */
export function coasterDismountVelocity(car: CoasterCarPose) {
  return {
    vx: Math.max(-1050, Math.min(1050, car.vx * 0.65)),
    vy: Math.max(-750, Math.min(600, car.vy * 0.55 - 170)),
  }
}

/** Strong knockback velocity applied when a moving roller coaster car rams a non-seated character on the track. */
export function coasterHitVelocity(car: CoasterCarPose, actorX: number, actorY: number) {
  const speed = Math.hypot(car.vx, car.vy)
  const dirX = Math.abs(car.vx) > 40 ? Math.sign(car.vx) : (actorX >= car.x ? 1 : -1)
  const magX = Math.min(1450, Math.max(480, speed * 1.25))
  const extraUp = actorY <= car.y + 8 ? -390 : -260
  const vy = Math.max(-920, Math.min(-240, car.vy * 0.55 + extraUp))
  return { vx: dirX * magX, vy }
}

// ---------- runtime state & physics ----------

export type CoasterPhase = 'idle' | 'boarding' | 'running' | 'parking' | 'manual'
export const COASTER_PHASES: readonly CoasterPhase[] = ['idle', 'boarding', 'running', 'parking', 'manual']

export type CoasterRun = {
  phase: CoasterPhase
  s: number // lead car arc-length position along track (px)
  v: number // signed speed along track (px/s)
  lapsDone: number // laps completed in current auto cycle
  passedOut: boolean // true once the train has left the station on the current lap
  timer: number // boarding countdown (s)
  cooldown: number // brief pause at station before auto-restarting if riders stay seated
  riders: (string | null)[] // length = cars (1 seat per car, in sequence)
  pilot: string | null
}

export function newCoasterRun(p: CoasterParams, track: CoasterTrack): CoasterRun {
  return {
    phase: p.mode === 'manual' ? 'manual' : p.mode === 'always' ? 'running' : 'idle',
    s: track.stationMid,
    v: 0,
    lapsDone: 0,
    passedOut: false,
    timer: 0,
    cooldown: 0,
    riders: Array.from({ length: p.cars }, () => null),
    pilot: null,
  }
}

export function resizeCoasterRun(run: CoasterRun, cars: number) {
  const n = Math.max(1, Math.min(6, Math.round(cars)))
  while (run.riders.length < n) run.riders.push(null)
  if (run.riders.length > n) run.riders.length = n
  if (run.pilot && !run.riders.includes(run.pilot)) {
    run.pilot = run.riders.find(Boolean) ?? null
  }
}

export type CoasterRiderInput = {
  steer: number // -1 left, +1 right, 0 none
  boost: boolean // Shift / Correr held
}

const toward = (v: number, to: number, step: number) =>
  v < to ? Math.min(to, v + step) : Math.max(to, v - step)

/**
 * Advances one roller coaster train by `dt` seconds along its arc-length spline.
 * Computes averaged tangential gravity across all coupled cars, lift-hill chains, launch boosters,
 * brake runs, rider weight inertia, automatic lap cycles, open-track shuttle bounce/rollback,
 * and full manual pilot controls.
 */
export function coasterStep(
  run: CoasterRun,
  p: CoasterParams,
  track: CoasterTrack,
  dt: number,
  inputs: ReadonlyMap<string, CoasterRiderInput> = new Map(),
  riderWeight?: (who: string) => number,
) {
  if (dt <= 0 || track.totalLen < 20) return
  resizeCoasterRun(run, p.cars)

  const seated = run.riders.filter((r): r is string => r !== null)
  const hasRiders = seated.length > 0
  if (run.pilot && !seated.includes(run.pilot)) run.pilot = seated[0] ?? null
  if (!run.pilot && hasRiders) run.pilot = seated[0]

  // Rider weight factor: heavier passengers slightly boost downhill momentum & dampen aerodynamic drag
  let totalWeight = 0
  for (const who of seated) totalWeight += riderWeight ? riderWeight(who) : 20
  const massFactor = 1 + Math.min(0.32, totalWeight / 320)

  const count = Math.max(1, Math.min(6, Math.round(p.cars)))
  const trainLen = (count - 1) * COASTER_CAR_SPACING
  const minS = track.closed ? -Infinity : Math.min(track.totalLen * 0.45, trainLen + 14)
  const maxS = track.closed ? Infinity : Math.max(minS + 10, track.totalLen - 14)

  // Sample all cars to average tangential gravity & detect active track segments
  let avgTy = 0
  let onLift = false
  let onBoost = false
  let onBrake = false
  let onStation = false
  let onReturn = false
  for (let i = 0; i < count; i++) {
    const pt = sampleCoasterTrack(track, run.s - i * COASTER_CAR_SPACING)
    avgTy += pt.inBack ? 0 : pt.ty
    if (pt.seg === 'lift') onLift = true
    if (pt.seg === 'boost') onBoost = true
    if (pt.seg === 'brake') onBrake = true
    if (pt.seg === 'station') onStation = true
    if (pt.inBack) onReturn = true
  }
  avgTy /= count

  // Helper: aggregate rider influence along the track in automatic modes
  let netInf = 0
  if (p.mode !== 'manual' && p.riderInfluence > 0 && hasRiders) {
    const per = p.riderInfluence / 100
    for (const who of seated) {
      const inp = inputs.get(who)
      if (!inp) continue
      const dir = inp.steer !== 0 ? inp.steer : (inp.boost ? 1 : 0)
      netInf += dir * per * (inp.boost ? 1.4 : 1)
    }
    netInf = Math.max(-0.55, Math.min(0.85, netInf))
  }

  // Track physics forces (applied whenever train is moving in running/manual/always)
  const applyTrackPhysics = (allowDrive: boolean) => {
    // 1. Tangential gravity along front track (downhill ty > 0 accelerates, uphill ty < 0 decelerates)
    const gravA = p.gravity * avgTy * (0.94 + massFactor * 0.08)
    run.v += gravA * dt

    // 2. Mild rolling friction + quadratic air drag (lower on heavier trains)
    const drag = (0.00016 / massFactor) * run.v * Math.abs(run.v) + Math.sign(run.v) * 14
    if (Math.abs(run.v) > 2) run.v -= drag * dt

    // 3. Special track segments
    if (allowDrive && onLift && !onReturn) {
      // Lift-hill chain locks anti-rollback dogs and pulls strongly even on steep climbs
      const targetLift = p.liftSpeed * (1 + netInf * 0.35)
      if (run.v < targetLift) run.v = toward(run.v, targetLift, Math.max(1250, p.gravity * 2.4) * dt)
    }
    if (allowDrive && onBoost && !onReturn) {
      const dir = run.v < -120 ? -1 : 1
      const targetBoost = dir * p.boostSpeed * (1 + netInf * 0.25)
      run.v = toward(run.v, targetBoost, Math.max(1700, p.gravity * 2.6) * dt)
    }
    if (onBrake && !onReturn) {
      const targetBrake = Math.sign(run.v || 1) * Math.min(Math.abs(run.v), Math.max(150, p.liftSpeed * 1.15))
      run.v = toward(run.v, targetBrake, 520 * dt)
    }
    if (onReturn) {
      // Smooth block-section glide back to the front station along the 2.5D rear return
      const targetRet = Math.max(190, p.liftSpeed * 1.25) * (1 + netInf * 0.3)
      run.v = toward(run.v, targetRet, 460 * dt)
    }
    if (allowDrive && netInf !== 0 && !onReturn) {
      run.v += netInf * 180 * dt
    }

    // Safety cap
    run.v = Math.max(-1650, Math.min(1650, run.v))
  }

  if (p.mode === 'manual') {
    run.phase = 'manual'
    const pilotIn = run.pilot ? inputs.get(run.pilot) : undefined
    const resp = Math.max(0.1, Math.min(2.0, p.manualResponse / 100))
    const leadPt = sampleCoasterTrack(track, run.s)
    applyTrackPhysics(true)
    if (hasRiders && pilotIn) {
      // Screen-aligned manual throttle: Right (+1) drives in +s on front track (and -s when upside down / rear)
      const screenDir = leadPt.inBack ? -1 : (leadPt.tx >= -0.25 ? 1 : -1)
      const throttle = pilotIn.steer * screenDir
      const boostMul = pilotIn.boost ? 1.85 : 1.0
      if (throttle !== 0) {
        const reversing = run.v * throttle < -20
        const accel = (reversing ? 980 : 540) * resp * boostMul
        const maxManual = Math.max(p.boostSpeed, 620) * (pilotIn.boost ? 1.35 : 0.85)
        run.v = toward(run.v, throttle * maxManual, accel * dt)
      } else if (pilotIn.boost && Math.abs(run.v) > 20) {
        run.v = toward(run.v, Math.sign(run.v) * p.boostSpeed * 1.35, 620 * resp * dt)
      }
    } else if (!hasRiders && onStation) {
      run.v = toward(run.v, 0, 420 * dt)
    }
  } else {
    if (run.phase === 'manual') run.phase = p.mode === 'always' ? 'running' : 'parking'
    if (run.cooldown > 0) run.cooldown = Math.max(0, run.cooldown - dt)

    if (run.phase === 'idle') {
      run.v = toward(run.v, 0, 500 * dt)
      run.s = toward(run.s, track.stationMid, 120 * dt)
      run.lapsDone = 0
      run.passedOut = false
      if (p.mode === 'always') {
        run.phase = 'running'
        run.v = Math.max(p.liftSpeed, 220)
      } else if (hasRiders && run.cooldown <= 0) {
        if (p.boardDelay <= 0) {
          run.phase = 'running'
          run.v = Math.max(p.liftSpeed, 220)
        } else {
          run.phase = 'boarding'
          run.timer = p.boardDelay
        }
      }
    } else if (run.phase === 'boarding') {
      run.v = toward(run.v, 0, 500 * dt)
      if (p.mode === 'auto' && !hasRiders) {
        run.phase = 'idle'
        run.timer = 0
      } else {
        run.timer = Math.min(run.timer, p.boardDelay) - dt
        if (run.timer <= 0) {
          run.timer = 0
          run.lapsDone = 0
          run.passedOut = false
          run.phase = 'running'
          run.v = Math.max(p.liftSpeed, 220)
        }
      }
    } else if (run.phase === 'running') {
      applyTrackPhysics(true)
      // Launch assist when departing the station if the next segment isn't a lift/boost
      if (onStation && !run.passedOut && run.v < Math.max(190, p.liftSpeed)) {
        run.v = toward(run.v, Math.max(220, p.liftSpeed * 1.15), 420 * dt)
      }
      // Track lap progress
      const distFromStation = Math.abs(run.s - track.stationMid)
      if (distFromStation > Math.max(160, (track.stationEnd - track.stationStart) * 0.9)) {
        run.passedOut = true
      }
      if (run.passedOut && onStation && distFromStation < 55) {
        run.lapsDone += 1
        run.passedOut = false
        if (p.mode === 'auto' && run.lapsDone >= p.laps) {
          run.phase = 'parking'
        } else if (!track.closed && run.v < 0) {
          // Shuttle bounced back through station: re-launch forward for the next lap
          run.v = Math.max(p.liftSpeed, 240)
        }
      }
      // Anti-stall safeguard: if stuck completely still outside the station in auto/always, nudge along
      if (Math.abs(run.v) < 8 && !onStation) {
        run.v += (avgTy >= -0.05 ? 1 : -1) * 90 * dt
      }
    } else if (run.phase === 'parking') {
      if (p.mode === 'always') {
        run.phase = 'running'
      } else {
        // Guide smoothly to the exact station midpoint
        let diff = track.stationMid - run.s
        if (track.closed && track.totalLen > 0) {
          const half = track.totalLen / 2
          diff = ((diff + half) % track.totalLen + track.totalLen) % track.totalLen - half
        }
        const wantV = Math.max(-240, Math.min(240, diff * 2.2))
        run.v = toward(run.v, wantV, 640 * dt)
        if (Math.abs(diff) < 8 && Math.abs(run.v) < 28) {
          run.s = track.stationMid
          run.v = 0
          run.phase = 'idle'
          run.cooldown = 3
        }
      }
    }
  }

  // Integrate arc length `s`
  run.s += run.v * dt
  if (track.closed && track.totalLen > 0) {
    run.s = ((run.s % track.totalLen) + track.totalLen) % track.totalLen
  } else {
    // Open shuttle track: spring-cushioned bumpers at both ends
    if (run.s < minS) {
      run.s = minS
      run.v = Math.abs(run.v) * 0.58 + 60
    } else if (run.s > maxS) {
      run.s = maxS
      run.v = -Math.abs(run.v) * 0.58 - 60
    }
  }
}

/** Scenic camera targets while riding a roller coaster car. */
export function coasterCameraTarget(
  p: CoasterParams,
  box: Box,
  track: CoasterTrack,
  car: CoasterCarPose,
) {
  const speedFrac = Math.min(1, Math.hypot(car.vx, car.vy) / 950)
  const heightSpan = Math.max(120, track.maxY - track.minY)
  const heightFrac = Math.max(0, Math.min(1, (track.maxY - car.y) / heightSpan))
  const intensity = Math.min(1, Math.max(heightFrac * 0.85, speedFrac * 0.95))
  const zoomMult = 1 - (p.cameraZoomOut / 100) * intensity
  const cx = box.x + box.w / 2
  const speed = Math.hypot(car.vx, car.vy)
  const lookX = speed > 40 ? (car.vx / speed) * p.cameraLookAhead * Math.min(1, speed / 360) : 0
  const focusX = cx + (car.x - cx) * (p.cameraFollowCar / 100) + lookX
  const lookDown = heightFrac * 65
  return { zoomMult, focusX, lookDown, smooth: p.cameraSmooth }
}
