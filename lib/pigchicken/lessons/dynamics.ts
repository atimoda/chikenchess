// O voo do cisne (Copenhague 1869): a piano plays by itself and a swan flies over the snow as high as the music is
// loud. While she holds, the music grows and the swan goes up; when she lets go, it fades and the swan comes down. The
// lanterns on the way say how loud each moment has to be. A whole pass with one still dark is one mistake.
import { msg } from '../../i18n'
import { note } from './tones'
import type { Ctx, Cue, LessonGame, Sound } from './types'

// the chords under each lantern, in A minor (each round takes one row), and the shapes their strength draws, 0 to 1
const CHORDS = [[57, 53, 55, 52, 57, 50, 52], [53, 55, 57, 52, 50, 52, 57], [57, 55, 53, 52, 50, 52, 57], [50, 52, 53, 55, 57, 52, 57]]
const SHAPES: Record<string, (u: number, n: number) => number> = { grow: u => u, fade: u => 1 - u, hill: u => 1 - Math.abs(u * 2 - 1), valley: u => Math.abs(u * 2 - 1), echo: (_, n) => n % 2 ? 0.15 : 0.9 }
const ORDER = ['grow', 'hill', 'fade', 'valley', 'echo']
export const LANTERN = 100
const LEAD = 1.5, TAIL = 1.2, PARTS = 4
export const wantedOf = (c: Ctx, k: number) => c.q[k] / 100
const gapOf = (c: Ctx) => c.v.gap as number
/** When the swan gets to the k-th lantern, and how long a pass is. */
export const lanternTime = (c: Ctx, k: number) => LEAD + k * gapOf(c)
export const passTime = (c: Ctx) => LEAD + (c.q.length - 1) * gapOf(c) + TAIL
/** The strength the way asks for at each moment of a pass. */
export function wayAt(c: Ctx, t: number) {
  const n = c.q.length, k = (t - LEAD) / gapOf(c)
  if (k <= 0) return Math.max(0, wantedOf(c, 0) * (t / LEAD))
  if (k >= n - 1) return Math.max(0, wantedOf(c, n - 1) * (1 - (t - lanternTime(c, n - 1)) / TAIL * 0.6))
  const a = Math.floor(k); return wantedOf(c, a) + (wantedOf(c, a + 1) - wantedOf(c, a)) * (k - a)
}
/** Strength gained or lost in a second: what the way asks for can always be followed. */
const rateOf = (c: Ctx) => c.q.reduce((r, w, k) => Math.max(r, k ? Math.abs(w - c.q[k - 1]) / 100 / gapOf(c) * 1.15 : w / 100 / LEAD * 1.3), 1 / (c.v.charge as number))

// s.at: [the lanterns lit, a bit each; a strength (thousandths) and when it was so (ms); the passes judged; then when
// she took it, let it go, took it... (ms)]. So the strength at any moment is the same in every browser.
const LOG = 4, LOG_MAX = 18
const has = (mask: number, k: number) => (mask >> k & 1) === 1
/** The lanterns already lit. */
export const litLanterns = (c: Ctx) => c.q.map((_, k) => has(c.s.at[0] ?? 0, k))
function swell(c: Ctx, t: number, log: readonly number[] = c.s.at.slice(LOG)) {
  const pass = Math.floor(t / passTime(c)) * passTime(c), rate = rateOf(c)
  let held = false, level = (c.s.at[1] ?? 0) / 1000, now = (c.s.at[2] ?? 0) / 1000
  const go = (to: number) => {
    // (each pass begins down on the snow)
    if (now < pass && to >= pass) { now = pass; level = 0 }
    level = Math.max(0, Math.min(1, level + (held ? rate : -rate) * Math.max(0, to - now))); now = Math.max(now, to)
  }
  let touched = false
  for (const ms of log) { if (ms / 1000 > t) break; go(ms / 1000); held = !held; if (ms / 1000 >= pass) touched = true }
  const before = held
  go(t)
  return { level, held, touched: touched || before }
}
/** How strong it is at a moment of the turn. */
export const strengthAt = (c: Ctx, t: number) => c.s.phase === 'play' ? swell(c, t) : { level: 0, held: false, touched: false }
const count = (c: Ctx) => c.s.at.length - LOG
/** The piano under it all: a broken chord, as loud as asked. */
function piano(c: Ctx, from: number, loud: (t: number) => number): Cue[] {
  const out: Cue[] = [], each = gapOf(c) / PARTS, roots = CHORDS[c.s.round % CHORDS.length], n = c.q.length
  for (let k = 0; k * each < passTime(c) - 0.05; k++) {
    const at = k * each, step = Math.max(0, Math.min(n - 1, Math.floor((at - LEAD) / gapOf(c) + 0.001))), root = roots[step % 7], g = 0.07 + 0.85 * loud(from + at) ** 1.3
    const third = [50, 52, 57].includes(root) ? 3 : 4, tones = [0, 7, 12, 12 + third]
    const s: Sound[] = [note('grandPiano', root + tones[k % PARTS], each * 2.2, g)]
    if (k % PARTS === 0) s.push(note('grandPiano', root - 12, gapOf(c), g * 0.9), note('grandPiano', root + 19 + (step % 2 ? third - 7 + 5 : 0), gapOf(c), g * 0.8))
    out.push({ at, s })
  }
  return out
}
export const dynamics: LessonGame = {
  id: 'dynamics', label: msg('O voo do cisne'), size: { w: 1250, h: 600 }, above: 90, hub: { x: 625, y: 250 },
  base: { rounds: 4, maxRounds: 10, misses: 5, lights: 3 },
  fields: [
    { kind: 'range', key: 'length', label: msg('Lampiões no caminho'), min: 3, max: 7, value: 5 },
    { kind: 'select', key: 'shape', label: msg('Desenho da força'), group: 'music', value: 'each', options: { each: msg('Um em cada rodada'), grow: msg('Crescendo'), fade: msg('Diminuindo'), hill: msg('Cresce e diminui'), valley: msg('Diminui e cresce'), echo: msg('Forte e eco') } },
    { kind: 'range', key: 'near', label: msg('Folga da altura'), hint: msg('Quanto acima ou abaixo do lampião o cisne ainda acende.'), min: 10, max: 50, value: 20, unit: '%' },
    { kind: 'range', key: 'charge', label: msg('Tempo até a força cheia'), min: 0.4, max: 3, step: 0.1, value: 1.5, unit: 's' },
    { kind: 'range', key: 'gap', label: msg('Tempo entre os lampiões'), group: 'music', min: 0.4, max: 2, step: 0.05, value: 0.9, unit: 's' },
  ],
  question: (v, round) => {
    const n = v.length as number, f = SHAPES[v.shape === 'each' ? ORDER[round % ORDER.length] : v.shape as string]
    return Array.from({ length: n }, (_, k) => Math.round((0.08 + 0.84 * f(n > 1 ? k / (n - 1) : 0, k)) * 100))
  },
  start: () => [0, 0, 0, 0],
  demo: c => [...piano(c, 0, t => wayAt(c, t)), ...c.q.map((_, k) => ({ at: lanternTime(c, k), i: LANTERN + k, s: note('bells', 81, 0.8, 0.3) }))],
  demoTime: c => passTime(c),
  loop: (c, lap) => ({ time: passTime(c), cues: piano(c, lap * passTime(c), t => strengthAt(c, t).level) }),
  spots: () => [{ i: 0, x: 625, y: 330, w: 1250, h: 540, hold: 'swell' }],
  press: (c, i, x) => {
    const { held } = swell(c, x)
    if (held !== (i === 1)) return 'none'
    // (the oldest ones are folded into the strength they left)
    while (count(c) >= LOG_MAX) { const ms = c.s.at[LOG + 1], level = swell(c, ms / 1000).level; c.s.at.splice(LOG, 2); c.s.at[1] = Math.round(level * 1000); c.s.at[2] = ms }
    c.s.at.push(Math.round(x * 1000))
    return 'none'
  },
  tick: (c, grace) => {
    const { at, t } = c.s, long = passTime(c), pass = at[3], near = (c.v.near as number) / 100
    for (let k = 0; k < c.q.length; k++) {
      const when = pass * long + lanternTime(c, k)
      if (has(at[0], k) || when + grace > t) continue
      const s = swell(c, when)
      if (!s.touched || Math.abs(s.level - wantedOf(c, k)) > near) continue
      at[0] |= 1 << k
      return at[0] === (1 << c.q.length) - 1 ? 'done' : 'ok'
    }
    if (t < (pass + 1) * long + grace) return 'none'
    at[3]++
    // (a pass nobody flew costs nothing)
    return swell(c, (pass + 1) * long - 0.001).touched ? 'miss' : 'none'
  },
  sound: () => [],
  reward: c => [...c.q.map((_, k) => ({ at: k * 0.16, i: LANTERN + k, s: note('bells', [69, 72, 76, 81, 84, 88, 93][k], 0.9, 0.5) })), { at: c.q.length * 0.16 + 0.1, s: [45, 57, 64, 69, 73, 76].map(m => note('grandPiano', m, 1.6, 0.5)) }],
  rewardTime: c => c.q.length * 0.16 + 1.5,
  finale: () => {
    const out: Cue[] = [], up = [57, 60, 64, 69, 72, 76, 81, 84, 88]
    up.forEach((m, k) => out.push({ at: k * 0.16, i: LANTERN + k, s: note('grandPiano', m, 1.2, 0.12 + k * 0.05) }))
    return [...out, { at: 1.6, s: [45, 57, 64, 69, 72, 76, 81].map(m => note('grandPiano', m, 2.4, 0.4)) }]
  },
  // up as late as it can be and still get there; once there, let go
  solve: c => {
    const { t, at } = c.s, long = passTime(c), pass = Math.floor(t / long), k = c.q.findIndex((_, n) => pass * long + lanternTime(c, n) > t)
    const { level, held } = swell(c, t), left = k < 0 ? -1 : (wantedOf(c, k) - level) - rateOf(c) * (pass * long + lanternTime(c, k) - t)
    if (at[0] === (1 << c.q.length) - 1) return null
    return held ? left < -0.06 || k < 0 ? { i: 1, x: t, at: t } : null : k >= 0 && left >= -0.02 ? { i: 0, x: t, at: t } : null
  },
}
