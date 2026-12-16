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

export type PlaygroundRole = 'local' | 'owner' | 'follower'

export type SwingBox = Box & { id: string; params: SwingParams }
export type SeesawBox = Box & { id: string; params: SeesawParams }
export type SlideBox = Box & { id: string; params: SlideParams }
export type MonkeyBox = Box & { id: string; params: MonkeyBarsParams }

export type SwingSeen = { box: SwingBox; seats: SwingSeatRun[] }
export type SeesawSeen = { box: SeesawBox; angle: number; omega: number }
export type MonkeySeen = { box: MonkeyBox; jolt: number; phase: number }

let swings: SwingBox[] = []
let seesaws: SeesawBox[] = []
let slides: SlideBox[] = []
let monkeys: MonkeyBox[] = []

const swingRuns = new Map<string, SwingRun>()
const seesawRuns = new Map<string, SeesawRun>()
const monkeyJolts = new Map<string, { amp: number; phase: number }>()

// On mirrors: latest target angles sent by the owner/rider
const swingTargets = new Map<string, { angle: number; omega: number }>() // key `${id}:${idx}`
const seesawTargets = new Map<string, { angle: number; omega: number }>()

let role: PlaygroundRole = 'local'
let myPid = -1

// Per-rider pump input (-1..1) and body weight (kg) from this browser
const pumps = new Map<string, { pump: number; weight: number }>()
// Follower's pending seat requests [swingId, seatIdx, who, face]
let asks: [string, number, string, 1 | -1][] = []
// Recently vacated swing seats by this follower (prevents stale owner echo from re-seating)
const leftAt = new Map<string, number>()

let clock = 0, dirty = true, sinceSync = 0

const seatKey = (id: string, idx: number) => `${id}:${idx}`
const whoOf = (pid: number, local: string) => `${pid}:${local}`
const pidOf = (who: string | null) => (who === null ? null : Number(who.slice(0, who.indexOf(':'))))

const movesSeat = (seat: SwingSeatRun) =>
  role === 'follower'
    ? pidOf(seat.rider) === myPid
    : seat.rider === null || pidOf(seat.rider) === myPid || role === 'local'

const movesSeesaw = () => role !== 'follower'

export const playgroundWho = (local: string) => whoOf(myPid, local)
export const playgroundRole = () => role

/** Syncs the active layout's playground elements into the runtime store. */
export function setPlaygroundElements(next: {
  swings: SwingBox[]
  seesaws: SeesawBox[]
  slides: SlideBox[]
  monkeys: MonkeyBox[]
}) {
  swings = next.swings
  seesaws = next.seesaws
  slides = next.slides
  monkeys = next.monkeys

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

  dirty = true
}

/** Clears all playground runtime state when switching Pátios. */
export function resetPlayground() {
  swings = []; seesaws = []; slides = []; monkeys = []
  swingRuns.clear(); seesawRuns.clear(); monkeyJolts.clear()
  swingTargets.clear(); seesawTargets.clear()
  pumps.clear(); leftAt.clear(); asks = []
  dirty = true
}

export function setPlaygroundRole(next: PlaygroundRole, pid: number) {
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
  }
  swingTargets.clear(); seesawTargets.clear(); dirty = true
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
  return false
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
  editing?: boolean
}

/** Advances all playground toys by `dt` seconds; returns any seesaw catapult launches. */
export function stepPlayground(dt: number, env: PlaygroundStepEnv): SeesawCatapult[] {
  clock += dt; sinceSync += dt
  if (env.editing) {
    for (const s of swings) swingRuns.set(s.id, newSwingRun(s.params.count))
    for (const s of seesaws) seesawRuns.set(s.id, newSeesawRun())
    for (const j of monkeyJolts.values()) { j.amp = 0; j.phase = 0 }
    swingTargets.clear(); seesawTargets.clear()
    return []
  }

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

  return catapults
}

// ---------- over the network (share key `pg`) ----------

// Swing seat: [id, seatIndex, angle(rad*1000), omega(rad/s*100), rider ('' nobody), face (1|-1)]
export type NetSwingSeat = [string, number, number, number, string, number]
// Seesaw: [id, angle(rad*1000), omega(rad/s*100)]
export type NetSeesaw = [string, number, number]
// Seat ask from follower: [id, seatIndex, who, face]
export type NetSwingAsk = [string, number, string, number]
export type NetPlaygroundMsg = { sw?: NetSwingSeat[]; ss?: NetSeesaw[]; u?: NetSwingAsk[] }

export const NET_PLAYGROUND_MAX = 48
const WHO = /^-?\d{1,6}:p\d{1,2}$/

export function playgroundNetOut(): NetPlaygroundMsg | null {
  if (role === 'local' || (!swings.length && !seesaws.length)) return null
  const msg: NetPlaygroundMsg = {}
  if (asks.length) { msg.u = asks.slice(0, 16); asks = [] }

  const active =
    [...swingRuns.values()].some(r => r.seats.some(s => Math.abs(s.omega) > 0.02 || s.rider !== null)) ||
    [...seesawRuns.values()].some(r => Math.abs(r.omega) > 0.02)

  const packSeat = (id: string, i: number, s: SwingSeatRun): NetSwingSeat => [
    id, i, Math.round(s.angle * 1000), Math.round(s.omega * 100), s.rider ?? '', s.face,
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
    if (sw.length) msg.sw = sw
    if (ss.length) msg.ss = ss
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
  }

  if (msg.sw || msg.ss) { dirty = false; sinceSync = 0 }
  return msg.sw || msg.ss || msg.u ? msg : null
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
}
