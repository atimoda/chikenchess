// The Braço do violão (the Pátio's element `fretboard`): a guitar's neck standing up, with every note of a key (F major,
// as it comes) from the open strings to the 13th fret, and a game to learn where the same note is on it. First the notes are shown, one
// block of the neck at a time (each block a colour), plucked from the sixth string to the first. Then a note is
// played, a glint runs round the others of the same degree, and the player plays them all. A wrong note sounds too,
// but the neck shakes and cracks a little more; at the last one it falls to pieces, and "Tentar de novo" puts them
// back. Each round done plays its notes in a row; all of them done, the game is won. What a win gives is a WinEvent
// (win-event.ts): as it comes, a Chave out of the sound hole and fireworks.
// All of it is set in the Modo editor (FretboardParams).
// Pure: the notes, the measures, the state and its clock, the cracks and where each piece of the neck is. Who decides
// and what goes over the network: fretboard-store.ts. Rules: docs/mechanics/patio/fretboard.md.

import { SCALES, type ScaleId } from './music'
import { noWinEvent, normalizeWinEvent, winEventWith, type WinEvent } from './win-event'

// ---------- the neck, in px of the element (its top left corner is 0, 0) ----------
export const FRETBOARD_SIZE = { w: 520, h: 1096 }
export const FRETS = 15, ROW = 54
/** The board (its last fret is a jump from the ground): its sides, its middle, the nut (the open strings' notes are over it, on the headstock) and its end, on the
 *  guitar's body. */
export const NECK = { l: 110, r: 410, mid: 260, nut: 174, end: 174 + FRETS * ROW }
/** The sound hole, on the body under the board's end: where the key comes out and the button shows. */
export const HOLE = { x: 260, y: 1032, r: 50 }
export const stringX = (s: number) => NECK.l + 25 + s * 50
/** The middle of a fret's row (0: the open string, over the nut). */
export const fretY = (f: number) => NECK.nut - ROW / 2 + f * ROW
export const fretWire = (f: number) => NECK.nut + f * ROW

// ---------- what the Modo editor sets ----------
/** What is written on each note: its degree in the key, its name or nothing. */
export type FretboardLabel = 'degree' | 'name' | 'none'
export type FretboardParams = {
  rounds: number // how many degrees have to be found (never more than the scale has)
  misses: number // wrong notes the neck takes; 0: it never breaks
  missesIn: 'game' | 'round' // whether they add up through the game or start again each round
  // the notes: the key (0: C), its scale and the last fret with notes
  tonic: number; scale: ScaleId; frets: number; label: FretboardLabel
  // the presentation, and the seconds from one note to the next
  intro: boolean; introGap: number
  // the glint round the notes to find, whether it runs again at each right note, and the seconds without a press before the round's note comes again (0: never)
  glint: boolean; glintHit: boolean; again: number
  // a round done: its notes played in a row, from the lowest to the highest, and the seconds from one to the next
  replay: boolean; replayGap: number
  clear: WinEvent // what else a round done does
  win: WinEvent // what winning does
}
export const FRETBOARD_LIMITS = { rounds: [1, 7], misses: [0, 30], tonic: [0, 11], frets: [5, 13], introGap: [0.05, 0.6], again: [0, 30], replayGap: [0.1, 1] } as const
export const FRETBOARD_LABELS: readonly FretboardLabel[] = ['degree', 'name', 'none']
export const defaultFretboard = (): FretboardParams => ({
  rounds: 7, misses: 10, missesIn: 'game', tonic: 5, scale: 'major', frets: 13, label: 'degree', intro: true, introGap: 0.13,
  glint: true, glintHit: true, again: 7, replay: true, replayGap: 0.28, clear: noWinEvent(), win: winEventWith(['key'], { height: 700 }),
})
export function normalizeFretboard(raw: unknown): FretboardParams {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, d = defaultFretboard()
  const n = (k: keyof typeof FRETBOARD_LIMITS, per = 1) => typeof o[k] === 'number' && Number.isFinite(o[k]) ? Math.round(Math.max(FRETBOARD_LIMITS[k][0], Math.min(FRETBOARD_LIMITS[k][1], o[k] as number)) * per) / per : d[k]
  const on = (k: 'intro' | 'glint' | 'glintHit' | 'replay') => typeof o[k] === 'boolean' ? o[k] as boolean : d[k]
  return {
    rounds: n('rounds'), misses: n('misses'), missesIn: o.missesIn === 'round' ? 'round' : 'game',
    tonic: n('tonic'), scale: typeof o.scale === 'string' && Object.hasOwn(SCALES, o.scale) ? o.scale as ScaleId : d.scale, frets: n('frets'),
    label: FRETBOARD_LABELS.includes(o.label as FretboardLabel) ? o.label as FretboardLabel : d.label,
    intro: on('intro'), introGap: n('introGap', 100), glint: on('glint'), glintHit: on('glintHit'), again: n('again'), replay: on('replay'), replayGap: n('replayGap', 100),
    clear: normalizeWinEvent(o.clear, d.clear), win: normalizeWinEvent(o.win, d.win),
  }
}

// ---------- the notes ----------
export type BoardNote = { string: number; fret: number; midi: number; degree: number; group: number }
/** The notes of a neck, in the order they are shown (block by block, and in each from the sixth string to the first),
 *  and the places in it of each degree's (`same[degree]`). */
export type Board = { notes: readonly BoardNote[]; same: Readonly<Record<number, readonly number[]>>; degrees: number }
const OPEN = [40, 45, 50, 55, 59, 64] // E A D G B E, the sixth string first
// the last fret of each block, and its colour (as in the reference: white, blue, green, orange, red, purple)
const BLOCKS = [1, 3, 6, 8, 11, 13]
export const BLOCK_COLORS = ['#fdf6e0', '#1d5bc4', '#248a3a', '#f28c1f', '#dc2430', '#64359f'] as const
const boards = new Map<string, Board>()
export function boardOf(p: Pick<FretboardParams, 'tonic' | 'scale' | 'frets'>): Board {
  const key = `${p.tonic}:${p.scale}:${p.frets}`, kept = boards.get(key)
  if (kept) return kept
  const { steps } = SCALES[p.scale]
  const notes = BLOCKS.flatMap((to, group) => OPEN.flatMap((open, string) => {
    const out: BoardNote[] = []
    for (let fret = group ? BLOCKS[group - 1] + 1 : 0; fret <= Math.min(to, p.frets); fret++) {
      const degree = steps.indexOf((open + fret - p.tonic + 12) % 12) + 1
      if (degree) out.push({ string, fret, midi: open + fret, degree, group })
    }
    return out
  }))
  const same = Object.fromEntries(steps.map((_, d) => [d + 1, notes.flatMap((n, i) => n.degree === d + 1 ? [i] : [])]))
  const board: Board = { notes, same, degrees: steps.length }
  boards.set(key, board)
  return board
}
export const roundsOf = (p: FretboardParams) => Math.min(p.rounds, boardOf(p).degrees)
/** What a win plays: the key's chord up the neck, from the lowest tonic. */
export function winChord(p: FretboardParams): number[] {
  const { steps } = SCALES[p.scale], low = OPEN[0] + (p.tonic - OPEN[0] % 12 + 12) % 12
  const chord = [0, steps.find(s => s === 3 || s === 4) ?? 4, steps.includes(7) ? 7 : 6]
  return [0, 7, ...[12, 24].flatMap(o => chord.map(c => o + c)), 36].map(n => low + n).filter(n => n <= 79)
}

// ---------- the game ----------
// idle: nobody has come yet, the neck is bare · show: the notes appear · play: one round · clear: its notes all lit, then
// out · broken: in pieces · mend: the pieces go back · won: over, and the notes can be played at will
export const FRETBOARD_PHASES = ['idle', 'show', 'play', 'clear', 'broken', 'mend', 'won'] as const
export type FretboardPhase = (typeof FRETBOARD_PHASES)[number]
export type FretboardState = {
  phase: FretboardPhase
  t: number // s in this phase
  order: number[] // the degree of each round
  round: number
  start: number // the note the round gives
  lit: Set<number>
  misses: number
  shown: number // notes that have appeared
  replayed: number // notes of a round done that have been played in a row
  // looks: s since each note last sounded, since the last wrong one and since the glint began
  rang: Map<number, number>; missT: number; hintT: number
  quiet: number // s without a press in this round
  away: number // s with nobody near
}
export type FretboardEvent =
  | { kind: 'note'; i: number; vel: number } // a note sounds
  | { kind: 'miss' } | { kind: 'clear' } | { kind: 'break' } | { kind: 'mend' } | { kind: 'win' } | { kind: 'prize' } // the game is won; what it gives comes out

const LONG_AGO = 99
export const newFretboard = (): FretboardState => ({ phase: 'idle', t: 0, order: [], round: 0, start: -1, lit: new Set(), misses: 0, shown: 0, replayed: 0, rang: new Map(), missT: LONG_AGO, hintT: LONG_AGO, quiet: 0, away: 0 })

// the presentation: a note each introGap, a rest between two blocks
const REST = 0.6, SHOW_WAIT = 0.5
export const showAt = (p: FretboardParams, i: number) => SHOW_WAIT + i * p.introGap + boardOf(p).notes[i].group * REST
// a round done: its notes all lit, then in a row, and then out
const CLEAR = { lit: 1, wait: 0.7, rest: 0.8, off: 0.6 }
/** The notes of the round, in the order a round done plays them (none: it does not). */
export const replayOf = (s: FretboardState, p: FretboardParams): readonly number[] => {
  const { notes, same } = boardOf(p)
  return p.replay ? [...(same[degreeNow(s)] ?? [])].sort((a, b) => notes[a].midi - notes[b].midi || notes[a].string - notes[b].string) : []
}
export const replayAt = (p: FretboardParams, k: number) => CLEAR.wait + k * p.replayGap
/** When the notes of a round done go off. */
export const clearLit = (s: FretboardState, p: FretboardParams) => p.replay ? replayAt(p, Math.max(0, (boardOf(p).same[degreeNow(s)]?.length ?? 1) - 1)) + CLEAR.rest : CLEAR.lit
export const MEND_TIME = 1.3
/** How long the glint runs. */
export const HINT_TIME = 1.9
const AWAY_TIME = 6, PRIZE_AT = 1.5
/** When the button shows, after the neck broke or the game was won. */
const BUTTON_AT = { broken: 1.5, won: 3.2 }
export const BUTTON = { w: 210, h: 52 }

export const degreeNow = (s: FretboardState) => s.order[s.round] ?? 0
export function shuffledDegrees(count: number, rand: () => number): number[] {
  const d = Array.from({ length: count }, (_, i) => i + 1)
  for (let i = d.length - 1; i > 0; i--) { const j = Math.min(i, Math.floor(rand() * (i + 1))); [d[i], d[j]] = [d[j], d[i]] }
  return d
}
export const enter = (s: FretboardState, phase: FretboardPhase) => { s.phase = phase; s.t = 0 }
function ring(s: FretboardState, i: number, vel: number, out: FretboardEvent[]) { s.rang.set(i, 0); out.push({ kind: 'note', i, vel }) }
function startRound(s: FretboardState, p: FretboardParams, round: number, rand: () => number, out: FretboardEvent[]) {
  s.round = round; enter(s, 'play')
  if (p.missesIn === 'round' && s.misses) { s.misses = 0; s.missT = LONG_AGO; out.push({ kind: 'mend' }) }
  const same = boardOf(p).same[degreeNow(s)]
  s.start = same[Math.min(same.length - 1, Math.floor(rand() * same.length))]
  s.lit = new Set([s.start]); s.hintT = 0; s.quiet = 0
  ring(s, s.start, 0.95, out)
}
function startGame(s: FretboardState, p: FretboardParams, rand: () => number, out: FretboardEvent[]) {
  const board = boardOf(p)
  s.order = shuffledDegrees(board.degrees, rand); s.misses = 0; s.missT = LONG_AGO; s.shown = board.notes.length
  startRound(s, p, 0, rand, out)
}

/** One frame. near: somebody is by the guitar; decides: this browser says when a phase ends (not the one that follows
 *  the lobby's owner: it only runs the clock and shows the notes). */
export function stepFretboard(s: FretboardState, p: FretboardParams, dt: number, near: boolean, decides: boolean, rand: () => number = Math.random): FretboardEvent[] {
  const out: FretboardEvent[] = [], before = s.t, { notes } = boardOf(p)
  s.t += dt; s.missT += dt; s.hintT += dt; s.quiet += dt
  s.rang.forEach((v, i) => { if (v > 4) s.rang.delete(i); else s.rang.set(i, v + dt) })
  s.away = near ? 0 : s.away + dt
  if (decides && s.away > AWAY_TIME && s.phase !== 'idle' && s.phase !== 'won') { Object.assign(s, newFretboard()); return out }
  if (s.phase === 'idle') { if (near && decides) { if (p.intro) { enter(s, 'show'); s.shown = 0 } else startGame(s, p, rand, out) } }
  else if (s.phase === 'show') {
    // (a slow frame shows all that were due, and plays only the last)
    let last = -1
    while (s.shown < notes.length && s.t >= showAt(p, s.shown)) last = s.shown++
    if (last >= 0) ring(s, last, 0.6, out)
    if (decides && s.t >= showAt(p, notes.length - 1) + 1.3) startGame(s, p, rand, out)
  } else if (s.phase === 'play') {
    if (decides && p.again && s.quiet >= p.again) { s.quiet = 0; s.hintT = 0; ring(s, s.start, 0.8, out) }
  } else if (s.phase === 'clear') {
    // (played by itself in every browser, like the presentation)
    const row = replayOf(s, p)
    while (s.replayed < row.length && s.t >= replayAt(p, s.replayed)) ring(s, row[s.replayed++], 0.8, out)
    if (decides && s.t >= clearLit(s, p) + CLEAR.off) {
      if (s.round + 1 >= roundsOf(p)) { enter(s, 'won'); s.round++; s.lit = new Set(); out.push({ kind: 'win' }) } else startRound(s, p, s.round + 1, rand, out)
    }
  } else if (s.phase === 'mend') { if (decides && s.t >= MEND_TIME) startGame(s, p, rand, out) }
  else if (s.phase === 'won' && decides && before < PRIZE_AT && s.t >= PRIZE_AT) out.push({ kind: 'prize' })
  return out
}
/** A right note: the glint runs again round the ones left. While it is still running it goes one turn back, to the same
 *  place of the border, so notes played fast do not make it blink. */
export function glintAgain(s: FretboardState, p: FretboardParams) {
  if (p.glintHit && s.hintT > HINT_TIME / 2) s.hintT = s.hintT < HINT_TIME ? s.hintT - HINT_TIME / 2 : 0
}
/** Somebody plays a note. */
export function pressNote(s: FretboardState, p: FretboardParams, i: number): FretboardEvent[] {
  const out: FretboardEvent[] = [], board = boardOf(p), n = board.notes[i]
  if (!n || !canPlay(s)) return out
  ring(s, i, 0.9, out)
  if (s.phase !== 'play') return out
  s.quiet = 0
  if (n.degree === degreeNow(s)) {
    s.lit.add(i); glintAgain(s, p)
    if (s.lit.size === board.same[n.degree].length) { enter(s, 'clear'); s.replayed = 0; out.push({ kind: 'clear' }) }
    return out
  }
  s.misses = Math.min(99, s.misses + 1); s.missT = 0; s.hintT = 0
  if (p.misses && s.misses >= p.misses) { enter(s, 'broken'); s.lit = new Set(); out.push({ kind: 'break' }) } else out.push({ kind: 'miss' })
  return out
}
/** The button: the pieces go back, or, after a win, a new game. */
export function pressButton(s: FretboardState, p: FretboardParams, rand: () => number = Math.random): FretboardEvent[] {
  if (!buttonShown(s)) return []
  const out: FretboardEvent[] = []
  if (s.phase === 'broken') { enter(s, 'mend'); out.push({ kind: 'mend' }) } else startGame(s, p, rand, out)
  return out
}
export const canPlay = (s: FretboardState) => s.phase === 'play' || s.phase === 'clear' || s.phase === 'won'
export const buttonShown = (s: FretboardState) => (s.phase === 'broken' && s.t >= BUTTON_AT.broken) || (s.phase === 'won' && s.t >= BUTTON_AT.won)
/** The button's middle: where the neck was, or over the sound hole. */
export const buttonAt = (s: FretboardState) => ({ x: NECK.mid, y: s.phase === 'broken' ? 868 : HOLE.y })
export const onButton = (s: FretboardState, x: number, y: number) => { const b = buttonAt(s); return buttonShown(s) && Math.abs(x - b.x) <= BUTTON.w / 2 && Math.abs(y - b.y) <= BUTTON.h / 2 }
/** Whether a note shows as lit now. */
export const isLit = (s: FretboardState, p: FretboardParams, i: number) => s.lit.has(i) && (s.phase === 'play' || (s.phase === 'clear' && s.t < clearLit(s, p)))
/** The note nearest to a point, up to `reach` from it; -1: none. */
export function noteAt(p: FretboardParams, x: number, y: number, reach = 27): number {
  let best = -1, far = reach
  boardOf(p).notes.forEach((n, i) => { const d = Math.hypot(x - stringX(n.string), y - fretY(n.fret)); if (d <= far) { far = d; best = i } })
  return best
}

// ---------- the pieces ----------
// nine cracks across the board, each a jagged line, cut it in ten pieces; the first has the headstock
export const PIECES = 10
const hash = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
const CRACK_L = 60, CRACK_R = 460
/** The line of each crack, from left to right. */
export const CRACKS: readonly (readonly [number, number][])[] = Array.from({ length: PIECES - 1 }, (_, c) => {
  const y = NECK.nut + 40 + c * 86
  return Array.from({ length: 9 }, (_, k): [number, number] => [CRACK_L + k * (CRACK_R - CRACK_L) / 8, y + (hash(c * 17 + k) - 0.5) * 34 + (k % 2 ? 7 : -7)])
})
const CRACK_ORDER = [5, 2, 7, 0, 4, 8, 1, 6, 3]
/** How open a crack is (0 to 1) after so many wrong notes: they open one after another, the last before the neck breaks. */
export const crackOpen = (c: number, misses: number, limit: number) => limit <= 1 ? 0 : Math.max(0, Math.min(1, misses / (limit - 1) * CRACK_ORDER.length - CRACK_ORDER[c]))
/** The box of a piece: its cracks' lowest and highest points included. */
export function pieceBox(i: number) {
  const ys = (c: number) => CRACKS[c].map(p => p[1])
  const t = i ? Math.min(...ys(i - 1)) : 0, b = i < PIECES - 1 ? Math.max(...ys(i)) + 2 : NECK.end + 4
  return { l: CRACK_L, t, r: CRACK_R, b }
}
const BOXES = Array.from({ length: PIECES }, (_, i) => pieceBox(i))
export const pieceMiddle = (i: number) => ({ x: NECK.mid, y: (BOXES[i].t + BOXES[i].b) / 2 })
/** The piece a point of the board is on. */
export function pieceAt(x: number, y: number): number {
  for (let c = 0; c < CRACKS.length; c++) {
    const line = CRACKS[c], u = Math.max(0, Math.min(7.999, (x - CRACK_L) / (CRACK_R - CRACK_L) * 8)), k = Math.floor(u)
    if (y < line[k][1] + (line[k + 1][1] - line[k][1]) * (u - k)) return c
  }
  return PIECES - 1
}
export type Pose = { dx: number; dy: number; a: number }
const GRAVITY = 1900
// where each one ends: thrown to its side, turned, its lowest corner on the ground (some over the others)
const LYING = BOXES.map((box, i): Pose => {
  const side = i % 2 ? 1 : -1, a = side * (i ? 0.06 + hash(i + 21) * 0.34 : 0.42)
  const half = ((box.b - box.t) * Math.cos(a) + (NECK.r - NECK.l + 20) * Math.abs(Math.sin(a))) / 2
  return { dx: side * (40 + hash(i + 9) * 230), dy: FRETBOARD_SIZE.h - half - (i % 3) * 22 - pieceMiddle(i).y, a }
})
// thrown, falling and lying on the ground, one hop on the way
function fallen(i: number, t: number): Pose {
  const { dx, dy, a } = LYING[i], up = 120 + hash(i + 3) * 260
  const land = (up + Math.sqrt(up * up + 2 * GRAVITY * Math.max(0, dy))) / GRAVITY, k = Math.min(1, t / land)
  if (t < land) return { dx: dx * k, dy: -up * t + GRAVITY * t * t / 2, a: a * k }
  const h = (t - land) / 0.3
  return { dx, dy: dy - (h < 1 ? Math.sin(Math.PI * h) * 16 : 0), a }
}
/** Where a piece is: a little out of place with its cracks open, on the ground, or on its way back. */
export function piecePose(s: FretboardState, p: FretboardParams, i: number): Pose {
  if (s.phase === 'broken') return fallen(i, s.t)
  if (s.phase === 'mend') {
    const from = LYING[i], u = Math.max(0, Math.min(1, (s.t - (PIECES - 1 - i) * 0.045) / 0.75)), k = 1 - (1 - u) ** 3 * (1 + 2.2 * u)
    return { dx: from.dx * (1 - k), dy: from.dy * (1 - k), a: from.a * (1 - k) }
  }
  const open = Math.max(i ? crackOpen(i - 1, s.misses, p.misses) : 0, i < PIECES - 1 ? crackOpen(i, s.misses, p.misses) : 0)
  const side = i % 2 ? 1 : -1, shake = s.missT < 0.45 ? Math.sin(s.missT * 75) * 9 * (1 - s.missT / 0.45) : 0
  return { dx: side * 4.5 * open * (0.5 + hash(i + 40)) + shake, dy: 0, a: side * 0.03 * open * (0.4 + hash(i + 60)) }
}
/** A point of the neck where its piece is now. */
export function onPiece(pose: Pose, i: number, x: number, y: number) {
  const m = pieceMiddle(i), c = Math.cos(pose.a), n = Math.sin(pose.a), dx = x - m.x, dy = y - m.y
  return { x: m.x + pose.dx + dx * c - dy * n, y: m.y + pose.dy + dx * n + dy * c }
}
/** The frets she can stand on (none while the neck is in pieces), as the page's colliders write them. */
export const fretLines = () => Array.from({ length: FRETS }, (_, f) => `0,${f * ROW + ROW} ${NECK.r - NECK.l},${f * ROW + ROW}`).concat(`0,0 ${NECK.r - NECK.l},0`).join('|')
export const neckStands = (s: FretboardState) => s.phase !== 'broken' && s.phase !== 'mend'
