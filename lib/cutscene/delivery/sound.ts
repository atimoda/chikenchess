// The sound of "A entrega". The waltz is the Dortmund 1966 one, in four stems: it plays far away while there is still a
// world, and on the road the instruments leave one by one until only the engine is left. It comes back broken when Ken
// drives. The rest (rain, engine, doorbell, steps, metal) is made here, with no files.
import { chanceAt, cutsceneSeconds, sceneStart } from '../timeline'
import { DELIVERY_SCENES, DOOR, DRIVE, GRAB, OPENING, RIDE } from './scenes'

const DIR = '/samples/cutscene-delivery-v1'
/** `leaves`: the second of the road in which this stem stops being heard */
const STEMS = [
  { file: 'winds', leaves: 3, level: 1 }, { file: 'brass', leaves: 5.5, level: 1 }, { file: 'violins', leaves: 9.2, level: 1 }, { file: 'strings', leaves: 12.8, level: 1.1 },
] as const

type Hit = { type?: BiquadFilterType; hz?: number; to?: number; q?: number; peak?: number; attack?: number; decay?: number }
type Tone = { type?: OscillatorType; hz?: number; to?: number; peak?: number; attack?: number; decay?: number; into?: AudioNode }

export async function loadDeliverySound(ctx: BaseAudioContext) {
  return Promise.all([...STEMS.map(s => s.file), 'waltz'].map(async file => ctx.decodeAudioData(await (await fetch(`${DIR}/${file}.mp3`)).arrayBuffer())))
}

function buffer(ctx: BaseAudioContext, seconds: number, fill: (t: number, i: number) => number) {
  const out = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate), data = out.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = fill(i / ctx.sampleRate, i)
  return out
}

/** Writes every sound of the story from the instant `at`, which is its second `from`. */
export function playDeliverySound(ctx: BaseAudioContext, out: AudioNode, buffers: AudioBuffer[], at: number, from: number) {
  const S = (id: string) => sceneStart(DELIVERY_SCENES, id), end = cutsceneSeconds(DELIVERY_SCENES)
  const when = (story: number) => at + Math.max(0, story - from), past = (story: number) => story < from - .02
  const master = ctx.createGain(); master.gain.value = .9
  const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -10; limit.ratio.value = 8; limit.attack.value = .004; limit.release.value = .2
  master.connect(limit).connect(out)
  const noise = buffer(ctx, 3, () => Math.random() * 2 - 1)

  /** follows [story second, value] points, in straight lines; a jump to the middle finds the value it would have */
  const follow = (param: AudioParam, points: readonly (readonly [number, number])[]) => {
    const value = (s: number) => { for (let i = 1; i < points.length; i++) if (s <= points[i][0]) { const [a, va] = points[i - 1], [b, vb] = points[i]; return s <= a ? va : va + (vb - va) * (s - a) / (b - a) } return points[points.length - 1][1] }
    param.setValueAtTime(value(from), at)
    for (const [s, v] of points) if (s > from) param.linearRampToValueAtTime(v, when(s))
  }
  const chain = (...nodes: AudioNode[]) => { for (let i = 1; i < nodes.length; i++) nodes[i - 1].connect(nodes[i]); return nodes[0] }
  const gain = (v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g }
  const filter = (type: BiquadFilterType, frequency: number, q = .7) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = q; return f }
  const loop = (b: AudioBuffer, start: number, stop: number, rate = 1) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; if (stop > from) { s.start(when(start)); s.stop(when(stop)) } return s }
  /** plays `b` from the story's second `start`, or from its middle when the story is already past it */
  const tape = (b: AudioBuffer, start: number, stop: number) => { const s = ctx.createBufferSource(); s.buffer = b; if (stop > from) { s.start(when(start), Math.max(0, from - start)); s.stop(when(stop)) } return s }
  const envelope = (g: GainNode, start: number, peak: number, attack: number, decay: number) => { const w = when(start); g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(peak, w + attack); g.gain.exponentialRampToValueAtTime(.0001, w + attack + decay) }
  const hit = (start: number, { type = 'bandpass', hz = 800, to = hz, q = 1, peak = .3, attack = .004, decay = .2 }: Hit) => {
    if (past(start)) return
    const s = ctx.createBufferSource(), f = filter(type, hz, q), g = gain(); s.buffer = noise; s.loop = true
    f.frequency.setValueAtTime(hz, when(start)); f.frequency.exponentialRampToValueAtTime(to, when(start) + attack + decay)
    envelope(g, start, peak, attack, decay); chain(s, f, g, master); s.start(when(start), chanceAt(start) * 2); s.stop(when(start) + attack + decay + .05)
  }
  const tone = (start: number, { hz = 440, to = hz, type = 'sine', peak = .2, attack = .005, decay = .4, into = master }: Tone) => {
    if (past(start)) return
    const o = ctx.createOscillator(), g = gain(); o.type = type
    o.frequency.setValueAtTime(hz, when(start)); if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, when(start) + attack + decay)
    envelope(g, start, peak, attack, decay); chain(o, g, into); o.start(when(start)); o.stop(when(start) + attack + decay + .05)
  }
  const cluck = (start: number, peak = .1, hz = 620, long = .11) => { const f = filter('bandpass', hz * 2.2, 1.4); f.connect(master); tone(start, { hz, to: hz * 1.5, type: 'sawtooth', peak: peak * 2, decay: long, into: f }) }

  // ---- rain: open air, then through the slats, then almost gone
  const rain = gain(), dull = filter('lowpass', 6000), road = S('road'), door = S('doorbell'), gun = S('pistol'), eyes = S('eyes'), drive = S('drive'), open = S('opening')
  chain(loop(buffer(ctx, 3, (t, i) => (Math.random() * 2 - 1) * (.55 + (chanceAt(Math.floor(i / 90)) > .985 ? .45 : 0))), 0, end), filter('highpass', 700), dull, rain, master)
  follow(rain.gain, [[0, 0], [1.4, .085], [S('ride') - .3, .075], [S('ride') + .4, .12], [road - .3, .12], [road + .4, .06], [door, .035], [gun, .03], [eyes, .045], [drive, .06], [open, .07], [open + 1.5, .1], [end - .7, .1], [end, .02]])
  follow(dull.frequency, [[0, 3500], [S('ride') - .1, 3500], [S('ride') + .3, 7000], [road, 7000], [road + .3, 1500], [door - .1, 1500], [door + .2, 5200], [eyes, 5200], [eyes + .2, 1400], [drive, 1400], [drive + .2, 7000]])

  // ---- the waltz, from an old radio far away, losing its players
  const radio = filter('highpass', 190), radioLow = filter('lowpass', 3400), far = gain()
  chain(radio, radioLow, far, master)
  follow(far.gain, [[0, .3], [2, .62], [S('ride'), .55], [S('ride') + 5, .4], [road, .5], [road + 9, .5], [road + 13, .4]])
  follow(radioLow.frequency, [[0, 2600], [S('ride'), 3200], [road, 3000], [road + 12.8, 900]])
  for (const [i, stem] of STEMS.entries()) {
    const g = gain(), leaves = road + stem.leaves
    follow(g.gain, [[0, stem.level], [leaves, stem.level], [leaves + .9, 0]])
    const s = tape(buffers[i], 0, leaves + 1.4)
    if (leaves + 1.4 > from) follow(s.playbackRate, [[0, 1], [leaves + .2, 1], [leaves + 1.2, .82]])
    chain(s, g, radio)
  }

  // ---- the engine: one chug every ninth of a second at rest
  const chug = buffer(ctx, 16 / 9, t => { const p = (t * 9) % 1, n = Math.floor(t * 9), body = Math.sin(2 * Math.PI * (46 + (n % 4 === 0 ? 5 : 0)) * p / 9 * 2.1) * Math.exp(-p * 3.2); return body * (.75 + chanceAt(n) * .25) + (Math.random() * 2 - 1) * .3 * Math.exp(-p * 9) + .16 * Math.sin(2 * Math.PI * 27 * t) })
  const ride = S('ride'), engineOn = ride + RIDE.catches, crash = drive + DRIVE.crash
  const engine = gain(), low = filter('lowpass', 900), motor = loop(chug, engineOn, crash + 1.7)
  chain(motor, low, engine, master)
  follow(engine.gain, [[engineOn, .1], [engineOn + .2, .5], [ride + RIDE.leaves + 1, .42], [road - .4, .16], [road + .4, .26], [road + 13, .4], [door, .34], [door + 2, .13], [gun, .13], [gun + .2, .16], [eyes, .16], [eyes + .3, .1], [drive, .12], [drive + DRIVE.goes, .16], [drive + DRIVE.goes + .8, .5], [crash, .55], [crash + .15, .3], [crash + 1.5, 0]])
  follow(low.frequency, [[engineOn, 900], [road, 900], [road + .3, 420], [door, 420], [door + .3, 800], [eyes, 700], [eyes + .2, 300], [drive, 350], [drive + .2, 1000], [drive + 3, 2200], [crash, 2200], [crash + 1.4, 400]])
  if (crash + 1.7 > from) follow(motor.playbackRate, [[engineOn, 1.7], [engineOn + .5, 1], [ride + RIDE.leaves, 1], [ride + RIDE.leaves + 1.8, 1.45], [road, 1.35], [door, 1.3], [door + 1.8, .9], [drive + DRIVE.goes, .9], [drive + DRIVE.goes + 1.5, 2.6], [crash - .1, 3], [crash + .2, 1.1], [crash + 1.6, .25]])
  for (const [i, tries] of RIDE.tries.entries()) for (let n = 0; n < 6; n++) { const s = ride + tries + n * .085; hit(s, { type: 'lowpass', hz: 420 - i * 20, peak: .3, decay: .05 }); tone(s, { hz: 95 + n * 3, type: 'sawtooth', peak: .05, decay: .05 }) }

  // ---- three windows: corn in the trough, pecks, thunder far away
  for (let n = 0; n < 44; n++) hit(.3 + n * .06 + chanceAt(n) * .05, { hz: 2600 + chanceAt(n + 9) * 2600, q: 5, peak: .05, decay: .025 })
  for (let n = 0; n < 9; n++) hit(1.5 + n * .42, { hz: 1300, q: 5, peak: .09, decay: .03 })
  cluck(1.1, .05); cluck(1.35, .06, 560); cluck(4.7, .04, 520)
  hit(13.2, { type: 'lowpass', hz: 190, to: 60, peak: .6, attack: .5, decay: 2.6 })
  // ---- the ride: steps, a hen in the box, somebody small, the door
  for (const s of [.25, .62, .99, 1.36, 2.5, 2.87, 3.24]) hit(ride + s, { type: 'lowpass', hz: 620, to: 200, peak: .16, decay: .09 })
  for (let n = 0; n < 5; n++) hit(ride + 1.55 + n * .11, { hz: 900, q: 1.2, peak: .12, attack: .02, decay: .06 })
  cluck(ride + 1.6, .1, 760, .18); cluck(ride + 2.2, .06)
  hit(ride + 2.24, { type: 'lowpass', hz: 300, peak: .4, decay: .12 }); hit(ride + 3.62, { type: 'lowpass', hz: 700, to: 120, peak: .4, decay: .12 }); hit(ride + RIDE.leaves, { hz: 1700, to: 900, q: 8, peak: .06, attack: .1, decay: .5 })
  // ---- the road: loose boards, a lamp going by, the steps of a crowd that says nothing
  for (let n = 0; n < 13; n++) hit(road + .8 + n * 1.17 + chanceAt(n) * .4, { hz: 520 + chanceAt(n + 3) * 300, q: 4, peak: .09, decay: .06 })
  for (let n = 0; n < 34; n++) hit(road + 5 + n * .3 + chanceAt(n) * .16, { type: 'lowpass', hz: 430, to: 160, peak: .05 + n * .0022, decay: .1 })
  // ---- the doorbell
  for (let n = 0; n < 5; n++) hit(door + 1.95 + n * .42, { type: 'lowpass', hz: 700, to: 240, peak: .24, decay: .1 })
  const bell = (start: number, hz: number, decay: number) => { for (const [k, p] of [[1, .2], [2.01, .07], [3.02, .045], [4.2, .02]]) tone(start, { hz: hz * k, peak: p, decay: decay / k ** .5 }) }
  bell(door + DOOR.ding, 659.3, 1.1); bell(door + DOOR.dong, 523.3, 2.6)
  hit(door + DOOR.opens, { hz: 480, to: 900, q: 14, peak: .5, attack: .3, decay: .8 })
  tone(door + DOOR.opens + .1, { hz: 210, to: 330, type: 'sawtooth', peak: .012, attack: .3, decay: .7 })
  const bite = door + DOOR.bite
  hit(bite, { type: 'lowpass', hz: 900, to: 120, peak: .8, decay: .22 }); tone(bite, { hz: 95, to: 40, peak: .5, decay: .35 }); hit(bite + .34, { type: 'lowpass', hz: 300, to: 70, peak: .6, decay: .25 })
  for (let n = 0; n < 7; n++) { cluck(door + DOOR.flees + n * .17, .15 - n * .017, 800 + (n % 2) * 180, .12); hit(door + DOOR.flees + .05 + n * .14, { hz: 1000, q: 1, peak: .14 - n * .015, attack: .02, decay: .07 }) }
  hit(door + DOOR.slides, { hz: 2400, to: 1500, q: 5, peak: .34, attack: .05, decay: .95 }); hit(door + DOOR.slides, { hz: 5200, to: 3600, q: 7, peak: .16, attack: .03, decay: .8 })
  for (const s of [.02, .13]) tone(door + DOOR.stops + s, { hz: 1870, type: 'triangle', peak: .07, decay: .25 })
  // ---- the pistol: small steps on wood, a grab, somebody turns
  for (const s of [.9, 1.15, 1.5]) hit(gun + s, { hz: 1100, q: 3, peak: .08, decay: .04 })
  for (const [s, hz] of [[GRAB.takes, 2100], [GRAB.takes + .09, 1500], [GRAB.back, 1300], [GRAB.back + .16, 900]]) { hit(gun + s, { hz, q: 4, peak: .24, decay: .05 }); tone(gun + s, { hz: hz * 1.1, type: 'triangle', peak: .04, decay: .12 }) }
  tone(gun + 1.6, { hz: 300, to: 520, type: 'triangle', peak: .03, attack: 1.2, decay: 1.2 })
  for (const [i, s] of [3.3, 4.4, 5.4, 6.3, 7.1].entries()) hit(gun + s, { type: 'lowpass', hz: 420, to: 130, peak: .3 + i * .06, decay: .16 })
  // ---- the eyes: breath and steps that come closer
  for (let n = 0; n < 5; n++) { hit(eyes + .6 + n * 2.2, { hz: 1300, to: 700, q: .8, peak: .06, attack: .45, decay: .7 }); hit(eyes + 1.9 + n * 1.95, { hz: 1900, to: 1200, q: .9, peak: .045, attack: .35, decay: .6 }) }
  for (let n = 0; n < 23; n++) hit(eyes + .5 + n * .5 + chanceAt(n + 5) * .12, { type: 'lowpass', hz: 380 + n * 12, to: 130, peak: .1 + n * .013, decay: .15 })
  tone(eyes + 8.2, { hz: 82, to: 98, type: 'triangle', peak: .16, attack: 3.4, decay: .5 })
  // ---- Ken drives: the whole orchestra at once, too fast and out of tune
  const tune = tape(buffers[4], drive + DRIVE.goes, crash), loud = gain(), wobble = ctx.createOscillator(), depth = gain(26)
  chain(tune, loud, master); wobble.frequency.value = 2.7; chain(wobble, depth); depth.connect(tune.detune)
  if (crash > from) {
    wobble.start(at); wobble.stop(when(crash))
    follow(loud.gain, [[drive + DRIVE.goes, .3], [drive + DRIVE.goes + .5, .95], [crash - .01, .95], [crash, 0]])
    follow(tune.playbackRate, [[drive + DRIVE.goes, .7], [drive + DRIVE.goes + .9, 1.28], [drive + DRIVE.spins, 1.32], [crash, 1.6]])
  }
  hit(drive + DRIVE.lands, { type: 'lowpass', hz: 500, to: 120, peak: .6, decay: .12 }); hit(drive + DRIVE.goes, { hz: 1500, to: 2600, q: 6, peak: .35, attack: .05, decay: .8 })
  for (const s of [2.9, 3.9, 4.7, 5.3, 6.3, 6.9, 7.4, 8.3, 8.9]) { hit(drive + s, { type: 'lowpass', hz: 700, to: 130, peak: .5, decay: .13 }); tone(drive + s + .02, { hz: 300, to: 1300, type: 'sine', peak: .09, attack: .02, decay: .6 }) }
  for (const s of [3.4, 5.6, 7.7]) { hit(drive + s, { hz: 3000, q: 3, peak: .3, decay: .1 }); for (const hz of [780, 1270, 2090]) tone(drive + s, { hz, type: 'triangle', peak: .08, decay: .5 }) }
  hit(drive + DRIVE.spins, { hz: 1300, to: 2100, q: 9, peak: .7, attack: .2, decay: 2 }); hit(drive + DRIVE.spins + .3, { hz: 900, to: 1700, q: 11, peak: .5, attack: .3, decay: 1.6 })
  for (let n = 0; n < 12; n++) cluck(drive + 2 + n * .63 + chanceAt(n) * .3, .09, 700 + chanceAt(n + 2) * 400, .12)
  hit(crash, { type: 'lowpass', hz: 3800, to: 90, peak: 1.3, decay: 1.1 }); hit(crash, { hz: 2600, to: 1200, q: 1, peak: .7, decay: .4 }); tone(crash, { hz: 80, to: 30, peak: .8, decay: .8 })
  for (const hz of [310, 517, 841, 1360]) tone(crash + .02, { hz, type: 'triangle', peak: .1, decay: 1.4 })
  tone(crash + .15, { hz: 420, to: 1250, peak: .06, attack: .4, decay: .5 }); hit(crash + 1.5, { type: 'lowpass', hz: 600, to: 120, peak: .5, decay: .16 }); cluck(crash + 1.55, .12, 700, .2)
  hit(drive + DRIVE.breaks, { hz: 620, to: 1100, q: 12, peak: .5, attack: .3, decay: .3 }); hit(drive + DRIVE.falls, { type: 'lowpass', hz: 1100, to: 80, peak: .9, decay: .4 }); tone(drive + DRIVE.falls, { hz: 70, to: 36, peak: .5, decay: .4 })
  // steam from the radiator, while everything else goes quiet
  hit(crash + .6, { type: 'highpass', hz: 3800, peak: .06, attack: .6, decay: 4.5 })
  // ---- the game begins: a lamp that hesitates, eight steps down the ramp, and only the rain
  for (const s of [0, .1, .19, .33]) hit(open + OPENING.lamp + s, { type: 'highpass', hz: 4200, peak: .1, decay: .035 })
  tone(open + OPENING.lamp + .35, { hz: 100, type: 'sawtooth', peak: .012, attack: .1, decay: 3.4 })
  for (let n = 0; n < 6; n++) hit(open + OPENING.walks + .1 + n * .3, { hz: n < 4 ? 520 : 900, q: 3, peak: .16, decay: .06 })
  for (let n = 0; n < 5; n++) hit(open + .4 + n * 1.2, { hz: 1900, to: 1200, q: 9, peak: .07, decay: .06 })
}
