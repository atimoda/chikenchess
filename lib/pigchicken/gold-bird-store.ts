// The Beija-flores-dourados of the Pátio open in this browser (lib/pigchicken/gold-bird.ts has their rules): the
// flowers the layout has, the bird of each one while it is loose and when the next one is born. Runtime only: the
// layout keeps the params, never where the bird is.
//
// Who flies them: offline, this browser; online, the lobby's owner, which sends where each one is ~10 times a second
// (the game server's "share" message, lib/pigchicken/net-world-sync.ts, key `gb`); the others show mirrors that glide
// to where the owner says. A Passaguá of another browser over a mirror asks the owner for the bird the way a chick of
// another browser is asked for (lib/pigchicken/net-souls.ts, "take"/"give"): the first one to ask gets it. A browser
// that becomes the owner flies on from the birds it was shown.
//
// The Parquinho says where the flowers are, steps the birds and offers them to the Passaguás
// (components/pigchicken/gold-bird-play.ts).
import { goldBirdStep, newGoldBird, type GoldBird, type GoldBirdParams, type GoldBox, type GoldMode, type HummerId } from './gold-bird'

// a flower in the world: where its bird is born (world units) and the element's params
export type GoldNest = { id: string; x: number; y: number; params: GoldBirdParams }
export type GoldRole = 'local' | 'owner' | 'follower'
// a bird as it is shown: n: its number in the lobby (what a Passaguá of another browser asks for)
export type GoldSeen = { id: string; kind: HummerId; n: number; x: number; y: number; face: 1 | -1; mode: GoldMode; vx: number; vy: number; worth: number }

// its ids among the things a Passaguá catches (the chicks' are small numbers)
export const GOLD_NET_BASE = 900_000
type Live = { n: number; bird: GoldBird | null; back: number } // back: s until the next one is born (Infinity: never)
// a follower's: where the owner said it is, where it is drawn, and for how long it hides (asked of the owner)
type Mirror = { n: number; x: number; y: number; tx: number; ty: number; face: 1 | -1; mode: GoldMode; vx: number; vy: number; hidden: number }

let nests: GoldNest[] = []
const lives = new Map<string, Live>()
const mirrors = new Map<string, Mirror>()
let role: GoldRole = 'local'
let nextN = 0
// the flowers whose bird was caught on this screen a moment ago: a little cloud is due there (the Parquinho takes them)
const puffs: { x: number; y: number }[] = []

const authority = () => role !== 'follower'
const MODES: readonly GoldMode[] = ['hover', 'dart', 'flee', 'tired']

/** the flowers of the layout shown now: a new one gets its bird, one that left takes its bird with it */
export function setGoldNests(list: GoldNest[]) {
  nests = list
  for (const n of list) if (!lives.has(n.id)) lives.set(n.id, { n: nextN++, bird: authority() ? newGoldBird(n, n.params) : null, back: Infinity })
  for (const id of [...lives.keys()]) if (!list.some(n => n.id === id)) { lives.delete(id); mirrors.delete(id) }
}
/** another Pátio opened: nothing of the last one stays */
export function resetGoldBirds() { nests = []; lives.clear(); mirrors.clear(); puffs.length = 0; nextN = 0 }

/** offline (`local`) or online, who flies the birds. A follower that becomes the owner goes on from what it was shown */
export function setGoldRole(next: GoldRole) {
  if (next === role) return
  const was = role
  role = next
  if (next === 'follower') { for (const l of lives.values()) l.bird = null; return }
  for (const nest of nests) {
    const l = lives.get(nest.id)
    if (!l) continue
    const m = mirrors.get(nest.id)
    if (was === 'follower') {
      // the bird the owner showed goes on from where it was; one it did not show was caught there
      l.bird = m ? { ...newGoldBird(nest, nest.params), x: m.x, y: m.y, face: m.face } : null
      l.back = m ? Infinity : nest.params.respawn > 0 ? nest.params.respawn : Infinity
      if (m) { l.n = m.n; nextN = Math.max(nextN, m.n + 1) }
    }
  }
  mirrors.clear()
}
export const goldRole = () => role

/** a frame: the one who flies them moves each bird and counts the time to the next one; a follower's mirrors glide to
 * where the owner said */
export function stepGoldBirds(dt: number, env: { box: GoldBox; threats: readonly { x: number; y: number }[] }, rand: () => number = Math.random) {
  if (!authority()) {
    for (const m of mirrors.values()) {
      m.hidden = Math.max(0, m.hidden - dt)
      m.tx += m.vx * dt; m.ty += m.vy * dt
      const k = Math.min(1, dt * 14)
      m.x += (m.tx - m.x) * k; m.y += (m.ty - m.y) * k
    }
    return
  }
  for (const nest of nests) {
    const l = lives.get(nest.id)
    if (!l) continue
    if (l.bird) goldBirdStep(l.bird, nest.params, { nest, box: env.box, threats: env.threats }, dt, rand)
    else if (l.back !== Infinity && (l.back -= dt) <= 0) { l.bird = newGoldBird(nest, nest.params); l.back = Infinity; l.n = nextN++ }
  }
}

/** the birds loose now, as this screen shows them */
export function goldBirdsSeen(): GoldSeen[] {
  const out: GoldSeen[] = []
  for (const nest of nests) {
    const l = lives.get(nest.id)
    if (authority()) { if (l?.bird) out.push({ id: nest.id, kind: nest.params.kind, n: l.n, x: l.bird.x, y: l.bird.y, face: l.bird.face, mode: l.bird.mode, vx: l.bird.vx, vy: l.bird.vy, worth: nest.params.worth }) }
    else { const m = mirrors.get(nest.id); if (m && m.hidden <= 0) out.push({ id: nest.id, kind: nest.params.kind, n: m.n, x: m.x, y: m.y, face: m.face, mode: m.mode, vx: m.vx, vy: m.vy, worth: nest.params.worth }) }
  }
  return out
}
/** the flowers, and whether each one's bird is away (caught, not born again yet) */
export const goldNestsSeen = () => nests.map(n => ({ ...n, empty: authority() ? !lives.get(n.id)?.bird : !mirrors.has(n.id) }))

/** a Passaguá caught it. The one who flies it: it is gone, and another one is born after the flower's time. A
 * follower: its mirror hides while the owner answers (1.5 s; it shows again if the owner kept it) */
export function catchGoldBird(id: string) {
  const nest = nests.find(n => n.id === id)
  if (!nest) return
  if (!authority()) { const m = mirrors.get(id); if (m) m.hidden = 1.5; return }
  const l = lives.get(id)
  if (!l?.bird) return
  l.bird = null
  l.back = nest.params.respawn > 0 ? nest.params.respawn : Infinity
}
/** a shove (a Passaguá with no Gaiola): it runs at once, whatever its reaction */
export function scareGoldBird(id: string) {
  const l = lives.get(id), nest = nests.find(n => n.id === id)
  if (authority() && l?.bird && nest && l.bird.mode !== 'tired') l.bird.seen = nest.params.react
}
export const takeGoldPuffs = () => puffs.splice(0)

// ---------- over the network ----------

// [the flower's element id, the bird's number, x, y, face, mode, vx, vy]
export type NetGoldBird = [string, number, number, number, number, number, number, number]
export type NetGoldMsg = { l: NetGoldBird[] }
export const NET_GOLD_MAX = 16

/** the owner's birds for everyone (null: not the owner, or no flower in this Pátio) */
export function goldNetOut(): NetGoldMsg | null {
  if (role !== 'owner' || !nests.length) return null
  const l: NetGoldBird[] = []
  for (const nest of nests.slice(0, NET_GOLD_MAX)) {
    const b = lives.get(nest.id)
    if (b?.bird) l.push([nest.id, b.n, Math.round(b.bird.x), Math.round(b.bird.y), b.bird.face, MODES.indexOf(b.bird.mode), Math.round(b.bird.vx), Math.round(b.bird.vy)])
  }
  return { l }
}
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
/** the owner's birds, on a follower: each mirror goes to where it is now; one the owner no longer has is gone (caught:
 * a little cloud where it was) */
export function receiveGoldNet(raw: unknown, fromOwner: boolean) {
  if (role !== 'follower' || !fromOwner) return
  const m = raw as NetGoldMsg | null
  if (!m || typeof m !== 'object' || !Array.isArray(m.l)) return
  const seen = new Set<string>()
  for (const e of m.l.slice(0, NET_GOLD_MAX)) {
    if (!Array.isArray(e) || typeof e[0] !== 'string' || !nests.some(n => n.id === e[0]) || !e.slice(1, 8).every(num)) continue
    const id = e[0], was = mirrors.get(id)
    const x = Math.max(-1e6, Math.min(1e6, e[2])), y = Math.max(-1e6, Math.min(1e6, e[3]))
    const next: Mirror = {
      n: Math.max(0, Math.min(99_999, Math.round(e[1]))), x: was?.x ?? x, y: was?.y ?? y, tx: x, ty: y, face: e[4] < 0 ? -1 : 1, mode: MODES[e[5]] ?? 'hover',
      vx: Math.max(-4000, Math.min(4000, e[6])), vy: Math.max(-4000, Math.min(4000, e[7])), hidden: was && was.n === Math.round(e[1]) ? was.hidden : 0,
    }
    // (another bird at the same flower: it is born there, it does not glide in from where the last one was caught)
    if (was && was.n !== next.n) { next.x = x; next.y = y }
    mirrors.set(id, next); seen.add(id)
  }
  for (const [id, was] of [...mirrors]) if (!seen.has(id)) { mirrors.delete(id); if (was.hidden <= 0) puffs.push({ x: was.x, y: was.y }) }
}
