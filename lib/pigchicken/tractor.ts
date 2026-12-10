// The Trator com caçamba: a yellow tractor pulling a green open-top trailer. The players ride in the trailer (its
// floor is a platform that moves with it, its slatted walls keep them in until they jump over) and jump out where
// they want, like the players dropping from a bus at the start of a battle royale. An element of the layout (Modo
// editor → Veículos).
//
// Its modes: Desligado (still and quiet), Ligado (smoke from the exhaust and a little shake), Andando automático (it
// drives forward by itself, started by an event of the Pátio: the Pátio opening, the start of a match or someone
// getting into the trailer) and Dirigido (a player stood at the cab pressed Usar: she sits at the wheel and drives it
// with left and right).
//
// Pure: the params, the shape (in the element's own box, cab on the right; `flip` mirrors it), the run and its step.
// Who drives it (online: the lobby's owner, or the browser whose player sits at the wheel) is in tractor-store.ts,
// the frame in components/pigchicken/tractor-play.ts and the drawing in components/pigchicken/draw/tractor.ts.
import { msg } from '../i18n'

// ---------- params ----------

export type TractorStart = 'off' | 'idle'
// what starts the automatic drive: nothing, the Pátio opening, the start of a match (the Gerenciador de partida's
// match going "Valendo!") or a player getting into the trailer
export type TractorTrigger = 'none' | 'open' | 'match' | 'riders'
// at the end of the way: it stays on, it turns off, or it drives back to its place
export type TractorEnd = 'idle' | 'off' | 'back'
export type TractorParams = {
  start: TractorStart // how it is when the Pátio opens
  trigger: TractorTrigger
  delay: number // s between the event and the start
  speed: number // px/s, driving by itself
  distance: number // px it drives by itself; 0: up to the end of the Pátio
  end: TractorEnd
  gather: boolean // with the match: the players of the match are put in the trailer when it begins
  drive: boolean // a player may get in and drive it
  driveSpeed: number // px/s, driven
  flip: boolean // facing left (the cab on the left, it drives left)
}
export type TractorNumber = 'delay' | 'speed' | 'distance' | 'driveSpeed'
export const TRACTOR_DEFAULTS: TractorParams = { start: 'off', trigger: 'none', delay: 2, speed: 200, distance: 0, end: 'idle', gather: false, drive: true, driveSpeed: 380, flip: false }
export const TRACTOR_RANGES: Record<TractorNumber, { min: number; max: number; step: number }> = {
  delay: { min: 0, max: 30, step: 0.5 }, speed: { min: 40, max: 900, step: 10 }, distance: { min: 0, max: 20000, step: 100 }, driveSpeed: { min: 80, max: 1200, step: 10 },
}
export const TRACTOR_LABELS: Record<TractorNumber, { label: string; hint: string }> = {
  delay: { label: msg('Espera antes de andar'), hint: msg('Quantos segundos entre o evento e o trator começar a andar.') },
  speed: { label: msg('Velocidade andando sozinho'), hint: msg('A velocidade do trator no Andando automático. A galinha corre a cerca de 510.') },
  distance: { label: msg('Distância do percurso'), hint: msg('Quanto o trator anda sozinho antes de parar. No começo da barra: até o fim do Pátio.') },
  driveSpeed: { label: msg('Velocidade dirigido'), hint: msg('A velocidade máxima de quem dirige o trator.') },
}
export const TRACTOR_STARTS: Record<TractorStart, string> = { off: msg('Desligado'), idle: msg('Ligado') }
export const TRACTOR_TRIGGERS: Record<TractorTrigger, string> = {
  none: msg('Nunca'), open: msg('Ao abrir o Pátio'), match: msg('No início da partida'), riders: msg('Quando alguém sobe na caçamba'),
}
export const TRACTOR_ENDS: Record<TractorEnd, string> = { idle: msg('Para ligado'), off: msg('Para e desliga'), back: msg('Volta ao lugar') }

export const defaultTractor = (): TractorParams => ({ ...TRACTOR_DEFAULTS })
const snap = (v: number, r: { min: number; max: number; step: number }) => Math.round(Math.max(r.min, Math.min(r.max, Math.round(v / r.step) * r.step)) * 1000) / 1000
const pick = <K extends string>(v: unknown, of: Record<K, string>, fallback: K): K => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(of, v) ? (v as K) : fallback)
/** what comes from storage, the database or another player, cleaned (a missing value: the default) */
export function normalizeTractor(raw: unknown): TractorParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, out = defaultTractor()
  for (const k of Object.keys(TRACTOR_RANGES) as TractorNumber[]) { const v = r[k]; if (typeof v === 'number' && Number.isFinite(v)) out[k] = snap(v, TRACTOR_RANGES[k]) }
  out.start = pick(r.start, TRACTOR_STARTS, out.start)
  out.trigger = pick(r.trigger, TRACTOR_TRIGGERS, out.trigger)
  out.end = pick(r.end, TRACTOR_ENDS, out.end)
  for (const k of ['gather', 'drive', 'flip'] as const) if (typeof r[k] === 'boolean') out[k] = r[k] as boolean
  return out
}

// ---------- shape ----------

// the element's box (world units); its bottom is where the wheels touch the floor
export const TRACTOR_BOX = { w: 800, h: 300 } as const
// in the box, facing right: the trailer (its walls, the top of its walls, its floor), the cab and the hood
export const TRAILER = { l: 10, r: 450, wall: 12, top: 112, floor: 186, under: 208 } as const
export const CAB = { l: 490, r: 630, roof: 36, roofL: 480, roofR: 642, floor: 186 } as const
export const HOOD = { l: 600, r: 792, top: 150, bottom: 232 } as const
export const WHEELS = { trailer: [190, 290], trailerR: 44, rear: 560, rearR: 76, front: 730, frontR: 46 } as const
export const EXHAUST = { x: 668, top: 76 } as const
// where the driver's feet are (in the box)
export const DRIVER_SEAT = { x: 556, y: CAB.floor } as const

type Box = { x: number; y: number; w: number; h: number }
// a point of the box, facing right, to the world: (off) the tractor's run, `flip` mirrors it
export const tractorX = (b: Box, flip: boolean, x: number, off = 0) => b.x + off + (flip ? b.w - x : x)
// the trailer's inside (world): left and right of its floor, between the walls, and the floor's height
export function trailerInside(b: Box, flip: boolean, off = 0) {
  const a = tractorX(b, flip, TRAILER.l + TRAILER.wall, off), c = tractorX(b, flip, TRAILER.r - TRAILER.wall, off)
  return { l: Math.min(a, c), r: Math.max(a, c), floor: b.y + TRAILER.floor, top: b.y + TRAILER.top }
}
/** whether a body's feet (world) are in the trailer */
export function inTrailer(b: Box, flip: boolean, off: number, body: { x: number; y: number }) {
  const t = trailerInside(b, flip, off)
  return body.x >= t.l && body.x <= t.r && body.y >= t.top - 70 && body.y <= t.floor + 8
}
// where a player stands to get in and drive: by the cab and the hood, on the floor, on the hood or on the roof
export const TRACTOR_REACH = 40
export function atTractorCab(b: Box, flip: boolean, off: number, body: { x: number; y: number }) {
  const a = tractorX(b, flip, CAB.roofL, off), c = tractorX(b, flip, HOOD.r, off)
  return body.x >= Math.min(a, c) - TRACTOR_REACH && body.x <= Math.max(a, c) + TRACTOR_REACH && body.y >= b.y + CAB.roof - 30 && body.y <= b.y + b.h + 10
}
/** the driver's seat (world feet) and the way she faces */
export const driverSeat = (b: Box, flip: boolean, off: number) => ({ x: tractorX(b, flip, DRIVER_SEAT.x, off), y: b.y + DRIVER_SEAT.y, face: flip ? -1 : 1 })
/** where a player gets out (world feet): over the cab's roof, she lands on it */
export const cabExit = (b: Box, flip: boolean, off: number) => ({ x: tractorX(b, flip, (CAB.l + CAB.r) / 2, off), y: b.y + CAB.roof - 6 })
/** n players put in the trailer: their spots along its floor (world feet, a little over it: they drop in) */
export function trailerSpots(b: Box, flip: boolean, off: number, n: number) {
  const t = trailerInside(b, flip, off), w = t.r - t.l - 40
  return Array.from({ length: n }, (_, i) => ({ x: t.l + 20 + (w * (i + 0.5)) / Math.max(1, n), y: t.floor - 30 }))
}
// what the engine stands on, in the element's box (facing right; mirrored by `flip`): the trailer as one hard outline
// (its floor between the walls, the walls' inner faces keep the riders in, the top of each wall a ledge), the hood
// and the cab's roof as one-way floors
export function tractorColliders(flip: boolean): { trailer: { x: number; y: number; w: number; h: number; poly: [number, number][] }; floors: [number, number][][] } {
  const T = TRAILER, w = TRACTOR_BOX.w
  const u: [number, number][] = [[T.l, T.top], [T.l + T.wall, T.top], [T.l + T.wall, T.floor], [T.r - T.wall, T.floor], [T.r - T.wall, T.top], [T.r, T.top], [T.r, T.under], [T.l, T.under]]
  // (the outline in the trailer's own box, from the top of its walls)
  const poly = u.map(([x, y]) => [flip ? T.r - x : x - T.l, y - T.top] as [number, number])
  const mx = (x: number) => (flip ? w - x : x)
  const line = (a: number, b: number, y: number): [number, number][] => [[Math.min(mx(a), mx(b)), y], [Math.max(mx(a), mx(b)), y]]
  return { trailer: { x: flip ? w - T.r : T.l, y: T.top, w: T.r - T.l, h: T.under - T.top, poly }, floors: [line(HOOD.l, HOOD.r, HOOD.top), line(CAB.roofL, CAB.roofR, CAB.roof)] }
}

// ---------- the run ----------

// off: Desligado; idle: Ligado, still; auto: Andando automático; back: driving back to its place; drive: Dirigido
export type TractorMode = 'off' | 'idle' | 'auto' | 'back' | 'drive'
export const TRACTOR_MODES: readonly TractorMode[] = ['off', 'idle', 'auto', 'back', 'drive']
export type TractorRun = {
  mode: TractorMode
  off: number // px from its place in the layout, along x (world)
  vx: number // px/s
  wait: number // s until it starts driving by itself (-1: nothing pending)
  driver: string | null // who sits at the wheel (the player as the store knows her)
}
export const newTractorRun = (p: TractorParams): TractorRun => ({ mode: p.start, off: 0, vx: 0, wait: -1, driver: null })
export const tractorOn = (mode: TractorMode) => mode !== 'off'
// how far its run may take it from its place (world: the Pátio's walls)
export type TractorLimits = { min: number; max: number }
export const tractorLimits = (b: Box, left: number, right: number): TractorLimits => ({ min: Math.min(0, left - b.x), max: Math.max(0, right - (b.x + b.w)) })
/** where a drive by itself ends (its offset): the distance ahead, never past the Pátio's walls */
export function tractorGoal(p: TractorParams, lim: TractorLimits) {
  const dir = p.flip ? -1 : 1, far = dir > 0 ? lim.max : lim.min
  return p.distance > 0 ? Math.max(lim.min, Math.min(lim.max, dir * p.distance)) : far
}
// px/s² picking up speed and braking, by itself and driven
const ACCEL = 240, BRAKE = 360, DRIVE_ACCEL = 520, DRIVE_BRAKE = 760
const toward = (v: number, to: number, step: number) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step))

/** the event of its trigger happened: it turns on and drives by itself after the delay (not while someone drives it) */
export function armTractor(run: TractorRun, p: TractorParams) {
  if (run.driver) return
  if (run.mode === 'off' || run.mode === 'back') run.mode = 'idle'
  run.wait = p.delay
}
/** a player sits at the wheel: it turns on, and whatever it was doing by itself stops */
export function enterTractor(run: TractorRun, who: string) {
  run.driver = who; run.mode = 'drive'; run.wait = -1
}
/** the driver got out: it stays on where it is */
export function leaveTractor(run: TractorRun) {
  run.driver = null
  if (run.mode === 'drive') run.mode = 'idle'
}
/** whether a player may get in now */
export const canDrive = (run: TractorRun, p: TractorParams) => p.drive && !run.driver && (run.mode === 'off' || run.mode === 'idle')

/** a frame: by itself it speeds up to its speed and brakes to stop at the end of the way (then does what `end`
 * says); driven, it follows `steer` (-1 left, 1 right, 0 brakes); on or off, it comes to a stop. Never past `lim`. */
export function tractorStep(run: TractorRun, p: TractorParams, lim: TractorLimits, dt: number, steer = 0) {
  if (dt <= 0) return
  if (run.wait >= 0 && !run.driver) {
    run.wait -= dt
    if (run.wait < 0) { run.wait = -1; run.mode = 'auto' }
  }
  const goTo = (goal: number, speed: number, then: () => void) => {
    const left = goal - run.off, dir = Math.sign(left)
    const want = dir * Math.min(speed, Math.sqrt(2 * BRAKE * Math.abs(left)))
    run.vx = toward(run.vx, want, (Math.abs(want) > Math.abs(run.vx) && want * run.vx >= 0 ? ACCEL : BRAKE) * dt)
    const next = run.off + run.vx * dt
    if (Math.abs(left) < 0.5 || (dir > 0 ? next >= goal : next <= goal)) { run.off = goal; run.vx = 0; then(); return }
    run.off = next
  }
  if (run.mode === 'auto') goTo(tractorGoal(p, lim), p.speed, () => { run.mode = p.end })
  else if (run.mode === 'back') goTo(0, p.speed, () => { run.mode = 'idle' })
  else {
    const want = run.mode === 'drive' ? Math.max(-1, Math.min(1, steer)) * p.driveSpeed : 0
    run.vx = toward(run.vx, want, (want !== 0 && want * run.vx >= 0 ? DRIVE_ACCEL : DRIVE_BRAKE) * dt)
    run.off += run.vx * dt
  }
  if (run.off < lim.min) { run.off = lim.min; run.vx = Math.max(0, run.vx) }
  if (run.off > lim.max) { run.off = lim.max; run.vx = Math.min(0, run.vx) }
}

// ---------- the look of each mode ----------

/** the little shake of an engine that runs (px, up and down): none while off, a bit more moving */
export function tractorShake(mode: TractorMode, t: number, moving = false) {
  if (!tractorOn(mode)) return 0
  const a = moving ? 1.6 : 1.1
  return a * (Math.sin(t * Math.PI * 2 * 11) * 0.7 + Math.sin(t * Math.PI * 2 * 7.3 + 1.3) * 0.3)
}
/** puffs of smoke from the exhaust per second: none while off, a few on, more driving */
export const smokeRate = (mode: TractorMode, speed: number) => (!tractorOn(mode) ? 0 : 3.5 + Math.min(1, Math.abs(speed) / 300) * 7)
