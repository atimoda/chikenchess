// What every Jogo musical shares (types.ts has the pieces of one): its clock, the rounds, the mistakes and the win. Pure.
// Who decides and what goes over the network: lib/pigchicken/lesson-store.ts.
import { msg } from '../../i18n'
import type { Ctx, Cue, LessonField, LessonGame, LessonState, LessonValues, Sound, Verdict } from './types'

// ---------- the fields every game has ----------
export const commonFields = (g: LessonGame): LessonField[] => [
  ...(g.rounds ? [] : [{ kind: 'range', key: 'rounds', label: msg('Rodadas'), min: 1, max: g.base.maxRounds, value: g.base.rounds } as const]),
  { kind: 'range', key: 'misses', label: msg('Erros até quebrar'), hint: msg('Quantos erros o jogo aguenta. No último, tudo cai.'), min: 0, max: 20, value: g.base.misses, zero: msg('Nunca') },
  { kind: 'select', key: 'missesIn', label: msg('Erros somam'), options: { game: msg('No jogo inteiro'), round: msg('Em cada rodada') }, value: g.base.missesIn ?? 'game', when: v => !!v.misses },
  { kind: 'range', key: 'lights', label: msg('Rodadas com ajuda visual'), hint: msg('Nas primeiras rodadas as respostas aparecem. Depois é só de ouvido.'), group: 'help', min: 0, max: g.base.maxRounds, value: g.base.lights },
  ...(g.base.again === undefined ? [] : [{ kind: 'range', key: 'again', label: msg('Repetir a pergunta a cada'), hint: msg('Tempo sem ninguém tocar até a pergunta soar de novo.'), group: 'help', min: 0, max: 30, value: g.base.again, unit: 's', zero: msg('Nunca') } as const]),
]
const fieldsKept = new Map<string, readonly LessonField[]>()
export function fieldsOf(g: LessonGame): readonly LessonField[] {
  let f = fieldsKept.get(g.id)
  if (!f) fieldsKept.set(g.id, f = [...commonFields(g), ...g.fields])
  return f
}
export const defaultValues = (g: LessonGame): LessonValues => Object.fromEntries(fieldsOf(g).map(f => [f.key, f.value]))
export function normalizeValues(g: LessonGame, raw: unknown): LessonValues {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, out: LessonValues = {}
  for (const f of fieldsOf(g)) {
    const r = o[f.key]
    if (f.kind === 'range') {
      const per = Math.round(1 / (f.step ?? 1))
      out[f.key] = typeof r === 'number' && Number.isFinite(r) ? Math.round(Math.max(f.min, Math.min(f.max, r)) * per) / per : f.value
    } else if (f.kind === 'steps') out[f.key] = typeof r === 'number' && Number.isInteger(r) && r > 0 && r < 2 ** f.steps ? r : f.value
    else if (f.kind === 'check') out[f.key] = typeof r === 'boolean' ? r : f.value
    else out[f.key] = typeof r === 'string' && Object.hasOwn(f.options, r) ? r : f.value
  }
  return out
}

// ---------- the state ----------
export type LessonEvent =
  // a target sounds (s: what, as the round stood before the press was judged)
  | { kind: 'press'; i: number; x: number; s: readonly Sound[] }
  // (mark: the place that shows it)
  | { kind: 'ok' | 'miss' | 'clear' | 'break'; mark?: number } | { kind: 'soft' } | { kind: 'mend' } | { kind: 'win' } | { kind: 'prize' }
const LONG_AGO = 99
export const newLesson = (): LessonState => ({ phase: 'idle', t: 0, seed: 0, round: 0, misses: 0, people: 1, at: [], missT: LONG_AGO, missI: -1, hintT: LONG_AGO, rang: new Map(), hold: null, marks: new Map(), early: null, quiet: 0, away: 0 })
export const roundsOf = (g: LessonGame, v: LessonValues) => g.rounds?.(v) ?? (v.rounds as number)
/** The same numbers in every browser, from a seed. */
export function seeded(seed: number) {
  let a = seed >>> 0
  return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
}
const asked = new Map<string, number[]>()
/** The question of this round. */
export function questionOf(g: LessonGame, v: LessonValues, s: LessonState): readonly number[] {
  const key = `${g.id}:${s.seed}:${s.round}:${JSON.stringify(v)}`
  let q = asked.get(key)
  if (!q) { if (asked.size > 60) asked.clear(); asked.set(key, q = g.question(v, s.round, seeded(s.seed * 31 + s.round * 977))) }
  return q
}
export const ctxOf = (g: LessonGame, v: LessonValues, s: LessonState): Ctx => ({ v, s, q: questionOf(g, v, s), lit: s.phase === 'won' || s.round < (v.lights as number) })

export const MEND_TIME = 1.2
const AWAY_TIME = 6, ASK_AFTER = { ok: 0.75, miss: 1.5 }, PRIZE_AT = 1.5, CLEAR_WAIT = 0.35, BUTTON_AT = { broken: 1.5, won: 3.2 }
export const BUTTON = { w: 210, h: 52 }
/** a question played again in the middle of a round starts a moment after the last press */
export const isHinting = (g: LessonGame, c: Ctx) => c.s.phase === 'play' && !g.loop && c.s.hintT < g.demoTime(c)

const enter = (s: LessonState, phase: LessonState['phase'], t = 0) => { s.phase = phase; s.t = t; s.hold = null }
function startRound(g: LessonGame, v: LessonValues, s: LessonState, round: number, people: number, out: LessonEvent[]) {
  s.round = round; s.people = people; s.quiet = 0; s.hintT = LONG_AGO; s.at = []; s.early = null
  if (v.missesIn === 'round' && s.misses) { s.misses = 0; s.missT = LONG_AGO; out.push({ kind: 'mend' }) }
  const c = ctxOf(g, v, s)
  s.at = g.start?.(c) ?? [0]
  enter(s, g.demoTime(c) > 0 ? 'show' : 'play')
}
function startGame(g: LessonGame, v: LessonValues, s: LessonState, people: number, rand: () => number, out: LessonEvent[]) {
  s.seed = 1 + Math.floor(rand() * 1e6); s.misses = 0; s.missT = LONG_AGO; s.missI = -1; s.rang.clear(); s.marks.clear()
  startRound(g, v, s, 0, people, out)
}
function judge(g: LessonGame, v: LessonValues, s: LessonState, verdict: Verdict, i: number, x: number, out: LessonEvent[]) {
  if (verdict === 'none') return
  const good = verdict === 'ok' || verdict === 'done', place = verdict === 'soft' ? undefined : g.mark?.(ctxOf(g, v, s), i, x, good), mark = place === undefined ? {} : { mark: place }
  if (place !== undefined) s.marks.set(place, { t: 0, good })
  askAgain(g, s, verdict === 'ok' ? 'ok' : 'miss')
  if (verdict === 'ok') { out.push({ kind: 'ok', ...mark }); return }
  if (verdict === 'done') { enter(s, 'clear'); out.push({ kind: 'clear', ...mark }); return }
  s.missT = 0; s.missI = verdict === 'soft' ? -2 : i // (-1: nobody pressed; -2: it cost nothing)
  if (verdict === 'soft') { out.push({ kind: 'soft' }); return }
  s.misses = Math.min(99, s.misses + 1)
  if (v.misses && s.misses >= (v.misses as number)) { enter(s, 'broken'); out.push({ kind: 'break', ...mark }); return }
  out.push({ kind: 'miss', ...mark })
  if (verdict === 'last') { enter(s, 'clear'); out.push({ kind: 'clear' }) }
}

/** One frame. people: how many are by it; decides: this browser says when a phase ends (not the one that follows the
 *  lobby's owner); grace: s a press may take to come over the net. */
export function stepLesson(g: LessonGame, v: LessonValues, s: LessonState, dt: number, people: number, decides: boolean, grace = 0, rand: () => number = Math.random): LessonEvent[] {
  const out: LessonEvent[] = [], before = s.t
  s.t += dt; s.missT += dt; s.hintT += dt; s.quiet += dt
  s.rang.forEach((r, i) => { if (r.t > 6) s.rang.delete(i); else r.t += dt })
  s.marks.forEach((m, k) => { if (m.t > 2) s.marks.delete(k); else m.t += dt })
  if (s.hold) s.hold.t += dt
  s.away = people ? 0 : s.away + dt
  if (!decides) return out
  if (s.away > AWAY_TIME && s.phase !== 'idle' && s.phase !== 'won') { Object.assign(s, newLesson()); return out }
  if (s.phase === 'idle') { if (people) startGame(g, v, s, people, rand, out) }
  else if (s.phase === 'show') {
    const long = g.demoTime(ctxOf(g, v, s))
    // (what is left of the frame goes on: a game in time does not lose the beat)
    if (s.t >= long) { enter(s, 'play', Math.min(0.1, s.t - long)); s.quiet = 0; const e = s.early; s.early = null; if (e) judge(g, v, s, g.press(ctxOf(g, v, s), e.i, e.x), e.i, e.x, out) }
  } else if (s.phase === 'play') {
    const c = ctxOf(g, v, s)
    if (g.tick) judge(g, v, s, g.tick(c, grace), -1, s.t - grace, out)
    else if (v.again && s.quiet >= (v.again as number) && !s.hold) { s.quiet = -g.demoTime(c); s.hintT = 0 }
  } else if (s.phase === 'clear') {
    if (s.t >= CLEAR_WAIT + g.rewardTime(ctxOf(g, v, s))) {
      if (s.round + 1 >= roundsOf(g, v)) { enter(s, 'won'); out.push({ kind: 'win' }) } else startRound(g, v, s, s.round + 1, Math.max(1, people), out)
    }
  } else if (s.phase === 'mend') { if (s.t >= MEND_TIME) startGame(g, v, s, Math.max(1, people), rand, out) }
  else if (s.phase === 'won' && before < PRIZE_AT && s.t >= PRIZE_AT) out.push({ kind: 'prize' })
  return out
}
/** Somebody presses a target (or lets go of a held one). x: Ctx's press. */
export function pressLesson(g: LessonGame, v: LessonValues, s: LessonState, i: number, x: number): LessonEvent[] {
  const out: LessonEvent[] = [], c = ctxOf(g, v, s), early = s.phase === 'show' && onTheWay(g, v, x)
  if (!(early || canPress(s)) || !g.spots(c).some(o => o.i === i || (o.hold === 'swell' && o.i + 1 === i))) return out
  s.rang.set(i, { t: 0, x }); out.push({ kind: 'press', i, x, s: g.sound(c, i, x) })
  if (early) { s.early = { i, x }; return out }
  if (s.phase !== 'play') return out
  s.quiet = 0; s.hintT = LONG_AGO
  judge(g, v, s, g.press(c, i, x), i, x, out)
  return out
}
/** A follower of the lobby's owner hears the next question too. */
export const askAgain = (g: LessonGame, s: LessonState, kind: 'ok' | 'miss') => { if (g.ask) s.hintT = -ASK_AFTER[kind] }
/** The button: all goes back or, after a win, a new game. */
export function pressLessonButton(g: LessonGame, v: LessonValues, s: LessonState, people: number, rand: () => number = Math.random): LessonEvent[] {
  if (!buttonShown(s)) return []
  const out: LessonEvent[] = []
  if (s.phase === 'broken') { enter(s, 'mend'); out.push({ kind: 'mend' }) } else startGame(g, v, s, Math.max(1, people), rand, out)
  return out
}
export const canPress = (s: LessonState) => s.phase === 'play' || s.phase === 'won'
/** The time a press has now: in a game in time, what is left of the listening is below 0. */
export const pressTime = (g: LessonGame, v: LessonValues, s: LessonState) => s.phase === 'show' ? s.t - g.demoTime(ctxOf(g, v, s)) : s.t
// (who comes in on the first beat is as often a hair early as late: the game in time takes both)
const onTheWay = (g: LessonGame, v: LessonValues, x: number) => !!g.loop && x >= -(v.window as number) && x < 0.3
/** Whether a press counts now, or will in a moment. */
export const takesPress = (g: LessonGame, v: LessonValues, s: LessonState) => canPress(s) || (s.phase === 'show' && onTheWay(g, v, pressTime(g, v, s)))
export const buttonShown = (s: LessonState) => (s.phase === 'broken' && s.t >= BUTTON_AT.broken) || (s.phase === 'won' && s.t >= BUTTON_AT.won)
export const onButton = (g: LessonGame, s: LessonState, x: number, y: number) => buttonShown(s) && Math.abs(x - g.hub.x) <= BUTTON.w / 2 && Math.abs(y - g.hub.y) <= BUTTON.h / 2

// ---------- what sounds now ----------
/** The cues of this moment: their list, the time in it and a name that changes when they start again. */
export type Playing = { key: string; t: number; cues: readonly Cue[] }
export function playingOf(g: LessonGame, v: LessonValues, s: LessonState): Playing | null {
  if (s.phase === 'idle' || s.phase === 'broken' || s.phase === 'mend') return null
  const c = ctxOf(g, v, s), key = `${s.seed}:${s.round}:${s.phase}`
  if (s.phase === 'show') return { key, t: s.t, cues: g.demo(c) }
  if (s.phase === 'clear') return s.t < CLEAR_WAIT ? null : { key, t: s.t - CLEAR_WAIT, cues: g.reward(c) }
  if (s.phase === 'won') return { key, t: s.t, cues: g.finale(c) }
  if (g.loop) { const lap0 = g.loop(c, 0).time, lap = Math.floor(s.t / lap0); return { key: `${key}:${lap}`, t: s.t - lap * lap0, cues: g.loop(c, lap).cues } }
  return isHinting(g, c) ? { key: `${key}:again`, t: s.hintT, cues: g.demo(c) } : null
}
/** s since `i` last lit up, from what is playing or from a press; 99: it is dark. */
export function litFor(p: Playing | null, s: LessonState, i: number): number {
  let best = s.rang.get(i)?.t ?? LONG_AGO
  if (p) for (const cue of p.cues) if (cue.i === i && cue.at <= p.t) best = Math.min(best, p.t - cue.at)
  return best
}
/** How spoilt it is, from 0 (whole) to 1 (broken). */
export const spoilt = (v: LessonValues, s: LessonState) => s.phase === 'broken' ? 1 : s.phase === 'mend' ? Math.max(0, 1 - s.t / MEND_TIME) : v.misses ? Math.min(1, s.misses / (v.misses as number)) : 0
/** Of `n` things that can break, how many are gone. */
export const goneOf = (v: LessonValues, s: LessonState, n: number) => s.phase === 'broken' ? n : s.phase === 'mend' ? Math.ceil(n * (1 - s.t / MEND_TIME)) : v.misses ? Math.min(n - 1, Math.ceil(s.misses / (v.misses as number) * n - 0.001)) : 0
