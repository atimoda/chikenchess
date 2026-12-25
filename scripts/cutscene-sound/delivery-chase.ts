// What is heard of the gallop, seen from beside it and from above, and of what is left when it ends.
import { ABOVE as A, CHASE as Z, CRASH as K } from '../../lib/cutscene/delivery/beats'
import { clamp, dice, hz, type Desk, type How, type Points } from './desk'
import { AT } from './delivery-music'
import { scene, claw, nails, wet } from './delivery-scene'
import { crowd, relay } from './delivery-weather'
import * as F from './foley'
import { once, ringing } from './orchestra'
import * as V from './voices'

// ---------- 8. the gallop ----------
/** A lamp post that is run over: it rings, on a note of the bar that is playing. */
const pole = (note: number) => once(`pole ${note}`, () => F.finish(ringing(1.1, [[hz(note), 1, .26], [hz(note) * 2.76, .5, .12], [hz(note) * 5.4, .24, .05], [hz(note) * .5, .4, .2], [hz(note) * 1.51, .2, .1]], { seed: note })))
export function chase(d: Desk) {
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
export function above(d: Desk) {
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
export function dawn(d: Desk) {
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
