// The noises of the soundtracks, made by hand sample by sample: things that are struck, poured, torn, wet or on fire.
// Every one of them is the same each time for the same seed. Whoever has a throat is in ./voices.ts.
import { Filter, RATE, clamp, dice, mix, valueAt, type Points } from './desk'
import { once, ringing, type Voices } from './orchestra'

export const samples = (seconds: number) => new Float32Array(Math.max(1, Math.ceil(seconds * RATE)))
/** Adds `b` over `a`, from the second `at` of it. */
export function over(a: Float32Array, b: Float32Array, at = 0, gain = 1) { const from = Math.round(at * RATE); for (let i = Math.max(0, -from); i < b.length && from + i < a.length; i++) a[from + i] += b[i] * gain; return a }
/** The loudest instant becomes `top`; both ends are closed. */
export function finish(a: Float32Array, top = 1, close = .004) {
  let most = 0
  for (const v of a) most = Math.max(most, Math.abs(v))
  const k = most ? top / most : 1, n = Math.min(Math.round(close * RATE), a.length >> 1)
  for (let i = 0; i < a.length; i++) a[i] *= k * Math.min(1, (i + 1) / 12, (a.length - i) / n)
  return a
}
export const white = (seed: number) => { const c = dice(seed); return () => c() * 2 - 1 }
/** Noise whose lows are stronger, as wind, rain and rivers have it. */
function pink(seed: number) { const w = white(seed); let a = 0, b = 0, c = 0; return () => { const v = w(); a = .99765 * a + v * .099046; b = .963 * b + v * .2965164; c = .57 * c + v * 1.0526913; return (a + b + c + v * .1848) * .22 } }
/** A knot of noise: how it is filtered may move, and `shape` is its level along its own seconds. */
export function gust(seconds: number, shape: (t: number) => number, f: number | ((t: number) => number), { type = 'band' as 'band' | 'low' | 'high', q = .8, seed = 1, soft = false } = {}) {
  const out = samples(seconds), n = soft ? pink(seed) : white(seed), filter = new Filter(type, typeof f === 'number' ? f : f(0), q)
  for (let i = 0; i < out.length; i++) { const t = i / RATE; if (typeof f !== 'number' && i % 24 === 0) filter.set(f(t)); out[i] = filter.next(n()) * shape(t) }
  return out
}
/** Rises in `a` seconds and falls to a third each `b`. */
export const blow = (a: number, b: number) => (t: number) => t < a ? t / a : Math.exp(-(t - a) / b)
/** A bubble: a small round tone that slides up as it closes. */
export function bubble(f: number, fall: number, rise = .6) { const out = samples(fall * 6); let turn = 0; for (let i = 0; i < out.length; i++) { const t = i / RATE; turn += 2 * Math.PI * f * (1 + rise * t / fall * .5) / RATE; out[i] = Math.sin(turn) * Math.exp(-t / fall) * Math.min(1, t / .0008) } return out }
/** A tone that slides from one pitch to another, falling to a third each `fall`. */
export function slide(from: number, to: number, seconds: number, fall: number, { attack = .003, wave = 0 } = {}) {
  const out = samples(seconds); let turn = 0
  for (let i = 0; i < out.length; i++) { const t = i / RATE, k = t / seconds; turn += 2 * Math.PI * from * (to / from) ** k / RATE; const s = Math.sin(turn); out[i] = (wave ? Math.tanh(s * (1 + wave * 4)) : s) * Math.min(1, t / attack) * Math.exp(-t / fall) }
  return out
}
/** A blow: what rings, the slap of the surfaces and the weight behind it. */
export function hit(voices: Voices, { seconds = .5, slap = .4, bright = 4000, dull = .006, weight = 0, deep = 90, seed = 1 } = {}) {
  const out = samples(seconds), chance = dice(seed)
  over(out, ringing(seconds, voices.map(([f, a, d]) => [f * (.985 + chance() * .03), a * (.7 + chance() * .6), d * (.85 + chance() * .3)] as const), { seed }))
  if (slap) over(out, gust(Math.min(seconds, dull * 9), blow(.0005, dull), bright, { q: .5, seed: seed + 9 }), 0, slap)
  if (weight) over(out, slide(deep * 1.7, deep * .75, Math.min(seconds, .4), .055, { attack: .001 }), 0, weight)
  return finish(out)
}

// ---------- things ----------
const WOOD: Voices = [[212, .7, .03], [415, 1, .022], [742, .6, .016], [1130, .4, .011], [1720, .24, .007], [2640, .1, .004]]
const CRATE: Voices = [[96, .9, .05], [168, 1, .04], [283, .7, .032], [455, .5, .022], [810, .3, .013], [1390, .14, .008]]
const STEEL: Voices = [[1180, .6, .05], [1930, 1, .07], [2870, .8, .055], [4120, .6, .04], [5640, .4, .028], [7480, .25, .018]]
const SHEET: Voices = [[148, .8, .16], [233, .7, .2], [391, .9, .22], [612, .8, .18], [905, .7, .16], [1370, .5, .12], [2110, .4, .09], [3240, .25, .06], [4870, .15, .04]]
const GLASS: Voices = [[2310, .5, .05], [3480, 1, .06], [5120, .7, .04], [6930, .5, .028], [9100, .3, .018]]
const PANE: Voices = [[118, 1, .05], [187, .8, .045], [334, .5, .03], [610, .3, .018], [1480, .12, .01]]
const STONE: Voices = [[640, .5, .012], [1240, 1, .01], [2050, .8, .008], [3300, .5, .006], [5200, .25, .004]]
const TIN: Voices = [[512, .5, .09], [1034, 1, .14], [1688, .7, .11], [2515, .6, .08], [3790, .35, .05], [5410, .2, .03]]
export const wood = (seed = 1) => once(`wood ${seed}`, () => hit(WOOD, { seconds: .3, slap: .5, bright: 2600, seed }))
export const crate = (seed = 1) => once(`crate ${seed}`, () => hit(CRATE, { seconds: .5, slap: .4, bright: 1500, dull: .012, weight: .8, deep: 78, seed }))
export const steel = (seed = 1) => once(`steel ${seed}`, () => hit(STEEL, { seconds: .7, slap: .5, bright: 5200, dull: .003, seed }))
export const sheet = (seed = 1) => once(`sheet ${seed}`, () => hit(SHEET, { seconds: 1.4, slap: .5, bright: 3000, weight: .5, deep: 85, seed }))
export const glass = (seed = 1) => once(`glass ${seed}`, () => hit(GLASS, { seconds: .5, slap: .35, bright: 6500, dull: .002, seed }))
export const pane = (seed = 1) => once(`pane ${seed}`, () => hit(PANE, { seconds: .5, slap: .5, bright: 1200, dull: .01, seed }))
export const stone = (seed = 1) => once(`stone ${seed}`, () => hit(STONE, { seconds: .16, slap: .6, bright: 3400, dull: .003, seed }))
export const tin = (seed = 1) => once(`tin ${seed}`, () => hit(TIN, { seconds: .9, slap: .3, bright: 4200, dull: .002, seed }))
/** Something small and hollow that is knocked: an egg, a nut. */
export const shell = (seed = 1) => once(`shell ${seed}`, () => hit([[890, 1, .014], [1510, .6, .01], [2720, .3, .006], [430, .4, .012]], { seconds: .14, slap: .25, bright: 3600, dull: .002, seed }))
/** A latch, a switch, a lock: two small bright knocks. */
export const click = (seed = 1, gap = .035) => once(`click ${seed} ${gap}`, () => { const a = hit([[1650, .8, .006], [2740, 1, .005], [4400, .6, .004], [430, .4, .012]], { seconds: .12 + gap, slap: .7, bright: 5000, dull: .002, seed }), b = hit([[1980, .9, .008], [3260, 1, .006], [5100, .5, .004], [610, .5, .014]], { seconds: .12, slap: .8, bright: 6000, dull: .002, seed: seed + 3 }); return finish(over(over(samples(.13 + gap), a, 0, .7), b, gap)) })
/** The seats of an old bench, a gate, a door: something heavy that shuts. */
export const slam = (seed = 1) => once(`slam ${seed}`, () => { const out = samples(1.3); over(out, hit([[74, 1, .09], [121, .9, .07], [208, .6, .05], [366, .5, .03], [690, .3, .016]], { seconds: .8, slap: .7, bright: 1100, dull: .018, weight: 1, deep: 62, seed })); over(out, sheet(seed + 5), .004, .32); over(out, click(seed + 2, .05), .03, .4); return finish(out) })

// ---------- water ----------
export function splash(size = 1, seed = 1) {
  return once(`splash ${size} ${seed}`, () => {
    const chance = dice(seed * 3 + size), out = samples(.35 + size * .7)
    over(out, gust(.09 + size * .16, blow(.002, .018 + size * .03), t => 5200 * Math.exp(-t * 16) + 700, { q: .5, seed }), 0, .9)
    over(out, slide(150, 62, .14, .035), 0, .55 * size)
    const drops = Math.round(14 + size * 34)
    for (let i = 0; i < drops; i++) { const at = .012 + -Math.log(1 - chance() * .98) * (.05 + size * .085); over(out, bubble(620 * 2 ** (chance() * 2.6), .004 + chance() * .013, .3 + chance() * .9), at, (.1 + chance() * .34) * Math.exp(-at * 3)) }
    return finish(out)
  })
}
/** One drop into a puddle, or on a tin roof. */
export const drip = (seed = 1) => once(`drip ${seed}`, () => { const c = dice(seed), f = 760 * 2 ** (c() * 1.3); return finish(over(over(samples(.22), bubble(f, .017, 1.1)), bubble(f * 1.9, .006, .4), .0, .4)) })
export const ping = (seed = 1) => once(`ping ${seed}`, () => { const c = dice(seed), f = 1500 * 2 ** (c() * 1.2); return finish(ringing(.3, [[f, 1, .03], [f * 1.63, .6, .02], [f * 2.41, .4, .012], [f * .31, .3, .012]], { seed })) })
/** Rain, `seconds` of it to be looped, on one side: far a hiss, near every drop. `near`: how many of those a second. */
export function rainfall(seconds: number, seed: number, { near = 46, hiss = 1, size = 1 } = {}) {
  return once(`rain ${seconds} ${seed} ${near} ${hiss} ${size}`, () => {
    const extra = .4, long = samples(seconds + extra), n = pink(seed), soft = new Filter('high', 650, .5), top = new Filter('low', 7800, .5), chance = dice(seed + .5)
    let slow = 0
    for (let i = 0; i < long.length; i++) { slow += (chance() - .5) * .004 - slow * .00004; long[i] = top.next(soft.next(n())) * hiss * .34 * (1 + slow * 2) }
    // the small ones, too many to tell apart; then those that fall near
    for (let i = 0; i < seconds * 420; i++) { const f = 2300 * 2 ** (chance() * 1.7); over(long, ringing(.008, [[f, 1, .0011 + chance() * .0012]], { attack: .0002, seed: i }), chance() * seconds, .02 + .1 * chance() ** 5) }
    for (let i = 0; i < seconds * near; i++) { const wet = chance() < .3; over(long, wet ? bubble((900 + 1500 * chance()) / size, .006 + chance() * .008, .8) : gust(.012, blow(.0004, .0022), 2600 + 3200 * chance(), { seed: i }), chance() * seconds, (.04 + .26 * chance() ** 4) * (wet ? .7 : 1)) }
    return loopable(long, seconds)
  })
}
/** Folds what is beyond `seconds` over the beginning, so that the end runs into the start. */
function loopable(long: Float32Array, seconds: number) {
  const n = Math.round(seconds * RATE), extra = long.length - n, out = long.slice(0, n)
  for (let i = 0; i < extra; i++) { const k = i / extra; out[i] = long[i] * Math.sqrt(k) + long[n + i] * Math.sqrt(1 - k) }
  return out
}
/** Air that never stops: the wind, a far city, tyres. `colour`: the middle of it (Hz), and how much it wanders. */
export function air(seconds: number, seed: number, colour: number, { q = .7, sway = .3, slow = .17 } = {}) {
  return once(`air ${seconds} ${seed} ${colour} ${q} ${sway} ${slow}`, () => {
    const long = samples(seconds + .5), n = pink(seed), filter = new Filter('band', colour, q)
    for (let i = 0; i < long.length; i++) { const t = i / RATE; if (i % 64 === 0) filter.set(colour * (1 + sway * (.6 * Math.sin(2 * Math.PI * slow * t + seed) + .4 * Math.sin(2 * Math.PI * slow * 2.7 * t + seed * 2)))); long[i] = filter.next(n()) * (1 + sway * .8 * Math.sin(2 * Math.PI * slow * 1.6 * t + seed * 3)) }
    return finish(loopable(long, seconds), .7, .0001)
  })
}
/** Thunder: `near` 1 cracks, 0 only rolls behind the hills. */
export function thunder(seconds: number, near: number, seed = 1) {
  return once(`thunder ${seconds} ${near} ${seed}`, () => {
    const out = samples(seconds), chance = dice(seed), w = white(seed + 1), low = new Filter('low', 200, .6), deep = new Filter('low', 90, .7)
    // it rolls: blows of many sizes that run into each other
    const rolls = Array.from({ length: 13 }, (_, i) => ({ at: i ? chance() ** 1.4 * seconds * .62 : .02, up: .02 + chance() * .16 * (1.4 - near), down: .16 + chance() * .5, loud: i ? .3 + chance() * .7 : 1 }))
    for (let i = 0; i < out.length; i++) {
      const t = i / RATE, v = w()
      let e = 0
      for (const r of rolls) { const d = t - r.at; if (d > 0) e += r.loud * (d < r.up ? d / r.up : Math.exp(-(d - r.up) / r.down)) }
      if (i % 48 === 0) low.set((160 + 900 * near) * Math.exp(-t * 1.1) + 95)
      out[i] = (low.next(v) * 1.1 + deep.next(v) * 2.6) * e * Math.min(1, (seconds - t) * 1.2) * .8
    }
    if (near > .3) for (let i = 0; i < 26; i++) over(out, gust(.05, blow(.0006, .007), 1500 + 5200 * chance(), { q: .5, seed: i + seed }), chance() ** 2 * .22, near * (.9 - i * .025))
    return finish(out)
  })
}

// ---------- feet, wings, beaks ----------
/** A leather shoe on wet stones. */
export const shoe = (seed = 1) => once(`shoe ${seed}`, () => { const out = samples(.34); over(out, hit([[132, 1, .018], [226, .6, .013], [980, .32, .006], [1910, .4, .004], [3150, .2, .003]], { seconds: .16, slap: .5, bright: 2300, dull: .005, weight: .7, deep: 84, seed })); over(out, gust(.16, t => Math.sin(clamp(t / .16) * Math.PI) ** 1.5, 3900, { q: .5, seed: seed + 2 }), .03, .13); over(out, hit([[210, .7, .012], [860, .4, .006], [2300, .3, .003]], { seconds: .1, slap: .5, bright: 3000, dull: .004, seed: seed + 4 }), .086, .36); return finish(out) })
/** Three toes with nails, on wood or on stone. */
export const claw = (seed = 1, hard = false) => once(`claw ${seed} ${hard}`, () => { const out = samples(.14), c = dice(seed); for (let i = 0; i < 3; i++) over(out, hit(hard ? [[2700, .8, .003], [4100, 1, .0026], [6200, .5, .002], [900, .3, .004]] : [[430, .8, .012], [790, .7, .009], [2400, .8, .004], [3700, .6, .003]], { seconds: .08, slap: .4, bright: 4200, dull: .0015, seed: seed * 5 + i }), i * (.006 + c() * .008), .5 + c() * .5); return finish(out) })
/** A soft paw. */
export const paw = (seed = 1) => once(`paw ${seed}`, () => finish(over(over(samples(.12), slide(190, 95, .09, .017), 0, 1), gust(.05, blow(.003, .011), 1300, { q: .6, seed }), 0, .4)))
/** A trotter: a hard nail and a lot behind it. */
export const trotter = (seed = 1) => once(`trotter ${seed}`, () => hit([[105, 1, .03], [178, .7, .024], [720, .5, .009], [1240, .5, .007], [1900, .24, .004]], { seconds: .3, slap: .4, bright: 1500, dull: .01, weight: 1, deep: 64, seed }))
/** Shoes that nobody lifts from the ground: they are dragged, and then they land. */
export const drag = (seed = 1, seconds = .46) => once(`drag ${seed} ${seconds}`, () => { const c = dice(seed), out = samples(seconds + .3), grain = Array.from({ length: 60 }, () => c()), body = gust(seconds, t => Math.sin(clamp(t / seconds) * Math.PI) ** .7 * (.35 + .65 * grain[Math.floor(t * 75) % 60]), t => 900 + 700 * t / seconds, { q: .6, seed }); over(out, body, 0, .55); over(out, gust(seconds, t => Math.sin(clamp(t / seconds) * Math.PI) * .5, 4200, { q: .5, seed: seed + 1 }), 0, .3); over(out, hit([[92, 1, .03], [160, .7, .02], [700, .3, .008]], { seconds: .26, slap: .4, bright: 1100, dull: .012, weight: .9, deep: 66, seed }), seconds * .92, .95); return finish(out) })
/** Wings: `beats` a second, each one a push of air and the snap of the feathers. */
export function flap(seconds: number, beats: number, seed = 1) {
  return once(`flap ${seconds} ${beats} ${seed}`, () => { const out = samples(seconds + .12), c = dice(seed); for (let t = 0, i = 0; t < seconds; t += (1 / beats) * (.9 + c() * .2), i++) { const v = (.6 + c() * .4) * Math.sin(clamp(t / seconds * .9 + .08) * Math.PI) ** .5; over(out, gust(.085, u => Math.sin(clamp(u / .085) * Math.PI) ** 2, u => 420 + 900 * u / .085, { q: .7, seed: seed + i, soft: true }), t, v * 1.5); over(out, gust(.03, blow(.002, .006), 2600 + 1800 * c(), { q: .6, seed: seed + i + 50 }), t + .03, v * .5) } return finish(out) })
}
/** A handful of feathers, or a coat, brushing past. */
export const rustle = (seconds: number, seed = 1, colour = 3000) => once(`rustle ${seconds} ${seed} ${colour}`, () => { const c = dice(seed), bumps = Array.from({ length: 40 }, () => .3 + .7 * c()); return finish(gust(seconds, t => Math.sin(clamp(t / seconds) * Math.PI) ** .8 * mix(bumps[Math.floor(t * 34) % 40], bumps[(Math.floor(t * 34) + 1) % 40], t * 34 % 1), t => colour * (.8 + .4 * Math.sin(t * 9 + seed)), { q: .55, seed })) })
/** Something going through the air: it comes, passes (at `peak` of its time) and goes. */
export const whoosh = (seconds: number, peak = .5, low = 420, high = 1900, seed = 1) => once(`whoosh ${seconds} ${peak} ${low} ${high} ${seed}`, () => finish(gust(seconds, t => { const k = t / seconds; return (k < peak ? (k / peak) ** 2.2 : (1 - (k - peak) / (1 - peak)) ** 1.8) }, t => { const k = t / seconds; return k < peak ? mix(low, high, (k / peak) ** 2) : mix(high, low * .8, (k - peak) / (1 - peak)) }, { q: 1.1, seed, soft: true })))
/** A beak that closes. */
export const snap = (seed = 1) => once(`snap ${seed}`, () => hit([[1240, .9, .005], [2180, 1, .004], [3460, .6, .003], [560, .5, .008]], { seconds: .08, slap: .6, bright: 3800, dull: .0016, seed }))
/** A beak on grain, in a wooden trough. */
export const peck = (seed = 1) => once(`peck ${seed}`, () => finish(over(over(samples(.2), snap(seed), 0, .7), hit([[240, 1, .024], [392, .8, .018], [660, .4, .012]], { seconds: .18, slap: .3, bright: 1800, dull: .004, seed }), 0, .8)))
/** Grain pouring into wood, more and then less. */
export function corn(seconds: number, seed = 1) {
  return once(`corn ${seconds} ${seed}`, () => { const out = samples(seconds + .3), c = dice(seed); for (let i = 0; i < seconds * 210; i++) { const at = (.5 + (c() - .5) * (c() + .05)) * seconds, far = Math.abs(at / seconds - .5) * 2; over(out, ringing(.05, [[1900 + c() * 2600, .8, .0025], [5200 + c() * 2400, .4, .0014], [330 + c() * 260, .5, .009]], { attack: .0003, seed: i }), at, (.1 + .5 * c() ** 2) * (1 - far * .5)) } over(out, gust(seconds, t => Math.sin(clamp(t / seconds) * Math.PI) ** .6, 3400, { q: .5, seed }), 0, .16); return finish(out) })
}

/** Teeth through something crisp: many small breaks, and the jaw behind them. */
export const crunch = (seconds: number, seed = 1, breaks = 34) => once(`crunch ${seconds} ${seed} ${breaks}`, () => { const c = dice(seed), out = samples(seconds + .1); over(out, slide(120, 58, .16, .04), 0, .7); for (let i = 0; i < breaks; i++) { const at = c() ** 1.5 * seconds; over(out, gust(.02, blow(.0003, .0016 + c() * .004), 900 + 3600 * c(), { q: .6, seed: seed * 17 + i }), at, (.3 + .7 * c()) * (1 - at / seconds * .6)); if (i % 5 === 0) over(out, snap(seed + i), at, .5) } return finish(out) })
/** Air let go all at once: a cork, a bubble, an egg that opens. */
export const pop = (f = 420, seed = 1) => once(`pop ${f} ${seed}`, () => finish(over(over(samples(.14), bubble(f, .011, 1.6)), gust(.03, blow(.0003, .003), 2400, { q: .5, seed }), 0, .5)))
/** Air through a nose: short, and it goes up. */
export const sniff = (seconds = .15, seed = 1) => once(`sniff ${seconds} ${seed}`, () => finish(gust(seconds, t => Math.sin(clamp(t / seconds) * Math.PI) ** .8 * (.8 + .2 * Math.sin(t * 210)), t => 1100 + 1500 * t / seconds, { q: 1.3, seed, soft: true })))

// ---------- machines ----------
/** An old one-cylinder tractor. `turns`: how many times a second it goes off, along the second of the story; `pull`: how
 * hard it works (0 to 1). From one second of the story to another. */
export function tractor(from: number, to: number, turns: Points, pull: Points, seed = 1) {
  const out = samples(to - from), c = dice(seed), puffs = Array.from({ length: 12 }, (_, i) => {
    const o = samples(.34), hiss = gust(.2, blow(.002, .028 + c() * .02), t => 1500 * Math.exp(-t * 22) + 260, { type: 'low', q: .7, seed: seed + i })
    over(o, ringing(.34, [[52 + c() * 5, 1, .05], [101 + c() * 8, .62, .036], [178 + c() * 10, .5, .03], [262 + c() * 12, .34, .02], [395 + c() * 30, .18, .012]], { attack: .002, seed: i + seed }), 0, .8)
    return over(o, hiss, .001, 1.1)
  }), tick = ringing(.05, [[1840, .7, .006], [2960, .5, .004], [820, .5, .008]], { seed: 5 })
  let n = 0
  for (let t = 0; t < to - from;) {
    const r = Math.max(.4, valueAt(turns, from + t)), p = valueAt(pull, from + t), odd = n % 2
    over(out, puffs[Math.floor(c() * 12)], t, (.62 + .38 * p) * (.86 + c() * .22) * (odd ? .9 : 1))
    over(out, tick, t + .48 / r + c() * .004, .05 + .05 * p)
    t += (1 / r) * (1 + (c() - .5) * .07 * (1.3 - p)); n++
  }
  for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * (.9 + .5 * valueAt(pull, from + i / RATE))) * .8
  return out
}
/** The starter turning an engine that does not want to: it whines, and drags at every stroke. */
export const starter = (seconds: number, seed = 1) => once(`starter ${seconds} ${seed}`, () => {
  const out = samples(seconds + .12), body = new Filter('band', 480, .7), n = white(seed)
  let a = 0, b = 0
  for (let i = 0; i < out.length; i++) { const t = i / RATE, stroke = .5 + .5 * Math.sin(2 * Math.PI * 7.4 * t - 1.2), speed = (1 - .2 * stroke) * (1 + .1 * Math.min(1, t / .2)) * (t > seconds ? Math.max(.3, 1 - (t - seconds) * 8) : 1); a += 88 * speed / RATE; b += 611 * speed / RATE; const saw = (a % 1) * 2 - 1, whine = Math.sin(2 * Math.PI * b) + .4 * Math.sin(4 * Math.PI * b); out[i] = (body.next(saw + n() * .25) * 1.5 + whine * .13 + saw * .16) * (.55 + .45 * stroke) * Math.min(1, t / .012) * (t > seconds ? Math.max(0, 1 - (t - seconds) / .12) : 1) }
  return finish(out)
})
/** The bell of an old telephone: a hammer between two cups. */
export const telephone = (seconds: number) => once(`telephone ${seconds}`, () => { const out = samples(seconds + .7), cups = [1244, 1568].map((f, i) => ringing(.7, [[f, 1, .16], [f * 2.32, .5, .09], [f * 3.94, .34, .05], [f * 5.7, .2, .03], [f * .5, .12, .05]], { attack: .0004, seed: i + 3 })); for (let i = 0; i * .042 < seconds; i++) over(out, cups[i % 2], i * .042, .5 * (i % 2 ? .9 : 1)); return finish(out) })
/** A doorbell with two bars of steel. */
export const chime = (f: number) => once(`chime ${f}`, () => finish(ringing(2.8, [[f, 1, .62], [f * 1.002, .4, .7], [f * 2.76, .36, .2], [f * 5.4, .16, .08], [f * 2.01, .14, .3], [f * 8.9, .06, .03]], { attack: .001, seed: 4 })))
/** Current: a hum with teeth. `on(t)`: how lit it is. */
export function buzz(seconds: number, on: (t: number) => number, seed = 1, tone = 100) {
  return once(`buzz ${seconds} ${seed} ${tone}`, () => { const out = samples(seconds), f = new Filter('band', 1900, .6), g = new Filter('band', 420, .8), n = white(seed); for (let i = 0; i < out.length; i++) { const t = i / RATE, saw = (t * tone % 1) * 2 - 1, sharp = saw ** 9; out[i] = (f.next(sharp + n() * .12) * 2.2 + g.next(saw) * .6) * on(t) } return finish(out) })
}
/** A spark: a few snaps that run after each other. */
export const spark = (seed = 1, long = .16) => once(`spark ${seed} ${long}`, () => { const c = dice(seed), out = samples(long + .05); for (let i = 0; i < 5 + long * 60; i++) over(out, gust(.014, blow(.0002, .0014 + c() * .002), 2600 + 6400 * c(), { q: .5, seed: seed * 31 + i }), c() ** 1.6 * long, .4 + .6 * c()); return finish(out) })
/** Glass that breaks: the blow, the pieces, and the pieces on the ground. */
export function shatter(seconds = 1.4, seed = 1, pieces = 90) {
  return once(`shatter ${seconds} ${seed} ${pieces}`, () => {
    const c = dice(seed), out = samples(seconds + .3)
    over(out, gust(.09, blow(.0004, .014), 5200, { q: .4, seed }), 0, .9)
    for (let i = 0; i < pieces; i++) { const late = i / pieces, at = i < pieces * .4 ? c() * .06 : .05 + c() ** 1.5 * seconds, f = 2500 * 2 ** (c() * 1.8); over(out, ringing(.22, [[f, 1, .008 + c() * .034], [f * 1.51, .6, .005 + c() * .02], [f * 2.27, .4, .004 + c() * .01]], { attack: .0002, seed: i + seed * 7 }), at, (.12 + .5 * c() ** 2) * (1 - late * .45) * Math.exp(-at * 1.3)) }
    return finish(out)
  })
}
/** Planks and iron giving way, all at once and then what is left of them. */
export function wreck(seconds = 1.8, seed = 1) {
  return once(`wreck ${seconds} ${seed}`, () => {
    const c = dice(seed), out = samples(seconds)
    over(out, slide(96, 29, .9, .26, { attack: .002, wave: .4 }), 0, 1.5)
    over(out, gust(.5, blow(.001, .07), t => 4200 * Math.exp(-t * 13) + 240, { type: 'low', q: .6, seed }), 0, 1.5)
    for (let i = 0; i < 17; i++) { const at = i ? c() ** 1.7 * .62 : 0, what = i % 4 === 0 ? sheet(i + seed) : i % 4 === 1 ? crate(i + seed) : i % 4 === 2 ? wood(i + seed) : steel(i + seed); over(out, what, at, (.75 - at * .7) * (.5 + c() * .5)) }
    for (let i = 0; i < 9; i++) over(out, i % 3 ? wood(i + 40) : steel(i + 40), .6 + c() * (seconds - .9), .1 + c() * .14)
    for (let i = 0; i < out.length; i++) out[i] = Math.tanh(out[i] * 1.5)
    return finish(out)
  })
}
/** Rubber sliding on wet stone, or a rag on glass: something that sticks and lets go. `pitch(t)`, `press(t)`. */
export function squeal(seconds: number, pitch: (t: number) => number, press: (t: number) => number, { rough = .3, seed = 1 } = {}) {
  const out = samples(seconds), n = white(seed), a = new Filter('band', 1000, 4), b = new Filter('band', 2000, 5)
  let turn = 0, drift = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE, w = n(), f = pitch(t); drift += (w * .5 - drift) * .004
    turn += f * (1 + drift * rough * 1.6) / RATE
    if (i % 16 === 0) { a.set(f * 1.02, 5); b.set(f * 2.6, 3) }
    const saw = (turn % 1) * 2 - 1
    out[i] = (a.next(saw + w * rough * 1.6) + b.next(saw * .5 + w * rough) * .5) * press(t)
  }
  return finish(out)
}
/** A hinge or a floor that sticks and slips: slow knocks that turn into a groan. `rate(t)`: knocks a second. */
export function creak(seconds: number, rate: (t: number) => number, body: Voices, seed = 1) {
  const out = samples(seconds + .2), c = dice(seed)
  for (let t = 0; t < seconds;) { const r = rate(t); over(out, ringing(.12, body.map(([f, a, d]) => [f * (.97 + c() * .06), a, d] as const), { seed: Math.floor(t * 1000) }), t, (.5 + c() * .5) * Math.sin(clamp(t / seconds) * Math.PI) ** .5); t += (1 / r) * (.8 + c() * .4) }
  return finish(out)
}
export const HINGE: Voices = [[412, 1, .012], [873, .8, .009], [1390, .6, .007], [2210, .34, .004]]
export const PLANK: Voices = [[164, 1, .02], [337, .8, .015], [690, .4, .009], [1210, .2, .005]]
