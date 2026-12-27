// The horde's humanoid zombies (Pátio): each one is a person drawn from the Vestiário's zombie parts by a number (its
// seed), so every browser of a lobby draws the same zombie from the same number. Pure: who it is, its size and its
// poses by what it is doing; the canvas drawing is in components/pigchicken/draw/human-figure.ts.
// Rules: docs/mechanics/chicken/humanoid.md.
import { SCALE_BASE } from './params'
import { HUMAN_FACTORS } from './species'
import { cleanMarks, type GearMarks } from './gear-wear'
import {
  HUMAN_GAITS, HUMAN_PARTS, bareHair, HUMAN_SKEL, HUMAN_SLOTS, humanBlend, humanGait, humanGaitDistance, humanIdle, humanLeap, humanRandom, humanSit, humanSolve, humanSpec, randomHumanLook, rot, zHair, zLegs, zTop,
  type HumanFace, type HumanGait, type HumanHair, type HumanLegs, type HumanPart, type HumanPose, type HumanSlot, type HumanSpec, type HumanTop,
} from './humanoid'
import type { HumanTrim } from './human-dress'

/** Rig units to the Pátio's pixels: the size a person played from the Vestiário has there. */
export const HORDE_SCALE = SCALE_BASE * (HUMAN_FACTORS.scale ?? 1)
/** How many of a horde's zombies are children. */
export const HORDE_CHILD_SHARE = 0.25
/** A child's speed next to an adult's: shorter legs. */
export const HORDE_CHILD_SPEED = 0.7
// the steps of a horde are longer than the Vestiário's zombie walk: they cross the Pátio faster without hurrying
const HORDE_STRIDE = 1.35

// wear: dressed for somewhere (the night at the opera; its conductor), instead of with the Vestiário's parts
export const HORDE_WEAR = ['gala', 'maestro'] as const
export type HordeWear = (typeof HORDE_WEAR)[number]
// hat: the shots its hat has taken (-1: it was knocked off)
export type HordeBody = { look: number; child: boolean; wear?: HordeWear; hat?: GearMarks }
/**
 * Who a zombie is, from what its data carries: its seed and whether it is a child. One that carries no seed (made by
 * an older version of a lobby's owner) is an adult drawn from its id, the same in every browser.
 */
export function hordeBody(data: unknown, id = 0): HordeBody {
  const d = data as { look?: unknown; child?: unknown; wear?: unknown; hat?: { m?: unknown } | null } | null | undefined
  const hat = cleanMarks(d?.hat?.m), marks = hat ? { hat } : {}
  const wear = HORDE_WEAR.find(w => w === d?.wear)
  return d && typeof d.look === 'number' && Number.isFinite(d.look) ? { look: d.look >>> 0, child: d.child === true, ...(wear ? { wear } : {}), ...marks } : { look: Math.imul(id | 0, 2654435761) >>> 0, child: false, ...marks }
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
// ---------- dressed for the opera, 1966 ----------
const BLACK = '#262733', WHITE = '#f4efe4', GOLD = '#e7b94a', SATIN = '#3b3d50', PEARL = '#f6efe3'
const COATS: HumanTop[] = [
  { color: BLACK, hem: 26, wt: 43, wb: 46, cut: { kind: 'tails', accent: SATIN, shirt: WHITE, tie: WHITE, metal: GOLD, flower: '#d8344a' } },
  { color: BLACK, hem: 13, wt: 44, wb: 50, cut: { kind: 'tux', accent: SATIN, shirt: WHITE, tie: '#16161c', metal: '#c9ccd6', hanky: WHITE } },
  { color: '#2f3a63', hem: 13, wt: 44, wb: 50, cut: { kind: 'tux', accent: '#1f2540', shirt: WHITE, tie: '#1f2540', metal: GOLD, flower: PEARL } },
  { color: '#6b2434', hem: 13, wt: 44, wb: 50, cut: { kind: 'tux', accent: '#2a1620', shirt: WHITE, tie: '#16161c', metal: GOLD, hanky: '#f0c9a8' } },
  { color: '#f0e8d8', hem: 13, wt: 44, wb: 50, cut: { kind: 'tux', accent: '#d9cdb6', shirt: WHITE, tie: '#16161c', metal: '#16161c', flower: '#d8344a' } },
]
const GOWNS: HumanTop[] = [
  { color: '#b9263f', hem: 82, wt: 34, wb: 72, cut: { kind: 'gown', beads: PEARL, bow: true } },
  { color: '#1f7568', hem: 82, wt: 34, wb: 72, cut: { kind: 'gown', accent: GOLD, fur: '#efe6d6' } },
  { color: '#e0ad48', hem: 42, wt: 34, wb: 70, cut: { kind: 'gown', accent: '#fff1c9', beads: PEARL } },
  { color: '#6d4a9c', hem: 82, wt: 34, wb: 74, cut: { kind: 'gown', accent: '#d9b8f0', beads: GOLD } },
  { color: '#ece4d8', hem: 82, wt: 34, wb: 70, cut: { kind: 'gown', accent: '#c9a45a', fur: '#7a5641' } },
  { color: '#e58aa5', hem: 38, wt: 35, wb: 66, cut: { kind: 'gown', accent: '#fbe3ea', beads: PEARL, bow: true } },
  { color: '#2b4a86', hem: 82, wt: 34, wb: 74, cut: { kind: 'gown', accent: '#bcd3f5', beads: '#dfeaff' } },
]
const HIS: HumanHair[] = [
  { style: 'lado', color: '#2b1c14' }, { style: 'lado', color: '#8a8f98' }, { style: 'careca', color: '#2a1d1a' }, { style: 'topete', color: '#b98338' },
  { style: 'cartola', color: '#3a2a20', cap: '#20212b' }, { style: 'topete', color: '#1f1512' }, { style: 'cartola', color: '#8a8f98', cap: '#2a2531', tie: '#6b2434' },
]
const HERS: HumanHair[] = [
  { style: 'colmeia', color: '#4a2a18', tie: GOLD }, { style: 'coque', color: '#2b1c14', tie: '#dfeaff' }, { style: 'virado', color: '#ecc558', tie: WHITE },
  { style: 'colmeia', color: '#c4622a', tie: '#b3263c' }, { style: 'coque', color: '#b9bcc4', tie: '#cdb0ec' }, { style: 'virado', color: '#33221b', tie: '#e58aa5' }, { style: 'coque', color: '#ecc558', tie: GOLD },
]
const HIS_FACE: HumanTrim[] = [{ ear: true }, { ear: true, moustache: '#3a2a20' }, { ear: true, glasses: 'monocle', moustache: '#9a9ea6', old: true }, { ear: true, glasses: 'round', frame: '#2a2531' }, { ear: true, beard: '#6b4a30' }, { ear: true }]
const HER_FACE: HumanTrim[] = [{ lips: '#c5283c', earring: PEARL }, { lips: '#b3263c', earring: GOLD }, { lips: '#d8566c', earring: PEARL, glasses: 'cat', frame: '#2a2531' }, { lips: '#a8324a', earring: '#bcd3f5', old: true }]
function galaSpec(b: HordeBody, zombie: boolean): HumanSpec | null {
  const base = specOf(randomHumanLook(humanRandom(b.look), { zombie, child: b.child }))
  if (!base) return null
  const rand = humanRandom(b.look ^ 0x6a1a), pick = <T,>(l: readonly T[]) => l[Math.min(l.length - 1, Math.floor(rand() * l.length))]
  const lead = b.wear === 'maestro', his = lead || rand() < 0.5, k = b.child ? 0.62 : 1
  const cut = his ? (lead ? COATS[0] : pick(COATS)) : pick(b.child ? GOWNS.filter(g => g.hem < 60) : GOWNS)
  const top: HumanTop = { ...cut, hem: Math.round(cut.hem * k), wt: b.child ? (his ? 32 : 27) : cut.wt, wb: Math.round(cut.wb * (b.child ? 0.8 : 1)) }
  const all = his ? HIS : HERS, hair: HumanHair = lead ? { style: 'longo', color: '#d9dbe0' } : pick(b.child ? all.filter(h => h.style === 'lado' || h.style === 'topete' || h.style === 'virado') : all)
  const trim: HumanTrim = lead ? { ear: true, moustache: '#e8eaee', old: true } : b.child ? { ear: his } : pick(his ? HIS_FACE : HER_FACE)
  // (a white dinner jacket goes with black trousers)
  const legs: HumanLegs = his ? { type: b.child ? 'shorts' : 'full', color: cut.color === '#f0e8d8' ? BLACK : cut.color, shoes: '#15151a' } : { type: 'bare', shoes: cut.cut?.accent ?? cut.color }
  const cloth = zombie ? rot(cut.color) : cut.color
  // (what the hair hides, and what the mouth of a zombie leaves no room for)
  const { lips, beard, ...worn } = trim
  return {
    ...base, top: zombie ? zTop(top) : top, hair: zombie ? zHair(hair) : hair, legs: zombie ? zLegs(legs) : legs, trim: zombie ? worn : { ...worn, ...(lips ? { lips } : {}), ...(beard ? { beard } : {}) },
    // his sleeves to the wrist, the shirt's cuff showing; her arms bare, with gloves over the elbow
    ...(his ? { sleeve: 1, sleeveColor: cloth, cuff: zombie ? '#c9c5b0' : WHITE } : { sleeve: 0, glove: { color: zombie ? '#c9c7b4' : WHITE, from: b.child ? 0.8 : 0.42 } }),
  }
}
const keyOf = (b: HordeBody) => `${b.look}${b.child ? 'c' : ''}${b.wear ?? ''}${b.hat ? `h${b.hat}` : ''}`
/** What tells one of them from the others in the images kept (components/pigchicken/draw/human-figure.ts). */
export const hordeKey = (b: HordeBody, zombie: boolean) => `${zombie ? 'z' : 'p'}${keyOf(b)}`

const withHat = (v: HumanSpec | null, hat: GearMarks = 0): HumanSpec | null => v && v.hair.cap && hat ? { ...v, hair: hat < 0 ? bareHair(v.hair) : { ...v.hair, capMarks: hat } } : v
/** The zombie a seed draws. */
export const hordeZombie = (b: HordeBody) => cached(hordeKey(b, true), () => withHat(b.wear ? galaSpec(b, true) : specOf(hordeLook(b)), b.hat))
/** The hat it was born with, as lib/pigchicken/headgear.ts names it (null: a bare head). */
export function hordeHat(b: HordeBody) {
  if (b.wear) return null
  const id = hordeLook(b).comb
  return partOf('comb', id).human?.hair?.cap ? `comb:${id}` : null
}
/** The person that zombie was: the same parts, alive (what it becomes when the music turns it). */
export function hordePerson(b: HordeBody) {
  return cached(hordeKey(b, false), () => {
    if (b.wear) return galaSpec(b, false)
    const look = hordeLook(b)
    for (const s of HUMAN_SLOTS) look[s] = look[s].replace(/-zumbi$/, '')
    return withHat(specOf(look), b.hat)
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
    const lunge: HumanPose = { ...B, lean: 36, head: 18, hipDx: 13 * k, hipDrop: 13 * k, footF: foot(30 * k), armF: { a: 88, b: -4 }, armB: { a: 72, b: 6 } }
    const snap: HumanPose = { ...lunge, lean: 41, head: 27, armF: { a: 66, b: 34 }, armB: { a: 54, b: 38 } }
    // the front foot leaves the ground and stamps down just before the bite
    const step: HumanPose = { ...humanBlend(wind, lunge, 0.45), footF: foot(16 * k, 9 * k, -10) }
    return { pose: keyed([[0, B], [bite * 0.5, wind], [bite * 0.74, step], [bite * 0.94, lunge], [bite, snap], [bite + (1 - bite) * 0.4, snap], [1, B]], u), face: { mood: 'angry', talk: u > bite * 0.35 && u < bite ? 1 : 0 } }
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

// ---------- the audience of the Casa de ópera (lib/pigchicken/opera.ts) ----------
export type GuestLook = 'cured' | 'seek' | 'seated' | 'grabbed' | 'stand' | 'dance' | 'maestro' | 'flee' | 'bow' | 'robot' | 'tend'
/** The person a zombie turned into, in the hall (t: seconds in what they are doing; beat: the waltz's, in thirds of a bar). */
export function guestFrame(v: HumanSpec, state: GuestLook, t: number, beat: number, speed = 0): HordeFrame {
  const sk = HUMAN_SKEL[v.skel], k = sk.thigh / 50, B = humanIdle(v, t), blink = t % 3.7 < 0.12 ? 1 : 0
  if (state === 'seated') return { pose: humanSit(v, t), face: { mood: t < 1.2 ? 'happy' : 'neutral', blink } }
  if (state === 'grabbed') {
    const w = Math.sin(t * 17) * 9
    return { pose: { ...B, lean: -12 + w * 0.3, head: -14, armF: { a: 142 + w, b: 24 }, armB: { a: 156 - w, b: 18 } }, face: { mood: 'scared', talk: 1 } }
  }
  if (state === 'cured') {
    // comes round: looks at the hands, then puts the clothes straight
    const look: HumanPose = { ...B, head: 26, lean: 5, armF: { a: 40, b: 78 }, armB: { a: 46, b: 70 } }, neat: HumanPose = { ...B, lean: -3, armF: { a: 18, b: 118 }, armB: { a: 24, b: 112 } }
    return { pose: keyed([[0, humanBlend(B, look, 0.4)], [0.3, look], [0.6, look], [0.85, neat], [1.3, B]], t), face: { mood: t < 0.6 ? 'shocked' : 'happy' } }
  }
  if (state === 'stand') {
    // on their feet, clapping on the beat
    const c = Math.abs(Math.sin(beat * Math.PI)), hop = Math.max(0, Math.sin(beat * Math.PI * 2)) * 2 * k
    return { pose: { ...B, hipDrop: hop, armF: { a: 58, b: 60 + c * 26 }, armB: { a: 70, b: 48 + c * 26 } }, face: { mood: 'happy', talk: 0.6 } }
  }
  if (state === 'dance') {
    const s = Math.sin(beat * Math.PI * 2 / 3), up = Math.max(0, Math.sin(beat * Math.PI)) * 3 * k
    return { pose: { ...B, rootLift: 0, hipDrop: 5 * k - up, hipDx: s * 6 * k, lean: s * 5, head: -4, footF: { x: 8 * k + s * 9 * k, y: Math.max(0, s) * 7 * k, pitch: 0 }, footB: { x: -9 * k + s * 6 * k, y: Math.max(0, -s) * 7 * k, pitch: 0 }, armF: { a: 84, b: 12 }, armB: { a: 104, b: 8 } }, face: { mood: 'happy' } }
  }
  if (state === 'robot') {
    // on their own, like a machine: a new pose on each beat, reached at once and held; never both arms ahead
    const at = (n: number): HumanPose => {
      const q = ((n % 4) + 4) % 4, side = q % 2 ? -1 : 1, bent = { a: q < 2 ? 4 : 62, b: q < 2 ? 88 : 84 }, down = { a: q < 2 ? -34 : -12, b: q < 2 ? 78 : 4 }
      return { ...B, lean: 0, head: q < 2 ? 0 : side * 10, hipDrop: (q % 2) * 4 * k, armF: side > 0 ? bent : down, armB: side > 0 ? down : bent }
    }
    const n = Math.floor(beat), u = Math.min(1, (beat - n) / 0.28)
    return { pose: humanBlend(at(n - 1), at(n), ease(u)), face: { mood: 'happy', blink } }
  }
  if (state === 'tend') {
    // at a machine: a hand on it, the other on the hip, the head going with the beat
    const s = Math.sin(beat * Math.PI * 2)
    return { pose: { ...B, lean: 5, head: 4 + s * 6, hipDrop: Math.max(0, s) * 2 * k, armF: { a: 46 + Math.sin(beat * Math.PI) * 10, b: 34 }, armB: { a: -36, b: 82 } }, face: { mood: 'happy', blink } }
  }
  if (state === 'bow') {
    const down: HumanPose = { ...B, lean: 62, head: 20, hipDx: -12 * k, armF: { a: 30, b: 92 }, armB: { a: -34, b: 6 } }
    return { pose: keyed([[0, B], [0.7, down], [1.9, down], [2.6, B]], t % 4.4), face: { mood: 'happy' } }
  }
  const run = state === 'flee', step = humanGaitDistance(run ? 'run' : 'walk', sk) * HORDE_SCALE
  return { pose: humanGait(run ? 'run' : 'walk', (((t * speed) / step) % 1 + 1) % 1, v), face: { mood: run ? 'scared' : 'happy' } }
}
