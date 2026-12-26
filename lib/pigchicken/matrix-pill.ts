// Pílulas da Visão Matrix: an element of the Pátio's layout (Modo editor → Efeitos). A player of this screen who
// touches one takes it: the red one turns the Visão Matrix on (lib/pigchicken/matrix-vision.ts) for its seconds or
// with no end, the blue one turns it off (every hold). A taken pill is gone and comes back after its "Volta depois
// de" seconds (0: only when the Pátio opens again). Each browser takes its own pills and has its own vision.
// Pure: params, box, touch and the clock of the taken ones; drawn by components/pigchicken/draw/matrix-pill.ts,
// taken in components/pigchicken/parquinho.tsx (rules in docs/mechanics/patio/matrix-vision.md).
import { matrixVision } from './matrix-vision'

export type PillColor = 'red' | 'blue'
export type MatrixPillParams = {
  color: PillColor
  seconds: number // "Duração" of the red one (s; 0: no end, until a blue one or another event turns it off)
  respawn: number // "Volta depois de" (s; 0: does not come back while the Pátio is open)
}
export type MatrixPillBox = { id: string; x: number; y: number; w: number; h: number; params: MatrixPillParams }

export const MATRIX_PILL_SECONDS = { min: 0, max: 600, step: 5, default: 30 } as const
export const MATRIX_PILL_RESPAWN = { min: 0, max: 300, step: 5, default: 20 } as const
// the box it takes in the layout: the capsule floats in its middle
export const MATRIX_PILL_BOX = { w: 70, h: 70 } as const
// the hold the red ones put on the vision: taking another red one starts its time again
export const MATRIX_PILL_SOURCE = 'pilula'

export const defaultMatrixPill = (color: PillColor = 'red'): MatrixPillParams => ({ color, seconds: MATRIX_PILL_SECONDS.default, respawn: MATRIX_PILL_RESPAWN.default })
const snap = (v: unknown, r: { min: number; max: number; step: number; default: number }) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.max(r.min, Math.min(r.max, Math.round(v / r.step) * r.step)) : r.default

export function normalizeMatrixPill(v: unknown): MatrixPillParams {
  const p = v && typeof v === 'object' ? v as Record<string, unknown> : {}
  return { color: p.color === 'blue' ? 'blue' : 'red', seconds: snap(p.seconds, MATRIX_PILL_SECONDS), respawn: snap(p.respawn, MATRIX_PILL_RESPAWN) }
}

/** Whether a chicken (feet at x, y; its scale) touches the pill: her body's box against the capsule's. */
export function touchesPill(pill: { x: number; y: number; w: number; h: number }, body: { x: number; y: number; scale: number }) {
  const s = body.scale || 0.5, half = 70 * s, tall = 180 * s
  const px = pill.x + pill.w / 2, py = pill.y + pill.h / 2, r = Math.min(pill.w, pill.h) * 0.32
  return body.x + half > px - r && body.x - half < px + r && body.y > py - r && body.y - tall < py + r
}

/** The pills a player takes now: the ones out (not taken, or back already) that a body touches. */
export function pillsTaken(pills: readonly MatrixPillBox[], taken: ReadonlyMap<string, number | null>, bodies: Iterable<{ x: number; y: number; scale: number }>, now: number) {
  const list = [...bodies]
  return pills.filter(p => pillOut(taken, p.id, now) && list.some(b => touchesPill(p, b)))
}

/** Whether it is out to take: never taken, or its time to come back has passed (null: not while the Pátio is open). */
export function pillOut(taken: ReadonlyMap<string, number | null>, id: string, now: number) {
  if (!taken.has(id)) return true
  const back = taken.get(id)
  return back !== null && back !== undefined && back <= now
}

/** When a pill taken now comes back (ms), or null if it does not. */
export const pillBack = (p: MatrixPillParams, now: number) => p.respawn > 0 ? now + p.respawn * 1000 : null

// ---- the pills of the Pátio open in this browser

let pills: MatrixPillBox[] = []
// the taken ones: when each comes back (null: not while the Pátio is open)
const taken = new Map<string, number | null>()
// when each was taken, for its burst
const takenAt = new Map<string, number>()

/** The Parquinho: the pills in the world now (a removed one forgets it was taken). */
export function setMatrixPills(list: MatrixPillBox[]) {
  pills = list
  for (const id of [...taken.keys()]) if (!list.some(p => p.id === id)) { taken.delete(id); takenAt.delete(id) }
}

/** Once a frame: the local players' bodies take the pills they touch (each one turns the vision on or off). */
export function stepMatrixPills(bodies: Iterable<{ x: number; y: number; scale: number }>, now: number) {
  if (!pills.length) return
  for (const p of pillsTaken(pills, taken, bodies, now)) {
    taken.set(p.id, pillBack(p.params, now))
    takenAt.set(p.id, now)
    if (p.params.color === 'red') matrixVision.on(MATRIX_PILL_SOURCE, p.params.seconds || null)
    else matrixVision.off()
  }
}

export const matrixPills = () => pills as readonly MatrixPillBox[]
export const matrixPillOut = (id: string, now: number) => pillOut(taken, id, now)
/** ms since it was taken (for its burst), or null */
export const matrixPillTakenFor = (id: string, now: number) => { const at = takenAt.get(id); return at === undefined ? null : now - at }

/** ms since a taken one came back (for its fade in), or null */
export const matrixPillBackFor = (id: string, now: number) => { const back = taken.get(id); return back === null || back === undefined || back > now ? null : now - back }

/** Leaving the Pátio: every pill is back. */
export function resetMatrixPills() { pills = []; taken.clear(); takenAt.clear() }
