// The melee blow (Golpe), as a pose over time. A swing goes through four phases, as fractions of the item's
// meleeTime: preparação (the wing winds back), golpe (a very fast sweep, the only moment it hits), continuação
// (it carries on past the end of the arc and slows down) and recuperação (the wing goes back to rest).
// Blows in a row alternate: down, up, horizontal (a flattened ellipse around her) and a full spin on the 4th.
// Pure functions: combat keeps the swing, the Parquinho draws its air trail, the rig turns the wing.

import { msg } from '../i18n'
const DEG = Math.PI / 180

export type SwingKind = 'down' | 'up' | 'flat' | 'spin'
export type SwingPhase = 'prep' | 'strike' | 'follow' | 'recover' | 'done'
// what a blow is set to: one of the moves, or "relative to the aim" (up when she aims above the horizon, down otherwise)
export type BlowKind = SwingKind | 'aim'
export const SWING_KINDS: { value: BlowKind; label: string }[] = [
  { value: 'down', label: msg("Para baixo") }, { value: 'up', label: msg("Para cima") }, { value: 'flat', label: msg("Horizontal") }, { value: 'spin', label: msg("Giro 360°") },
  { value: 'aim', label: msg("Relativo à mira") },
]
// the move a blow makes with this aim (screen angle, y down: a negative sine points above the horizon)
export function blowKind(kind: BlowKind, aim: number): SwingKind {
  return kind === 'aim' ? (Math.sin(aim) < -1e-9 ? 'up' : 'down') : kind
}
// the default order of a combo (each item can have its own, up to COMBO_MAX blows)
export const SWING_COMBO: SwingKind[] = ['down', 'up', 'flat', 'spin']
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
export const comboBlow = (kind: BlowKind, arc: number): ComboStep => ({ kind, arc: kind === 'spin' ? 360 : arc, time: 1, cooldown: 0, reach: 1 })
// the default combo with the arcs of the blows down, up and horizontal
export function swingCombo(down: number, up = down, flat = up): ComboStep[] {
  const arcs: Record<SwingKind, number> = { down, up, flat, spin: 360 }
  return SWING_COMBO.map(kind => comboBlow(kind, arcs[kind]))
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
}

// ---------- Golpe desenhado ----------
// The mouse's right button or the touch Punch dragged around her: while held, the pointer's angle around her is
// recorded; when let go, the wing makes that same move, at the same speed. t: s from the start; a: radians,
// unwrapped (a turn and a half is 3π), screen angle (y down)
// live: a blow of "Aplica golpes seguindo o arraste do clique" (its sound lasts as long as its move); chain: it took
// over from the blow before while the wing was still out (the wing does not go back to rest in between)
export type SwingPath = { t: number[]; a: number[]; r?: number[]; expanded?: boolean; live?: boolean; chain?: boolean }
export const DRAWN_MIN_SWEEP = 20 * DEG // a drawing that covers less than this is a simple click
export const DRAWN_MAX_TIME = 2 // s: a slower drawing is replayed faster, to fit
export const DRAWN_MIN_TIME = 0.05 // s: a flick is never quicker than this
export const DRAWN_STILL = 2 * DEG // the pointer resting before and after the move does not count as move
export const DRAWN_RECOVER = 0.15 // s for the wing to go back to rest after the move
export const DRAWN_EASE = 0.05 // s for the wing to take the blow's pose at the start

// Fit the whole sketch uniformly, so extending outwards preserves its shape within the item's reach.
// Radii are fractions of the final reach, including any charge gained before release.
export function sketchPath(samples: readonly { t: number; a: number; x: number; y: number }[], reach: number, grow = false, minArc = 0): SwingPath | null {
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
  const path = drawnPath(angles, { lo, hi }, minArc)
  return path && { ...path, r: radii.slice(lo, hi + 1).map(r => r / max) }
}

// the samples taken while it was held (t in s, any origin; a in radians, as atan2 gives them): the move, or null
// when it covers less than DRAWN_MIN_SWEEP (a simple click)
export function drawnPath(samples: readonly { t: number; a: number }[], bounds?: { lo: number; hi: number }, minArc = 0): SwingPath | null {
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
  const k = span > DRAWN_MAX_TIME ? DRAWN_MAX_TIME / span : span < DRAWN_MIN_TIME ? DRAWN_MIN_TIME / Math.max(1e-6, span) : 1
  // (samples at the same instant are spread a little, so the move always goes forward in time)
  const t: number[] = []
  ts.forEach((v, i) => t.push(Math.max((v - ts[0]) * k, i ? t[i - 1] + 1e-4 : 0)))
  if (span === 0) t.forEach((_, i) => { t[i] = DRAWN_MIN_TIME * i / (t.length - 1) })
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
// How a Golpe desenhado plays (each item's "Arraste do golpe"): live, a blow starts while the button or the finger is
// still held, every so much of the drawing (and at once on a flick or a pause); replay, the whole drawing is played
// once, when it is let go
export type DrawnMode = 'live' | 'replay'
export const DRAWN_MODES: { value: DrawnMode; label: string }[] = [
  { value: 'live', label: msg("Aplica golpes seguindo o arraste do clique") },
  { value: 'replay', label: msg("Repete à risca o movimento do golpe após o clique soltar") },
]
export const isDrawnMode = (v: unknown): v is DrawnMode => DRAWN_MODES.some(m => m.value === v)
// in fractions of the blow's reach (the miniature's px over it): a blow every LIVE_STEP of drawing; on a pause or at the
// end of a flick, LIVE_MIN is enough; after blows, what is left when it is let go needs LIVE_LAST
export const LIVE_STEP = 0.45
export const LIVE_MIN = 0.18
export const LIVE_LAST = 0.1
export const LIVE_FLICK = 6 // reaches per s: faster than this is a flick
export const LIVE_FLICK_PACE = 0.75 // a flick's blow takes this share of the time it was drawn in (and the most a
// stretch that waited for the last blow is sped up, to catch up with the pointer)
export const LIVE_FLICK_SPAN = 0.15 // s: a flick still going on is cut into blows this long
export const LIVE_REST = 0.08 // s without moving (more than LIVE_STILL of the reach) is a pause
export const LIVE_STILL = 0.03
export const LIVE_SMOOTH = 0.4 // how far each point goes towards the middle of its neighbours, LIVE_PASSES times
export const LIVE_PASSES = 3

// a drawing a little rounder: each point goes towards the middle of its neighbours (the ends stay)
export function smoothSketch(pts: readonly { x: number; y: number }[], k = LIVE_SMOOTH, passes = LIVE_PASSES) {
  let cur = pts.map(p => ({ x: p.x, y: p.y }))
  for (let n = 0; n < passes && cur.length > 2; n++) {
    cur = cur.map((p, i) => i === 0 || i === cur.length - 1 ? p
      : { x: p.x + k * ((cur[i - 1].x + cur[i + 1].x) / 2 - p.x), y: p.y + k * ((cur[i - 1].y + cur[i + 1].y) / 2 - p.y) })
  }
  return cur
}
// the live drawing's points, relative to her shoulder: the miniature (follow) or the angles on the reach, rounder
export function liveSketch(samples: readonly { t: number; a: number; x: number; y: number }[], reach: number, grow = false, follow = true) {
  if (!samples.length) return []
  const raw = follow ? drawnSketch(samples, samples[0].a, reach, grow) : samples.map(s => ({ x: Math.cos(s.a) * reach, y: Math.sin(s.a) * reach }))
  return smoothSketch(raw)
}
// a stretch of the live drawing as a blow's move (null when nothing in it moves). first: the drawing's only blow,
// let go: it needs what a replayed drawing needs to be a move, and takes the minimum arc; pace: × its time
function livePath(pts: readonly { x: number; y: number }[], ts: readonly number[], reach: number, follow: boolean, first: boolean, minArc: number, pace: number): SwingPath | null {
  if (pts.length < 2) return null
  const dist = (i: number, j: number) => Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y)
  let lo = 0, hi = pts.length - 1
  while (lo < hi && dist(lo + 1, 0) <= reach * DRAWN_STILL) lo++
  while (hi > lo && dist(hi - 1, pts.length - 1) <= reach * DRAWN_STILL) hi--
  if (hi <= lo) return null
  if (first && follow && !pts.some((_, i) => dist(i, 0) >= Math.min(10, reach * 0.15))) return null
  const angles = pts.map((p, i) => ({ t: ts[i], a: Math.atan2(p.y, p.x) }))
  let path: SwingPath | null
  if (follow) {
    const radii = pts.map(p => Math.hypot(p.x, p.y)), max = Math.max(reach, ...radii)
    const p = drawnPath(angles, { lo, hi }, first ? minArc : 0)
    path = p && { ...p, r: radii.slice(lo, hi + 1).map(r => r / max) }
  } else path = first ? drawnPath(angles, undefined, minArc) : drawnPath(angles, { lo, hi })
  if (!path) return null
  const end = pathEnd(path), k = Math.max(pace, DRAWN_MIN_TIME / Math.max(1e-6, end))
  return { ...path, t: path.t.map(t => t * Math.min(1, k)), live: true }
}
// how fast the drawing went at point i (reaches per s), over at least the last 40 ms (never before `from`)
function liveSpeed(pts: readonly { x: number; y: number }[], ts: readonly number[], i: number, from: number, reach: number) {
  let j = i
  while (j > from && ts[i] - ts[j] < 0.04) j--
  const dt = ts[i] - ts[j]
  return dt > 1e-6 ? Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) / dt / reach : 0
}
// One frame of the live Golpe desenhado. samples: the whole drawing so far; from: where the part not played yet
// starts. ready: a blow can start now (no interval holding it); busy: the last blow is still moving (only a flick cuts
// it short); end: it was let go; blows: how many it already gave. Gives the blow to start now (or null) and where
// the part not played starts after it
export function liveStep(samples: readonly { t: number; a: number; x: number; y: number }[], from: number,
  o: { reach: number; grow?: boolean; follow?: boolean; ready: boolean; busy: boolean; end?: boolean; blows: number; minArc?: number }): { path: SwingPath | null; from: number; flick: boolean } {
  const n = samples.length - 1, R = o.reach, follow = o.follow ?? true
  if (n < 1 || R <= 0 || from >= n) return { path: null, from: Math.max(0, Math.min(from, n)), flick: false }
  const pts = liveSketch(samples, R, o.grow, follow), ts = samples.map(s => s.t)
  let len = 0, peak = 0
  for (let i = from + 1; i <= n; i++) {
    len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
    peak = Math.max(peak, liveSpeed(pts, ts, i, from, R))
  }
  const flick = peak >= LIVE_FLICK
  const seg = (first: boolean, pace: number) => livePath(pts.slice(from, n + 1), ts.slice(from, n + 1), R, follow, first, o.minArc ?? 0, pace)
  // a flick plays faster; a stretch longer than a step (it waited for the last blow) too, to catch up
  const pace = flick ? LIVE_FLICK_PACE : Math.max(LIVE_FLICK_PACE, Math.min(1, LIVE_STEP * R / Math.max(1e-6, len)))
  if (o.end) {
    const first = o.blows === 0
    return { path: first || len >= LIVE_LAST * R ? seg(first, pace) : null, from: n, flick }
  }
  // since when the drawing rests (no point farther than LIVE_STILL from the last one)
  let rest = n
  while (rest > from && Math.hypot(pts[rest - 1].x - pts[n].x, pts[rest - 1].y - pts[n].y) <= LIVE_STILL * R) rest--
  const still = ts[n] - ts[rest] >= LIVE_REST
  // a little shaking during a pause is not drawing: it is left out
  if (len < LIVE_MIN * R) return { path: null, from: still ? n : from, flick: false }
  const now = liveSpeed(pts, ts, n, from, R)
  const may = o.ready && (!o.busy || flick)
  // while a flick goes on it is not cut by its length (only after LIVE_FLICK_SPAN): it gives one blow when it ends
  const flicking = now >= LIVE_FLICK, span = ts[n] - ts[from]
  const cut = may && (still || (flicking ? span >= LIVE_FLICK_SPAN : len >= LIVE_STEP * R || (flick && now < peak * 0.5)))
  if (!cut) return { path: null, from, flick }
  const path = seg(false, pace)
  return path ? { path, from: n, flick } : { path: null, from, flick }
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
  return arc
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
    const end = pathEnd(sw.path), k = clamp01((sw.t - end) / Math.max(1e-6, sw.time - end))
    const blend = sw.t >= sw.time ? 0 : sw.t <= end ? (sw.path.chain ? 1 : easeOut(clamp01(sw.t / DRAWN_EASE))) : 1 - easeInOut(k)
    const phase: SwingPhase = sw.t >= sw.time ? 'done' : sw.t <= end ? 'strike' : 'recover'
    const point = pathPoint(sw.path, sw.t)
    return { angle: point.a, reach: sw.range - (sw.reach ?? sw.range) * (1 - point.r), blend, phase, behind: false }
  }
  const sweep = swingSweep(sw.kind, sw.arc)
  const { phase, k } = swingPhase(sw.t, sw.time)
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
