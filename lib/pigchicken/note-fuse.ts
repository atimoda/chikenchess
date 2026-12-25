// Fused note shots (bolas fundidas). A nota de ataque (an instrument's: fired or rebated) that meets a nota de defesa
// (an alien's) goes inside it, which becomes a ball that keeps the notes it swallowed and drifts slowly along the sum of
// the two velocities. A nota de defesa a weapon sent back sticks to another one too, and the ball keeps both. It goes on
// swallowing what touches it, growing and slowing down, until it holds as many as the Pátio lets it (NOTE_LOAD): then
// the others fly through. A shot of a physical weapon (or a blast) lets out the notes inside; an empty one is just gone.
// Pure: combat applies it (stepNoteShots, popNoteShot), note-stage-draw.ts draws the jelly.
import type { FusedNote, NoteShot } from './note-shots'

// a ball of two notes drifts at FUSE_SPEED px/s, bigger ones slower (never under FUSE_MIN_SPEED)
export const FUSE_SPEED = 110, FUSE_MIN_SPEED = 28
// how long a ball lasts after the last one it swallowed (s); it trembles and fades over the last FUSE_FADE
export const FUSE_LIFE = 12, FUSE_FADE = 1.5
// the biggest a ball gets (px)
export const FUSE_MAX_R = 84
// how many notes a ball keeps at most (Configurações do Pátio → Notas dentro da nota de defesa); 0: nothing goes in
export const NOTE_LOAD = { min: 0, max: 24, step: 1, default: 5 } as const
// the jelly: how long the swallowed ball takes to sink in and how long the ball wobbles after it (s)
export const FUSE_GULP = 0.3, FUSE_WOBBLE = 0.9
// how fast the notes of a popped ball fly out (px/s; a rebated note's speed)
export const POP_SPEED = 620

type Moving = { x: number; y: number; vx: number; vy: number; size: number }

const partOf = (n: NoteShot): FusedNote => ({
  midi: n.midi, color: n.color, size: n.size, glow: n.glow, source: n.source,
  ...(n.rule ? { rule: n.rule } : {}), ...(n.trail !== undefined ? { trail: n.trail } : {}), ...(n.scale ? { scale: n.scale } : {}),
  ...(n.attack ? { attack: true } : {}), ...(n.drum ? { drum: n.drum } : {}), ...(n.timbre ? { timbre: n.timbre } : {}), ...(n.chain ? { chain: n.chain } : {}), ...(n.voice ? { voice: n.voice } : {}),
})
/** the notes a shot keeps: a ball's, in the order they came, or its own */
export const noteParts = (n: NoteShot): FusedNote[] => n.parts ?? [partOf(n)]
/** what a ball keeps once `gone` is in `keep`: a nota de ataque goes inside a nota de defesa, which is only its shell */
export const fusedParts = (keep: NoteShot, gone: NoteShot): FusedNote[] => [...(keep.parts ?? (gone.attack ? [] : [partOf(keep)])), ...noteParts(gone)]
/** a nota de defesa things can go into and shots pop: an alien's note, still coming or sent back by a weapon, or a ball
 *  (not the ones the Refrão sends back, which fly through everything) */
export const isDefense = (n: NoteShot) => n.state === 'fused' || ((n.state === 'incoming' || n.state === 'rebated') && !n.attack && !n.freed && !n.solo)

/** can it stick to what it meets: a rebated note (not one let out of a pop) or a ball */
export const sticks = (n: NoteShot) => n.state === 'fused' || (n.state === 'rebated' && !n.freed)
/** can something stick to it: any note in flight but a missed one and one let out of a pop */
export const stickable = (n: NoteShot) => n.state !== 'missed' && !n.freed

/** the radius of two balls made one: their areas add up */
export const fuseRadius = (a: number, b: number) => Math.min(FUSE_MAX_R, Math.hypot(a, b))
/** how fast a ball of `count` notes drifts */
export const fuseSpeed = (count: number) => Math.max(FUSE_MIN_SPEED, FUSE_SPEED / Math.sqrt(Math.max(2, count) / 2))
/** the way the ball goes: along the sum of the two velocities, at the drift speed (head-on, it barely moves) */
export function fuseVelocity(a: { vx: number; vy: number }, b: { vx: number; vy: number }, count: number) {
  const sx = a.vx + b.vx, sy = a.vy + b.vy, sum = Math.hypot(sx, sy)
  const top = Math.max(Math.hypot(a.vx, a.vy), Math.hypot(b.vx, b.vy))
  if (sum < 1e-6 || top < 1e-6) return { vx: 0, vy: 0 }
  // two that cancel each other leave little to go on
  const speed = fuseSpeed(count) * Math.min(1, sum / top)
  return { vx: sx / sum * speed, vy: sy / sum * speed }
}

/** did `a`, going from (px, py) to where it is, touch `b` on the way */
export function touches(a: Moving, px: number, py: number, b: Moving) {
  const dx = a.x - px, dy = a.y - py, len2 = dx * dx + dy * dy
  const k = len2 > 0 ? Math.max(0, Math.min(1, ((b.x - px) * dx + (b.y - py) * dy) / len2)) : 1
  return Math.hypot(px + dx * k - b.x, py + dy * k - b.y) <= a.size + b.size
}

/** which of two that met stays as the ball: the nota de defesa; of two of them, the bigger one (a ball before a single note; equal, the one that was hit) */
export const fuseKeeps = (hitter: NoteShot, hit: NoteShot) => (hitter.attack !== hit.attack ? (hitter.attack ? hit : hitter) : hitter.size > hit.size || (hitter.state === 'fused' && hit.state !== 'fused') ? hitter : hit)

/** `gone` sticks to `keep`, which becomes (or stays) the ball: bigger, with the notes of both, drifting the new way */
export function fuseInto(keep: NoteShot, gone: NoteShot) {
  const parts = fusedParts(keep, gone)
  const v = fuseVelocity(keep, gone, parts.length)
  // the new centre, each one pulling by its area
  const wa = keep.size * keep.size, wb = gone.size * gone.size, w = wa + wb || 1
  const x = (keep.x * wa + gone.x * wb) / w, y = (keep.y * wa + gone.y * wb) / w
  // the side the other one came in from: against the way it was moving next to the ball (still: where it is)
  const rx = gone.vx - keep.vx, ry = gone.vy - keep.vy, rel = Math.hypot(rx, ry)
  const side = rel > 1 ? Math.atan2(-ry, -rx) : Math.atan2(gone.y - keep.y, gone.x - keep.x)
  const size = fuseRadius(keep.size, gone.size)
  // it starts as a bump on the ball's edge and sinks in from there
  const edge = size + gone.size * 0.4
  keep.gulp = { dx: Math.cos(side) * edge, dy: Math.sin(side) * edge, r: gone.size, color: gone.color }
  keep.squash = side
  keep.x = x; keep.y = y; keep.vx = v.vx; keep.vy = v.vy
  keep.size = size
  keep.glow = Math.max(keep.glow, gone.glow)
  keep.parts = parts; keep.state = 'fused'; keep.t = 0; keep.bounces = 0
  // the ball takes the colour and note of the last one in
  const last = parts[parts.length - 1]
  keep.color = last.color; keep.midi = last.midi
  delete keep.grade; delete keep.freed
  return keep
}

/** the jelly's shape `t` s after it swallowed one: how much it stretches along the way that one came in (1: round) */
export function jellyStretch(t: number) {
  if (t >= FUSE_WOBBLE) return 1
  return 1 + 0.28 * Math.exp(-t * 5) * Math.cos(t * 24)
}
/** how far the swallowed ball has sunk in (0: just touched, 1: gone inside) */
export const gulpAt = (t: number) => Math.max(0, Math.min(1, t / FUSE_GULP))
/** how much of a ball is left, by its age (1 until the last FUSE_FADE s) */
export const fuseAlpha = (t: number) => Math.max(0, Math.min(1, (FUSE_LIFE - t) / FUSE_FADE))

/** the ways the notes of a popped shot fly out: evenly round, the first one along `dir` (a single note: along it) */
export function popAngles(count: number, dir: number) {
  return Array.from({ length: count }, (_, i) => dir + (i / count) * Math.PI * 2)
}
/** seconds between the notes of a popped ball: semiquavers, squeezed into two beats when they are many */
export const popGap = (count: number, spb: number) => (count <= 1 ? 0 : Math.min(spb / 4, (spb * 2) / count))
