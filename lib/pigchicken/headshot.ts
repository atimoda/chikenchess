// Headshot (docs/mechanics/patio/headshot.md): where each body's head is and whether a hit that comes along a line meets
// it before the rest of the body. Pure; combat.ts asks it at the hits that land on one point (shots, throws, thrusts,
// the Bicada), never at sweeps or explosions.
import { HORDE_SCALE, hordeBody, hordeZombie, hordeZombieFrame, type HordeState } from '../chicken/humanoid-horde'
import { HUMAN_SKEL, humanSolve } from '../chicken/humanoid'
import type { Target } from './combat'
import { ZOMBIE_TIMES } from './enemies'
import type { BlastBox } from './explosion'

/** A head: a circle in world px. */
export type Head = { x: number; y: number; r: number }
/** foe, player: how many times the damage a hit on the head takes; more: how many times the blood or
 * feathers it throws; kill: the same when it kills. */
export const HEADSHOT = { foe: 2, player: 1.5, more: 1.6, kill: 2.4 }
/** How far (degrees) and how long (s) a headshot throws a zombie's head. */
export const HEAD_SNAP = { angle: 38, time: 0.4 }
/** What the snap adds to the head's angle now (degrees; negative: back from where it faces). */
export function snapAngle(t: Pick<Target, 'snap' | 'face'>) {
  if (!t.snap || t.snap.t >= HEAD_SNAP.time) return 0
  const u = t.snap.t
  return t.snap.dir * (t.face < 0 ? -1 : 1) * HEAD_SNAP.angle * Math.min(1, (u + 0.008) / 0.035) * Math.exp(-6 * u) * Math.cos(9 * u) * (1 - u / HEAD_SNAP.time)
}
// the bullseye of a training dummy's board (drawBoard): its height on the board and its outer ring
const BULLSEYE = { up: 0.68, r: 17 }

const HORDE_STATES: readonly string[] = ['walk', 'idle', 'attack', 'hurt', 'dead']
/** The head of a target as it stands now (a training dummy's is its bullseye); null for what has none. */
export function targetHead(t: Target): Head | null {
  if (t.kind === 'zombie') {
    const v = hordeZombie(hordeBody(t.data, t.id))
    if (!v) return null
    const state = (HORDE_STATES.includes(t.state) ? t.state : 'walk') as HordeState
    const sk = HUMAN_SKEL[v.skel], frame = hordeZombieFrame(v, state, t.animT, (t.data as { speed?: number } | undefined)?.speed ?? 60, ZOMBIE_TIMES)
    const [x, y] = humanSolve(sk, frame.pose).head
    return { x: t.x + x * HORDE_SCALE * (t.face < 0 ? -1 : 1), y: t.y + y * HORDE_SCALE, r: sk.headR * HORDE_SCALE }
  }
  if (t.kind === 'dummy' && t.dummy && t.dummy.stage > 0) {
    if (!t.tilt) return { x: t.x, y: t.y - t.h * BULLSEYE.up, r: BULLSEYE.r }
    // turned in the editor: about the middle of its box
    const a = t.tilt.rot * Math.PI / 180, up = t.tilt.h * (BULLSEYE.up - 0.5)
    return { x: t.x + Math.sin(a) * up, y: t.y - t.h / 2 - Math.cos(a) * up, r: BULLSEYE.r }
  }
  return null
}

// the box without the side the head is on
function bodyBelow(h: Head, b: BlastBox): BlastBox {
  const dx = h.x - (b.l + b.r) / 2, dy = h.y - (b.t + b.b) / 2
  if (Math.abs(dy) >= Math.abs(dx)) return dy < 0 ? { ...b, t: h.y + h.r } : { ...b, b: h.y - h.r }
  return dx < 0 ? { ...b, l: h.x + h.r } : { ...b, r: h.x - h.r }
}
// where the line through (x, y) enters the box, along (ux, uy); null: it misses
function enters(x: number, y: number, ux: number, uy: number, b: BlastBox): number | null {
  let near = -Infinity, far = Infinity
  for (const [o, d, lo, hi] of [[x, ux, b.l, b.r], [y, uy, b.t, b.b]]) {
    if (lo > hi) return null
    if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) return null; continue }
    const p = (lo - o) / d, q = (hi - o) / d
    near = Math.max(near, Math.min(p, q)); far = Math.min(far, Math.max(p, q))
  }
  return near <= far ? near : null
}
/**
 * Whether what touches the body at (x, y), flying along (dx, dy), hits the head: its line crosses the head, before
 * the rest of the body. flat: a board seen from the front (the training dummy), where crossing the circle is enough.
 */
export function hitsHead(head: Head | null | undefined, box: BlastBox, x: number, y: number, dx: number, dy: number, flat = false): boolean {
  if (!head) return false
  const len = Math.hypot(dx, dy)
  if (len < 1e-6) return Math.hypot(x - head.x, y - head.y) <= head.r
  const ux = dx / len, uy = dy / len, hx = head.x - x, hy = head.y - y
  const miss = Math.abs(hx * uy - hy * ux)
  if (miss > head.r) return false
  if (flat) return true
  const at = hx * ux + hy * uy - Math.sqrt(head.r * head.r - miss * miss), body = enters(x, y, ux, uy, bodyBelow(head, box))
  return body === null || at <= body
}
