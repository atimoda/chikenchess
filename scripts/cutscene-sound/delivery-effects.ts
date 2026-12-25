// What is heard of everything that moves in "A entrega", at the instant it moves (beats.ts and the scenes), from the
// side of the picture it is on. The hens speak with the game's own voices; nobody says a word.
import { ABOVE as A, BAR, CHASE as Z, CRASH as K, DOOR as D, EYES as E, GROUND as G, RIDE as R, ROAD, TOWN as T, WINDOWS as W } from '../../lib/cutscene/delivery/beats'
import { clamp, dice, hz, type Desk, type How, type Points, type Sound } from './desk'
import { AT } from './delivery-music'
import { crowd, held, relay } from './delivery-weather'
import * as F from './foley'
import { measure, once, ringing, score } from './orchestra'
import * as V from './voices'

/** What a scene needs: its own seconds, and the place that answers. */
function scene(d: Desk, start: number, room: How['room']) {
  const at = (points: Points) => points.map(([t, v]) => [start + t, v] as const), moved = (how: How): How => ({ ...how, ...(['level', 'pan', 'rate', 'low', 'high'] as const).reduce((o, k) => (Array.isArray(how[k]) ? { ...o, [k]: at(how[k] as Points) } : o), {}) })
  const put = (part: 'effects' | 'voices') => (sound: Sound, t: number, gain: number, how: How = {}) => d.play(part, sound, start + t, { gain, room, ...moved(how) })
  const make = put('effects'), say = put('voices')
  return {
    start, make, say,
    /** a hen's own voice; `gain`: its loudest instant */
    hen(kind: V.Hen, i: number, t: number, gain: number, how: How = {}) { const s = d.sample(V.HENS[kind][i % V.HENS[kind].length]), m = measure(s); d.play('voices', s, start + t, { gain: gain / m.peak, room, ...moved(how), from: m.lead }) },
    breath(i: number, t: number, gain: number, how: How = {}) { const s = d.sample(V.BREATHS[i % 5]); d.play('voices', s, start + t, { gain: gain / measure(s).peak, room, ...moved(how), from: measure(s).lead }) },
    /** the same thing again and again, each time another one: `per` seconds apart, from one second to another */
    steps(what: (seed: number) => Sound, from: number, to: number, per: number, gain: number, how: How | ((k: number, i: number) => How) = {}) { const n = Math.max(1, Math.round((to - from) / per)), chance = dice(from * 13 + start); for (let i = 0; i * per + from < to - .001; i++) { const { gain: more = 1, ...rest } = typeof how === 'function' ? how(i / n, i) : how; make(what(i % 7 + 1), from + i * per, gain * more * (.8 + .3 * chance()), { rate: .94 + chance() * .12, ...rest }) } },
  }
}
const claw = (s: number) => F.claw(s), nails = (s: number) => F.claw(s, true), shoe = (s: number) => F.shoe(s), paw = (s: number) => F.paw(s)
/** A paw in a puddle. */
const wet = (s: number) => once(`wet ${s}`, () => F.finish(F.over(F.over(F.samples(.4), F.paw(s), 0, .8), F.splash(.12, s), .004, .55)))
/** Metal that is dragged over stones, faster and then slower: `turns` a second. */
const scrape = (seconds: number, turns: number, seed = 1) => once(`scrape ${seconds} ${turns} ${seed}`, () => { const c = dice(seed), grain = Array.from({ length: 200 }, () => c() ** 2), k = (t: number) => clamp(1 - t / seconds); return F.finish(F.over(F.gust(seconds, t => k(t) ** 1.2 * (.3 + .7 * grain[Math.floor(t * 130) % 200]) * (.55 + .45 * Math.sin(2 * Math.PI * turns * (seconds - (seconds - t) * k(t)))), t => 1700 + 1900 * k(t), { q: 1.6, seed }), F.gust(seconds, t => k(t) ** 1.6 * grain[Math.floor(t * 90 + 7) % 200], 5200, { q: 2.4, seed: seed + 2 }), 0, .5)) })

// ---------- 1. the front of the house ----------
function windows(d: Desk) {
  const s = scene(d, AT.windows, { yard: .2 }), { make, say, hen, steps } = s, inside: How = { room: { room: .5 } }
  // the neon, tube by tube
  for (const [i, t] of [W.hen, W.first, W.second, W.clock].entries()) { make(F.click(i + 2, .02), t, .1, { pan: [-.1, -.25, .2, .45][i], rate: .8 }); make(F.spark(i + 3, .26), t + .02, .07, { pan: [-.1, -.25, .2, .45][i], high: 1500 }) }
  const lit = (t: number) => { let v = 0; for (const at of [W.hen, W.first, W.second]) { const k = t - at; v += k < 0 ? 0 : k < .5 ? ([1, 0, .5, 0, 0, 1, .2, 1, 0, 1][Math.floor(k * 20) % 10]) : .9 } return v / 3 }
  make(F.buzz(4.6, lit, 3), 0, .05, { level: [[2.2, 1], [3.8, 0]], room: { yard: .1 } }); make(F.buzz(2.4, () => 1, 4), 16.2, .03, { level: [[16.2, 0], [17.2, 1], [18.4, 1]], room: { yard: .1 } })
  // the corn goes to Chi
  make(F.tin(4), W.pours - .02, .03, { ...inside, pan: .1 }); make(F.corn(W.full - W.pours, 1), W.pours + .16, .24, { ...inside, pan: .22, high: 500 }); make(F.tin(6), 4.78, .035, { ...inside, pan: .1, rate: .8 })
  hen('soft', 2, 3.02, .12, { ...inside, pan: .3 }); hen('soft', 5, 3.2, .13, { ...inside, pan: .3 })
  for (const t of [3.625, 4.108, 4.591, 5.558, 6.01]) { make(F.peck(Math.round(t * 10) % 7 + 1), t, .15, { ...inside, pan: .24 }); make(F.peck(Math.round(t * 10) % 5 + 2), t + .11, .08, { ...inside, pan: .24, rate: 1.1 }) }
  hen('murmur', 2, 4.86, .07, { ...inside, pan: .3 }); hen('soft', 13, 6.16, .11, { ...inside, pan: .3 })
  // Pig hopes; one kernel, and it is not much
  say(V.grunt(150, 210, .13, 2), 3.1, .09, { ...inside, pan: -.35 }); make(F.sniff(.13, 2), 3.72, .07, { ...inside, pan: -.35 }); make(F.sniff(.15, 3), 3.95, .08, { ...inside, pan: -.35 }); say(V.grunt(170, 260, .2, 4), 4.58, .15, { ...inside, pan: -.35 })
  make(F.shell(3), W.kernel - .42, .06, { ...inside, pan: .1, rate: 2.1 }); for (const [i, t] of [0, .13, .215, .27].entries()) make(F.tin(9), W.kernel + t, [.16, .06, .034, .02][i], { ...inside, pan: -.12, rate: 1.9 + i * .06, long: .4, release: .3 })
  say(V.grunt(120, 88, .24, 5), 5.78, .1, { ...inside, pan: -.35 }); say(V.belly(1.25, 2), W.growls, .24, { ...inside, pan: -.35 }); say(V.grunt(98, 70, .5, 7), 6.95, .1, { ...inside, pan: -.35, level: [[6.95, 1], [7.45, .4]] })
  steps(shoe, 5.15, 8.3, .51, .07, k => ({ ...inside, pan: -.1 - k * .4, low: 1700, gain: 1 - k * .6 })); steps(claw, 6.35, 8.4, .2857, .055, k => ({ ...inside, pan: .1 + k * .3, gain: 1 - k * .3 }))
  // Ken is free, and wet
  steps(wet, 7, 8.75, .1543, .1, k => ({ pan: -.45 + k * .7, gain: .5 + k * .5 })); make(F.paw(3), 8.92, .1, { pan: .18 }); make(F.rustle(.16, 4, 1800), 9.02, .05, { pan: .18 })
  make(F.whoosh(.4, .6, 380, 1500, 3), 9.14, .09, { pan: .2 }); make(F.splash(1, 1), W.puddle, .5, { pan: .2, room: { yard: .35 } }); make(F.splash(.5, 4), W.puddle + .04, .2, { pan: -.05 }); hen('loud', 2, W.puddle + .13, .2, { pan: -.4 }); say(V.fox([[0, 560], [.05, 820], [.13, 640]], 2), 9.74, .12, { pan: .2 }); say(V.fox([[0, 620], [.05, 900], [.12, 700]], 3), 9.92, .1, { pan: .2 })
  make(F.flap(.57, 14.6, 3), W.shakes, .3, { pan: .2 }); make(F.rustle(.55, 6, 2600), W.shakes, .13, { pan: .2 }); for (let i = 0; i < 11; i++) make(F.ping(i + 1), W.shakes + .12 + i * .047, .035, { pan: -.5 + (i * 37 % 10) / 10, rate: 1.2 })
  for (const [i, t] of [11, 11.13, 11.26].entries()) make(F.pop(620 + i * 90, i), t, .06, { pan: .2 }); make(F.sniff(.12, 6), 11.54, .07, { pan: .25 }); make(F.sniff(.14, 7), 11.72, .08, { pan: .25 })
  hen('murmur', 0, 10.75, .06, { pan: -.4 }); steps(wet, 11.95, 12.68, .119, .06, k => ({ pan: .2 + k * .2 })); make(F.crate(5), 12.8, .1, { pan: .1 }); steps(claw, 12.86, 13.1, .09, .05, { pan: .1 })
  // the warm room: the stove, a clock, somebody who sleeps
  const chance = dice(4), warm: Points = [[12, 0], [13.2, 1], [15.6, 1], [16.9, 0]]
  for (let t = 12.4; t < 16.8; t += .06 + chance() * .32) make(F.spark(1 + Math.floor(chance() * 9), .05), t, .06 * (.3 + chance()), { ...inside, pan: -.55, high: 700, level: warm }); make(F.air(5, 8, 190, { q: .6 }), 12, .05, { ...inside, pan: -.5, long: 4.9, level: warm })
  for (let i = 0; i < 8; i++) make(F.wood(3), 12.31 + i * BAR * 2 / 3, .03, { ...inside, pan: .5, rate: i % 2 ? 2.4 : 2.1, level: warm })
  for (const t of [13.62, 16.24]) make(F.gust(.7, u => Math.sin(clamp(u / .7) * Math.PI), 900, { q: .6, seed: 5, soft: true }), t, .05, { pan: -.1 })
  say(V.snore(1.75, 2), 13.98, .2, { ...inside, pan: .4 }); say(F.finish(F.slide(610, 860, 1.5, 3, { attack: .3 })), 12.42, .022, { ...inside, pan: .4, level: [[12.42, 0], [13.2, 1], [13.9, 0]] }); say(F.finish(F.slide(560, 980, 1.3, 3, { attack: .3 })), 16.18, .026, { ...inside, pan: .3, level: [[16.2, .2], [17.45, 1]] })
  // the telephone
  make(F.telephone(1.06), W.rings, .17, { pan: -.12, low: 6000, room: { room: .4, yard: .25 } }); make(F.pop(520, 5), W.bursts, .2, { pan: .3 }); say(V.grunt(190, 120, .16, 9), W.bursts + .09, .13, { pan: .3 }); hen('soft', 9, 17.42, .1, { pan: -.3 }); hen('loud', 6, 17.6, .09, { pan: -.45 })
}

// ---------- 2 and 3. the ride, the yellow sign ----------
function ride(d: Desk) {
  const s = scene(d, AT.ride, { yard: .22 }), { make, say, hen, steps } = s, cab: How = { room: { cab: .5 } }
  make(F.click(7, .06), .06, .12, { rate: .7 }); make(F.wood(4), R.flips, .26, { rate: .9 }); make(F.click(3), R.flips + .05, .1); make(F.wood(6), R.flips + .17, .07)
  steps(shoe, 1.17, 1.7, .32, .13, { pan: -.2 }); hen('soft', 3, 1.4, .1, { pan: -.1 }); hen('loud', 0, R.lifts + .1, .2, { pan: -.12, rate: .95 })
  make(F.whoosh(.5, .5, 300, 1100, 5), R.lifts + .05, .07, { pan: -.1 }); make(F.flap(.68, 8.3, 5), 2.1, .34, { pan: -.05 }); hen('long', 1, 2.42, .2, { pan: 0 })
  make(F.crate(3), R.lands, .36, { pan: -.1, room: { trailer: .4, yard: .2 } }); make(F.rustle(.3, 3, 2600), R.lands, .1); for (const [i, [kind, n, at]] of ([['loud', 4, .05], ['long', 4, .13], ['loud', 9, .24], ['soft', 6, .42]] as const).entries()) hen(kind, n, R.lands + at, .17 - i * .02, { pan: -.4 + i * .14, rate: [1.1, .92, 1.02, 1.1][i], room: { trailer: .4 } })
  make(F.click(4, .05), R.latch, .3, { pan: -.3 }); make(F.steel(3), R.latch + .05, .13, { pan: -.3 }); make(F.pane(3), R.belt + .12, .1, { pan: -.1 }); make(F.pane(4), R.belt + .27, .08, { pan: -.1 })
  // the other passenger
  make(F.rustle(.2, 7, 2200), R.peeks, .035, { pan: -.75 }); steps(wet, R.dashes, R.hops, .0926, .09, k => ({ pan: -.7 + k * .5 })); make(F.whoosh(.36, .5, 420, 1500, 8), R.hops, .08, { pan: -.15 }); make(F.wood(6), R.hops + .42, .13, { pan: 0 }); make(F.sheet(3), R.hops + .43, .05, { pan: 0 })
  steps(shoe, 4.05, R.boards, .352, .12, k => ({ pan: -.1 + k * .25 })); make(F.sheet(2), R.boards - .02, .08, { pan: .15 })
  // an engine that does not want to
  make(F.rustle(.2, 2, 1700), R.tucks, .07, { ...cab, pan: -.3 }); make(F.whoosh(.2, .4, 500, 1400, 4), R.tucks, .05, { ...cab, pan: -.3 })
  for (const [i, t] of R.tries.entries()) { make(F.click(5 + i), t - .03, .14, { ...cab, pan: .2 }); make(F.starter(i === 2 ? .27 : .42, 2 + i), t, .26, { ...cab, pan: .1, rate: i === 2 ? [[t, 1], [t + .27, 1.2]] : [[t, 1], [t + .2, .98], [t + .45, .8]] }); if (i < 2) { make(F.crate(7), t + .4, .16, { ...cab, low: 700 }); make(F.gust(.7, F.blow(.02, .16), 700, { q: .4, seed: i + 3 }), t + .42, .06, cab) } }
  make(F.sheet(4), 7.46, .08, cab); make(F.sheet(5), 7.6, .07, cab); make(F.click(8), R.lamp, .12, { ...cab, pan: .3 })
  const tune = V.whistled(score(1, 'melody', AT.ride + 7 * BAR, BAR, 7, 9, { up: 12, strong: .7 }), 3); d.play('voices', tune.sound, tune.at, { gain: .05, pan: [[AT.ride + R.leaves, .1], [AT.ride + 11, .8]], level: [[AT.ride + R.leaves, 1], [AT.ride + 10.6, .12]], room: { yard: .5 } })
  for (const [i, t] of [.06, .16, .3].entries()) hen(i ? 'soft' : 'loud', 3 + i * 4, R.leaves + t, .13, { pan: -.2 + i * .15, room: { trailer: .4 } }); hen('murmur', 1, 9.62, .13, { pan: .45, level: [[9.62, 1], [10.5, .5]] })
  // the one who stays
  for (const [i, t] of [9.6, 9.9, 10.2].entries()) make(F.trotter(i + 1), t, .17, { pan: -.45 + i * .06, room: { yard: .3 } }); make(F.gust(.75, t => Math.sin(clamp(t / .75) * Math.PI) ** .8, t => 950 - 500 * t, { q: .8, seed: 9, soft: true }), 10.62, .07, { pan: -.1 }); say(V.grunt(92, 64, .6, 11), 10.7, .1, { pan: -.1 })

  const n = scene(d, AT.town, { square: .16 }), sway = (t: number) => 24 + 16 * Math.sin((t + .15) * 13)
  n.make(F.sheet(6), T.lights + .1, .03, { low: 1200 }); n.make(F.whoosh(1.1, .45, 260, 2600, 6), T.passes - .55, .15, { pan: [[1.2, -.2], [2.2, .1]] }); n.make(F.splash(1, 7), 1.42, .16, { pan: -.3 }); n.make(F.splash(1, 8), 1.5, .13, { pan: .35 }); n.make(F.creak(2, sway, F.HINGE, 4), T.passes, .1, { pan: .42, level: [[T.passes, 1], [3.8, .15]] }); n.make(F.sheet(7), T.passes + .06, .06, { pan: .42 })
  for (const [i, t] of [.02, .34, .78].entries()) n.say(V.crow(i + 1), T.crow + t, .17 - i * .04, { pan: .45 + i * .16, rate: 1 - i * .03, room: { square: .5 } }); n.make(F.flap(1.3, 6.4, 4), T.crow, .15, { pan: [[1.55, .4], [2.8, .85]], level: [[1.55, 1], [2.8, .1]] })
  n.hen('soft', 1, 2.62, .07, { pan: 0, low: 2600 }); n.hen('murmur', 3, 3.3, .06, { pan: 0, low: 2200 })
}

// ---------- 4. between the slats ----------
function street(d: Desk) {
  const s = scene(d, AT.road, { trailer: .35 }), { make, say, hen } = s, C = ROAD.cuts
  // lamps go by, and things nobody picked up
  for (const t of [.78, 2.66, C[2] + .26, C[2] + 2.14, C[5] + .05]) make(F.whoosh(.5, .5, 260, 900, 7), t - .25, .06, { pan: [[t - .25, .5], [t + .25, -.5]] })
  make(F.buzz(2.6, t => Math.sin(clamp(t / 2.6) * Math.PI) ** 2, 6, 50), 1.1, .05, { pan: [[1.1, .7], [3.4, -.6]], low: 1500 }); for (const [i, t] of [1.18, 1.42, 1.71].entries()) make(F.wood(i + 4), t, .045, { pan: .2 - i * .3, low: 2400 })
  hen('soft', 5, 1.95, .1, { pan: .5 }); hen('soft', 8, 3.62, .1, { pan: 0 }); hen('murmur', 4, 4.1, .08, { pan: .1 }); hen('soft', 11, 5.55, .08, { pan: .5 })
  // the conductor turns his head, and there is no face there to speak of
  make(F.creak(.55, t => 16 + 26 * t, F.PLANK, 3), ROAD.turns, .1, { pan: .1, room: { street: .5 } }); say(V.moan(1.2, 3), ROAD.turns + .2, .1, { pan: .1, room: { street: .6 } })
  hen('loud', 3, 7.17, .22, { pan: .5, rate: 1.04 }); make(F.rustle(.18, 5, 3000), 7.18, .08, { pan: .5 }); s.breath(0, C[3] + .1, .2); s.breath(2, C[3] + .5, .17); s.breath(1, C[3] + .85, .15); make(F.claw(4), C[3] + 1, .06)
  // he whistles the tune that nobody plays any more; one bar in front of him, the rest from behind the wheel
  const tune = V.whistled(score(2, 'melody', AT.road + 7 * BAR, BAR, 7, 10, { strong: .8 }), 5), O = AT.road; d.play('voices', tune.sound, tune.at, { gain: .17, room: { cab: .4, street: .15 }, level: held(O, [[C[3], .3], [C[4], 1], [C[5], .42], [ROAD.out, .3]]), low: held(O, [[C[3], 1500], [C[4], 9000], [C[5], 2400]]), pan: held(O, [[C[3], .3], [C[4], .05], [C[5], .45]]) })
  // every head
  for (let i = 0; i < 9; i++) make(F.creak(.26, t => 26 + 40 * t, F.PLANK, i + 5), ROAD.all + i * .035, .055, { pan: -.8 + i * .2, room: { street: .5 } }); crowd(d, O + ROAD.all, O + ROAD.out + .3, 3, [[O + ROAD.all, .04], [O + ROAD.out + .3, .13]])
  for (const [i, t] of [0, .07, .13].entries()) relay(d, O + ROAD.out + t, .2 - i * .04, { pan: [-.4, .5, 0][i] }); hen('soft', 7, ROAD.out + .16, .09, { pan: .3, rate: 1.1 })
}

// ---------- 5 and 6. the door, the pistol ----------
function doorstep(d: Desk) {
  const s = scene(d, AT.doorbell, { porch: .4 }), { make, say, hen, steps } = s
  make(F.squeal(1.05, t => 1900 - 700 * t, t => Math.sin(clamp(t / 1.05) * Math.PI) ** 1.4, { rough: .5, seed: 3 }), .28, .075, { pan: -.4 }); make(F.crate(6), D.stops, .16, { pan: -.4 }); make(F.sheet(5), 2.24, .14, { pan: -.4 }); make(F.gust(1.1, F.blow(.02, .3), 4200, { q: .4, seed: 6 }), 2.3, .035, { pan: -.4 })
  steps(shoe, D.enters, D.stands, .3846, .24, k => ({ pan: -.6 + k * .5, gain: .6 + k * .4 })); make(F.shoe(6), D.stands + .04, .13, { pan: -.1 })
  const tune = V.whistled(score(2, 'melody', AT.doorbell + BAR, BAR, 10, 14, { strong: .85 }), 7); d.play('voices', tune.sound, tune.at, { gain: .135, room: { porch: .5 }, pan: [[AT.doorbell + 1, -.5], [AT.doorbell + D.stands, -.1]], level: [[AT.doorbell + 1, .5], [AT.doorbell + D.stands, 1], [AT.doorbell + D.bell - .1, .9]] })
  make(F.rustle(.2, 8, 2400), D.hat - .16, .06, { pan: -.1 }); hen('soft', 3, D.hat + .1, .12, { pan: -.05 }); make(F.rustle(.4, 9, 3400), D.comb, .05, { pan: 0 }); hen('soft', 0, D.comb + .3, .1, { pan: -.05 })
  // the last note of the tune
  make(F.click(6, .02), D.ding - .03, .1, { pan: .1 }); make(F.chime(hz(83)), D.ding, .3, { pan: .12, room: { porch: .5, room: .3 } }); make(F.click(8, .02), D.dong - .02, .06, { pan: .1 }); make(F.chime(hz(79)), D.dong, .3, { pan: .12, room: { porch: .5, room: .3 } })
  // somebody comes
  for (const [i, t] of [7.42, 7.86].entries()) make(F.drag(i + 3, .3), t - .3, .17, { pan: .6, low: 520, room: { room: .8 } }); make(F.creak(1.15, t => 8 + 40 * t ** 1.4, F.HINGE, 2), D.creaks, .2, { pan: .55, room: { porch: .5, room: .4 } }); make(F.click(9, .05), D.creaks - .1, .12, { pan: .55 })
  say(V.moan(1.7, 9), D.host + .3, .07, { pan: .5, low: 900 }); say(V.whistle(.5, [[.02, .15, 1568, .7], [.2, .22, 1318, .7]], 9), 9.02, .11, { pan: -.05 })
  for (const [i, [kind, n, t]] of ([['soft', 4, 8.9], ['soft', 6, 9.4], ['loud', 10, 9.78], ['loud', 7, 10.08], ['loud', 3, 10.3], ['long', 2, 10.42]] as const).entries()) hen(kind, n, t, .11 + i * .025, { pan: 0, rate: 1 + i * .02 })
  make(F.creak(.8, t => 12 + 24 * t, F.PLANK, 8), D.leans, .06, { pan: .4 }); say(V.moan(1.05, 5), D.leans + .05, .3, { pan: [[D.leans, .5], [D.bite, .15]], rate: [[D.leans, .8], [D.bite, 1.25]], level: [[D.leans, .25], [D.bite, 1]] })
  // celery
  make(F.crunch(.42, 3), D.bite, .5, { pan: .1 }); make(F.pane(5), D.bite, .4, { pan: .1 }); hen('scream', 0, D.bite + .03, .36, { pan: [[D.bite, 0], [11.5, -.7]], room: { porch: .5 } }); make(F.flap(.9, 7.3, 6), D.bite + .02, .36, { pan: [[D.bite, 0], [11.5, -.8]] }); make(F.whoosh(.5, .4, 420, 1500, 9), D.bite + .16, .08, { pan: -.2 })
  make(F.click(2, .04), D.draws + .03, .26, { pan: -.1 }); make(F.rustle(.12, 3, 2000), D.draws - .04, .08, { pan: -.1 }); make(F.whoosh(.2, .7, 420, 1700, 2), D.draws + .06, .1, { pan: .1 }); make(F.pane(6), D.draws + .24, .34, { pan: .05 }); make(F.steel(4), D.draws + .25, .24, { pan: .05 }); make(F.whoosh(.4, .3, 700, 2200, 11), D.draws + .27, .1, { pan: [[11.2, 0], [11.6, .5]] })
  say(V.moan(.9, 6), D.draws + .3, .2, { pan: .2 })
}
/** The pistol on the stones, and what Chi does about it. */
function pistol(d: Desk) {
  const s = scene(d, AT.ground, { porch: .4 }), { make, say, hen, steps } = s, box: How = { room: { trailer: .5 } }
  steps(nails, G.flees, 1.2, .062, .1, k => ({ pan: .3 - k * 1.1 })); make(F.flap(1, 8, 9), G.flees, .3, { pan: [[.1, .3], [1.1, -.9]] }); for (const [i, t] of [.12, .38, .6, .86].entries()) hen('loud', [14, 1, 13, 5][i], t, .24 - i * .035, { pan: .2 - i * .3, rate: 1.08 })
  make(F.pane(8), .46, .1, { pan: .2 }); for (const [i, t] of [.783, 1.107, 1.43].entries()) make(F.pane(9), t, .05 - i * .012, { pan: .3 + i * .1, rate: 1.3 })
  for (const [i, t] of [.81, .904, 1.068, 1.232, 1.396].entries()) { make(F.steel(5 + i), t, [.5, .3, .2, .13, .08][i], { pan: .3 - i * .08, rate: .8 }); make(F.stone(3 + i), t, [.36, .24, .16, .1, .06][i], { pan: .3 - i * .08 }) } make(scrape(1.34, 4), .81, .24, { pan: [[.8, .3], [1.3, -.1]] }); make(F.steel(11), G.rests - .06, .06, { pan: -.1 })
  // indoors, somebody is eating
  const chance = dice(8); for (let t = 1.3; t < G.turns - .1; t += .3 + chance() * .16) make(F.crunch(.14, Math.floor(chance() * 8) + 1, 12), t, .07 * (.6 + chance() * .6), { pan: -.5, low: 900, room: { room: .6 } }); say(V.moan(.8, 8), 3.1, .06, { pan: -.5, low: 700 })
  // an eye, a head, all of the neck; it does not get there
  hen('murmur', 2, G.looks + .22, .08, box); hen('murmur', 4, 3.45, .07, box); make(F.pop(330, 2), G.peeks + .05, .1); make(F.creak(.46, t => 26 + 60 * t, F.PLANK, 6), 4.52, .08); make(F.rustle(.44, 2, 2600), 4.54, .06); for (const t of [G.short + .09, G.short + .29]) make(F.snap(Math.round(t * 10)), t, .22)
  hen('soft', 6, G.checks + .1, .08); make(F.sniff(.32, 9), G.breath + .02, .12, { rate: .8 }); make(F.rustle(.5, 4, 2300), 6.24, .08); make(F.creak(.5, t => 30 + 90 * t, F.PLANK, 7), 6.26, .09)
  make(F.snap(4), G.bites, .24); make(F.steel(8), G.bites + .01, .2, { rate: .9 }); for (const t of [6.96, 7.2]) make(F.click(Math.round(t * 5) % 7), t, .06)
  // iron on a board
  make(F.crate(8), G.clank, .4, box); make(F.wood(5), G.clank, .4, box); make(F.steel(9), G.clank, .36, { rate: .75 }); for (const [i, n] of [1, 3].entries()) hen('murmur', n, G.clank + .12 + i * .1, .08, { ...box, pan: .3 + i * .2 })
  say(V.moan(.8, 7), G.turns + .26, .17, { pan: -.6, rate: [[7.86, .9], [8.6, 1.16]], room: { porch: .6 } }); for (const [i, t] of G.tries.entries()) { make(F.wood(6 + i), t, .3, box); make(F.steel(6 + i), t, .22, { rate: .8 }) }
  make(F.steel(12), G.tilts + .1, .07, { rate: 1.3 }); make(F.wood(3), G.inside, .24, box); make(scrape(.22, 0, 3), G.inside - .1, .1); make(F.rustle(.2, 6, 2400), G.inside, .08, box); hen('soft', 10, G.inside + .22, .07, { ...box, rate: 1.1 })
  // legs that nobody lifts: one is dragged, the other one lands
  for (let i = 0; i < 4; i++) make(F.drag(i + 1, .26), G.leaves + i * .4545, .12 - i * .025, { pan: -.6 - i * .08, low: 1100, room: { porch: .7 } })
  for (let i = 0, t = G.comes; t < G.stops - .1; i++, t += .41) { const k = (t - G.comes) / (G.stops - G.comes); if (i % 2) make(F.shoe(i), t, .1 + .12 * k, { pan: .8 - k * .6, low: 1500 + 2500 * k }); else make(F.drag(i % 5 + 1, .38), t - .2, .13 + .2 * k, { pan: .8 - k * .6, low: 1400 + 3200 * k }) }
  for (const [i, t] of G.more.entries()) { make(F.drag(i + 6, .34), t - .3, .22, { pan: .5 + i * .3 }); make(F.shoe(i + 3), t + .24, .12, { pan: .45 + i * .3 }); say(V.moan(1.2, i + 10), t + .1, .11 + i * .02, { pan: .5 + i * .3 }) } say(V.moan(1.3, 4), G.stops - .3, .22, { pan: .15, low: 1900 }); for (const t of [12.34, 12.6]) make(F.sniff(.17, Math.round(t * 3)), t, .1, { pan: .15, rate: .7 })
  // somebody could not hold it
  make(F.pop(560, 3), 11.42, .16, { ...box, pan: -.1 }); for (const [i, t] of [11.64, 11.92, 12.18].entries()) make(F.shell(i + 2), t, [.24, .09, .05][i], { ...box, pan: -.1 + i * .06 }); make(F.gust(.7, t => (1 - t / .7) * (.5 + .5 * Math.sin(t * 60)), 640, { q: 1.4, seed: 3 }), 11.66, .05, box); hen('murmur', 1, 12.0, .06, { ...box, rate: 1.1 })
}

// ---------- 7. the lamps, the glass ----------
function glass(d: Desk) {
  const S = AT.eyes, s = scene(d, S, { trailer: .35 }), { make, say, hen, steps } = s, cab: How = { room: { cab: .5 } }, out: How = { low: 1500, room: { cab: .5 } }
  for (const [i, t] of E.gate.entries()) { make(F.crate(4 + i), t, .4); make(F.sheet(7 + i), t, .3); make(F.click(3 + i, .07), t + .03, .2); hen('soft', i + 4, t + .06, .1) }
  for (const [i, t] of E.lamps.entries()) { relay(d, S + t, .26 + i * .07, { pan: [0, -.2, .25, 0][i] }); const lit = (u: number) => u < .06 ? 1 : u < .12 ? .15 : u < .18 ? .9 : u < .22 ? .4 : Math.max(.35, 1 - u); make(F.buzz(1.1, lit, 7 + i), t, .05 + i * .02, { pan: [0, -.2, .25, 0][i], level: [[t, 1], [Math.min(t + 1.1, E.glass), .2]] }) }
  crowd(d, S + .9, S + E.glass + .2, 5, [[S + .9, .03], [S + E.lamps[2], .07], [S + E.lamps[3], .2], [S + E.glass, .26]]); for (let i = 0; i < 7; i++) make(F.drag(i + 1, .3), 1.5 + i * .19, .05 + i * .012, { pan: (i * 53 % 14) / 10 - .7, room: { street: .5 } })
  hen('loud', 1, E.lamps[3] + .1, .2); make(F.flap(.4, 9, 2), E.lamps[3] + .1, .2, { pan: .3 }); steps(nails, 2.4, 2.85, .056, .1, k => ({ pan: .3 + k * .5 }))
  // from here on we are inside, and Chi is not
  for (const [i, t] of E.steel.entries()) { make(F.pane(4 + i), t, .4, cab); make(F.glass(2 + i), t, .2, { ...cab, low: 4200 }); make(F.steel(8 + i), t, .1, { ...cab, low: 2400 }) } make(F.steel(5), 3.93, .13, out); make(F.stone(5), 3.93, .16, out)
  for (const [i, t] of E.taps.entries()) { make(F.pane(7 + i), t, .28 + i * .04, cab); make(F.glass(5 + i), t, .2 + i * .03, { ...cab, low: 5200 }) } make(F.creak(.7, t => 9 + 3 * Math.sin(t * 9), F.HINGE, 9), 4, .03, { ...cab, pan: .3, rate: 1.4 })
  // whoever sleeps there
  make(F.rustle(.4, 11, 1500), E.rises, .09, { ...cab, pan: .15 }); say(V.yawn(.92, 2), E.yawns, .3, { ...cab, pan: .15 }); hen('loud', 8, E.yawns + .22, .18, { ...out, pan: -.4 }); make(F.snap(8), E.sees - .1, .08, { ...cab, pan: .15, rate: .7 }); make(F.pop(300, 4), E.sees - .06, .05, { ...cab, pan: .15 })
  for (let i = 0; i < 5; i++) hen('murmur', i, 5.3 + i * .37, .04, { ...out, pan: -.4, rate: 1.1 })
  make(F.gust(.42, t => Math.sin(clamp(t / .42) * Math.PI) ** .7 * (.7 + .3 * Math.sin(t * 90)), t => 700 + 1500 * t, { q: 1.5, seed: 12, soft: true }), E.licks, .14, { ...cab, pan: .1 }); make(F.pop(700, 6), E.licks + .43, .1, { ...cab, pan: .1 }); make(F.bubble(230, .03, -.5), 6.1, .16, { ...out, pan: -.4 })
  for (const [i, t] of E.wipes.entries()) make(F.squeal(.26, u => (i ? 1500 : 1150) + 1700 * u, u => Math.sin(clamp(u / .26) * Math.PI), { rough: .2, seed: 4 + i }), t, .1, { ...cab, pan: i ? [[t, .2], [t + .26, 0]] : [[t, 0], [t + .26, .2]] })
  crowd(d, S + 3, AT.drive + .2, 2.6, held(S, [[3, .05], [E.crowd, .2, .08], [8.5, .08, .3], [E.slam, .05], [E.goes, .16, .7]]), { low: 1000, room: { cab: .4 } }); say(V.moan(1.1, 6), E.crowd, .26, { ...out, pan: -.2 }); say(V.fox([[0, 520], [.06, 700], [.16, 640]], 5), E.crowd + .12, .1, { ...cab, pan: .2 })
  // the free road; a wing; an ear that goes down
  make(F.sniff(.34, 12), 9.34, .08, { ...cab, pan: .3 }); make(F.pane(11), E.wing + .28, .13, { ...cab, pan: -.3 }); make(F.rustle(.3, 12, 2300), E.wing, .05, { ...out, pan: -.3 }); hen('long', 0, E.wing + .34, .16, { ...out, pan: -.35 }); hen('murmur', 3, 9.86, .1, { ...out, pan: -.35 })
  say(V.fox([[0, 610], [.1, 560], [.34, 400]], 6, .35), 10.12, .12, { ...cab, pan: .25 }); make(F.whoosh(.2, .7, 300, 1300, 12), 10.44, .14, { ...cab, pan: .5 }); make(F.slam(3), E.slam, .66, { ...cab, pan: .4 }); make(F.steel(6), E.slam + .02, .1, { ...cab, pan: .4 })
  make(F.pane(12), E.paw, .2, { ...cab, pan: 0 }); hen('soft', 2, E.nods + .22, .13, { ...out, pan: -.35 }); say(V.fox([[0, 480], [.07, 640], [.15, 560]], 8), E.nods + .06, .1, { ...cab, pan: .15 }); make(F.rustle(.3, 14, 1700), E.goes, .1, { ...cab, pan: .2 }); steps(paw, E.goes + .08, 12.6, .11, .12, k => ({ ...cab, pan: .2 + k * .4 }))
}

// ---------- 8. the gallop ----------
/** A lamp post that is run over: it rings, on a note of the bar that is playing. */
const pole = (note: number) => once(`pole ${note}`, () => F.finish(ringing(1.1, [[hz(note), 1, .26], [hz(note) * 2.76, .5, .12], [hz(note) * 5.4, .24, .05], [hz(note) * .5, .4, .2], [hz(note) * 1.51, .2, .1]], { seed: note })))
function chase(d: Desk) {
  const S = AT.drive, s = scene(d, S, { street: .3 }), { make, say, hen } = s, cab: How = { room: { cab: .5 } }
  make(F.click(4, .03), Z.key - .04, .24, { ...cab, pan: .4 }); make(F.starter(.28, 5), Z.key, .3, { ...cab, pan: .3, rate: 1.06 }); make(F.rustle(.2, 3, 1500), Z.grabs - .04, .1, { ...cab, pan: -.05 }); say(V.fox([[0, 700], [.05, 860], [.13, 760]], 9), Z.looks - .06, .08, { ...cab, pan: 0 })
  crowd(d, S + .5, S + Z.lands + .4, 4, [[S + .5, .07], [S + Z.slaps[2], .24], [S + Z.lands, .24], [S + Z.lands + .5, 0]], { low: 1500, room: { cab: .4 } })
  for (const [i, t] of Z.slaps.entries()) { make(F.pane(3 + i * 2), t, .5, { ...cab, pan: [-.3, .1, -.1][i] }); make(F.splash(.1, i + 2), t, .14, { ...cab, pan: [-.3, .1, -.1][i] }) } make(F.creak(.4, t => 40 + 50 * t, F.PLANK, 11), Z.leg, .07, { ...cab, pan: .2 })
  say(V.fox([[0, 760], [.05, 1050], [.14, 900]], 10), Z.slaps[2] + .1, .13, { ...cab, pan: 0 }); make(F.whoosh(.32, .7, 420, 1600, 14), Z.jumps, .12, { ...cab, pan: .1 })
  make(F.crate(9), Z.lands, .5, { ...cab, pan: .2 }); make(F.sheet(9), Z.lands, .34, { ...cab, pan: .2 }); make(F.squeal(.55, t => 760 + 400 * t, t => Math.exp(-t * 5), { rough: .6, seed: 7 }), Z.lands + .04, .13, { pan: -.2 }); for (const [i, t] of [Z.pops, Z.downs, Z.again].entries()) { make(F.steel(4 + i), t, .14, { ...cab, pan: .2, rate: i % 2 ? .7 : 1.2 }); make(i % 2 ? F.crate(4) : F.pop(360, i), t, i % 2 ? .3 : .16, { ...cab, pan: .2 }) }
  hen('scream', 1, Z.lands + .16, .16, { pan: -.4, low: 2400 })
  // on every beat of the waltz something is in the way
  for (let b = 0; b <= Z.beats; b++) {
    const t = Z.first + b * Z.beat, bar = Math.floor(b / 3), across: Points = [[t - .1, .6], [t + .1, .1], [t + .5, -.8]]
    make(F.whoosh(.42, .4, 420, 2200, b + 1), t - .16, .11, { pan: across })
    if (b % 3 === 0) {
      make(F.crate(b + 1), t, .62, { pan: .2 }); make(F.slam(b + 1), t, .34, { pan: .2 })
      if (b === 3) { make(F.wreck(.9, 6), t, .4, { pan: across, high: 160 }); make(F.rustle(.8, 9, 3600), t + .05, .16, { pan: across }); for (const [i, u] of [.1, .2, .34].entries()) make(F.tin(i + 2), t + u, .14, { pan: across }) }
      else if (b === 6) { make(F.wreck(1.2, 11), t, .5, { pan: across, high: 90 }); make(F.rustle(.9, 5, 1900), t + .06, .2, { pan: across }) }
      else for (let i = 0; i < 3; i++) { make(F.pane(b + i), t + i * .035, .34, { pan: .3 - i * .2 }); say(V.moan(.8, i + 1 + b), t + i * .05, .2, { pan: across, rate: [[t, 1.5 + i * .2], [t + .8, .8]] }) }
    } else {
      const note = [[71, 74], [71, 76], [72, 76], [72, 78]][bar][b % 3 - 1] + 12
      make(F.sheet(b), t, .42, { pan: .2 }); make(pole(note), t, .2, { pan: across, room: { street: .5 } }); make(F.shatter(.8, b, 46), t + .1, .26, { pan: [[t, .1], [t + .8, -.8]] }); make(F.spark(b, .2), t + .02, .2, { pan: across })
    }
    const c = b * 5; hen(b % 4 === 0 ? 'long' : 'loud', c, t + .07, .17, { pan: -.5 + (b % 3) * .1, rate: [1.1, .94, 1.02][b % 3] }); if (b % 2) hen('loud', c + 3, t + .24, .12, { pan: -.35, rate: 1.08 })
  }
  hen('scream', 2, Z.first + .1, .22, { pan: -.4 }); hen('scream', 4, Z.first + 6 * Z.beat + .06, .16, { pan: -.4, rate: 1.06 }); hen('wail', 0, Z.swerves - .1, .2, { pan: -.3 })
  // one of them gets on, looks at the company, and is shown out
  const on = Z.first + 3.7 * Z.beat, gone = Z.first + 6 * Z.beat; make(F.crate(5), on, .36, { pan: -.2 }); say(V.moan(.8, 2), on + .1, .3, { pan: -.2 }); hen('grey', 0, on + .3, .16, { pan: -.35 }); hen('grey', 2, on + .44, .16, { pan: -.3 }); make(F.pane(7), gone - .04, .3, { pan: -.3 }); say(V.moan(1.1, 9), gone, .3, { pan: [[gone, -.3], [gone + .7, -.95]], rate: [[gone, 1.5], [gone + 1, .7]] })
  make(F.pane(10), Z.poster, .4, { pan: .1 }); make(F.rustle(.4, 3, 1500), Z.poster - .3, .13, { pan: [[Z.poster - .3, .6], [Z.poster, .1]] }); make(F.flap(2, 17, 11), Z.poster, .1, { pan: .1, high: 700 })
}
function above(d: Desk) {
  const s = scene(d, AT.above, { square: .45 }), { make, say, hen } = s, round: Points = Array.from({ length: 12 }, (_, i) => [A.skids + i * .24, .65 * Math.sin(i * .62)] as const), long = A.gone - A.skids - .4
  make(F.squeal(.9, t => 1500 - 300 * t, t => Math.sin(clamp(t / .9) * Math.PI) ** .7, { rough: .35, seed: 11 }), -.45, .09, { pan: .1 })
  // round and round: two tyres that do not agree
  for (const [i, f] of [980, 1230].entries()) make(F.squeal(long, t => f * (1 + .16 * Math.sin(t * 3.1 + i) + .05 * Math.sin(t * 11)) * (1 - .14 * t / long), t => Math.min(1, t * 6) * clamp((long - t) * 1.6) * (.72 + .28 * Math.sin(t * 8.3 + i * 2)), { rough: .42, seed: 13 + i }), A.skids, .1, { pan: round, level: [[A.skids, 1], [A.written, .8], [A.glows, .5], [A.glows + .14, 0]] })
  for (let i = 0, t = A.skids + .1; t < A.glows - .2; i++, t += .11 + (i % 5) * .03) make(i % 3 ? F.steel(i % 9 + 1) : F.crate(i % 7 + 1), t, i % 3 ? .07 : .13, { pan: .65 * Math.sin((t - A.skids) * 2.6) })
  make(F.splash(1, 11), A.skids + .1, .2, { pan: .2 }); make(F.splash(1, 12), A.skids + 1.3, .16, { pan: -.4 })
  for (const [i, t] of [A.skids + .2, A.skids + .95, A.skids + 1.7, A.written + .2].entries()) hen(i % 2 ? 'long' : 'loud', i * 3, t, .16, { pan: .3 * (i % 2 ? 1 : -1) }); hen('scream', 3, A.skids + .3, .13, { pan: -.2, low: 3000 })
  for (const [i, t] of A.hats.entries()) make(F.pane(i + 3), t, .16, { pan: -.3 + i * .2, rate: 1.1 }); crowd(d, AT.above, AT.above + A.glows, 3, [[AT.above, .07], [AT.above + A.glows, .1]], { room: { square: .7 } })
  // the light that stays, and the hand that ends it
  make(F.spark(12, .5), A.glows, .3, { pan: .1, high: 900 }); make(F.buzz(1.1, t => clamp(1 - t * .9) * (.7 + .3 * Math.sin(t * 60)), 12, 50), A.glows, .1); make(F.whoosh(.2, .75, 600, 2800, 5), A.cuts - .13, .26, { pan: [[A.cuts - .1, -.2], [A.cuts + .06, .3]] })
}

// ---------- 8 and 9. what is left of it, and who gets off ----------
function dawn(d: Desk) {
  const S = AT.crash, s = scene(d, S, { street: .34 }), { make, say, hen, steps } = s, turns: Points = [[K.slow, 1], [K.slow + .12, .32], [K.real - .02, .32], [K.real + .06, 1]], under: Points = [[K.slow, 15000], [K.slow + .1, 620], [K.real - .02, 520], [K.real + .06, 9000]]
  // all of it at once; and then, while a chicken flies, hardly anything
  for (const [sound, gain, late] of [[F.wreck(2.1, 5), .6, 0], [F.slam(4), .34, .01], [F.shatter(1.5, 8, 130), .4, .05], [F.sheet(12), .3, .02], [pole(47), .3, .01]] as const) make(sound, K.hits + late, gain, { rate: turns, low: under, room: { street: .4 }, level: [[K.slow, 1], [K.slow + .3, .4], [K.real - .02, .3], [K.real + .05, .7]] })
  make(F.creak(1.2, t => 22 + 40 * t, F.HINGE, 13), K.hits + .1, .16, { rate: turns, low: under }); hen('scream', 5, K.hits - .1, .26, { rate: turns, low: under, pan: -.1 })
  for (const t of [.6, 1.14]) { make(F.slide(72, 40, .3, .07), t, .6, { room: {} }); make(F.slide(64, 38, .26, .06), t + .17, .38, { room: {} }) } hen('long', 5, .9, .16, { rate: .36, low: 1300, pan: .1 })
  make(F.whoosh(.5, .85, 240, 1700, 15), K.real - .36, .2, { pan: [[1.3, -.1], [1.8, .3]] }); make(F.pop(900, 8), K.real, .2, { pan: .1 }); make(F.shatter(.7, 21, 40), K.real + .01, .2, { pan: .1 }); make(F.flap(.4, 11, 13), 1.42, .3, { pan: .15 })
  // face down in the mud
  make(F.splash(1, 9), K.lands, .6, { pan: .25 }); make(F.pane(9), K.lands, .5, { pan: .25 }); make(F.gust(.36, t => 1 - t / .36, 900, { q: .5, seed: 8 }), K.lands + .03, .16, { pan: .25 }); hen('loud', 11, K.lands + .03, .2, { pan: .25, low: 1500, rate: .85 })
  make(F.air(5, 17, 3900, { q: .5, sway: .2 }), 1.9, .07, { pan: -.2, long: 4.5, attack: .2, level: [[1.9, 1], [3, .6], [6.4, 0]] }); for (const [i, t] of [2.05, 2.36, 2.9].entries()) make(i % 2 ? F.tin(i) : F.wood(i + 5), t, .1 - i * .02, { pan: -.3 + i * .3 })
  make(F.stone(7), K.note, .3, { pan: .3, rate: .8 }); make(F.stone(8), K.note + .19, .1, { pan: .36 }); make(F.stone(2), K.note + .3, .05, { pan: .4 }); make(F.spark(6, .2), 3.32, .04, { pan: .34 })
  const lamp = (t: number) => t < .03 ? .6 : t < .17 ? 0 : t < .23 ? .9 : t < .38 ? .12 : t < .7 ? 1 : .55; make(F.buzz(2.2, lamp, 14), K.lamp, .07, { pan: .12, level: [[K.lamp, 1], [K.lamp + 1, .4], [K.lamp + 2.2, 0]] }); for (const t of [0, .18, .39]) make(F.spark(Math.round(t * 20) + 1, .07), K.lamp + t, .12, { pan: .12 })
  // the gate
  make(F.click(5, .06), K.latch, .26, { pan: -.05 }); make(F.steel(7), K.latch + .06, .16, { pan: -.05 }); make(F.creak(.34, t => 20 + 90 * t, F.HINGE, 6), K.falls, .2, { pan: 0 }); make(F.whoosh(.3, .8, 200, 900, 16), K.ramp - .27, .14, { pan: .1 }); make(F.slam(6), K.ramp, .8, { pan: .12, room: { street: .6 } }); make(F.crate(11), K.ramp + .13, .22, { pan: .12 }); hen('soft', 5, K.ramp + .14, .08, { pan: .26, low: 1800 })
  // a lady; one who flies, more or less; and one who cannot see
  hen('soft', 2, K.hens[0] - .06, .15, { pan: -.02, rate: 1.12 }); hen('soft', 6, K.hens[0] + .2, .15, { pan: 0, rate: 1.12 }); steps(claw, K.hens[0] + .38, K.steps[0], .075, .1, k => ({ pan: k * .2 }))
  hen('wail', 1, K.hens[1] - .02, .22, { pan: [[4.5, -.1], [5.4, .5]], rate: 1.05 }); make(F.flap(.64, 7.4, 14), K.hens[1], .34, { pan: [[4.5, -.1], [5.2, .45]] }); make(F.pane(5), K.hens[1] + .64, .14, { pan: .45 }); steps(nails, K.hens[1] + .66, 6.2, .055, .1, k => ({ pan: .45 + k * .5, gain: 1 - k * .8 })); for (const [i, t] of [5.3, 5.5, 5.74].entries()) hen('loud', i + 11, t, .14 - i * .035, { pan: .55 + i * .15 })
  for (const [i, t] of K.steps.entries()) { make(F.pane(i + 6), t, .2, { pan: .25, low: 700 }); make(F.bubble(240 - i * 14, .024, -.6), t + .01, .12, { pan: .25 }); hen('loud', [4, 7, 6, 1][i], t + .03, [.15, .2, .15, .22][i], { pan: .25, low: 1500, rate: .82 + i * .02 }) }
  steps(claw, K.steps[1] + .24, 6.3, .067, .07, k => ({ pan: .35 + k * .5, gain: 1 - k * .85 })); hen('soft', 8, K.steps[1] + .3, .1, { pan: .4, rate: 1.12 })
  make(F.pane(4), K.hat, .16, { pan: 0, rate: 1.4 }); hen('murmur', 2, K.hat + .06, .12, { pan: 0, low: 900 }); make(F.gust(.36, t => .4 + t, 700, { q: .8, seed: 14 }), K.hat + .2, .12, { pan: [[5.3, 0], [5.7, .2]] }); make(F.wood(8), K.hat + .22, .1, { pan: .02 }); steps(claw, K.steps[3] + .24, 8.3, .08, .06, k => ({ pan: .3 + k * .55, gain: 1 - k * .8 })); hen('grey', 4, 6.62, .07, { pan: .45 })
  // Ken, who planned all this
  steps(nails, K.rail, K.leaps, .046, .11, k => ({ pan: -.35 + k * .35, rate: 1.1 + k * .3 })); make(F.whoosh(.46, .55, 400, 1900, 17), K.leaps, .15, { pan: [[6.4, 0], [6.84, .4]] }); make(F.splash(1, 13), K.ken, .46, { pan: .42 }); make(F.flap(.42, 18, 15), K.shakes, .24, { pan: .42 }); make(F.rustle(.4, 15, 2800), K.shakes, .1, { pan: .42 }); for (let i = 0; i < 6; i++) make(F.drip(i + 2), K.shakes + .1 + i * .06, .05, { pan: .2 + i * .1 })
  for (const [i, t] of [0, .24, .4, .55].entries()) relay(d, S + K.lights + t, .13 - i * .02, { pan: [.55, .7, .82, .9][i] }); make(F.sniff(.12, 15), K.asks, .1, { pan: .38 }); say(V.fox([[0, 470], [.06, 560], [.2, 790]], 11), K.asks + .16, .16, { pan: .38 })
  steps(wet, K.goes, 9.4, .078, .11, k => ({ pan: .42 + k * .5, gain: 1 - k * .85 }))
  // four eggs come down, and find something to stop at
  for (const [i, t] of K.eggs.entries()) { make(F.gust(.5, u => (.3 + u) * (.55 + .45 * Math.sin(u * (70 + 60 * u))), 560 + i * 60, { q: 1.6, seed: 20 + i }), t - .5, .07, { pan: [[t - .5, -.02], [t, .16]] }); make(F.shell(i + 1), t, .34, { pan: .18, rate: [1, 1.08, 1.2, 1.14][i] }) }
  hen('loud', 12, K.eggs[0] + .07, .2, { pan: .26 }); hen('loud', 5, K.eggs[1] + .07, .16, { pan: .26, rate: 1.08 }); make(F.rustle(.3, 16, 2400), K.gets, .1, { pan: .24 }); make(F.flap(.24, 9, 16), K.gets, .13, { pan: .24 }); for (const t of [K.gets + .1, K.turns, K.turns + .12]) make(F.claw(Math.round(t * 9) % 7), t, .1, { pan: .24 }); hen('soft', 13, K.turns + .2, .13, { pan: .24, rate: .95 })
  for (const [i, t] of K.cracks.entries()) { for (const u of [-.16, -.05, 0]) make(F.spark(i * 3 + 4 + Math.round(u * -20), .05), t + u, u ? .07 : .2, { pan: .18 - i * .03 }); make(F.shell(i + 6), t, .1, { pan: .18 - i * .03, rate: 1.5 }) }
  // good evening
  const high = [.3, .8, .5, 1], where = [.2, .28, .1, .04]; for (const [i, t] of K.pops.entries()) { make(F.pop(680 + i * 110, i + 1), t, .24, { pan: .18 - i * .03 }); make(F.spark(i + 5, .1), t + .01, .08, { pan: .18 - i * .03 }); say(V.peep(high[i], i + 1), t + .1, .15, { pan: .18 - i * .03 }); say(V.peep(high[i], i + 5), t + .27, .13, { pan: .18 - i * .03 }) }
  hen('loud', 13, K.pops[0] + .06, .16, { pan: .22 }); hen('soft', 0, K.faces - .06, .17, { pan: .22 }); hen('soft', 5, K.faces + .16, .13, { pan: .22 })
  const chance = dice(17); for (let t = 11.42; t < 26; t += .12 + chance() * (t < 13 ? .3 : 1.1)) { const i = Math.floor(chance() * 4), loud = (t < 13 ? .11 : .055) * (.5 + chance() * .5); say(V.peep(high[i], Math.floor(chance() * 9)), t, loud, { pan: where[i], rate: .96 + chance() * .08 }); if (chance() < .3) say(V.peep(high[i], 3), t + .1, loud * .8, { pan: where[i] }) }
  for (const [i, t] of [14.6, 17.9, 21.8].entries()) hen(i % 2 ? 'murmur' : 'soft', 3 + i * 5, t, .08, { pan: .22 })
}

export function effects(d: Desk) { windows(d); ride(d); street(d); doorstep(d); pistol(d); glass(d); chase(d); above(d); dawn(d) }
