// What never stops in "A entrega": the rain, the wind, the storm that goes by, the tractor. They follow the picture's
// ear: under a roof the rain is on the roof, behind glass there is hardly any, and after the crash it goes away.
import { ABOVE as A, BAR, CHASE as Z, CRASH as K, DOOR as D, EYES as E, GROUND as G, RIDE as R, ROAD, TOWN as T, WINDOWS as W } from '../../lib/cutscene/delivery/beats'
import { dice, type Desk, type How, type Points } from './desk'
import { AT } from './delivery-music'
import { air, click, drip, sheet, rainfall, spark, steel, thunder, tractor, wood } from './foley'
import { moan } from './voices'

/** Values along the story, each held until the next: [the scene's second, value, the seconds it takes to get there].
 * Without the last one it is a cut. */
export const held = (from: number, list: readonly (readonly [number, number, number?])[]): [number, number][] => list.flatMap(([t, v, over = .03], i) => [[from + t, i ? list[i - 1][1] : v], [from + t + over, v]] as [number, number][])

// ---------- where the ear is ----------
/** [second of the scene, rain, how bright it is (Hz), rain on a roof, wind, seconds to get there] */
type Ear = readonly [at: number, rain: number, bright: number, roof: number, wind: number, over?: number]
const EARS: readonly (readonly [keyof typeof AT, readonly Ear[]])[] = [
  // the front of the house, the stable, the yard, the warm room and the front again
  ['windows', [[0, 0, 8000, 0, 0], [.05, .3, 8000, 0, .5, .5], [2.5, .13, 2400, .2, .2, 1.3], [6.9, .38, 9000, 0, .5, 1.2], [11.5, .07, 900, .3, .15, 1.3], [15.7, .34, 8000, 0, .5, 1.4]]],
  ['ride', [[0, .3, 7000, .1, .3], [BAR, .33, 8000, 0, .5], [R.cab, .06, 1300, .55, .1], [7.5 * BAR, .35, 8500, 0, .5]]],
  ['town', [[0, .36, 9000, 0, .8], [T.dark, .32, 8000, 0, 1, 1]]],
  ['road', [[0, .24, 6500, 0, .7], [ROAD.cuts[1], .34, 8500, 0, .8], [ROAD.cuts[2], .23, 6500, 0, .7], [ROAD.cuts[3], .3, 8000, 0, .6], [ROAD.cuts[4], .06, 1300, .5, .2], [ROAD.cuts[5], .24, 6500, 0, .7]]],
  ['doorbell', [[0, .3, 8000, 0, .4], [D.bell, .1, 2600, .26, .15], [D.back, .26, 7500, 0, .4], [D.ground, .25, 7000, .1, .35]]],
  ['ground', [[G.looks, .22, 5600, .2, .3, 1], [G.inside, .13, 3400, .4, .25, .6]]],
  ['eyes', [[0, .2, 5200, .26, .5], [E.glass, .05, 1100, .5, .15], [E.road + .1, .09, 2200, .42, .4, .4], [E.back, .05, 1100, .48, .15, .2], [E.slam, .03, 800, .42, .08]]],
  ['drive', [[0, .04, 900, .45, .1], [Z.lands, .05, 1100, .4, .5, .3], [Z.street, .16, 8500, 0, 1.2], [Z.plaza, .24, 7500, .12, .5], [Z.plaza + A.glows, .1, 7500, .03, .2, .15], [Z.plaza + A.cuts, .03, 3000, 0, .05, .1]]],
  // it rains less and less, and then only the gutters do
  ['crash', [[0, .3, 9000, 0, .6], [K.slow, .1, 480, 0, .6, .12], [K.real, .34, 8500, 0, .5, .06], [K.dry[0], .34, 8500, 0, .5], [K.dry[0] + .1, .17, 7500, 0, .4, 2.4], [6.2, .05, 6500, 0, .4, 1.7], [8, 0, 6000, 0, .36, 1.6], [22, 0, 6000, 0, .3, 1], [26.5, 0, 6000, 0, 0, 1.8]]],
]
const column = (i: 1 | 2 | 3 | 4, k = 1): Points => EARS.flatMap(([scene, list]) => held(AT[scene], list.map(e => [e[0], e[i] * k, e[5]] as const)))

export function weather(d: Desk) {
  const start = AT.windows, loop = true
  for (const [i, pan] of [-.85, .85].entries()) {
    d.play('ambience', rainfall(7 + i * 1.3, 1 + i, { near: 64 }), start, { loop, pan, level: column(1), low: column(2), gain: 1 })
    d.play('ambience', rainfall(5.3 + i * 1.1, 3 + i, { near: 150, hiss: .3, size: 1.8 }), start, { loop, pan: pan * .7, level: column(3), low: 3000, high: 210, gain: 1 })
    d.play('ambience', air(11 + i * 2, 3 + i, 330 + i * 120, { q: .8, sway: .45, slow: .13 }), start, { loop, pan, level: column(4, .036), gain: 1 })
  }
  // the storm: it is over the hills, then over the tractor, and it goes on without them
  const S = AT.windows, X = AT.crash
  d.play('ambience', thunder(6, 0, 2), S - .3, { gain: .2, pan: -.3 }); d.play('ambience', thunder(5.5, .3, 7), S + W.thunder, { gain: .3, pan: .3, low: 1500 })
  d.play('ambience', thunder(5.5, .6, 4), AT.town + T.thunder, { gain: .4, pan: .2, room: { square: .3 } }); d.play('ambience', thunder(6.5, 0, 12), AT.road + 3.6, { gain: .13, low: 400 })
  d.play('ambience', thunder(6, .1, 9), AT.doorbell + D.back + .1, { gain: .16, low: 500 }); d.play('ambience', thunder(6, 0, 15), AT.eyes + E.road, { gain: .14, pan: .4, low: 700 })
  d.play('effects', thunder(6, 1, 5), X + K.hits - .03, { gain: .42, room: { square: .35 }, rate: [[X + K.slow, 1], [X + K.slow + .14, .4], [X + K.real, .4], [X + K.real + .1, .9]], low: held(X, [[0, 15000], [K.slow, 420, .12], [K.real, 3000, .06]]), level: [[X, 1], [X + 2.6, .5], [X + 5.5, .2]] })
  d.play('ambience', thunder(6.5, 0, 21), X + 5.2, { gain: .1, pan: .6, low: 420 })
  // what falls from the eaves: at the house, at the door, and after the rain
  const chance = dice(11), falls = (from: number, to: number, per: number, gain: number, room: How['room']) => { for (let t = from; t < to; t += (.3 + 1.4 * chance()) / per) d.play('ambience', drip(1 + Math.floor(chance() * 14)), t, { gain: gain * (.3 + .7 * chance() ** 2), pan: chance() * 1.6 - .8, room, rate: .9 + chance() * .3 }) }
  falls(S + .2, S + 3, 5, .05, { yard: .4 }); falls(S + 16.4, AT.ride + BAR, 5, .05, { yard: .4 }); falls(AT.doorbell, AT.doorbell + D.bell, 4, .05, { porch: .6 }); falls(AT.doorbell + D.bell, AT.doorbell + D.back, 3, .06, { porch: .8 }); falls(AT.doorbell + D.back, AT.ground + 12, 3.4, .045, { porch: .6 })
  falls(X + 5, X + 8, 3, .035, { street: .5 }); falls(X + 8, X + 13, 2.2, .045, { street: .6 }); falls(X + 13, X + 25, 1.1, .035, { street: .7 })
}

/** Things that are loose and shake: planks, chains, a bucket. */
function rattles(d: Desk, from: number, to: number, per: number, gain: number, how: How = {}) {
  const chance = dice(from)
  for (let t = from; t < to; t += (.2 + 1.6 * chance()) / per) { const what = chance(), s = 1 + Math.floor(chance() * 9); d.play('effects', what < .55 ? wood(s) : what < .72 ? click(s) : what < .9 ? steel(s) : sheet(s), t, { gain: gain * (.3 + .7 * chance() ** 2), pan: chance() * 1.2 - .6, rate: .8 + chance() * .4, room: { trailer: .5 }, ...how }) }
}
export function engine(d: Desk) {
  // the first ride: it catches, idles, leaves the yard, goes by the yellow sign and through the streets, to a door
  const R0 = AT.ride + R.catches, away = AT.ride + R.leaves, S = AT.town, V = AT.road, off = AT.doorbell + 2.2, C = ROAD.cuts
  const one = tractor(R0, off + .5, [[R0, 5], [R0 + .25, 16], [R0 + .75, 8.2], [away - .15, 8], [away + .5, 12.5], [away + 2.4, 15], [S, 13.6], [S + 3, 15], [V, 13.2], [V + 6, 12.4], [V + 9, 13.4], [AT.doorbell - .1, 12.6], [AT.doorbell + D.stops, 7], [off - .15, 6.4], [off + .3, 1.6]], [[R0, 1], [R0 + .7, .25], [away - .1, .2], [away + .3, 1], [S, .8], [V, .5], [AT.doorbell, .3], [off, .1]])
  d.play('effects', one, R0, {
    room: { yard: .1, street: .14 }, pan: [...held(AT.ride, [[R.catches, 0], [7.5 * BAR, .1], [R.leaves, .85, 2.2]]), ...held(S, [[0, -.1], [T.passes, .05, .6]]), ...held(V, [[0, .25], [C[1], -.3], [C[2], .25], [C[3], -.3], [C[4], .1], [C[5], .25]]), ...held(AT.doorbell, [[0, -.7], [.05, -.35, 1.2]])],
    level: [...held(AT.ride, [[R.catches, .5], [R.catches + .6, .3, .4], [7.5 * BAR, .3], [R.leaves + .1, .42, .4], [R.leaves + .9, .1, 1.7]]), ...held(S, [[0, .08], [.1, .5, 1.3], [T.passes, .3, .6], [T.dark, .06, 3.4]]), ...held(V, [[0, .2], [C[1], .17], [C[2], .18], [C[3], .1], [C[4], .2], [C[5], .2], [ROAD.out, .3, .4]]), ...held(AT.doorbell, [[0, .42], [.1, .3, 1.2], [2.2, 0, .42]])],
    low: [...held(AT.ride, [[R.catches, 3200], [7.5 * BAR, 9000], [R.leaves + .6, 3000, 2]]), ...held(S, [[0, 900], [.1, 9000, 1.3], [T.passes + .2, 1200, 4]]), ...held(V, [[0, 2200], [C[1], 1300], [C[2], 2200], [C[3], 900], [C[4], 2800], [C[5], 2200]]), ...held(AT.doorbell, [[0, 8000]])],
  })
  // the second one: a fox drives it, and it ends against a lamp
  const Q = AT.drive, X = AT.crash, P = AT.above, start = Q + Z.catches, F = Z.first
  const two = tractor(start, X + 3.1, [[start, 6], [start + .25, 14], [start + .7, 8.6], [Q + Z.lands - .02, 8.4], [Q + Z.pops, 19], [Q + Z.pops + .12, 15], [Q + Z.downs, 20], [Q + Z.again + .1, 17], [Q + F, 22], [Q + Z.swerves, 25], [P + A.skids, 24], [P + A.skids + .6, 17], [P + A.written, 23], [P + A.glows, 24], [X + K.hits, 22], [X + K.hits + .1, 7], [X + K.real, 5.4], [X + 2.5, 3.6], [X + 3.05, 2.2]], [[start, 1], [start + .7, .3], [Q + Z.lands - .02, .3], [Q + Z.lands + .1, 1], [X + K.hits, 1], [X + K.real, .5], [X + 3, .1]], 3)
  d.play('effects', two, start, {
    room: { cab: .1, street: .12 }, pan: [...held(Q, [[Z.catches, 0], [Z.street, .1]]), ...held(P, [[0, -.1], [A.skids, .35, .8], [A.skids + .8, -.35, .9], [A.written, .1, .5]]), ...held(X, [[0, 0]])],
    level: [...held(Q, [[Z.catches, .42], [Z.catches + .5, .24, .4], [Z.lands, .4, .1], [Z.street, .2]]), ...held(P, [[0, .15], [A.skids, .1, .4], [A.written, .15, .3], [A.glows, .02, .12], [A.cuts, 0, .05]]), ...held(X, [[0, .4], [K.slow, .16, .1], [K.real, .26, .06], [3.05, 0, .05]])],
    low: [...held(Q, [[Z.catches, 3200], [Z.lands, 4200, .2], [Z.street, 9000]]), ...held(P, [[0, 5200]]), ...held(X, [[0, 9000], [K.slow, 300, .12], [K.real, 5000, .06]])],
    high: held(Q, [[Z.catches, 40], [Z.street, 95], [Z.crash, 40]]), rate: [[X + K.slow, 1], [X + K.slow + .12, .55], [X + K.real, .55], [X + K.real + .1, 1]],
  })
  // tyres on wet stones
  for (const [i, pan] of [-.6, .6].entries()) d.play('effects', air(4.3 + i, 21 + i, 2300, { q: .4, sway: .12, slow: .6 }), AT.ride, {
    loop: true, pan, high: 500, long: X + K.hits + .05 - AT.ride,
    level: [...held(AT.ride, [[0, 0], [R.leaves, .05, .9], [R.leaves + 1, .015, 1.5]]), ...held(S, [[0, .01], [.4, .2, 1.05], [T.passes - .1, .07, .7], [T.dark, .008, 3]]), ...held(V, [[0, .04], [C[1], .05], [C[3], .035], [C[4], .015], [C[5], .035]]), ...held(AT.doorbell, [[0, .09], [.2, 0, 1.15], [30, 0]]), ...held(Q, [[0, 0], [Z.lands, .03, .5], [Z.street, .1]]), ...held(P, [[0, .06], [A.glows, 0, .1], [A.cuts + .1, 0]]), ...held(X, [[0, .1]])],
  })
  rattles(d, V, V + C[4], 7, .05, { low: 3400 }); rattles(d, V + C[4], V + C[5], 5, .03, { low: 1500 }); rattles(d, V + C[5], AT.doorbell + .9, 7, .05, { low: 3400 }); rattles(d, Q + Z.street, P, 16, .11); rattles(d, P + .1, P + A.glows, 11, .05); rattles(d, AT.ride + R.leaves + .1, AT.ride + 11, 8, .05, { pan: .5 })
}

/** The ones who stand about: a moan here, another there. `loud`, along the story. */
export function crowd(d: Desk, from: number, to: number, per: number, loud: Points, how: How = {}) {
  const chance = dice(from * 3)
  for (let t = from; t < to; t += (.4 + 1.2 * chance()) / per) { const s = Math.floor(chance() * 12); d.play('voices', moan(1.1 + (s % 3) * .35, s + 1), t, { pan: chance() * 1.7 - .85, rate: .84 + chance() * .36, room: { street: .5 }, ...how, level: loud, gain: .5 + chance() * .5 }) }
}
/** The lights of a street, that come or go: a relay, and then the current. */
export const relay = (d: Desk, at: number, gain: number, how: How = {}) => { d.play('effects', click(Math.round(at * 7) % 9 + 1, .05), at, { gain, rate: .55, room: { street: .5 }, ...how }); d.play('effects', spark(Math.round(at * 11) % 9 + 1, .12), at + .01, { gain: gain * .5, high: 1800, room: { street: .4 }, ...how }) }
