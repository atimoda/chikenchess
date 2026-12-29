// The Braços do violão of the Pátio open in this browser (fretboard.ts has the rules): the game of each one. Runtime
// only: the layout keeps the rounds and how many mistakes it takes, never a game.
//
// Who decides: offline, this browser; online, the lobby's owner, which tells how each game is when something happens and
// about once a second (the game server's "share" message, lib/pigchicken/net-world-sync.ts, key `gt`), with the notes
// that sounded since. The other browsers tell the owner what their players play; a note of theirs sounds there at once.
import {
  FRETBOARD_PHASES, FRETBOARD_SIZE, boardOf, canPlay, degreeNow, glintAgain, newFretboard, pressButton, pressNote, replayAt, replayOf, showAt, stepFretboard,
  type FretboardEvent, type FretboardParams, type FretboardState,
} from './fretboard'

export type FretboardHome = { id: string; x: number; y: number; params: FretboardParams }
export type FretboardSeen = FretboardHome & { state: FretboardState }
export type FretboardRole = 'local' | 'owner' | 'follower'
export type FretboardNews = { at: FretboardSeen; event: FretboardEvent }

let boards: FretboardSeen[] = []
let role: FretboardRole = 'local'
let news: FretboardNews[] = []
let editing = false, dirty = true, sinceSync = 0
// the owner's: what happened since the last message. A follower's: what its players played, and the notes of theirs that
// already sounded here
const happened = new Map<string, number[]>(), played: [string, number][] = [], sounded: string[] = []

export function setFretboards(homes: readonly FretboardHome[]) {
  boards = homes.map(h => ({ ...h, state: boards.find(b => b.id === h.id)?.state ?? newFretboard() }))
  dirty = true
}
const forget = () => { news = []; happened.clear(); played.length = 0; sounded.length = 0; dirty = true }
/** another Pátio opened: nothing of the last one stays */
export function resetFretboards() { boards = []; forget() }
export function setFretboardRole(next: FretboardRole) { if (next !== role) { role = next; forget() } }
export const fretboardsSeen = (): readonly FretboardSeen[] => boards
/** In the Modo editor the neck waits, with its notes to be seen. */
export const fretboardsEdited = () => editing
/** Whether this browser hands out what a win gives (one of them does). */
export const fretboardGives = () => role !== 'follower'
export const takeFretboardNews = () => { const n = news; news = []; return n }

// an event as a number: a note's place in its board, or one of these
const CODES: Partial<Record<FretboardEvent['kind'], number>> = { miss: -1, clear: -2, break: -3, mend: -4, win: -5, prize: -6 }
const LAST_CODE = -6
const eventOf = (b: FretboardSeen, code: number): FretboardEvent | null => {
  if (code >= 0) return boardOf(b.params).notes[code] ? { kind: 'note', i: code, vel: 0.9 } : null
  const kind = (Object.keys(CODES) as (keyof typeof CODES)[]).find(k => CODES[k] === code)
  return kind ? { kind } as FretboardEvent : null
}
function tell(b: FretboardSeen, events: readonly FretboardEvent[], net = true) {
  for (const event of events) {
    news.push({ at: b, event })
    if (role !== 'owner' || !net) continue
    const code = event.kind === 'note' ? event.i : CODES[event.kind]
    if (code === undefined) continue
    const list = happened.get(b.id) ?? []
    list.push(code); happened.set(b.id, list.slice(-NET_EVENTS)); dirty = true
  }
}

/** A player of this browser plays a note (its place in the board). */
export function playFretboard(id: string, i: number) {
  const b = boards.find(o => o.id === id)
  if (!b || !canPlay(b.state) || !boardOf(b.params).notes[i]) return
  if (role !== 'follower') { tell(b, pressNote(b.state, b.params, i)); return }
  if (b.state.phase === 'play' && boardOf(b.params).notes[i].degree === degreeNow(b.state)) glintAgain(b.state, b.params)
  b.state.rang.set(i, 0); news.push({ at: b, event: { kind: 'note', i, vel: 0.9 } })
  played.push([id, i]); sounded.push(`${id}:${i}`)
  if (sounded.length > 32) sounded.shift()
}
/** A player of this browser presses "Tentar de novo" (or "Jogar de novo"). */
export function pushFretboardButton(id: string) {
  const b = boards.find(o => o.id === id)
  if (!b) return
  if (role === 'follower') played.push([id, -1]); else tell(b, pressButton(b.state, b.params))
}

/** How far from the guitar a player still counts as by it. */
const NEAR = { x: 280, up: 160, down: 80 }
export const nearFretboard = (b: FretboardHome, p: { x: number; y: number }) =>
  p.x > b.x - NEAR.x && p.x < b.x + FRETBOARD_SIZE.w + NEAR.x && p.y > b.y - NEAR.up && p.y < b.y + FRETBOARD_SIZE.h + NEAR.down
/** bodies: every player's of the Pátio, the other browsers' too */
export function stepFretboards(dt: number, bodies: readonly { x: number; y: number }[], inEditor: boolean) {
  sinceSync += dt; editing = inEditor
  for (const b of boards) {
    if (inEditor) { if (b.state.phase !== 'idle') { b.state = newFretboard(); dirty = true } continue }
    const phase = b.state.phase
    const events = stepFretboard(b.state, b.params, dt, bodies.some(p => nearFretboard(b, p)), role !== 'follower')
    // (the presentation and the notes of a round done run by themselves in every browser)
    tell(b, events, b.state.phase !== 'show' && b.state.phase !== 'clear')
    if (b.state.phase !== phase) dirty = true
  }
}

// ---------- over the network ----------

// [the element's id, phase, s in it, round, the round's note, mistakes, the degrees in order, the lit notes, what happened]
export type NetBoard = [string, number, number, number, number, number, number[], number[], number[]]
// b: the owner's games; p: what a follower's players played [id, note, or -1 for the button]
export type NetFretboard = { b?: NetBoard[]; p?: [string, number][] }
const NET_BOARDS = 8, NET_EVENTS = 24, NET_PLAYED = 32

export function fretboardNetOut(): NetFretboard | null {
  if (role === 'local' || !boards.length) return null
  if (role === 'follower') return played.length ? { p: played.splice(0).slice(0, NET_PLAYED) } : null
  if (!dirty && sinceSync < 1) return null
  dirty = false; sinceSync = 0
  const b = boards.slice(0, NET_BOARDS).map((o): NetBoard => {
    const s = o.state
    return [o.id, FRETBOARD_PHASES.indexOf(s.phase), Math.round(s.t * 100) / 100, s.round, s.start, s.misses, s.order, [...s.lit], happened.get(o.id) ?? []]
  })
  happened.clear()
  return { b }
}

const whole = (v: unknown, to: number, from = 0): v is number => typeof v === 'number' && Number.isInteger(v) && v >= from && v <= to
const list = (v: unknown, max: number, to: number, from = 0): v is number[] => Array.isArray(v) && v.length <= max && v.every(n => whole(n, to, from))
export function receiveFretboardNet(raw: unknown, fromOwner: boolean) {
  const m = raw as NetFretboard | null
  if (role === 'local' || !m || typeof m !== 'object' || (role === 'follower' && !fromOwner)) return
  if (role === 'owner') {
    if (Array.isArray(m.p)) for (const e of m.p.slice(0, NET_PLAYED)) {
      if (!Array.isArray(e) || typeof e[0] !== 'string' || !whole(e[1], 99, -1)) continue
      if (e[1] < 0) pushFretboardButton(e[0]); else playFretboard(e[0], e[1])
    }
    return
  }
  if (Array.isArray(m.b)) for (const e of m.b.slice(0, NET_BOARDS)) {
    if (!Array.isArray(e)) continue
    const [id, phase, t, round, start, misses, order, lit, events] = e, b = boards.find(o => o.id === id)
    if (!b) continue
    const { notes } = boardOf(b.params), last = notes.length - 1
    if (!whole(phase, FRETBOARD_PHASES.length - 1) || typeof t !== 'number' || !Number.isFinite(t) || !whole(round, 7) || !whole(start, last, -1)
      || !whole(misses, 99) || !list(order, 7, 7, 1) || !list(lit, last + 1, last) || !list(events, NET_EVENTS, last, LAST_CODE)) continue
    const s = b.state, next = FRETBOARD_PHASES[phase], fresh = next !== s.phase || round !== s.round
    if (fresh) {
      if (next === 'idle') Object.assign(s, newFretboard())
      // (who arrives in the middle does not hear again what was already shown)
      if (next === 'show') s.shown = s.phase === 'idle' && t < 1 ? 0 : notes.findIndex((_, i) => showAt(b.params, i) > t)
      if (next === 'show' && s.shown < 0) s.shown = notes.length
      s.phase = next
    }
    if (fresh || Math.abs(s.t - t) > 0.4) s.t = Math.max(0, t)
    if (next !== 'idle' && next !== 'show') s.shown = notes.length
    if (misses > s.misses) s.missT = 0
    if ((fresh && next === 'play') || misses > s.misses) s.hintT = 0
    else if (next === 'play' && lit.length > s.lit.size) glintAgain(s, b.params)
    s.round = round; s.start = start; s.misses = misses; s.order = order.slice()
    s.lit = new Set(lit)
    if (fresh && next === 'clear') s.replayed = t < 1 ? 0 : replayOf(s, b.params).filter((_, k) => replayAt(b.params, k) <= t).length
    for (const code of events) {
      const event = eventOf(b, code)
      if (!event) continue
      if (event.kind === 'note') {
        const mine = sounded.indexOf(`${b.id}:${event.i}`)
        if (mine >= 0) { sounded.splice(mine, 1); continue }
        // (the round's note, played again: the glint comes with it)
        if (event.i === s.start && lit.length === 1) s.hintT = 0
        s.rang.set(event.i, 0)
      }
      news.push({ at: b, event })
    }
  }
}
