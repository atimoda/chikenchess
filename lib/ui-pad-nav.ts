// Gamepad navigation of the interface: the pure part (no DOM). The driver that reads the gamepads every frame and moves
// the page's focus is components/pad-nav.tsx; the rules are in docs/mechanics/gamepad-ui.md.
//
// Two states per gamepad: Jogo (the game reads it as always) and Interface (it drives the focus and the game gets
// nothing from it). This file keeps who is in Interface (`setPadCaptured`, read by lib/chicken/input-devices.ts so the
// chicken stands still), which screen has a player chicken (`registerPadGame`), the hold-to-repeat timing, the Select
// tap, the stick as a direction and the spatial choice of the next control.

export type PadDir = 'up' | 'down' | 'left' | 'right'
export type PadAction = PadDir | 'a' | 'b' | 'x' | 'y' | 'lb' | 'rb' | 'lt' | 'rt' | 'start' | 'select' | 'l3' | 'r3'

// the standard gamepad layout (the browser's `mapping: "standard"`), Select (b8) apart: a tap of it is read on release
export const PAD_BUTTONS: readonly (readonly [number, PadAction])[] = [
  [0, 'a'], [1, 'b'], [2, 'x'], [3, 'y'], [4, 'lb'], [5, 'rb'], [6, 'lt'], [7, 'rt'], [9, 'start'], [10, 'l3'], [11, 'r3'],
  [12, 'up'], [13, 'down'], [14, 'left'], [15, 'right'],
]
export const PAD_SELECT = 8
export const PAD_R3 = 11
/** The actions that repeat while held (directions, and the triggers' big step on a slider). */
export const REPEATS: ReadonlySet<PadAction> = new Set(['up', 'down', 'left', 'right', 'lt', 'rt'])

// ---------- hold to repeat ----------
export const REPEAT_FIRST = 0.35 // s from the press to the first repeat
export const REPEAT_EVERY = 0.08 // s between the next ones
export type Repeater = { down: boolean; next: number }
export const repeater = (): Repeater => ({ down: false, next: 0 })
/** One frame of a held button (`now` in seconds): 'press' on the frame it goes down, 'repeat' at each repeat, else null. */
export function repeatStep(r: Repeater, held: boolean, now: number, repeats = true): 'press' | 'repeat' | null {
  if (!held) { r.down = false; return null }
  if (!r.down) { r.down = true; r.next = now + REPEAT_FIRST; return 'press' }
  if (!repeats || now < r.next) return null
  // (after a stalled frame it does not burst: one repeat, then the beat again)
  r.next = r.next + REPEAT_EVERY < now ? now + REPEAT_EVERY : r.next + REPEAT_EVERY
  return 'repeat'
}

// ---------- the left stick as a D-pad ----------
export const STICK_ON = 0.5 // push past which the stick is a direction
export const STICK_OFF = 0.35 // and under which it lets go (so it does not flicker on the edge)
/** The stick's direction (the axis pushed most), with a little hysteresis around `prev`. */
export function stickDir(x: number, y: number, prev: PadDir | null): PadDir | null {
  const ax = Math.abs(x), ay = Math.abs(y), m = Math.max(ax, ay)
  if (m < (prev ? STICK_OFF : STICK_ON)) return null
  const dir: PadDir = ax >= ay ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down')
  // still past the release point on the same axis: keep the direction it had
  if (prev && m >= STICK_OFF && dir !== prev && Math.abs(ax - ay) < 0.15) return prev
  return dir
}
/** A stick with its dead zone removed and rescaled to 0..1 (null at rest). */
export function stickVector(x: number, y: number, dead = 0.2): { x: number; y: number; mag: number } | null {
  const len = Math.hypot(x, y)
  if (len <= dead) return null
  return { x: x / len, y: y / len, mag: Math.min(1, (len - dead) / (1 - dead)) }
}

// ---------- Select: a short tap toggles Interface, held it stays the camera's modifier ----------
export const SELECT_TAP_MAX = 0.5 // s
export type SelectTap = { down: boolean; at: number; spoiled: boolean }
export const selectTap = (): SelectTap => ({ down: false, at: 0, spoiled: false })
/** One frame of Select: true on the release of a tap (short, with no right stick nor R3 while it was held). */
export function selectTapStep(s: SelectTap, held: boolean, spoil: boolean, now: number): boolean {
  if (held) {
    if (!s.down) { s.down = true; s.at = now; s.spoiled = false }
    if (spoil) s.spoiled = true
    return false
  }
  if (!s.down) return false
  s.down = false
  return !s.spoiled && now - s.at <= SELECT_TAP_MAX
}

// ---------- the next control in a direction ----------
export type Box = { x: number; y: number; w: number; h: number }
/**
 * The index of the box nearest `from` in `dir`, or -1. A box counts when its centre is past `from`'s centre in that
 * direction; the gap between their edges along the direction counts once, the distance across it twice (so the
 * control in the same row or column wins over a nearer one off to the side), and the boxes that overlap across share
 * that distance as zero.
 */
export function spatialPick(from: Box, list: readonly Box[], dir: PadDir): number {
  const fx = from.x + from.w / 2, fy = from.y + from.h / 2
  let best = -1, bestScore = Infinity
  list.forEach((b, i) => {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2
    let ahead: number, gap: number, across: number, offset: number
    if (dir === 'left' || dir === 'right') {
      ahead = dir === 'right' ? cx - fx : fx - cx
      gap = dir === 'right' ? b.x - (from.x + from.w) : from.x - (b.x + b.w)
      across = Math.max(0, Math.max(b.y, from.y) - Math.min(b.y + b.h, from.y + from.h))
      offset = Math.abs(cy - fy)
    } else {
      ahead = dir === 'down' ? cy - fy : fy - cy
      gap = dir === 'down' ? b.y - (from.y + from.h) : from.y - (b.y + b.h)
      across = Math.max(0, Math.max(b.x, from.x) - Math.min(b.x + b.w, from.x + from.w))
      offset = Math.abs(cx - fx)
    }
    if (ahead < 1) return
    const score = Math.max(0, gap) + across * 2 + offset * 0.05
    if (score < bestScore) { bestScore = score; best = i }
  })
  return best
}
/** The first box in reading order (top to bottom, then left to right, rows within `row` px of each other). */
export function readingFirst(list: readonly Box[], row = 8): number {
  let best = -1
  list.forEach((b, i) => {
    if (best < 0) { best = i; return }
    const c = list[best]
    if (b.y < c.y - row || (Math.abs(b.y - c.y) <= row && b.x < c.x)) best = i
  })
  return best
}
/** `cur` moved by `delta` in a list of `n`, going round. */
export const cycle = (cur: number, n: number, delta: number) => (n <= 0 ? -1 : (((cur < 0 ? (delta > 0 ? -1 : 0) : cur) + delta) % n + n) % n)
/** A slider's big step (the triggers): a tenth of its range, in whole steps, at least one. */
export function bigStep(min: number, max: number, step: number) {
  const s = step > 0 ? step : (max - min) / 100 || 1
  return Math.max(s, Math.round((max - min) * 0.1 / s) * s)
}

// ---------- the screens with a player chicken (globe, Pátio) ----------
// `pads`: the gamepads of the Player 1 (null: the first one connected, as on the globe). Elsewhere every gamepad is in
// Interface; on such a screen only Player 1's, and only while a popup is open or after a Select tap.
export type PadGame = { pads: () => readonly number[] | null }
const games: PadGame[] = []
export function registerPadGame(game: PadGame) {
  games.push(game)
  return () => { const i = games.indexOf(game); if (i >= 0) games.splice(i, 1) }
}
export const padGame = (): PadGame | null => games[games.length - 1] ?? null

// ---------- the gamepads in Interface: the game does not see them ----------
let captured = new Set<number>()
// what a gamepad still held when it went back to Jogo: hidden from the game until let go (the B that closed the panel
// does not land as a game press)
const held = new Map<number, { buttons: Set<number>; axes: Set<number> }>()
export const isPadCaptured = (index: number) => captured.has(index)
/** The gamepads in Interface now; `current`: the gamepads as read this frame, for what each one still holds. */
export function setPadCaptured(indices: Iterable<number>, current: readonly (Gamepad | null)[] = []) {
  const next = new Set(indices)
  captured.forEach(i => {
    if (next.has(i)) return
    const gp = current[i]
    if (!gp) return
    const buttons = new Set<number>(), axes = new Set<number>()
    gp.buttons.forEach((b, k) => { if (b && (b.pressed || b.value > 0.3)) buttons.add(k) })
    gp.axes.forEach((v, k) => { if (Math.abs(v) > 0.3) axes.add(k) })
    if (buttons.size || axes.size) held.set(i, { buttons, axes })
  })
  next.forEach(i => held.delete(i))
  captured = next
}
type PadLike = Pick<Gamepad, 'id' | 'index' | 'connected' | 'buttons' | 'axes' | 'mapping' | 'timestamp'>
/**
 * The gamepad as the game may read it: null while it is in Interface; with what it held when it came back hidden
 * until let go. Everything that reads a gamepad for the game goes through here (lib/chicken/input-devices.ts).
 */
export function padForGame<T extends PadLike>(gp: T | null): T | PadLike | null {
  if (!gp) return null
  if (captured.has(gp.index)) return null
  const h = held.get(gp.index)
  if (!h) return gp
  h.buttons.forEach(k => { const b = gp.buttons[k]; if (!b || !(b.pressed || b.value > 0.3)) h.buttons.delete(k) })
  h.axes.forEach(k => { if (Math.abs(gp.axes[k] ?? 0) <= 0.3) h.axes.delete(k) })
  if (!h.buttons.size && !h.axes.size) { held.delete(gp.index); return gp }
  const off = { pressed: false, touched: false, value: 0 } as GamepadButton
  return {
    id: gp.id, index: gp.index, connected: gp.connected, mapping: gp.mapping, timestamp: gp.timestamp,
    buttons: gp.buttons.map((b, k) => (h.buttons.has(k) ? off : b)),
    axes: gp.axes.map((v, k) => (h.axes.has(k) ? 0 : v)),
  }
}
