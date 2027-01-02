// The Jogos musicais of the Pátio open in this browser (lib/pigchicken/lessons/ has the rules): the game of each one.
// Runtime only: the layout keeps the values set, never a game.
//
// Who decides: offline, this browser; online, the lobby's owner, which tells how each game is when something happens and
// about once a second (the game server's "share" message, lib/pigchicken/net-world-sync.ts, key `lg`), with what was
// pressed since. The other browsers tell the owner what their players press, each press with its own time in the round
// (a game in time is judged by when it was played, not by when it arrived), and hear their own at once.
import { LESSONS } from './lessons/index'
import { askAgain, ctxOf, newLesson, pressLesson, pressTime, takesPress, pressLessonButton, stepLesson, type LessonEvent } from './lessons/core'
import { LESSON_PHASES, type LessonGame, type LessonParams, type LessonState, type Spot } from './lessons/types'

export type LessonHome = { id: string; x: number; y: number; params: LessonParams }
export type LessonSeen = LessonHome & { game: LessonGame; state: LessonState }
export type LessonRole = 'local' | 'owner' | 'follower'
export type LessonNews = { at: LessonSeen; event: LessonEvent }

let lessons: LessonSeen[] = []
let role: LessonRole = 'local'
let news: LessonNews[] = []
let editing = false, dirty = true, sinceSync = 0
const happened = new Map<string, [number, number][]>(), pressed: [string, number, number][] = [], sounded: string[] = []

export function setLessons(homes: readonly LessonHome[]) {
  lessons = homes.map(h => {
    const was = lessons.find(b => b.id === h.id), same = was?.params.game === h.params.game
    return { ...h, game: LESSONS[h.params.game], state: same ? was!.state : newLesson() }
  })
  dirty = true
}
const forget = () => { news = []; happened.clear(); pressed.length = 0; sounded.length = 0; dirty = true }
/** another Pátio opened: nothing of the last one stays */
export function resetLessons() { lessons = []; forget() }
export function setLessonRole(next: LessonRole) { if (next !== role) { role = next; forget() } }
export const lessonsSeen = (): readonly LessonSeen[] => lessons
/** In the Modo editor the game waits, whole. */
export const lessonsEdited = () => editing
/** Whether this browser hands out what a win gives (one of them does). */
export const lessonGives = () => role !== 'follower'
export const takeLessonNews = () => { const n = news; news = []; return n }

// an event as a number: a target (0 and up, with its x), or one of these
const CODES: Partial<Record<LessonEvent['kind'], number>> = { miss: -1, clear: -2, break: -3, mend: -4, win: -5, prize: -6, ok: -7, soft: -8 }
const LAST_CODE = -8, LAST_SPOT = 99
const kindOf = (code: number) => (Object.keys(CODES) as (keyof typeof CODES)[]).find(k => CODES[k] === code)
function tell(b: LessonSeen, events: readonly LessonEvent[]) {
  for (const event of events) {
    news.push({ at: b, event })
    if (role !== 'owner') continue
    const list = happened.get(b.id) ?? []
    list.push(event.kind === 'press' ? [event.i, round3(event.x)] : [CODES[event.kind]!, 'mark' in event && event.mark !== undefined ? event.mark + 1 : 0]); happened.set(b.id, list.slice(-NET_EVENTS)); dirty = true
  }
}
const round3 = (n: number) => Math.round(n * 1000) / 1000
const near = (b: LessonSeen, bodies: readonly { x: number; y: number }[]) => bodies.filter(p => nearLesson(b, p)).length
let bodiesNow: readonly { x: number; y: number }[] = []

/** A player of this browser presses a target (or another's press arrives). x: how strong or where, on a held one (a game in time takes its own). */
export function pressSpot(id: string, i: number, x?: number) {
  const b = lessons.find(o => o.id === id)
  if (!b || (role === 'follower' && !takesPress(b.game, b.params.v, b.state))) return
  const at = x ?? pressTime(b.game, b.params.v, b.state)
  if (role !== 'follower') { tell(b, pressLesson(b.game, b.params.v, b.state, i, at)); return }
  news.push({ at: b, event: { kind: 'press', i, x: at, s: b.game.sound(ctxOf(b.game, b.params.v, b.state), i, at) } }); b.state.rang.set(i, { t: 0, x: at })
  pressed.push([id, i, round3(at)]); sounded.push(`${id}:${i}`)
  if (sounded.length > 32) sounded.shift()
}
/** A player of this browser presses "Tentar de novo" (or "Jogar de novo"). */
export function pushLessonButton(id: string) {
  const b = lessons.find(o => o.id === id)
  if (!b) return
  if (role === 'follower') pressed.push([id, -1, 0]); else tell(b, pressLessonButton(b.game, b.params.v, b.state, near(b, bodiesNow)))
}

// ---------- a held target: a strength that grows, a slide that moves ----------
const SLIP = 0.35 // s: a slide let go this soon was only touched
export function holdSpot(id: string, spot: Spot, x: number) {
  const b = lessons.find(o => o.id === id)
  if (b && b.state.phase === 'play') b.state.hold = { i: spot.i, x: spot.hold === 'slide' ? x : 0, t: 0, good: 0 }
}
/** Where the slide is now (0 to 1). */
export function moveHeld(id: string, x: number) { const h = lessons.find(o => o.id === id)?.state.hold; if (h) h.x = Math.max(0, Math.min(1, x)) }
export function letGo(id: string) {
  const b = lessons.find(o => o.id === id), h = b?.state.hold
  if (!b || !h) return
  b.state.hold = null
  if (!b.game.off) pressSpot(id, h.i, h.x)
  else if (h.t > SLIP) pressSpot(id, h.i, h.x)
}
export const heldIn = (id: string) => lessons.find(o => o.id === id)?.state.hold ?? null
function stepHeld(b: LessonSeen, dt: number) {
  const h = b.state.hold, { game, params: { v } } = b
  if (!h) return
  if (b.state.phase !== 'play') { b.state.hold = null; return }
  const time = game.holdTime?.(v) ?? 1
  if (!game.off) { h.x = Math.min(1, h.t / time); return }
  h.good = game.off(ctxOf(game, v, b.state), h.x) <= 1 ? h.good + dt : 0
  if (h.good >= time) letGo(b.id)
}

/** How far from the game a player still counts as by it. */
const NEAR = { x: 240, up: 220, down: 90 }
export const nearLesson = (b: LessonSeen, p: { x: number; y: number }) =>
  p.x > b.x - NEAR.x && p.x < b.x + b.game.size.w + NEAR.x && p.y > b.y - NEAR.up && p.y < b.y + b.game.size.h + NEAR.down
/** s a press of another browser may take to arrive */
const NET_GRACE = 0.3
/** bodies: every player's of the Pátio, the other browsers' too */
export function stepLessons(dt: number, bodies: readonly { x: number; y: number }[], inEditor: boolean) {
  sinceSync += dt; editing = inEditor; bodiesNow = bodies
  for (const b of lessons) {
    if (inEditor) { if (b.state.phase !== 'idle') { b.state = newLesson(); dirty = true } continue }
    const { phase, round } = b.state
    tell(b, stepLesson(b.game, b.params.v, b.state, dt, near(b, bodies), role !== 'follower', role === 'owner' ? NET_GRACE : 0))
    stepHeld(b, dt)
    if (b.state.phase !== phase || b.state.round !== round) dirty = true
  }
}

// ---------- over the network ----------

// [the element's id, phase, s in it, seed, round, mistakes, players near, how far the round is, what happened]
export type NetLesson = [string, number, number, number, number, number, number, number[], [number, number][]]
// b: the owner's games; p: what a follower's players pressed [id, target or -1 for the button, x]
export type NetLessons = { b?: NetLesson[]; p?: [string, number, number][] }
const NET_LESSONS = 8, NET_EVENTS = 24, NET_PRESSED = 32, NET_AT = 24

export function lessonNetOut(): NetLessons | null {
  if (role === 'local' || !lessons.length) return null
  if (role === 'follower') return pressed.length ? { p: pressed.splice(0).slice(0, NET_PRESSED) } : null
  if (!dirty && sinceSync < 1) return null
  dirty = false; sinceSync = 0
  const b = lessons.slice(0, NET_LESSONS).map(({ id, state: s }): NetLesson =>
    [id, LESSON_PHASES.indexOf(s.phase), round3(s.t), s.seed, s.round, s.misses, s.people, s.at.slice(0, NET_AT), happened.get(id) ?? []])
  happened.clear()
  return { b }
}

const whole = (v: unknown, to: number, from = 0): v is number => typeof v === 'number' && Number.isInteger(v) && v >= from && v <= to
const real = (v: unknown, to: number, from = 0): v is number => typeof v === 'number' && Number.isFinite(v) && v >= from && v <= to
export function receiveLessonNet(raw: unknown, fromOwner: boolean) {
  const m = raw as NetLessons | null
  if (role === 'local' || !m || typeof m !== 'object' || (role === 'follower' && !fromOwner)) return
  if (role === 'owner') {
    if (Array.isArray(m.p)) for (const e of m.p.slice(0, NET_PRESSED)) {
      if (!Array.isArray(e) || typeof e[0] !== 'string' || !whole(e[1], LAST_SPOT, -1) || !real(e[2], 1e5, -1)) continue
      if (e[1] < 0) pushLessonButton(e[0]); else pressSpot(e[0], e[1], e[2])
    }
    return
  }
  if (Array.isArray(m.b)) for (const e of m.b.slice(0, NET_LESSONS)) {
    if (!Array.isArray(e)) continue
    const [id, phase, t, seed, round, misses, people, at, events] = e, b = lessons.find(o => o.id === id)
    if (!b || !whole(phase, LESSON_PHASES.length - 1) || !real(t, 1e6) || !whole(seed, 1e7) || !whole(round, 99) || !whole(misses, 99) || !whole(people, 99)
      || !Array.isArray(at) || at.length > NET_AT || !at.every(n => whole(n, 1e6, -1e6)) || !Array.isArray(events) || events.length > NET_EVENTS) continue
    const s = b.state, next = LESSON_PHASES[phase], fresh = next !== s.phase || round !== s.round || seed !== s.seed
    // (what was pressed sounds as the round stood then, if it is a round this browser was in)
    const then = ctxOf(b.game, b.params.v, { ...s, at: s.at.slice() }), known = seed === s.seed && round === s.round
    if (fresh) { s.phase = next; s.hold = null; if (next === 'idle' || next === 'show') s.hintT = 99 }
    // (in a game in time the clock follows the owner's closely; a small difference is the net's, and is left)
    if (fresh || Math.abs(s.t - t) > 0.3) s.t = t
    if (misses > s.misses) s.missT = 0
    s.seed = seed; s.round = round; s.misses = misses; s.people = people; s.at = at.slice()
    for (const ev of events) {
      if (!Array.isArray(ev) || !whole(ev[0], LAST_SPOT, LAST_CODE) || !real(ev[1], 1e5, -1)) continue
      const [code, x] = ev
      if (code >= 0) {
        s.quiet = 0
        const mine = sounded.indexOf(`${id}:${code}`)
        if (mine >= 0) { sounded.splice(mine, 1); continue }
        s.rang.set(code, { t: 0, x })
        news.push({ at: b, event: { kind: 'press', i: code, x, s: b.game.sound(known ? then : ctxOf(b.game, b.params.v, s), code, x) } })
      } else {
        const kind = kindOf(code)
        if (kind === 'soft') s.missT = 0
        if (x > 0 && Number.isInteger(x)) s.marks.set(x - 1, { t: 0, good: kind === 'ok' || kind === 'clear' })
        if (kind === 'ok' || kind === 'miss') askAgain(b.game, s, kind)
        if (kind) news.push({ at: b, event: { kind } as LessonEvent })
      }
    }
  }
}
