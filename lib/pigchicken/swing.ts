// The melee blow (Golpe), as a pose over time. A swing goes through four phases, as fractions of the item's
// meleeTime: preparação (the wing winds back), golpe (a very fast sweep, the only moment it hits), continuação
// (it carries on past the end of the arc and slows down) and recuperação (the wing goes back to rest).
// Blows in a row alternate: down, up, horizontal (a flattened ellipse around her) and a full spin on the 4th.
// Pure functions: combat keeps the swing, the Parquinho draws its air trail, the rig turns the wing.

import { msg } from '../i18n'
const DEG = Math.PI / 180

// thrust: the estocada, straight along the aim, the wing pulled in and shot out; disengage: the same with the point going
// round under the other blade on the way (it gets past a parry, lib/pigchicken/fencing.ts)
export type SwingKind = 'down' | 'up' | 'flat' | 'spin' | 'thrust' | 'disengage'
export type SwingPhase = 'prep' | 'strike' | 'follow' | 'recover' | 'done'
// what a blow is set to: one of the moves, or "relative to the aim" (up when she aims above the horizon, down otherwise)
export type BlowKind = SwingKind | 'aim'
export const SWING_KINDS: { value: BlowKind; label: string }[] = [
  { value: 'down', label: msg("Para baixo") }, { value: 'up', label: msg("Para cima") }, { value: 'flat', label: msg("Horizontal") }, { value: 'spin', label: msg("Giro 360°") },
  { value: 'thrust', label: msg("Estocada") }, { value: 'disengage', label: msg("Estocada com passe") },
  { value: 'aim', label: msg("Relativo à mira") },
]
// the move a blow makes with this aim (screen angle, y down: a negative sine points above the horizon)
export function blowKind(kind: BlowKind, aim: number): SwingKind {
  return kind === 'aim' ? (Math.sin(aim) < -1e-9 ? 'up' : 'down') : kind
}
// the default order of a combo (each item can have its own, up to COMBO_MAX blows)
export const SWING_COMBO: SwingKind[] = ['down', 'up', 'flat', 'spin']
// the kinds with an arc of their own, that no knob changes (degrees)
export const FIXED_ARC: Partial<Record<BlowKind, number>> = { spin: 360, thrust: 30, disengage: 30 }
// every move there is, for what comes from another browser
export const SWING_MOVES: SwingKind[] = [...SWING_COMBO, 'thrust', 'disengage']
export const COMBO_MAX = 6
// one blow of a combo: its direction, the hit area's arc (degrees; the spin always 360), how long it takes (× the
// item's meleeTime), for how long after it starts the next blow is blocked (s) and how far it reaches (× the item's)
export type ComboStep = { kind: BlowKind; arc: number; time: number; cooldown: number; reach: number }
export const COMBO_ARC_MIN = 20
export const COMBO_ARC_MAX = 360
// the values the combo's lists offer (a saved one outside them is shown too) and the limits a saved one is kept in
export const COMBO_TIMES = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4]
export const COMBO_COOLDOWNS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.75, 1, 1.5, 2]
export const COMBO_REACHES = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3]
const COMBO_LIMITS = { time: [0.25, 4], cooldown: [0, 3], reach: [0.25, 3] } as const
// a blow with the plain numbers: the item's own duration and reach, no block
export const comboBlow = (kind: BlowKind, arc: number): ComboStep => ({ kind, arc: FIXED_ARC[kind] ?? arc, time: 1, cooldown: 0, reach: 1 })
// the default combo with the arcs of the blows down, up and horizontal
export function swingCombo(down: number, up = down, flat = up): ComboStep[] {
  const arcs: Partial<Record<SwingKind, number>> = { down, up, flat, spin: 360 }
  return SWING_COMBO.map(kind => comboBlow(kind, arcs[kind]!))
}
// one blow as it is kept: a known kind and a finite arc, clamped (the spin's is 360); anything else is null. The
// duration, block and reach are clamped too; one saved before they existed (or not a number) gets the plain value
export function comboStep(kind: unknown, arc: unknown, more: { time?: unknown; cooldown?: unknown; reach?: unknown } = {}): ComboStep | null {
  if (!isSwingKind(kind) || typeof arc !== 'number' || !Number.isFinite(arc)) return null
  const plain = comboBlow(kind, Math.min(COMBO_ARC_MAX, Math.max(COMBO_ARC_MIN, arc)))
  for (const k of ['time', 'cooldown', 'reach'] as const) {
    const v = more[k]
    if (typeof v === 'number' && Number.isFinite(v)) plain[k] = Math.min(COMBO_LIMITS[k][1], Math.max(COMBO_LIMITS[k][0], v))
  }
  return plain
}
// a saved combo, or null when it is not one (empty, more than COMBO_MAX blows, a bad blow). Older saves kept only
// the kinds: arcOf gives each one's arc
export function cleanCombo(v: unknown, arcOf: (kind: BlowKind) => number): ComboStep[] | null {
  if (!Array.isArray(v) || v.length < 1 || v.length > COMBO_MAX) return null
  const out = v.map(s => typeof s === 'string' ? comboStep(s, isSwingKind(s) ? arcOf(s) : NaN) : s && typeof s === 'object' ? comboStep(s.kind, s.arc, s) : null)
  return out.every(Boolean) ? out as ComboStep[] : null
}
// fractions of meleeTime; recuperação is what is left (0.40)
export const SWING_PHASES = { prep: 0.25, strike: 0.1, follow: 0.25 }
export const SWING_WINDUP = 18 * DEG // how far the wing winds back before the blow
export const SWING_OVERSHOOT = 13 * DEG // how far it carries on past the arc
export const SWING_FLAT = 0.3 // the horizontal blow's ellipse: its height over its width
export const COMBO_WINDOW = 0.45 // default s after a blow ends in which the next one carries on the combo

// the swing's state as combat keeps it. angle: the aim when it started; arc: the hit area's arc; range: the wing's
// reach; reach: wing plus the item (the hit area and the trail's radius); dir: 1 = clockwise on screen; time: the
// whole move (meleeTime); life: until the trail is gone (s); hitAt: when the blow lands (s)
export type Swing = {
  angle: number; arc: number; range: number; reach: number; t: number; time: number; wing: boolean; dir: number
  kind: SwingKind; combo: number; hitAt: number; hit: boolean; hits: number; life: number
  // the air trail: thickness at the tip (px), colour, how long it takes to dissolve (s), little curls, opacity
  trail: { width: number; color: string; time: number; wisps: number; opacity: number }
  // where it hit, relative to the shoulder (for the impact flash); t: when (s), on a Golpe desenhado that hits as it goes
  impacts: { x: number; y: number; t?: number }[]
  seed: number
  // what it hits with: the item in the wing (it wears out), damage, knockback (px/s), whether it can break, its name
  item: unknown; damage: number; push: number; durability: boolean; name: string
  // the strong blow (a staff's Atirar, let go after charging): how much of the charge it left with (0..1) and how
  // much bigger the staff is drawn while it sweeps (×, 1 = its own size)
  heavy?: boolean; charge?: number; size?: number
  // the Golpe desenhado: the move as it was drawn (the wing follows it and hits what it passes, when it passes),
  // what it already hit and when it last hit something (s)
  path?: SwingPath; struck?: Set<unknown>; lastHit?: number
  // the drawn blow this one cut short: its air keeps dissolving behind the new one (drawn only, it hits nothing)
  prev?: Swing
  // a flick's blow. held: the wing stays where the move ended while the drag goes on; fat: how much bigger than the
  // move its hit area is (0.2 = 20%)
  held?: boolean; fat?: number
  // a thrust whose point does more than the rest of the blade: how much more, from far (×)
  tip?: number
  // it answers a parry (its damage already counts it): said when it lands
  riposte?: boolean
  // a blade of light (the Bastão Jedi): the colour its wedge glows in; the other items' wedge has no glow
  glow?: string
  // the live Golpe desenhado while it is held: the blade follows the pointer and the move grows every frame. rest: s
  // without moving; dir: which way the stroke turns; from: when the stroke started (s); level: how loud its air is
  // (0..1); sent: up to when the move went out online (s)
  live?: { held: boolean; rest: number; dir: number; from: number; level: number; sent: number; moving: boolean }
}

// ---------- Golpe desenhado ----------
// The mouse's right button or the touch Punch dragged around her: while held, the pointer's angle around her is
// recorded; when let go, the wing makes that same move, at the same speed. t: s from the start; a: radians,
// unwrapped (a turn and a half is 3π), screen angle (y down)
// live: a move of "Aplica golpes seguindo o arraste do clique" (its air is the light wedge); flick: a piece of the
// drawing played at a flick while it is still held ("Aplica um golpe a cada flick do arraste"), or what was left of
// it when let go; chain: it took over from the blow before while the wing was still out (the wing does not go back
// to rest in between)
export type SwingPath = { t: number[]; a: number[]; r?: number[]; expanded?: boolean; live?: boolean; flick?: boolean; chain?: boolean }
export const DRAWN_MIN_SWEEP = 20 * DEG // a drawing that covers less than this is a simple click
export const DRAWN_MAX_TIME = 2 // s: a slower drawing is replayed faster, to fit
export const DRAWN_MIN_TIME = 0.05 // s: a flick is never quicker than this
export const DRAWN_STILL = 2 * DEG // the pointer resting before and after the move does not count as move
export const DRAWN_RECOVER = 0.15 // s for the wing to go back to rest after the move
export const DRAWN_EASE = 0.05 // s for the wing to take the blow's pose at the start

// Fit the whole sketch uniformly, so extending outwards preserves its shape within the item's reach.
// Radii are fractions of the final reach, including any charge gained before release.
// time: how long the move may take (s), DRAWN_MIN_TIME to DRAWN_MAX_TIME unless given; slow: then this many times longer
export type DrawnTime = { min: number; max: number; slow?: number }
export function sketchPath(samples: readonly { t: number; a: number; x: number; y: number }[], reach: number, grow = false, minArc = 0, time?: DrawnTime): SwingPath | null {
  if (samples.length < 2 || reach <= 0) return null
  const pts = drawnSketch(samples, samples[0].a, reach, grow)
  const distance = (i: number, j: number) => Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)
  let lo = 0, hi = pts.length - 1
  while (lo < hi && distance(lo + 1, 0) <= reach * DRAWN_STILL) lo++
  while (hi > lo && distance(hi - 1, pts.length - 1) <= reach * DRAWN_STILL) hi--
  if (hi <= lo || !pts.some((_, i) => distance(i, 0) >= Math.min(10, reach * 0.15))) return null
  const radii = pts.map(p => Math.hypot(p.x, p.y))
  const max = Math.max(reach, ...radii)
  const angles = pts.map((p, i) => ({ t: samples[i].t, a: Math.atan2(p.y, p.x) }))
  const path = drawnPath(angles, { lo, hi }, minArc, time)
  return path && { ...path, r: radii.slice(lo, hi + 1).map(r => r / max) }
}

// the samples taken while it was held (t in s, any origin; a in radians, as atan2 gives them): the move, or null
// when it covers less than DRAWN_MIN_SWEEP (a simple click)
export function drawnPath(samples: readonly { t: number; a: number }[], bounds?: { lo: number; hi: number }, minArc = 0, time?: DrawnTime): SwingPath | null {
  if (samples.length < 2) return null
  const a: number[] = [samples[0].a]
  for (let i = 1; i < samples.length; i++) {
    const prev = a[i - 1], d = Math.atan2(Math.sin(samples[i].a - prev), Math.cos(samples[i].a - prev))
    a.push(prev + d)
  }
  let lo = 0, hi = a.length - 1
  while (lo < hi && Math.abs(a[lo + 1] - a[0]) <= DRAWN_STILL) lo++
  while (hi > lo && Math.abs(a[hi - 1] - a[a.length - 1]) <= DRAWN_STILL) hi--
  if (bounds) ({ lo, hi } = bounds)
  const as = a.slice(lo, hi + 1), ts = samples.slice(lo, hi + 1).map(s => s.t)
  if (as.length < 2 || (!bounds && Math.max(...as) - Math.min(...as) < DRAWN_MIN_SWEEP)) return null
  const span = ts[ts.length - 1] - ts[0]
  const tMin = time ? Math.max(0.01, time.min) : DRAWN_MIN_TIME, tMax = time ? Math.max(tMin, time.max) : DRAWN_MAX_TIME
  const slow = time?.slow ?? 1
  const k = slow * (span > tMax ? tMax / span : span < tMin ? tMin / Math.max(1e-6, span) : 1)
  // (samples at the same instant are spread a little, so the move always goes forward in time)
  const t: number[] = []
  ts.forEach((v, i) => t.push(Math.max((v - ts[0]) * k, i ? t[i - 1] + 1e-4 : 0)))
  if (span === 0) t.forEach((_, i) => { t[i] = tMin * slow * i / (t.length - 1) })
  // Expand only accepted gestures, around the midpoint of their unwrapped angular range.
  const low = Math.min(...as), width = Math.max(...as) - low
  const target = minArc * Math.PI / 180
  if (width < target) {
    const center = low + width / 2
    // A purely radial drag has no preferred turn. Sweep forward in time.
    return { t, expanded: true, a: as.map((angle, i) => center + target *
      (width < 1e-6 ? t[i] / t[t.length - 1] - 0.5 : (angle - center) / width)) }
  }
  return { t, a: as }
}
export const pathEnd = (p: SwingPath) => p.t[p.t.length - 1]

// ---------- Golpe seguindo o arraste ----------
// How a Golpe desenhado plays (each item's "Arraste do golpe"). live: while the button or the finger is held, the blade
// is the pointer itself, like a sword of light (or a fruit-slicing game): it follows the drawing in real time, a little
// smoothed, and what it sweeps each frame (a wedge from the hand to the tip, a little bigger than it looks) hits and
// rebates whatever it touches while it moves, slow or fast. flick: while held, each flick (a quicker stroke one way)
// plays the drawing since the drag began (or since the last flick's blow) as a blow, in the item's Duração do golpe
// no flick; held on, it records again from there, and what is left is played when let go. replay: the whole drawing
// is played once, when let go
export type DrawnMode = 'flick' | 'live' | 'replay'
export const DRAWN_MODES: { value: DrawnMode; label: string }[] = [
  { value: 'flick', label: msg("Aplica um golpe a cada flick do arraste") },
  { value: 'live', label: msg("Aplica golpes seguindo o arraste do clique") },
  { value: 'replay', label: msg("Repete à risca o movimento do golpe após o clique soltar") },
]
export const isDrawnMode = (v: unknown): v is DrawnMode => DRAWN_MODES.some(m => m.value === v)
export const LIVE_FOLLOW = 0.03 // s: how far behind the pointer the blade runs (its smoothing)
export const LIVE_RADIUS_MIN = 0.5 // the blade never pulls in to less than this share of the reach
export const LIVE_HIT_GROW = 1.12 // the hit area reaches this much beyond the blade's tip
export const LIVE_HIT_PAD = 8 * DEG // and this much more on each side of what it swept
export const LIVE_MOVING = 0.8 // rad/s (or reaches per s, in and out): slower than this the blade rests and hits nothing
export const LIVE_REST = 0.12 // s resting: the next move is a new stroke (it can hit the same things again)
export const LIVE_KEEP = 0.6 // s of the move kept while held
export const LIVE_WEDGE = 0.06 // s: the light wedge is what the blade swept in this long (a film frame's blur)
export const LIVE_NET = 0.1 // s: online, the move goes out in pieces this long
// the tip's speed (px/s) from which the air starts to sound, and at which it is loudest
export const LIVE_SOUND_FROM = 120, LIVE_SOUND_FULL = 1800

// where the blade goes now: the pointer's angle around her shoulder and, with the item's "Golpe acompanha trajetória
// desenhada", the share of the reach its distance gives (its distance over the drag's first one, or the reach when it
// started closer; at least LIVE_RADIUS_MIN). Null until the drawing's miniature moved enough to be a move
export function liveTarget(samples: readonly { t: number; a: number; x: number; y: number }[], reach: number, grow = false, follow = true) {
  if (samples.length < 2 || reach <= 0) return null
  const pts = drawnSketch(samples, samples[0].a, reach, grow)
  const min = Math.min(10, reach * 0.15)
  if (!pts.some(p => Math.hypot(p.x - pts[0].x, p.y - pts[0].y) >= min)) return null
  const first = samples[0], end = samples[samples.length - 1]
  if (!follow) return { a: end.a, r: 1 }
  const far = Math.max(grow ? 1e-6 : reach, Math.hypot(first.x, first.y))
  return { a: end.a, r: Math.max(LIVE_RADIUS_MIN, Math.min(1, Math.hypot(end.x, end.y) / far)) }
}
// the blade one frame later: it goes after the target the short way round (the angle stays unwrapped)
export function followBlade(cur: { a: number; r: number }, target: { a: number; r: number }, dt: number) {
  const k = 1 - Math.exp(-Math.max(0, dt) / LIVE_FOLLOW)
  const d = Math.atan2(Math.sin(target.a - cur.a), Math.cos(target.a - cur.a))
  return { a: cur.a + d * k, r: cur.r + (target.r - cur.r) * k }
}
// how loud the air is for a tip moving this fast (0..1)
export function liveLevel(speed: number) {
  return clamp01((speed - LIVE_SOUND_FROM) / (LIVE_SOUND_FULL - LIVE_SOUND_FROM))
}
// the light wedge of a live move at its time t: the blade's positions over the last LIVE_WEDGE (from the oldest to
// now), null when it barely moved. Once let go, it closes up on the last position
export function liveWedge(p: SwingPath, t: number) {
  const head = Math.min(t, pathEnd(p)), tail = Math.max(p.t[0], t - LIVE_WEDGE)
  if (head - tail <= 1e-4) return null
  const pts = pathPoints(p, tail, head)
  const turn = pts.reduce((m, q) => Math.max(m, Math.abs(q.a - pts[0].a)), 0)
  const pull = pts.reduce((m, q) => Math.max(m, Math.abs(q.r - pts[0].r)), 0)
  return turn < 0.01 && pull < 0.02 ? null : pts
}
// keeps the move only from `from` (s) on, so a long hold does not pile it up
export function trimPath(p: SwingPath, from: number) {
  let i = 0
  while (i < p.t.length - 2 && p.t[i + 1] <= from) i++
  if (i) { p.t.splice(0, i); p.a.splice(0, i); p.r?.splice(0, i) }
}
// ---------- Golpe a cada flick ----------
// how long an item's flick may take, and what is played when let go (the drawing's usual limits), both by its Peso no flick (1.3 takes 30% longer)
export const flickTimes = (d: { drawnFlickMin: number; drawnFlickMax: number; drawnWeight: number }): { flick: DrawnTime; rest: DrawnTime } => {
  const slow = d.drawnWeight || 1
  return { flick: { min: d.drawnFlickMin, max: d.drawnFlickMax, slow }, rest: { min: DRAWN_MIN_TIME, max: DRAWN_MAX_TIME, slow } }
}
// the wing stays where the move ended one frame more: it goes back only DRAWN_RECOVER after the last of these
export function holdSwing(sw: Pick<Swing, 't' | 'time' | 'life'>) {
  sw.time = Math.max(sw.time, sw.t + DRAWN_RECOVER)
  sw.life = Math.max(sw.life, sw.time)
}
// the move starting from where the wing already is: the difference to the drawing's start closes over its first half,
// the short way round, so it still ends the way it was drawn
export function joinPath(p: SwingPath, from: { a: number; r: number }): SwingPath {
  const turn = Math.atan2(Math.sin(from.a - p.a[0]), Math.cos(from.a - p.a[0])), pull = p.r ? from.r - p.r[0] : 0
  const over = pathEnd(p) / 2
  const left = (t: number) => 1 - easeInOut(clamp01(t / Math.max(1e-6, over)))
  return { ...p, a: p.a.map((a, i) => a + turn * left(p.t[i])), ...(p.r ? { r: p.r.map((r, i) => clamp01(r + pull * left(p.t[i]))) } : {}) }
}
export const FLICK_SPEED = 900 // px/s of the pointer (over FLICK_WINDOW) from which a stroke is a flick
export const FLICK_WINDOW = 0.04 // s the speed is measured over
export const FLICK_SLOW = 0.5 // the flick is over once its speed falls under this share of FLICK_SPEED
export const FLICK_TURN = 75 * DEG // or once the pointer turns this much off the flick's way
export const FLICK_LONG = 0.25 // s: or once it lasted this long
export const FLICK_MIN = 24 // px: a shorter flick is a tremor, not a flick
// the drawing (pointer px) since `from`: the index where its first flick ended, or null while there is none, or the
// one there is is still going
export function flickEnd(samples: readonly { t: number; x: number; y: number }[], from = 0): number | null {
  let j = from, start = -1, dx = 0, dy = 0
  for (let i = from + 1; i < samples.length; i++) {
    const s = samples[i]
    while (j + 1 < i && samples[j + 1].t <= s.t - FLICK_WINDOW) j++
    const back = samples[j], dt = s.t - back.t
    const speed = dt > 1e-6 ? Math.hypot(s.x - back.x, s.y - back.y) / dt : 0
    if (start < 0) {
      if (speed < FLICK_SPEED) continue
      start = j; dx = s.x - back.x; dy = s.y - back.y
      continue
    }
    const p = samples[i - 1], sx = s.x - p.x, sy = s.y - p.y
    const off = Math.hypot(sx, sy) > 1e-6 ? Math.abs(Math.atan2(dx * sy - dy * sx, dx * sx + dy * sy)) : 0
    if (speed < FLICK_SPEED * FLICK_SLOW || off > FLICK_TURN || s.t - samples[start].t > FLICK_LONG) {
      const end = off > FLICK_TURN ? i - 1 : i
      if (Math.hypot(samples[end].x - samples[start].x, samples[end].y - samples[start].y) >= FLICK_MIN) return end
      start = -1
      continue
    }
    dx += sx; dy += sy
  }
  return null
}
// the drawing's preview when the item does not simplify it (its "Simplificar raio do golpe" off): a miniature of the
// pointer's own path, starting on the blow's reach where the drawing started and then copying its shape. pts: where
// the pointer was, frame by frame, relative to her shoulder when it started (any unit); a0: the first angle drawn;
// grow: scale the drawing so its start lands on the reach even when it is smaller (the touch Punch, whose drag around
// the button stands for the move around her); otherwise it is only ever shrunk. Points relative to the shoulder
export function drawnSketch(pts: readonly { x: number; y: number }[], a0: number, reach: number, grow = false) {
  if (!pts.length) return []
  const p0 = pts[0], d0 = Math.hypot(p0.x, p0.y)
  const k = d0 < 1e-6 ? 1 : grow ? reach / d0 : Math.min(1, reach / d0)
  const sx = Math.cos(a0) * reach, sy = Math.sin(a0) * reach
  return pts.map(p => ({ x: sx + (p.x - p0.x) * k, y: sy + (p.y - p0.y) * k }))
}
// the drawn angle at t (s from the start), held at the ends
export function pathAngle(p: SwingPath, t: number) { return pathPoint(p, t).a }
export function pathPoint(p: SwingPath, t: number) {
  if (t <= 0) return { a: p.a[0], r: p.r?.[0] ?? 1 }
  const n = p.t.length - 1
  if (t >= p.t[n]) return { a: p.a[n], r: p.r?.[n] ?? 1 }
  let i = 1
  while (p.t[i] < t) i++
  const k = (t - p.t[i - 1]) / Math.max(1e-6, p.t[i] - p.t[i - 1])
  const a = p.a[i - 1] + (p.a[i] - p.a[i - 1]) * k
  if (!p.r) return { a, r: 1 }
  const x = Math.cos(p.a[i - 1]) * p.r[i - 1] * (1 - k) + Math.cos(p.a[i]) * p.r[i] * k
  const y = Math.sin(p.a[i - 1]) * p.r[i - 1] * (1 - k) + Math.sin(p.a[i]) * p.r[i] * k
  return { a: a + Math.atan2(y * Math.cos(a) - x * Math.sin(a), x * Math.cos(a) + y * Math.sin(a)), r: Math.hypot(x, y) }
}
// the lowest and highest angle the move passes between t0 and t1
export function pathSpan(p: SwingPath, t0: number, t1: number) {
  let lo = Math.min(pathAngle(p, t0), pathAngle(p, t1)), hi = Math.max(pathAngle(p, t0), pathAngle(p, t1))
  for (let i = 0; i < p.t.length; i++) if (p.t[i] > t0 && p.t[i] < t1) { lo = Math.min(lo, p.a[i]); hi = Math.max(hi, p.a[i]) }
  return { lo, hi }
}
// the drawn trail: the angles the air shows, from the tail to the head, and how far it has faded (0..1). The whole
// drawing up to the wing stays while it moves; once the move ends it dissolves from the tail in trail.time
export function pathTrail(sw: Pick<Swing, 't' | 'trail'> & { path: SwingPath }) {
  const end = pathEnd(sw.path), head = Math.min(sw.t, end)
  const fade = sw.t <= end ? 0 : clamp01((sw.t - end) / Math.max(0.05, sw.trail.time))
  if (fade >= 1) return null
  const tail = end * fade * fade
  if (tail >= head) return null
  const points = sw.path.r ? pathPoints(sw.path, tail, head) : undefined
  return { angles: points?.map(p => p.a) ?? pathAngles(sw.path, tail, head), radii: points?.map(p => p.r), fade }
}
export function pathPoints(p: SwingPath, start: number, end: number) {
  const out = [pathPoint(p, start)]
  p.t.forEach((t, i) => { if (t > start && t < end) out.push({ a: p.a[i], r: p.r?.[i] ?? 1 }) })
  out.push(pathPoint(p, end))
  return out
}
// the drawn angles between two instants, at most `step` radians apart (every turn the drawing made in between too)
export function pathAngles(p: SwingPath, t0: number, t1: number, step = 0.06) {
  const stops = [t0, ...p.t.filter(t => t > t0 && t < t1), t1], out: number[] = [pathAngle(p, t0)]
  for (let i = 1; i < stops.length; i++) {
    const a = pathAngle(p, stops[i - 1]), b = pathAngle(p, stops[i]), n = Math.max(1, Math.ceil(Math.abs(b - a) / step))
    for (let j = 1; j <= n; j++) out.push(a + (b - a) * j / n)
  }
  return out
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const easeOut = (k: number) => 1 - (1 - k) * (1 - k)
const easeInOut = (k: number) => k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k)

// the next blow of a combo (its place in the order): within the window it carries on, after a longer pause it
// starts over
export function nextCombo(prev: number, gap: number, window: number, length: number) {
  return gap <= window ? (prev + 1) % Math.max(1, length) : 0
}
export const isSwingKind = (v: unknown): v is BlowKind => SWING_KINDS.some(k => k.value === v)

export function swingHitAt(time: number) { return time * SWING_PHASES.prep }

// the whole sweep of a kind (radians): the spin goes all the way round; the horizontal blow covers at least a half turn
export function swingSweep(kind: SwingKind, arc: number) {
  if (kind === 'spin') return Math.PI * 2
  if (kind === 'flat') return Math.max(arc, 200 * DEG)
  if (kind === 'thrust' || kind === 'disengage') return 0
  return arc
}

// ---------- the thrust ----------
export const THRUST_BACK = 0.3 // how much of the wing's reach is left with the arm pulled in, before it shoots out
export const THRUST_PASS = 20 * DEG // how far under the line the point of a disengage goes
// how far the wing is stretched along the thrust (0..1 of its reach): in through the preparação, out in the golpe, held
// out in the continuação
export function thrustReach(t: number, time: number) {
  const { phase, k } = swingPhase(t, time)
  if (phase === 'prep') return 1 - (1 - THRUST_BACK) * easeOut(k)
  return phase === 'strike' ? THRUST_BACK + (1 - THRUST_BACK) * easeOut(k) : 1
}
// how far off the line a disengage points: under the other blade while the arm comes in, on the line again when it lands
function thrustPass(t: number, time: number) {
  const { phase, k } = swingPhase(t, time)
  return phase === 'prep' ? Math.sin(Math.PI * 0.5 * k) : phase === 'strike' ? Math.cos(Math.PI * 0.5 * k) : 0
}

export function swingPhase(t: number, time: number): { phase: SwingPhase; k: number } {
  const p = SWING_PHASES
  const a = time * p.prep, b = a + time * p.strike, c = b + time * p.follow
  if (t < a) return { phase: 'prep', k: clamp01(t / Math.max(1e-6, a)) }
  if (t < b) return { phase: 'strike', k: clamp01((t - a) / Math.max(1e-6, b - a)) }
  if (t < c) return { phase: 'follow', k: clamp01((t - b) / Math.max(1e-6, c - b)) }
  if (t < time) return { phase: 'recover', k: clamp01((t - c) / Math.max(1e-6, time - c)) }
  return { phase: 'done', k: 1 }
}

// how far along the sweep the blow is at t (radians from the start of the arc): negative while winding back,
// the sweep at the end of the golpe, past it in the continuação
export function swingProgress(t: number, time: number, sweep: number) {
  const { phase, k } = swingPhase(t, time)
  if (phase === 'prep') return -SWING_WINDUP * easeOut(k)
  if (phase === 'strike') return -SWING_WINDUP + (sweep + SWING_WINDUP) * k * (0.6 + 0.4 * k)
  if (phase === 'follow') return sweep + SWING_OVERSHOOT * easeOut(k)
  return sweep + SWING_OVERSHOOT
}

// the wing's pose now: the screen angle it points at, how far it reaches (px), how much of the swing pose the rig
// takes over the rest pose (0..1) and, for the horizontal blow, whether it passes behind her
export function swingPose(sw: Pick<Swing, 'angle' | 'arc' | 'dir' | 'kind' | 't' | 'time' | 'range' | 'path'> & { reach?: number }) {
  // the Golpe desenhado: the wing on the drawing, taking the pose at once and going back to rest after it
  if (sw.path) {
    // (it goes back in the last DRAWN_RECOVER of its time: later than the move's end when the wing was held out)
    const end = pathEnd(sw.path), back = Math.max(end, sw.time - DRAWN_RECOVER), k = clamp01((sw.t - back) / Math.max(1e-6, sw.time - back))
    const blend = sw.t >= sw.time ? 0 : sw.t <= end ? (sw.path.chain ? 1 : easeOut(clamp01(sw.t / DRAWN_EASE))) : 1 - easeInOut(k)
    const phase: SwingPhase = sw.t >= sw.time ? 'done' : sw.t <= end ? 'strike' : 'recover'
    const point = pathPoint(sw.path, sw.t)
    return { angle: point.a, reach: sw.range - (sw.reach ?? sw.range) * (1 - point.r), blend, phase, behind: false }
  }
  const { phase, k } = swingPhase(sw.t, sw.time)
  if (sw.kind === 'thrust' || sw.kind === 'disengage') {
    const blend = phase === 'prep' ? easeOut(k) : phase === 'recover' ? 1 - easeInOut(k) : phase === 'done' ? 0 : 1
    const pass = sw.kind === 'disengage' ? sw.dir * THRUST_PASS * thrustPass(sw.t, sw.time) : 0
    return { angle: sw.angle + pass, reach: sw.range * thrustReach(sw.t, sw.time), blend, phase, behind: false }
  }
  const sweep = swingSweep(sw.kind, sw.arc)
  const p = swingProgress(sw.t, sw.time, sweep)
  const blend = phase === 'prep' ? easeOut(k) : phase === 'recover' ? 1 - easeInOut(k) : phase === 'done' ? 0 : 1
  if (sw.kind === 'flat') {
    const e = ellipsePoint(sw.angle, sw.dir, -sweep / 2 + p)
    return { angle: Math.atan2(e.y, e.x), reach: sw.range * Math.hypot(e.x, e.y), blend, phase, behind: e.z < 0 }
  }
  return { angle: sw.angle - sw.dir * sweep / 2 + sw.dir * p, reach: sw.range, blend, phase, behind: false }
}

// a point on the horizontal blow's ellipse (unit radius), phi = 0 at the aim; z < 0: behind her
export function ellipsePoint(aim: number, dir: number, phi: number) {
  const ux = Math.cos(aim), uy = Math.sin(aim), vx = -uy * dir, vy = ux * dir
  const c = Math.cos(phi), s = Math.sin(phi)
  return { x: ux * c + vx * s * SWING_FLAT, y: uy * c + vy * s * SWING_FLAT, z: s }
}

// the trail: the stretch of the sweep the air still shows (radians from the start of the arc). The head follows the
// blow; the tail starts where the golpe started and runs after the head, dissolving from behind in trail.time
export function trailSpan(sw: Pick<Swing, 'arc' | 'kind' | 't' | 'time' | 'hitAt' | 'trail'>) {
  if (sw.t < sw.hitAt) return null
  const sweep = swingSweep(sw.kind, sw.arc)
  const head = Math.max(0, swingProgress(sw.t, sw.time, sweep))
  const age = sw.t - sw.hitAt
  const fade = clamp01(age / Math.max(0.02, sw.trail.time))
  if (fade >= 1) return null
  const tail = head * (fade * fade)
  return { tail, head, fade, sweep }
}

// how long a swing stays: the move itself or until its trail is gone
export function swingLife(time: number, trailTime: number) { return Math.max(time, swingHitAt(time) + trailTime) }

// A blow of the main player's combo, told to whoever listens (the Itens panel's combo window bar). Nothing is sent
// while nobody listens. busy: how long until the window starts counting (the move and the block, s); window: s
export type ComboBlowEvent = { heavy?: boolean; busy: number; window: number }
const comboListeners = new Set<(e: ComboBlowEvent) => void>()
export function announceComboBlow(e: () => ComboBlowEvent) { if (comboListeners.size) { const v = e(); comboListeners.forEach(fn => fn(v)) } }
export function subscribeComboBlow(fn: (e: ComboBlowEvent) => void) { comboListeners.add(fn); return () => { comboListeners.delete(fn) } }
