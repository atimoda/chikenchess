// What the effects of a scene of "A entrega" are played with, and the small things that more than one of them does.
import { clamp, dice, type Desk, type How, type Points, type Sound } from './desk'
import * as F from './foley'
import { measure, once } from './orchestra'
import * as V from './voices'

/** What a scene needs: its own seconds, and the place that answers. */
export function scene(d: Desk, start: number, room: How['room']) {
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
export const claw = (s: number) => F.claw(s), nails = (s: number) => F.claw(s, true), shoe = (s: number) => F.shoe(s), paw = (s: number) => F.paw(s)
/** A paw in a puddle. */
export const wet = (s: number) => once(`wet ${s}`, () => F.finish(F.over(F.over(F.samples(.4), F.paw(s), 0, .8), F.splash(.12, s), .004, .55)))
/** Metal that is dragged over stones, faster and then slower: `turns` a second. */
export const scrape = (seconds: number, turns: number, seed = 1) => once(`scrape ${seconds} ${turns} ${seed}`, () => { const c = dice(seed), grain = Array.from({ length: 200 }, () => c() ** 2), k = (t: number) => clamp(1 - t / seconds); return F.finish(F.over(F.gust(seconds, t => k(t) ** 1.2 * (.3 + .7 * grain[Math.floor(t * 130) % 200]) * (.55 + .45 * Math.sin(2 * Math.PI * turns * (seconds - (seconds - t) * k(t)))), t => 1700 + 1900 * k(t), { q: 1.6, seed }), F.gust(seconds, t => k(t) ** 1.6 * grain[Math.floor(t * 90 + 7) % 200], 5200, { q: 2.4, seed: seed + 2 }), 0, .5)) })
