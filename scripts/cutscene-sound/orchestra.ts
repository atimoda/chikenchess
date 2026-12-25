// The orchestra of the soundtracks: the game's own recordings (public/samples), each player on a chair of the hall. It
// plays the Dortmund waltz from its score (lib/pigchicken/opera-score.ts) and tunes written in note names.
import { SCORE_BANKS, SCORE_TICKS } from '../../lib/pigchicken/opera-score'
import { Filter, RATE, clamp, db, dice, hz, type Desk, type How, type Points } from './desk'

const DIR = 'samples/'
const classical = (list: Record<string, number>) => Object.entries(list).map(([file, midi]) => ({ file: `${DIR}chicken-classical-v1/${file}`, midi }))
const winds = (bank: string, layer: string, notes: readonly number[]) => notes.map(midi => ({ file: `${DIR}chicken-${bank}-v1/${bank}-${layer}-${midi}`, midi }))
const thirds = (from: number, to: number) => Array.from({ length: (to - from) / 3 + 1 }, (_, i) => from + i * 3)
type Take = { file: string; midi: number }
type Player = {
  takes: Take[]
  /** other recordings of the same notes, for the notes that come again */
  again?: Take[]
  /** where the chair is: -1 left, 1 right; how far (what the hall gives back of it) */
  pan: number; far: number; gain: number
  /** a plucked or struck sound: it rings by itself, `ring` seconds at most */
  ring?: number
  /** how many play the same line, a little apart */
  many?: number
  attack?: number; release?: number; low?: number
}
const VIOLINS = classical({ 'orchestra-violin-f-g3': 55, 'orchestra-violin-f-c4': 59.91, 'violin-sustain-forte-e4': 64.02, 'orchestra-violin-f-g4': 67.01, 'orchestra-violin-f-c5': 71.98, 'viola-sustain-v2-e4': 76.01, 'viola-sustain-v2-g4': 79.01 })
const PIZZ = (take: string) => classical({ [`violin-pizzicato-forte-${take}-a3`]: 56.96, [`violin-pizzicato-forte-${take}-c4`]: 59.78, [`violin-pizzicato-forte-${take}-e4`]: 63.84, [`violin-pizzicato-forte-${take}-c5`]: 71.95 })
const CELLO_PIZZ = (take: string) => classical({ [`cello-pizzicato-${take}-a2`]: 57, [`cello-pizzicato-${take}-c3`]: 60.06, [`cello-pizzicato-${take}-g3`]: 67 })
const SPICCATO = (take: string) => classical({ [`violin-spiccato-${take}-c3`]: 59.96, [`violin-spiccato-${take}-c5`]: 84.02 }).concat(classical({ 'violin-spiccato-rr1-c4': 71.99 }))
const NYLON = [31, 32, 34, 35, 36, 37, 38, 39, 40, 41, 43, 45, 47, 48, 50, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64, 65, 66, 67, 69, 70, 71, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84]
export const PLAYERS = {
  violins: { takes: VIOLINS, pan: -.52, far: .5, gain: .47, many: 3, attack: .045, release: .13, low: 6800 },
  spiccato: { takes: SPICCATO('rr1'), again: SPICCATO('rr2'), pan: -.42, far: .42, gain: .7, many: 2, ring: .4, low: 8000 },
  pizz: { takes: PIZZ('rr1'), again: PIZZ('rr2'), pan: -.24, far: .4, gain: .86, ring: .6, many: 2 },
  violas: { takes: classical({ 'orchestra-viola-1-c2': 48.01, 'viola-sustain-v2-c2': 48, 'cello-sustain-rich-a2': 56.99, 'cello-sustain-rich-g3': 66.98, 'viola-sustain-v2-c4': 71.99 }), pan: .16, far: .5, gain: .57, many: 2, attack: .06, release: .14, low: 5600 },
  cellos: { takes: classical({ 'orchestra-cello-1-c1': 35.99, 'orchestra-cello-1-g1': 43, 'orchestra-cello-1-a2': 57, 'cello-sustain-rich-a2': 56.99, 'cello-sustain-rich-c3': 59.97, 'cello-sustain-rich-g3': 66.98, 'cello-sustain-rich-d4': 74.03 }), pan: .4, far: .45, gain: .49, many: 2, attack: .05, release: .14, low: 5200 },
  plucked: { takes: classical({ 'orchestra-cello-pizz-1-c1': 36.01, 'orchestra-cello-pizz-1-g1': 42.96, 'orchestra-cello-pizz-1-d2': 49.99 }).concat(CELLO_PIZZ('rr1')), again: classical({ 'orchestra-cello-pizz-1-c1': 36.01, 'orchestra-cello-pizz-1-g1': 42.96, 'orchestra-cello-pizz-1-d2': 49.99 }).concat(CELLO_PIZZ('rr2')), pan: .36, far: .34, gain: .8, ring: 1.2 },
  basses: { takes: classical({ 'concert-bass-pizz-1-e0': 28, 'concert-bass-pizz-1-c1': 36.11, 'concert-bass-pizz-1-a1': 45.18 }), pan: .5, far: .34, gain: 1.24, ring: .95 },
  bowed: { takes: classical({ 'orchestra-bass-1-e0': 27.97, 'orchestra-bass-1-c1': 36.03, 'orchestra-bass-1-a1': 45.03 }), pan: .5, far: .45, gain: .57, many: 2, attack: .09, release: .2, low: 3200 },
  flute: { takes: classical({ 'flute-sustain-v3-c4': 72, 'flute-sustain-v3-e4': 76, 'orchestra-flute-1-a4': 81, 'orchestra-flute-1-c5': 84 }), pan: -.12, far: .55, gain: .5, attack: .03, release: .09 },
  oboe: { takes: winds('oboe', 'mf', [58, 67, 70, 73, 76, 79, 82, 85, 88, 91]), pan: .1, far: .5, gain: .53, attack: .018, release: .08 },
  clarinet: { takes: winds('clarinet', 'mf', thirds(50, 95)), pan: -.06, far: .5, gain: .45, attack: .022, release: .09 },
  bassoon: { takes: winds('bassoon', 'mf', thirds(34, 73)), pan: .16, far: .48, gain: .46, attack: .018, release: .08 },
  horns: { takes: winds('horn', 'mf', [36, 39, 42, 45]).concat(winds('horn', 'ff', thirds(48, 57)), winds('horn', 'mf', thirds(60, 75))), pan: -.34, far: .85, gain: .29, many: 2, attack: .035, release: .16, low: 3400 },
  brassy: { takes: winds('horn', 'ff', thirds(36, 75)), pan: -.34, far: .7, gain: .36, many: 2, attack: .012, release: .14, low: 8000 },
  trumpets: { takes: classical({ 'orchestra-trumpet-1-c3': 59.94, 'orchestra-trumpet-1-a#3': 70.02, 'orchestra-trumpet-1-d4': 73.99 }), pan: .26, far: .6, gain: .5, many: 2, attack: .008, release: .09, low: 9000 },
  trombones: { takes: winds('trombone', 'ff', [40, 42, 44, 46, 48, 50, 52, 54, 56, 58, 60, 62, 64, 66, 68, 70]), pan: .42, far: .6, gain: .4, attack: .014, release: .12, low: 5200 },
  tuba: { takes: winds('tuba', 'mf', [31, 34, 37, 43, 49, 52, 55, 58]), pan: .3, far: .5, gain: .46, attack: .012, release: .11 },
  harp: { takes: NYLON.map(midi => ({ file: `${DIR}chicken-nylon-v1/nylon-${midi}`, midi })), pan: -.4, far: .5, gain: .6, ring: 2.6, low: 7600 },
  marimba: { takes: ([['c2', 48.09], ['c4', 72.04], ['c6', 96.03]] as const).map(([note, midi]) => ({ file: `${DIR}chicken-band-v1/marimba-1-${note}`, midi })), pan: .22, far: .4, gain: .87, ring: .9 },
  choir: { takes: ([['a2', 45.01], ['d3', 49.99], ['g3', 55.03], ['c4', 60.02], ['f4', 65]] as const).map(([note, midi]) => ({ file: `${DIR}chicken-voices-v1/aah-0-${note}`, midi })), pan: 0, far: .9, gain: .29, many: 3, attack: .12, release: .3, low: 4200 },
} satisfies Record<string, Player>
export type Who = keyof typeof PLAYERS | 'celesta' | 'bells' | 'timpani'

const BATTERY = {
  bumbo: `${DIR}chicken-classical-v1/concert-bass-drum-5-hit`, soft: `${DIR}chicken-classical-v1/concert-bass-drum-3-hit`,
  plates: `${DIR}chicken-classical-v1/concert-cymbal-mf-hit`, crash: `${DIR}chicken-drumkit-v1/crash-2-0`, splash: `${DIR}chicken-drumkit-v1/splash-2-0`, tamtam: `${DIR}chicken-classical-v1/concert-tam-tam-p-hit`,
  snare: `${DIR}chicken-drumkit-v1/snare-1-0`, snare2: `${DIR}chicken-drumkit-v1/snare-1-1`, light: `${DIR}chicken-drumkit-v1/snare-0-0`, light2: `${DIR}chicken-drumkit-v1/snare-0-1`,
  triangle: `${DIR}chicken-patio-v1/triangle-open-0`, wood: `${DIR}chicken-patio-v1/woodblock-0`, stick: `${DIR}chicken-patio-v1/sidestick-0`, jingle: `${DIR}chicken-patio-v1/platinela-1`, tambourine: `${DIR}chicken-percussion-v1/tambourine-0`,
  tom: `${DIR}chicken-drumkit-v1/floor-1-0`, tom2: `${DIR}chicken-drumkit-v1/floor-1-1`,
} as const
export type Struck = keyof typeof BATTERY
/** Every recording the orchestra needs, without its extension. */
export const RECORDINGS: string[] = [...new Set([...Object.values(PLAYERS as Record<string, Player>).flatMap(p => [...p.takes, ...(p.again ?? [])].map(t => t.file)), ...Object.values(BATTERY)])]

// ---------- struck metal and skin, made by hand ----------
/** What rings when something is struck: [Hz, level, the seconds it takes to fall to a third] of each of its voices. */
export type Voices = readonly (readonly [number, number, number])[]
export function ringing(seconds: number, voices: Voices, { attack = .0008, seed = 1 } = {}) {
  const out = new Float32Array(Math.ceil(seconds * RATE)), chance = dice(seed)
  for (const [f, level, fall] of voices) {
    if (f > RATE * .45) continue
    // (a turning point: the sine without computing it every time)
    const w = 2 * Math.PI * f / RATE, c = Math.cos(w), s = Math.sin(w), k = Math.exp(-1 / (fall * RATE)), n = Math.min(out.length, Math.ceil(fall * 9 * RATE))
    let x = 1, y = 0
    const turn = chance() * Math.PI * 2; x = Math.cos(turn); y = Math.sin(turn)
    for (let i = 0; i < n; i++) { out[i] += y * level; const nx = (x * c - y * s) * k; y = (x * s + y * c) * k; x = nx }
  }
  const up = Math.max(1, Math.round(attack * RATE)), down = Math.min(out.length, Math.round(.01 * RATE))
  for (let i = 0; i < up; i++) out[i] *= i / up
  for (let i = 0; i < down; i++) out[out.length - 1 - i] *= i / down
  return out
}
const kept = new Map<string, Float32Array>()
export const once = (key: string, make: () => Float32Array) => { let s = kept.get(key); if (!s) kept.set(key, s = make()); return s }
/** A small hammer on a steel plate over a wooden box: the note, two octaves above it, and the knock. */
const celesta = (midi: number) => once(`celesta ${midi}`, () => { const f = hz(midi), long = .95 * (523 / f) ** .45; return ringing(Math.min(3.4, long * 4), [[f, .8, long], [f * 1.0016, .3, long * .8], [f * 4.02, .16, long * .16], [f * 8.1, .05, .03], [f * 2.71, .04, .05], [410, .1, .012]], { attack: .0012, seed: midi }) })
/** A tubular bell, heard an octave below what it sounds. */
const bell = (midi: number) => once(`bell ${midi}`, () => { const f = hz(midi), long = 1.5 * (523 / f) ** .5; return ringing(Math.min(5, long * 3.2), [[f * .5, .16, long * 1.1], [f, .55, long], [f * 1.003, .25, long * .9], [f * 1.51, .34, long * .7], [f * 2.02, .42, long * .5], [f * 2.76, .2, long * .32], [f * 3.42, .14, long * .22], [f * 4.3, .1, long * .14], [f * 5.6, .06, long * .08]], { attack: .001, seed: midi }) })
/** A kettledrum: the skin's voices are nearly in tune, and the felt gives it a soft start. */
const kettle = (midi: number) => once(`kettle ${midi}`, () => {
  const f = hz(midi), out = ringing(2.2, [[f, .95, .42], [f * 1.004, .3, .5], [f * 1.5, .55, .3], [f * 1.99, .34, .2], [f * 2.44, .2, .13], [f * 2.9, .12, .09], [f * .86, .28, .06], [f * 3.4, .07, .05]], { attack: .003, seed: midi })
  const chance = dice(midi), felt = new Filter('low', 900, .7); for (let i = 0; i < .05 * RATE; i++) out[i] += felt.next(chance() * 2 - 1) * Math.exp(-i / (.009 * RATE)) * .5
  return out
})

// ---------- playing ----------
/** [the story's second, how long it sounds (s), the note, how strong (0 to 1)] */
export type Note = readonly [at: number, long: number, midi: number, strong: number]
type Ready = { buffer: Float32Array; midi: number; level: number; lead: number }
const measured = new WeakMap<Float32Array, { level: number; lead: number; peak: number }>()
/** How loud a recording is and when it really starts. */
export function measure(d: Float32Array) {
  let m = measured.get(d)
  if (m) return m
  const step = 240
  const env: number[] = []
  for (let i = 0; i + step < d.length; i += step) { let s = 0; for (let k = 0; k < step; k++) s += d[i + k] ** 2; env.push(Math.sqrt(s / step)) }
  const top = Math.max(...env), on = env.findIndex(v => v > top * .07), body = env.slice(on, on + 90), peak = d.reduce((a, v) => Math.max(a, Math.abs(v)), 0)
  m = { level: Math.sqrt(body.reduce((a, v) => a + v * v, 0) / body.length), lead: Math.max(0, on * step / RATE - .003), peak }
  measured.set(d, m)
  return m
}
const HALL = 'hall' as const

export function orchestra(d: Desk) {
  const chance = dice(3), turns = new Map<string, number>()
  const pick = (p: Player, who: string, midi: number, other: number): Ready => {
    const n = (turns.get(who) ?? 0) + 1; turns.set(who, n)
    const list = p.again && n % 2 ? p.again : p.takes, near = [...list].sort((a, b) => Math.abs(a.midi - midi) - Math.abs(b.midi - midi)), take = near[Math.min(other, near.length - 1)], buffer = d.sample(take.file), m = measure(buffer)
    return { buffer, midi: take.midi, level: m.level, lead: m.lead }
  }
  /** one note; `how` changes the chair, the sound or the place */
  function note(who: Who, at: number, long: number, midi: number, strong = .7, how: How = {}) {
    const loud = Math.max(.02, strong) ** 1.6
    if (who === 'celesta' || who === 'bells' || who === 'timpani') {
      const [sound, pan, far, gain] = who === 'celesta' ? [celesta(midi), -.3, .55, .11] : who === 'bells' ? [bell(midi), .2, .7, .085] : [kettle(midi), .06, .6, .13]
      d.play('music', sound, at, { pan, room: { [HALL]: far }, ...how, gain: gain * loud * (how.gain ?? 1), long: who === 'timpani' ? Math.max(long, .5) : undefined, release: .3 })
      return
    }
    const p: Player = PLAYERS[who], many = p.many ?? 1
    for (let i = 0; i < many; i++) {
      // (the others of the group: another recording of the note when there is one near, a little later, out of tune and to the side)
      const r = pick(p, who, midi, i && many > 1 ? i % 2 : 0), off = i ? (i % 2 ? 1 : -1) * (5 + chance() * 5) : (chance() - .5) * 3, late = p.ring ? i * .006 + chance() * .004 : i * .011 + chance() * .008
      const rate = 2 ** ((midi - r.midi + off / 100) / 12), gain = (how.gain ?? 1) * p.gain * loud * .09 / r.level / Math.sqrt(many)
      const pull = p.ring ? 0 : Math.min(.03, (p.attack ?? .02) * .5), lasts = p.ring ? Math.max(Math.min(p.ring, (r.buffer.length / RATE - r.lead) / rate), .12) : long + (p.release ?? .1) * .7
      d.play('music', r.buffer, at - pull + late, {
        attack: p.ring ? .001 : (p.attack ?? .02) * (long < .2 ? .5 : 1), release: p.ring ? Math.min(.25, lasts * .5) : p.release ?? .1, low: p.low === undefined ? undefined : p.low * (.55 + .6 * strong), room: { [HALL]: p.far },
        ...how, from: r.lead, long: Math.min(lasts, (r.buffer.length / RATE - r.lead) / rate), rate: typeof how.rate === 'number' ? rate * how.rate : how.rate ? how.rate.map(([t, v]) => [t, v * rate] as const) : rate,
        pan: how.pan ?? clamp(p.pan + (i - (many - 1) / 2) * .16, -1, 1), gain,
      })
    }
  }
  const play = (who: Who, notes: readonly Note[], how: How = {}) => { for (const [at, long, midi, strong] of notes) note(who, at, long, midi, strong, how) }
  /** something of the battery; its loudest instant is `gain` */
  function strike(what: Struck, at: number, gain = .5, how: How = {}) {
    const b = d.sample(BATTERY[what]), m = measure(b)
    d.play('music', b, at, { pan: what === 'triangle' ? -.55 : what.startsWith('snare') || what.startsWith('light') ? -.14 : .08, room: { [HALL]: .45 }, ...how, from: m.lead + (how.from ?? 0), gain: gain / m.peak })
  }
  /** a roll that grows (or dies): `a` and `b`, its level at both ends */
  function roll(what: 'snare' | 'timpani' | 'plates' | 'tambourine', from: number, to: number, a: number, b: number, midi = 38) {
    const per = what === 'plates' ? 13 : what === 'timpani' ? 15 : 23
    for (let i = 0, at = from; at < to; i++, at += (1 / per) * (.9 + chance() * .2)) {
      const k = (at - from) / (to - from), v = a * (b / a) ** k * (.86 + chance() * .28)
      if (what === 'timpani') d.play('music', kettle(midi), at, { gain: .1 * v, pan: .06, long: .32, release: .2, room: { [HALL]: .6 } })
      else if (what === 'plates') strike('plates', at, .16 * v, { low: 1500 + 6500 * k * b, attack: .02, long: .9, release: .6, room: { [HALL]: .5 } })
      else strike(what === 'snare' ? (i % 2 ? 'light' : 'light2') : 'tambourine', at, .3 * v, { rate: .97 + chance() * .06 })
    }
  }
  return { note, play, strike, roll }
}
export type Orchestra = ReturnType<typeof orchestra>

// ---------- the score ----------
/** The parts of the waltz's score, by the player who has them in it (SCORE_PARTS), and its melody. */
export const LINES = { melody: -1, basses: 0, chords: 1, cellos: 2, flute: 3, oboe: 4, clarinet: 5, horns: 6, trumpets: 7, trombones: 8, bumbo: 9, snare: 10, plates: 11, celesta: 12 } as const
export type Line = keyof typeof LINES
/** The notes of one line, from one bar of a bank to another, with the first of them at the second `at`; `bar`: how long
 * a bar lasts. Drums have the note 0. */
export function score(bank: number, line: Line, at: number, bar: number, from = 0, to = 16, { up = 0, strong = 1 } = {}): Note[] {
  const text = line === 'melody' ? SCORE_BANKS[bank].melody : SCORE_BANKS[bank].parts[LINES[line]]
  if (!text) return []
  return text.split(',').map(n => n.split(' ').map(Number)).filter(([start]) => start >= from * SCORE_TICKS && start < to * SCORE_TICKS)
    .map(([start, long, midi, level]) => [at + (start / SCORE_TICKS - from) * bar, long / SCORE_TICKS * bar, midi ? midi + up : 0, level / 100 * strong] as const)
}
const NAMES: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }
export const midiOf = (name: string) => { const [, letter, sign, octave] = /^([a-g])([#b]?)(-?\d)$/.exec(name)!; return NAMES[letter] + (sign === '#' ? 1 : sign === 'b' ? -1 : 0) + (Number(octave) + 1) * 12 }
/** A tune in note names and lengths ("g4:2 b4+d5:1 .:1"); marks: ! strong, ' soft, s short. `unit`: the seconds of a 1. */
export function tune(text: string, at: number, unit: number, { strong = .7, up = 0, gate = .95 } = {}): Note[] {
  const out: Note[] = []
  let t = at
  for (const token of text.split(/[\s|]+/).filter(Boolean)) {
    const [, names, long, marks] = /^([^:]+):([\d.]+)(.*)$/.exec(token)!
    if (names !== '.') for (const name of names.split('+')) out.push([t, Number(long) * unit * (marks.includes('s') ? .45 : gate), midiOf(name) + up, clamp(strong + (marks.includes('!') ? .2 : 0) - (marks.includes("'") ? .2 : 0), .05, 1)])
    t += Number(long) * unit
  }
  return out
}
/** A run of notes from one second to another, each a little stronger (or weaker) than the one before. */
export const run = (notes: readonly number[], from: number, to: number, a: number, b: number, long = .3): Note[] => notes.map((midi, i) => [from + (to - from) * i / notes.length, long, midi, a + (b - a) * i / Math.max(1, notes.length - 1)])
/** The notes of a scale between two of them, going up or down. */
export function scale(from: number, to: number, steps: readonly number[]) {
  const up = to > from, out: number[] = []
  for (let m = from; up ? m <= to : m >= to; m += up ? 1 : -1) if (steps.includes(((m % 12) + 12) % 12)) out.push(m)
  return out
}
export const G_MAJOR = [7, 9, 11, 0, 2, 4, 6], D_SEVEN = [2, 6, 9, 0], CHROMATIC = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
export const fade = (from: number, to: number, a = 1, b = 0): Points => [[from, a], [to, b]]
export { db }
