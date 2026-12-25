// The voices of the soundtracks: the hens', which were recorded, and those of whoever nobody ever recorded (a pig, a fox, a
// crow, a chick just born, the ones who walk without being alive), made of a throat's pulses and the shape of a mouth.
import { Filter, RATE, clamp, dice, hz, mix, valueAt, type Points } from './desk'
import { bubble, finish, over, samples, white } from './foley'
import { once } from './orchestra'

/** A voice: a throat's pulses (`pitch(t)`) through the shape of a mouth. `mouth`: [Hz, Q, level] of what it lets out. */
export function throat(seconds: number, pitch: (t: number) => number, loud: (t: number) => number, mouth: readonly (readonly [number, number, number])[], { breath = .3, shake = .06, seed = 1, wide = .5 } = {}) {
  const out = samples(seconds), n = white(seed), c = dice(seed + 2), filters = mouth.map(([f, q]) => new Filter('band', f, q))
  let turn = 0, off = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE, before = turn; turn += pitch(t) * (1 + off) / RATE
    if (Math.floor(turn) !== Math.floor(before)) off = (c() - .5) * shake * 2
    const k = turn % 1, pulse = k < wide ? Math.sin(k / wide * Math.PI) ** 2 - .35 : -.35, x = pulse + n() * breath * (k < wide ? 1 : .35)
    let y = 0
    for (let j = 0; j < filters.length; j++) y += filters[j].next(x) * mouth[j][2]
    out[i] = y * loud(t)
  }
  return finish(out)
}
/** Somebody whistles a tune: `notes` as [second, seconds, Hz, level]. */
export function whistle(seconds: number, notes: readonly (readonly [number, number, number, number])[], seed = 1) {
  const out = samples(seconds), n = white(seed), air = new Filter('band', 1000, 9), c = dice(seed)
  let turn = 0, f = notes[0][2], loud = 0, at = 0, wander = 0
  for (let i = 0; i < out.length; i++) {
    const t = i / RATE
    while (at + 1 < notes.length && t >= notes[at + 1][0] - .02) at++
    const [start, long, to, level] = notes[at], u = t - start, sounding = u > -.02 && u < long
    f += (to - f) * (1 - Math.exp(-1 / (.016 * RATE))); wander += (c() - .5) * .0009 - wander * .0002
    loud += ((sounding ? level * (1 - .2 * clamp(u / Math.max(.1, long))) : 0) - loud) * (1 - Math.exp(-1 / ((sounding ? .02 : .035) * RATE)))
    const shake = 1 + .009 * clamp((u - .16) / .25) * Math.sin(2 * Math.PI * 5.6 * t) + wander, p = f * shake
    turn += 2 * Math.PI * p / RATE; if (i % 16 === 0) air.set(p, 9)
    out[i] = (Math.sin(turn) + .045 * Math.sin(2 * turn) + .02 * Math.sin(3 * turn) + air.next(n()) * .22) * loud
  }
  return out
}

type Mouth = Parameters<typeof throat>[3]
const arch = (t: number, seconds: number, k = .6) => Math.sin(clamp(t / seconds) * Math.PI) ** k
const VOWELS: readonly Mouth[] = [[[390, 5, 1], [740, 6, .7], [2250, 7, .14]], [[540, 5, 1], [980, 6, .6], [2400, 7, .16]], [[330, 5, 1], [1180, 7, .34], [2100, 7, .13]], [[460, 5, 1], [820, 6, .75], [2550, 7, .12]]]
/** Someone who is not alive and is hungry: low, dry, and it never quite becomes a word. */
export const moan = (seconds = 1.4, seed = 1) => once(`moan ${seconds} ${seed}`, () => { const c = dice(seed * 3.7), f = 72 + c() * 42, lift = .08 + c() * .2, fall = .16 + c() * .2, wave = c() * 6; return throat(seconds, t => { const k = t / seconds; return f * (1 + lift * Math.sin(Math.min(1, k * 1.7) * Math.PI) - fall * k + .018 * Math.sin(t * 21 + wave)) }, t => arch(t, seconds, .7) * (.82 + .18 * Math.sin(t * 13 + wave)), VOWELS[seed % 4], { breath: .42, shake: .1, seed }) })
/** A pig, from one pitch to another: through the nose, in flutters. */
export const grunt = (from: number, to: number, seconds: number, seed = 1) => once(`grunt ${from} ${to} ${seconds} ${seed}`, () => throat(seconds, t => mix(from, to, t / seconds), t => arch(t, seconds, .5) * (.55 + .45 * Math.abs(Math.sin(t * 74))), [[330, 3, 1], [720, 4, .8], [1380, 5, .5], [2500, 6, .22]], { breath: 1, shake: .26, seed, wide: .62 }))
/** The same pig asleep, breathing in. */
export const snore = (seconds: number, seed = 1) => once(`snore ${seconds} ${seed}`, () => throat(seconds, t => 27 + 7 * t / seconds, t => (t / seconds) ** 1.3 * clamp((seconds - t) * 9), [[230, 3, 1], [590, 4, .8], [1450, 4, .28]], { breath: 1.1, shake: .2, seed }))
/** A stomach. */
export const belly = (seconds: number, seed = 1) => once(`belly ${seconds} ${seed}`, () => { const c = dice(seed), out = throat(seconds, t => 46 + 20 * Math.sin(t * 7.5) + 9 * Math.sin(t * 19), t => arch(t, seconds, .7) * (.6 + .4 * Math.sin(t * 34) ** 2), [[150, 2.4, 1], [310, 3, .7], [560, 4, .3]], { breath: .7, shake: .4, seed }); for (let i = 0; i < 9; i++) over(out, bubble(170 + c() * 260, .014 + c() * .02, .9), .1 + c() * (seconds - .3), .16 + c() * .3); return finish(out) })
/** A fox: `pitch` along its own seconds. A yip, a whine, a question. */
export const fox = (pitch: Points, seed = 1, breath = .2) => { const seconds = pitch[pitch.length - 1][0]; return once(`fox ${pitch.join()} ${seed} ${breath}`, () => throat(seconds, t => valueAt(pitch, t), t => arch(t, seconds, .55), [[860, 3, 1], [1650, 4, .75], [3000, 5, .3], [420, 3, .3]], { breath, shake: .02, seed })) }
/** It opens its mouth as wide as it goes, and closes it with a squeak. */
export const yawn = (seconds: number, seed = 1) => once(`yawn ${seconds} ${seed}`, () => {
  const out = throat(seconds, t => valueAt([[0, 250], [seconds * .2, 330], [seconds * .55, 610], [seconds * .7, 520], [seconds, 230]], t), t => arch(t, seconds, .5), [[600, 2.4, 1], [1180, 3, .75], [2600, 5, .22]], { breath: .75, shake: .03, seed })
  const squeak = samples(.2); let turn = 0; for (let i = 0; i < squeak.length; i++) { const t = i / RATE; turn += 2 * Math.PI * mix(1500, 2350, t / .2) / RATE; squeak[i] = Math.sin(turn) * arch(t, .2, .8) } return finish(over(out, squeak, seconds * .58, .13))
})
/** A crow, that has something against it. */
export const crow = (seed = 1) => once(`crow ${seed}`, () => throat(.3, t => 470 - 120 * t / .3, t => arch(t, .3, .45) * (.7 + .3 * Math.sin(t * 260)), [[1180, 4, 1], [1720, 5, .9], [2900, 5, .45], [640, 3, .35]], { breath: .55, shake: .3, seed }))
/** One word of a chick. `high`: 0 to 1. */
export const peep = (high = .5, seed = 1) => once(`peep ${high} ${seed}`, () => { const c = dice(seed), long = .075 + c() * .05, f = 2900 + high * 1500, out = samples(long + .01); let turn = 0; for (let i = 0; i < out.length; i++) { const t = i / RATE, k = clamp(t / long); turn += 2 * Math.PI * f * (.82 + .34 * Math.sin(k * 2.4) - .16 * k) / RATE; out[i] = (Math.sin(turn) + .22 * Math.sin(2 * turn)) * Math.min(1, t / .006) * (1 - k) ** .7 } return finish(out) })
/** Somebody whistles the notes of a score: [the story's second, seconds, note, how strong]. */
export const whistled = (notes: readonly (readonly [number, number, number, number])[], seed = 1) => { const at = notes[0][0] - .05, last = notes[notes.length - 1]; return { at, sound: whistle(last[0] + last[1] - at + .1, notes.map(([t, long, midi, s]) => [t - at, long * .93, hz(midi), .35 + .5 * s] as const), seed) } }

// ---------- recordings ----------
const hens = (name: string, list: readonly number[]) => list.map(n => `audio/chicken/${name}_${String(n).padStart(2, '0')}`)
export const HENS = {
  /** small talk */ soft: hens('cot_suave', [1, 2, 3, 4, 5, 6, 7, 12, 14, 16, 17, 18, 51, 57, 60, 61]),
  /** a cluck with something to say */ loud: hens('cot_forte', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18]),
  /** two clucks in one */ long: hens('medio', [1, 3, 7, 9, 11, 12, 13, 14, 15]), wail: hens('medio', [17, 18]), scream: hens('grito', [4, 10, 12, 17, 19, 20]), murmur: hens('murmurio', [1, 7, 8, 5, 11]),
  /** the guinea fowl's */ grey: hens('angola_suave', [1, 2, 3, 5, 7, 9]), alarm: hens('angola_forte', [1, 2, 3, 5, 8, 9]),
} as const
export type Hen = keyof typeof HENS
export const BREATHS = [1, 2, 3, 4, 5].map(n => `samples/chicken-breath-v1/breath-${n}`)
export const VOICE_RECORDINGS: string[] = [...Object.values(HENS).flat(), ...BREATHS]
