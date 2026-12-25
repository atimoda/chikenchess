// The Casa de ópera (docs/mechanics/patio/opera.md): a theatre cut open, walked through from the foyer to the stage.
// Whoever holds the Batuta inside begins the concert: the lights go down, the aliens in the boxes throw the melody
// they stole and the hall fills with zombies. A note sent back turns a zombie into a person again, who looks for an
// empty seat; a full row brings back a section of the orchestra. Some zombies go for the ones already seated: bitten
// and not helped, they are zombies again. With every seat taken the finale plays by itself.
// Pure: the Pátio gives it the clock, who is there, the zombies and what to do things through. The drawing is in
// components/pigchicken/draw/opera.ts, the building's art in components/pigchicken/opera-art.tsx.
import { hordeSize, rollHordeBody, type HordeBody } from '../chicken/humanoid-horde'
import { DEGREE_COLORS } from './music'
import { aimShot, type NoteShot, type NoteShotEvent } from './note-shots'
import { SCORE_BANKS, SCORE_BARS, SCORE_BPM, SCORE_PARTS, SCORE_TICKS } from './opera-score'
import type { VoiceId } from './synth'

// ---------- the element ----------
/** seats: in each of the four rows · street, square: how far to its left the zombies of the street begin and the stretch
 *  right before it where none goes (px; street 0: no zombies outside) · piks: what the finale gives */
export type OperaParams = { seats: number; street: number; square: number; piks: number }
export const OPERA_LIMITS = { seats: [2, 6], street: [0, 6000], square: [0, 4000], piks: [0, 100000] } as const
export const defaultOpera = (): OperaParams => ({ seats: 6, street: 0, square: 0, piks: 1000 })
export function normalizeOpera(raw: unknown): OperaParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, d = defaultOpera()
  const n = (k: keyof OperaParams) => { const v = Number(r[k]), [lo, hi] = OPERA_LIMITS[k]; return r[k] === undefined || r[k] === null || !Number.isFinite(v) ? d[k] : Math.round(Math.min(hi, Math.max(lo, v))) }
  return { seats: n('seats'), street: n('street'), square: n('square'), piks: n('piks') }
}

// ---------- the building (px from its left side; heights from its floor, up) ----------
export const OPERA_SIZE = { w: 3600, h: 1160 } as const
export const OPERA_HALL = { l: 860, r: 2640 } as const
export const OPERA_STAGE = { l: 2760, r: 3480, h: 84 } as const
export const OPERA_ROWS = 4, ROW_FROM = 990, ROW_GAP = 410, SEAT_GAP = 60
/** Where the zombies come in: the hall's own door and the three between the rows. */
export const OPERA_DOORS = [900, 1345, 1755, 2165] as const
export const OPERA_BOXES = [1140, 1550, 1960, 2370].map(x => ({ x, y: 590 }))
export const OPERA_PODIUM = 2990
/** The floor's height at a place of it: the steps go up to the stage. */
export function operaFloor(x: number) {
  if (x <= OPERA_HALL.r) return 0
  return x >= OPERA_STAGE.l ? OPERA_STAGE.h : OPERA_STAGE.h * (x - OPERA_HALL.r) / (OPERA_STAGE.l - OPERA_HALL.r)
}
/** The steps and the stage, one solid outline (box of the element). */
export const operaStageOutline = (): [number, number][] => [
  [OPERA_HALL.r, OPERA_SIZE.h], [OPERA_STAGE.l, OPERA_SIZE.h - OPERA_STAGE.h],
  [OPERA_STAGE.r, OPERA_SIZE.h - OPERA_STAGE.h], [OPERA_STAGE.r, OPERA_SIZE.h],
]
/** Its seats, row by row (a row centred on its place). */
export const operaSeats = (perRow: number) => Array.from({ length: OPERA_ROWS * perRow }, (_, i) => {
  const row = Math.floor(i / perRow)
  return { row, x: ROW_FROM + row * ROW_GAP + (OPERA_LIMITS.seats[1] - perRow) * SEAT_GAP / 2 + (i % perRow) * SEAT_GAP }
})

// ---------- the concert ----------
export type GuestState = 'cured' | 'seek' | 'seated' | 'grabbed' | 'stand' | 'dance' | 'maestro' | 'flee'
export type Guest = { id: number; body: HordeBody; x: number; face: number; state: GuestState; t: number; seat: number | null; by?: number; pair?: number }
export type OperaPhase = 'empty' | 'overture' | 'concert' | 'finale' | 'done' | 'fled'
export type OperaScore = { saved: number; rebated: number; perfect: number; streak: number; lost: number }
export type OperaState = {
  phase: OperaPhase; t: number // s in it
  x: number; y: number // its left side and its floor (world)
  bar: number // where the music is (bars since it began; < 0: not yet)
  guests: Guest[]
  dark: number // 0..1
  eyes: number[] // the boxes' silhouettes, 0..1
  throwT: number[] // s since each box threw
  doors: number[] // how open each door is, 0..1
  score: OperaScore; run: number
  sparks: { x: number; y: number; vx: number; vy: number; t: number; color: string }[] // the finale's notes
}
export type OperaZombie = { id: number; x: number; y: number; face: number; body: HordeBody }
export type ScoreVoice = (typeof SCORE_PARTS)[number]['voice']
export type OperaSound =
  | { kind: 'play'; voice: ScoreVoice; midi: number; vel: number; dur: number; at: number }
  | { kind: 'fire'; midi: number; voice: VoiceId } | { kind: 'sit'; n: number } | { kind: 'row'; row: number }
  | { kind: 'scream' } | { kind: 'lost' } | { kind: 'dark' } | { kind: 'finale' } | { kind: 'done' } | { kind: 'fled' }
export type OperaIO = {
  time: number // the conductor's clock (s), the one the notes arrive on
  players: readonly { x: number; y: number; scale: number; baton: boolean; up: boolean }[] // up: not a Filhote
  zombies: readonly OperaZombie[] // the ones alive
  events: readonly NoteShotEvent[]
  spawn: (x: number, y: number, body: HordeBody, face: number) => number
  move: (id: number, x: number, y: number) => void
  remove: (id: number, puff: boolean) => void
  fire: (shot: Omit<NoteShot, 'id' | 'state' | 't'>) => void
  clear: (source: string) => void
  sound: (s: OperaSound) => void
  rand?: () => number
}
/** What a zombie of its goes after: a place, 'stay' (it stands where it is) or null (the nearest player). */
export type OperaPrey = { x: number; y: number; guest: number } | 'stay' | null

export const BAR_SECS = 180 / SCORE_BPM
const LEAD = 1.75 // s a note takes from its box to her
const RING = 72
const OVERTURE = 4.2, FINALE = 13, FLEE = 5, AWAY = 5
const GRAB = 5 // s a bitten person holds on
const WALK = 105, CURED = 1.3
const HUNT_SHARE = 0.28, HUNT_FROM = 3
const NEAR = 170 // how far a note on the beat also reaches the zombie beside
const STREET_MAX = 4, STREET_EVERY = 3.6
const LOOK = 0.18 // s of music sent ahead to the sound
// the banks in the order they play: the waltz and the winds by turns; with two sections back, everyone's waltz
const SONG = [0, 1, 0, 1], TUTTI = [2, 1, 2, 0]
const BOX_VOICES: VoiceId[] = ['violin', 'oboe', 'horn', 'clarinet']

type ScoreNote = { start: number; dur: number; midi: number; vel: number }
const unpack = (s: string): ScoreNote[] => s.split(',').map(n => { const [a, d, m, v] = n.split(' ').map(Number); return { start: a / SCORE_TICKS, dur: d / SCORE_TICKS, midi: m, vel: v / 100 } })
const banks = SCORE_BANKS.map(b => ({ melody: unpack(b.melody), parts: Object.entries(b.parts).map(([i, s]) => ({ ...SCORE_PARTS[Number(i)], notes: unpack(s) })) }))
export const operaBank = (block: number, rows: number) => (rows >= 2 ? TUTTI : SONG)[((block % 4) + 4) % 4]

/** The notes of a bank the aliens throw with `rows` of the hall full: each bar's first at the start, all of them in the end. */
export function thrownNotes(bank: number, rows: number): ScoreNote[] {
  let last = -1
  return banks[bank].melody.filter(n => {
    const beat = n.start * 3, inBar = ((beat % 3) + 3) % 3, on = Math.abs(beat - Math.round(beat)) < 0.05
    const first = inBar < 0.05 || inBar > 2.95
    const ok = rows <= 0 ? first : rows === 1 ? first || (on && Math.floor(n.start) % 2 === 1) : rows === 2 ? on : true
    if (!ok || n.start - last < (rows >= 3 ? 0.16 : 0.3)) return false
    last = n.start
    return true
  })
}

/** The end of the waltz by the whole orchestra, from a bar to another of its last bank (for the kit's ceremony). */
export function codaNotes(from: number, to: number) {
  const { melody, parts } = banks[3], due = (n: ScoreNote) => n.start >= from && n.start < to
  const of = (notes: ScoreNote[], voice: ScoreVoice, k: number) => notes.filter(due).map(n => ({ voice, midi: n.midi, vel: n.vel * k, at: (n.start - from) * BAR_SECS, dur: n.dur * BAR_SECS }))
  return [...parts.flatMap(q => of(q.notes, q.voice, q.section < 0 ? 0.6 : 0.42)), ...of(melody, 'violin', 0.75)]
}

const SOURCE = 'opera'
export const operaSource = (id: string) => `${SOURCE}:${id}`

export function createOpera(id: string, x: number, y: number, first: OperaParams = defaultOpera()) {
  const src = operaSource(id)
  let p = first, seats = operaSeats(p.seats)
  let nextGuest = 1, began = 0, sent = -1, thrownTo = -1, away = 0, waveIn = 0, streetIn = 0, streak = 0, rowsBefore = 0
  // the zombies here: the ones that go for the seated, by the person they go for (0: for her); the street's
  const hall = new Map<number, number>(), street = new Set<number>()
  // the block of the song playing: its bank and what the aliens throw of it, kept for the whole block
  let plan = new Map<number, { bank: number; thrown: ScoreNote[]; rows: number }>()
  const zero = (): OperaScore => ({ saved: 0, rebated: 0, perfect: 0, streak: 0, lost: 0 })
  const s: OperaState = {
    phase: 'empty', t: 0, x, y, bar: -1, guests: [], dark: 0, eyes: OPERA_BOXES.map(() => 0), throwT: OPERA_BOXES.map(() => 9), doors: OPERA_DOORS.map(() => 0),
    score: zero(), run: 0, sparks: [],
  }
  const enter = (phase: OperaPhase) => { s.phase = phase; s.t = 0 }
  const seated = () => s.guests.filter(g => g.state === 'seated').length
  /** How many rows are full, and which. */
  const fullRows = () => Array.from({ length: OPERA_ROWS }, (_, r) => s.guests.filter(g => g.state === 'seated' && g.seat !== null && seats[g.seat].row === r).length >= p.seats)
  const freeSeat = (gx: number) => {
    const taken = new Set(s.guests.map(g => g.seat))
    let best: number | null = null, d = Infinity
    // the rows nearest to the stage fill a little sooner
    seats.forEach((seat, i) => { const far = Math.abs(seat.x - gx) - seat.row * 60; if (!taken.has(i) && far < d) { d = far; best = i } })
    return best
  }
  const go = (g: Guest, to: number, speed: number, dt: number) => {
    const d = to - g.x
    if (Math.abs(d) <= speed * dt) { g.x = to; return true }
    g.face = Math.sign(d); g.x += g.face * speed * dt
    return false
  }
  const sit = (g: Guest, io: OperaIO) => {
    g.state = 'seated'; g.t = 0; g.face = 1; g.by = undefined
    io.sound({ kind: 'sit', n: seated() })
  }

  // ---------- the people ----------
  function stepGuests(dt: number, io: OperaIO) {
    const alive = new Set(io.zombies.map(z => z.id))
    for (const g of [...s.guests]) {
      g.t += dt
      if (g.state === 'cured') {
        if (g.t < CURED) continue
        g.seat ??= freeSeat(g.x)
        // (no seat left: it dances)
        g.state = g.seat === null ? 'dance' : 'seek'; g.t = 0
      } else if (g.state === 'seek') { if (go(g, seats[g.seat!].x, WALK, dt)) sit(g, io) }
      else if (g.state === 'grabbed') {
        // whoever had them is gone: back to the seat
        if (g.by === undefined || !alive.has(g.by)) { sit(g, io); continue }
        if (g.t < GRAB) continue
        s.guests.splice(s.guests.indexOf(g), 1); s.score.lost++
        hall.set(io.spawn(s.x + g.x, s.y - operaFloor(g.x), g.body, g.face), 0)
        hall.set(g.by, 0)
        io.sound({ kind: 'lost' })
      } else if (g.state === 'flee') { if (go(g, -200, 260, dt)) s.guests.splice(s.guests.indexOf(g), 1) }
      else if (g.state === 'maestro' && go(g, OPERA_PODIUM, 150, dt)) g.face = -1
    }
  }

  // ---------- the music ----------
  const block = (n: number, rows: number) => {
    let b = plan.get(n)
    if (!b) { const bank = operaBank(n, rows); b = { bank, thrown: thrownNotes(bank, rows), rows }; plan.set(n, b); plan.delete(n - 3) }
    return b
  }
  // what sounds between two points of the song (bars): the accompaniment of the sections back in the hall, and the
  // melody's notes nobody stole, softly, once the strings are back
  function playMusic(from: number, to: number, now: number, io: OperaIO, sections: boolean[], final = false) {
    for (let n = Math.floor(from / SCORE_BARS); n <= Math.floor(to / SCORE_BARS); n++) {
      if (n < 0) continue
      const b = final ? null : block(n, sections.filter(Boolean).length), bank = banks[b ? b.bank : 3]
      const at = (note: ScoreNote) => n * SCORE_BARS + note.start, due = (note: ScoreNote) => at(note) > from && at(note) <= to
      const play = (note: ScoreNote, voice: ScoreVoice, k: number) =>
        io.sound({ kind: 'play', voice, midi: note.midi, vel: note.vel * k, dur: note.dur * BAR_SECS, at: Math.max(0, (at(note) - now) * BAR_SECS) })
      for (const part of bank.parts) if (final || part.section < 0 || sections[part.section]) for (const note of part.notes) if (due(note)) play(note, part.voice, part.section < 0 ? 0.6 : 0.42)
      if (final) { for (const note of bank.melody) if (due(note)) play(note, 'violin', 0.75) }
      else if (sections[0]) for (const note of bank.melody) if (due(note) && !b!.thrown.includes(note)) play(note, 'violin', 0.4)
    }
  }
  // the notes that must leave now to reach her on their beat
  function throwNotes(now: number, io: OperaIO, rows: number, her: { x: number; y: number; scale: number } | null) {
    const to = now + LEAD / BAR_SECS
    for (let n = Math.max(0, Math.floor(thrownTo / SCORE_BARS)); n <= Math.floor(to / SCORE_BARS); n++) {
      for (const note of block(n, rows).thrown) {
        const at = n * SCORE_BARS + note.start
        if (at <= thrownTo || at > to || !her) continue
        // the boxes take turns, two bars each
        const k = Math.floor(at / 2) % OPERA_BOXES.length, b = OPERA_BOXES[k], secs = (at - now) * BAR_SECS
        const fx = s.x + b.x, fy = s.y - b.y, tx = her.x, ty = her.y - 70 * her.scale
        const d = Math.hypot(tx - fx, ty - fy) || 1, reach = Math.max(0, d - RING) / d
        const voice = BOX_VOICES[k], midi = voice === 'horn' ? note.midi - 12 : note.midi
        io.fire({ x: fx, y: fy, ...aimShot(fx, fy, fx + (tx - fx) * reach, fy + (ty - fy) * reach, secs), midi, color: DEGREE_COLORS[(((note.midi - 7) % 12 + 12) % 12) % DEGREE_COLORS.length], size: 13, glow: 0.9, arriveAt: io.time + secs, source: src, rule: 'travada', timbre: voice, voice })
        s.throwT[k] = 0
        io.sound({ kind: 'fire', midi, voice })
      }
    }
    thrownTo = Math.max(thrownTo, to)
  }

  // ---------- the zombies ----------
  function wave(dt: number, io: OperaIO, rows: number, rand: () => number) {
    waveIn -= dt
    const n = hall.size, most = Math.round(3 + rows * 1.5)
    if (waveIn > 0 || n >= most) return
    waveIn = (4 - rows * 0.6) * (0.8 + rand() * 0.4)
    const door = rand() < 0.4 ? 0 : 1 + Math.floor(rand() * (OPERA_DOORS.length - 1)), at = s.x + OPERA_DOORS[door]
    s.doors[door] = 1.6
    const body: HordeBody = { ...rollHordeBody(rand), wear: 'gala' }
    // a few go for the people already seated
    hall.set(io.spawn(at, s.y, body, door ? (rand() < 0.5 ? -1 : 1) : 1), seated() >= HUNT_FROM && rand() < HUNT_SHARE ? -1 : 0)
  }
  function stepStreet(dt: number, io: OperaIO, rand: () => number) {
    const r = s.x - p.square, l = r - p.street
    for (const id of street) {
      const z = io.zombies.find(q => q.id === id)
      if (!z) { street.delete(id); continue }
      if (z.x > r - 40) io.move(id, r - 40, z.y)
      // left far behind
      if (io.players.every(q => Math.abs(q.x - z.x) > 2300)) { io.remove(id, false); street.delete(id) }
    }
    if (p.street <= 0) return
    streetIn -= dt
    const her = io.players.find(q => q.x > l && q.x < r)
    if (!her || s.phase === 'finale' || s.phase === 'done' || streetIn > 0 || street.size >= STREET_MAX) return
    // out of her sight, on whichever side there is street
    const sides = [1, -1].filter(k => her.x + k * 1150 > l && her.x + k * 1150 < r)
    if (!sides.length) return
    streetIn = STREET_EVERY * (0.7 + rand() * 0.6)
    const side = sides[Math.floor(rand() * sides.length)]
    street.add(io.spawn(her.x + side * 1150, s.y, { ...rollHordeBody(rand), wear: 'gala' }, -side))
  }

  /** Every zombie in the building, whoever it was after, is a person that dances (how many there were). */
  const freeAll = (io: OperaIO) => {
    let n = 0
    for (const z of [...io.zombies]) if (hall.has(z.id) || (z.x > s.x + OPERA_HALL.l && z.x < s.x + OPERA_STAGE.r && z.y > s.y - OPERA_SIZE.h && z.y <= s.y + 40)) {
      s.guests.push({ id: nextGuest++, body: z.body, x: z.x - s.x, face: z.face, state: 'dance', t: 0, seat: null }); s.score.saved++; n++
      io.remove(z.id, false); hall.delete(z.id); street.delete(z.id)
    }
    return n
  }
  // they dance in pairs, in the aisles
  const pairUp = () => s.guests.filter(g => g.state === 'dance' || g.state === 'cured' || g.state === 'seek')
    .forEach((g, i) => { g.state = 'dance'; g.seat = null; g.t = 0; g.pair = Math.floor(i / 2); g.x = OPERA_DOORS[1 + (g.pair % 3)] + (i % 2 ? 20 : -20) + Math.floor(g.pair / 3) * 60; g.face = i % 2 ? -1 : 1 })

  const reset = (io: OperaIO) => {
    io.clear(src)
    for (const zid of hall.keys()) io.remove(zid, true)
    hall.clear(); plan = new Map()
  }

  return {
    id, source: src, state: s,
    get seats() { return seats },
    get params() { return p },
    get sections() { return fullRows() },
    place(nx: number, ny: number) { s.x = nx; s.y = ny },
    setParams(next: OperaParams) {
      if (next.seats !== p.seats) { seats = operaSeats(next.seats); s.guests = s.guests.filter(g => (g.seat ?? 0) < seats.length) }
      p = next
    },
    mine: (zid: number) => hall.has(zid) || street.has(zid),
    /** What one of its zombies goes after. */
    prey(zid: number, zx: number, playersX: readonly number[]): OperaPrey {
      if (street.has(zid)) return playersX.some(q => q < s.x - p.square) ? null : 'stay'
      const who = hall.get(zid)
      if (who === undefined || who === 0) return null
      let g = who > 0 ? s.guests.find(q => q.id === who && (q.state === 'seated' || q.state === 'grabbed')) : undefined
      if (!g) {
        const free = s.guests.filter(q => q.state === 'seated').sort((a, b) => Math.abs(s.x + a.x - zx) - Math.abs(s.x + b.x - zx))
        g = free[0]
        hall.set(zid, g ? g.id : 0)
        if (!g) return null
      }
      return { x: s.x + g.x, y: s.y - operaFloor(g.x), guest: g.id }
    },
    /** One of its zombies bit the person it was after. */
    bite(zid: number, guest: number, io: Pick<OperaIO, 'sound'>) {
      const g = s.guests.find(q => q.id === guest)
      if (!g || g.state !== 'seated') return
      g.state = 'grabbed'; g.t = 0; g.by = zid
      io.sound({ kind: 'scream' })
    },
    /** A zombie the music turned into a person: it stays in the hall (true: the Pátio has nothing else to do). */
    cured(z: OperaZombie): boolean {
      if (!hall.delete(z.id)) return false
      if (s.phase !== 'concert' && s.phase !== 'finale') return false
      s.score.saved++
      s.guests.push({ id: nextGuest++, body: z.body, x: z.x - s.x, face: z.face, state: 'cured', t: 0, seat: null })
      return true
    },
    /** The zombie beside this one a note on the beat also reaches. */
    beside(z: OperaZombie, others: readonly OperaZombie[]): number | null {
      let best: number | null = null, d = NEAR
      for (const o of others) if (o.id !== z.id && hall.has(o.id) && Math.abs(o.x - z.x) < d) { d = Math.abs(o.x - z.x); best = o.id }
      return best
    },
    step(dt: number, io: OperaIO) {
      const rand = io.rand ?? Math.random
      s.t += dt
      const inside = io.players.filter(q => q.x > s.x + OPERA_HALL.l - 60 && q.x < s.x + OPERA_SIZE.w && q.y > s.y - OPERA_SIZE.h && q.y <= s.y + 40)
      const up = inside.filter(q => q.up)
      for (const zid of [...hall.keys()]) if (!io.zombies.some(z => z.id === zid)) hall.delete(zid)
      for (const z of io.zombies) if (hall.has(z.id)) {
        const zx = Math.min(OPERA_STAGE.r - 30, Math.max(OPERA_HALL.l + 30, z.x - s.x))
        io.move(z.id, s.x + zx, s.y - operaFloor(zx))
      }
      stepStreet(dt, io, rand)
      s.doors = s.doors.map(d => Math.max(0, d - dt * 1.2)); s.throwT = s.throwT.map(t => t + dt)
      const playing = s.phase === 'overture' || s.phase === 'concert'
      s.dark += ((playing ? 1 : s.phase === 'finale' ? 0.35 : 0) - s.dark) * Math.min(1, dt * 1.6)
      s.eyes = s.eyes.map((e, i) => e + ((playing && (s.phase === 'concert' || s.t > 1.2 + i * 0.6) ? 1 : 0) - e) * Math.min(1, dt * 4))
      for (const k of [...s.sparks]) { k.t += dt; k.x += k.vx * dt; k.y += k.vy * dt; if (k.t > 2.6) s.sparks.splice(s.sparks.indexOf(k), 1) }
      stepGuests(dt, io)
      // (one that came in on the very last note, or after it)
      if ((s.phase === 'finale' || s.phase === 'done') && freeAll(io)) pairUp()

      if (s.phase === 'empty') {
        if (up.some(q => q.baton)) {
          reset(io); s.guests = []; s.score = zero(); s.run++; streak = 0; rowsBefore = 0; away = 0; waveIn = 0; sent = -1; thrownTo = -1; s.bar = -1
          enter('overture'); io.sound({ kind: 'dark' })
        }
        return
      }
      if (s.phase === 'overture' && s.t >= OVERTURE) { began = io.time + 2 * BAR_SECS; enter('concert') }
      if (s.phase === 'concert' || s.phase === 'overture') {
        // no one left standing in there: the hall empties and it begins again from nothing
        away = up.length ? 0 : away + dt
        if (away > AWAY || (inside.length > 0 && !up.length)) {
          reset(io)
          for (const g of s.guests) { g.state = 'flee'; g.seat = null; g.t = 0 }
          enter('fled'); io.sound({ kind: 'fled' })
          return
        }
      }
      if (s.phase === 'concert') {
        const sections = fullRows(), rows = sections.filter(Boolean).length
        if (rows > rowsBefore) io.sound({ kind: 'row', row: sections.lastIndexOf(true) })
        rowsBefore = rows
        s.bar = (io.time - began) / BAR_SECS
        const to = s.bar + LOOK / BAR_SECS
        if (to > sent) { playMusic(sent, to, s.bar, io, sections); sent = to }
        const mid = s.x + OPERA_HALL.l, her = up.reduce<(typeof up)[number] | null>((a, b) => (!a || Math.abs(b.x - mid - 900) < Math.abs(a.x - mid - 900) ? b : a), null)
        throwNotes(s.bar, io, rows, her)
        wave(dt, io, rows, rand)
        for (const e of io.events) {
          if (!('shot' in e) || e.shot.source !== src) continue
          if (e.kind === 'rebate') { s.score.rebated++; streak++; if (e.grade !== 'fora') s.score.perfect++; s.score.streak = Math.max(s.score.streak, streak) }
          else if (e.kind === 'miss') streak = 0
        }
        if (seated() >= seats.length) {
          io.clear(src)
          // the last notes of the night leave the stage for every side and turn whoever is still a zombie
          for (let i = 0; i < 70; i++) { const a = -Math.PI * (0.04 + 0.92 * (i / 69)), v = 420 + rand() * 520; s.sparks.push({ x: s.x + OPERA_PODIUM, y: s.y - OPERA_STAGE.h - 80, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, t: -rand() * 0.8, color: DEGREE_COLORS[i % DEGREE_COLORS.length] }) }
          freeAll(io)
          pairUp()
          for (const g of s.guests) if (g.state === 'seated') { g.state = 'stand'; g.t = 0 }
          s.guests.push({ id: nextGuest++, body: { look: 1966, child: false, wear: 'maestro' }, x: OPERA_DOORS[3], face: 1, state: 'maestro', t: 0, seat: null })
          began = io.time + 0.1; sent = -1
          enter('finale'); io.sound({ kind: 'finale' })
        }
      } else if (s.phase === 'finale') {
        // the coda's last eight bars, with the whole orchestra
        s.bar = 8 + (io.time - began) / BAR_SECS
        const to = Math.min(SCORE_BARS - 0.001, s.bar + LOOK / BAR_SECS)
        if (sent < 0) sent = 8 - 1e-3
        if (to > sent) { playMusic(sent, to, s.bar, io, [true, true, true, true], true); sent = to }
        if (s.t >= FINALE) { enter('done'); io.sound({ kind: 'done' }); away = 0 }
      } else if (s.phase === 'done') {
        away = inside.length ? 0 : away + dt
        if (away > AWAY) { for (const g of s.guests) { g.state = 'flee'; g.t = 0 } enter('fled') }
      } else if (s.phase === 'fled' && s.t >= FLEE) { s.guests = []; s.bar = -1; enter('empty') }
    },
    /** Put to rest from outside (its element is removed, the Pátio closes). */
    stop(io: Pick<OperaIO, 'clear' | 'remove'>) {
      io.clear(src)
      for (const zid of [...hall.keys(), ...street]) io.remove(zid, false)
      hall.clear(); street.clear(); s.guests = []; enter('empty')
    },
  }
}
export type Opera = ReturnType<typeof createOpera>
export const operaZombieSize = (b: HordeBody) => hordeSize(b.child)
