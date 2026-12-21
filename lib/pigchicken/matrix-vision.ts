// Visão Matrix: the Pátio drawn the way Neo sees it once he "wakes up": the whole scene turned to neon green glyphs
// raining down. Game events turn it on, each one for some seconds or with no end (until an event turns it off).
// Each event holds it by its own name (`source`): the vision stays while any hold is on; a new hold of the same name
// replaces the old one (its time starts again); turning off a name drops only that hold, turning off with no name
// drops them all. Drawn by components/pigchicken/matrix-vision.tsx (rules in docs/mechanics/patio/matrix-vision.md).

/** until: ms (performance.now clock) when the hold ends; null: no end */
export type MatrixHold = { source: string; until: number | null }
export type MatrixState = { holds: MatrixHold[]; fadeEnd: number }

/** how long the vision takes to come in and go away (ms): the interface stays above it for this long after it ends */
export const MATRIX_FADE_MS = 900
/** the longest a timed hold can last (s) */
export const MATRIX_MAX_SECONDS = 3600

export const emptyMatrix = (): MatrixState => ({ holds: [], fadeEnd: 0 })

const live = (h: MatrixHold, now: number) => h.until === null || h.until > now

/** Turns it on for `source`: for `seconds` (> 0) or, with none (or 0), until something turns it off. */
export function matrixOn(state: MatrixState, source: string, now: number, seconds?: number | null): MatrixState {
  const s = typeof seconds === 'number' && Number.isFinite(seconds) && seconds > 0 ? Math.min(MATRIX_MAX_SECONDS, seconds) : null
  const holds = state.holds.filter(h => h.source !== source && (h.until === null || h.until + MATRIX_FADE_MS > now))
  holds.push({ source, until: s === null ? null : now + s * 1000 })
  return { holds, fadeEnd: state.fadeEnd }
}

/** Turns off the hold of `source` (none: every hold). The vision goes only when no hold is left. */
export function matrixOff(state: MatrixState, now: number, source?: string): MatrixState {
  const was = matrixActive(state, now)
  let fadeEnd = state.fadeEnd
  const holds: MatrixHold[] = []
  for (const h of state.holds) {
    if (live(h, now) && source !== undefined && h.source !== source) holds.push(h)
    // (a timed hold that already ended is still fading away: the fade goes on)
    else if (!live(h, now) && h.until !== null && h.until + MATRIX_FADE_MS > now) fadeEnd = Math.max(fadeEnd, h.until + MATRIX_FADE_MS)
  }
  const after = { holds, fadeEnd }
  if (was && !matrixActive(after, now)) after.fadeEnd = Math.max(fadeEnd, now + MATRIX_FADE_MS)
  return after
}

/** Whether the vision is on now. */
export const matrixActive = (state: MatrixState, now: number) => state.holds.some(h => live(h, now))

/** Whether it still shows: on, or fading away after it ended. */
export function matrixCovering(state: MatrixState, now: number) {
  if (state.fadeEnd > now) return true
  return state.holds.some(h => h.until === null || h.until + MATRIX_FADE_MS > now)
}

/** ms until it goes off: null with no end, 0 when off. */
export function matrixLeft(state: MatrixState, now: number): number | null {
  let most = 0
  for (const h of state.holds) {
    if (h.until === null) return null
    most = Math.max(most, h.until - now)
  }
  return most
}

/** The next moment its state changes on its own (a timed hold ending, the fade-out finishing), or null. */
export function matrixNextChange(state: MatrixState, now: number): number | null {
  let next = Infinity
  for (const h of state.holds) {
    if (h.until === null) continue
    if (h.until > now) next = Math.min(next, h.until)
    else if (h.until + MATRIX_FADE_MS > now) next = Math.min(next, h.until + MATRIX_FADE_MS)
  }
  if (state.fadeEnd > now) next = Math.min(next, state.fadeEnd)
  return next === Infinity ? null : next
}

// ---- the browser's vision: one for every Pátio open in this tab

let state = emptyMatrix()
let timer: ReturnType<typeof setTimeout> | null = null
const listeners = new Set<() => void>()
const clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

function changed() {
  if (timer) { clearTimeout(timer); timer = null }
  const now = clock()
  const next = matrixNextChange(state, now)
  if (next !== null) timer = setTimeout(changed, Math.max(16, next - now + 4))
  listeners.forEach(f => f())
}

export const matrixVision = {
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f) } },
  /** Turns it on for an event: for `seconds`, or with no end (null/0/none). */
  on(source: string, seconds?: number | null) { state = matrixOn(state, source, clock(), seconds); changed() },
  /** Turns off an event's hold; with no name, every hold. */
  off(source?: string) { const now = clock(); if (!state.holds.length) return; state = matrixOff(state, now, source); changed() },
  /** Turns it on (with no end) or off for `source`. */
  toggle(source: string, seconds?: number | null) {
    const now = clock()
    if (state.holds.some(h => h.source === source && live(h, now))) matrixVision.off(source)
    else matrixVision.on(source, seconds)
  },
  active: (now = clock()) => matrixActive(state, now),
  covering: (now = clock()) => matrixCovering(state, now),
  left: (now = clock()) => matrixLeft(state, now),
  holds: () => state.holds.filter(h => live(h, clock())).map(h => ({ ...h })),
}

// (for trying it out in development: __matrixVision.on("teste", 10) in the browser's console)
if (typeof window !== 'undefined' && process.env.NODE_ENV !== 'production') (window as unknown as { __matrixVision?: typeof matrixVision }).__matrixVision = matrixVision
