// What is heard of the evening: the front of the house, the ride, the sign of the city, the street and its public.
import { BAR, RIDE as R, ROAD, TOWN as T, WINDOWS as W } from '../../lib/cutscene/delivery/beats'
import { clamp, dice, type Desk, type How, type Points } from './desk'
import { AT } from './delivery-music'
import { scene, claw, shoe, wet } from './delivery-scene'
import { crowd, held, relay } from './delivery-weather'
import * as F from './foley'
import { score } from './orchestra'
import * as V from './voices'

// ---------- 1. the front of the house ----------
export function windows(d: Desk) {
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
export function ride(d: Desk) {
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
  for (let i = 0; i < R.trots; i++) make(F.trotter(i % 3 + 1), R.steps + (i + .5) / R.trots * (R.stops - R.steps), .16, { pan: -.45 + i * .06, room: { yard: .3 } }); make(F.gust(.75, t => Math.sin(clamp(t / .75) * Math.PI) ** .8, t => 950 - 500 * t, { q: .8, seed: 9, soft: true }), R.stops + .2, .07, { pan: -.1 }); say(V.grunt(92, 64, .6, 11), R.stops + .3, .1, { pan: -.1 })

  const n = scene(d, AT.town, { square: .16 }), sway = (t: number) => 24 + 16 * Math.sin((t + .15) * 13)
  n.make(F.sheet(6), T.lights + .1, .03, { low: 1200 }); n.make(F.whoosh(1.1, .45, 260, 2600, 6), T.passes - .55, .15, { pan: [[1.2, -.2], [2.2, .1]] }); n.make(F.splash(1, 7), 1.42, .16, { pan: -.3 }); n.make(F.splash(1, 8), 1.5, .13, { pan: .35 }); n.make(F.creak(2, sway, F.HINGE, 4), T.passes, .1, { pan: .42, level: [[T.passes, 1], [3.8, .15]] }); n.make(F.sheet(7), T.passes + .06, .06, { pan: .42 })
  for (const [i, t] of [.02, .34, .78].entries()) n.say(V.crow(i + 1), T.crow + t, .17 - i * .04, { pan: .45 + i * .16, rate: 1 - i * .03, room: { square: .5 } }); n.make(F.flap(1.3, 6.4, 4), T.crow, .15, { pan: [[1.55, .4], [2.8, .85]], level: [[1.55, 1], [2.8, .1]] })
  n.hen('soft', 1, 2.62, .07, { pan: 0, low: 2600 }); n.hen('murmur', 3, 3.3, .06, { pan: 0, low: 2200 })
}

// ---------- 4. between the slats ----------
export function street(d: Desk) {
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
