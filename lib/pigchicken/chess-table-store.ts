// The Mesas de chickenchess of the Pátio open in this browser (lib/pigchicken/chess-table.ts has their rules): where
// they stand, the options picked on each one (by a slam on its top: they last while the Pátio is open, over the ones
// its element saves), each one's queue and match, the match this screen shows and what it won.
// Runtime only.
//
// Who decides: offline, this browser; online, the lobby's owner. Everything a player of another browser does at a
// table (Usar on a stool, a move, Encerrar partida, a slam) goes to the owner as a request (the game server's "share"
// message, lib/pigchicken/net-world-sync.ts), the owner applies it like its own and sends every table to everyone;
// the others show the owner's tables as they came. A browser that becomes the owner goes on from the tables it was
// shown.
//
// The Parquinho says where the tables are and brings Usar, the slams and the players (components/pigchicken/
// chess-table-play.ts); the match over the Pátio reads the match this screen shows, plays its moves here and says
// how it ended (components/pigchicken/patio-chess.tsx).
import {
  CHESS_RANDOM, CHESS_VIEW_REACH, chessAct, chessOutcome, chessPiks, chessPly, chessHoldsCards, chessKeep, chessLeave, chessMode, chessNpcRoom, chessQuit, chessResultOf, chessStart, chessTick, chessUse, chessUseNpc, chessWho, defaultChessTable,
  chessWhoParts, chessPrized, chessPrompt, exportChessTable, idleChessTable, importChessTable, isBot, nextChessOption, normalizeChessTable, npcOf, whoOf,
  type ChessMode, type ChessNext, type ChessOption, type ChessOutcome, type ChessResult, type ChessRival, type ChessSide, type ChessTableParams, type ChessTableState, type NetChessTable,
} from './chess-table'
import type { BotLevel } from '../chess-bots'
import type { NpcGame } from './npc'

// a table in the world: its element's box (world units) and the options it saves
export type ChessTableBox = { id: string; x: number; y: number; w: number; h: number; params: ChessTableParams }
export type ChessRole = 'local' | 'owner' | 'follower'
// the match this screen shows: at which table, which of its sides this screen plays ('both': two players of this
// screen; null: it watches), whether it runs the bot, minimized here (whoever watches starts so: the board over the
// table shows the match, and Usar brings the big one), silenced here (Minimizar partida)
export type ChessView = {
  key: string; tableId: string; serial: number; side: 'w' | 'b' | 'both' | null; botHere: boolean; hotseat: boolean
  phase: 'countdown' | 'playing'; since: number; minimized: boolean; silent: boolean
}

let boxes: ChessTableBox[] = []
const states = new Map<string, ChessTableState>()
const picked = new Map<string, ChessTableParams>()
// the tables whose ChickenChess a player opened with a Chave, and the ones put back to plain chess by a slam
const unlocked = new Set<string>()
const plain = new Set<string>()
// when each option of each table last changed (performance.now ms): its tag's flip and the city's photo
const changedAt = new Map<string, number>()
let role: ChessRole = 'local'
let myPid = -1
let serial = 0
let view: ChessView | null = null
// the matches minimized and the ones closed on this screen (by their key, `${table}:${serial}`)
const minimized = new Set<string>()
// the ones others play that were opened to watch here
const watched = new Set<string>()
const dismissed = new Set<string>()
// what the matches gave the players of this screen and they still have to get: the Piks, the Chave de ouro when it is
// hers, and what happened; the matches that already gave theirs
export type ChessReward = { who: string; piks: number; tableId: string; key: boolean; mode: ChessMode; city: string; npc: boolean; won: { outcome: ChessOutcome; rival: ChessRival } | null }
const rewards: ChessReward[] = []
const rewarded = new Set<string>()
// the matches two players of different browsers began and ended, for the ranking (lib/online/chess-ranking.ts): each
// browser tells its own side. faced: who sat at each one while it was on (whoever quits is no longer on her stool
// when it ends)
export type ChessDuel = { id: string; rival: number; outcome: ChessOutcome }
const duels: ChessDuel[] = []
const faced = new Map<string, [string, string]>()
// a match given up before this many half-moves is not one for the ranking
const DUEL_MIN_PLY = 10
// where the one who listens is (the first player's body, world units): how loud the match's music is
let listener = { x: 0, y: 0 }
let cityIds: readonly string[] = []
let version = 0
// requests for the owner (a follower's) and whether the owner has news for the others
let outbox: ChessRequest[] = []
let dirty = false
const listeners = new Set<() => void>()
const emit = () => { version++; listeners.forEach(f => f()) }

const keyOf = (tableId: string, serialNo: number) => `${tableId}:${serialNo}`
const mine = (who: string | null) => who !== null && chessWhoParts(who).pid === myPid
const authority = () => role !== 'follower'

export const chessTableStore = {
  subscribe(f: () => void) { listeners.add(f); return () => { listeners.delete(f) } },
  version: () => version,
  get boxes() { return boxes as readonly ChessTableBox[] },
  get view() { return view },
  get listener() { return listener },
  get role() { return role },
  get myPid() { return myPid },
  state: (id: string): ChessTableState => states.get(id) ?? idleChessTable(),
  // the options a table plays with now
  // (who the key goes to and what the table shows are the element's alone: no slam changes them, so an edit of them
  // counts over the slams; a table whose options cannot be changed plays with the ones it saves)
  params: (id: string): ChessTableParams => {
    const saved = boxes.find(b => b.id === id)?.params, p = picked.get(id)
    return p && saved?.tags !== false ? { ...p, photo: saved?.photo ?? p.photo, tags: true, chicken: saved?.chicken ?? p.chicken, bot: saved?.bot ?? p.bot, prize: saved?.prize ?? p.prize, piks: saved?.piks ?? p.piks, fireworks: saved?.fireworks ?? p.fireworks } : saved ?? { ...defaultChessTable(), radius: 0, piks: 0 }
  },
  // a table's ChickenChess is open, and what its next match is
  isOpen: (id: string) => chessTableStore.params(id).chicken === 'free' || unlocked.has(id),
  game: (id: string): ChessMode => (chessTableStore.isOpen(id) && !plain.has(id) ? 'chicken' : 'chess'),
  changedAt: (id: string, option: ChessOption) => changedAt.get(`${id}:${option}`) ?? -Infinity,
  // a player of this screen by her Parquinho id, as the tables know her
  who: (local: string) => chessWho(myPid, local),
  // the Parquinho id of a seat's player when she is of this screen
  local: (who: string | null) => (mine(who) ? chessWhoParts(who!).local : null),
  isMinimized: (key: string) => minimized.has(key),
  // this screen is in the modo chickenchess (lib/pigchicken/chess-table.ts); `modeFor`: and that player of this
  // screen is one of the match's (her inventory is hidden)
  mode: () => chessMode(view, view && states.get(view.tableId)),
  modeFor: (local: string) => chessTableStore.mode() && !!states.get(view!.tableId)?.seats.some(o => whoOf(o) === chessWho(myPid, local)),
  // a seated body of another browser, at (x, y) in the world, holds a match's hand of cards
  holdsCards: (pid: number, x: number, y: number) => boxes.some(b => { const s = states.get(b.id); return !!s && chessHoldsCards(b, s, pid, x, y) }),
}

// the cities a table goes through (the map's, in its order) and a random one of them
export function setChessCities(ids: readonly string[]) { cityIds = ids }
const randomCity = () => cityIds[Math.floor(Math.random() * cityIds.length)] ?? 'dusseldorf'

// the Parquinho: the ones in the world now (a removed one takes its queue and its match along)
export function setChessTables(list: ChessTableBox[]) {
  boxes = list
  let changed = false
  for (const id of [...states.keys()]) if (!list.some(b => b.id === id)) { states.delete(id); picked.delete(id); unlocked.delete(id); plain.delete(id); changed = true }
  if (changed) { dirty = true; refreshView(); emit() }
}
// another Pátio opened: nothing of the last one stays
export function resetChessTables() {
  states.clear(); picked.clear(); unlocked.clear(); plain.clear(); changedAt.clear(); rewards.length = 0; rewarded.clear(); duels.length = 0; faced.clear(); minimized.clear(); watched.clear(); dismissed.clear()
  outbox = []; dirty = false; view = null
  emit()
}

// ---------- what the players of a browser ask (applied here by the one who decides) ----------

export type ChessRequest =
  | ['u', string, ChessSide, string] // Usar on a stool: table, side, the player (her Parquinho id)
  | ['a', string, number, number, string, string] // an act of the match: table, match, its number, the act, the position after it
  | ['r', string, number, ChessResult] // the board's verdict: table, match, result
  | ['x', string, number, string] // Encerrar partida: table, match, the player
  | ['l', string, string] // walked away from a queue: table, the player
  | ['s', string, ChessOption] // a slam on the top: table, option
  | ['k', string] // the table's ChickenChess opened with a Chave
  | ['n', string, string, string, ChessMode] // an NPC's invitation accepted: table, the NPC (its element's id), the player, what they play

// a busy browser: one of its players is in a match on at another table (a screen shows one match at a time)
function busy(pid: number, but: string) {
  for (const [id, s] of states) {
    if (id === but || s.phase === 'idle') continue
    if (s.seats.some(o => { const w = whoOf(o); return w !== null && chessWhoParts(w).pid === pid })) return true
  }
  return false
}
const canStart = (id: string, s: ChessTableState) => s.seats.every(o => { const w = whoOf(o); return w === null || !busy(chessWhoParts(w).pid, id) })
// an id no other match has (crypto.randomUUID is missing outside https, as in a phone's local test)
const newId = () => {
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128
  return [...b].map((v, i) => (i === 4 || i === 6 || i === 8 || i === 10 ? '-' : '') + v.toString(16).padStart(2, '0')).join('')
}
// duel: two players begin it
const nextMatch = (id: string, duel: boolean): ChessNext => {
  const { city, bot } = chessTableStore.params(id)
  return { serial: ++serial, duel: duel ? newId() : '', city: city === CHESS_RANDOM ? randomCity() : city, mode: chessTableStore.game(id), bot }
}

// the NPCs of the world that challenge at the tables, by their element's id: what each one plays, how hard, and its
// breed (its face beside the board)
export const chessNpcs = new Map<string, { game: NpcGame; bot: BotLevel; breed: string }>()

// Whether beating the bot at this game wins a phase of the campaign: ChickenChess always does; plain chess where a
// challenger plays it, or where there is no challenger to ask for a Chave
export const chessWinsPhase = (mode: ChessMode) => mode === 'chicken' || !chessNpcs.size || [...chessNpcs.values()].some(n => n.game === 'chess')

// the table where an NPC of the layout is playing (as the bot), if any
export function chessNpcSeat(npc: string): { id: string; side: ChessSide } | null {
  for (const [id, s] of states) {
    const side = s.phase === 'idle' ? -1 : s.seats.findIndex(o => npcOf(o) === npc)
    if (side >= 0) return { id, side: side as ChessSide }
  }
  return null
}
// where a player of this screen is ready and alone, waiting for someone (null: nowhere)
export function chessWaiting(local: string): string | null {
  const who = chessWho(myPid, local)
  for (const [id, s] of states) if (s.phase === 'idle' && s.seats.some(o => whoOf(o) === who) && s.seats.some(o => !o)) return id
  return null
}
// a player of this screen is in a match (the count included)
export const chessInMatch = (local: string) => [...states.values()].some(s => s.phase !== 'idle' && s.seats.some(o => whoOf(o) === chessWho(myPid, local)))
// what an NPC's invitation to a player of this screen comes to, at these tables: a match against it (at the one she
// is ready at, or else a free one), a seat facing whoever waits there, or no room at all (null)
export function chessNpcOffer(tables: readonly string[], local: string): { id: string; join: ChessSide | null } | null {
  const ready = chessWaiting(local)
  let join: { id: string; join: ChessSide } | null = null
  for (const id of [...tables].sort((a, b) => Number(b === ready) - Number(a === ready))) {
    if (busy(myPid, id)) continue
    const room = chessNpcRoom(chessTableStore.state(id), chessWho(myPid, local))
    if (room?.kind === 'npc') return { id, join: null }
    if (room) join ??= { id, join: room.side }
  }
  return join
}

function apply(from: number, r: ChessRequest, now: number): boolean {
  const id = r[1]
  if (!boxes.some(b => b.id === id)) return false
  const s = chessTableStore.state(id)
  let next = s
  if (r[0] === 'u') {
    const who = chessWho(from, r[3])
    next = chessUse(s, r[2], who, now, { serial: serial + 1, city: CHESS_RANDOM })
    if (next === s) return false
    if (next.phase === 'countdown') {
      // two ready while one of them is in a match elsewhere: they wait for it to end (stepChessTables starts them)
      if (!canStart(id, next)) next = { ...next, phase: 'idle', match: null }
      else next = chessStart(next, now, nextMatch(id, next.seats.every(o => whoOf(o) !== null)))
    }
    // she stands in one queue only
    if (next.phase === 'idle' && next.seats.some(o => whoOf(o) === who)) {
      for (const [other, st] of states) if (other !== id) states.set(other, chessLeave(st, who))
    }
  }
  else if (r[0] === 'n') {
    const who = chessWho(from, r[3])
    const room = chessNpcRoom(s, who)
    if (busy(from, id) || chessNpcSeat(r[2]) || !room) return false
    const npc = chessNpcs.get(r[2])
    next = chessUseNpc(s, who, r[2], now, { ...nextMatch(id, room.kind === 'join'), mode: r[4] === 'chicken' && (npc?.game === 'chicken' || chessTableStore.isOpen(id)) ? 'chicken' : 'chess', ...(npc && { bot: npc.bot }) })
    if (!canStart(id, next)) return false
    for (const [other, st] of states) if (other !== id) states.set(other, chessLeave(st, who))
  }
  else if (r[0] === 'a') next = chessAct(s, from, r[2], r[3], r[4], r[5])
  else if (r[0] === 'r') next = chessResultOf(s, from, r[2], r[3])
  else if (r[0] === 'x') next = s.match?.serial === r[2] || s.phase === 'idle' ? chessQuit(s, chessWho(from, r[3]), now) : s
  else if (r[0] === 'l') next = chessLeave(s, chessWho(from, r[2]))
  else if (r[0] === 'k') {
    if (chessTableStore.isOpen(id)) return false
    unlocked.add(id); plain.delete(id)
    changedAt.set(`${id}:mode`, now)
    dirty = true
    return true
  }
  else if (r[0] === 's' && r[2] === 'mode') {
    if (!chessTableStore.isOpen(id)) return false
    if (!plain.delete(id)) plain.add(id)
    changedAt.set(`${id}:mode`, now)
    dirty = true
    return true
  }
  else if (r[0] === 's' && r[2] !== 'mode') {
    if (!chessTableStore.params(id).tags) return false
    const p = nextChessOption(chessTableStore.params(id), r[2], cityIds)
    picked.set(id, p)
    changedAt.set(`${id}:${r[2]}`, now)
    // a new city during the match changes it
    if (r[2] === 'city' && s.match && !s.match.result) next = { ...s, match: { ...s.match, city: p.city === CHESS_RANDOM ? randomCity() : p.city } }
    else { dirty = true; return true }
  }
  if (next === s) return false
  states.set(id, next)
  dirty = true
  return true
}

// a request of this screen's: applied now by the one who decides, or sent to the owner
function ask(r: ChessRequest, now: number) {
  if (authority()) { if (apply(myPid, r, now)) { afterChange(); emit() } return true }
  if (outbox.length < 64) outbox.push(r)
  return true
}

// after the tables changed: what the matches gave, the ones for the ranking and the match this screen shows
function afterChange() {
  for (const [id, s] of states) {
    const m = s.match
    if (!m) continue
    const key = keyOf(id, m.serial), w = whoOf(s.seats[0]), b = whoOf(s.seats[1])
    if (!m.result) { if (m.duel && w !== null && b !== null) faced.set(key, [w, b]); continue }
    if (rewarded.has(key)) continue
    rewarded.add(key)
    const params = chessTableStore.params(id), prized = chessPrized(s, m.result, params.prize)
    for (const side of [0, 1] as const) {
      const who = whoOf(s.seats[side])
      if (!mine(who)) continue
      const won = chessOutcome(s, side), hasKey = m.mode === 'chicken' && who === prized
      if (won || hasKey) rewards.push({ who: chessWhoParts(who!).local, piks: won ? chessPiks(params.piks, m.mode, won.rival, won.outcome) : 0, tableId: id, key: hasKey, mode: m.mode, city: m.city, npc: npcOf(s.seats[1 - side]) !== null, won })
    }
    const pair = faced.get(key), side = pair ? pair.findIndex(mine) : -1
    faced.delete(key)
    if (pair && side >= 0 && !mine(pair[1 - side]) && (m.end === 'board' || chessPly(m.acts) >= DUEL_MIN_PLY)) {
      duels.push({ id: m.duel, rival: chessWhoParts(pair[1 - side]).pid, outcome: m.result === 'draw' ? 'draw' : (m.result === 'w') === (side === 0) ? 'win' : 'loss' })
    }
  }
  refreshView()
}

// the match this screen shows: the one a player of this screen is in, or else the nearest one played within reach of
// the first player (not one closed here)
function refreshView() {
  let best: ChessView | null = null, bestD = Infinity
  for (const b of boxes) {
    const s = states.get(b.id)
    if (!s || s.phase === 'idle' || !s.match) continue
    const key = keyOf(b.id, s.match.serial)
    if (dismissed.has(key)) continue
    const w = whoOf(s.seats[0]), k = whoOf(s.seats[1])
    const mw = mine(w), mb = mine(k)
    const d = Math.hypot(listener.x - (b.x + b.w / 2), listener.y - (b.y + b.h))
    let side: ChessView['side'] = mw && mb ? 'both' : mw ? 'w' : mb ? 'b' : null
    // over (resigned, say): a player that quit is no longer on her stool, the other one still plays it
    if (side === null && (s.phase !== 'playing' || d > CHESS_VIEW_REACH)) continue
    const rank = side ? -1 : d
    if (rank >= bestD) continue
    const botHere = (mw && isBot(s.seats[1])) || (mb && isBot(s.seats[0]))
    if (side === null && s.phase !== 'playing') continue
    best = { key, tableId: b.id, serial: s.match.serial, side, botHere, hotseat: !isBot(s.seats[0]) && !isBot(s.seats[1]), phase: s.phase, since: s.since, minimized: side === null ? !watched.has(key) : minimized.has(key), silent: minimized.has(key) }
    bestD = rank
  }
  const same = best && view && best.key === view.key && best.side === view.side && best.botHere === view.botHere && best.hotseat === view.hotseat && best.phase === view.phase && best.minimized === view.minimized && best.silent === view.silent
  if (!same && (best || view)) { view = best; emit() }
}

// Usar on a stool: joins, leaves, starts against the bot, takes the bot's place or opens the match minimized here
export function chessTableUse(id: string, side: ChessSide, local: string, now: number) {
  const s = chessTableStore.state(id)
  if (s.match && view?.minimized && view.tableId === id && chessWatchPrompt(s, side, chessWho(myPid, local))) { chessMinimize(false); return true }
  return ask(['u', id, side, local], now)
}

// a match minimized (or only watched) here: what Usar does at this stool of its table; a free place against the bot
// comes before watching
export function chessWatchPrompt(s: ChessTableState, side: ChessSide, who: string): 'open' | 'watch' | null {
  if (!s.match || !view?.minimized) return null
  if (view.side !== null) return 'open'
  return chessPrompt(s, side, who) === 'replace' ? null : 'watch'
}
// a player of this screen opened a table's ChickenChess with her Chave (or had opened it before)
export function chessTableUnlock(id: string, now: number) { ask(['k', id], now) }

// an NPC's invitation accepted by a player of this screen: the match against it starts at that table
export function chessTableNpc(id: string, npc: string, local: string, mode: ChessMode, now: number) { return ask(['n', id, npc, local, mode], now) }

// ---------- each frame ----------

// once a frame: the count goes on, two ready at a free table start once their browsers have no match on, the queue
// loses whoever went away (`near`: whether a player of this screen is still by that table) and, the owner, whoever
// left the lobby (`present`: whether a browser is still in it)
export function stepChessTables(now: number, near: (local: string, box: ChessTableBox) => boolean, present: (pid: number) => boolean = () => true) {
  let changed = false
  for (const b of boxes) {
    let s = chessTableStore.state(b.id)
    // this screen's players who went away leave the queue (the owner's view comes back without them)
    if (s.phase === 'idle') for (const o of s.seats) {
      const local = chessTableStore.local(whoOf(o))
      if (local !== null && !near(local, b)) { if (authority()) s = chessLeave(s, whoOf(o)!); else if (!outbox.some(r => r[0] === 'l' && r[1] === b.id && r[2] === local)) outbox.push(['l', b.id, local]) }
    }
    if (authority()) {
      s = chessKeep(s, pid => pid === myPid || (role === 'owner' && present(pid)), now)
      if (s.phase === 'idle' && s.seats[0] && s.seats[1] && canStart(b.id, s)) s = chessStart(s, now, nextMatch(b.id, s.seats.every(o => whoOf(o) !== null)))
      s = chessTick(s, now)
    }
    if (s !== chessTableStore.state(b.id)) { states.set(b.id, s); changed = true; dirty = true }
  }
  // a match watched from afar is minimized only while one stays near it
  // (and one opened to watch closes once she walks off)
  if (view && view.side === null) {
    const b = boxes.find(o => o.id === view!.tableId)
    if (b && Math.hypot(listener.x - (b.x + b.w / 2), listener.y - (b.y + b.h)) > CHESS_VIEW_REACH) { minimized.delete(view.key); watched.delete(view.key) }
  }
  if (changed) { afterChange(); emit() } else refreshView()
}
// a slam on a table's top: its option there goes to the next value (during a match too: a new city changes it)
export function chessTableSlam(id: string, option: ChessOption, now: number) { ask(['s', id, option], now) }

// ---------- the match this screen shows ----------

// a move or a power played on this screen (n: its number in the match), and the position after it
export function chessMatchAct(tableId: string, serialNo: number, n: number, act: string, fen: string) {
  ask(['a', tableId, serialNo, n, act, fen], performance.now())
}
// the board's verdict (checkmate or draw)
export function chessMatchResult(tableId: string, serialNo: number, result: ChessResult) {
  ask(['r', tableId, serialNo, result], performance.now())
}
// Encerrar partida: every player of this screen in it quits (against a player: she wins), and the match closes here
export function chessMatchQuit(tableId: string, serialNo: number) {
  const s = chessTableStore.state(tableId)
  dismissed.add(keyOf(tableId, serialNo))
  for (const o of s.seats) { const local = chessTableStore.local(whoOf(o)); if (local !== null) ask(['x', tableId, serialNo, local], performance.now()) }
  refreshView(); emit()
}
// Minimizar partida (and back): the board goes into the table and its music stops, on this screen only
export function chessMinimize(on: boolean) {
  if (!view) return
  if (on) { minimized.add(view.key); watched.delete(view.key) } else { minimized.delete(view.key); if (view.side === null) watched.add(view.key) }
  refreshView(); emit()
}
// the acts and the position of a table's match now
export const chessMatchOf = (tableId: string) => states.get(tableId)?.match ?? null

// what the matches gave, still to be handed over, once each
export function takeChessRewards() { return rewards.length ? rewards.splice(0) : rewards }
// the matches for the ranking, once each
export function takeChessDuels() { return duels.length ? duels.splice(0) : duels }
// the golden eggs a match ended on this screen gives (components/chess-game.tsx → embed.onEggs): to the player of
// this screen sitting on that side, for her cesto de ovos
const eggRewards: { who: string; eggs: number }[] = []
export function chessMatchEggs(tableId: string, side: 'w' | 'b', eggs: number) {
  const local = chessTableStore.local(whoOf(chessTableStore.state(tableId).seats[side === 'w' ? 0 : 1]))
  if (local !== null && eggs > 0) eggRewards.push({ who: local, eggs })
}
export function takeChessEggs() { return eggRewards.length ? eggRewards.splice(0) : eggRewards }
// where the one who listens to the match's music is
export function setChessListener(x: number, y: number) { listener = { x, y } }

// ---------- online (lib/pigchicken/net-world-sync.ts) ----------

// what travels in the "share" message under `ct`: a follower's requests (q) or the owner's tables (t: [id, table,
// options picked by a slam or null, its ChickenChess: 0 not opened, 1 opened, 2 opened and put back to plain chess])
export type NetChessMsg = { q?: ChessRequest[]; t?: [string, NetChessTable, ChessTableParams | null, (0 | 1 | 2)?][] }

// this browser's part: deciding (offline, or owning the lobby) or showing the owner's tables
export function setChessRole(next: ChessRole, pid: number) {
  if (next === role && pid === myPid) return
  const was = role, wasPid = myPid
  role = next; myPid = pid
  outbox = []
  if (next === 'follower') {
    // the owner's tables come next
    states.clear(); picked.clear(); unlocked.clear(); plain.clear()
  } else if (was === 'local' || wasPid !== pid) {
    // this browser's players go on under its new pid; anyone else's leave
    for (const [id, s] of states) {
      const seat = (o: ChessTableState['seats'][number]) => { const w = whoOf(o); if (w === null) return o; const p = chessWhoParts(w); return p.pid === wasPid ? { who: chessWho(pid, p.local) } : o }
      states.set(id, { ...s, seats: [seat(s.seats[0]), seat(s.seats[1])] })
    }
  }
  dirty = true
  afterChange(); emit()
}

const cleanRequest = (r: unknown): ChessRequest | null => {
  if (!Array.isArray(r) || typeof r[1] !== 'string' || r[1].length > 80) return null
  const str = (v: unknown, n = 40) => typeof v === 'string' && v.length > 0 && v.length <= n
  const num = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < 1e7
  if (r[0] === 'u' && (r[2] === 0 || r[2] === 1) && str(r[3])) return ['u', r[1], r[2], r[3]]
  if (r[0] === 'a' && num(r[2]) && num(r[3]) && str(r[4], 12) && str(r[5], 100)) return ['a', r[1], r[2], r[3], r[4], r[5]]
  if (r[0] === 'r' && num(r[2]) && (r[3] === 'w' || r[3] === 'b' || r[3] === 'draw')) return ['r', r[1], r[2], r[3]]
  if (r[0] === 'x' && num(r[2]) && str(r[3])) return ['x', r[1], r[2], r[3]]
  if (r[0] === 'l' && str(r[2])) return ['l', r[1], r[2]]
  if (r[0] === 'n' && str(r[2], 80) && str(r[3])) return ['n', r[1], r[2], r[3], r[4] === 'chicken' ? 'chicken' : 'chess']
  if (r[0] === 'k') return ['k', r[1]]
  if (r[0] === 's' && (r[2] === 'city' || r[2] === 'radius' || r[2] === 'mode')) return ['s', r[1], r[2]]
  return null
}

// a "share" message's `ct` from another browser: the owner applies a follower's requests; a follower takes the owner's
// tables as they are (`fromOwner`)
export function receiveChessNet(from: number, raw: unknown, fromOwner: boolean, now = performance.now()) {
  const m = raw as NetChessMsg | null
  if (!m || typeof m !== 'object') return
  if (role === 'owner' && Array.isArray(m.q)) {
    let changed = false
    for (const r of m.q.slice(0, 64)) { const c = cleanRequest(r); if (c && apply(from, c, now)) changed = true }
    if (changed) { afterChange(); emit() }
  }
  if (role === 'follower' && fromOwner && Array.isArray(m.t)) {
    const seen = new Set<string>()
    for (const e of m.t.slice(0, 64)) {
      if (!Array.isArray(e) || typeof e[0] !== 'string' || !boxes.some(b => b.id === e[0])) continue
      const s = importChessTable(e[1], now)
      if (!s) continue
      seen.add(e[0])
      states.set(e[0], s)
      if (s.match) serial = Math.max(serial, s.match.serial)
      const p = e[2] ? normalizeChessTable(e[2]) : null, was = chessTableStore.params(e[0])
      if (p) {
        // an option changed by a slam somewhere: its tag flips here too
        for (const o of ['city', 'radius'] as const) if (p[o] !== was[o]) changedAt.set(`${e[0]}:${o}`, now)
        picked.set(e[0], p)
      } else if (picked.delete(e[0])) changedAt.set(`${e[0]}:city`, now)
      const game = chessTableStore.game(e[0])
      if (e[3]) unlocked.add(e[0]); else unlocked.delete(e[0])
      if (e[3] === 2) plain.add(e[0]); else plain.delete(e[0])
      if (game !== chessTableStore.game(e[0])) changedAt.set(`${e[0]}:mode`, now)
    }
    for (const id of [...states.keys()]) if (!seen.has(id)) { states.delete(id); unlocked.delete(id); plain.delete(id) }
    afterChange(); emit()
  }
}

// what this browser sends now under `ct` (null: nothing): a follower's requests as they come; the owner's tables
// when they changed and every 2 s (`full`, also when someone joined)
export function chessNetOut(full: boolean, now = performance.now()): NetChessMsg | null {
  if (role === 'follower') {
    if (!outbox.length) return null
    const q = outbox; outbox = []
    return { q }
  }
  if (role !== 'owner' || (!dirty && !full)) return null
  dirty = false
  const t: NetChessMsg['t'] = []
  for (const b of boxes) {
    const s = states.get(b.id), p = picked.get(b.id) ?? null
    const chicken = plain.has(b.id) ? 2 : unlocked.has(b.id) ? 1 : 0
    if (!s && !p && !chicken) continue
    t.push([b.id, exportChessTable(s ?? idleChessTable(now), now), p, chicken])
  }
  return { t }
}
