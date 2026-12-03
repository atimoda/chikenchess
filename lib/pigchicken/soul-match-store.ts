// The match of souls of the Pátio open in this browser (lib/pigchicken/soul-match.ts has its rules): the Relógios and
// the Ninhos the layout has, and the match. Runtime only: the layout keeps the params, never the score.
//
// Who decides: offline, this browser; online, the lobby's owner. The others send what their players ask (Usar on a
// Relógio, a team picked, a soul banked) and show the owner's match (the game server's "share" message,
// lib/pigchicken/net-world-sync.ts, key `sm`); between two messages their clock runs on by itself. A player is
// `${pid}:${local}` (the browser's pid in the lobby, -1 offline, and her id in its Parquinho), as in the Mesas de
// chickenchess.
import {
  canBank, canPickTeam, exportMatch, idleMatch, importMatch, isMatchTeam, matchBank, matchJoin, matchLeave, matchTick, matchUse,
  type MatchClockParams, type MatchState, type MatchTeam, type NetMatch, type SoulNestParams,
} from './soul-match'

export type MatchClockBox = { id: string; x: number; y: number; w: number; h: number; params: MatchClockParams }
export type SoulNestBox = { id: string; x: number; y: number; w: number; h: number; params: SoulNestParams }
export type MatchRole = 'local' | 'owner' | 'follower'

let clocks: MatchClockBox[] = []
let nests: SoulNestBox[] = []
let state: MatchState = idleMatch()
let role: MatchRole = 'local'
let myPid = -1
// what this browser's players asked since it last told the owner (a follower's)
let outbox: MatchRequest[] = []
let dirty = false
// when a player without a team was last given one (s of this store's clock), so the asking does not repeat every frame
const autoAsked = new Map<string, number>()
let clock = 0, sinceSync = 0

const authority = () => role !== 'follower'
const whoOf = (pid: number, local: string) => `${pid}:${local}`
const partsOf = (who: string) => { const i = who.indexOf(':'); return { pid: Number(who.slice(0, i)), local: who.slice(i + 1) } }
const openTeams = (): MatchTeam[] => ([0, 1, 2, 3] as MatchTeam[]).filter(t => nests.some(n => n.params.team === t))

export const soulMatchStore = {
  get state() { return state },
  get clocks() { return clocks as readonly MatchClockBox[] },
  get nests() { return nests as readonly SoulNestBox[] },
  get role() { return role },
  /** whether this Pátio has a match to play at all */
  get on() { return clocks.length > 0 || nests.length > 0 },
  /** the teams that have a nest */
  openTeams,
  /** a player of this browser as the match knows her */
  who: (local: string) => whoOf(myPid, local),
  /** the player of this browser a `who` is (null: another browser's) */
  local: (who: string) => { const p = partsOf(who); return p.pid === myPid ? p.local : null },
  /** the team of a player of this browser (undefined: none yet) */
  teamOf: (local: string): MatchTeam | undefined => state.teams[whoOf(myPid, local)],
  /** the team of another browser's chicken (its slot there: 'p1' is 0) */
  teamOfNet: (pid: number, slot: number): MatchTeam | undefined => state.teams[whoOf(pid, `p${slot + 1}`)],
}

/** the Relógios and the Ninhos of the layout shown now */
export function setMatchBoxes(nextClocks: MatchClockBox[], nextNests: SoulNestBox[]) { clocks = nextClocks; nests = nextNests }
/** another Pátio opened: nothing of the last one stays */
export function resetSoulMatch() { clocks = []; nests = []; state = idleMatch(); outbox = []; dirty = true; autoAsked.clear() }

// ---------- what the players of a browser ask (applied here by the one who decides) ----------

export type MatchRequest =
  | ['u', string] // Usar on a Relógio: the clock
  | ['j', string, number] // a team picked (or -1: the smallest one): the player (her Parquinho id), the team
  | ['b', string, number] // a soul banked: the player, what it is worth

function apply(from: number, r: MatchRequest): boolean {
  const was = state
  if (r[0] === 'u') {
    const box = clocks.find(c => c.id === r[1])
    // (a match on answers to any clock; only its own rules count)
    if (box) state = matchUse(state, box.id, box.params)
  } else if (r[0] === 'j') state = matchJoin(state, whoOf(from, r[1]), r[2] === -1 ? -1 : (r[2] as MatchTeam), openTeams())
  else state = matchBank(state, whoOf(from, r[1]), r[2])
  if (state === was) return false
  dirty = true
  return true
}
function ask(r: MatchRequest) {
  if (authority()) { apply(myPid, r); return }
  if (outbox.length < 64) outbox.push(r)
}

/** Usar on a Relógio */
export function matchUseClock(id: string) { ask(['u', id]) }
/** a player of this browser picks a team (Usar on its Ninho). False: she may not now */
export function matchPickTeam(local: string, team: MatchTeam) {
  if (!canPickTeam(state, whoOf(myPid, local)) || state.teams[whoOf(myPid, local)] === team) return false
  ask(['j', local, team])
  return true
}
/** whether a soul of this player's would count now (ask before taking it out of her Gaiola) */
export const matchCanBank = (local: string) => canBank(state, whoOf(myPid, local))
/** a soul of this player's went into her team's Ninho */
export function matchBankSoul(local: string, worth: number) { ask(['b', local, Math.max(1, Math.round(worth))]) }

/** a frame: the one who decides runs the clock and lets go of the players that left; everyone gives a team to the
 * players of this browser that have none once the match is on. `locals`: this browser's players; `present`: whether
 * a browser is still in the lobby */
export function stepSoulMatch(dt: number, locals: readonly string[], present: (pid: number) => boolean = () => true) {
  clock += dt
  if (!clocks.length && !nests.length) { if (state.phase !== 'idle' || Object.keys(state.teams).length) { state = idleMatch(); dirty = true } return }
  const was = state
  state = matchTick(state, dt)
  if (authority()) {
    for (const who of Object.keys(state.teams)) {
      const p = partsOf(who)
      if (p.pid === myPid ? !locals.includes(p.local) : !present(p.pid)) state = matchLeave(state, who)
    }
    // (the phase turned, or somebody left: everyone hears of it now; else the time goes out once a second)
    sinceSync += dt
    if (state.phase !== was.phase || state.teams !== was.teams || (state.phase !== 'idle' && sinceSync >= 1)) { dirty = true; sinceSync = 0 }
  }
  if (state.phase === 'countdown' || state.phase === 'playing') {
    for (const local of locals) {
      const who = whoOf(myPid, local)
      if (state.teams[who] !== undefined || clock - (autoAsked.get(who) ?? -Infinity) < 1) continue
      autoAsked.set(who, clock)
      ask(['j', local, -1])
    }
  }
}

// ---------- over the network ----------

export type NetMatchMsg = { q?: MatchRequest[]; s?: NetMatch }

/** this browser's part: deciding (offline, or owning the lobby) or showing the owner's match */
export function setMatchRole(next: MatchRole, pid: number) {
  if (next === role && pid === myPid) return
  const wasPid = myPid
  role = next; myPid = pid
  outbox = []; autoAsked.clear()
  if (next === 'follower') state = idleMatch() // the owner's match comes next
  else if (wasPid !== pid) {
    // this browser's players go on under its new pid; anyone else's leave
    const teams: Record<string, MatchTeam> = {}, banked: Record<string, number> = {}
    for (const [who, t] of Object.entries(state.teams)) { const p = partsOf(who); if (p.pid === wasPid) teams[whoOf(pid, p.local)] = t }
    for (const [who, n] of Object.entries(state.banked)) { const p = partsOf(who); if (p.pid === wasPid) banked[whoOf(pid, p.local)] = n }
    state = { ...state, teams, banked }
  }
  dirty = true
}

const cleanRequest = (r: unknown): MatchRequest | null => {
  if (!Array.isArray(r) || typeof r[1] !== 'string' || !r[1].length || r[1].length > 80) return null
  if (r[0] === 'u') return ['u', r[1]]
  if (!/^[\w-]{1,24}$/.test(r[1])) return null
  if (r[0] === 'j' && (r[2] === -1 || isMatchTeam(r[2]))) return ['j', r[1], r[2]]
  if (r[0] === 'b' && typeof r[2] === 'number' && Number.isInteger(r[2]) && r[2] >= 1 && r[2] <= 99) return ['b', r[1], r[2]]
  return null
}
/** a "share" message's `sm` from another browser: the owner applies a follower's requests; a follower takes the
 * owner's match as it is (`fromOwner`) */
export function receiveMatchNet(from: number, raw: unknown, fromOwner: boolean) {
  const m = raw as NetMatchMsg | null
  if (!m || typeof m !== 'object') return
  if (role === 'owner' && Array.isArray(m.q)) for (const r of m.q.slice(0, 64)) { const c = cleanRequest(r); if (c) apply(from, c) }
  if (role === 'follower' && fromOwner && m.s) { const s = importMatch(m.s); if (s) state = s }
}
/** what this browser sends now under `sm` (null: nothing): a follower's requests as they come; the owner's match when
 * it changed, once a second while it is on, and whole now and then (`full`, also when someone joined) */
export function matchNetOut(full: boolean): NetMatchMsg | null {
  if (role === 'follower') {
    if (!outbox.length) return null
    const q = outbox; outbox = []
    return { q }
  }
  if (role !== 'owner' || (!dirty && !full) || (!clocks.length && !nests.length)) return null
  dirty = false
  return { s: exportMatch(state) }
}
