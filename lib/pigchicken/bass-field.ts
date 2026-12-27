// Campo de força das notas de baixo (docs/mechanics/patio/electric-bass.md): a note of a bass instrument carries a field a
// little bigger than itself, like the air a subwoofer moves. The other notes it passes near are pushed the way it is
// going, each one once, the more the closer they pass. How big and how strong it is are numbers of the item
// (Itens → Projétil: fieldSize, fieldPush); a low note has a bigger and stronger one than a high note.
// Pure maths: combat applies it (stepFields), components/pigchicken/draw/force-field.ts draws it.

/** `r`: how far past the note's edge it reaches (px); `push`: the speed it gives something in its middle (px/s). */
export type ForceField = { r: number; push: number; done: Set<object> }
type Moving = { x: number; y: number; vx: number; vy: number; size: number }

// a field is as the item says at G2; an octave under it 1.2 times that, an octave over it 0.8 (0.7 to 1.4 at most)
const FIELD_NOTE = 43
export const fieldScale = (midi: number) => Math.max(0.7, Math.min(1.4, 1 + ((FIELD_NOTE - midi) / 12) * 0.2))

/** The field a note of an item carries, or null when the item gives none. */
export function forceFieldOf(d: { fieldSize: number; fieldPush: number }, midi: number): ForceField | null {
  if (!(d.fieldSize > 0 && d.fieldPush > 0)) return null
  const k = fieldScale(midi)
  return { r: d.fieldSize * k, push: d.fieldPush * k, done: new Set() }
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

/** The push a field gives, along the way its note goes. */
export function fieldPush(b: { vx: number; vy: number }, field: Pick<ForceField, 'push'>, force: number) {
  const v = Math.hypot(b.vx, b.vy) || 1
  return { x: (b.vx / v) * field.push * force, y: (b.vy / v) * field.push * force }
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
