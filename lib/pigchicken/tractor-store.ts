// The Tratores of the Pátio open in this browser (lib/pigchicken/tractor.ts has their rules): the ones the layout has,
// how far each one went from its place, its mode and who sits at its wheel. Runtime only: the layout keeps the
// params, never where the tractor went.
//
// Who moves them: offline, this browser; online, the lobby's owner, which sends where each one is ~10 times a second
// (the game server's "share" message, lib/pigchicken/net-world-sync.ts, key `tr`); the others show mirrors that glide
// to where the owner says. The one exception is a tractor driven by a player of another browser: that browser moves
// it and sends it to the owner, which passes it on to everyone. Getting in from another browser is asked of the owner
// (the first one to ask gets the wheel); getting out is said by the driver's browser.
//
// The events that start a drive by itself (the Pátio opening, the match going "Valendo!", someone in the trailer) are
// seen by whoever moves the tractor. The Parquinho says where the tractors are, who is in their trailers and how
// each driver steers (components/pigchicken/tractor-play.ts).
import { armTractor, canDrive, enterTractor, leaveTractor, newTractorRun, tractorLimits, tractorStep, TRACTOR_MODES, type TractorMode, type TractorParams, type TractorRun } from './tractor'

// a tractor in the world: its element's box (world units) and params
export type TractorBox = { id: string; x: number; y: number; w: number; h: number; params: TractorParams }
export type TractorRole = 'local' | 'owner' | 'follower'
// a tractor as this screen shows it
export type TractorSeen = { box: TractorBox; off: number; vx: number; mode: TractorMode; driver: string | null; wait: number }

let boxes: TractorBox[] = []
const runs = new Map<string, TractorRun>()
// on a mirror: where the one who moves it said it is (it glides there)
const targets = new Map<string, number>()
let role: TractorRole = 'local'
let myPid = -1
// the Pátio's walls (world x), set by the Parquinho
let walls = { l: -Infinity, r: Infinity }
// the tractors whose "Ao abrir o Pátio" already fired; whether each one had someone in its trailer a frame ago
const opened = new Set<string>()
const ridden = new Map<string, boolean>()
// the match a frame ago (null: not seen yet; a match already on when the Pátio opens is no event)
let lastPhase: string | null = null, lastRound: number | null = null
// how each driver of this browser steers now (-1..1)
const steers = new Map<string, number>()
// a follower's asks for the wheel (sent with the next message), and the tractors it just got out of: for a moment it
// does not take back a wheel the owner still says is its own (that message left before the owner heard)
let asks: [string, string][] = []
const leftAt = new Map<string, number>()
let clock = 0, dirty = true, sinceSync = 0
// a match just began and a tractor gathers its players: the Parquinho puts them in its trailer
let gather: TractorBox | null = null

const whoOf = (pid: number, local: string) => `${pid}:${local}`
const pidOf = (who: string | null) => (who === null ? null : Number(who.slice(0, who.indexOf(':'))))
// whether this browser moves the tractor: offline or the owner, unless another browser's player drives it; a follower,
// only the one its own player drives
const moves = (run: TractorRun) => (role === 'follower' ? pidOf(run.driver) === myPid : run.driver === null || pidOf(run.driver) === myPid || role === 'local')
const limitsOf = (b: TractorBox) => tractorLimits(b, walls.l, walls.r)

/** the tractors of the layout shown now: a new one starts as its params say, one that left is gone */
export function setTractors(list: TractorBox[]) {
  boxes = list
  for (const b of list) if (!runs.has(b.id)) runs.set(b.id, newTractorRun(b.params))
  for (const id of [...runs.keys()]) if (!list.some(b => b.id === id)) { runs.delete(id); targets.delete(id); opened.delete(id); ridden.delete(id); leftAt.delete(id) }
  dirty = true
}
/** the Pátio's walls (world x): no tractor drives past them */
export function setTractorWalls(l: number, r: number) { walls = { l, r } }
/** another Pátio opened: nothing of the last one stays */
export function resetTractors() {
  boxes = []; runs.clear(); targets.clear(); opened.clear(); ridden.clear(); steers.clear(); leftAt.clear(); asks = []; gather = null
  lastPhase = null; lastRound = null; dirty = true
}
// this browser's id in the lobby changed (it went online, dropped, came back): its drivers keep their wheels under the
// new one. A follower's are the owner's to give, so it asks for them again; offline, the other browsers' drivers are gone
function rewheel(next: TractorRole, pid: number) {
  asks = []; steers.clear(); leftAt.clear()
  for (const [id, run] of runs) {
    if (run.driver === null) continue
    const own = pidOf(run.driver) === myPid, who = whoOf(pid, run.driver.slice(run.driver.indexOf(':') + 1))
    if (own && next !== 'follower') run.driver = who
    else if (own || next === 'local') { leaveTractor(run); if (own) asks.push([id, who]) }
  }
  dirty = true
}
/** offline (`local`) or online, who moves them; pid: this browser's in the lobby */
export function setTractorRole(next: TractorRole, pid: number) {
  if (pid !== myPid) rewheel(next, pid)
  myPid = pid
  if (next === role) return
  const was = role
  role = next
  // a follower that becomes the owner goes on from what it was shown; the wheels of who left stay as they were
  // (the Pátio opened long ago, and whoever is in a trailer got in before: neither starts a drive now)
  if (was === 'follower') for (const [id, run] of runs) {
    const to = targets.get(id)
    if (to !== undefined) run.off = to
    opened.add(id); ridden.set(id, true)
  }
  targets.clear(); dirty = true
}
export const tractorRole = () => role
/** a player of this browser as the tractors know her */
export const tractorWho = (local: string) => whoOf(myPid, local)

/** the tractors as this screen shows them */
export function tractorsSeen(): TractorSeen[] {
  const out: TractorSeen[] = []
  for (const box of boxes) { const r = runs.get(box.id); if (r) out.push({ box, off: r.off, vx: r.vx, mode: r.mode, driver: r.driver, wait: r.wait }) }
  return out
}
/** the tractor a player of this browser drives (null: none) */
export function drivenBy(local: string): TractorSeen | null {
  const who = tractorWho(local)
  return tractorsSeen().find(t => t.driver === who) ?? null
}
/** how a driver of this browser steers now */
export function steerTractor(local: string, steer: number) { steers.set(tractorWho(local), Math.max(-1, Math.min(1, steer))) }

/** Usar at the cab: the player sits at the wheel (a follower asks the owner; it is hers once the owner says so) */
export function getInTractor(id: string, local: string) {
  const run = runs.get(id), box = boxes.find(b => b.id === id), who = tractorWho(local)
  if (!run || !box || !canDrive(run, box.params) || [...runs.values()].some(r => r.driver === who)) return
  if (role === 'follower') { if (!asks.some(a => a[0] === id)) asks.push([id, who]); return }
  enterTractor(run, who); dirty = true
}
/** Usar or Pular at the wheel: she gets out; it stays on where it is */
export function getOutOfTractor(local: string) {
  const who = tractorWho(local)
  for (const [id, run] of runs) {
    if (run.driver !== who || !moves(run)) continue
    leaveTractor(run); steers.delete(who); dirty = true
    if (role === 'follower') leftAt.set(id, clock)
  }
}

/** the tractor whose trailer the players of the match that just began go into (said once) */
export function takeTractorGather() { const g = gather; gather = null; return g }

export type TractorEnv = {
  /** the Pátio's match now (null: no match in this Pátio) */
  match: { phase: string; round: number } | null
  /** how many players are in a tractor's trailer now (all of them, this browser's and the others') */
  riders: (seen: TractorSeen) => number
  /** whether another browser is still in the lobby (its driver gets out when it leaves) */
  present?: (pid: number) => boolean
  /** the Modo editor is on: every tractor waits at its place as the Pátio opens */
  editing?: boolean
}

/** a frame: the one who moves each tractor sees its events and drives it; a mirror glides to where it was said to be */
export function stepTractors(dt: number, env: TractorEnv) {
  clock += dt; sinceSync += dt
  if (env.editing) {
    for (const b of boxes) runs.set(b.id, newTractorRun(b.params))
    opened.clear(); ridden.clear(); targets.clear()
    return
  }
  const m = env.match
  const began = !!m && lastRound !== null && m.round > lastRound && m.phase !== 'idle'
  const valendo = !!m && lastPhase !== null && m.phase === 'playing' && lastPhase !== 'playing'
  lastPhase = m ? m.phase : 'idle'; lastRound = m ? m.round : 0
  // (every browser puts its own players of the match in the trailer: the first tractor that gathers them)
  if (began) gather = boxes.find(b => b.params.trigger === 'match' && b.params.gather) ?? null
  for (const box of boxes) {
    const run = runs.get(box.id)
    if (!run) continue
    const p = box.params
    // a driver whose browser left: the wheel is free
    if (role !== 'follower' && run.driver && pidOf(run.driver) !== myPid && env.present && !env.present(pidOf(run.driver)!)) { leaveTractor(run); dirty = true }
    if (!moves(run)) {
      const to = targets.get(box.id)
      if (to !== undefined) {
        targets.set(box.id, to + run.vx * dt)
        run.off += (to + run.vx * dt - run.off) * Math.min(1, dt * 12)
      }
      continue
    }
    const seen: TractorSeen = { box, off: run.off, vx: run.vx, mode: run.mode, driver: run.driver, wait: run.wait }
    if (!run.driver) {
      // its event: the Pátio opened, the match began (it goes back to its place to wait for its players) and went
      // "Valendo!", someone got into the trailer while it waits at its place
      if (p.trigger === 'open' && !opened.has(box.id)) { opened.add(box.id); armTractor(run, p); dirty = true }
      if (p.trigger === 'match' && began) { run.off = 0; run.vx = 0; run.wait = -1; if (run.mode !== 'off') run.mode = 'idle'; dirty = true }
      if (p.trigger === 'match' && valendo) { armTractor(run, p); dirty = true }
      if (p.trigger === 'riders') {
        const riding = env.riders(seen) > 0, was = ridden.get(box.id) ?? false
        ridden.set(box.id, riding)
        if (riding && !was && Math.abs(run.off) < 1 && run.wait < 0 && (run.mode === 'off' || run.mode === 'idle')) { armTractor(run, p); dirty = true }
      }
    }
    const was = run.mode
    tractorStep(run, p, limitsOf(box), dt, run.driver ? steers.get(run.driver) ?? 0 : 0)
    if (run.mode !== was) dirty = true
  }
}

// ---------- over the network ----------

// [the element's id, how far from its place, vx, mode, who drives it ('' nobody)]
export type NetTractor = [string, number, number, number, string]
// l: the tractors (the owner's, or the one a follower drives); u: a follower's asks for a wheel [id, who]
export type NetTractorMsg = { l?: NetTractor[]; u?: [string, string][] }
export const NET_TRACTOR_MAX = 16
const WHO = /^-?\d{1,6}:p\d{1,2}$/

/** what this browser says about the tractors now (null: nothing): the owner, the ones it moves or passes on, at least
 * once a second; a follower, the one its player drives, and its asks */
export function tractorNetOut(): NetTractorMsg | null {
  if (role === 'local' || !boxes.length) return null
  const moving = [...runs.values()].some(r => r.vx !== 0 || r.wait >= 0)
  const msg: NetTractorMsg = {}
  if (asks.length) { msg.u = asks.slice(0, NET_TRACTOR_MAX); asks = [] }
  const out = (id: string, r: TractorRun): NetTractor => [id, Math.round(r.off * 10) / 10, Math.round(r.vx), TRACTOR_MODES.indexOf(r.mode), r.driver ?? '']
  if (role === 'owner' && (dirty || moving || sinceSync >= 1)) msg.l = boxes.slice(0, NET_TRACTOR_MAX).flatMap(b => { const r = runs.get(b.id); return r ? [out(b.id, r)] : [] })
  if (role === 'follower') {
    // its driver's tractor, and the one it just got out of (so the owner hears the wheel is free)
    const mine = boxes.flatMap(b => { const r = runs.get(b.id); return r && (pidOf(r.driver) === myPid || (leftAt.has(b.id) && clock - leftAt.get(b.id)! < 0.6)) ? [out(b.id, r)] : [] })
    if (mine.length && (dirty || moving || sinceSync >= 1)) msg.l = mine
  }
  if (msg.l) { dirty = false; sinceSync = 0 }
  return msg.l || msg.u ? msg : null
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
/** what another browser said: from the owner, every tractor (a mirror goes there; one this browser's player was given
 * the wheel of is now moved here); from a follower to the owner, the tractor its player drives and its asks */
export function receiveTractorNet(from: number, raw: unknown, fromOwner: boolean) {
  if (role === 'local') return
  const m = raw as NetTractorMsg | null
  if (!m || typeof m !== 'object') return
  if (role === 'owner' && Array.isArray(m.u)) for (const a of m.u.slice(0, NET_TRACTOR_MAX)) {
    if (!Array.isArray(a) || typeof a[0] !== 'string' || typeof a[1] !== 'string' || !WHO.test(a[1]) || pidOf(a[1]) !== from) continue
    const run = runs.get(a[0]), box = boxes.find(b => b.id === a[0])
    if (run && box && canDrive(run, box.params) && ![...runs.values()].some(r => r.driver === a[1])) { enterTractor(run, a[1]); dirty = true }
  }
  if (!Array.isArray(m.l)) return
  for (const e of m.l.slice(0, NET_TRACTOR_MAX)) {
    if (!Array.isArray(e) || typeof e[0] !== 'string' || !num(e[1]) || !num(e[2]) || !num(e[3]) || typeof e[4] !== 'string') continue
    const run = runs.get(e[0])
    if (!run) continue
    const off = Math.max(-1e6, Math.min(1e6, e[1])), vx = Math.max(-4000, Math.min(4000, e[2])), mode = TRACTOR_MODES[e[3]] ?? 'idle'
    const driver = e[4] && WHO.test(e[4]) ? e[4] : null
    if (role === 'owner') {
      // only the browser whose player drives it moves it (getting out included)
      if (pidOf(run.driver) !== from || (driver !== null && pidOf(driver) !== from)) continue
      run.vx = vx; run.mode = mode; run.driver = driver; run.wait = -1; dirty = true
      // (it glides there while she drives; she got out: from where she left it, it is this browser's again)
      if (driver) targets.set(e[0], off); else { run.off = off; targets.delete(e[0]) }
      continue
    }
    if (!fromOwner) continue
    if (moves(run)) continue // its own player drives it: this browser moves it
    if (pidOf(driver) === myPid && !(leftAt.has(e[0]) && clock - leftAt.get(e[0])! < 1.5)) {
      // the owner gave the wheel to a player of this browser: from here on it moves it
      run.off = off; run.vx = vx; run.mode = mode; run.driver = driver; run.wait = -1; targets.delete(e[0])
      continue
    }
    if (!targets.has(e[0])) run.off = off
    targets.set(e[0], off)
    run.vx = vx; run.mode = mode; run.driver = pidOf(driver) === myPid ? null : driver; run.wait = -1
  }
}
