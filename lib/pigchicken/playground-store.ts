// Runtime state and online sync for the Pátio's Parquinho elements (lib/pigchicken/playground.ts):
// Balanço (swings with 1..4 seats), Gangorra (seesaws), Escorregador (slides) and Trepa-trepa (monkeybars).
//
// Offline: this browser simulates everything. Online (share key `pg`): the lobby owner simulates all seesaws
// and empty/own swings and broadcasts them ~10x/s while moving; a follower whose player sits on a swing seat
// simulates that seat locally for zero input lag and reports it to the owner, who relays it to everyone.
import {
  newSeesawRun, newSwingRun, resizeSwingRun, seesawGeometry, seesawStep, swingGeometry, swingSeatStep,
  type Box, type MonkeyBarsParams, type SeesawCatapult, type SeesawParams, type SeesawRider, type SeesawRun,
  type SlideParams, type SwingParams, type SwingRun, type SwingSeatRun, type SwingWalker,
} from './playground'
import {
  STARFLYER_PHASES, newStarFlyerRun, resizeStarFlyerRun, starFlyerGeometry, starFlyerStep,
  type StarFlyerParams, type StarFlyerPhase, type StarFlyerRiderInput, type StarFlyerRun,
} from './starflyer'
import {
  FERRIS_PHASES, ferrisGeometry, ferrisStep, newFerrisRun, resizeFerrisRun,
  type FerrisParams, type FerrisPhase, type FerrisRiderInput, type FerrisRun,
} from './ferriswheel'
import {
  COASTER_PHASES, buildCoasterTrack, coasterStep, newCoasterRun, resizeCoasterRun,
  type CoasterParams, type CoasterPhase, type CoasterRiderInput, type CoasterRun, type CoasterTrack,
} from './rollercoaster'

export type PlaygroundRole = 'local' | 'owner' | 'follower'

export type SwingBox = Box & { id: string; params: SwingParams }
export type SeesawBox = Box & { id: string; params: SeesawParams }
export type SlideBox = Box & { id: string; params: SlideParams }
export type MonkeyBox = Box & { id: string; params: MonkeyBarsParams }
export type StarFlyerBox = Box & { id: string; params: StarFlyerParams }
export type FerrisBox = Box & { id: string; params: FerrisParams }
export type CoasterBox = Box & { id: string; params: CoasterParams }

export type SwingSeen = { box: SwingBox; seats: SwingSeatRun[] }
export type SeesawSeen = { box: SeesawBox; angle: number; omega: number }
export type MonkeySeen = { box: MonkeyBox; jolt: number; phase: number }
export type StarFlyerSeen = { box: StarFlyerBox; run: StarFlyerRun }
export type FerrisSeen = { box: FerrisBox; run: FerrisRun }
export type CoasterSeen = { box: CoasterBox; run: CoasterRun; track: CoasterTrack }

let swings: SwingBox[] = []
let seesaws: SeesawBox[] = []
let slides: SlideBox[] = []
let monkeys: MonkeyBox[] = []
let flyers: StarFlyerBox[] = []
let ferrisWheels: FerrisBox[] = []
let coasters: CoasterBox[] = []

const swingRuns = new Map<string, SwingRun>()
const seesawRuns = new Map<string, SeesawRun>()
const monkeyJolts = new Map<string, { amp: number; phase: number }>()
const flyerRuns = new Map<string, StarFlyerRun>()
const ferrisRuns = new Map<string, FerrisRun>()
const coasterRuns = new Map<string, CoasterRun>()
const coasterTracks = new Map<string, { key: string; track: CoasterTrack }>()

// On mirrors: latest target angles sent by the owner/rider
const swingTargets = new Map<string, { angle: number; omega: number }>() // key `${id}:${idx}`
const seesawTargets = new Map<string, { angle: number; omega: number }>()
const flyerTargets = new Map<string, { height: number; spin: number; omega: number; flare: number }>()
const ferrisTargets = new Map<string, { spin: number; omega: number }>()
const coasterTargets = new Map<string, { s: number; v: number }>()

let role: PlaygroundRole = 'local'
let myPid = -1

// Per-rider pump input (-1..1) and body weight (kg) from this browser
const pumps = new Map<string, { pump: number; weight: number }>()
// Per-rider Star Flyer, Ferris Wheel & Roller Coaster inputs (local riders + follower inputs received by owner)
const flyerInputs = new Map<string, StarFlyerRiderInput>()
const ferrisInputs = new Map<string, FerrisRiderInput>()
const coasterInputs = new Map<string, CoasterRiderInput>()
// Follower's pending seat requests [swingId, seatIdx, who, face]
let asks: [string, number, string, 1 | -1][] = []
// Follower's pending Star Flyer / Ferris Wheel / Coaster seat requests [id, seatIdx, who] and dismounts [id, who]
let flyerAsks: [string, number, string][] = []
let flyerLeaves: [string, string][] = []
let ferrisAsks: [string, number, string][] = []
let ferrisLeaves: [string, string][] = []
let coasterAsks: [string, number, string][] = []
let coasterLeaves: [string, string][] = []
// Recently vacated seats by this follower (prevents stale owner echo from re-seating)
const leftAt = new Map<string, number>()
const flyerLeftAt = new Map<string, number>()
const ferrisLeftAt = new Map<string, number>()
const coasterLeftAt = new Map<string, number>()

let clock = 0, dirty = true, sinceSync = 0

const seatKey = (id: string, idx: number) => `${id}:${idx}`
const whoOf = (pid: number, local: string) => `${pid}:${local}`
const pidOf = (who: string | null) => (who === null ? null : Number(who.slice(0, who.indexOf(':'))))

const movesSeat = (seat: SwingSeatRun) =>
  role === 'follower'
    ? pidOf(seat.rider) === myPid
    : seat.rider === null || pidOf(seat.rider) === myPid || role === 'local'

const movesSeesaw = () => role !== 'follower'
// Manual Star Flyer / Ferris Wheel controlled by a follower's pilot is simulated on that follower's browser for zero lag
const movesFlyer = (box: StarFlyerBox, run: StarFlyerRun) =>
  role === 'local' ? true
    : role === 'follower' ? box.params.mode === 'manual' && pidOf(run.pilot) === myPid
    : !(box.params.mode === 'manual' && run.pilot !== null && pidOf(run.pilot) !== myPid)

const movesFerris = (box: FerrisBox, run: FerrisRun) =>
  role === 'local' ? true
    : role === 'follower' ? box.params.mode === 'manual' && pidOf(run.pilot) === myPid
    : !(box.params.mode === 'manual' && run.pilot !== null && pidOf(run.pilot) !== myPid)

const movesCoaster = (box: CoasterBox, run: CoasterRun) =>
  role === 'local' ? true
    : role === 'follower' ? box.params.mode === 'manual' && pidOf(run.pilot) === myPid
    : !(box.params.mode === 'manual' && run.pilot !== null && pidOf(run.pilot) !== myPid)

function cachedTrack(box: CoasterBox): CoasterTrack {
  const key = `${box.x},${box.y},${box.w},${box.h},${box.params.closed ? 1 : 0},${box.params.cars}:${box.params.nodes.map(n => `${n.x},${n.y},${n.seg}`).join(';')}`
  const hit = coasterTracks.get(box.id)
  if (hit && hit.key === key) return hit.track
  const track = buildCoasterTrack(box, box.params)
  coasterTracks.set(box.id, { key, track })
  return track
}

export const playgroundWho = (local: string) => whoOf(myPid, local)
export const playgroundRole = () => role

/** Syncs the active layout's playground elements into the runtime store. */
export function setPlaygroundElements(next: {
  swings: SwingBox[]
  seesaws: SeesawBox[]
  slides: SlideBox[]
  monkeys: MonkeyBox[]
  flyers?: StarFlyerBox[]
  ferris?: FerrisBox[]
  coasters?: CoasterBox[]
}) {
  swings = next.swings
  seesaws = next.seesaws
  slides = next.slides
  monkeys = next.monkeys
  flyers = next.flyers ?? []
  ferrisWheels = next.ferris ?? []
  coasters = next.coasters ?? []

  for (const s of swings) {
    const cur = swingRuns.get(s.id)
    if (!cur) swingRuns.set(s.id, newSwingRun(s.params.count))
    else resizeSwingRun(cur, s.params.count)
  }
  for (const id of [...swingRuns.keys()]) {
    if (!swings.some(s => s.id === id)) {
      swingRuns.delete(id)
      for (const k of [...swingTargets.keys()]) if (k.startsWith(id + ':')) swingTargets.delete(k)
      for (const k of [...leftAt.keys()]) if (k.startsWith(id + ':')) leftAt.delete(k)
    }
  }

  for (const s of seesaws) {
    if (!seesawRuns.has(s.id)) seesawRuns.set(s.id, newSeesawRun())
  }
  for (const id of [...seesawRuns.keys()]) {
    if (!seesaws.some(s => s.id === id)) { seesawRuns.delete(id); seesawTargets.delete(id) }
  }

  for (const m of monkeys) {
    if (!monkeyJolts.has(m.id)) monkeyJolts.set(m.id, { amp: 0, phase: 0 })
  }
  for (const id of [...monkeyJolts.keys()]) {
    if (!monkeys.some(m => m.id === id)) monkeyJolts.delete(id)
  }

  for (const f of flyers) {
    const cur = flyerRuns.get(f.id)
    if (!cur) flyerRuns.set(f.id, newStarFlyerRun(f.params))
    else resizeStarFlyerRun(cur, f.params.pairs)
  }
  for (const id of [...flyerRuns.keys()]) {
    if (!flyers.some(f => f.id === id)) { flyerRuns.delete(id); flyerTargets.delete(id) }
  }

  for (const fw of ferrisWheels) {
    const cur = ferrisRuns.get(fw.id)
    if (!cur) ferrisRuns.set(fw.id, newFerrisRun(fw.params))
    else resizeFerrisRun(cur, fw.params.cabins)
  }
  for (const id of [...ferrisRuns.keys()]) {
    if (!ferrisWheels.some(fw => fw.id === id)) { ferrisRuns.delete(id); ferrisTargets.delete(id) }
  }

  for (const rc of coasters) {
    const track = cachedTrack(rc)
    const cur = coasterRuns.get(rc.id)
    if (!cur) coasterRuns.set(rc.id, newCoasterRun(rc.params, track))
    else {
      resizeCoasterRun(cur, rc.params.cars)
      if (track.totalLen > 0) {
        cur.s = track.closed ? ((cur.s % track.totalLen) + track.totalLen) % track.totalLen : Math.max(0, Math.min(track.totalLen, cur.s))
      }
    }
  }
  for (const id of [...coasterRuns.keys()]) {
    if (!coasters.some(rc => rc.id === id)) { coasterRuns.delete(id); coasterTargets.delete(id); coasterTracks.delete(id) }
  }

  dirty = true
}

/** Clears all playground runtime state when switching Pátios. */
export function resetPlayground() {
  swings = []; seesaws = []; slides = []; monkeys = []; flyers = []; ferrisWheels = []; coasters = []
  swingRuns.clear(); seesawRuns.clear(); monkeyJolts.clear(); flyerRuns.clear(); ferrisRuns.clear(); coasterRuns.clear(); coasterTracks.clear()
  swingTargets.clear(); seesawTargets.clear(); flyerTargets.clear(); ferrisTargets.clear(); coasterTargets.clear()
  pumps.clear(); flyerInputs.clear(); ferrisInputs.clear(); coasterInputs.clear()
  leftAt.clear(); flyerLeftAt.clear(); ferrisLeftAt.clear(); coasterLeftAt.clear()
  asks = []; flyerAsks = []; flyerLeaves = []; ferrisAsks = []; ferrisLeaves = []; coasterAsks = []; coasterLeaves = []
  dirty = true
}

/** This browser's id in the lobby changed (it went online, dropped, came back): its players keep their seats under the
 * new one. A follower's are the owner's to give, so it asks for them again; offline, the other browsers' riders are gone. */
function reseat(next: PlaygroundRole, pid: number) {
  const wasPid = myPid
  asks = []; flyerAsks = []; flyerLeaves = []; ferrisAsks = []; ferrisLeaves = []; coasterAsks = []; coasterLeaves = []
  pumps.clear(); flyerInputs.clear(); ferrisInputs.clear(); coasterInputs.clear()
  leftAt.clear(); flyerLeftAt.clear(); ferrisLeftAt.clear(); coasterLeftAt.clear()
  const seated = (who: string | null, ask: (who: string) => void): string | null => {
    if (who === null) return null
    if (pidOf(who) !== wasPid) return next === 'local' ? null : who
    const now = whoOf(pid, who.slice(who.indexOf(':') + 1))
    if (next !== 'follower') return now
    ask(now)
    return null
  }
  for (const [id, run] of swingRuns) run.seats.forEach((seat, i) => { seat.rider = seated(seat.rider, who => asks.push([id, i, who, seat.face])) })
  const ride = (id: string, run: { riders: (string | null)[]; pilot: string | null }, list: [string, number, string][]) => {
    const pilotAt = run.pilot === null ? -1 : run.riders.indexOf(run.pilot)
    run.riders.forEach((who, i) => { run.riders[i] = seated(who, w => list.push([id, i, w])) })
    run.pilot = run.riders[pilotAt] ?? run.riders.find(Boolean) ?? null
  }
  for (const [id, run] of flyerRuns) ride(id, run, flyerAsks)
  for (const [id, run] of ferrisRuns) ride(id, run, ferrisAsks)
  for (const [id, run] of coasterRuns) ride(id, run, coasterAsks)
  dirty = true
}

export function setPlaygroundRole(next: PlaygroundRole, pid: number) {
  if (pid !== myPid) reseat(next, pid)
  myPid = pid
  if (next === role) return
  const was = role
  role = next
  if (was === 'follower') {
    for (const [id, run] of swingRuns) {
      run.seats.forEach((seat, idx) => {
        const t = swingTargets.get(seatKey(id, idx))
        if (t) { seat.angle = t.angle; seat.omega = t.omega }
      })
    }
    for (const [id, run] of seesawRuns) {
      const t = seesawTargets.get(id)
      if (t) { run.angle = t.angle; run.omega = t.omega }
    }
    for (const [id, run] of flyerRuns) {
      const t = flyerTargets.get(id)
      if (t) { run.height = t.height; run.spin = t.spin; run.omega = t.omega; run.flare = t.flare }
    }
    for (const [id, run] of ferrisRuns) {
      const t = ferrisTargets.get(id)
      if (t) { run.spin = t.spin; run.omega = t.omega }
    }
    for (const [id, run] of coasterRuns) {
      const t = coasterTargets.get(id)
      if (t) { run.s = t.s; run.v = t.v }
    }
  }
  swingTargets.clear(); seesawTargets.clear(); flyerTargets.clear(); ferrisTargets.clear(); coasterTargets.clear(); dirty = true
}

export function swingsSeen(): SwingSeen[] {
  const out: SwingSeen[] = []
  for (const box of swings) {
    const r = swingRuns.get(box.id)
    if (r) out.push({ box, seats: r.seats })
  }
  return out
}

export function seesawsSeen(): SeesawSeen[] {
  const out: SeesawSeen[] = []
  for (const box of seesaws) {
    const r = seesawRuns.get(box.id)
    if (r) out.push({ box, angle: r.angle, omega: r.omega })
  }
  return out
}

export function slidesSeen(): readonly SlideBox[] { return slides }

export function monkeysSeen(): MonkeySeen[] {
  return monkeys.map(box => {
    const j = monkeyJolts.get(box.id)
    return { box, jolt: j ? j.amp : 0, phase: j ? j.phase : 0 }
  })
}

export function starFlyersSeen(): StarFlyerSeen[] {
  const out: StarFlyerSeen[] = []
  for (const box of flyers) {
    const run = flyerRuns.get(box.id)
    if (run) out.push({ box, run })
  }
  return out
}

export function ferrisWheelsSeen(): FerrisSeen[] {
  const out: FerrisSeen[] = []
  for (const box of ferrisWheels) {
    const run = ferrisRuns.get(box.id)
    if (run) out.push({ box, run })
  }
  return out
}

export function coastersSeen(): CoasterSeen[] {
  const out: CoasterSeen[] = []
  for (const box of coasters) {
    const run = coasterRuns.get(box.id)
    if (run) out.push({ box, run, track: cachedTrack(box) })
  }
  return out
}

export function joltMonkeyBars(id: string, strength = 1) {
  const j = monkeyJolts.get(id)
  if (j) j.amp = Math.min(1, Math.max(j.amp, strength))
}

/** Finds which swing seat a local player is currently seated on (null if none). */
export function swingRiddenBy(local: string): { box: SwingBox; index: number; seat: SwingSeatRun } | null {
  const who = playgroundWho(local)
  for (const box of swings) {
    const run = swingRuns.get(box.id)
    if (!run) continue
    for (let i = 0; i < run.seats.length; i++) {
      if (run.seats[i].rider === who) return { box, index: i, seat: run.seats[i] }
    }
  }
  return null
}

/** Sets the current frame's pumping input (-1..1) and body weight for a seated local player. */
export function pumpSwing(local: string, pump: number, weight: number) {
  pumps.set(playgroundWho(local), { pump: Math.max(-1, Math.min(1, pump)), weight })
}

const isAnySwingRider = (who: string) => {
  for (const r of swingRuns.values()) if (r.seats.some(s => s.rider === who)) return true
  for (const r of flyerRuns.values()) if (r.riders.includes(who)) return true
  for (const r of ferrisRuns.values()) if (r.riders.includes(who)) return true
  for (const r of coasterRuns.values()) if (r.riders.includes(who)) return true
  return false
}

/** Finds which Star Flyer seat a local player is currently riding (null if none). */
export function starFlyerRiddenBy(local: string): { box: StarFlyerBox; run: StarFlyerRun; seatIndex: number; pairIndex: number; slot: 0 | 1; isPilot: boolean } | null {
  const who = playgroundWho(local)
  for (const box of flyers) {
    const run = flyerRuns.get(box.id)
    if (!run) continue
    const idx = run.riders.indexOf(who)
    if (idx >= 0) {
      return {
        box,
        run,
        seatIndex: idx,
        pairIndex: Math.floor(idx / 2),
        slot: (idx % 2) as 0 | 1,
        isPilot: run.pilot === who,
      }
    }
  }
  return null
}

/** Sets a local rider's steering/climb/boost input for the Star Flyer they are riding. */
export function inputStarFlyer(local: string, input: StarFlyerRiderInput) {
  flyerInputs.set(playgroundWho(local), {
    steer: Math.max(-1, Math.min(1, input.steer)),
    climb: Math.max(-1, Math.min(1, input.climb)),
    boost: !!input.boost,
  })
}

/** Sits a local player onto a free double-chair slot of a Star Flyer. */
export function getOnStarFlyer(id: string, seatIndex: number, local: string) {
  const run = flyerRuns.get(id)
  const who = playgroundWho(local)
  if (!run || seatIndex < 0 || seatIndex >= run.riders.length) return
  if (run.riders[seatIndex] || isAnySwingRider(who)) return
  if (role === 'follower') {
    if (!flyerAsks.some(a => a[0] === id && a[2] === who)) flyerAsks.push([id, seatIndex, who])
    return
  }
  run.riders[seatIndex] = who
  if (!run.pilot) run.pilot = who
  dirty = true
}

/** Releases a local player from their Star Flyer seat; returns state at release for launch velocity. */
export function getOffStarFlyer(local: string): { box: StarFlyerBox; pairIndex: number; slot: 0 | 1; height: number; heightVel: number; spin: number; omega: number; flare: number } | null {
  const who = playgroundWho(local)
  for (const box of flyers) {
    const run = flyerRuns.get(box.id)
    if (!run) continue
    const idx = run.riders.indexOf(who)
    if (idx < 0) continue
    const out = {
      box,
      pairIndex: Math.floor(idx / 2),
      slot: (idx % 2) as 0 | 1,
      height: run.height,
      heightVel: run.heightVel,
      spin: run.spin,
      omega: run.omega,
      flare: run.flare,
    }
    run.riders[idx] = null
    if (run.pilot === who) run.pilot = run.riders.find(Boolean) ?? null
    flyerInputs.delete(who)
    dirty = true
    if (role === 'follower') {
      flyerLeftAt.set(seatKey(box.id, idx), clock)
      flyerLeaves.push([box.id, who])
    }
    return out
  }
  return null
}

/** Finds which Ferris wheel gondola seat a local player is currently riding (null if none). */
export function ferrisRiddenBy(local: string): { box: FerrisBox; run: FerrisRun; seatIndex: number; cabinIndex: number; slot: 0 | 1; isPilot: boolean } | null {
  const who = playgroundWho(local)
  for (const box of ferrisWheels) {
    const run = ferrisRuns.get(box.id)
    if (!run) continue
    const idx = run.riders.indexOf(who)
    if (idx >= 0) {
      return {
        box,
        run,
        seatIndex: idx,
        cabinIndex: Math.floor(idx / 2),
        slot: (idx % 2) as 0 | 1,
        isPilot: run.pilot === who,
      }
    }
  }
  return null
}

/** Sets a local rider's directional & boost input for the Ferris wheel they are riding. */
export function inputFerris(local: string, input: FerrisRiderInput) {
  ferrisInputs.set(playgroundWho(local), {
    steer: Math.max(-1, Math.min(1, input.steer)),
    climb: Math.max(-1, Math.min(1, input.climb)),
    boost: !!input.boost,
  })
}

/** Sits a local player onto a free double-seat gondola slot of a Ferris wheel. */
export function getOnFerris(id: string, seatIndex: number, local: string) {
  const run = ferrisRuns.get(id)
  const who = playgroundWho(local)
  if (!run || seatIndex < 0 || seatIndex >= run.riders.length) return
  if (run.riders[seatIndex] || isAnySwingRider(who)) return
  if (role === 'follower') {
    if (!ferrisAsks.some(a => a[0] === id && a[2] === who)) ferrisAsks.push([id, seatIndex, who])
    return
  }
  run.riders[seatIndex] = who
  if (!run.pilot) run.pilot = who
  dirty = true
}

/** Releases a local player from their Ferris wheel gondola; returns state at release for launch velocity. */
export function getOffFerris(local: string): { box: FerrisBox; cabinIndex: number; slot: 0 | 1; spin: number; omega: number; rock: number; rockVel: number } | null {
  const who = playgroundWho(local)
  for (const box of ferrisWheels) {
    const run = ferrisRuns.get(box.id)
    if (!run) continue
    const idx = run.riders.indexOf(who)
    if (idx < 0) continue
    const cabinIndex = Math.floor(idx / 2)
    const out = {
      box,
      cabinIndex,
      slot: (idx % 2) as 0 | 1,
      spin: run.spin,
      omega: run.omega,
      rock: run.rock[cabinIndex] ?? 0,
      rockVel: run.rockVel[cabinIndex] ?? 0,
    }
    run.riders[idx] = null
    if (run.pilot === who) run.pilot = run.riders.find(Boolean) ?? null
    ferrisInputs.delete(who)
    dirty = true
    if (role === 'follower') {
      ferrisLeftAt.set(seatKey(box.id, idx), clock)
      ferrisLeaves.push([box.id, who])
    }
    return out
  }
  return null
}

/** Finds which roller coaster car a local player is currently riding (null if none). */
export function coasterRiddenBy(local: string): { box: CoasterBox; run: CoasterRun; track: CoasterTrack; carIndex: number; isPilot: boolean } | null {
  const who = playgroundWho(local)
  for (const box of coasters) {
    const run = coasterRuns.get(box.id)
    if (!run) continue
    const idx = run.riders.indexOf(who)
    if (idx >= 0) {
      return { box, run, track: cachedTrack(box), carIndex: idx, isPilot: run.pilot === who }
    }
  }
  return null
}

/** Sets a local rider's throttle/boost input for the roller coaster they are riding. */
export function inputCoaster(local: string, input: CoasterRiderInput) {
  coasterInputs.set(playgroundWho(local), {
    steer: Math.max(-1, Math.min(1, input.steer)),
    boost: !!input.boost,
  })
}

/** Sits a local player onto a free roller coaster car seat. */
export function getOnCoaster(id: string, carIndex: number, local: string) {
  const run = coasterRuns.get(id)
  const who = playgroundWho(local)
  if (!run || carIndex < 0 || carIndex >= run.riders.length) return
  if (run.riders[carIndex] || isAnySwingRider(who)) return
  if (role === 'follower') {
    if (!coasterAsks.some(a => a[0] === id && a[2] === who)) coasterAsks.push([id, carIndex, who])
    return
  }
  run.riders[carIndex] = who
  if (!run.pilot) run.pilot = who
  dirty = true
}

/** Releases a local player from their roller coaster seat; returns state at release for launch velocity. */
export function getOffCoaster(local: string): { box: CoasterBox; track: CoasterTrack; carIndex: number; s: number; v: number } | null {
  const who = playgroundWho(local)
  for (const box of coasters) {
    const run = coasterRuns.get(box.id)
    if (!run) continue
    const idx = run.riders.indexOf(who)
    if (idx < 0) continue
    const out = { box, track: cachedTrack(box), carIndex: idx, s: run.s, v: run.v }
    run.riders[idx] = null
    if (run.pilot === who) run.pilot = run.riders.find(Boolean) ?? null
    coasterInputs.delete(who)
    dirty = true
    if (role === 'follower') {
      coasterLeftAt.set(seatKey(box.id, idx), clock)
      coasterLeaves.push([box.id, who])
    }
    return out
  }
  return null
}

/** Sits a local player onto a free swing seat (online follower requests from owner). */
export function getOnSwing(id: string, index: number, local: string, face: 1 | -1) {
  const run = swingRuns.get(id)
  const who = playgroundWho(local)
  if (!run || index < 0 || index >= run.seats.length) return
  const seat = run.seats[index]
  if (seat.rider || isAnySwingRider(who)) return
  if (role === 'follower') {
    if (!asks.some(a => a[0] === id && a[1] === index && a[2] === who)) asks.push([id, index, who, face])
    return
  }
  seat.rider = who
  seat.face = face
  dirty = true
}

/** Releases a local player from their swing seat; returns the seat's geometry & state at release. */
export function getOffSwing(local: string): { box: SwingBox; index: number; angle: number; omega: number } | null {
  const who = playgroundWho(local)
  for (const box of swings) {
    const run = swingRuns.get(box.id)
    if (!run) continue
    for (let i = 0; i < run.seats.length; i++) {
      const seat = run.seats[i]
      if (seat.rider !== who || !movesSeat(seat)) continue
      const out = { box, index: i, angle: seat.angle, omega: seat.omega }
      seat.rider = null
      pumps.delete(who)
      dirty = true
      if (role === 'follower') leftAt.set(seatKey(box.id, i), clock)
      return out
    }
  }
  return null
}

export type PlaygroundStepEnv = {
  /** Characters standing (not seated) on a specific swing seat */
  swingWalkers: (box: SwingBox, seatIndex: number, seat: SwingSeatRun) => SwingWalker[]
  /** Characters currently standing on a seesaw plank */
  seesawRiders: (seen: SeesawSeen) => SeesawRider[]
  /** Weight (kg) of a seated rider by their `pid:local` id */
  riderWeight?: (who: string) => number
  /** Whether another browser pid is still present in the online lobby */
  present?: (pid: number) => boolean
}

/** Advances all playground toys by `dt` seconds; returns any seesaw catapult launches. */
export function stepPlayground(dt: number, env: PlaygroundStepEnv): SeesawCatapult[] {
  clock += dt; sinceSync += dt

  // Decay monkey-bar jolt oscillations
  for (const j of monkeyJolts.values()) {
    if (j.amp > 0.002) {
      j.phase += dt * 32
      j.amp *= Math.exp(-dt * 9)
    } else j.amp = 0
  }

  // Step swings
  for (const box of swings) {
    const run = swingRuns.get(box.id)
    if (!run) continue
    const geom = swingGeometry(box, box.params.count)
    for (let i = 0; i < run.seats.length; i++) {
      const seat = run.seats[i]
      // Free seat if remote rider's browser disconnected
      if (role !== 'follower' && seat.rider && pidOf(seat.rider) !== myPid && env.present && !env.present(pidOf(seat.rider)!)) {
        seat.rider = null
        dirty = true
      }
      if (!movesSeat(seat)) {
        const k = seatKey(box.id, i)
        const t = swingTargets.get(k)
        if (t) {
          t.angle += t.omega * dt
          seat.angle += (t.angle - seat.angle) * Math.min(1, dt * 14)
          seat.omega = t.omega
        }
        continue
      }
      if (seat.rider) {
        const p = pumps.get(seat.rider)
        swingSeatStep(seat, geom.rope, dt, {
          pump: p?.pump ?? 0,
          riderWeight: p?.weight ?? env.riderWeight?.(seat.rider) ?? 20,
          stiffness: box.params.stiffness,
        })
      } else {
        swingSeatStep(seat, geom.rope, dt, {
          walkers: env.swingWalkers(box, i, seat),
          stiffness: box.params.stiffness,
        })
      }
    }
  }

  // Step seesaws
  const catapults: SeesawCatapult[] = []
  for (const box of seesaws) {
    const run = seesawRuns.get(box.id)
    if (!run) continue
    const geom = seesawGeometry(box)
    if (!movesSeesaw()) {
      const t = seesawTargets.get(box.id)
      if (t) {
        t.angle = Math.max(-geom.maxAngle, Math.min(geom.maxAngle, t.angle + t.omega * dt))
        run.angle += (t.angle - run.angle) * Math.min(1, dt * 14)
        run.omega = t.omega
      }
      continue
    }
    const riders = env.seesawRiders({ box, angle: run.angle, omega: run.omega })
    const launched = seesawStep(run, geom, dt, riders, box.params.stiffness)
    if (launched.length) catapults.push(...launched)
  }

  // Step Star Flyers
  for (const box of flyers) {
    const run = flyerRuns.get(box.id)
    if (!run) continue
    // Free seats belonging to disconnected remote browsers
    if (role !== 'follower' && env.present) {
      let changed = false
      for (let i = 0; i < run.riders.length; i++) {
        const r = run.riders[i]
        if (r && pidOf(r) !== myPid && !env.present(pidOf(r)!)) {
          run.riders[i] = null; flyerInputs.delete(r); changed = true
        }
      }
      if (changed) {
        if (run.pilot && !run.riders.includes(run.pilot)) run.pilot = run.riders.find(Boolean) ?? null
        dirty = true
      }
    }
    const geom = starFlyerGeometry(box, box.params.chainLength)
    if (!movesFlyer(box, run)) {
      const t = flyerTargets.get(box.id)
      if (t) {
        t.spin += t.omega * dt
        run.height += (t.height - run.height) * Math.min(1, dt * 12)
        run.spin += (t.spin - run.spin) * Math.min(1, dt * 14)
        run.flare += (t.flare - run.flare) * Math.min(1, dt * 12)
        run.omega = t.omega
      }
      continue
    }
    const wasPhase = run.phase
    starFlyerStep(run, box.params, geom, dt, flyerInputs)
    if (run.phase !== wasPhase) dirty = true
  }

  // Step Ferris Wheels
  for (const box of ferrisWheels) {
    const run = ferrisRuns.get(box.id)
    if (!run) continue
    if (role !== 'follower' && env.present) {
      let changed = false
      for (let i = 0; i < run.riders.length; i++) {
        const r = run.riders[i]
        if (r && pidOf(r) !== myPid && !env.present(pidOf(r)!)) {
          run.riders[i] = null; ferrisInputs.delete(r); changed = true
        }
      }
      if (changed) {
        if (run.pilot && !run.riders.includes(run.pilot)) run.pilot = run.riders.find(Boolean) ?? null
        dirty = true
      }
    }
    const geom = ferrisGeometry(box)
    if (!movesFerris(box, run)) {
      const t = ferrisTargets.get(box.id)
      const prevOmega = run.omega
      if (t) {
        t.spin += t.omega * dt
        run.spin += (t.spin - run.spin) * Math.min(1, dt * 14)
        run.omega = t.omega
      }
      // Keep local pendulum sway animated smoothly on mirrors from wheel motion & local rider input
      resizeFerrisRun(run, box.params.cabins)
      const swingScale = Math.max(0, Math.min(1, box.params.cabinSwing / 100))
      const alpha = dt > 0 ? (run.omega - prevOmega) / dt : 0
      const gEff = 280 / Math.max(32, geom.hangLen)
      for (let i = 0; i < box.params.cabins; i++) {
        if (swingScale <= 0.001) { run.rock[i] = 0; run.rockVel[i] = 0; continue }
        const theta = run.spin + (i / Math.max(1, box.params.cabins)) * Math.PI * 2 + Math.PI / 2
        const axPin = -geom.wheelR * Math.sin(theta) * alpha - geom.wheelR * Math.cos(theta) * run.omega * run.omega
        let drive = (axPin / Math.max(90, geom.hangLen * 11)) * swingScale
        for (const slot of [0, 1]) {
          const w = run.riders[i * 2 + slot]
          const inp = w ? ferrisInputs.get(w) : undefined
          if (inp && inp.steer !== 0) drive += inp.steer * 1.65 * swingScale
        }
        run.rockVel[i] = (run.rockVel[i] + (-gEff * Math.sin(run.rock[i]) + drive) * dt) * Math.exp(-dt * (2.6 - swingScale * 0.9))
        run.rock[i] = Math.max(-0.68, Math.min(0.68, run.rock[i] + run.rockVel[i] * dt))
      }
      continue
    }
    const wasPhase = run.phase
    ferrisStep(run, box.params, geom, dt, ferrisInputs)
    if (run.phase !== wasPhase) dirty = true
  }

  // Step Roller Coasters
  for (const box of coasters) {
    const run = coasterRuns.get(box.id)
    if (!run) continue
    if (role !== 'follower' && env.present) {
      let changed = false
      for (let i = 0; i < run.riders.length; i++) {
        const r = run.riders[i]
        if (r && pidOf(r) !== myPid && !env.present(pidOf(r)!)) {
          run.riders[i] = null; coasterInputs.delete(r); changed = true
        }
      }
      if (changed) {
        if (run.pilot && !run.riders.includes(run.pilot)) run.pilot = run.riders.find(Boolean) ?? null
        dirty = true
      }
    }
    const track = cachedTrack(box)
    if (!movesCoaster(box, run)) {
      const t = coasterTargets.get(box.id)
      if (t && track.totalLen > 0) {
        t.s += t.v * dt
        if (track.closed) {
          t.s = ((t.s % track.totalLen) + track.totalLen) % track.totalLen
          let diff = t.s - run.s
          if (diff > track.totalLen / 2) diff -= track.totalLen
          if (diff < -track.totalLen / 2) diff += track.totalLen
          run.s = ((run.s + diff * Math.min(1, dt * 14)) % track.totalLen + track.totalLen) % track.totalLen
        } else {
          t.s = Math.max(0, Math.min(track.totalLen, t.s))
          run.s += (t.s - run.s) * Math.min(1, dt * 14)
        }
        run.v = t.v
      }
      continue
    }
    const wasPhase = run.phase
    coasterStep(run, box.params, track, dt, coasterInputs, env.riderWeight)
    if (run.phase !== wasPhase) dirty = true
  }

  return catapults
}

// ---------- over the network (share key `pg`) ----------

// Swing seat: [id, seatIndex, angle(rad*1000), omega(rad/s*100), rider ('' nobody), face (1|-1)]
export type NetSwingSeat = [string, number, number, number, string, number]
// Seesaw: [id, angle(rad*1000), omega(rad/s*100)]
export type NetSeesaw = [string, number, number]
// Seat ask from follower: [id, seatIndex, who, face]
export type NetSwingAsk = [string, number, string, number]
// Star Flyer: [id, phaseIdx, height*1000, spin*1000, omega*100, flare*1000, timer*10, pilot, ridersCsv]
export type NetStarFlyer = [string, number, number, number, number, number, number, string, string]
export type NetFlyerAsk = [string, number, string]
export type NetFlyerLeave = [string, string]
// Follower rider influence in auto modes: [who, steer, boost(0|1)]
export type NetFlyerInput = [string, number, number]
// Ferris Wheel: [id, phaseIdx, spin*1000, omega*100, traveled*1000, timer*10, pilot, ridersCsv]
export type NetFerris = [string, number, number, number, number, number, string, string]
export type NetFerrisAsk = [string, number, string]
export type NetFerrisLeave = [string, string]
// Follower rider influence in auto modes: [who, steer, climb, boost(0|1)]
export type NetFerrisInput = [string, number, number, number]
// Roller Coaster: [id, phaseIdx, s*10, v*10, timer*10, pilot, ridersCsv]
export type NetCoaster = [string, number, number, number, number, string, string]
export type NetCoasterAsk = [string, number, string]
export type NetCoasterLeave = [string, string]
export type NetCoasterInput = [string, number, number]
export type NetPlaygroundMsg = {
  sw?: NetSwingSeat[]
  ss?: NetSeesaw[]
  u?: NetSwingAsk[]
  sf?: NetStarFlyer[]
  fu?: NetFlyerAsk[]
  fl?: NetFlyerLeave[]
  fi?: NetFlyerInput[]
  fw?: NetFerris[]
  fwu?: NetFerrisAsk[]
  fwl?: NetFerrisLeave[]
  fwi?: NetFerrisInput[]
  rc?: NetCoaster[]
  rcu?: NetCoasterAsk[]
  rcl?: NetCoasterLeave[]
  rci?: NetCoasterInput[]
}

export const NET_PLAYGROUND_MAX = 48
const WHO = /^-?\d{1,6}:p\d{1,2}$/

export function playgroundNetOut(): NetPlaygroundMsg | null {
  if (role === 'local' || (!swings.length && !seesaws.length && !flyers.length && !ferrisWheels.length && !coasters.length)) return null
  const msg: NetPlaygroundMsg = {}
  if (asks.length) { msg.u = asks.slice(0, 16); asks = [] }
  if (flyerAsks.length) { msg.fu = flyerAsks.slice(0, 16); flyerAsks = [] }
  if (flyerLeaves.length) { msg.fl = flyerLeaves.slice(0, 16); flyerLeaves = [] }
  if (ferrisAsks.length) { msg.fwu = ferrisAsks.slice(0, 16); ferrisAsks = [] }
  if (ferrisLeaves.length) { msg.fwl = ferrisLeaves.slice(0, 16); ferrisLeaves = [] }
  if (coasterAsks.length) { msg.rcu = coasterAsks.slice(0, 16); coasterAsks = [] }
  if (coasterLeaves.length) { msg.rcl = coasterLeaves.slice(0, 16); coasterLeaves = [] }

  const active =
    [...swingRuns.values()].some(r => r.seats.some(s => Math.abs(s.omega) > 0.02 || s.rider !== null)) ||
    [...seesawRuns.values()].some(r => Math.abs(r.omega) > 0.02) ||
    [...flyerRuns.values()].some(r => Math.abs(r.omega) > 0.02 || r.height > 0.002 || r.phase !== 'idle' || r.riders.some(Boolean)) ||
    [...ferrisRuns.values()].some(r => Math.abs(r.omega) > 0.01 || r.phase !== 'idle' || r.riders.some(Boolean)) ||
    [...coasterRuns.values()].some(r => Math.abs(r.v) > 4 || r.phase !== 'idle' || r.riders.some(Boolean))

  const packSeat = (id: string, i: number, s: SwingSeatRun): NetSwingSeat => [
    id, i, Math.round(s.angle * 1000), Math.round(s.omega * 100), s.rider ?? '', s.face,
  ]
  const packFlyer = (id: string, r: StarFlyerRun): NetStarFlyer => [
    id,
    Math.max(0, STARFLYER_PHASES.indexOf(r.phase)),
    Math.round(r.height * 1000),
    Math.round(r.spin * 1000),
    Math.round(r.omega * 100),
    Math.round(r.flare * 1000),
    Math.round(r.timer * 10),
    r.pilot ?? '',
    r.riders.map(x => x ?? '').join(','),
  ]
  const packFerris = (id: string, r: FerrisRun): NetFerris => [
    id,
    Math.max(0, FERRIS_PHASES.indexOf(r.phase)),
    Math.round(r.spin * 1000),
    Math.round(r.omega * 100),
    Math.round(r.traveled * 1000),
    Math.round(r.timer * 10),
    r.pilot ?? '',
    r.riders.map(x => x ?? '').join(','),
  ]
  const packCoaster = (id: string, r: CoasterRun): NetCoaster => [
    id,
    Math.max(0, COASTER_PHASES.indexOf(r.phase)),
    Math.round(r.s * 10),
    Math.round(r.v * 10),
    Math.round(r.timer * 10),
    r.pilot ?? '',
    r.riders.map(x => x ?? '').join(','),
  ]

  if (role === 'owner' && (dirty || active || sinceSync >= 1)) {
    const sw: NetSwingSeat[] = []
    for (const b of swings) {
      const r = swingRuns.get(b.id)
      if (!r) continue
      for (let i = 0; i < r.seats.length && sw.length < NET_PLAYGROUND_MAX; i++) {
        sw.push(packSeat(b.id, i, r.seats[i]))
      }
    }
    const ss: NetSeesaw[] = []
    for (const b of seesaws) {
      if (ss.length >= NET_PLAYGROUND_MAX) break
      const r = seesawRuns.get(b.id)
      if (r) ss.push([b.id, Math.round(r.angle * 1000), Math.round(r.omega * 100)])
    }
    const sf: NetStarFlyer[] = []
    for (const b of flyers) {
      if (sf.length >= 16) break
      const r = flyerRuns.get(b.id)
      if (r) sf.push(packFlyer(b.id, r))
    }
    const fw: NetFerris[] = []
    for (const b of ferrisWheels) {
      if (fw.length >= 16) break
      const r = ferrisRuns.get(b.id)
      if (r) fw.push(packFerris(b.id, r))
    }
    const rc: NetCoaster[] = []
    for (const b of coasters) {
      if (rc.length >= 16) break
      const r = coasterRuns.get(b.id)
      if (r) rc.push(packCoaster(b.id, r))
    }
    if (sw.length) msg.sw = sw
    if (ss.length) msg.ss = ss
    if (sf.length) msg.sf = sf
    if (fw.length) msg.fw = fw
    if (rc.length) msg.rc = rc
  }

  if (role === 'follower') {
    const mine: NetSwingSeat[] = []
    for (const b of swings) {
      const r = swingRuns.get(b.id)
      if (!r) continue
      for (let i = 0; i < r.seats.length; i++) {
        const s = r.seats[i], k = seatKey(b.id, i)
        if (pidOf(s.rider) === myPid || (leftAt.has(k) && clock - leftAt.get(k)! < 0.6)) {
          mine.push(packSeat(b.id, i, s))
        }
      }
    }
    if (mine.length && (dirty || active || sinceSync >= 1)) msg.sw = mine

    // Manual Star Flyers piloted by a player of this browser
    const myFlyers: NetStarFlyer[] = []
    const myInf: NetFlyerInput[] = []
    for (const b of flyers) {
      const r = flyerRuns.get(b.id)
      if (!r) continue
      if (b.params.mode === 'manual' && pidOf(r.pilot) === myPid) {
        myFlyers.push(packFlyer(b.id, r))
      } else if (b.params.mode !== 'manual') {
        for (const rider of r.riders) {
          if (rider && pidOf(rider) === myPid) {
            // (a released key goes too: the owner keeps the last input it heard)
            const inp = flyerInputs.get(rider)
            myInf.push([rider, Math.round(inp?.steer ?? 0), inp?.boost ? 1 : 0])
          }
        }
      }
    }
    if (myFlyers.length && (dirty || active || sinceSync >= 1)) msg.sf = myFlyers
    if (myInf.length) msg.fi = myInf

    // Manual Ferris Wheels piloted by a player of this browser + auto-mode rider influence
    const myFerris: NetFerris[] = []
    const myFerrisInf: NetFerrisInput[] = []
    for (const b of ferrisWheels) {
      const r = ferrisRuns.get(b.id)
      if (!r) continue
      if (b.params.mode === 'manual' && pidOf(r.pilot) === myPid) {
        myFerris.push(packFerris(b.id, r))
      } else if (b.params.mode !== 'manual') {
        for (const rider of r.riders) {
          if (rider && pidOf(rider) === myPid) {
            const inp = ferrisInputs.get(rider)
            myFerrisInf.push([rider, Math.round(inp?.steer ?? 0), Math.round(inp?.climb ?? 0), inp?.boost ? 1 : 0])
          }
        }
      }
    }
    if (myFerris.length && (dirty || active || sinceSync >= 1)) msg.fw = myFerris
    if (myFerrisInf.length) msg.fwi = myFerrisInf

    // Manual Roller Coasters piloted by a player of this browser + auto-mode rider influence
    const myCoasters: NetCoaster[] = []
    const myCoasterInf: NetCoasterInput[] = []
    for (const b of coasters) {
      const r = coasterRuns.get(b.id)
      if (!r) continue
      if (b.params.mode === 'manual' && pidOf(r.pilot) === myPid) {
        myCoasters.push(packCoaster(b.id, r))
      } else if (b.params.mode !== 'manual') {
        for (const rider of r.riders) {
          if (rider && pidOf(rider) === myPid) {
            const inp = coasterInputs.get(rider)
            myCoasterInf.push([rider, Math.round(inp?.steer ?? 0), inp?.boost ? 1 : 0])
          }
        }
      }
    }
    if (myCoasters.length && (dirty || active || sinceSync >= 1)) msg.rc = myCoasters
    if (myCoasterInf.length) msg.rci = myCoasterInf
  }

  if (msg.sw || msg.ss || msg.sf || msg.fw || msg.rc) { dirty = false; sinceSync = 0 }
  return msg.sw || msg.ss || msg.u || msg.sf || msg.fu || msg.fl || msg.fi || msg.fw || msg.fwu || msg.fwl || msg.fwi || msg.rc || msg.rcu || msg.rcl || msg.rci ? msg : null
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

export function receivePlaygroundNet(from: number, raw: unknown, fromOwner: boolean) {
  if (role === 'local') return
  const m = raw as NetPlaygroundMsg | null
  if (!m || typeof m !== 'object') return

  if (role === 'owner' && Array.isArray(m.u)) {
    for (const a of m.u.slice(0, 16)) {
      if (!Array.isArray(a) || typeof a[0] !== 'string' || !num(a[1]) || typeof a[2] !== 'string' || !WHO.test(a[2]) || pidOf(a[2]) !== from) continue
      const run = swingRuns.get(a[0])
      const idx = Math.floor(a[1])
      if (!run || idx < 0 || idx >= run.seats.length) continue
      const seat = run.seats[idx]
      if (!seat.rider && !isAnySwingRider(a[2])) {
        seat.rider = a[2]
        seat.face = a[3] === -1 ? -1 : 1
        dirty = true
      }
    }
  }

  if (Array.isArray(m.sw)) {
    for (const e of m.sw.slice(0, NET_PLAYGROUND_MAX)) {
      if (!Array.isArray(e) || typeof e[0] !== 'string' || !num(e[1]) || !num(e[2]) || !num(e[3]) || typeof e[4] !== 'string') continue
      const run = swingRuns.get(e[0]), idx = Math.floor(e[1])
      if (!run || idx < 0 || idx >= run.seats.length) continue
      const seat = run.seats[idx]
      const angle = Math.max(-1e4, Math.min(1e4, e[2] / 1000))
      const omega = Math.max(-20, Math.min(20, e[3] / 100))
      const rider = e[4] && WHO.test(e[4]) ? e[4] : null
      const face: 1 | -1 = e[5] === -1 ? -1 : 1
      const k = seatKey(e[0], idx)

      if (role === 'owner') {
        if (pidOf(seat.rider) !== from || (rider !== null && pidOf(rider) !== from)) continue
        seat.omega = omega; seat.rider = rider; seat.face = face; dirty = true
        if (rider) swingTargets.set(k, { angle, omega })
        else { seat.angle = angle; swingTargets.delete(k) }
        continue
      }
      if (!fromOwner) continue
      if (movesSeat(seat)) continue
      if (pidOf(rider) === myPid && !(leftAt.has(k) && clock - leftAt.get(k)! < 1.5)) {
        seat.angle = angle; seat.omega = omega; seat.rider = rider; seat.face = face
        swingTargets.delete(k)
        continue
      }
      if (!swingTargets.has(k)) seat.angle = angle
      swingTargets.set(k, { angle, omega })
      seat.omega = omega; seat.rider = pidOf(rider) === myPid ? null : rider; seat.face = face
    }
  }

  if (role === 'follower' && fromOwner && Array.isArray(m.ss)) {
    for (const e of m.ss.slice(0, NET_PLAYGROUND_MAX)) {
      if (!Array.isArray(e) || typeof e[0] !== 'string' || !num(e[1]) || !num(e[2])) continue
      const run = seesawRuns.get(e[0])
      if (!run) continue
      const angle = Math.max(-1.2, Math.min(1.2, e[1] / 1000))
      const omega = Math.max(-12, Math.min(12, e[2] / 100))
      if (!seesawTargets.has(e[0])) run.angle = angle
      seesawTargets.set(e[0], { angle, omega })
      run.omega = omega
    }
  }

  // Star Flyer boarding asks, dismounts and rider influence inputs (follower -> owner)
  if (role === 'owner') {
    if (Array.isArray(m.fu)) {
      for (const a of m.fu.slice(0, 16)) {
        if (!Array.isArray(a) || typeof a[0] !== 'string' || !num(a[1]) || typeof a[2] !== 'string' || !WHO.test(a[2]) || pidOf(a[2]) !== from) continue
        const run = flyerRuns.get(a[0]), idx = Math.floor(a[1])
        if (!run || idx < 0 || idx >= run.riders.length) continue
        if (!run.riders[idx] && !isAnySwingRider(a[2])) {
          run.riders[idx] = a[2]
          if (!run.pilot) run.pilot = a[2]
          dirty = true
        }
      }
    }
    if (Array.isArray(m.fl)) {
      for (const lv of m.fl.slice(0, 16)) {
        if (!Array.isArray(lv) || typeof lv[0] !== 'string' || typeof lv[1] !== 'string' || !WHO.test(lv[1]) || pidOf(lv[1]) !== from) continue
        const run = flyerRuns.get(lv[0])
        if (!run) continue
        const idx = run.riders.indexOf(lv[1])
        if (idx >= 0) {
          run.riders[idx] = null
          if (run.pilot === lv[1]) run.pilot = run.riders.find(Boolean) ?? null
          flyerInputs.delete(lv[1])
          dirty = true
        }
      }
    }
    if (Array.isArray(m.fi)) {
      for (const inp of m.fi.slice(0, 16)) {
        if (!Array.isArray(inp) || typeof inp[0] !== 'string' || !WHO.test(inp[0]) || pidOf(inp[0]) !== from || !num(inp[1])) continue
        flyerInputs.set(inp[0], { steer: Math.max(-1, Math.min(1, inp[1])), climb: 0, boost: !!inp[2] })
      }
    }
  }

  // Star Flyer state sync
  if (Array.isArray(m.sf)) {
    for (const e of m.sf.slice(0, 16)) {
      if (!Array.isArray(e) || typeof e[0] !== 'string' || !num(e[1]) || !num(e[2]) || !num(e[3]) || !num(e[4]) || !num(e[5]) || !num(e[6]) || typeof e[7] !== 'string' || typeof e[8] !== 'string') continue
      const box = flyers.find(f => f.id === e[0])
      const run = flyerRuns.get(e[0])
      if (!box || !run) continue
      const phase: StarFlyerPhase = STARFLYER_PHASES[e[1]] ?? 'idle'
      const height = Math.max(0, Math.min(1, e[2] / 1000))
      const spin = Math.max(-1e5, Math.min(1e5, e[3] / 1000))
      const omega = Math.max(-25, Math.min(25, e[4] / 100))
      const flare = Math.max(0, Math.min(1.3, e[5] / 1000))
      const timer = Math.max(0, Math.min(120, e[6] / 10))
      const pilot = e[7] && WHO.test(e[7]) ? e[7] : null
      const rawRiders = e[8].split(',')

      if (role === 'owner') {
        // Only the browser piloting a manual Star Flyer drives it
        if (box.params.mode !== 'manual' || pidOf(run.pilot) !== from) continue
        run.phase = phase; run.omega = omega; run.timer = timer; dirty = true
        flyerTargets.set(e[0], { height, spin, omega, flare })
        continue
      }
      if (!fromOwner) continue
      // Update riders list while respecting recent local dismounts
      for (let i = 0; i < run.riders.length; i++) {
        const r = rawRiders[i] && WHO.test(rawRiders[i]) ? rawRiders[i] : null
        const k = seatKey(e[0], i)
        if (pidOf(r) === myPid && flyerLeftAt.has(k) && clock - flyerLeftAt.get(k)! < 1.5) {
          run.riders[i] = null
        } else {
          run.riders[i] = r
        }
      }
      run.pilot = pilot && run.riders.includes(pilot) ? pilot : (run.riders.find(Boolean) ?? null)
      if (movesFlyer(box, run)) {
        flyerTargets.delete(e[0])
        continue
      }
      run.phase = phase; run.omega = omega; run.timer = timer
      if (!flyerTargets.has(e[0])) { run.height = height; run.spin = spin; run.flare = flare }
      flyerTargets.set(e[0], { height, spin, omega, flare })
    }
  }

  // Ferris Wheel boarding asks, dismounts and rider influence inputs (follower -> owner)
  if (role === 'owner') {
    if (Array.isArray(m.fwu)) {
      for (const a of m.fwu.slice(0, 16)) {
        if (!Array.isArray(a) || typeof a[0] !== 'string' || !num(a[1]) || typeof a[2] !== 'string' || !WHO.test(a[2]) || pidOf(a[2]) !== from) continue
        const run = ferrisRuns.get(a[0]), idx = Math.floor(a[1])
        if (!run || idx < 0 || idx >= run.riders.length) continue
        if (!run.riders[idx] && !isAnySwingRider(a[2])) {
          run.riders[idx] = a[2]
          if (!run.pilot) run.pilot = a[2]
          dirty = true
        }
      }
    }
    if (Array.isArray(m.fwl)) {
      for (const lv of m.fwl.slice(0, 16)) {
        if (!Array.isArray(lv) || typeof lv[0] !== 'string' || typeof lv[1] !== 'string' || !WHO.test(lv[1]) || pidOf(lv[1]) !== from) continue
        const run = ferrisRuns.get(lv[0])
        if (!run) continue
        const idx = run.riders.indexOf(lv[1])
        if (idx >= 0) {
          run.riders[idx] = null
          if (run.pilot === lv[1]) run.pilot = run.riders.find(Boolean) ?? null
          ferrisInputs.delete(lv[1])
          dirty = true
        }
      }
    }
    if (Array.isArray(m.fwi)) {
      for (const inp of m.fwi.slice(0, 16)) {
        if (!Array.isArray(inp) || typeof inp[0] !== 'string' || !WHO.test(inp[0]) || pidOf(inp[0]) !== from || !num(inp[1]) || !num(inp[2])) continue
        ferrisInputs.set(inp[0], {
          steer: Math.max(-1, Math.min(1, inp[1])),
          climb: Math.max(-1, Math.min(1, inp[2])),
          boost: !!inp[3],
        })
      }
    }
  }

  // Ferris Wheel state sync
  if (Array.isArray(m.fw)) {
    for (const e of m.fw.slice(0, 16)) {
      if (!Array.isArray(e) || typeof e[0] !== 'string' || !num(e[1]) || !num(e[2]) || !num(e[3]) || !num(e[4]) || !num(e[5]) || typeof e[6] !== 'string' || typeof e[7] !== 'string') continue
      const box = ferrisWheels.find(f => f.id === e[0])
      const run = ferrisRuns.get(e[0])
      if (!box || !run) continue
      const phase: FerrisPhase = FERRIS_PHASES[e[1]] ?? 'idle'
      const spin = Math.max(-1e5, Math.min(1e5, e[2] / 1000))
      const omega = Math.max(-20, Math.min(20, e[3] / 100))
      const traveled = Math.max(0, Math.min(1e5, e[4] / 1000))
      const timer = Math.max(0, Math.min(120, e[5] / 10))
      const pilot = e[6] && WHO.test(e[6]) ? e[6] : null
      const rawRiders = e[7].split(',')

      if (role === 'owner') {
        if (box.params.mode !== 'manual' || pidOf(run.pilot) !== from) continue
        run.phase = phase; run.omega = omega; run.traveled = traveled; run.timer = timer; dirty = true
        ferrisTargets.set(e[0], { spin, omega })
        continue
      }
      if (!fromOwner) continue
      for (let i = 0; i < run.riders.length; i++) {
        const r = rawRiders[i] && WHO.test(rawRiders[i]) ? rawRiders[i] : null
        const k = seatKey(e[0], i)
        if (pidOf(r) === myPid && ferrisLeftAt.has(k) && clock - ferrisLeftAt.get(k)! < 1.5) {
          run.riders[i] = null
        } else {
          run.riders[i] = r
        }
      }
      run.pilot = pilot && run.riders.includes(pilot) ? pilot : (run.riders.find(Boolean) ?? null)
      if (movesFerris(box, run)) {
        ferrisTargets.delete(e[0])
        continue
      }
      run.phase = phase; run.omega = omega; run.traveled = traveled; run.timer = timer
      if (!ferrisTargets.has(e[0])) run.spin = spin
      ferrisTargets.set(e[0], { spin, omega })
    }
  }

  // Roller Coaster boarding asks, dismounts and rider influence inputs (follower -> owner)
  if (role === 'owner') {
    if (Array.isArray(m.rcu)) {
      for (const a of m.rcu.slice(0, 16)) {
        if (!Array.isArray(a) || typeof a[0] !== 'string' || !num(a[1]) || typeof a[2] !== 'string' || !WHO.test(a[2]) || pidOf(a[2]) !== from) continue
        const run = coasterRuns.get(a[0]), idx = Math.floor(a[1])
        if (!run || idx < 0 || idx >= run.riders.length) continue
        if (!run.riders[idx] && !isAnySwingRider(a[2])) {
          run.riders[idx] = a[2]
          if (!run.pilot) run.pilot = a[2]
          dirty = true
        }
      }
    }
    if (Array.isArray(m.rcl)) {
      for (const lv of m.rcl.slice(0, 16)) {
        if (!Array.isArray(lv) || typeof lv[0] !== 'string' || typeof lv[1] !== 'string' || !WHO.test(lv[1]) || pidOf(lv[1]) !== from) continue
        const run = coasterRuns.get(lv[0])
        if (!run) continue
        const idx = run.riders.indexOf(lv[1])
        if (idx >= 0) {
          run.riders[idx] = null
          if (run.pilot === lv[1]) run.pilot = run.riders.find(Boolean) ?? null
          coasterInputs.delete(lv[1])
          dirty = true
        }
      }
    }
    if (Array.isArray(m.rci)) {
      for (const inp of m.rci.slice(0, 16)) {
        if (!Array.isArray(inp) || typeof inp[0] !== 'string' || !WHO.test(inp[0]) || pidOf(inp[0]) !== from || !num(inp[1])) continue
        coasterInputs.set(inp[0], { steer: Math.max(-1, Math.min(1, inp[1])), boost: !!inp[2] })
      }
    }
  }

  // Roller Coaster state sync
  if (Array.isArray(m.rc)) {
    for (const e of m.rc.slice(0, 16)) {
      if (!Array.isArray(e) || typeof e[0] !== 'string' || !num(e[1]) || !num(e[2]) || !num(e[3]) || !num(e[4]) || typeof e[5] !== 'string' || typeof e[6] !== 'string') continue
      const box = coasters.find(c => c.id === e[0])
      const run = coasterRuns.get(e[0])
      if (!box || !run) continue
      const phase: CoasterPhase = COASTER_PHASES[e[1]] ?? 'idle'
      const s = Math.max(-1e6, Math.min(1e6, e[2] / 10))
      const v = Math.max(-2000, Math.min(2000, e[3] / 10))
      const timer = Math.max(0, Math.min(120, e[4] / 10))
      const pilot = e[5] && WHO.test(e[5]) ? e[5] : null
      const rawRiders = e[6].split(',')

      if (role === 'owner') {
        if (box.params.mode !== 'manual' || pidOf(run.pilot) !== from) continue
        run.phase = phase; run.v = v; run.timer = timer; dirty = true
        coasterTargets.set(e[0], { s, v })
        continue
      }
      if (!fromOwner) continue
      for (let i = 0; i < run.riders.length; i++) {
        const r = rawRiders[i] && WHO.test(rawRiders[i]) ? rawRiders[i] : null
        const k = seatKey(e[0], i)
        if (pidOf(r) === myPid && coasterLeftAt.has(k) && clock - coasterLeftAt.get(k)! < 1.5) {
          run.riders[i] = null
        } else {
          run.riders[i] = r
        }
      }
      run.pilot = pilot && run.riders.includes(pilot) ? pilot : (run.riders.find(Boolean) ?? null)
      if (movesCoaster(box, run)) {
        coasterTargets.delete(e[0])
        continue
      }
      run.phase = phase; run.v = v; run.timer = timer
      if (!coasterTargets.has(e[0])) run.s = s
      coasterTargets.set(e[0], { s, v })
    }
  }
}
