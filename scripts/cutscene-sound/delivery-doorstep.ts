// What is heard at the door: the bell and who answers it, the pistol, the lamps that come back, the two at the glass.
import { BAR, DOOR as D, EYES as E, GROUND as G } from '../../lib/cutscene/delivery/beats'
import { clamp, dice, hz, type Desk, type How } from './desk'
import { AT } from './delivery-music'
import { scene, nails, shoe, paw, scrape } from './delivery-scene'
import { crowd, held, relay } from './delivery-weather'
import * as F from './foley'
import { score } from './orchestra'
import * as V from './voices'

// ---------- 5 and 6. the door, the pistol ----------
export function doorstep(d: Desk) {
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
export function pistol(d: Desk) {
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
export function glass(d: Desk) {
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
