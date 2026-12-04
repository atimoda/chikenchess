// The horde's humanoid zombies (Pátio): each one is a person drawn from the Vestiário's zombie parts by a number (its
// seed), so every browser of a lobby draws the same zombie from the same number. Pure: who it is, its size and its
// poses by what it is doing; the canvas drawing is in components/pigchicken/draw/human-figure.ts.
// Rules: docs/mechanics/chicken/humanoid.md.
import { SCALE_BASE } from './params'
import { HUMAN_FACTORS } from './species'
import {
  HUMAN_GAITS, HUMAN_PARTS, HUMAN_SKEL, HUMAN_SLOTS, humanBlend, humanGait, humanGaitDistance, humanIdle, humanLeap, humanRandom, humanSolve, humanSpec, randomHumanLook,
  type HumanFace, type HumanGait, type HumanPart, type HumanPose, type HumanSlot, type HumanSpec,
} from './humanoid'

/** Rig units to the Pátio's pixels: the size a person played from the Vestiário has there. */
export const HORDE_SCALE = SCALE_BASE * (HUMAN_FACTORS.scale ?? 1)
/** How many of a horde's zombies are children. */
export const HORDE_CHILD_SHARE = 0.25
/** A child's speed next to an adult's: shorter legs. */
export const HORDE_CHILD_SPEED = 0.7
// the steps of a horde are longer than the Vestiário's zombie walk: they cross the Pátio faster without hurrying
const HORDE_STRIDE = 1.35

export type HordeBody = { look: number; child: boolean }
/**
 * Who a zombie is, from what its data carries: its seed and whether it is a child. One that carries no seed (made by
 * an older version of a lobby's owner) is an adult drawn from its id, the same in every browser.
 */
export function hordeBody(data: unknown, id = 0): HordeBody {
  const d = data as { look?: unknown; child?: unknown } | null | undefined
  return d && typeof d.look === 'number' && Number.isFinite(d.look) ? { look: d.look >>> 0, child: d.child === true } : { look: Math.imul(id | 0, 2654435761) >>> 0, child: false }
}
/** A new zombie's body (rand: 0 to 1). */
export function rollHordeBody(rand: () => number = Math.random): HordeBody {
  return { look: Math.floor(rand() * 4294967296) >>> 0, child: rand() < HORDE_CHILD_SHARE }
}
/** Its box in the Pátio (px): narrower and lower than it stands, hunched. */
export const hordeSize = (child: boolean) => (child ? { w: 42, h: 94 } : { w: 50, h: 134 })

/** The parts of a horde zombie, as a look holds them. */
export const hordeLook = (b: HordeBody) => randomHumanLook(humanRandom(b.look), { zombie: true, child: b.child })
const partOf = (slot: HumanSlot, id: string): { human?: HumanPart } => HUMAN_PARTS.find(p => p.slot === slot && p.id === id)?.variant ?? {}
const specOf = (look: Record<HumanSlot, string>) => humanSpec(Object.fromEntries(HUMAN_SLOTS.map(s => [s, partOf(s, look[s])])) as Record<HumanSlot, { human?: HumanPart }>)
const specs = new Map<string, HumanSpec>()
function cached(key: string, make: () => HumanSpec | null) {
  let v = specs.get(key)
  if (!v) {
    v = make() ?? undefined
    if (!v) return null
    if (specs.size > 600) specs.clear()
    specs.set(key, v)
  }
  return v
}
/** The zombie a seed draws. */
export const hordeZombie = (b: HordeBody) => cached(`z${b.look}${b.child ? 'c' : ''}`, () => specOf(hordeLook(b)))
/** The person that zombie was: the same parts, alive (what it becomes when the music turns it). */
export function hordePerson(b: HordeBody) {
  return cached(`p${b.look}${b.child ? 'c' : ''}`, () => {
    const look = hordeLook(b)
    for (const s of HUMAN_SLOTS) look[s] = look[s].replace(/-zumbi$/, '')
    return specOf(look)
  })
}

// ---------- poses ----------
const ease = (t: number) => t * t * (3 - 2 * t)
const foot = (x: number, y = 0, pitch = 0) => ({ x, y, pitch })
// through the keys [time, pose] in order, eased between each two
function keyed(keys: [number, HumanPose][], t: number): HumanPose {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) return humanBlend(keys[i - 1][1], keys[i][1], ease((t - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])))
  return keys[keys.length - 1][1]
}
/** The horde's walk: the zombie gait of the table with longer steps. */
export function hordeGait(): HumanGait {
  const G = HUMAN_GAITS.zombie
  return { ...G, stride: G.stride * HORDE_STRIDE, ...(G.legB ? { legB: { ...G.legB, stride: G.legB.stride * HORDE_STRIDE } } : {}) }
}
/** How far (px) a horde zombie goes in one cycle of its walk. */
export const hordeStep = (v: Pick<HumanSpec, 'skel'>) => humanGaitDistance('zombie', HUMAN_SKEL[v.skel]) * HORDE_STRIDE * HORDE_SCALE

export type HordeState = 'walk' | 'idle' | 'attack' | 'hurt' | 'dead'
// how long each lasts, as lib/pigchicken/enemies.ts (ZOMBIE_TIMES) steps them
export type HordeTimes = { attack: number; bite: number; hurt: number; dead: number }
export type HordeFrame = { pose: HumanPose; face: HumanFace }
/**
 * What a horde zombie looks like right now. state and t (seconds in it) are the enemy's own; speed: its walk (px/s),
 * so the steps follow the ground.
 */
export function hordeZombieFrame(v: HumanSpec, state: HordeState, t: number, speed: number, times: HordeTimes): HordeFrame {
  const sk = HUMAN_SKEL[v.skel], k = sk.thigh / 50, B = humanIdle(v, 0)
  if (state === 'idle') return { pose: humanIdle(v, t), face: {} }
  if (state === 'attack') {
    const u = t / times.attack, bite = times.bite / times.attack
    // the arms go up, it throws itself at her with the mouth open and closes it on her
    const wind: HumanPose = { ...B, lean: 1, head: 0, hipDx: -5 * k, armF: { a: 124, b: 16 }, armB: { a: 106, b: 22 } }
    const lunge: HumanPose = { ...B, lean: 36, head: 18, hipDx: 13 * k, hipDrop: 13 * k, footF: foot(27 * k), armF: { a: 88, b: -4 }, armB: { a: 72, b: 6 } }
    const snap: HumanPose = { ...lunge, lean: 41, head: 27, armF: { a: 66, b: 34 }, armB: { a: 54, b: 38 } }
    return { pose: keyed([[0, B], [bite * 0.5, wind], [bite * 0.94, lunge], [bite, snap], [bite + (1 - bite) * 0.4, snap], [1, B]], u), face: { mood: 'angry', talk: u > bite * 0.35 && u < bite ? 1 : 0 } }
  }
  const back: HumanPose = { ...B, lean: -15, head: -24, hipDx: -9 * k, hipDrop: 11 * k, footB: foot(-27 * k), armF: { a: 112, b: 42 }, armB: { a: 18, b: 52 } }
  if (state === 'hurt') return { pose: keyed([[0, humanBlend(B, back, 0.55)], [0.28, back], [1, B]], t / times.hurt), face: { mood: 'shocked' } }
  if (state === 'dead') {
    // thrown back, the knees give way and it ends on its back
    const low = sk.hip - sk.legW * 1.5
    const buckle: HumanPose = { rootLift: 0, hipDx: -15 * k, hipDrop: sk.hip * 0.42, lean: -36, head: -28, footF: foot(10 * k, 0, -12), footB: foot(-22 * k), armF: { a: 132, b: 30 }, armB: { a: 58, b: 60 } }
    const down: HumanPose = { rootLift: 0, hipDx: -30 * k, hipDrop: low, lean: -85, head: -26, footF: foot(64 * k, 0, -68), footB: foot(46 * k, 0, -60), armF: { a: 112, b: 10 }, armB: { a: 96, b: 30 } }
    const bounce: HumanPose = { ...down, hipDrop: low - 9 * k, lean: -77, head: -34, armF: { a: 122, b: 22 }, armB: { a: 104, b: 40 } }
    const u = t / times.dead
    return { pose: keyed([[0, humanBlend(B, back, 0.6)], [0.14, back], [0.36, buckle], [0.6, down], [0.72, bounce], [0.86, down]], u), face: { mood: 'shocked', blink: u > 0.6 ? 1 : 0 } }
  }
  const p = (t * speed) / hordeStep(v), walk = humanGait(hordeGait(), ((p % 1) + 1) % 1, v)
  // out of a blow or a stop, the first step comes in from standing
  return { pose: t >= 0 && t < 0.16 ? humanBlend(B, walk, ease(t / 0.16)) : walk, face: {} }
}
/** The person it became, running away (t: seconds running; speed: px/s; air: its speed up or down, px/s, in a hop). */
export function hordePersonFrame(v: HumanSpec, t: number, speed: number, air: number | null = null): HordeFrame {
  if (air !== null) return { pose: humanLeap(v, air), face: { mood: 'happy', talk: 1 } }
  const step = humanGaitDistance('run', HUMAN_SKEL[v.skel]) * HORDE_SCALE
  return { pose: humanGait('run', (((t * Math.abs(speed)) / step) % 1 + 1) % 1, v), face: { mood: 'happy' } }
}
/** Where its head is from its feet (px, x towards where it faces): the skeleton of a shocked one follows it. */
export function hordeHeadX(v: HumanSpec, pose: HumanPose) {
  return humanSolve(HUMAN_SKEL[v.skel], pose).head[0] * HORDE_SCALE
}
