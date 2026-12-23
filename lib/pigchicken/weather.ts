// Tempo e clima (Configurações do Pátio → Tempo e clima), saved with each Pátio in `settings.weather`: the day that
// runs, the natural events drawn from time to time (rain, heavy rain, gale, hurricane), the lightning in them, the
// kinds of rain, the gusts and how hard they push each thing. Pure: everything here is a function of the Pátio's
// parameters, a seed (its id) and the clock (s since 1970), so every browser of an online Pátio sees the same
// weather with nothing sent. Applied by lib/pigchicken/weather-live.ts and components/pigchicken/weather-play.ts;
// drawn by components/pigchicken/weather-layers.tsx and draw/weather.ts; heard by weather-audio.ts.
import { msg } from '../i18n'
import { SCENE_W, WORLD_GROUND_Y } from './world'

// ---------- parameters ----------
export type WeatherEvent = 'rain' | 'storm' | 'gale' | 'hurricane'
export const WEATHER_EVENTS: { id: WeatherEvent; label: string; hint: string }[] = [
  { id: 'rain', label: msg('Chuva'), hint: msg('Chega camada por camada, do fundo do cenário até a frente, e abafa o som do jogo.') },
  { id: 'storm', label: msg('Chuva torrencial'), hint: msg('Chuva forte, com o céu mais escuro e raios (se ligados).') },
  { id: 'gale', label: msg('Vendaval'), hint: msg('Rajadas de vento, em geral de lado, que empurram projéteis, notas e bonecos.') },
  { id: 'hurricane', label: msg('Furacão'), hint: msg('Um funil que anda pelo Pátio e faz bonecos e projéteis girarem em torno do eixo.') },
]
/** What an Entidade awake brings unless its Fogueira says otherwise. */
export const BOSS_WEATHER: WeatherEvent = 'rain'
export const isWeatherEvent = (v: unknown): v is WeatherEvent => WEATHER_EVENTS.some(e => e.id === v)

export type RainKind = 'water' | 'acid' | 'notes' | 'hail' | 'eggs'
export type RainChoice = RainKind | 'random'
export const RAIN_KINDS: RainKind[] = ['water', 'acid', 'notes', 'hail', 'eggs']
export const RAIN_LABELS: Record<RainChoice, string> = {
  water: msg('Água'), acid: msg('Ácida'), notes: msg('De notas'), hail: msg('Granizo'), eggs: msg('De ovos'), random: msg('Sorteada'),
}

// what the rain does to the whole game's sound (0 to 100 each)
export type RainFx = { muffle: number; echo: number; reverb: number; drive: number; wobble: number }
export type RainFxId = 'muffled' | 'underwater' | 'corroded' | 'cathedral' | 'icy' | 'clean'
export const RAIN_FX: Record<RainFxId, { label: string; fx: RainFx }> = {
  muffled: { label: msg('Abafado'), fx: { muffle: 45, echo: 0, reverb: 15, drive: 0, wobble: 0 } },
  underwater: { label: msg('Debaixo d’água'), fx: { muffle: 72, echo: 10, reverb: 35, drive: 0, wobble: 60 } },
  corroded: { label: msg('Corroído'), fx: { muffle: 25, echo: 15, reverb: 10, drive: 55, wobble: 30 } },
  cathedral: { label: msg('Catedral'), fx: { muffle: 18, echo: 25, reverb: 80, drive: 0, wobble: 0 } },
  icy: { label: msg('Gelado'), fx: { muffle: 8, echo: 45, reverb: 40, drive: 0, wobble: 12 } },
  clean: { label: msg('Sem efeito'), fx: { muffle: 0, echo: 0, reverb: 0, drive: 0, wobble: 0 } },
}
/** The effect each kind of rain comes with (choosing a kind in the panel puts it on). */
export const KIND_FX: Record<RainKind, RainFxId> = { water: 'muffled', acid: 'corroded', notes: 'cathedral', hail: 'icy', eggs: 'underwater' }
export const fxIdOf = (fx: RainFx): RainFxId | null =>
  (Object.keys(RAIN_FX) as RainFxId[]).find(id => (Object.keys(RAIN_FX[id].fx) as (keyof RainFx)[]).every(k => RAIN_FX[id].fx[k] === fx[k])) ?? null

type Flags = { clock: boolean; bolts: boolean } & Record<WeatherEvent, boolean>
type Numbers = {
  day: number
  rainChance: number; stormChance: number; galeChance: number; hurricaneChance: number
  every: number; lasts: number; random: number
  amount: number; fall: number; advance: number; angle: number; angleRandom: number; angleWind: number; rainDamage: number; volume: number
  gust: number; gustEvery: number; gustLasts: number
  pushNotes: number; pushAliens: number; pushShots: number; pushBodies: number
  spinForce: number; spinRadius: number; spinSpeed: number
  boltRate: number; boltHit: number; boltDamage: number
} & RainFx
export type WeatherParams = Flags & Numbers & { kind: RainChoice }

type Range = { min: number; max: number; step: number }
const pct: Range = { min: 0, max: 100, step: 1 }
export const WEATHER_RANGE: Record<keyof Numbers, Range> = {
  day: { min: 1, max: 120, step: 1 },
  rainChance: pct, stormChance: pct, galeChance: pct, hurricaneChance: pct,
  every: { min: 1, max: 60, step: 1 }, lasts: { min: 10, max: 600, step: 5 }, random: pct,
  amount: { min: 10, max: 200, step: 5 }, fall: { min: 20, max: 300, step: 5 }, advance: { min: 0, max: 30, step: 0.5 },
  angle: { min: -60, max: 60, step: 1 }, angleRandom: pct, angleWind: { min: 0, max: 200, step: 5 },
  rainDamage: { min: 0, max: 20, step: 1 }, volume: { min: 0, max: 200, step: 5 },
  muffle: pct, echo: pct, reverb: pct, drive: pct, wobble: pct,
  gust: { min: 10, max: 200, step: 5 }, gustEvery: { min: 1, max: 20, step: 0.5 }, gustLasts: { min: 1, max: 12, step: 0.5 },
  pushNotes: { min: 0, max: 300, step: 5 }, pushAliens: { min: 0, max: 300, step: 5 }, pushShots: { min: 0, max: 300, step: 5 }, pushBodies: { min: 0, max: 300, step: 5 },
  spinForce: { min: 20, max: 200, step: 5 }, spinRadius: { min: 100, max: 800, step: 10 }, spinSpeed: { min: 0, max: 300, step: 5 },
  boltRate: { min: 1, max: 60, step: 1 }, boltHit: pct, boltDamage: { min: 0, max: 200, step: 5 },
}
export const WEATHER_DEFAULT: WeatherParams = {
  clock: false, day: 15,
  rain: false, storm: false, gale: false, hurricane: false, bolts: true,
  rainChance: 40, stormChance: 20, galeChance: 25, hurricaneChance: 5,
  every: 4, lasts: 75, random: 50,
  kind: 'water', amount: 100, fall: 100, advance: 4, angle: 8, angleRandom: 30, angleWind: 100, rainDamage: 2, volume: 100,
  ...RAIN_FX.muffled.fx,
  gust: 100, gustEvery: 4, gustLasts: 4, pushNotes: 100, pushAliens: 100, pushShots: 100, pushBodies: 100,
  spinForce: 100, spinRadius: 320, spinSpeed: 100,
  boltRate: 10, boltHit: 3, boltDamage: 35,
}
const FLAGS: (keyof Flags)[] = ['clock', 'rain', 'storm', 'gale', 'hurricane', 'bolts']
const NUMBERS = Object.keys(WEATHER_RANGE) as (keyof Numbers)[]
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** What was saved, cleaned; undefined when it is all at the default (nothing to keep). */
export function normalizeWeather(raw: unknown): WeatherParams | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>, out = { ...WEATHER_DEFAULT }
  for (const k of FLAGS) if (typeof r[k] === 'boolean') out[k] = r[k]
  for (const k of NUMBERS) {
    const v = r[k], g = WEATHER_RANGE[k]
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.round(clamp(v, g.min, g.max) * 100) / 100
  }
  if (r.kind === 'random' || RAIN_KINDS.includes(r.kind as RainKind)) out.kind = r.kind as RainChoice
  return (Object.keys(out) as (keyof WeatherParams)[]).every(k => out[k] === WEATHER_DEFAULT[k]) ? undefined : out
}

// ---------- draws ----------
/** A number from 0 to 1 that depends only on what is passed (whole numbers). */
export function roll(...n: number[]) {
  let h = 2166136261
  for (const v of n) { h ^= v | 0; h = Math.imul(h, 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15 }
  h = Math.imul(h ^ (h >>> 16), 2246822507); h ^= h >>> 13
  return (h >>> 0) / 4294967296
}
/** The seed of a Pátio: from its id. */
export function weatherSeed(id: string) {
  let h = 5381
  for (let i = 0; i < id.length; i++) h = (Math.imul(h, 33) ^ id.charCodeAt(i)) | 0
  return h
}

// ---------- the day ----------
/** The hour (0 to 24) of a day of `minutes`, at `now` (s). */
export const dayHour = (now: number, minutes: number) => ((now / (Math.max(1, minutes) * 60)) % 1) * 24
/** How far apart the hours shown are (h): the scenery is painted again about every `gap` s, or more often in a short
 *  day, so the light never jumps more than half an hour. */
export const hourStep = (minutes: number, gap: number) => Math.min(0.5, Math.max(0.1, 24 * gap / (Math.max(1, minutes) * 60)))

// ---------- the events ----------
// t: s since it began; left: s until it ends; power: its strength (1 the usual); x: where a hurricane was called
export type ActiveEvent = { kind: WeatherEvent; t: number; left: number; power: number; seed: number; x?: number }
const EVENT_IDS = WEATHER_EVENTS.map(e => e.id)
/** The events this Pátio draws at `now`: one draw per stretch of `every` minutes, each kind by its own chance. When
 *  both rains (or both winds) are drawn, only the stronger comes. Aleatoriedade varies start, length and strength. */
export function drawnEvents(p: WeatherParams, seed: number, now: number): ActiveEvent[] {
  if (!EVENT_IDS.some(k => p[k])) return []
  const span = p.every * 60, slot = Math.floor(now / span), at = now - slot * span, wild = p.random / 100
  const out: ActiveEvent[] = []
  for (let i = 0; i < EVENT_IDS.length; i++) {
    const kind = EVENT_IDS[i]
    if (!p[kind] || roll(seed, slot, i, 1) * 100 >= p[`${kind}Chance`]) continue
    const length = clamp(p.lasts * (1 + (roll(seed, slot, i, 2) - 0.5) * 1.4 * wild), 5, span * 0.95)
    const start = (span - length) * roll(seed, slot, i, 3) * wild
    if (at < start || at >= start + length) continue
    out.push({ kind, t: at - start, left: start + length - at, power: 1 - 0.5 * wild * roll(seed, slot, i, 4), seed: Math.floor(roll(seed, slot, i, 5) * 2 ** 31) })
  }
  return strongest(out)
}
const RIVAL: Record<WeatherEvent, WeatherEvent | null> = { rain: 'storm', storm: null, gale: 'hurricane', hurricane: null }
export const strongest = (list: ActiveEvent[]) => list.filter(e => !list.some(o => o.kind === RIVAL[e.kind]))

// ---------- the rain's layers ----------
/** The planes the rain falls in, from the farthest (behind every mountain) to the one before the screen: how deep
 *  each is in the parallax. */
export const RAIN_PLANES = [0.95, 0.7, 0.42, 0.1, 0] as const
/** How much it rains in each plane (0 to 1): they start one after the other from the back, `advance` s apart, and
 *  when it stops they leave from the front. */
export function rainPlanes(t: number, left: number, advance: number): number[] {
  const n = RAIN_PLANES.length, gap = Math.min(advance, (t + left) * 0.4 / n), fade = Math.max(1, gap)
  return RAIN_PLANES.map((_, i) => clamp(Math.min((t - i * gap) / fade, (left - i * gap) / fade), 0, 1))
}
// the kinds a drawn rain may be (the eggs only fall when chosen)
const DRAWN_KINDS: RainKind[] = ['water', 'acid', 'notes', 'hail']
/** The kind of rain of an event. */
export const rainKindOf = (p: WeatherParams, seed: number): RainKind => p.kind === 'random' ? DRAWN_KINDS[Math.floor(roll(seed, 71) * DRAWN_KINDS.length)] : p.kind
/** What it does to the game's sound: the panel's sliders, or a drawn rain's own effect. */
export const rainFxOf = (p: WeatherParams, kind: RainKind): RainFx => p.kind === 'random' ? RAIN_FX[KIND_FX[kind]].fx : { muffle: p.muffle, echo: p.echo, reverb: p.reverb, drive: p.drive, wobble: p.wobble }
/** The rain's angle from straight down (radians, positive to the right): the chosen one, what the draw adds (it
 *  wanders slowly) and the wind at that point (px/s). */
export function rainAngle(p: WeatherParams, seed: number, now: number, windX: number) {
  const wild = p.angleRandom / 100
  const drift = ((roll(seed, 81) - 0.5) * 1.4 + 0.3 * Math.sin(now * 0.11 + roll(seed, 82) * 6.283)) * 45 * wild
  const wind = Math.atan(windX / 700) * 180 / Math.PI * p.angleWind / 100
  return clamp(p.angle + drift + wind, -75, 75) * Math.PI / 180
}

// ---------- the wind ----------
export type Wind = { x: number; y: number }
export const CALM: Wind = { x: 0, y: 0 }
// a gust: a patch of moving air, strongest in its middle. x, y: its middle; rx, ry: its size; vx, vy: the wind there
// (px/s); level: how much of it blows now (0 to 1); seed: its look
export type Gust = { x: number; y: number; rx: number; ry: number; vx: number; vy: number; level: number; seed: number }
export const GUST_SPEED = 760 // px/s in the middle of a gust at full strength
const GUST_CELL = 2600
/** The gusts blowing at `now` in a world this wide. dir: the gale's usual side. */
export function gustsAt(p: WeatherParams, e: ActiveEvent, now: number, worldW: number): Gust[] {
  const wild = p.random / 100, level = fadeOf(e), out: Gust[] = []
  if (level <= 0) return out
  const usual = roll(e.seed, 11) < 0.5 ? -1 : 1, cells = Math.max(1, Math.ceil(worldW / GUST_CELL))
  const first = Math.floor(now / p.gustEvery), back = Math.ceil(p.gustLasts * 1.5 / p.gustEvery) + 1
  for (let k = first - back; k <= first; k++) for (let c = 0; c < cells; c++) {
    const r = (i: number) => roll(e.seed, k, c, i)
    const t = now - (k + r(1) * 0.9 * wild) * p.gustEvery, life = p.gustLasts * (1 + (r(2) - 0.5) * wild)
    if (t < 0 || t >= life) continue
    const force = p.gust / 100 * e.power * (1 - 0.65 * wild * r(3)), dir = r(4) < 0.35 * wild ? -usual : usual
    const speed = GUST_SPEED * force, tilt = (r(5) - 0.5) * 0.7 * wild, k01 = t / life
    // it crosses its stretch of the world, swaying up and down on the way
    out.push({
      x: (c + r(6)) * GUST_CELL + dir * speed * 0.8 * (t - life / 2), y: WORLD_GROUND_Y - 90 - r(7) * 620 + Math.sin(t * 1.7 + r(8) * 6.283) * 70 * wild,
      rx: 460 + r(9) * 420, ry: 200 + r(10) * 200, vx: dir * speed * Math.cos(tilt), vy: speed * Math.sin(tilt),
      level: level * Math.sin(Math.PI * k01) ** 0.7, seed: Math.floor(r(12) * 1e6),
    })
  }
  return out
}
/** How much of an event is on (it swells at first and dies down at the end). */
export const fadeOf = (e: ActiveEvent) => { const f = Math.min(5, (e.t + e.left) / 4); return clamp(Math.min(e.t / f, e.left / f), 0, 1) }
/** The steady breeze under the gusts of a gale, or that a hurricane leaves around. */
export const breezeOf = (p: WeatherParams, e: ActiveEvent) => (roll(e.seed, 11) < 0.5 ? -1 : 1) * GUST_SPEED * 0.14 * p.gust / 100 * e.power * fadeOf(e)
/** The wind at a point: the breeze and every gust there, each fading from its middle. */
export function windFrom(gusts: readonly Gust[], breeze: number, x: number, y: number): Wind {
  let wx = breeze, wy = 0
  for (const g of gusts) {
    const dx = (x - g.x) / g.rx, dy = (y - g.y) / g.ry, d = dx * dx + dy * dy
    if (d > 5) continue
    const k = Math.exp(-d) * g.level
    wx += g.vx * k; wy += g.vy * k
  }
  return { x: wx, y: wy }
}
// how fast each thing takes the wind's speed (per s), from the heaviest to the lightest: a rocket or a grenade, a
// thrown item, a bullet, a boneco's body, an alien's note and an instrument's note
export const WIND_GRIP = { heavy: 0.18, thrown: 0.3, bullet: 0.45, alienNote: 1.3, note: 2.6 } as const
/** Pushes something that flies: its speed along the wind goes toward the wind's, never past it. */
export function blow(b: { vx: number; vy: number }, wind: Wind, grip: number, dt: number) {
  const speed = Math.hypot(wind.x, wind.y)
  if (speed < 1 || grip <= 0) return
  const ux = wind.x / speed, uy = wind.y / speed, along = b.vx * ux + b.vy * uy
  if (along >= speed) return
  const dv = (speed - along) * (1 - Math.exp(-grip * dt))
  b.vx += ux * dv; b.vy += uy * dv
}

// ---------- the hurricane ----------
// x: its axis; r: its radius at the top; h: how tall; w: how fast it turns (radians/s); level: 0 to 1
export type Spin = { x: number; r: number; h: number; w: number; level: number; force: number }
/** The hurricane at `now`: it wanders over the world, or around where it was called (e.x). */
export function spinAt(p: WeatherParams, e: ActiveEvent, now: number, worldW: number): Spin {
  const reach = e.x === undefined ? Math.max(200, worldW / 2 - 500) : 700, mid = e.x ?? worldW / 2
  const w = 170 * p.spinSpeed / 100 / reach, ph = e.x === undefined ? roll(e.seed, 21) * 6.283 + now * w : e.t * w
  const x = clamp(mid + reach * (0.8 * Math.sin(ph) + 0.2 * Math.sin(ph * 2.3)), 200, Math.max(200, worldW - 200))
  const force = p.spinForce / 100 * (0.6 + 0.4 * e.power)
  return { x, r: p.spinRadius, h: 640 + p.spinRadius, w: 4.2 * force, level: fadeOf(e), force }
}
/** Its radius at a height: narrow at the foot, open at the top. */
export const spinRadiusAt = (s: Spin, y: number) => s.r * (0.3 + 0.7 * clamp((WORLD_GROUND_Y - y) / s.h, 0, 1) ** 0.8) * (0.4 + 0.6 * s.level)

export type SpinPull = { vx: number; vy: number; flung?: boolean }
const HOLD = 2.6, FREE = 1.8
/** Keeps what the hurricane caught: each thing goes round the axis and up, and after a while is flung out (then it is
 *  left alone for a moment). `step` gives the speed the hurricane wants for it, or null out of its reach. */
export function createSpinner() {
  const caught = new WeakMap<object, { a: number; r: number; t: number; hold: number; free: number }>()
  return {
    step(key: object, x: number, y: number, s: Spin | null, dt: number): SpinPull | null {
      if (!s || s.level < 0.15) { caught.delete(key); return null }
      const radius = spinRadiusAt(s, y), dx = x - s.x
      let c = caught.get(key)
      if (c && c.free > 0) { c.free -= dt; if (c.free <= 0) caught.delete(key); return null }
      if (!c) {
        if (Math.abs(dx) > radius || y < WORLD_GROUND_Y - s.h * 1.15) return null
        const k = clamp(dx / Math.max(1, radius), -1, 1)
        caught.set(key, c = { a: Math.acos(k), r: 1, t: 0, hold: HOLD * (0.7 + Math.random() * 0.8), free: 0 })
      }
      c.t += dt; c.a += s.w * dt
      if (c.t > c.hold) {
        c.free = FREE
        const side = -Math.sin(c.a) >= 0 ? 1 : -1
        return { vx: side * 820 * s.force, vy: -420 * s.force, flung: true }
      }
      const tx = s.x + Math.cos(c.a) * radius * 0.85
      const ty = WORLD_GROUND_Y - s.h * (0.3 + 0.35 * Math.min(1, c.t / 1.5) + 0.12 * Math.sin(c.a * 0.6))
      return { vx: clamp((tx - x) * 9, -1500, 1500), vy: clamp((ty - y) * 2.4, -620, 420) }
    },
  }
}
/** Around the funnel, the air pulls toward it: the wind it adds at a point outside. */
export function spinInflow(s: Spin | null, x: number, y: number): number {
  if (!s || y < WORLD_GROUND_Y - s.h * 1.3) return 0
  const dx = s.x - x, d = Math.abs(dx), r = spinRadiusAt(s, y)
  if (d <= r * 0.5 || d > r + s.r * 1.8) return 0
  return Math.sign(dx) * 460 * s.force * s.level * (1 - (d - r * 0.5) / (r * 0.5 + s.r * 1.8))
}

// ---------- the lightning ----------
// one of the second `slot`: x where it falls, hit: it goes for the boneco nearest to there
export type Strike = { slot: number; at: number; x: number; hit: boolean; seed: number }
/** The strike of a second of the clock, if there is one. */
export function strikeOf(p: WeatherParams, seed: number, slot: number, worldW: number): Strike | null {
  if (!p.bolts || roll(seed, slot, 31) >= p.boltRate / 60) return null
  return { slot, at: slot + roll(seed, slot, 32) * 0.9, x: 150 + roll(seed, slot, 33) * (worldW - 300), hit: roll(seed, slot, 34) * 100 < p.boltHit, seed: Math.floor(roll(seed, slot, 35) * 1000) }
}
/** The one of `list` a strike falls on: the nearest to where it was going. */
export const strikeTarget = <T extends { x: number }>(s: Strike, list: readonly T[]): T | null =>
  list.reduce<T | null>((best, o) => (!best || Math.abs(o.x - s.x) < Math.abs(best.x - s.x) ? o : best), null)

/** Whether something solid covers a boneco (its head at y): no rain nor lightning gets there. */
export const sheltered = (boxes: readonly { l: number; t: number; r: number; b: number; solid?: boolean }[], x: number, y: number) =>
  boxes.some(b => b.solid !== false && x >= b.l && x <= b.r && b.b <= y + 12)

// ---------- the rain of eggs ----------
export type EggDrop = { id: number; at: number; x: number; gold: boolean; seed: number }
export const EGG_TOP = WORLD_GROUND_Y - 1500, EGG_SPEED = 620, EGG_GOLD = 0.004, EGG_BEAT = 0.5
/** The eggs that start to fall in the beat `slot` (EGG_BEAT s each): about one per scene, one in 250 golden. */
export function eggsOf(seed: number, slot: number, worldW: number, amount: number): EggDrop[] {
  const out: EggDrop[] = []
  for (let c = 0; c < Math.ceil(worldW / SCENE_W); c++) {
    if (roll(seed, slot, c, 41) >= Math.min(1, amount * 0.6)) continue
    out.push({ id: slot * 64 + c, at: (slot + roll(seed, slot, c, 42)) * EGG_BEAT, x: Math.min(worldW - 60, Math.max(60, (c + roll(seed, slot, c, 43)) * SCENE_W)), gold: roll(seed, slot, c, 44) < EGG_GOLD, seed: Math.floor(roll(seed, slot, c, 45) * 1000) })
  }
  return out
}
