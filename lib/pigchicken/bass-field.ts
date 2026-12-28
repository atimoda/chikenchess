// Campo de força das notas de baixo (docs/mechanics/patio/electric-bass.md): a note of a bass instrument carries a field a
// little bigger than itself, like the air a subwoofer moves. The other notes and the enemies it passes near are pushed the way it is
// going, each one once, the more the closer they pass. How big and how strong it is are numbers of the item
// (Itens → Projétil: fieldSize, fieldPush); a low note has a bigger and stronger one than a high note.
// Pure maths: combat applies it (stepFields), components/pigchicken/draw/force-field.ts draws it.

import { msg } from '../i18n'

/** `r`: how far past the note's edge it reaches (px); `push`: the speed it gives something in its middle (px/s); `round`: it
 * stays round this point (who played it) and pushes away from it. */
export type ForceField = { r: number; push: number; done: Set<object>; up?: boolean; body?: number; round?: { x: number; y: number } }
/**
 * Slap e pop (the item's `slapPop`): the note's voice says how it was struck, here and in the other browsers. The slap
 * (the thumb on the low strings): a wide, strong field on a note that does not go far. The pop (a high string pulled): a
 * narrow one that throws up what it passes. The palm mute (`palmMute`, a palm on the strings): a note that hardly leaves,
 * whose field stays `round` who plays, pushing away. `body`: how much more of it an enemy takes; `range`: of the item's.
 */
export type Strike = { range: number; field: number; push: number; body: number; up: boolean; round?: boolean }
export const STRIKES: Record<string, Strike | undefined> = {
  ebassSlap: { range: 0.5, field: 1.6, push: 1.5, body: 1.2, up: false },
  ebassPop: { range: 0.7, field: 0.8, push: 1, body: 2, up: true },
  ebassMute: { range: 0.25, field: 4, push: 1, body: 1, up: false, round: true },
}
/** What a field pushes (O campo empurra, the item's `fieldOn`: a number of this list). */
export const FIELD_TARGETS: readonly { label: string; notes: boolean; foes: boolean }[] = [
  { label: msg('Notas e inimigos'), notes: true, foes: true }, { label: msg('Só notas'), notes: true, foes: false }, { label: msg('Só inimigos'), notes: false, foes: true },
]
export const fieldTargets = (i: number) => FIELD_TARGETS[i] ?? FIELD_TARGETS[0]
type Moving = { x: number; y: number; vx: number; vy: number; size: number }

// a field is as the item says at G2; an octave under it 1.2 times that, an octave over it 0.8 (0.7 to 1.4 at most)
const FIELD_NOTE = 43
export const fieldScale = (midi: number) => Math.max(0.7, Math.min(1.4, 1 + ((FIELD_NOTE - midi) / 12) * 0.2))

/** The field a note of an item carries, or null when the item gives none. */
export function forceFieldOf(d: { fieldSize: number; fieldPush: number }, midi: number, voice?: string): ForceField | null {
  if (!(d.fieldSize > 0 && d.fieldPush > 0)) return null
  const k = fieldScale(midi), s = voice ? STRIKES[voice] : undefined
  return { r: d.fieldSize * k * (s?.field ?? 1), push: d.fieldPush * k * (s?.push ?? 1), done: new Set(), ...(s ? { up: s.up, body: s.body } : {}) }
}

/**
 * What a note's field does to something flying now: null while it is out of it; otherwise how hard it pushes (0..1),
 * by how near the two will pass (so it does not depend on the frame it is measured in), and whether the note itself
 * is going to touch it.
 */
export function fieldMeets(b: Moving, o: Moving, field: Pick<ForceField, 'r'>): { force: number; direct: boolean } | null {
  const px = o.x - b.x, py = o.y - b.y, both = b.size + o.size
  if (Math.hypot(px, py) >= both + field.r) return null
  const wx = o.vx - b.vx, wy = o.vy - b.vy, w2 = wx * wx + wy * wy
  const t = w2 > 0 ? Math.max(0, -(px * wx + py * wy) / w2) : 0
  const miss = Math.hypot(px + wx * t, py + wy * t)
  return { force: Math.max(0, Math.min(1, 1 - (miss - both) / field.r)), direct: miss <= both }
}

/** Where a round field has its middle: the hands of who played the note, `back` px behind where it left. */
export function roundMiddle(b: { x: number; y: number; vx: number; vy: number; dist: number }, back: number) {
  const v = Math.hypot(b.vx, b.vy) || 1, d = b.dist + back
  return { x: b.x - (b.vx / v) * d, y: b.y - (b.vy / v) * d }
}
/** How hard (0..1) a round field pushes what is `d` px from its middle (or will pass at): full in its inner half. */
export const roundForce = (d: number, r: number) => Math.max(0, Math.min(1, (1 - d / r) * 2))
/** What it does to something flying now (null: out of it): as hard as how near its middle it was going to pass. */
export function roundMeets(at: { x: number; y: number }, r: number, o: Moving): number | null {
  const px = o.x - at.x, py = o.y - at.y
  if (Math.hypot(px, py) >= r + o.size) return null
  const v2 = o.vx * o.vx + o.vy * o.vy, t = v2 > 0 ? Math.max(0, -(px * o.vx + py * o.vy) / v2) : 0
  return roundForce(Math.max(0, Math.hypot(px + o.vx * t, py + o.vy * t) - o.size), r)
}
/** The push of a round field on something at (x, y): away from its middle. */
export function roundPush(at: { x: number; y: number }, x: number, y: number, push: number) {
  const d = Math.hypot(x - at.x, y - at.y)
  return d > 0 ? { x: ((x - at.x) / d) * push, y: ((y - at.y) / d) * push } : { x: 0, y: -push }
}

// a pop's push goes up, leaning this much toward where its note flies
const POP_LEAN = 0.35
/** The push a field gives, along the way its note goes (a pop's: up). */
export function fieldPush(b: { vx: number; vy: number }, field: Pick<ForceField, 'push' | 'up'>, force: number) {
  const v = Math.hypot(b.vx, b.vy) || 1
  if (field.up) return { x: (b.vx / v) * field.push * force * POP_LEAN, y: -field.push * force }
  return { x: (b.vx / v) * field.push * force, y: (b.vy / v) * field.push * force }
}

type Box = { l: number; r: number; t: number; b: number }
/**
 * How hard (0..1) a note's field pushes a body now, by how near its line will pass the body's box (full if it goes
 * through it); null while the box is out of the field or behind the note.
 */
export function fieldMeetsBox(b: Moving, box: Box, field: Pick<ForceField, 'r'>): number | null {
  const nx = Math.max(box.l, Math.min(box.r, b.x)), ny = Math.max(box.t, Math.min(box.b, b.y))
  if (Math.hypot(nx - b.x, ny - b.y) >= b.size + field.r) return null
  const v = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / v, uy = b.vy / v
  let lo = Infinity, hi = -Infinity, ahead = -Infinity
  for (const x of [box.l, box.r]) for (const y of [box.t, box.b]) {
    const side = (y - b.y) * ux - (x - b.x) * uy
    lo = Math.min(lo, side); hi = Math.max(hi, side); ahead = Math.max(ahead, (x - b.x) * ux + (y - b.y) * uy)
  }
  if (ahead <= 0) return null
  const miss = lo <= 0 && hi >= 0 ? 0 : Math.min(Math.abs(lo), Math.abs(hi))
  return Math.max(0, Math.min(1, 1 - (miss - b.size) / field.r))
}

// a body is heavier than a note: it takes this much of the push
export const BODY_PUSH = 0.4
/**
 * The speed a push adds to a body going at (vx, vy): it brings the body up to the push along its way and no further, so
 * a run of quick notes holds the enemies back instead of throwing them ever faster.
 */
export function shove(vx: number, vy: number, p: { x: number; y: number }) {
  const v = Math.hypot(p.x, p.y)
  if (!v) return { x: 0, y: 0 }
  const k = Math.max(0, v - (vx * p.x + vy * p.y) / v) / v
  return { x: p.x * k, y: p.y * k }
}

/** Whether a note pushed from (vx, vy) to (nx, ny) no longer gets where it was going: it lost over half its speed that way. */
export function knockedAway(vx: number, vy: number, nx: number, ny: number) {
  const v = Math.hypot(vx, vy)
  return v > 0 && (vx * nx + vy * ny) / v < v * 0.5
}

// a ball of notes is heavier the bigger it is (as when a blow sends it back)
export const ballPush = (size: number) => 1 / (1 + size / 30)
// an instrument's note goes at most this many times faster than it was, and flies up to half as far again
export const FIELD_BOOST = 1.6, FIELD_REACH = 0.5
/** An instrument's note carried by the field: turned toward the way it pushes, faster and flying farther. */
export function carry(o: { vx: number; vy: number; range: number }, p: { x: number; y: number }, force: number) {
  const top = Math.hypot(o.vx, o.vy) * FIELD_BOOST, vx = o.vx + p.x, vy = o.vy + p.y, v = Math.hypot(vx, vy)
  const k = v > top && v > 0 ? top / v : 1
  o.vx = vx * k; o.vy = vy * k; o.range *= 1 + FIELD_REACH * force
}
