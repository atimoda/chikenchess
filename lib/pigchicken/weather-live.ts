// The weather of the open Pátio, now: what lib/pigchicken/weather.ts draws for it plus what the game calls (an
// Entidade awake, the panel's Testar). Read every frame by who draws, pushes and plays it; React only hears when
// something starts or stops (subscribeWeather).
import {
  CALM, WEATHER_DEFAULT, breezeOf, drawnEvents, fadeOf, gustsAt, rainFxOf, rainKindOf, rainPlanes, spinAt, spinInflow, strongest, windFrom,
  type ActiveEvent, type Gust, type RainFx, type RainKind, type Spin, type WeatherEvent, type WeatherParams, type Wind,
} from './weather'

export type Rain = { kind: RainKind; planes: number[]; level: number; heavy: number; seed: number; fx: RainFx }
export type WeatherNow = {
  now: number; p: WeatherParams; seed: number; worldW: number
  rain: Rain | null; gusts: Gust[]; breeze: number; spin: Spin | null
  gloom: number // how dark the storm makes it (0 to 1)
  storm: number // how much lightning there is (0 to 1)
}
const NONE = (now: number): WeatherNow => ({ now, p: WEATHER_DEFAULT, seed: 0, worldW: 0, rain: null, gusts: [], breeze: 0, spin: null, gloom: 0, storm: 0 })

let world: { p: WeatherParams; seed: number; worldW: number } | null = null
// what the game called: from, until (s; Infinity while its cause lasts)
const called = new Map<string, { kind: WeatherEvent; from: number; until: number; seed: number; x?: number }>()
const LEAVE = 12 // s a called event takes to go once its cause is over
const listeners = new Set<() => void>()
let shown = '', cached: WeatherNow = NONE(0)

export const weatherClock = () => Date.now() / 1000

/** The Pátio open (null: none, everything stops). */
export function setWeatherWorld(next: { params: WeatherParams | undefined; seed: number; worldW: number } | null) {
  if (!next || (world && world.seed !== next.seed)) called.clear()
  world = next && { p: next.params ?? WEATHER_DEFAULT, seed: next.seed, worldW: next.worldW }
  cached = NONE(0)
  weatherNow()
}
/** Calls an event (kind) for a cause (id), for `seconds` or until it is called off (kind null). x: where from. */
export function callWeather(id: string, kind: WeatherEvent | null, o: { seconds?: number; x?: number } = {}) {
  const now = weatherClock(), was = called.get(id)
  if (!kind) { if (was && was.until === Infinity) was.until = now + LEAVE; return }
  if (was && was.kind === kind && was.until === Infinity && !o.seconds) return
  called.set(id, { kind, from: now, until: o.seconds ? now + o.seconds : Infinity, seed: Math.floor(Math.random() * 2 ** 31), ...(o.x === undefined ? {} : { x: o.x }) })
}

/** The weather right now (worked out once per frame). */
export function weatherNow(): WeatherNow {
  const now = weatherClock()
  if (!world) { cached = NONE(now); tell(''); return cached }
  if (now - cached.now < 0.004 && cached.p === world.p && cached.worldW) return cached
  const { p, seed, worldW } = world
  const events: ActiveEvent[] = drawnEvents(p, seed, now)
  called.forEach((c, id) => {
    if (now >= c.until) { called.delete(id); return }
    // an event with no end yet is always far from it
    events.push({ kind: c.kind, t: now - c.from, left: c.until === Infinity ? 600 : c.until - now, power: 1, seed: c.seed, x: c.x })
  })
  const out: WeatherNow = { ...NONE(now), p, seed, worldW }
  for (const e of strongest(events)) {
    const level = fadeOf(e)
    if (e.kind === 'rain' || e.kind === 'storm') {
      const heavy = e.kind === 'storm' ? 1 : 0, planes = rainPlanes(e.t, e.left, p.advance)
      const all = planes.reduce((a, b) => a + b, 0) / planes.length
      if (out.rain && out.rain.heavy * 2 + out.rain.level > heavy * 2 + all) continue
      const kind = rainKindOf(p, e.seed)
      out.rain = { kind, planes, level: all, heavy, seed: e.seed, fx: rainFxOf(p, kind) }
      out.gloom = Math.max(out.gloom, all * (heavy ? 1 : 0.35)); if (heavy) out.storm = Math.max(out.storm, all)
    } else if (e.kind === 'gale') { out.gusts.push(...gustsAt(p, e, now, worldW)); out.breeze += breezeOf(p, e) }
    else {
      const s = spinAt(p, e, now, worldW)
      if (!out.spin || s.level > out.spin.level) out.spin = s
      out.gloom = Math.max(out.gloom, 0.8 * level); out.storm = Math.max(out.storm, level)
    }
  }
  cached = out
  tell(`${out.rain ? out.rain.kind : ''}|${out.gusts.length || out.breeze ? 1 : 0}|${out.spin ? 1 : 0}`)
  return out
}
/** The wind at a point of the world: gusts, breeze and the hurricane's pull. */
export function windAt(w: WeatherNow, x: number, y: number): Wind {
  if (!w.gusts.length && !w.breeze && !w.spin) return CALM
  const v = windFrom(w.gusts, w.breeze, x, y)
  return w.spin ? { x: v.x + spinInflow(w.spin, x, y), y: v.y } : v
}

function tell(next: string) {
  if (next === '||' || next === '|0|0') next = ''
  if (next === shown) return
  shown = next
  listeners.forEach(fn => fn())
}
/** What is on now, as a short text that only changes when something starts or stops ('' for nothing). */
export const weatherShown = () => shown
export function subscribeWeather(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }
