// The Fábrica de mostarda (docs/mechanics/patio/factory.md): three belts, eight machines out of time and Pig on the
// top belt, dressed as a sausage on the way to the lid. A machine opens its mouth only on its own beats; a note that
// gets in then sets one of its teeth, and with four it is in time: it plays its voice and helps her. The machines
// pull Pig: with fewer than four in time he goes to the lid, with four he stands still, with more he comes back, and
// with the eight the whole line runs backwards. Zombies come on the belts and turn the machines off; the people they
// were stay by a machine and keep it.
// Pure: the Pátio gives it the music's beat, who is there, the zombies and what to do things through. The clock is
// the zone's own, so what is played in time with the zone is in time here.
import { rollHordeBody, type HordeBody } from '../chicken/humanoid-horde'
import {
  FACTORY_BELTS, FACTORY_CABIN, FACTORY_JET, FACTORY_LID, FACTORY_MACHINES, FACTORY_SIZE, FACTORY_START, MACHINE, beltAt,
  FACTORY_LIFT, FACTORY_ROOM, type Floor, type MachineId,
} from './factory-building'
import { machineCall, partBetween, type ScoreNote } from './factory-score'
import { DEGREE_COLORS } from './music'
import { aimShot, type NoteShot } from './note-shots'

export * from './factory-building'

// ---------- the element ----------
/** time: s Pig takes to the lid with no machine in time · pull: how much the belts pull (px/s) · zombies: the most at
 *  once · piks: what a freed line gives */
export type FactoryParams = { time: number; pull: number; zombies: number; piks: number }
export const FACTORY_LIMITS = { time: [40, 600], pull: [0, 300], zombies: [0, 16], piks: [0, 100000] } as const
export const defaultFactory = (): FactoryParams => ({ time: 130, pull: 110, zombies: 8, piks: 1500 })
export function normalizeFactory(raw: unknown): FactoryParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, d = defaultFactory()
  const n = (k: keyof FactoryParams) => { const v = Number(r[k]), [lo, hi] = FACTORY_LIMITS[k]; return r[k] === undefined || r[k] === null || !Number.isFinite(v) ? d[k] : Math.round(Math.min(hi, Math.max(lo, v))) }
  return { time: n('time'), pull: n('pull'), zombies: n('zombies'), piks: n('piks') }
}

// ---------- the line ----------
/** What Pig has on, piece by piece, from nothing (0) to ready for the lid. */
export const PIG_STAGES = 6
export const pigStage = (at: number) => Math.min(PIG_STAGES, Math.floor(Math.max(0, at) * PIG_STAGES + 1e-6))
export type Machine = {
  teeth: number; on: boolean
  open: number // its mouth, 0..1
  shut: number // the beat it stays shut until, after a note at the wrong time
  fed: number // the beat of the opening that already took its note
  hit: number; spit: number // s since a note got in, and since one was thrown back
  marked: boolean // a zombie is on its way to turn it off (the lamps in time show it)
  knock: number; fell: number // s since a zombie was last at it, and since one turned it off
  since: number // s in time
}
export type WorkerState = 'cured' | 'walk' | 'guard' | 'grabbed' | 'dance' | 'leave'
/** Somebody who was a zombie. post: the machine they keep. */
export type Worker = { id: number; body: HordeBody; x: number; floor: Floor; face: number; state: WorkerState; t: number; post: number | null; by?: number }
export type FactoryPhase = 'idle' | 'line' | 'canned' | 'shift' | 'done'
export type FactoryScore = { machines: number; saved: number; flow: number; dressed: number; lost: number }
export type FactoryState = {
  phase: FactoryPhase; t: number
  x: number; y: number // its left side and its floor (world)
  beat: number
  machines: Machine[]
  pig: number // 0 where he starts .. 1 under the lid
  way: number // where the top belt goes now: 1 to the lid, -1 back, 0 still
  belts: number[] // how far each belt has gone (px)
  lift: number; liftTo: number // how high the lift is, and where it goes
  tucked: number // how far inside the room Pig still is, 1..0
  cry: number // s since Pig last called for help
  doors: number[] // s since something came out by each belt's door
  jet: number // s since the steam last blew
  workers: Worker[]
  eye: number; threw: number // the cabin's silhouette 0..1, s since it threw
  lid: number // how far down the press is, 0..1
  packs: number[] // the beats the press comes down on, one for each cabbage on its way or just canned
  cans: { at: number; k: number }[] // the zombies it canned: the beat, and which one of that beat
  score: FactoryScore; run: number
  sparks: { x: number; y: number; vx: number; vy: number; t: number; color: string }[]
}
export type FactoryZombie = { id: number; x: number; y: number; face: number; body: HordeBody }
export type FactorySound =
  | { kind: 'play'; note: ScoreNote; dur: number; at: number; call?: boolean }
  | { kind: 'tooth'; n: number; machine: MachineId } | { kind: 'spit' } | { kind: 'on'; machine: MachineId } | { kind: 'off'; machine: MachineId }
  | { kind: 'fire'; midi: number } | { kind: 'scream' } | { kind: 'lost' } | { kind: 'start' } | { kind: 'canned' } | { kind: 'shift' } | { kind: 'done' } | { kind: 'slam' } | { kind: 'crunch' } | { kind: 'help' }
export type FactoryPlayer = { id: string; x: number; y: number; scale: number; up: boolean; plays: boolean }
export type FactoryIO = {
  time: number; beat: number; spb: number // the zone's clock (s), its beats and the length of one
  players: readonly FactoryPlayer[] // up: not a Filhote; plays: with an instrument in the hand
  zombies: readonly FactoryZombie[]
  spawn: (x: number, y: number, body: HordeBody, face: number) => number
  move: (id: number, x: number, y: number) => void
  flatten: (id: number, secs: number) => void // held still under the stamp, as flat as a sheet
  remove: (id: number, puff: boolean) => void
  carry: (player: string, dx: number) => void
  lift: (player: string, vy: number) => void
  crush: (player: string) => void // under the press as it came down
  fire: (shot: Omit<NoteShot, 'id' | 'state' | 't'>) => void
  clear: (source: string) => void
  sound: (s: FactorySound) => void
  rand?: () => number
}
export type FactoryPrey = { x: number; y: number; machine: number } | 'stay' | null

const LOOK = 0.18 // s of music sent ahead to the sound
const NEARLY = 0.12 // s round an opening when a note only bounces off
const FLOW_GAP = 0.45, FLOW_BEATS = 8 // the embalo: two bars without stopping
const HALF = 4 // the machines that hold Pig
const CANNED = 7.4, SHIFT_BEATS = 32, AWAY = 6
const GRAB = 5, CURED = 1.2, WALK = 170
const FIRST_WAVE = 6
const NEAR_HER = 230 // how high over a belt somebody on it still is
const ALIEN_FROM = 5, LEAD = 1.7, RING = 72
const JET_SPEED = 1290, JET_BLOW = 0.5
const MUSTARD = 0.45 // what the compressor leaves of the zombies' pace
const MAX_WORKERS = 24
// the press: a cabbage for each bar, dropped three beats before; it waits, up, once Pig is this near
const PACK_AHEAD = 3, PACK_AFTER = 3.5, PIG_NEAR = 0.86
const PRESS_HALF = 78, PRESS_HIGH = 200
// Pig in the press: when it comes down on him, when it goes up again, and when the can starts to roll
const OUT = 2.4, CRY_AT = [0.45, 0.72]
export const CANNING = { down: 0.55, up: 1.35, roll: 2.3 } as const
const LIFT_SPEED = 180, PUMPED = 440, LIFT_CALL = 170, LIFT_GRACE = 0.5
const SONG = [76, 74, 71, 74, 69, 71, 67, 71]
const BELT = (f: Floor) => FACTORY_BELTS[f]

export const factorySource = (id: string) => `factory:${id}`

/** How far a beat is from the nearest of a machine's openings (beats), and which one that is. */
export function nearestOpening(opens: readonly number[], beat: number) {
  let best = Infinity, at = 0
  for (const o of opens) { const n = Math.round((beat - o) / 4) * 4 + o, d = beat - n; if (Math.abs(d) < Math.abs(best)) { best = d; at = n } }
  return { off: best, at }
}

type Rider = { floor: Floor; vy: number; falling: boolean; after: number; lever: boolean; x: number }

export function createFactory(id: string, x: number, y: number, first: FactoryParams = defaultFactory()) {
  const src = factorySource(id)
  let p = first, nextWorker = 1, sent = 0, thrownTo = 0, away = 0, waveIn = FIRST_WAVE, sinceMusic = 0
  const riders = new Map<number, Rider>()
  // each player's embalo: s moving without a stop, s since they last moved, and what a belt pulled them last frame
  const flows = new Map<string, { x: number; y: number; t: number; still: number; pull: number }>()
  const blank = (): Machine => ({ teeth: 0, on: false, open: 0, shut: -Infinity, fed: -Infinity, hit: 9, spit: 9, marked: false, since: 0, knock: 9, fell: 9 })
  const zero = (): FactoryScore => ({ machines: 0, saved: 0, flow: 0, dressed: 0, lost: 0 })
  const s: FactoryState = {
    phase: 'idle', t: 0, x, y, beat: 0, machines: FACTORY_MACHINES.map(blank), pig: 0, way: 0, belts: [0, 0, 0], lift: FACTORY_LIFT.low, liftTo: FACTORY_LIFT.low, tucked: 1, cry: 9, doors: [9, 9, 9], jet: 9, workers: [], eye: 0, threw: 9, lid: 0, packs: [], cans: [],
    score: zero(), run: 0, sparks: [],
  }
  let spb = 60 / 118, pigWas = 0, rode = 9 // s since somebody was last on the lift
  const enter = (phase: FactoryPhase) => { s.phase = phase; s.t = 0 }
  const inTime = () => s.machines.filter(m => m.on).length
  const on = (m: MachineId) => s.machines[FACTORY_MACHINES.findIndex(q => q.id === m)].on
  const high = (f: Floor) => s.y - BELT(f).high
  const floorOf = (q: { x: number; y: number }): Floor | null => {
    const up = s.y - q.y
    for (const f of [2, 1, 0] as Floor[]) if (up >= BELT(f).high - 30 && up < BELT(f).high + NEAR_HER) return f
    return null
  }
  const machinesOff = () => { s.machines = s.machines.map(blank) }
  const clearZombies = (io: Pick<FactoryIO, 'remove'>, puff: boolean) => { for (const zid of riders.keys()) io.remove(zid, puff); riders.clear() }

  // ---------- a note reaches a machine ----------
  /** A note going from one point to another: true when a machine took it (or threw it back). */
  function note(ax: number, ay: number, bx: number, by: number, io: Pick<FactoryIO, 'sound'>, who?: string): { x: number; y: number; ok: boolean } | null {
    if (s.phase !== 'line') return null
    for (let i = 0; i < FACTORY_MACHINES.length; i++) {
      const def = FACTORY_MACHINES[i], m = s.machines[i]
      if (m.on) continue
      const mx = s.x + def.x, my = high(def.floor) - MACHINE.mouth
      // (the nearest point of its way to the mouth)
      const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((mx - ax) * dx + (my - ay) * dy) / len))
      if (Math.hypot(ax + dx * u - mx, ay + dy * u - my) > MACHINE.reach) continue
      const { off, at } = nearestOpening(def.opens, s.beat), late = Math.abs(off) * spb
      const at0 = { x: mx, y: my }
      if (s.beat < m.shut) { m.spit = 0; return { ...at0, ok: false } }
      if (late <= def.win) {
        if (m.fed === at) return { ...at0, ok: true }
        m.fed = at; m.hit = 0
        const flow = who === undefined ? 0 : flows.get(who)?.t ?? 0
        m.teeth = Math.min(MACHINE.teeth, m.teeth + (flow >= FLOW_BEATS * spb ? 2 : 1))
        io.sound({ kind: 'tooth', n: m.teeth, machine: def.id })
        if (m.teeth >= MACHINE.teeth) { m.on = true; m.since = 0; io.sound({ kind: 'on', machine: def.id }) }
        return { ...at0, ok: true }
      }
      m.spit = 0
      if (late > def.win + NEARLY) {
        // out of time: it keeps its mouth shut through the next opening
        const next = Math.min(...def.opens.map(o => { const k = Math.ceil((s.beat - o) / 4) * 4 + o; return k }))
        m.shut = next + def.win / spb + 0.05
        io.sound({ kind: 'spit' })
      }
      return { ...at0, ok: false }
    }
    return null
  }

  // ---------- the people ----------
  function post(w: Worker) {
    const kept = new Set(s.workers.map(q => q.post))
    let best: number | null = null, d = Infinity
    FACTORY_MACHINES.forEach((m, i) => { const far = Math.abs(m.x - w.x); if (m.floor === w.floor && s.machines[i].on && !kept.has(i) && far < d) { d = far; best = i } })
    return best
  }
  function stepWorkers(dt: number, io: FactoryIO) {
    const alive = new Set(io.zombies.map(z => z.id))
    for (const w of [...s.workers]) {
      w.t += dt
      if (w.state === 'cured') { if (w.t >= CURED) { w.state = 'dance'; w.t = 0 } continue }
      if (w.post !== null && !s.machines[w.post].on && s.phase === 'line' && w.state !== 'grabbed') { w.post = null; w.state = 'dance'; w.t = 0 }
      if (w.state === 'dance' && w.post === null && s.phase === 'line') { w.post = post(w); if (w.post !== null) { w.state = 'walk'; w.t = 0 } }
      if (w.state === 'walk' && w.post !== null) {
        const to = FACTORY_MACHINES[w.post].x + MACHINE.lever, d = to - w.x
        if (Math.abs(d) <= WALK * dt) { w.x = to; w.state = 'guard'; w.t = 0; w.face = -1 } else { w.face = Math.sign(d); w.x += w.face * WALK * dt }
      } else if (w.state === 'grabbed') {
        if (w.by === undefined || !alive.has(w.by)) { w.state = 'guard'; w.t = 0; w.by = undefined; continue }
        if (w.t < GRAB) continue
        s.workers.splice(s.workers.indexOf(w), 1); s.score.lost++
        riders.set(io.spawn(s.x + w.x, high(w.floor), w.body, w.face), { floor: w.floor, vy: 0, falling: false, after: -1, lever: false, x: s.x + w.x })
        io.sound({ kind: 'lost' })
      } else if (w.state === 'leave') {
        w.face = -1; w.x -= 260 * dt
        if (w.x < -80) s.workers.splice(s.workers.indexOf(w), 1)
      }
    }
    // (too many without a machine: the first ones go home)
    const idle = s.workers.filter(w => w.state === 'dance')
    if (s.workers.length > MAX_WORKERS && idle.length) idle[0].state = 'leave'
  }

  // ---------- the zombies ----------
  function wave(dt: number, io: FactoryIO, rand: () => number) {
    waveIn -= dt
    const n = inTime(), most = Math.min(p.zombies, 2 + n)
    if (waveIn > 0 || riders.size >= most) return
    waveIn = (5 - n * 0.35) * (0.8 + rand() * 0.4)
    const her = io.players.find(q => q.up), hers = her ? floorOf(her) : null
    // out of the room, by the door of one of its two belts: those of the middle one go on down to the first
    let floor: Floor = hers === null ? (rand() < 0.5 ? 1 : 2) : rand() < 0.65 ? (hers === 2 ? 2 : 1) : hers === 2 ? 1 : 2
    // (not in her face)
    if (her && hers === floor && Math.abs(s.x + FACTORY_ROOM.r - her.x) < 260) floor = floor === 1 ? 2 : 1
    const gx = s.x + FACTORY_ROOM.r - 60
    s.doors[floor] = 0
    riders.set(io.spawn(gx, high(floor), rollHordeBody(rand), 1), { floor, vy: 0, falling: false, after: -1, lever: rand() < 0.4, x: gx })
  }
  // (Pig's belt hardly moves: on it they walk to the press)
  const beltWay = (f: Floor) => (f === 2 ? 1 : f === 0 && on('rollers') ? 1 : BELT(f).way)
  function stepRiders(dt: number, io: FactoryIO, moved: readonly number[]) {
    const slow = on('compressor'), stampAt = FACTORY_MACHINES.findIndex(m => m.id === 'stamp')
    const list = new Map(io.zombies.map(z => [z.id, z]))
    s.machines.forEach(m => { m.marked = false })
    for (const [zid, r] of riders) {
      const z = list.get(zid)
      if (!z) { riders.delete(zid); continue }
      let zx = slow && !r.falling ? r.x + (z.x - r.x) * MUSTARD : z.x, zy = z.y
      if (r.falling) {
        r.vy += 1600 * dt; zy += r.vy * dt
        if (zy >= high(r.floor)) { zy = high(r.floor); r.falling = false; r.vy = 0 }
      } else {
        zx += moved[r.floor]; zy = high(r.floor)
        const b = BELT(r.floor)
        if (zx < s.x + b.l || zx > s.x + b.r) {
          // off the end of a belt: down to the one under it, and out through the chute after the last
          if (r.floor === 0) { io.remove(zid, false); riders.delete(zid); continue }
          r.floor = (r.floor - 1) as Floor; r.falling = true; r.vy = 0; r.after = -1
          const under = BELT(r.floor); zx = Math.min(s.x + under.r - 24, Math.max(s.x + under.l + 24, zx))
        }
      }
      r.x = zx
      io.move(zid, zx, zy)
      if (r.after >= 0 && s.machines[r.after].on) {
        if (on('lamps')) s.machines[r.after].marked = true
        if (!r.falling && Math.abs(zx - s.x - FACTORY_MACHINES[r.after].x - MACHINE.lever) < 75) s.machines[r.after].knock = 0
      }
      // the stamp comes down on whoever is under it
      const st = s.machines[stampAt]
      if (st.on && r.floor === 0 && !r.falling && st.open > 0.9 && Math.abs(zx - s.x - FACTORY_MACHINES[stampAt].x) < 130) io.flatten(zid, 1.4)
    }
  }

  /** Every zombie of the line is a person again, dancing. */
  function freeAll(io: FactoryIO) {
    for (const z of io.zombies) {
      const r = riders.get(z.id)
      if (!r) continue
      s.workers.push({ id: nextWorker++, body: z.body, x: z.x - s.x, floor: r.floor, face: z.face || 1, state: 'dance', t: 0, post: null }); s.score.saved++
      io.remove(z.id, false)
    }
    riders.clear()
  }

  // ---------- the cabin ----------
  function throwNotes(io: FactoryIO, her: FactoryPlayer | null) {
    const to = s.beat + LEAD / spb, busy = inTime()
    for (let k = Math.ceil(thrownTo / 2 + 1e-6); k * 2 <= to; k++) {
      const at = k * 2
      if (!her || busy < ALIEN_FROM || (busy === ALIEN_FROM && k % 2)) continue
      const secs = (at - s.beat) * spb, fx = s.x + FACTORY_CABIN.x, fy = s.y - FACTORY_CABIN.high, tx = her.x, ty = her.y - 70 * her.scale
      const d = Math.hypot(tx - fx, ty - fy) || 1, reach = Math.max(0, d - RING) / d, midi = SONG[((k % SONG.length) + SONG.length) % SONG.length]
      io.fire({ x: fx, y: fy, ...aimShot(fx, fy, fx + (tx - fx) * reach, fy + (ty - fy) * reach, secs), midi, color: DEGREE_COLORS[(midi - 4) % DEGREE_COLORS.length], size: 13, glow: 0.9, arriveAt: io.time + secs, source: src, timbre: 'chip' })
      s.threw = 0
      io.sound({ kind: 'fire', midi })
    }
    thrownTo = Math.max(thrownTo, to)
  }

  // ---------- the press ----------
  /** While Pig's belt goes to it, a cabbage a bar drops in front of him and comes out as a can: what waits for him. */
  function stepPress(before: number, jumped: boolean, inside: readonly FactoryPlayer[], io: FactoryIO) {
    if (jumped || s.phase === 'canned' || s.phase === 'shift') s.packs = []
    s.packs = s.packs.filter(at => s.beat - at < PACK_AFTER)
    s.cans = jumped ? [] : s.cans.filter(c => s.beat - c.at < PACK_AFTER + 1)
    const bar = Math.floor((s.beat + PACK_AHEAD) / 4)
    if (!jumped && bar > Math.floor((before + PACK_AHEAD) / 4) && (s.phase === 'idle' || (s.phase === 'line' && s.way > 0)) && s.pig < PIG_NEAR) s.packs.push(bar * 4)
    if (s.phase === 'canned') return
    s.lid = s.packs.reduce((most, at) => { const u = s.beat - at; return Math.max(most, u < -0.25 || u > 1.6 ? 0 : u < 0 ? (1 + u / 0.25) ** 2 : u < 0.4 ? 1 : 1 - (u - 0.4) / 1.2) }, 0)
    if (!s.packs.some(at => before < at && s.beat >= at)) return
    if (inside.length) io.sound({ kind: 'slam' })
    const under = (q: { x: number; y: number }) => Math.abs(q.x - s.x - FACTORY_LID) < PRESS_HALF && q.y <= high(2) + 4 && q.y > high(2) - PRESS_HIGH
    for (const q of inside) if (under(q)) io.crush(q.id)
    let k = 0
    for (const z of io.zombies) if (riders.has(z.id) && under(z)) { riders.delete(z.id); io.remove(z.id, false); s.cans.push({ at: s.beat, k: k++ }) }
    if (k) io.sound({ kind: 'crunch' })
  }

  const cry = (io: Pick<FactoryIO, 'sound'>) => { s.cry = 0; io.sound({ kind: 'help' }) }

  // ---------- the lift ----------
  /** Whoever steps on it is taken to the other belt; with nobody on, it comes to who waits for it at the other one. The
   *  pump in time makes it fast. */
  function stepLift(dt: number, inside: readonly FactoryPlayer[]) {
    const { l, r, low, top } = FACTORY_LIFT, settled = Math.abs(s.lift - s.liftTo) < 0.5, there = s.lift > (low + top) / 2 ? low : top
    // (past the belt's end: before it, she still stands on the belt)
    const on1 = inside.some(q => q.x > s.x + BELT(0).r + 8 && q.x < s.x + r && Math.abs(s.y - q.y - s.lift) < 24)
    if (on1 && settled && rode > LIFT_GRACE) s.liftTo = there
    else if (!on1 && settled && rode > LIFT_GRACE && inside.some(q => q.x > s.x + l - LIFT_CALL && q.x < s.x + r && Math.abs(s.y - q.y - there) < 40)) s.liftTo = there
    rode = on1 ? 0 : rode + dt
    const left = s.liftTo - s.lift, most = on('press') ? PUMPED : LIFT_SPEED
    s.lift += Math.sign(left) * Math.min(Math.abs(left), Math.min(most, 24 + Math.abs(left) * 7) * dt)
  }

  function start(io: FactoryIO) {
    machinesOff(); clearZombies(io, true); io.clear(src)
    for (const w of s.workers) w.state = 'leave'
    s.pig = 0; s.tucked = 1; s.doors[2] = 0; s.score = zero(); s.run++
    sent = s.beat; thrownTo = s.beat; waveIn = FIRST_WAVE; away = 0; sinceMusic = 0
    enter('line'); io.sound({ kind: 'start' })
  }

  return {
    id, source: src, state: s, note,
    get params() { return p },
    get inTime() { return inTime() },
    place(nx: number, ny: number) { s.x = nx; s.y = ny },
    setParams(next: FactoryParams) { p = next },
    mine: (zid: number) => riders.has(zid),
    flow: (player: string) => flows.get(player)?.t ?? 0,
    /** What one of its zombies goes after: her when they share a belt, else the lever of a machine in time there, else
     *  the end of the belt (machine -1). */
    prey(z: { id: number; x: number }, players: readonly { x: number; y: number }[]): FactoryPrey {
      const r = riders.get(z.id)
      if (!r || r.falling) return 'stay'
      const b = BELT(r.floor), her = players.some(q => floorOf(q) === r.floor && q.x > s.x + b.l - 60 && q.x < s.x + b.r + 60)
      const kept = new Set(s.workers.filter(w => w.state === 'guard' || w.state === 'grabbed').map(w => w.post))
      let best = -1, d = Infinity
      if (!her || r.lever) FACTORY_MACHINES.forEach((m, i) => {
        // (the machines somebody keeps are the last ones they think of)
        const far = Math.abs(s.x + m.x + MACHINE.lever - z.x) + (kept.has(i) ? 4000 : 0) - (i === r.after ? 80 : 0)
        if (m.floor === r.floor && s.machines[i].on && far < d) { d = far; best = i }
      })
      r.after = best
      if (best >= 0) return { x: s.x + FACTORY_MACHINES[best].x + MACHINE.lever, y: high(r.floor), machine: best }
      if (her) return null
      // nobody there: on it goes with the belt, to the end of it and down
      const way = beltWay(r.floor)
      return { x: s.x + (way > 0 ? b.r : b.l) + way * 300, y: high(r.floor), machine: -1 }
    },
    /** One of its zombies got to a lever: whoever keeps the machine is caught first; with nobody there it stops. */
    bite(zid: number, machine: number, io: Pick<FactoryIO, 'sound'>) {
      const m = s.machines[machine]
      if (!m?.on || s.phase !== 'line') return
      const w = s.workers.find(q => q.post === machine && (q.state === 'guard' || q.state === 'grabbed'))
      if (w) { if (w.state === 'guard') { w.state = 'grabbed'; w.t = 0; w.by = zid; io.sound({ kind: 'scream' }) } return }
      Object.assign(m, blank(), { fell: 0 })
      io.sound({ kind: 'off', machine: FACTORY_MACHINES[machine].id })
    },
    /** A zombie the music turned into a person stays at the line (true: the Pátio has nothing else to do). */
    cured(z: FactoryZombie): boolean {
      const r = riders.get(z.id)
      if (!r) return false
      riders.delete(z.id)
      if (s.phase !== 'line' && s.phase !== 'shift') return false
      s.score.saved++
      s.workers.push({ id: nextWorker++, body: z.body, x: z.x - s.x, floor: r.floor, face: z.face || 1, state: 'cured', t: 0, post: null })
      return true
    },
    step(dt: number, io: FactoryIO) {
      const rand = io.rand ?? Math.random, before = s.beat
      spb = io.spb; s.t += dt; s.beat = io.beat
      // (the clock went back or jumped: another zone's, or the first frame)
      const jumped = s.beat < before || s.beat - before > 1
      if (jumped) { sent = s.beat; thrownTo = s.beat; s.machines.forEach(m => { m.shut = -Infinity; m.fed = -Infinity }) }
      const inside = io.players.filter(q => q.x > s.x && q.x < s.x + FACTORY_SIZE.w && q.y > s.y - FACTORY_SIZE.h && q.y <= s.y + 40), up = inside.filter(q => q.up)
      const full = s.phase === 'shift' || s.phase === 'done'

      // ---------- the belts ----------
      const beats = jumped ? 0 : beltAt(s.beat) - beltAt(before), run = (FACTORY_LID - FACTORY_START)
      const n = inTime(), tug = s.phase === 'line' ? (HALF - n) / HALF : 0
      s.way = s.phase === 'shift' ? -1 : Math.sign(tug)
      const pigPx = s.phase === 'shift' ? -run / 16 * beats : run / p.time * spb * tug * beats
      const moved = [0, 1, 2].map(f => (f === 2 ? pigPx : (full ? -1 : 1) * (f === 0 && !full && on('rollers') ? 1 : BELT(f as Floor).way) * p.pull * spb * beats))
      moved.forEach((d, f) => { s.belts[f] += d })
      if (s.phase === 'line' || s.phase === 'shift') s.pig = Math.max(0, Math.min(1, s.pig + pigPx / run))
      for (const q of io.players) for (const f of [0, 1, 2] as Floor[]) {
        const b = BELT(f)
        if (moved[f] && Math.abs(q.y - high(f)) < 4 && q.x > s.x + b.l && q.x < s.x + b.r) io.carry(q.id, moved[f])
      }

      // ---------- who is moving ----------
      for (const q of inside) {
        const f = flows.get(q.id), fl = floorOf(q), pull = fl !== null && Math.abs(q.y - high(fl)) < 4 ? moved[fl] : 0
        if (!f) { flows.set(q.id, { x: q.x, y: q.y, t: 0, still: 9, pull }); continue }
        const own = q.x - f.x - f.pull
        const moves = dt > 0 && (Math.abs(own) / dt > 70 || Math.abs(q.y - f.y) / dt > 70)
        f.still = moves ? 0 : f.still + dt
        f.t = f.still < FLOW_GAP ? f.t + dt : 0
        f.x = q.x; f.y = q.y; f.pull = pull
        if (s.phase === 'line') s.score.flow = Math.max(s.score.flow, Math.floor(f.t))
      }
      for (const pid of flows.keys()) if (!inside.some(q => q.id === pid)) flows.delete(pid)

      // ---------- the machines ----------
      s.machines.forEach((m, i) => {
        const def = FACTORY_MACHINES[i], { off, at } = nearestOpening(def.opens, s.beat), late = Math.abs(off) * spb
        const wide = Math.max(0, Math.min(1, 1 - (late - def.win) / 0.1)), was = m.open
        m.open = s.beat < m.shut && !m.on ? 0 : wide
        m.hit += dt; m.spit += dt; m.knock += dt; m.fell += dt
        if (m.on) m.since += dt
        // out of time, it says its first sound alone each time it opens
        if (s.phase === 'line' && !m.on && m.open > 0 && was === 0 && s.beat < at) { const note = machineCall(def.id); io.sound({ kind: 'play', note, dur: note.dur * spb * 0.5, at: (at - s.beat) * spb, call: true }) }
      })
      stepLift(dt, inside)
      s.cry += dt; s.doors = s.doors.map(t => t + dt)
      if (s.phase === 'line') {
        const was = s.tucked
        s.tucked = Math.max(0, was - dt / OUT)
        if (was > 0.35 && s.tucked <= 0.35) cry(io)
        for (const at of CRY_AT) if (pigWas < at && s.pig >= at) cry(io)
      }
      pigWas = s.pig
      s.jet += dt
      if (on('valve') && !jumped && Math.floor(s.beat / 2) !== Math.floor(before / 2)) s.jet = 0
      if (s.jet < JET_BLOW) for (const q of inside) {
        const rise = s.y - q.y - BELT(FACTORY_JET.floor).high
        if (Math.abs(q.x - s.x - FACTORY_JET.x) < FACTORY_JET.half && rise > -4 && rise < 60) io.lift(q.id, -JET_SPEED)
      }

      stepPress(before, jumped, inside, io)
      stepRiders(dt, io, moved)
      stepWorkers(dt, io)
      s.threw += dt
      s.eye += ((s.phase === 'line' && n >= ALIEN_FROM ? 1 : 0) - s.eye) * Math.min(1, dt * 3)
      for (const k of [...s.sparks]) { k.t += dt; k.x += k.vx * dt; k.y += k.vy * dt; if (k.t > 2.6) s.sparks.splice(s.sparks.indexOf(k), 1) }

      // ---------- the music: a voice for each machine in time ----------
      if (s.phase === 'line' || s.phase === 'shift') {
        const to = s.beat + LOOK / spb
        if (to > sent) {
          FACTORY_MACHINES.forEach((m, i) => { if (s.machines[i].on) for (const q of partBetween(m.id, sent, to)) io.sound({ kind: 'play', note: q.note, dur: q.note.dur * spb, at: Math.max(0, (q.at - s.beat) * spb) }) })
          sent = to
        }
      }

      if (s.phase === 'idle') { if (up.some(q => q.plays)) start(io); return }
      if (s.phase === 'line') {
        s.score.machines = Math.max(s.score.machines, n); s.score.dressed = Math.max(s.score.dressed, pigStage(s.pig))
        if (n === FACTORY_MACHINES.length) {
          io.clear(src); freeAll(io)
          for (const w of s.workers) if (w.state !== 'leave') { w.state = 'dance'; w.t = 0 }
          for (let i = 0; i < 60; i++) { const a = -Math.PI * (0.05 + 0.9 * (i / 59)), v = 380 + rand() * 480; s.sparks.push({ x: s.x + FACTORY_START + s.pig * run, y: high(2) - 90, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, t: -rand() * 0.8, color: DEGREE_COLORS[i % DEGREE_COLORS.length] }) }
          sinceMusic = s.beat
          enter('shift'); io.sound({ kind: 'shift' })
          return
        }
        away = inside.length ? 0 : away + dt
        if (s.pig >= 1) {
          io.clear(src); clearZombies(io, true); machinesOff()
          for (const w of s.workers) { w.state = 'leave'; w.post = null }
          enter('canned'); cry(io); io.sound({ kind: 'canned' })
          return
        }
        if (away > AWAY) { io.clear(src); clearZombies(io, false); machinesOff(); s.pig = 0; s.tucked = 1; for (const w of s.workers) w.state = 'leave'; enter('idle'); return }
        wave(dt, io, rand)
        throwNotes(io, up[0] ?? null)
      } else if (s.phase === 'canned') {
        // it comes down on him, holds, and what comes out from under it is a can, that rolls back into the room
        const { down, up: lifts, roll } = CANNING
        if (s.t >= down && s.cry < down + 0.5) { s.cry = 9; io.sound({ kind: 'crunch' }) }
        s.lid = s.t < down ? 0 : s.t < lifts ? Math.min(1, (s.t - down) / 0.09) : Math.max(0, 1 - (s.t - lifts) / 0.7)
        if (s.t > roll) { if (s.pig > 0) s.pig = Math.max(0, s.pig - dt / 3.4); else { if (!s.tucked) s.doors[2] = 0; s.tucked = Math.min(1, s.tucked + dt / 0.9) } }
        if (s.t >= CANNED) { s.pig = 0; s.tucked = 1; if (up.some(q => q.plays)) start(io); else enter('idle') }
      } else if (s.phase === 'shift') {
        if (s.beat - sinceMusic >= SHIFT_BEATS || jumped) { s.pig = 0; enter('done'); io.sound({ kind: 'done' }); away = 0 }
      } else if (s.phase === 'done') {
        away = inside.length ? 0 : away + dt
        if (away > AWAY) { for (const w of s.workers) w.state = 'leave'; machinesOff(); s.tucked = 1; enter('idle') }
      }
    },
    /** Put to rest from outside (its element is removed, the Pátio closes). */
    stop(io: Pick<FactoryIO, 'clear' | 'remove'>) { io.clear(src); clearZombies(io, false); s.workers = []; s.packs = []; s.cans = []; s.lid = 0; s.tucked = 1; machinesOff(); s.pig = 0; enter('idle') },
  }
}
export type Factory = ReturnType<typeof createFactory>
