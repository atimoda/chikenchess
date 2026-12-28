// The Mesa de chickenchess: a little table with a chickenchess board on it and a stool at each side, an element of the
// Pátio's layout (Modo editor → Jogos). Two players (or a player and a bot) get on the stools, join its queue with
// Usar and play a chess match over the Pátio; whoever wins gets a Chave de ouro. A match is plain chess until a player
// opens the table's ChickenChess with a Chave (the campaign's board, with its powers and its music). Its options (the year and
// city of the match, how far its music is heard) are tags under the table's top that a slam on the top steps
// through. Pure: its params, its shape, its options, its queue and how loud its music is; the runtime is in
// chess-table-store.ts, the frame in components/pigchicken/chess-table-play.ts, the drawing in
// components/pigchicken/draw/chess-table.ts and the match over the Pátio in components/pigchicken/patio-chess.tsx.

import type { BotLevel } from '../chess-bots'
import { msg, t } from '../i18n'
import { PIKS_REWARD, cleanPiks } from './piks'
import { FIREWORK_PRESETS, normalizeFireworkConfig, type FireworkConfig } from './fireworks'

// ---------- params ----------

// "Ano/cidade": a city of the chickenchess map by its id, or 'random' (a new one at each match)
export const CHESS_RANDOM = 'random'
// "Raio do som": how far from the table its music is heard (world units); 0 turns the music off
export const CHESS_RADII = [0, 400, 800, 1200, 1600, 2400, 3200] as const
export const CHESS_RADIUS_DEFAULT = 1200
// "Chave de ouro para": who the match's Chave de ouro goes to: whoever wins it (the default) or whoever loses it (both
// then play to be checkmated)
export type ChessPrize = 'winner' | 'loser'
export const CHESS_PRIZES: { value: ChessPrize; label: string }[] = [
  { value: 'winner', label: msg('Quem vence') },
  { value: 'loser', label: msg('Quem perde') },
]
// What a match is: plain chess (every table starts so) or ChickenChess (powers, eggs, the city's music)
export type ChessMode = 'chess' | 'chicken'
// "ChickenChess" of a table: opened with a Chave (the default) or free from the start
export type ChickenLock = 'key' | 'free'
export const CHICKEN_LOCKS: { value: ChickenLock; label: string }[] = [
  { value: 'key', label: msg('Com uma Chave') },
  { value: 'free', label: msg('Liberado') },
]
// bot: how hard the bot of the table plays (an NPC that challenges there has its own: lib/pigchicken/npc.ts)
export const CHESS_BOT_LEVELS: readonly BotLevel[] = ['easy', 'medium', 'hard', 'expert', 'jedi']
export const cleanBotLevel = (v: unknown): BotLevel => (CHESS_BOT_LEVELS.includes(v as BotLevel) ? v as BotLevel : 'easy')
// piks: the base of the Piks a match gives (chessPiks: how many times it, for what happened; 0: none)
// photo: the photo of its city over the table ("Mostrar foto da cidade")
// tags: its city and radius as tags under the top, that a slam changes ("Opções alteráveis na mesa"); off, nothing on
// the table changes them, and whoever is at the table reads its year, city and style over it
export type ChessTableParams = { city: string; radius: number; chicken: ChickenLock; bot: BotLevel; prize: ChessPrize; piks: number; photo: boolean; tags: boolean; fireworks: FireworkConfig }
export const defaultChessTable = (): ChessTableParams => ({ city: CHESS_RANDOM, radius: CHESS_RADIUS_DEFAULT, chicken: 'key', bot: 'easy', prize: 'winner', piks: PIKS_REWARD.chessTable, photo: true, tags: true, fireworks: FIREWORK_PRESETS.chess() })
// the table of a campaign's phase: its city is the phase's, so it neither shows the photo nor lets it be changed
export const campaignChessTable = (city: string): ChessTableParams => ({ ...defaultChessTable(), city, photo: false, tags: false })
export function normalizeChessTable(raw: unknown): ChessTableParams {
  const p = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const city = typeof p.city === 'string' && /^[a-z0-9-]{1,60}$/.test(p.city) ? p.city : CHESS_RANDOM
  const radius = typeof p.radius === 'number' && (CHESS_RADII as readonly number[]).includes(p.radius) ? p.radius : CHESS_RADIUS_DEFAULT
  return { city, radius, chicken: p.chicken === 'free' ? 'free' : 'key', bot: cleanBotLevel(p.bot), prize: p.prize === 'loser' ? 'loser' : 'winner', piks: cleanPiks(p.piks, PIKS_REWARD.chessTable), photo: p.photo !== false, tags: p.tags !== false, fireworks: normalizeFireworkConfig(p.fireworks, FIREWORK_PRESETS.chess()) }
}

// ---------- shape (element units, the box's top left at 0,0; its bottom stands on the floor) ----------

export const CHESS_TABLE_BOX = { w: 440, h: 190 } as const
// the stools: their left edges, width and the height of their tops over the floor
export const CHESS_STOOL = { w: 56, h: 42, at: [28, 356] as const }
// the table: its legs and top between l and r, the top's upper face `top` over the floor, `board` thick
export const CHESS_TOP = { l: 106, r: 334, top: 92, board: 14 } as const
// the tags under the top: how tall they are
export const CHESS_TAG_H = 18

export type ChessSide = 0 | 1
// one stool in the world: its top's span and height, and the seat where a player of the match sits
export function chessStool(el: { x: number; y: number; w: number; h: number }, side: ChessSide) {
  const l = el.x + CHESS_STOOL.at[side], floor = el.y + el.h
  return { l, r: l + CHESS_STOOL.w, top: floor - CHESS_STOOL.h, floor, cx: l + CHESS_STOOL.w / 2, face: side === 0 ? 1 : -1 }
}
// the table's top in the world
export function chessTop(el: { x: number; y: number; w: number; h: number }) {
  const floor = el.y + el.h
  return { l: el.x + CHESS_TOP.l, r: el.x + CHESS_TOP.r, top: floor - CHESS_TOP.top, bottom: floor - CHESS_TOP.top + CHESS_TOP.board, floorY: floor }
}

// the options under the top: the city on its left half, the radius on its right half; with the ChickenChess opened,
// the game of the next match in the middle (over the whole top when the other two are fixed)
export type ChessOption = 'city' | 'radius' | 'mode'
export const CHESS_OPTIONS: readonly ChessOption[] = ['city', 'radius', 'mode']
// how wide the middle of the top is, where a slam changes the game (world units)
export const CHESS_MODE_W = 76
// which option a slam at world x on the top steps (null: off the top, or nothing to change there). open: the table's
// ChickenChess is open; tags: its city and radius can be changed
export function chessSlamOption(el: { x: number; y: number; w: number; h: number }, x: number, open = false, tags = true): ChessOption | null {
  const t = chessTop(el), mid = (t.l + t.r) / 2
  if (x < t.l || x > t.r) return null
  if (open && (!tags || Math.abs(x - mid) <= CHESS_MODE_W / 2)) return 'mode'
  return !tags ? null : x < mid ? 'city' : 'radius'
}
// whether a body landing at (x, y) (world) landed on the top
export function onChessTop(el: { x: number; y: number; w: number; h: number }, x: number, y: number) {
  const t = chessTop(el)
  return x >= t.l && x <= t.r && Math.abs(y - t.top) <= 4
}
// whether a body at (x, y) (world) is at the table: on it or on a stool, or jumping there
const CHESS_AT_JUMP = 170
export function atChessTable(el: { x: number; y: number; w: number; h: number }, x: number, y: number) {
  const t = chessTop(el)
  return x >= chessStool(el, 0).l - 4 && x <= chessStool(el, 1).r + 4 && y >= t.top - CHESS_AT_JUMP && y <= t.floorY + 2
}
// the next value of an option: Random, then each city in the list's order (the list of ids comes from the map), and
// back to Random; the radius goes up its steps and back to 0
export function nextChessOption(p: ChessTableParams, option: 'city' | 'radius', cities: readonly string[]): ChessTableParams {
  if (option === 'radius') {
    const i = (CHESS_RADII as readonly number[]).indexOf(p.radius)
    return { ...p, radius: CHESS_RADII[(i + 1) % CHESS_RADII.length] }
  }
  const order = [CHESS_RANDOM, ...cities]
  const i = order.indexOf(p.city)
  return { ...p, city: order[(i + 1) % order.length] }
}
export const chessRadiusLabel = (r: number) => (r <= 0 ? t('som desligado') : t('raio {r}', { r }))

// ---------- the queue ----------

// who is on a stool's side of the match: a player (`${pid}:${local id}`: the browser's pid online, -1 offline, and
// the Parquinho's id of the player in that browser) or the bot (`npc`: the NPC of the layout that plays as the bot, by
// its element's id, and sits there)
export type ChessOccupant = { who: string } | { bot: true; npc?: string }
export const isBot = (o: ChessOccupant | null | undefined): o is { bot: true; npc?: string } => !!o && 'bot' in o
export const npcOf = (o: ChessOccupant | null | undefined) => (isBot(o) ? o.npc ?? null : null)
export const whoOf = (o: ChessOccupant | null | undefined) => (o && 'who' in o ? o.who : null)
export const chessWho = (pid: number, local: string) => `${pid}:${local}`
// the browser and the player of a seat's who
export function chessWhoParts(who: string): { pid: number; local: string } {
  const i = who.indexOf(':')
  return i < 0 ? { pid: -1, local: who } : { pid: Number(who.slice(0, i)), local: who.slice(i + 1) }
}
const pidOfSeat = (o: ChessOccupant | null | undefined) => { const w = whoOf(o); return w === null ? null : chessWhoParts(w).pid }
export type ChessPhase = 'idle' | 'countdown' | 'playing'
export type ChessResult = 'w' | 'b' | 'draw'
// how a match ended: on the board (checkmate, draw), one side quit (Encerrar partida) or left the Pátio
export type ChessEnd = 'board' | 'resign' | 'left'
// the match of a table: its number, what is played, how hard its bot plays, its city, everything played in it (moves in UCI, powers as `P:<kind>:<square>`,
// a Mulligan as `U:<half-moves left on the board>`),
// the position after the last one (FEN) and how it ended
// duel: the id of a match two players began, the same in both browsers, for the ranking (chess-table-store.ts); '': any other
export type ChessMatchState = { serial: number; duel: string; mode: ChessMode; bot: BotLevel; city: string; acts: string[]; fen: string; result: ChessResult | null; end: ChessEnd | null }
export type ChessTableState = { seats: [ChessOccupant | null, ChessOccupant | null]; phase: ChessPhase; since: number; match: ChessMatchState | null }
// what a new match is made with (no mode: plain chess; no bot: an easy one)
export type ChessNext = { serial: number; duel?: string; city: string; mode?: ChessMode; bot?: BotLevel }
export const CHESS_START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
export const idleChessTable = (now = 0): ChessTableState => ({ seats: [null, null], phase: 'idle', since: now, match: null })
// the count before the board comes in (3, 2, 1), ms
export const CHESS_COUNTDOWN_MS = 3000
// how far from the table's middle a player in its queue may go before leaving it (world units)
export const CHESS_QUEUE_REACH = 700
// how near the table's middle the first player of a screen has to be to see a match others play there
export const CHESS_VIEW_REACH = 1100
// the most a match keeps (moves and powers): far more than any match
export const CHESS_ACTS_MAX = 1200
const MAX_ACT = 12

// what Usar does for a player standing on a stool now (null: nothing, and no hint); 'open': the match of this table,
// on this screen, comes on the screen (chess-table-store.ts); 'unlock': her Chave opens the table's ChickenChess
export type ChessPrompt = 'join' | 'leave' | 'bot' | 'replace' | 'open' | 'watch' | 'unlock'
export const CHESS_PROMPT_LABELS: Record<ChessPrompt, string> = {
  join: msg('Entrar na fila'), leave: msg('Sair da fila'), bot: msg('Iniciar contra um bot'), replace: msg('Entrar no jogo no lugar do bot'), open: msg('Abrir partida'), watch: msg('Assistir à partida'), unlock: msg('Liberar o ChickenChess com a Chave'),
}
export function chessPrompt(s: ChessTableState, side: ChessSide, who: string): ChessPrompt | null {
  const here = s.seats[side], there = s.seats[side === 0 ? 1 : 0]
  if (s.phase === 'idle') {
    if (whoOf(here) === who) return 'leave'
    if (here) return null
    // ready on the other stool and come over to this one: a match against a bot
    if (whoOf(there) === who) return 'bot'
    return 'join'
  }
  // a match against a bot: a player not in it takes the bot's place (not once it is over)
  if (isBot(here) && whoOf(there) !== who && !s.match?.result) return 'replace'
  return null
}
// what Usar does for a player on the table's top, nearer the stool `side`: what it does at that stool, or at the other
// one when there is nothing to do at the nearer (someone is on it)
export function chessTopPrompt(s: ChessTableState, side: ChessSide, who: string): { side: ChessSide; prompt: ChessPrompt } | null {
  for (const at of [side, side === 0 ? 1 : 0] as const) { const prompt = chessPrompt(s, at, who); if (prompt) return { side: at, prompt } }
  return null
}
// Usar on a stool: the next state (the same one when it does nothing). Both sides taken: the count starts, with the
// match it opens (`next`: its number and city). A player is in one queue at a time: joining this one takes her out
// of another table's queue elsewhere (chess-table-store.ts)
export function chessUse(s: ChessTableState, side: ChessSide, who: string, now: number, next: ChessNext = { serial: 1, city: 'random' }): ChessTableState {
  const prompt = chessPrompt(s, side, who)
  if (!prompt) return s
  const seats: ChessTableState['seats'] = [...s.seats]
  if (prompt === 'leave') { seats[side] = null; return { ...s, seats } }
  if (prompt === 'replace') { seats[side] = { who }; return { ...s, seats } }
  // against the bot she plays the white pieces (the left stool), the bot the black ones
  if (prompt === 'bot') return chessStart({ ...s, seats: [{ who }, { bot: true }] }, now, next)
  seats[side] = { who }
  // both sides taken: the count starts
  return seats[0] && seats[1] ? chessStart({ ...s, seats }, now, next) : { ...s, seats }
}
// what an NPC that invites a player finds at a table: it can sit down with her ('npc': nobody else is waiting there),
// someone else waits there with a stool free ('join', and which one), or there is no room (null)
export function chessNpcRoom(s: ChessTableState, who: string): { kind: 'npc' } | { kind: 'join'; side: ChessSide } | null {
  if (s.phase !== 'idle') return null
  const other = s.seats.findIndex(o => o && whoOf(o) !== who)
  if (other < 0) return { kind: 'npc' }
  const side: ChessSide = other === 0 ? 1 : 0
  return s.seats[side] && whoOf(s.seats[side]) !== who ? null : { kind: 'join', side }
}
// she accepted an NPC's invitation: White against it, as against the bot (someone who got to the table meanwhile plays
// her instead)
export function chessUseNpc(s: ChessTableState, who: string, npc: string, now: number, next: ChessNext): ChessTableState {
  const room = chessNpcRoom(s, who)
  if (!room) return s
  if (room.kind === 'npc') return chessStart({ ...s, seats: [{ who }, { bot: true, npc }] }, now, next)
  const seats: ChessTableState['seats'] = [...s.seats]
  seats[room.side] = { who }
  return chessStart({ ...s, seats }, now, next)
}
// the count starts for the two on the stools, with a new match
export function chessStart(s: ChessTableState, now: number, next: ChessNext): ChessTableState {
  if (!s.seats[0] || !s.seats[1]) return s
  return { seats: s.seats, phase: 'countdown', since: now, match: { serial: next.serial, duel: next.duel ?? '', mode: next.mode ?? 'chess', bot: next.bot ?? 'easy', city: next.city, acts: [], fen: CHESS_START_FEN, result: null, end: null } }
}
// the count over: the match is on
export function chessTick(s: ChessTableState, now: number): ChessTableState {
  return s.phase === 'countdown' && now - s.since >= CHESS_COUNTDOWN_MS ? { ...s, phase: 'playing', since: now } : s
}
// a player of the queue went away (too far, left the Pátio): her stool is free again; a match does not end so
export function chessLeave(s: ChessTableState, who: string): ChessTableState {
  if (s.phase !== 'idle' || !s.seats.some(o => whoOf(o) === who)) return s
  return { ...s, seats: [whoOf(s.seats[0]) === who ? null : s.seats[0], whoOf(s.seats[1]) === who ? null : s.seats[1]] }
}
// whose turn it is in a position
export const fenTurn = (fen: string): 'w' | 'b' => (fen.split(' ')[1] === 'b' ? 'b' : 'w')
// which browser plays a side now: the one of the player on it, or against the bot, the one of the player facing it
// (that browser runs the bot)
export function chessMover(s: ChessTableState, color: 'w' | 'b'): number | null {
  const i = color === 'w' ? 0 : 1, seat = s.seats[i], other = s.seats[1 - i]
  return isBot(seat) ? pidOfSeat(other) : pidOfSeat(seat)
}
// a move or a power played by the browser `from` as the `n`th act of the match: only on its side's turn, only the next
// one; `fen`: the position after it
export function chessAct(s: ChessTableState, from: number, serial: number, n: number, act: string, fen: string): ChessTableState {
  const m = s.match
  if (s.phase !== 'playing' || !m || m.result || m.serial !== serial || n !== m.acts.length || m.acts.length >= CHESS_ACTS_MAX) return s
  if (!isChessAct(act) || !isFen(fen) || chessMover(s, fenTurn(m.fen)) !== from) return s
  // plain chess has only moves
  if (m.mode === 'chess' && !isChessMove(act)) return s
  // a Mulligan: only against the bot, back to an earlier turn of the player's
  const back = chessUndoPly(act)
  if (back !== null && (!isBot(s.seats[1]) || back >= chessPly(m.acts) || fenTurn(fen) !== 'w')) return s
  return { ...s, match: { ...m, acts: [...m.acts, act], fen } }
}
// how many half-moves a Mulligan leaves on the board (null: another act), and how many there are after these acts
export const chessUndoPly = (act: string) => (act.startsWith('U:') ? Number(act.slice(2)) : null)
export const chessPly = (acts: readonly string[]) => acts.reduce((ply, act) => chessUndoPly(act) ?? (act.startsWith('P:') ? ply : ply + 1), 0)
const isChessMove = (a: string) => /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(a)
export const isChessAct = (a: unknown): a is string => typeof a === 'string' && a.length <= MAX_ACT && (isChessMove(a) || /^P:(freeze|shield):[a-h][1-8]$/.test(a) || /^U:\d{1,4}$/.test(a))
export const isFen = (f: unknown): f is string => typeof f === 'string' && f.length <= 100 && /^[pnbrqkPNBRQK1-8/]+ [wb] /.test(f)
// the board's verdict, said by a browser of the match (the first one counts)
export function chessResultOf(s: ChessTableState, from: number, serial: number, result: ChessResult): ChessTableState {
  const m = s.match
  if (s.phase !== 'playing' || !m || m.result || m.serial !== serial) return s
  if (pidOfSeat(s.seats[0]) !== from && pidOfSeat(s.seats[1]) !== from) return s
  return { ...s, match: { ...m, result, end: 'board' } }
}
// Encerrar partida, or a player of the match left the Pátio (`end` 'left'): against another player still on, the
// match is over and she wins it; otherwise (the bot, a match already over) the stool is free, and with nobody left
// the table is free
export function chessQuit(s: ChessTableState, who: string, now: number, end: ChessEnd = 'resign'): ChessTableState {
  const i = s.seats.findIndex(o => whoOf(o) === who)
  if (i < 0) return s
  if (s.phase === 'idle') return chessLeave(s, who)
  const seats: ChessTableState['seats'] = [...s.seats]
  seats[i] = null
  if (!seats.some(o => o && !isBot(o))) return idleChessTable(now)
  const other = seats[1 - i], m = s.match
  if (s.phase === 'countdown' || !m) return idleChessTable(now)
  if (!m.result && other && !isBot(other)) return { ...s, seats, match: { ...m, result: i === 0 ? 'b' : 'w', end } }
  return { ...s, seats }
}
// the browsers still in the Pátio: the players of the others leave their queues and matches
export function chessKeep(s: ChessTableState, present: (pid: number) => boolean, now: number): ChessTableState {
  let out = s
  for (const o of s.seats) { const w = whoOf(o); if (w !== null && !present(chessWhoParts(w).pid)) out = chessQuit(out, w, now, 'left') }
  return out
}
// the match over (or left): the table is free
export const chessEnd = (now: number): ChessTableState => idleChessTable(now)
// the players of the match, white first (the left stool plays the white pieces)
export function chessPlayers(s: ChessTableState) {
  return { white: s.seats[0], black: s.seats[1], hotseat: !isBot(s.seats[0]) && !isBot(s.seats[1]) }
}
// the player on the winning side (none against a draw or the bot winning)
export function chessWinner(s: ChessTableState, result: ChessResult): string | null {
  if (result === 'draw') return null
  return whoOf(s.seats[result === 'w' ? 0 : 1])
}
// who gets the Chave de ouro of a match that ended. "Quem vence": the player on the winning side. "Quem perde": the
// player who was checkmated on the board (also by the bot); giving up or leaving gives no key to anyone, or quitting
// would be the fastest way to lose
export function chessPrized(s: ChessTableState, result: ChessResult, prize: ChessPrize = 'winner'): string | null {
  if (prize !== 'loser') return chessWinner(s, result)
  if (result === 'draw' || s.match?.end !== 'board') return null
  return whoOf(s.seats[result === 'w' ? 1 : 0])
}

// ---------- what a match gives ----------

export type ChessOutcome = 'win' | 'loss' | 'draw'
// against the bot (or the NPC in its place), or against another player
export type ChessRival = 'bot' | 'player'
// What the match was for each player still on her stool when it ended, or null when it gives her nothing: a loss
// counts only when it was played to the end on the board (giving up is no way to earn).
export function chessOutcome(s: ChessTableState, side: ChessSide): { outcome: ChessOutcome; rival: ChessRival } | null {
  const m = s.match, seat = whoOf(s.seats[side])
  if (!m?.result || seat === null) return null
  const outcome: ChessOutcome = m.result === 'draw' ? 'draw' : (m.result === 'w') === (side === 0) ? 'win' : 'loss'
  if (outcome === 'loss' && m.end !== 'board') return null
  return { outcome, rival: isBot(s.seats[side === 0 ? 1 : 0]) ? 'bot' : 'player' }
}
// how many times the table's Piks each outcome gives: a lot against the bot (more in ChickenChess than in plain
// chess), a little against another player
export const CHESS_PIKS: Record<ChessMode, Record<ChessRival, Record<ChessOutcome, number>>> = {
  chicken: { bot: { win: 5, draw: 2, loss: 2 }, player: { win: 1, draw: 0.5, loss: 0.5 } },
  chess: { bot: { win: 3, draw: 1, loss: 1 }, player: { win: 1, draw: 0.5, loss: 0.5 } },
}
export const chessPiks = (base: number, mode: ChessMode, rival: ChessRival, outcome: ChessOutcome) => cleanPiks(base * CHESS_PIKS[mode][rival][outcome], 0)

// ---------- over the network ----------

// a table as it travels (chess-table-store.ts, the owner's "share" message): its seats ('bot', 'bot:' and the NPC playing as it, a who or ''), its phase,
// how long ago that phase began (each browser has its own clock) and its match
export type NetChessTable = [string, string, ChessPhase, number, ChessMatchState | null]
export function exportChessTable(s: ChessTableState, now: number): NetChessTable {
  const seat = (o: ChessOccupant | null) => (isBot(o) ? (o.npc ? `bot:${o.npc}` : 'bot') : whoOf(o) ?? '')
  return [seat(s.seats[0]), seat(s.seats[1]), s.phase, Math.max(0, Math.round(now - s.since)), s.match]
}
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
const WHO = /^-?\d{1,4}:[\w-]{1,40}$/
export function importChessTable(raw: unknown, now: number): ChessTableState | null {
  if (!Array.isArray(raw) || raw.length < 5) return null
  const seat = (v: unknown): ChessOccupant | null => (v === 'bot' ? { bot: true } : typeof v === 'string' && /^bot:.{1,80}$/.test(v) ? { bot: true, npc: v.slice(4) } : typeof v === 'string' && WHO.test(v) ? { who: v } : null)
  const phase = raw[2] === 'countdown' || raw[2] === 'playing' ? raw[2] : 'idle'
  const age = typeof raw[3] === 'number' && Number.isFinite(raw[3]) ? Math.max(0, Math.min(raw[3], 86_400_000)) : 0
  const m = raw[4] as Partial<ChessMatchState> | null
  let match: ChessMatchState | null = null
  if (m && typeof m === 'object' && typeof m.serial === 'number' && typeof m.city === 'string' && /^[a-z0-9-]{1,60}$/.test(m.city) && isFen(m.fen) && Array.isArray(m.acts)) {
    const result = m.result === 'w' || m.result === 'b' || m.result === 'draw' ? m.result : null
    const end = m.end === 'board' || m.end === 'resign' || m.end === 'left' ? m.end : null
    match = { serial: m.serial, duel: typeof m.duel === 'string' && UUID.test(m.duel) ? m.duel : '', mode: m.mode === 'chicken' ? 'chicken' : 'chess', bot: cleanBotLevel(m.bot), city: m.city, acts: m.acts.slice(0, CHESS_ACTS_MAX).filter(isChessAct), fen: m.fen, result, end: result ? end : null }
  }
  return { seats: [seat(raw[0]), seat(raw[1])], phase: phase === 'idle' || match ? phase : 'idle', since: now - age, match: phase === 'idle' ? null : match }
}

// ---------- the "modo chickenchess" ----------

// A screen is in the modo chickenchess while it plays a match whose board is open there: from the end of the count
// until the match is decided (checkmate, draw, someone quit) or closed; not while it only watches, nor with the board
// minimized. Its players' inventories are hidden and the Pátio behind the board is darkened
// (components/pigchicken/patio-chess.tsx, parquinho.tsx).
export const chessMode = (v: { phase: 'countdown' | 'playing'; side: 'w' | 'b' | 'both' | null; minimized: boolean } | null | undefined, s: ChessTableState | null | undefined) =>
  !!v && v.phase === 'playing' && v.side !== null && !v.minimized && !!s?.match && !s.match.result

// how far from a stool's seat (its middle, the floor) a body still counts as sitting on it (world units)
const CHESS_SEAT_REACH = { x: 40, y: 70 }
// Whether the body at (x, y) of the browser `pid`, in the seated pose, is one of a table's players on her stool,
// from the count of a ChickenChess match on: she holds the hand of power cards (the bot has no body)
export function chessHoldsCards(el: { x: number; y: number; w: number; h: number }, s: ChessTableState, pid: number, x: number, y: number) {
  if (s.phase === 'idle' || s.match?.mode !== 'chicken') return false
  return ([0, 1] as const).some(side => {
    if (pidOfSeat(s.seats[side]) !== pid) return false
    const stool = chessStool(el, side)
    return Math.abs(x - stool.cx) <= CHESS_SEAT_REACH.x && Math.abs(y - stool.floor) <= CHESS_SEAT_REACH.y
  })
}

// ---------- its music ----------

// how loud the match's music is for whoever listens at distance d from the table's middle: full inside half the
// radius, fading out to nothing at the radius; radius 0: off
export function chessVolume(radius: number, d: number) {
  if (radius <= 0) return 0
  const inner = radius / 2
  if (d <= inner) return 1
  if (d >= radius) return 0
  const k = (d - inner) / (radius - inner)
  return 1 - k * k * (3 - 2 * k)
}
