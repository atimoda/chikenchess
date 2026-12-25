// The mixing desk of the cutscenes' soundtracks. A soundtrack is written as a list of sounds, each at its second of the
// story: the desk adds them up, sample by sample, in four parts that render.mjs mixes into one file. Nothing here knows
// about the browser: the same writing gives the same file on any computer.
export const RATE = 48000
export type Part = 'music' | 'ambience' | 'effects' | 'voices'
export const PARTS: readonly Part[] = ['music', 'ambience', 'effects', 'voices']
/** Where a sound is heard: each place answers in its own way. */
export type Place = 'hall' | 'yard' | 'room' | 'trailer' | 'street' | 'square' | 'porch' | 'cab'
/** [the story's second, value] points, in straight lines */
export type Points = readonly (readonly [number, number])[]
/** One side of sound, at RATE. */
export type Sound = Float32Array

export type How = {
  gain?: number
  /** the gain along the story, over `gain` */
  level?: Points
  /** -1 left, 1 right */
  pan?: number | Points
  /** 1: as it is; 2: an octave up */
  rate?: number | Points
  /** starts this far into the sound (s), and sounds for this long */
  from?: number
  long?: number
  attack?: number
  release?: number
  /** the cutoffs of a low-pass and of a high-pass (Hz) */
  low?: number | Points
  high?: number | Points
  /** a bell of the equalizer: [Hz, Q, dB] */
  bell?: readonly [number, number, number]
  /** loops the whole sound, or from one second of it to another */
  loop?: boolean | readonly [number, number]
  /** how much of it each place gives back, and how much is heard straight (1) */
  room?: Partial<Record<Place, number>>
  straight?: number
  /** goes through a group of the desk (`group`) instead of straight to its part */
  into?: string
}
/** What a group does to all that comes into it, from the story's second `from` on. */
export type Treat = (both: [Float32Array, Float32Array], from: number) => void

// ---------- numbers ----------
/** A stream of chances from 0 to 1, always the same for the same seed. */
export function dice(seed: number) {
  let a = Math.floor(seed * 7919) ^ 0x9e3779b9
  return () => { a |= 0; a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}
export const db = (v: number) => 10 ** (v / 20)
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v))
export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)
export function valueAt(points: Points, t: number) {
  if (t <= points[0][0]) return points[0][1]
  for (let i = 1; i < points.length; i++) if (t <= points[i][0]) { const [a, x] = points[i - 1], [b, y] = points[i]; return b === a ? y : mix(x, y, (t - a) / (b - a)) }
  return points[points.length - 1][1]
}

/** A second-order filter for sounds made by hand; its cutoff may move while it works. */
export class Filter {
  private a1 = 0; private a2 = 0; private b0 = 1; private b1 = 0; private b2 = 0; private x1 = 0; private x2 = 0; private y1 = 0; private y2 = 0
  constructor(private type: 'low' | 'high' | 'band', f: number, private q = .7) { this.set(f, q) }
  set(f: number, q = this.q) {
    const w = 2 * Math.PI * clamp(f, 10, RATE * .47) / RATE, c = Math.cos(w), s = Math.sin(w), alpha = s / (2 * q), a0 = 1 + alpha
    if (this.type === 'low') { this.b0 = (1 - c) / 2 / a0; this.b1 = (1 - c) / a0; this.b2 = this.b0 }
    else if (this.type === 'high') { this.b0 = (1 + c) / 2 / a0; this.b1 = -(1 + c) / a0; this.b2 = this.b0 }
    else { this.b0 = alpha / a0; this.b1 = 0; this.b2 = -this.b0 }
    this.a1 = -2 * c / a0; this.a2 = (1 - alpha) / a0
    return this
  }
  next(x: number) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2
    this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y
    return y
  }
}

/** One bell of an equalizer: what is around `f` goes up or down. */
class Bell {
  private b: [number, number, number]; private a: [number, number]; private x = [0, 0]; private y = [0, 0]
  constructor(f: number, q: number, gain: number) {
    const w = 2 * Math.PI * f / RATE, a = 10 ** (gain / 40), alpha = Math.sin(w) / (2 * q), a0 = 1 + alpha / a, c = -2 * Math.cos(w)
    this.b = [(1 + alpha * a) / a0, c / a0, (1 - alpha * a) / a0]; this.a = [c / a0, (1 - alpha / a) / a0]
  }
  next(v: number) { const { b, a, x, y } = this, o = b[0] * v + b[1] * x[0] + b[2] * x[1] - a[0] * y[0] - a[1] * y[1]; x[1] = x[0]; x[0] = v; y[1] = y[0]; y[0] = o; return o }
}

// ---------- places ----------
type Room = { /** the seconds the lows and the highs take to fall 60 dB */ low: number; high: number; /** before the first echo (s) */ gap: number; /** [seconds, level] of the walls that answer one by one */ walls: readonly (readonly [number, number])[]; tail: number; dark: number; thin?: number }
const ROOMS: Record<Place, Room> = {
  hall: { low: 1.75, high: .95, gap: .02, walls: [[.013, .5], [.021, .42], [.029, .4], [.037, .34], [.046, .3], [.058, .24], [.073, .2]], tail: .8, dark: 6400, thin: 170 },
  yard: { low: .55, high: .3, gap: .012, walls: [[.011, .55], [.026, .3], [.041, .18]], tail: .5, dark: 4800, thin: 160 },
  room: { low: .42, high: .22, gap: .004, walls: [[.004, .6], [.0075, .5], [.012, .4], [.017, .3]], tail: .9, dark: 5200, thin: 120 },
  trailer: { low: .26, high: .16, gap: .002, walls: [[.0021, .8], [.0047, .65], [.0071, .5], [.0096, .45], [.0133, .3]], tail: .9, dark: 3800, thin: 140 },
  street: { low: 1.7, high: .7, gap: .03, walls: [[.024, .5], [.052, .36], [.097, .3], [.149, .22], [.21, .12]], tail: .75, dark: 4200, thin: 120 },
  square: { low: 2.3, high: .9, gap: .05, walls: [[.061, .4], [.118, .34], [.19, .26], [.27, .18], [.36, .1]], tail: .7, dark: 4600, thin: 90 },
  porch: { low: .8, high: .45, gap: .006, walls: [[.006, .6], [.013, .5], [.022, .3], [.047, .22]], tail: .7, dark: 5600, thin: 140 },
  cab: { low: .16, high: .1, gap: .001, walls: [[.0012, .9], [.0029, .7], [.0044, .55], [.0062, .4]], tail: .8, dark: 5000, thin: 90 },
}
type Pair = [Float32Array, Float32Array]
function answer(name: Place): Pair {
  const r = ROOMS[name], seed = Object.keys(ROOMS).indexOf(name) + 1, n = Math.ceil((Math.max(r.low, r.high) * 1.05 + r.gap) * RATE)
  let sum = 0
  const out = [0, 1].map(c => {
    const chance = dice(seed * 10 + c), d = new Float32Array(n), split = new Filter('low', 1400, .5), dark = new Filter('low', r.dark, .6), thin = new Filter('high', r.thin ?? 40, .6)
    for (let i = 0; i < n; i++) {
      const t = i / RATE - r.gap
      if (t < 0) continue
      // the lows die later than the highs; the tail thickens in the first hundredths
      const w = chance() * 2 - 1, low = split.next(w), high = w - low
      d[i] = (low * 1.9 * 10 ** (-3 * t / r.low) + high * 10 ** (-3 * t / r.high)) * r.tail * Math.min(1, .25 + t / .05)
    }
    for (const [at, level] of r.walls) { const i = Math.round((at * (c ? 1.07 : .94) + (chance() - .5) * .0011) * RATE), w = level * (chance() > .5 ? 1 : -1) * 5.5; for (let k = 0; k < 14; k++) if (i + k < n) d[i + k] += w * Math.exp(-k / 3.2) * (k % 2 ? -.4 : 1) }
    for (let i = 0; i < n; i++) { d[i] = thin.next(dark.next(d[i])); sum += d[i] * d[i] }
    return d
  }) as Pair
  // (every place gives back the same energy, so that `room` means the same in all of them)
  const k = 1 / Math.sqrt(sum / 2)
  for (const d of out) for (let i = 0; i < n; i++) d[i] *= k
  return out
}

/** The spectrum of a complex signal, in place (its length is a power of two); `back`: from the spectrum to the signal. */
function fourier(re: Float64Array, im: Float64Array, back = false) {
  const n = re.length
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t } }
  const cos = new Float64Array(n >> 1), sin = new Float64Array(n >> 1)
  for (let i = 0; i < n >> 1; i++) { cos[i] = Math.cos(2 * Math.PI * i / n); sin[i] = Math.sin(2 * Math.PI * i / n) * (back ? 1 : -1) }
  for (let size = 2; size <= n; size <<= 1) {
    const half = size >> 1, step = n / size
    for (let i = 0; i < n; i += size) for (let k = 0, w = 0; k < half; k++, w += step) {
      const a = i + k, b = a + half, x = re[b] * cos[w] - im[b] * sin[w], y = re[b] * sin[w] + im[b] * cos[w]
      re[b] = re[a] - x; im[b] = im[a] - y; re[a] += x; im[a] += y
    }
  }
  if (back) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n }
}
/** Adds to `out` what a place gives back of `x`, two blocks at a time (one is the real side of the signal, the other the
 * imaginary one). */
function echo(x: Float32Array, walls: Float32Array, out: Float32Array) {
  let n = 4096; while (n < walls.length * 2) n <<= 1
  const block = n - walls.length + 1, hr = new Float64Array(n), hi = new Float64Array(n), blocks = Math.ceil(x.length / block)
  hr.set(walls); fourier(hr, hi)
  const heard: number[] = []
  for (let b = 0; b < blocks; b++) { const end = Math.min(x.length, (b + 1) * block); for (let i = b * block; i < end; i++) if (Math.abs(x[i]) > 1e-6) { heard.push(b); break } }
  for (let p = 0; p < heard.length; p += 2) {
    const re = new Float64Array(n), im = new Float64Array(n), a = heard[p] * block, b = heard[p + 1] === undefined ? -1 : heard[p + 1] * block
    re.set(x.subarray(a, a + block)); if (b >= 0) im.set(x.subarray(b, b + block))
    fourier(re, im)
    for (let i = 0; i < n; i++) { const r = re[i] * hr[i] - im[i] * hi[i]; im[i] = re[i] * hi[i] + im[i] * hr[i]; re[i] = r }
    fourier(re, im, true)
    for (let i = 0; i < n && a + i < out.length; i++) out[a + i] += re[i]
    if (b >= 0) for (let i = 0; i < n && b + i < out.length; i++) out[b + i] += im[i]
  }
}

// ---------- the desk ----------
/** How often what moves (gain, side, filters) is looked at: every so many samples, in a straight line between them. */
const LOOK = 48
export type Desk = ReturnType<typeof desk>
/** A desk that hears the story from one second to another. `samples`: the recordings, by name. */
export function desk(from: number, to: number, samples: ReadonlyMap<string, Float32Array>) {
  const n = Math.ceil((to - from) * RATE), pair = (): Pair => [new Float32Array(n), new Float32Array(n)]
  const straightOut = new Map<Part, Pair>(PARTS.map(p => [p, pair()])), sent = new Map<string, { part: Part; place: Place; to: Pair }>()
  const ducks: { part: Part; at: number; depth: number; hold: number; release: number; attack: number }[] = []
  const groups = new Map<string, { part: Part; to: Pair; treat: Treat; room: Partial<Record<Place, number>> }>()
  const sendTo = (part: Part, place: Place) => { const key = `${part} ${place}`; let s = sent.get(key); if (!s) sent.set(key, s = { part, place, to: pair() }); return s.to }
  return {
    from, to,
    sample(name: string) { const b = samples.get(name); if (!b) throw new Error(`no sample ${name}`); return b },
    /** a sound at the story's second `at` */
    play(part: Part, sound: Sound, at: number, how: How = {}) {
      const { gain = 1, level, pan = 0, rate = 1, from: offset = 0, long, attack = .001, release = .02, low, high, bell, loop, room, straight = 1, into } = how
      const moving = typeof rate !== 'number', slowest = moving ? Math.min(...rate.map(p => p[1])) : rate
      const lasts = long ?? (loop ? to - at : (sound.length / RATE - offset) / slowest), first = Math.round((at - from) * RATE), count = Math.min(Math.round(lasts * RATE), n - first)
      if (first + count <= 0 || count <= 0 || gain === 0) return
      const start = Math.max(0, -first - 2048), up = Math.max(1, attack * RATE), down = Math.max(1, release * RATE), closes = long !== undefined || !!loop
      const lows = low === undefined ? null : new Filter('low', typeof low === 'number' ? low : valueAt(low, at), .55), highs = high === undefined ? null : new Filter('high', typeof high === 'number' ? high : valueAt(high, at), .55), shape = bell ? new Bell(...bell) : null
      const loopFrom = loop ? (typeof loop === 'boolean' ? 0 : loop[0] * RATE) : 0, loopTo = loop ? (typeof loop === 'boolean' ? sound.length : loop[1] * RATE) : 0
      const outs: [Pair, number][] = []
      if (straight) outs.push([into ? groups.get(into)!.to : straightOut.get(part)!, straight])
      if (room) for (const [place, much] of Object.entries(room) as [Place, number][]) if (much) outs.push([sendTo(part, place), much])
      const sides = (t: number) => { const a = (clamp(typeof pan === 'number' ? pan : valueAt(pan, t), -1, 1) + 1) * Math.PI / 4, g = gain * (level ? Math.max(0, valueAt(level, t)) : 1); return [Math.cos(a) * g * Math.SQRT2, Math.sin(a) * g * Math.SQRT2] as const }
      const still = !level && typeof pan === 'number'
      let pos = offset * RATE, step = moving ? valueAt(rate, at) : rate, [l, r] = sides(at + start / RATE), dl = 0, dr = 0
      if (start) pos += moving ? start * valueAt(rate, from) : start * rate
      for (let i = start; i < count; i++) {
        if ((i - start) % LOOK === 0) {
          const t = at + i / RATE
          if (moving) step = valueAt(rate, t)
          if (!still) { const [a, b] = sides(t + LOOK / RATE); dl = (a - l) / LOOK; dr = (b - r) / LOOK }
          if (lows && typeof low !== 'number') lows.set(valueAt(low!, t))
          if (highs && typeof high !== 'number') highs.set(valueAt(high!, t))
        }
        if (loop) while (pos >= loopTo) pos -= loopTo - loopFrom
        const at0 = Math.floor(pos), k = pos - at0
        if (at0 >= sound.length) break
        // (four points around the instant, and the curve that goes through them)
        let v = sound[at0]
        if (k) { const a = at0 ? sound[at0 - 1] : 0, c = sound[at0 + 1] ?? 0, e = sound[at0 + 2] ?? 0, m = (c - a) / 2, o = (e - v) / 2, q = v - c; v = ((((2 * q + m + o) * k - 3 * q - 2 * m - o) * k) + m) * k + v }
        pos += step
        if (highs) v = highs.next(v)
        if (lows) v = lows.next(v)
        if (shape) v = shape.next(v)
        if (i < up) v *= i / up
        if (closes && count - i < down) v *= (count - i) / down
        const o = first + i
        if (o >= 0) for (const [out, much] of outs) { out[0][o] += v * l * much; out[1][o] += v * r * much }
        l += dl; r += dr
      }
    },
    /** sounds that share a treatment: a radio, a wall between them and who listens */
    group(name: string, part: Part, treat: Treat, room: Partial<Record<Place, number>> = {}) { groups.set(name, { part, to: pair(), treat, room }) },
    /** leaves room for something: from `at` a part goes `depth` dB down for `hold` seconds */
    duck(part: Part, at: number, depth: number, hold: number, release = .5, attack = .04) { ducks.push({ part, at, depth, hold, release, attack }) },
    /** after everything is written: each part, with what the places give back and `levels` along the story */
    done(levels: Partial<Record<Part, Points>> = {}): Map<Part, Pair> {
      const known = new Map<Place, Pair>()
      for (const { part, to: x, treat, room } of groups.values()) {
        treat(x, from)
        const outs: [Pair, number][] = [[straightOut.get(part)!, 1], ...(Object.entries(room) as [Place, number][]).map(([place, much]) => [sendTo(part, place), much] as [Pair, number])]
        for (const [out, much] of outs) for (const c of [0, 1]) for (let i = 0; i < n; i++) out[c][i] += x[c][i] * much
      }
      for (const { part, place, to: x } of sent.values()) { let a = known.get(place); if (!a) known.set(place, a = answer(place)); const out = straightOut.get(part)!; for (const c of [0, 1]) echo(x[c], a[c], out[c]) }
      for (const [part, out] of straightOut) {
        const mine = ducks.filter(d => d.part === part), level = levels[part]
        const gainAt = (t: number) => { let down = 0; for (const { at, depth, hold, release, attack } of mine) { const k = clamp(t < at ? 1 - (at - t) / attack : 1 - (t - at - hold) / release); down = Math.max(down, depth * k * k * (3 - 2 * k)) } return (level ? valueAt(level, t) : 1) * db(-down) }
        if (!mine.length && !level) continue
        let g = gainAt(from)
        for (let i = 0; i < n; i += LOOK) { const next = gainAt(from + (i + LOOK) / RATE), d = (next - g) / LOOK; for (let k = i; k < Math.min(n, i + LOOK); k++) { out[0][k] *= g; out[1][k] *= g; g += d } g = next }
      }
      return straightOut
    },
  }
}
