// The match of the Pátio open in this browser (lib/pigchicken/soul-match.ts has its rules): the Gerenciador, the
// Botões de partida, the Placas de time and the Ninhos the layout has, and the match. Runtime only: the layout keeps
// the params, never the score.
//
// Who decides: offline, this browser; online, the lobby's owner. The others send what their players ask (who is
// here, Usar on a button, a team picked, a soul banked) and show the owner's match (the game server's "share"
// message, lib/pigchicken/net-world-sync.ts, key `sm`); between two messages their clock runs on by itself. A player
// is `${pid}:${local}` (the browser's pid in the lobby, -1 offline, and her id in its Parquinho), as in the Mesas de
// chickenchess.
import {
  banksAt, buttonPrompt, canChooseTeam, defaultMatchRules, exportMatch, idleMatch, importMatch, isMatchTeam, matchBank, matchChoose, matchDrift, matchHello, matchLeave,
  matchPortal, matchPress, matchRestart, matchStep, portalTeams, rulesNow, teamOf,
  type ButtonPrompt, type ElementTeam, type MatchAction, type MatchRules, type MatchState, type MatchTeam, type NetMatch,
} from './soul-match'

type Box = { id: string; x: number; y: number; w: number; h: number }
export type MatchManagerBox = Box & { rules: MatchRules }
export type MatchButtonBox = Box & { action: MatchAction }
export type TeamSignBox = Box & { team: MatchTeam }
export type SoulNestBox = Box & { team: ElementTeam }
// (`spare`: the other Gerenciadores of the layout, which do not count: only the Modo editor shows them)
export type MatchBoxes = { manager: MatchManagerBox | null; buttons: MatchButtonBox[]; signs: TeamSignBox[]; nests: SoulNestBox[]; spare?: { id: string; x: number; y: number; w: number; h: number }[] }
export type MatchRole = 'local' | 'owner' | 'follower'

const NO_BOXES: MatchBoxes = { manager: null, buttons: [], signs: [], nests: [] }
let boxes: MatchBoxes = NO_BOXES
let state: MatchState = idleMatch()
let role: MatchRole = 'local'
let myPid = -1
// what this browser's players asked since it last told the owner (a follower's)
let outbox: MatchRequest[] = []
let dirty = false
// a follower: the players it last said are here, and when (s of this store's clock)
let saidHere = '', saidAt = -Infinity
let clock = 0, sinceSync = 0
// the team of the Portal de nascimento this browser's players were born at (-1: none)
let birthTeam: ElementTeam = -1

const authority = () => role !== 'follower'
const whoOf = (pid: number, local: string) => `${pid}:${local}`
const partsOf = (who: string) => { const i = who.indexOf(':'); return { pid: Number(who.slice(0, i)), local: who.slice(i + 1) } }
const live = () => boxes.manager?.rules ?? defaultMatchRules()

export const soulMatchStore = {
  get state() { return state },
  get boxes() { return boxes },
  get role() { return role },
  /** whether this Pátio has a match at all (a Gerenciador de partida) */
  get on() { return !!boxes.manager },
  /** the Gerenciador's rules as the layout has them now */
  get live() { return live() },
  /** the rules that count now: the Gerenciador's while nothing is on, the ones the match began with after that */
  get rules() { return rulesNow(state, live()) },
  /** a player of this browser as the match knows her */
  who: (local: string) => whoOf(myPid, local),
  /** the player of this browser a `who` is (null: another browser's) */
  local: (who: string) => { const p = partsOf(who); return p.pid === myPid ? p.local : null },
  /** the team of a player of this browser (undefined: none yet) */
  teamOf: (local: string): MatchTeam | undefined => teamOf(state, whoOf(myPid, local)),
  /** the team of another browser's chicken (its slot there: 'p1' is 0) */
  teamOfNet: (pid: number, slot: number): MatchTeam | undefined => teamOf(state, whoOf(pid, `p${slot + 1}`)),
  /** the team to show on a chicken: none while each plays for herself */
  markOf: (who: string): MatchTeam | undefined => (rulesNow(state, live()).format === 'teams' ? teamOf(state, who) : undefined),
  /** what Usar on a Botão de partida would do now for a player of this browser (null: nothing) */
  buttonPrompt: (action: MatchAction): ButtonPrompt | null => (live().ownerOnly && role === 'follower' ? null : buttonPrompt(state, live(), action)),
  /** whether Usar on a Placa de time gives its team to this player now */
  canChoose: (local: string, team: MatchTeam) => canChooseTeam(state, live(), whoOf(myPid, local), team),
  /** whether this player banks in a Ninho of `team` now (ask before taking a soul out of her Gaiola) */
  banksAt: (local: string, team: ElementTeam) => banksAt(state, whoOf(myPid, local), team),
  /** the teams whose Portal de nascimento this browser's players may be born at now (null: any portal without a
   * team; the teams are not by portal, or the match is on and who arrives waits) */
  birthTeams: (rules: MatchRules | null): MatchTeam[] | null => {
    if (!rules || rules.format !== 'teams' || rules.pick !== 'portal') return null
    if (state.phase === 'playing' && rulesNow(state, rules).late !== 'join') return null
    return portalTeams(state, rulesNow(state, rules), whoOf(myPid, 'p1'))
  },
}

/** the match's elements in the layout shown now */
export function setMatchBoxes(next: MatchBoxes) { boxes = next }
/** another Pátio opened: nothing of the last one stays */
export function resetSoulMatch() { boxes = NO_BOXES; state = idleMatch(); outbox = []; dirty = true; saidHere = ''; saidAt = -Infinity; birthTeam = -1 }
/** the team of the Portal de nascimento this browser's players were born at (-1: none) */
export function setMatchBirthTeam(team: ElementTeam) { birthTeam = team }

// ---------- what the players of a browser ask (applied here by the one who decides) ----------

export type MatchRequest =
  | ['h', string[]] // the players of that browser that are here (its Parquinho ids)
  | ['u', string] // Usar on a Botão de partida: the button
  | ['c', string, number] // a team picked at a Placa de time: the player, the team
  | ['p', string, number] // born at a Portal de nascimento of a team: the player, the team
  | ['b', string, number, 0 | 1] // a soul banked: the player, what it is worth, whether it is a Beija-flor-dourado
  | ['r'] // the match again from the wait (the Editar's "Reiniciar partida")

function apply(from: number, r: MatchRequest): boolean {
  const was = state, rules = live()
  if (r[0] === 'h') {
    const here = new Set(r[1].map(l => whoOf(from, l)))
    for (const who of Object.keys(state.teams)) if (partsOf(who).pid === from && !here.has(who)) state = matchLeave(state, who)
    for (const who of here) state = matchHello(state, who)
  } else if (r[0] === 'u') {
    const box = boxes.buttons.find(b => b.id === r[1])
    if (box && (!rules.ownerOnly || from === myPid)) state = matchPress(state, rules, box.action)
  } else if (r[0] === 'c') { if (isMatchTeam(r[2])) state = matchChoose(matchHello(state, whoOf(from, r[1])), rules, whoOf(from, r[1]), r[2]) }
  else if (r[0] === 'p') { if (isMatchTeam(r[2])) state = matchPortal(matchHello(state, whoOf(from, r[1])), rules, whoOf(from, r[1]), r[2]) }
  else if (r[0] === 'b') state = matchBank(state, whoOf(from, r[1]), r[2], r[3] === 1)
  else state = matchRestart(state)
  if (state === was) return false
  dirty = true
  return true
}
function ask(r: MatchRequest) {
  if (authority()) { apply(myPid, r); return }
  if (outbox.length < 64) outbox.push(r)
}

/** Usar on a Botão de partida */
export function matchUseButton(id: string) { ask(['u', id]) }
/** a player of this browser picks a team (Usar on its Placa). False: she may not now */
export function matchPickTeam(local: string, team: MatchTeam) {
  if (!canChooseTeam(state, live(), whoOf(myPid, local), team)) return false
  ask(['c', local, team])
  return true
}
/** a soul of this player's went into a Ninho */
export function matchBankSoul(local: string, worth: number, gold = false) { ask(['b', local, Math.max(1, Math.round(worth)), gold ? 1 : 0]) }
/** the match again from the wait */
export function matchAskRestart() { ask(['r']) }

/** a frame: whoever decides keeps the players that are here, runs the match and lets go of the browsers that left;
 * the others say who is here and let the clock run. `locals`: this browser's players; `present`: whether a browser
 * is still in the lobby */
export function stepSoulMatch(dt: number, locals: readonly string[], present: (pid: number) => boolean = () => true) {
  clock += dt
  if (!boxes.manager) { if (state.phase !== 'idle' || Object.keys(state.teams).length) { state = idleMatch(); dirty = true } return }
  const rules = live()
  if (!authority()) {
    state = matchDrift(state, dt)
    const here = locals.join(',')
    if (here !== saidHere || clock - saidAt >= 2) { saidHere = here; saidAt = clock; ask(['h', [...locals]]) }
  } else {
    const was = state
    apply(myPid, ['h', [...locals]])
    for (const who of Object.keys(state.teams)) { const p = partsOf(who); if (p.pid !== myPid && !present(p.pid)) state = matchLeave(state, who) }
    state = matchStep(state, dt, rules)
    // (the phase turned, the teams or the score changed: everyone hears of it now; else the time goes out once a second)
    sinceSync += dt
    if (state.phase !== was.phase || state.teams !== was.teams || state.scores !== was.scores || state.sudden !== was.sudden || (state.phase !== 'idle' && sinceSync >= 1)) { dirty = true; sinceSync = 0 }
  }
  // teams by portal: who has none takes the team of the portal she was born at
  if (birthTeam !== -1 && rules.format === 'teams' && rules.pick === 'portal') {
    for (const local of locals) if (teamOf(state, whoOf(myPid, local)) === undefined && (authority() || clock - (askedPortal.get(local) ?? -Infinity) >= 1)) { askedPortal.set(local, clock); ask(['p', local, birthTeam]) }
  }
}
const askedPortal = new Map<string, number>()

// ---------- over the network ----------

export type NetMatchMsg = { q?: MatchRequest[]; s?: NetMatch }

/** this browser's part: deciding (offline, or owning the lobby) or showing the owner's match */
export function setMatchRole(next: MatchRole, pid: number) {
  if (next === role && pid === myPid) return
  const wasPid = myPid
  role = next; myPid = pid
  outbox = []; saidHere = ''; saidAt = -Infinity; askedPortal.clear()
  if (wasPid !== pid) {
    // this browser's players go on under its new pid
    const teams: Record<string, ElementTeam> = {}, banked: Record<string, number> = {}
    for (const [who, t] of Object.entries(state.teams)) { const p = partsOf(who); teams[p.pid === wasPid ? whoOf(pid, p.local) : who] = t }
    for (const [who, n] of Object.entries(state.banked)) { const p = partsOf(who); banked[p.pid === wasPid ? whoOf(pid, p.local) : who] = n }
    state = { ...state, teams, banked, winnerWho: state.winnerWho && partsOf(state.winnerWho).pid === wasPid ? whoOf(pid, partsOf(state.winnerWho).local) : state.winnerWho }
  }
  dirty = true
}

const LOCAL = /^[\w-]{1,24}$/
const cleanRequest = (r: unknown): MatchRequest | null => {
  if (!Array.isArray(r)) return null
  if (r[0] === 'r') return ['r']
  if (r[0] === 'h') return Array.isArray(r[1]) ? ['h', r[1].filter((l): l is string => typeof l === 'string' && LOCAL.test(l)).slice(0, 8)] : null
  if (typeof r[1] !== 'string' || !r[1].length || r[1].length > 80) return null
  if (r[0] === 'u') return ['u', r[1]]
  if (!LOCAL.test(r[1])) return null
  if ((r[0] === 'c' || r[0] === 'p') && isMatchTeam(r[2])) return [r[0], r[1], r[2]]
  if (r[0] === 'b' && typeof r[2] === 'number' && Number.isInteger(r[2]) && r[2] >= 1 && r[2] <= 99) return ['b', r[1], r[2], r[3] === 1 ? 1 : 0]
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
  if (role !== 'owner' || (!dirty && !full) || !boxes.manager) return null
  dirty = false
  return { s: exportMatch(state) }
}
