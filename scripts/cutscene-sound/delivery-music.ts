// The music of "A entrega". It is the waltz of Dortmund, played from the score of the phase: a warm evening on the road,
// a radio in a kitchen, the street's own orchestra that stops looking at its conductor, a whistled tune whose last note
// is a doorbell, the gallop, and four eggs that knock the first four notes of it. Between them, the way silent
// comedies had it, somebody in the pit points at what the feathers do: Chi is an oboe, Ken a clarinet, Pig a bassoon.
import { ABOVE as A, BAR, CHASE as Z, CRASH as K, DOOR as D, EYES as E, GROUND as G, LONG, RIDE, ROAD, TOWN, WINDOWS } from '../../lib/cutscene/delivery/beats'
import { Filter, RATE, clamp, dice, valueAt, type Desk, type How, type Points } from './desk'
import { CHROMATIC, D_SEVEN, G_MAJOR, midiOf, orchestra, run, scale, score, tune, type Line, type Note, type Orchestra, type Who } from './orchestra'

/** The story's second each scene starts at. */
export const AT = (() => { const ids = Object.keys(LONG) as (keyof typeof LONG)[], at = {} as Record<keyof typeof LONG | 'ground' | 'above' | 'crash' | 'end', number>; let t = 0; for (const id of ids) { at[id] = t; t += LONG[id] } at.ground = at.doorbell + D.ground; at.above = at.drive + Z.plaza; at.crash = at.drive + Z.crash; at.end = t; return at })()
const BEAT = BAR / 3, m = (names: string) => names.split(' ').map(midiOf)
/** How loud each line of the score is against the melody. */
const WEIGHT: Record<Line, number> = { melody: 1, basses: .8, chords: .3, cellos: .5, flute: .55, oboe: .5, clarinet: .5, horns: .42, trumpets: .55, trombones: .5, bumbo: .5, snare: .3, plates: .34, celesta: .5 }
const PLAYER: Partial<Record<Line, Who>> = { melody: 'violins', basses: 'basses', chords: 'pizz', cellos: 'cellos', flute: 'flute', oboe: 'oboe', clarinet: 'clarinet', horns: 'horns', trumpets: 'trumpets', trombones: 'trombones', celesta: 'celesta' }

/** Some bars of the score, by the lines asked for (each with its weight, or with another player). */
function waltz(o: Orchestra, bank: number, at: number, from: number, to: number, lines: Partial<Record<Line, number | readonly [Who, number, number?]>>, how: How = {}) {
  for (const [line, v] of Object.entries(lines) as [Line, number | readonly [Who, number, number?]][]) {
    const [who, k, up] = typeof v === 'number' ? [PLAYER[line], v, 0] : [v[0], v[1], v[2] ?? 0], notes = score(bank, line, at, BAR, from, to, { up }), gain = WEIGHT[line] * k * (how.gain ?? 1)
    if (line === 'bumbo' || line === 'snare' || line === 'plates') for (const [t, , , s] of notes) o.strike(line === 'snare' ? 'light' : line, t, gain * s, { ...how, gain: undefined })
    else o.play(who!, notes, { ...how, gain })
  }
}
const chord = (o: Orchestra, who: Who, notes: string, at: number, long: number, strong: number, how: How = {}) => { for (const midi of m(notes)) o.note(who, at, long, midi, strong, how) }
/** Bows that shake on the same notes, growing or dying: `per` strokes a second. */
function shiver(o: Orchestra, notes: readonly number[], from: number, to: number, a: number, b: number, { per = 13, climb = 0, how = {} as How } = {}) {
  const chance = dice(from)
  for (let i = 0, t = from; t < to; i++, t += 1 / per * (.94 + chance() * .12)) { const k = (t - from) / (to - from); for (const midi of notes) o.note('spiccato', t + chance() * .012, .1, midi + Math.round(climb * k), a + (b - a) * k, { ...how, gain: .34 * (how.gain ?? 1) }) }
}

// ---------- 1 to 3: the house, the road, the sign ----------
function evening(d: Desk, o: Orchestra) {
  const S = AT.windows, far: Points = [[S + 11.7, 1], [S + 13.2, 0]], near: Points = [[S + 11.9, 0], [S + 13.3, 1]], full = { chords: .8, basses: 1 }
  o.play('harp', run(m('g2 d3 g3 b3 d4 g4 b4 d5'), S, S + .36, .45, .7, 2), { gain: .7 })
  o.strike('triangle', S + .02, .07)
  // a clarinet begins it; the violins come in when it repeats itself, and the cellos under them
  waltz(o, 0, S, 0, 8, { melody: ['clarinet', 1.05], ...full, celesta: .8, horns: .7 })
  waltz(o, 0, S, 0, 12, { chords: ['harp', .55] })
  waltz(o, 0, S + 4 * BAR, 4, 8, { melody: .62, oboe: .7, flute: .6, bumbo: .4 })
  waltz(o, 0, S + 8 * BAR, 8, 12, { melody: 1, ...full, cellos: 1, flute: .6, clarinet: .6, horns: .8, celesta: .7, bumbo: .5 }, { level: far })
  // it was the radio of the kitchen all along
  waltz(o, 0, S + 10 * BAR, 10, 16, { melody: 1.3, ...full, cellos: 1, flute: .8, clarinet: .8, horns: .8, celesta: .8 }, { level: near, into: 'radio', room: {} })

  // the winds of the ride, two bars each
  const R = AT.ride, light = { chords: .85, basses: 1, cellos: ['plucked', .5], snare: .5 } as const
  waltz(o, 1, R, 0, 2, { melody: ['flute', 1.35], celesta: .7, ...light }); waltz(o, 1, R + 2 * BAR, 2, 4, { melody: ['oboe', 1.2], celesta: .8, ...light })
  waltz(o, 1, R + 4 * BAR, 4, 6, { melody: ['clarinet', 1.15], ...light }); waltz(o, 1, R + 6 * BAR, 6, 8, { melody: ['flute', 1.35], horns: .9, celesta: .8, ...light })
  waltz(o, 1, R + 6 * BAR, 6, 8, { melody: ['clarinet', .6] })
  o.strike('triangle', R, .06); o.strike('triangle', R + 4 * BAR, .06); d.duck('music', R + RIDE.tries[0] - .1, 7, RIDE.catches - RIDE.tries[0], .5, .25)
  o.strike('splash', R + RIDE.catches + .02, .1); o.play('flute', run(scale(74, 86, [2, 4, 6, 7, 9, 11, 1]), R + RIDE.catches - .02, R + 7 * BAR + .06, .5, .8, .09)); d.duck('music', R + RIDE.catches + .35, 3, .5, .6)
  // Pig stays: the same tune, on the bassoon
  waltz(o, 1, R + 8 * BAR, 8, 10, { melody: ['bassoon', 1.25, -24], chords: .6, basses: .9 }); waltz(o, 1, R + 8 * BAR, 8, 10, { melody: ['oboe', .42] })
  chord(o, 'violas', 'd4 f#4', R + 8 * BAR, BAR * .98, .42); chord(o, 'violas', 'c#4 f#4', R + 9 * BAR, BAR * .98, .36); chord(o, 'cellos', 'b2', R + 8 * BAR, BAR, .4); chord(o, 'cellos', 'f#2', R + 9 * BAR, BAR, .36)

  const T = AT.town
  waltz(o, 1, T, 10, 12, { melody: ['flute', 1.2], chords: .7, basses: 1, celesta: 1, bumbo: .5 }); waltz(o, 1, T, 10, 12, { melody: ['clarinet', .7] })
  waltz(o, 1, T + 2 * BAR, 12, 14, { melody: ['clarinet', 1.1], chords: .6, basses: 1, bumbo: .4 }); waltz(o, 1, T + 2 * BAR, 12, 14, { melody: ['bassoon', .5, -12] })
  waltz(o, 1, T + 4 * BAR, 14, 16, { melody: ['flute', 1.2], horns: 1.2, celesta: .9, chords: .6, basses: 1 }); waltz(o, 1, T + 4 * BAR, 14, 16, { melody: ['oboe', .7] })
  // the lights find the sign
  o.roll('plates', T + .1, T + TOWN.lights + .7, .04, .34); o.play('celesta', run(m('g5 b5 d6 g6 b6'), T + TOWN.lights - .05, T + TOWN.lights + .4, .45, .75, 1)); chord(o, 'horns', 'g3 d4', T + TOWN.lights, BEAT * 1.4, .62); chord(o, 'horns', 'b3 g4', T + TOWN.lights + BEAT * 1.5, BEAT * 3.4, .66)
  for (const [i, c] of ['b3 d4', 'b3 f4', 'a3 f#4', 'g3 e4', 'a3 f#4', 'c4 f#4'].entries()) chord(o, 'violas', c, T + i * BAR, BAR * .98, .3 + (i > 3 ? .12 * (i - 3) : 0))
  o.roll('timpani', T + TOWN.flash + .1, AT.road - .02, .12, .9, 38); o.strike('tamtam', T + TOWN.flash, .035); shiver(o, m('f#5 c6'), T + TOWN.flash, AT.road - .05, .08, .5)
}

// ---------- 4: the street loses its orchestra ----------
/** Notes until somebody stops playing: the last one falls off the tune. */
function leaving(notes: readonly Note[], end: number, by = .82): [Note[], Note[], (n: Note) => Points] {
  const before = notes.filter(n => n[0] + n[1] < end), last = notes.filter(n => n[0] < end && n[0] + n[1] >= end).map(([at, , midi, strong]) => [at, end + .5 - at, midi, strong] as const)
  return [before, last, ([at]) => [[at, 1], [end - .02, 1], [end + .22, (1 + by) / 2], [end + .5, by * .94]]]
}
function street(d: Desk, o: Orchestra) {
  const S = AT.road, end = (bank: number, line: Line, who: Who, at: number, k: number, by?: number, up = 0) => {
    const [before, last, falls] = leaving(score(bank, line, S, BAR, 0, 10, { up }), S + at, by), gain = WEIGHT[line] * k
    o.play(who, before, { gain, into: 'outside', room: {} }); for (const n of last) o.play(who, [n], { gain, into: 'outside', room: {}, rate: falls(n), level: [[n[0], 1], [S + at, 1], [S + at + .5, 0]] })
  }
  o.strike('plates', S, .16, { into: 'outside', room: {} }); o.strike('bumbo', S, .3, { into: 'outside', room: {} })
  end(2, 'celesta', 'celesta', 3.2, .9); end(2, 'flute', 'flute', 3.3, .8, .9); end(2, 'trumpets', 'trumpets', 4.5, .9, .7); end(2, 'trombones', 'trombones', 4.3, 1, .75)
  for (const [t, , , s] of score(2, 'snare', S, BAR, 0, 4)) if (t < S + 4.6) o.strike('light', t, .16 * s, { into: 'outside', room: {} })
  end(2, 'horns', 'horns', 5.7, 1, .84); end(2, 'melody', 'violins', ROAD.turns + .06, 1.25, .74); end(2, 'melody', 'clarinet', ROAD.gasps - .02, .6, .8); end(2, 'oboe', 'oboe', ROAD.gasps, .7, 1.13)
  end(2, 'cellos', 'cellos', 8.35, .9, .8)
  // the accompaniment goes on by itself, softer, one of them after another
  const lonely = (t: number) => clamp(1.15 - Math.max(0, t - S - ROAD.turns) / 3.6)
  for (const [t, long, midi, s] of score(2, 'chords', S, BAR, 0, 9)) if (t < S + 7.7 || midi % 12 === 7 || midi % 12 === 4) o.note('pizz', t, long, midi, s, { gain: WEIGHT.chords * lonely(t), into: 'outside', room: {} })
  for (const [t, long, midi, s] of score(2, 'basses', S, BAR, 0, 10)) if (t < S + ROAD.all) o.note('basses', t, long, midi, s, { gain: WEIGHT.basses * (.45 + .55 * lonely(t)), into: 'outside', room: {} })
  for (const [t, , , s] of score(2, 'bumbo', S, BAR, 0, 7)) o.strike('soft', t, .22 * s, { into: 'outside', room: {} })
  // the heads
  o.note('bowed', S + ROAD.all, 1.1, 38, .5, { gain: .9, level: [[S + ROAD.all, .3], [S + ROAD.out, 1], [S + 11.5, 0]] }); shiver(o, m('eb5 e5'), S + ROAD.all, S + ROAD.out + .1, .12, .5, { how: { gain: .8 } })
  o.strike('tamtam', S + ROAD.all, .03)
}

// ---------- 5 and 6: the doorbell, the pistol ----------
function doorstep(d: Desk, o: Orchestra) {
  const S = AT.doorbell, soft: How = { gain: .62, room: { porch: .5, hall: .16 }, low: 3600 }
  // he whistles the tune on; the pit goes with him on tiptoe, to the bar that a doorbell ends
  waltz(o, 2, S + BAR, 10, 14, { basses: ['plucked', .55, 12] }, soft); waltz(o, 0, S + BAR, 10, 14, { chords: .8 }, soft)
  // the door: a low string that was not there, and somebody very polite
  o.note('bowed', S + D.creaks + .1, 2.6, 38, .5, { level: [[S + D.creaks, 0], [S + D.host, .4], [S + D.leans, .65], [S + D.bite, 1.3]] }); o.strike('tamtam', S + D.host, .045)
  o.play('bassoon', tune('d3:1.5 eb3:.9 d3:.5', S + D.host + .02, .3, { strong: .5 }), { gain: .8 }); o.play('pizz', run(m('b3 d4 g4'), S + D.offers, S + D.offers + .24, .4, .55), { gain: .9 })
  shiver(o, m('c#5 e5 g5 bb5'), S + D.leans, S + D.bite - .03, .1, .8, { climb: 3 }); shiver(o, m('e4 bb4'), S + D.leans + .3, S + D.bite - .03, .1, .75, { climb: 2, per: 11 }); o.roll('timpani', S + D.leans + .2, S + D.bite - .02, .08, .7, 38)
  const B = S + D.bite, fall: Points = [[B, 1], [B + .16, 1], [B + .95, .8]], dies: Points = [[B, 1], [B + .3, .8], [B + 1, 0]]
  chord(o, 'trombones', 'd2 ab2 eb3 a3', B, 1, 1, { rate: fall, level: dies, gain: .9 }); chord(o, 'brassy', 'eb4 a4 d5', B, .8, 1, { rate: fall, level: dies, gain: .8 }); o.note('tuba', B, .6, 38, 1); chord(o, 'trumpets', 'g#4 d5 eb5', B, .34, .95, { gain: .7 }); chord(o, 'violins', 'c#6 d6', B, .8, .9, { rate: fall, level: dies, gain: .6 })
  o.strike('bumbo', B, .5); o.strike('plates', B, .3, { long: 1.6, release: 1 }); o.note('timpani', B, 1.2, 38, 1); o.strike('snare', B, .16)
  // a run to the pistol, and it is gone
  const knocked = S + D.draws + .24; o.play('spiccato', run(scale(62, 78, CHROMATIC), S + D.draws - .02, knocked, .5, .95, .09), { gain: .8 }); o.strike('wood', knocked, .22); o.note('timpani', knocked, .5, 45, .9); chord(o, 'trumpets', 'g#4 a4', knocked, .1, .8, { gain: .6 }); chord(o, 'plucked', 'd2 a2', knocked, .5, .95)
}
function pistol(d: Desk, o: Orchestra) {
  const S = AT.ground, dry: How = { room: { porch: .3, hall: .22 } }
  // the hen who runs, the hat that comes after her
  o.play('marimba', run(scale(91, 67, CHROMATIC), S + G.flees + .06, S + G.flees + 1.05, .75, .35, .1), { ...dry, gain: .75, pan: -.2 }); o.play('clarinet', [[S + G.falls, .3, 79, .5]], { ...dry, gain: .6, rate: [[S + G.falls, 1], [S + G.falls + .3, .6]] })
  o.note('bowed', S + .1, 2.2, 38, .6, { level: [[S + .1, .9], [S + G.rests + .1, 0]] })
  // what is that?
  o.play('plucked', [[S + G.looks, .3, midiOf('d3'), .6], [S + G.looks + .3, .5, midiOf('g#3'), .55]], dry); o.play('oboe', [[S + 3.3, .1, midiOf('d5'), .4], [S + 3.42, .16, midiOf('g#5'), .4]], { ...dry, gain: .7 })
  // the neck, the first time: as far as it goes, twice
  o.strike('wood', S + G.peeks + .06, .1); o.note('oboe', S + G.peeks + .08, .09, 79, .6, dry); o.play('plucked', run(m('f#3 e3 d#3 d3 c#3 c3 b2'), S + 4.52, S + G.short, .45, .85, .2), dry); o.play('oboe', run(m('c5 b4 bb4 a4 g#4 g4 f#4'), S + 4.52, S + G.short, .3, .55, .07), { ...dry, gain: .7 })
  for (const at of [G.short + .09, G.short + .29]) { o.strike('stick', S + at, .09); o.note('pizz', S + at, .2, 54, .8, dry) }
  // nobody saw; a breath; and all of it
  o.play('pizz', [[S + G.checks, .2, 62, .6], [S + G.checks + .17, .3, 65, .6]], dry)
  const down = [S + G.breath + .42, S + G.bites - .02] as const; o.play('violins', [[down[0], down[1] - down[0], 86, .5]], { ...dry, gain: .5, rate: [[down[0], 1], [down[1], .5]], level: [[down[0], .2], [down[1], 1]] }); o.play('oboe', [[down[0], down[1] - down[0], 74, .6]], { ...dry, gain: .7, rate: [[down[0], 1.05], [down[1], .53]] }); shiver(o, m('d4 a4'), down[0], down[1], .1, .6, { how: dry })
  chord(o, 'plucked', 'd2 a2 d3', S + G.bites, .5, .95, dry); chord(o, 'pizz', 'f#4 a4 d5', S + G.bites + .01, .3, .8, dry); o.play('oboe', run(m('d4 f#4 a4 d5 f#5'), S + G.bites + .22, S + G.clank - .06, .4, .7, .1), { ...dry, gain: .7 })
  // the iron on the board: everybody holds their breath, and a hat turns round
  chord(o, 'trumpets', 'c#5 d5', S + G.clank, .12, .9, { gain: .5, low: 2600 }); o.note('timpani', S + G.clank, .3, 38, .6)
  const low = (at: number, midi: number, long: number, strong: number) => { o.note('tuba', at, long, midi, strong, { gain: .75, low: 700 }); o.note('bassoon', at, long, midi + 12, strong, { gain: .5 }); o.note('bowed', at, long, midi, strong, { gain: .7 }) }
  low(S + G.turns + .1, 38, .42, .5); low(S + G.turns + .56, 39, .62, .62)
  for (const at of G.tries) { o.note('timpani', S + at, .25, 41, .55); chord(o, 'pizz', 'g#4 a4', S + at, .1, .7, dry) }
  // turn it round!
  o.play('oboe', [[S + G.squints, .1, 67, .45], [S + G.squints + .14, .14, 66, .45]], { ...dry, gain: .7 }); o.strike('triangle', S + G.tilts, .11); o.play('celesta', [[S + G.tilts, 1, 91, .6], [S + G.tilts + .07, 1, 95, .6]]); o.play('harp', run(m('d4 f#4 a4 d5 f#5 a5'), S + G.tilts + .02, S + G.tilts + .22, .3, .5, .8), { gain: .6 }); o.play('pizz', [[S + G.inside, .3, 55, .8]], dry)
  // he comes, on somebody else's legs; and he is not alone
  for (let i = 0, t = G.comes; t < G.stops - .1; i++, t += .82) { const far = (t - G.comes) / (G.stops - G.comes); low(S + t + .3, [38, 39, 38, 40][i % 4], .5, .42 + far * .3); o.note('timpani', S + t + .3, .4, 38, .3 + far * .3) }
  shiver(o, m('a5 bb5'), S + G.stops - .5, S + 12.62, .06, .22, { per: 14 })
  for (const [i, at] of G.more.entries()) low(S + at, [41, 42][i], .5, .6 + i * .1)
  o.play('flute', [[S + 11.42, .24, 88, .4]], { ...dry, gain: .5, rate: [[S + 11.42, 1], [S + 11.66, .5]] }); o.note('marimba', S + 11.65, .3, 74, .5, { ...dry, gain: .7 })
}

// ---------- 7: the lamps, the glass ----------
function glass(d: Desk, o: Orchestra) {
  const S = AT.eyes, dry: How = { room: { cab: .3, hall: .2 } }
  // a lamp, another, nearer: a step up each
  for (const [i, at] of E.lamps.entries()) { const until = E.lamps[i + 1] ?? E.glass, midi = [38, 39, 41, 42][i], v = .45 + i * .16; o.note('timpani', S + at, .8, midi, v); o.note('bowed', S + at, until - at, midi, v, { gain: .9 }); o.note('tuba', S + at, Math.min(.7, until - at), midi, v * .9, { gain: .7, low: 900 + i * 500 }); chord(o, 'horns', ['a3 d4', 'bb3 eb4', 'c4 f4', 'c4 f#4 a4'][i], S + at, until - at, v * .8, { gain: .8 }); shiver(o, [[69, 74], [70, 75], [72, 77], [72, 78, 81]][i], S + at + .1, S + until - .02, .1 + i * .08, .22 + i * .14); o.strike('soft', S + at, .16 + i * .07) }
  // behind glass, nothing. Who sleeps there wakes slowly: a clarinet stretches
  o.play('clarinet', run(m('d3 g3 b3 d4'), S + E.rises + .06, S + E.yawns - .04, .3, .42, .16), { ...dry, gain: .9 })
  const Y = S + E.yawns; o.play('clarinet', [[Y, .92, 62, .62]], { ...dry, gain: 1.05, rate: [[Y, 1], [Y + .1, 1.02], [Y + .42, 1.68], [Y + .52, 1.66], [Y + .9, .72]] })
  o.play('pizz', [[S + E.sees, .2, 67, .5]], dry)
  // they look at each other; one of them is hungry
  o.play('clarinet', tune("d4:1 c#4:1' d4:1 f4:1.6 e4:.8' c#4:1.6", S + E.sees + .42, .2, { strong: .55 }), { ...dry, gain: .95 }); o.play('plucked', [[S + E.sees + .42, .4, 38, .55], [S + E.sees + 1.02, .4, 45, .5]], dry)
  o.play('flute', run(m('e5 f5 f#5 g5'), S + E.licks, S + E.licks + .26, .3, .45, .07), { ...dry, gain: .6 }); o.play('oboe', [[S + 6.42, .07, 75, .45], [S + 6.55, .07, 74, .4], [S + 6.68, .12, 71, .4]], { ...dry, gain: .8 })
  for (const [i, at] of E.wipes.entries()) o.play('pizz', [[S + at + .05, .2, 62 + i * 5, .5]], dry)
  // what the breath was hiding
  const C = S + E.crowd; chord(o, 'brassy', 'c4 f#4 b4 f5', C, .74, .8, { gain: .62, low: 2400, level: [[C, 1], [C + .12, .34], [C + .7, .6]] }); chord(o, 'trumpets', 'b4 c5 f5', C, .5, .7, { gain: .5, low: 2600, level: [[C, 1], [C + .14, .3], [C + .5, .1]] }); shiver(o, m('c6 f#6'), C, C + .74, .55, .3); o.note('timpani', C, .6, 42, .8); o.strike('soft', C, .24)
  // the road, wide and blue: he could
  const F = S + E.road + .1; o.play('harp', run(m('eb3 bb3 eb4 g4 bb4 eb5 g5'), F, F + .5, .4, .55, 1.8), { gain: .7 }); chord(o, 'violas', 'g4 bb4', F, .95, .4, dry); o.play('flute', tune('bb5:1.6 g5:.8', F + .24, .24, { strong: .5 }), { gain: .9 })
  // Chi asks, with both wings
  o.play('oboe', tune("d5:1.4 c5:.8 b4:.5' c5:.5' b4:1", S + E.wing + .06, .2, { strong: .55 }), { ...dry, gain: 1.05 }); chord(o, 'violas', 'd4 f#4', S + E.wing + .1, .8, .32, dry)
  o.play('clarinet', [[S + E.back + .12, .12, 55, .5], [S + E.back + .3, .18, 54, .5]], { ...dry, gain: .9 })
  o.note('timpani', S + E.slam, .5, 43, .6)
  // a paw on the glass, and what the doorbell said
  chord(o, 'violas', 'b3 d4 g4', S + E.paw + .06, 1, .42); chord(o, 'cellos', 'g2 d3', S + E.paw + .06, 1, .42); chord(o, 'horns', 'd4 g4', S + E.paw + .1, .9, .34)
  o.play('pizz', [[S + E.nods, .3, 71, .6], [S + E.nods + .2, .4, 67, .65]]); o.play('celesta', [[S + E.nods, .5, 83, .4], [S + E.nods + .2, .6, 79, .4]])
  o.roll('snare', S + E.goes - .05, AT.drive, .1, .8); o.roll('timpani', S + E.goes, AT.drive, .1, .7, 38)
}

// ---------- 8: the gallop ----------
/** Bows that never stop: four notes a beat, up and down the chord. */
const gallop = (o: Orchestra, notes: string, at: number, beats: number, strong: number, how: How = {}) => { const list = m(notes), n = list.length * 2 - 2; for (let i = 0; i < beats * 4; i++) { const k = i % n, j = k < list.length ? k : n - k; o.note('spiccato', at + i * BEAT / 4, .09, list[j], strong * (i % 4 ? .82 : 1), { ...how, gain: .6 * (how.gain ?? 1) }) } }
function chase(d: Desk, o: Orchestra) {
  const S = AT.drive, T = S + Z.first
  // in the cab: it only wants to go
  chord(o, 'pizz', 'f#4 a4 c5', S + Z.key, .2, .7); o.play('basses', [0, 1, 2].map(i => [S + Z.catches + .1 + i * .3, .2, 38, .7] as const))
  gallop(o, 'd4 f#4 a4 c5', S + Z.grabs, 3, .5); for (const [i, at] of Z.slaps.entries()) { chord(o, 'trumpets', ['a4 c5', 'c5 d#5', 'd5 f#5'][i], S + at, .11, .85, { gain: .8 }); chord(o, 'trombones', ['d3 a3', 'd3 a3', 'd3 c4'][i], S + at, .12, .8, { gain: .7 }); o.strike('snare', S + at, .16) }
  o.play('flute', [[S + Z.jumps, .3, 81, .6]], { gain: .8, rate: [[S + Z.jumps, .8], [S + Z.jumps + .16, 1.12], [S + Z.lands, .6]] })
  const L = S + Z.lands; chord(o, 'trombones', 'd2 a2 d3', L, .5, 1, { gain: .8 }); o.note('tuba', L, .5, 38, 1); o.note('timpani', L, .8, 38, 1); o.strike('bumbo', L, .36); chord(o, 'brassy', 'f#3 c4 d4', L, .5, .9, { gain: .7 })
  const ahead = [L + .16, T] as const; o.play('spiccato', run([...scale(50, 86, G_MAJOR)], ...ahead, .5, 1, .09), { gain: .95 }); o.play('clarinet', run([...scale(50, 86, G_MAJOR)], ...ahead, .4, .8, .08), { gain: .7 }); o.play('flute', run(scale(74, 95, G_MAJOR), ahead[0] + .5, ahead[1], .5, .9, .07), { gain: .8 }); o.roll('snare', L + .1, T - .02, .3, 1); o.roll('timpani', L + .3, T - .02, .3, 1, 38); o.roll('plates', L + .3, T, .08, .7)
  // six bars of the coda: everybody, and something is run over on every beat
  const all = { melody: 1.15, basses: 1.1, chords: 1, cellos: 1.1, flute: 1, oboe: .9, clarinet: 1, horns: 1.1, trumpets: 1.35, trombones: 1.3, bumbo: 1.05, snare: 1.2, plates: .8, celesta: .9 } as const
  waltz(o, 3, T, 0, 6, all); waltz(o, 3, T, 0, 6, { melody: ['trumpets', .62] }); waltz(o, 3, T, 0, 6, { melody: ['flute', .7, 12], basses: ['tuba', .8, 12] }); waltz(o, 3, T, 0, 6, { melody: ['marimba', .62, 12] })
  for (const [i, c] of ['g4 b4 d5 g5', 'g#4 b4 d5 f5', 'a4 c5 e5 a5', 'a4 c5 d5 f#5', 'g4 b4 d5 g5', 'g#4 b4 d5 f5'].entries()) gallop(o, c, T + i * BAR, 3, .72, { gain: .8 })
  for (let i = 0; i < 6; i++) { o.strike('crash', T + i * BAR, i % 2 ? .1 : .17, { long: 1.3, release: .8 }); o.note('timpani', T + i * BAR, .6, [43, 44, 45, 38, 43, 44][i], .95); if (i < 4) o.roll('snare', T + i * BAR + 2.5 * BEAT, T + (i + 1) * BAR - .01, .3, .85) }

  // from above: round and round, up and down the dominant, until the tyres have written it
  const V = AT.above, turns = [V + A.skids, V + A.hats[0]] as const
  o.play('spiccato', run([...scale(86, 62, D_SEVEN), ...scale(64, 81, G_MAJOR)], ...turns, .85, .95, .09), { gain: .9 }); o.play('clarinet', run([...scale(86, 62, CHROMATIC), ...scale(63, 83, CHROMATIC)], ...turns, .6, .8, .05), { gain: .8 }); o.play('flute', run([...scale(93, 81, D_SEVEN), ...scale(83, 95, G_MAJOR)], ...turns, .6, .8, .1), { gain: .8 })
  chord(o, 'trombones', 'd3 a3 c4', turns[0], 3 * BEAT, .8, { gain: .8, level: [[turns[0], .5], [turns[1], 1.1]] }); chord(o, 'brassy', 'f#3 c4 f#4', turns[0], 3 * BEAT, .8, { gain: .7, level: [[turns[0], .4], [turns[1], 1.1]] }); o.roll('timpani', ...turns, .3, .9, 38); for (let i = 0; i < 4; i++) o.strike('wood', V + A.sharp + i * .07, .13, { rate: 1 + i * .06 })
  // and it is the waltz, from its first note: two beats, one, two, one
  for (const [i, at] of A.hats.entries()) {
    const t = V + at, long = [2, 1, 2, 1][i] * BEAT, midi = midiOf(['b4', 'd5', 'g5', 'f#5'][i])
    o.note('bells', t, 2, midi, 1); o.note('bells', t, 2, midi - 12, .8); for (const [who, up, k] of [['violins', 0, 1.1], ['violins', 12, .6], ['trumpets', 0, .8], ['brassy', -12, .8], ['flute', 12, .7], ['oboe', 0, .7]] as const) o.note(who, t, long * .97, midi + up, .95, { gain: k })
    o.strike('bumbo', t, .4); o.strike('crash', t, i % 2 ? .1 : .17, { long: 1.2, release: .7 }); o.note('timpani', t, .5, [43, 38, 43, 38][i], 1); chord(o, 'trombones', ['g2 d3 b3', 'g2 d3 b3', 'g2 d3 b3', 'd2 d3 a3'][i], t, long * .95, .9, { gain: .7 }); o.note('tuba', t, .4, [43, 38, 43, 38][i], .95); chord(o, 'horns', ['b3 d4 g4', 'b3 d4 g4', 'd4 g4 b4', 'c4 d4 a4'][i], t, long * .95, .8)
  }
  // the light that does not go out: he holds them there
  const H = V + A.glows, C = V + A.cuts, held = C - H, swell: Points = [[H, .9], [H + .2, .66], [C, 1.12]]
  for (const [who, notes, k] of [['violins', 'b5 d6 f6', .85], ['violas', 'd4 g4 b4', .8], ['cellos', 'g2 d3 g3', .8], ['trumpets', 'g4 b4 f5', .7], ['brassy', 'd4 g4 b4', .75], ['trombones', 'g2 d3 f3 b3', .8], ['flute', 'f6 g6', .7], ['oboe', 'd5 f5', .7], ['clarinet', 'b4 d5', .7]] as const) chord(o, who, notes, H, held, .95, { gain: k, level: swell, release: .05 })
  o.note('tuba', H, held, 43, 1, { level: swell, release: .05 }); o.note('bowed', H, held, 43, 1, { level: swell, release: .05 }); o.note('bells', H, held, 77, 1); o.note('bells', H, held, 65, .9); shiver(o, m('g5 b5 d6 f6'), H + .05, C, .55, .95, { per: 14 }); o.play('harp', run([...scale(43, 91, [7, 11, 2, 5])], H, H + .5, .6, .8, 1.4), { gain: 1 }); o.play('celesta', run([...scale(79, 103, [7, 11, 2, 5])], H + .06, H + .6, .5, .7, 1), { gain: .8 })
  o.strike('plates', H, .34, { long: held + .3, release: .3 }); o.strike('bumbo', H, .46); o.roll('timpani', H, C, .6, 1, 43); o.roll('plates', H + .3, C, .2, .6)
}

// ---------- 9: what is left of it ----------
function dawn(d: Desk, o: Orchestra) {
  const S = AT.crash
  // time stops, and a chicken flies: the choir, for a second
  const I = S + K.slow, O = S + K.real, up: Points = [[I, 0], [I + .3, .8], [O - .05, 1.15], [O + .1, 0]], stop: Points = [[I, 1], [O - .02, 1], [O + .1, .5]]
  chord(o, 'choir', 'g3 b3 d4 g4', I, O - I + .1, .8, { gain: 1.1, level: up, rate: stop, room: { hall: 1, square: .3 } }); chord(o, 'horns', 'g2 d3 b3', I + .05, O - I, .6, { gain: .8, level: up, rate: stop }); o.play('harp', run(m('g3 b3 d4 g4 b4 d5 g5 b5'), I + .1, I + .85, .4, .6, 1.4), { gain: .8 }); o.strike('triangle', S + .86, .1); o.note('celesta', S + .86, 1, 95, .6)
  // it falls
  o.play('flute', [[O + .02, .24, 91, .75]], { gain: 1.1, rate: [[O, 1.1], [S + K.lands, .42]], room: { street: .3 } }); o.note('timpani', S + K.lands, .5, 36, .7)
  // a note falls on Chi's head: the last one of the waltz, and it turns to stone
  o.note('marimba', S + K.note, .5, 74, .8, { room: { street: .4 } }); o.note('bells', S + K.note, .8, 74, .35, { room: { street: .4 } }); o.note('marimba', S + K.note + .5, .3, 62, .4, { room: { street: .4 }, low: 900 })
  // the others get off over whoever is in the way
  const near: How = { room: { street: .22, hall: .16 } }
  o.play('pizz', run(m('d4 e4 f#4'), S + K.hens[0], S + K.hens[0] + .3, .4, .55), near); o.play('flute', run(scale(79, 91, CHROMATIC), S + 4.56, S + 5.02, .4, .55, .05), { ...near, gain: .7 })
  for (const [i, at] of K.steps.entries()) { o.note('plucked', S + at, .3, [43, 45, 47, 48][i], .75, near); o.note('pizz', S + at, .2, [67, 69, 71, 72][i], .75, near); o.note('oboe', S + at + .02, .08, [70, 72, 74, 75][i], .55, { ...near, gain: .8 }) }
  o.strike('wood', S + K.hat, .1)
  // Ken, along the rail, over the lamp and into the puddle
  o.play('marimba', run(scale(67, 91, G_MAJOR), S + K.rail, S + K.leaps, .5, .8, .1), { ...near, gain: .9 }); o.play('clarinet', [[S + K.leaps, K.ken - K.leaps, 74, .6]], { ...near, gain: .9, rate: [[S + K.leaps, 1], [S + K.leaps + .2, 1.5], [S + K.ken, .75]] }); o.note('timpani', S + K.ken, .3, 43, .6)
  for (const [i, at] of [7.54, 7.78, 7.94, 8.09].entries()) o.note('harp', S + at, 1.4, m('g4 b4 d5 g5')[i], .5, near)
  o.play('clarinet', tune("d4:1 g4:1 b4:1 a4:1' g4:1.6", S + K.goes + .02, .13, { strong: .55 }), { ...near, gain: .95 })
  // four eggs: two, one, two, one
  for (const [i, at] of K.eggs.entries()) { const midi = m('b5 d6 g6 f#6')[i]; o.note('celesta', S + at, 1.2, midi, .72); o.note('marimba', S + at, .3, midi - 12, .5, near) }
  o.play('oboe', [[S + K.gets, .1, 71, .45], [S + K.turns, .2, 74, .5]], { ...near, gain: .9 })
  for (const [i, at] of K.pops.entries()) o.note('pizz', S + at, .3, m('g4 b4 d5 g5')[i], .6, near)
  // and somebody plays it to the end, slowly, for whoever is left. The player's chicken is already standing there.
  const slow = .235, F = S + 11.2, line = tune('b5:4 d6:2 | g6:4 f#6:2 | f6:4 d6:2 | e6:6 | a5:4 c6:2 | f#6:4 e6:2 | d6:3 c#6:1 d6:1 b5:1 | g5:6', F, slow, { strong: .62 })
  o.play('celesta', line, { gain: 1.1 }); o.play('violins', line.slice(4).map(([at, long, midi, s]) => [at, long, midi - 12, s * .62] as const), { gain: .5, level: [[F + 12 * slow, 0], [F + 20 * slow, 1]] })
  for (const [i, c] of ['g3 b3 d4', 'g3 b3 d4', 'g#3 b3 d4', 'a3 c4 e4', 'a3 c4 e4', 'c4 d4 f#4', 'b3 d4 g4', 'b3 d4 g4'].entries()) { const at = F + i * 6 * slow; o.note('harp', at, 2.4, midiOf(['g2', 'g2', 'g#2', 'a2', 'a2', 'd2', 'g2', 'g2'][i]), .5, { gain: .8 }); for (const k of i === 7 ? [2] : [2, 4]) for (const [j, midi] of m(c).entries()) o.note('harp', at + k * slow + j * .012, 1.6, midi, .34, { gain: .7 }) }
  for (const [i, c] of ['b3 d4', 'b3 d4', 'b3 f4', 'c4 e4', 'c4 e4', 'c4 f#4', 'b3 g4', 'b3 g4'].entries()) chord(o, 'violas', c, F + i * 6 * slow, 6 * slow * (i === 7 ? 1.5 : 1), .3, { gain: .8, level: [[F, .4], [F + 6 * slow, 1], [F + 48 * slow, 1], [F + 54 * slow, 0]] })
}

export function music(d: Desk) {
  // a small loudspeaker behind a cloth, on the shelf; lightning goes through it
  d.group('radio', 'music', ([l, r], from) => {
    const high = new Filter('high', 330, .8), high2 = new Filter('high', 260, .7), low = new Filter('low', 3000, .9), low2 = new Filter('low', 3600, .7), chance = dice(5), S = AT.windows
    let crackle = 0
    for (let i = 0; i < l.length; i++) {
      const t = from + i / RATE - S, near = clamp((t - 12) / 1.4) * clamp((18.5 - t) * 40)
      if (chance() < .00016) crackle = (chance() - .5) * .5; crackle *= .9
      const storm = Math.exp(-Math.max(0, t - WINDOWS.flash) * 9) * (t > WINDOWS.flash ? 1 : 0), dirt = near * ((chance() - .5) * (.006 + storm * .42) + crackle * .06)
      const v = low2.next(low.next(high2.next(high.next(Math.tanh((l[i] + r[i]) * 2.6) * .42 * (1 - .6 * storm) + dirt)))) * 1.25
      l[i] = v * .86; r[i] = v * 1.1
    }
  }, { room: .34 })
  // the street, heard from between the boards; the closer to Chi's face, the less of it
  const S = AT.road, C = ROAD.cuts, colour: Points = [[S, 7200], [S + C[1] - .02, 7200], [S + C[1] + .02, 1700], [S + C[2] - .02, 1700], [S + C[2] + .02, 7200], [S + C[3] - .02, 7200], [S + C[3] + .02, 1300], [S + C[4] - .02, 1300], [S + C[4] + .02, 2200], [S + C[5] - .02, 2200], [S + C[5] + .02, 6000]]
  d.group('outside', 'music', ([l, r], from) => { const f = [new Filter('low', 7000, .6), new Filter('low', 7000, .6)]; for (let i = 0; i < l.length; i++) { if (i % 48 === 0) { const hz = valueAt(colour, from + i / RATE); f[0].set(hz); f[1].set(hz) } l[i] = f[0].next(l[i]); r[i] = f[1].next(r[i]) } }, { street: .5 })
  const o = orchestra(d)
  evening(d, o); street(d, o); doorstep(d, o); pistol(d, o); glass(d, o); chase(d, o); dawn(d, o)
}
