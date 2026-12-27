// The weather of the open Pátio, now: what lib/pigchicken/weather.ts draws for it plus what the game calls (an
// Entidade awake, the panel's Testar). Read every frame by who draws, pushes and plays it; React only hears when
// something starts or stops (subscribeWeather).
import {
  CALM, WEATHER_DEFAULT, breezeOf, isWeatherEvent, drawnEvents, fadeOf, gustsAt, rainFxOf, rainKindOf, rainPlanes, spinAt, spinInflow, strongest, windFrom,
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
let shown = '', testing = '', cached: WeatherNow = NONE(0)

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

// ---------- the panel's Testar ----------
// Each kind has a test of its own, so many run together. Online everyone sees them (the server's "share" message,
// lib/pigchicken/net-share.ts): the owner keeps the list, the others ask it to start or stop one, and show it at once.
export const TEST_SECONDS = 40
const TEST = 'test:', ASKED = 1.5 // s in which what was just pressed here wins over the owner's list
/** started: [kind, seed, x]; stopped: [kind] */
type TestAsk = [WeatherEvent, number, number] | [WeatherEvent]
/** kind, seed, x, how long it has been on and how long it still has (s: the browsers' clocks may differ) */
type NetTest = [WeatherEvent, number, number, number, number]
export type NetWeatherMsg = { a?: TestAsk[]; l?: NetTest[] }
let role: 'local' | 'owner' | 'follower' = 'local', asks: TestAsk[] = [], said = '', tested = false
const pressed = new Map<WeatherEvent, number>()
const runningTests = () => [...called].flatMap(([id, c]) => id.startsWith(TEST) ? [c] : [])

function setTest(kind: WeatherEvent, test: { seed: number; x: number; from: number; until: number } | null) {
  if (test) called.set(TEST + kind, { kind, ...test }); else called.delete(TEST + kind)
  tested = true
  cached = NONE(0)
}
/** Starts the test of an event around x, or stops it at once if it is on. */
export function toggleWeatherTest(kind: WeatherEvent, x: number) {
  if (!world) return
  const now = weatherClock(), seed = Math.floor(Math.random() * 2 ** 31), on = !called.has(TEST + kind)
  setTest(kind, on ? { seed, x, from: now, until: now + TEST_SECONDS } : null)
  if (role === 'follower') { asks.push(on ? [kind, seed, Math.round(x)] : [kind]); pressed.set(kind, now) }
  weatherNow()
}
/** The kinds being tested, as a text that only changes when one starts or stops. */
export const weatherTests = () => testing

export function setWeatherRole(next: typeof role) { if (next !== role) { role = next; asks = []; said = ''; pressed.clear() } }
/** What to say to the others (null: nothing new). full: whole, for who just came. */
export function weatherNetOut(full: boolean): NetWeatherMsg | null {
  if (role === 'follower') return asks.length ? { a: asks.splice(0, 8) } : null
  if (role !== 'owner') return null
  const now = weatherClock(), on = runningTests().filter(c => c.until > now), key = on.map(c => c.kind + c.seed).join()
  if (key === said && !(full && tested)) return null
  said = key
  return { l: on.map(c => [c.kind, c.seed, Math.round(c.x ?? 0), now - c.from, c.until - now]) }
}
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const place = (x: number) => Math.max(-1e6, Math.min(1e6, x))
export function receiveWeatherNet(raw: unknown, fromOwner: boolean) {
  const m = raw as { a?: unknown; l?: unknown } | null, now = weatherClock()
  if (!m || typeof m !== 'object' || !world) return
  if (role === 'owner' && Array.isArray(m.a)) for (const e of m.a.slice(0, 8)) {
    if (!Array.isArray(e) || !isWeatherEvent(e[0])) continue
    if (e.length === 1) setTest(e[0], null)
    else if (num(e[1]) && num(e[2])) setTest(e[0], { seed: e[1], x: place(e[2]), from: now, until: now + TEST_SECONDS })
  }
  if (role !== 'follower' || !fromOwner || !Array.isArray(m.l)) return
  const own = (kind: WeatherEvent) => now - (pressed.get(kind) ?? -Infinity) < ASKED, on = new Set<WeatherEvent>()
  for (const e of m.l.slice(0, 8)) {
    if (!Array.isArray(e) || !isWeatherEvent(e[0]) || !e.slice(1, 5).every(num) || e.length < 5) continue
    on.add(e[0])
    if (own(e[0]) || called.get(TEST + e[0])?.seed === e[1]) continue
    const clip = (s: number) => Math.max(0, Math.min(TEST_SECONDS, s))
    setTest(e[0], { seed: e[1], x: place(e[2]), from: now - clip(e[3]), until: now + clip(e[4]) })
  }
  for (const c of runningTests()) if (!on.has(c.kind) && !own(c.kind)) setTest(c.kind, null)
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
  const tests = runningTests().map(c => c.kind).join()
  if (next === shown && tests === testing) return
  shown = next; testing = tests
  listeners.forEach(fn => fn())
}
/** What is on now, as a short text that only changes when something starts or stops ('' for nothing). */
export const weatherShown = () => shown
export function subscribeWeather(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } }
