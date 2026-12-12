// The match of the Pátio ("Caça às Almas" and whatever else is built with it): players, in teams or each for herself,
// bank the souls they caught in a nest, against the clock or up to a goal. Elements of the layout (Modo editor →
// Partida) make it:
// - the Gerenciador de partida, one in a Pátio: its params are all the rules (how the teams are made, how the match
//   starts, how it ends and what comes next); in the game it is a totem with the clock and the score;
// - the Botão de partida: Usar on it starts or ends the match;
// - the Placa de time: Usar on it picks that team (when the players choose their teams);
// - the Ninho de almas, of a team or of anyone: a player standing on it banks the souls in her Gaiolas, one after the
//   other (each counts as it is worth, lib/pigchicken/souls.ts);
// - the Portal de nascimento (lib/pigchicken/spawn-portals.ts) with a team: where that team is born.
// Pure: the params, the state and its steps; who decides (online: the lobby's owner) is in soul-match-store.ts, the
// frame in components/pigchicken/soul-match-play.ts and the drawing in components/pigchicken/draw/soul-match.ts.
import { msg } from '../i18n'
import { PIKS_REWARD } from './piks'
import { FIREWORK_PRESETS, normalizeFireworkConfig, type FireworkConfig } from './fireworks'

// ---------- teams ----------

export type MatchTeam = 0 | 1 | 2 | 3
export const MATCH_TEAMS: readonly { name: string; color: string }[] = [
  { name: msg('Azul'), color: '#4d9bff' }, { name: msg('Vermelho'), color: '#ff5a5a' }, { name: msg('Verde'), color: '#5ad66f' }, { name: msg('Amarelo'), color: '#ffd34a' },
]
export const isMatchTeam = (v: unknown): v is MatchTeam => v === 0 || v === 1 || v === 2 || v === 3
// the team of an element: one of the four, or -1 (a Ninho of anyone; a Portal de nascimento of who has no team)
export type ElementTeam = MatchTeam | -1
export const normalizeElementTeam = (raw: unknown, fallback: ElementTeam): ElementTeam => (isMatchTeam(raw) || raw === -1 ? raw : fallback)

// ---------- the rules (the Gerenciador's params) ----------

export type MatchFormat = 'teams' | 'ffa'
export type TeamPick = 'choose' | 'portal' | 'draw'
export type MatchStart = 'auto' | 'button'
export type LateJoin = 'join' | 'wait'
export type MatchPvp = 'patio' | 'match'
export type MatchRules = {
  // teams
  format: MatchFormat // teams, or each player for herself
  teamCount: number // 2 to 4
  pick: TeamPick // each player chooses (Placa de time), by the Portal de nascimento she was born at, or drawn
  balanced: boolean // a team takes nobody that would leave it 2 over the smallest
  swap: boolean // changing teams while the match is on
  keepTeams: boolean // the teams stay for the next match
  // start
  start: MatchStart // by itself once there are players enough, or by a Botão de partida
  need: number // players with a team it takes
  ownerOnly: boolean // only the lobby's owner uses the button
  countdown: number // s between the start and the match
  toBase: boolean // the match begins with each player at her team's Portal de nascimento
  emptyCages: boolean // and with empty Gaiolas
  // points and end
  duration: number // s the match lasts; 0: no limit
  goal: number // points that win it at once; 0: none
  bankEvery: number // s a soul takes to be banked
  suddenDeath: boolean // a tie when the time is up: the next soul wins
  goldEnds: boolean // a Beija-flor-dourado banked ends the match
  // after it
  winPiks: number // Piks each player of the winning team gets (each for herself: the winner); 0: none
  resultTime: number // s the result stays
  toLobby: boolean // then everyone goes back to a portal without a team
  // players
  late: LateJoin // who arrives with the match on plays, or waits for the next
  pvp: MatchPvp // damage between players: as the Pátio says, or only while the match is on
  friendlyFire: boolean // damage between players of the same team
  // look
  show: boolean // the totem in the game
  // fireworks launched when a match is won (lib/pigchicken/fireworks.ts)
  fireworks: FireworkConfig
}
export type MatchNumber = 'teamCount' | 'need' | 'countdown' | 'duration' | 'goal' | 'bankEvery' | 'winPiks' | 'resultTime'
export type MatchFlag = 'balanced' | 'swap' | 'keepTeams' | 'ownerOnly' | 'toBase' | 'emptyCages' | 'suddenDeath' | 'goldEnds' | 'toLobby' | 'friendlyFire' | 'show'
export const MATCH_DEFAULTS: MatchRules = {
  format: 'teams', teamCount: 2, pick: 'draw', balanced: true, swap: false, keepTeams: true,
  start: 'button', need: 2, ownerOnly: false, countdown: 3, toBase: true, emptyCages: true,
  duration: 300, goal: 0, bankEvery: 0.2, suddenDeath: false, goldEnds: false,
  winPiks: PIKS_REWARD.matchWin, resultTime: 10, toLobby: false,
  late: 'join', pvp: 'patio', friendlyFire: false, show: true,
  fireworks: FIREWORK_PRESETS.match(),
}
export const MATCH_RANGES: Record<MatchNumber, { min: number; max: number; step: number }> = {
  teamCount: { min: 2, max: 4, step: 1 }, need: { min: 1, max: 16, step: 1 }, countdown: { min: 0, max: 10, step: 1 }, duration: { min: 0, max: 1800, step: 30 },
  goal: { min: 0, max: 500, step: 5 }, bankEvery: { min: 0.05, max: 2, step: 0.05 }, winPiks: { min: 0, max: 2000, step: 50 }, resultTime: { min: 3, max: 60, step: 1 },
}
export const MATCH_NUMBER_LABELS: Record<MatchNumber, { label: string; hint: string }> = {
  teamCount: { label: msg('Número de times'), hint: msg('Quantos times a partida tem.') },
  need: { label: msg('Jogadores com time necessários'), hint: msg('Quantos jogadores com time a partida precisa para começar. Com 1, começa com o primeiro que entrar.') },
  countdown: { label: msg('Contagem regressiva'), hint: msg('Quantos segundos entre o início e a partida valendo.') },
  duration: { label: msg('Duração'), hint: msg('Quanto tempo a partida dura. No começo da barra: sem tempo.') },
  goal: { label: msg('Meta de pontos'), hint: msg('Quem chegar a estes pontos vence na hora. No começo da barra: sem meta.') },
  bankEvery: { label: msg('Tempo para depositar cada alma'), hint: msg('Quanto tempo cada alma leva para sair da Gaiola e virar ponto, com o jogador parado no Ninho.') },
  winPiks: { label: msg('Piks para quem vence'), hint: msg('Quantos Piks cada jogador do time vencedor ganha no fim da partida. Em cada um por si, só quem venceu. Zero: nenhum.') },
  resultTime: { label: msg('Tempo do resultado'), hint: msg('Quanto tempo o resultado fica na tela antes de a partida voltar para a espera.') },
}
export const MATCH_FLAG_LABELS: Record<MatchFlag, { label: string; hint: string }> = {
  balanced: { label: msg('Manter times equilibrados'), hint: msg('Um time não aceita ninguém se ficaria 2 jogadores acima do menor.') },
  swap: { label: msg('Trocar de time com a partida valendo'), hint: msg('Desligado, só se troca de time na espera.') },
  keepTeams: { label: msg('Manter os times na próxima partida'), hint: msg('Desligado, todos ficam sem time no fim e ganham um de novo.') },
  ownerOnly: { label: msg('Só o dono do lobby usa o botão'), hint: msg('Offline e em tela dividida, qualquer jogador conta como dono.') },
  toBase: { label: msg('Levar cada um ao portal do seu time'), hint: msg('A partida começa com cada jogador no Portal de nascimento do time dele (em cada um por si: num portal de qualquer time).') },
  emptyCages: { label: msg('Gaiolas começam vazias'), hint: msg('As almas que já estavam nas Gaiolas somem quando a partida começa.') },
  suddenDeath: { label: msg('Morte súbita no empate'), hint: msg('Com empate no fim do tempo, a partida continua e a próxima alma depositada decide.') },
  goldEnds: { label: msg('Beija-flor-dourado depositado encerra a partida'), hint: msg('Quando alguém deposita um Beija-flor-dourado, ele conta os pontos dele e a partida termina.') },
  toLobby: { label: msg('Levar todos de volta ao portal sem time'), hint: msg('Depois do resultado, todos voltam ao Portal de entrada ou a um Portal de nascimento sem time.') },
  friendlyFire: { label: msg('Dano entre colegas de time'), hint: msg('Desligado, quem é do mesmo time não se machuca.') },
  show: { label: msg('Mostrar o totem no jogo'), hint: msg('Desligado, o Gerenciador só aparece no Modo editor.') },
}
export const MATCH_FORMATS: Record<MatchFormat, string> = { teams: msg('Times'), ffa: msg('Cada um por si') }
export const TEAM_PICKS: Record<TeamPick, string> = { choose: msg('Cada jogador escolhe'), portal: msg('Pelo portal de nascimento'), draw: msg('Sorteio equilibrado') }
export const MATCH_STARTS: Record<MatchStart, string> = { auto: msg('Sozinha'), button: msg('Por botão') }
export const LATE_JOINS: Record<LateJoin, string> = { join: msg('Entra na partida'), wait: msg('Espera a próxima') }
export const MATCH_PVPS: Record<MatchPvp, string> = { patio: msg('Segue o Pátio'), match: msg('Só com a partida valendo') }
const MATCH_NUMBERS = Object.keys(MATCH_RANGES) as MatchNumber[]
const MATCH_FLAGS = Object.keys(MATCH_FLAG_LABELS) as MatchFlag[]
export const defaultMatchRules = (): MatchRules => ({ ...MATCH_DEFAULTS, fireworks: FIREWORK_PRESETS.match() })
const snap = (v: number, r: { min: number; max: number; step: number }) => Math.max(r.min, Math.min(r.max, Math.round(Math.round(v / r.step) * r.step * 100) / 100))
const oneOf = <T extends string>(v: unknown, all: Record<T, string>, fallback: T): T => (typeof v === 'string' && v in all ? (v as T) : fallback)
/** what comes from storage, the database or another player, cleaned (a missing field: the default) */
export function normalizeMatchRules(raw: unknown): MatchRules {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, out = defaultMatchRules()
  for (const k of MATCH_NUMBERS) { const v = r[k]; if (typeof v === 'number' && Number.isFinite(v)) out[k] = snap(v, MATCH_RANGES[k]) }
  for (const k of MATCH_FLAGS) if (typeof r[k] === 'boolean') out[k] = r[k] as boolean
  out.format = oneOf(r.format, MATCH_FORMATS, out.format)
  out.pick = oneOf(r.pick, TEAM_PICKS, out.pick)
  out.start = oneOf(r.start, MATCH_STARTS, out.start)
  out.late = oneOf(r.late, LATE_JOINS, out.late)
  out.pvp = oneOf(r.pvp, MATCH_PVPS, out.pvp)
  out.fireworks = normalizeFireworkConfig(r.fireworks, FIREWORK_PRESETS.match())
  return out
}

// what a Botão de partida does
export type MatchAction = 'start' | 'end' | 'both'
export const MATCH_ACTIONS: Record<MatchAction, string> = { start: msg('Iniciar'), end: msg('Encerrar'), both: msg('Iniciar e encerrar') }
export const normalizeMatchAction = (raw: unknown): MatchAction => oneOf(raw, MATCH_ACTIONS, 'start')

// the elements' boxes in the layout (world units)
export const MATCH_MANAGER_BOX = { w: 90, h: 210 } as const
export const MATCH_BUTTON_BOX = { w: 70, h: 90 } as const
export const TEAM_SIGN_BOX = { w: 80, h: 150 } as const
export const SOUL_NEST_BOX = { w: 170, h: 120 } as const
// how near an element a player's body has to be for Usar to be its (px from its sides, over it and under its foot:
// one standing on a shelf is still at hand from the floor)
export const MATCH_REACH = { side: 30, over: 60, under: 70 } as const

// ---------- the match ----------

export type MatchPhase = 'idle' | 'countdown' | 'playing' | 'over'
export const MATCH_PHASES: readonly MatchPhase[] = ['idle', 'countdown', 'playing', 'over']
export type MatchWinner = MatchTeam | 'draw' | null
export type MatchState = {
  phase: MatchPhase
  t: number // countdown: s to the start; playing: s played; over: s since it ended
  round: number // how many matches began here (a new one: the Gaiolas are emptied, everyone goes to her base)
  rules: MatchRules // the rules it began with
  scores: number[] // the points of each team
  // everyone in the Pátio (who: `${pid}:${local}`, as in the Mesas de chickenchess): her team, or -1 while she has none.
  // Each for herself: everyone who plays is of team 0
  teams: Record<string, ElementTeam>
  banked: Record<string, number> // what each player banked in this match
  winner: MatchWinner // over: the team that won
  winnerWho: string | null // over, each for herself: who won
  sudden: boolean // the time is up on a tie: the next soul wins
}
export const idleMatch = (teams: Record<string, ElementTeam> = {}, round = 0): MatchState =>
  ({ phase: 'idle', t: 0, round, rules: defaultMatchRules(), scores: [0, 0, 0, 0], teams, banked: {}, winner: null, winnerWho: null, sudden: false })

/** the rules that count now: the Gerenciador's while nothing is on, the ones the match began with after that */
export const rulesNow = (s: MatchState, live: MatchRules) => (s.phase === 'idle' ? live : s.rules)
/** the teams a match of these rules has */
export const openTeams = (rules: MatchRules): MatchTeam[] => (rules.format === 'ffa' ? [0] : ([0, 1, 2, 3] as MatchTeam[]).slice(0, rules.teamCount))
/** the team of a player (undefined: none, or she is not here) */
export const teamOf = (s: MatchState, who: string): MatchTeam | undefined => { const t = s.teams[who]; return t === undefined || t === -1 ? undefined : t }
/** how many players have a team */
export const matchCount = (s: MatchState) => Object.values(s.teams).filter(t => t !== -1).length
/** whether two players are of the same team (never when each plays for herself) */
export const sameTeam = (s: MatchState, rules: MatchRules, a: string, b: string) => { const t = teamOf(s, a); return rulesNow(s, rules).format === 'teams' && t !== undefined && t === teamOf(s, b) }
/** s left to play (null: no limit, sudden death, or no match on) */
export const matchTimeLeft = (s: MatchState) => (s.phase === 'playing' && s.rules.duration > 0 && !s.sudden ? Math.max(0, s.rules.duration - s.t) : null)
/** whether players hurt each other now, the Pátio's own setting given */
export const matchPvp = (s: MatchState, rules: MatchRules, patio: boolean) => (rulesNow(s, rules).pvp === 'match' ? s.phase === 'playing' : patio)

const sizes = (teams: Record<string, ElementTeam>, but?: string) => { const n = [0, 0, 0, 0]; for (const [who, t] of Object.entries(teams)) if (t !== -1 && who !== but) n[t]++; return n }
/** the smallest team of a match of these rules, `but` not counted (a tie: one of them, by `rand`) */
export function smallestTeam(s: MatchState, rules: MatchRules, rand: () => number = Math.random, but?: string): MatchTeam {
  const open = openTeams(rules), n = sizes(s.teams, but), least = Math.min(...open.map(t => n[t])), tied = open.filter(t => n[t] === least)
  return tied[Math.min(tied.length - 1, Math.floor(rand() * tied.length))]
}
/** whether a team has room for `who` (balanced teams: it would not be left 2 over the smallest of the others) */
export function teamHasRoom(s: MatchState, rules: MatchRules, who: string, team: MatchTeam): boolean {
  if (!rules.balanced) return true
  const n = sizes(s.teams, who), others = openTeams(rules).filter(t => t !== team)
  return !others.length || n[team] + 1 - Math.min(...others.map(t => n[t])) < 2
}
/** the teams whose Portal de nascimento a player without a team may be born at (teams by portal): all of them, or
 * with balanced teams only the smallest ones */
export function portalTeams(s: MatchState, rules: MatchRules, who: string): MatchTeam[] {
  const open = openTeams(rules)
  if (!rules.balanced) return open
  const n = sizes(s.teams, who), least = Math.min(...open.map(t => n[t]))
  return open.filter(t => n[t] === least)
}
const put = (s: MatchState, who: string, team: ElementTeam): MatchState => ({ ...s, teams: { ...s.teams, [who]: team } })

/** a player is in the Pátio (she has no team yet) */
export const matchHello = (s: MatchState, who: string): MatchState => (s.teams[who] === undefined ? put(s, who, -1) : s)
/** a player left the Pátio: her team has one less (what she banked stays with it) */
export function matchLeave(s: MatchState, who: string): MatchState {
  if (s.teams[who] === undefined) return s
  const teams = { ...s.teams }
  delete teams[who]
  return { ...s, teams }
}
/** whether Usar on a Placa de time of `team` gives it to `who` now (`live`: the Gerenciador's rules) */
export function canChooseTeam(s: MatchState, live: MatchRules, who: string, team: MatchTeam): boolean {
  const rules = rulesNow(s, live), mine = teamOf(s, who)
  if (rules.format !== 'teams' || rules.pick !== 'choose' || team >= rules.teamCount || mine === team) return false
  if (s.phase === 'playing' && !(mine === undefined ? rules.late === 'join' : rules.swap)) return false
  return teamHasRoom(s, rules, who, team)
}
/** Usar on a Placa de time */
export const matchChoose = (s: MatchState, live: MatchRules, who: string, team: MatchTeam): MatchState => (canChooseTeam(s, live, who, team) ? put(s, who, team) : s)
/** a player without a team was born at a Portal de nascimento of `team` (teams by portal) */
export function matchPortal(s: MatchState, live: MatchRules, who: string, team: MatchTeam): MatchState {
  const rules = rulesNow(s, live)
  if (rules.format !== 'teams' || rules.pick !== 'portal' || team >= rules.teamCount || teamOf(s, who) !== undefined) return s
  if (s.phase === 'playing' && rules.late !== 'join') return s
  return put(s, who, team)
}
// everyone without a team gets the smallest one
function drawAll(s: MatchState, rules: MatchRules, rand: () => number): MatchState {
  let out = s
  for (const who of Object.keys(s.teams)) if (out.teams[who] === -1) out = put(out, who, rules.format === 'ffa' ? 0 : smallestTeam(out, rules, rand))
  return out
}
// a team nobody may be of any more (fewer teams than before, or each for herself now) is left
function fit(s: MatchState, rules: MatchRules): MatchState {
  const top = rules.format === 'ffa' ? 1 : rules.teamCount
  if (!Object.values(s.teams).some(t => t >= top)) return s
  const teams: Record<string, ElementTeam> = {}
  for (const [who, t] of Object.entries(s.teams)) teams[who] = t >= top ? -1 : t
  return { ...s, teams }
}
/** the players without a team that these rules give one by themselves get it: each for herself and drawn teams,
 * anyone, save who arrived with the match on and waits for the next */
export function matchSettle(s: MatchState, live: MatchRules, rand: () => number = Math.random): MatchState {
  const rules = rulesNow(s, live), fitted = fit(s, rules)
  if (rules.format !== 'ffa' && rules.pick !== 'draw') return fitted
  if (fitted.phase === 'playing' && rules.late !== 'join') return fitted
  return drawAll(fitted, rules, rand)
}

const winnerOf = (scores: readonly number[], n: number): MatchWinner => {
  const mine = scores.slice(0, n), best = Math.max(...mine)
  if (best <= 0) return 'draw'
  const first = mine.indexOf(best)
  return mine.indexOf(best, first + 1) >= 0 ? 'draw' : (first as MatchTeam)
}
const bestWho = (banked: Record<string, number>): string | null => {
  let best: string | null = null, tie = false
  for (const [who, n] of Object.entries(banked)) {
    if (n <= 0) continue
    if (best === null || n > banked[best]) { best = who; tie = false } else if (n === banked[best]) tie = true
  }
  return tie ? null : best
}
/** whether nobody is ahead now */
export const matchTied = (s: MatchState) => (s.rules.format === 'ffa' ? bestWho(s.banked) === null : winnerOf(s.scores, s.rules.teamCount) === 'draw')
function finish(s: MatchState): MatchState {
  if (s.rules.format === 'ffa') { const who = bestWho(s.banked); return { ...s, phase: 'over', t: 0, sudden: false, winner: who === null ? 'draw' : 0, winnerWho: who } }
  return { ...s, phase: 'over', t: 0, sudden: false, winner: winnerOf(s.scores, s.rules.teamCount), winnerWho: null }
}
// a match begins by these rules: everyone here gets a team, the score is cleared, the countdown (if any) starts
function begin(s: MatchState, rules: MatchRules, rand: () => number): MatchState {
  const fresh = drawAll(fit({ ...idleMatch(s.teams, s.round + 1), rules: { ...rules } }, rules), rules, rand)
  return rules.countdown > 0 ? { ...fresh, phase: 'countdown', t: rules.countdown } : { ...fresh, phase: 'playing' }
}
// back to the wait: the teams stay, or everyone is left without one
function rest(s: MatchState): MatchState {
  const teams: Record<string, ElementTeam> = {}
  for (const [who, t] of Object.entries(s.teams)) teams[who] = s.rules.keepTeams ? t : -1
  return idleMatch(teams, s.round)
}

// what Usar on a Botão de partida would do now (null: nothing)
export type ButtonPrompt = 'start' | 'cancel' | 'end' | 'clear'
export const BUTTON_PROMPT_LABELS: Record<ButtonPrompt, string> = { start: msg('Começar a partida'), cancel: msg('Cancelar a contagem'), end: msg('Encerrar a partida'), clear: msg('Fechar o resultado') }
export function buttonPrompt(s: MatchState, live: MatchRules, action: MatchAction): ButtonPrompt | null {
  const starts = action !== 'end', ends = action !== 'start'
  if (s.phase === 'idle') return starts && live.start === 'button' && matchCount(matchSettle(s, live, () => 0)) >= live.need ? 'start' : null
  if (s.phase === 'countdown') return s.rules.start === 'button' ? 'cancel' : null
  if (s.phase === 'playing') return ends ? 'end' : null
  return 'clear'
}
/** Usar on a Botão de partida: it starts the match by the Gerenciador's rules, calls the countdown off, ends the match
 * by hand (whoever is ahead wins) or closes the result */
export function matchPress(s: MatchState, live: MatchRules, action: MatchAction, rand: () => number = Math.random): MatchState {
  const what = buttonPrompt(s, live, action)
  if (what === 'start') return begin(matchSettle(s, live, rand), live, rand)
  if (what === 'cancel') return idleMatch(s.teams, s.round)
  if (what === 'end') return finish(s)
  if (what === 'clear') return rest(s)
  return s
}
/** the match again from the wait, whatever was on (the Editar's "Reiniciar partida") */
export const matchRestart = (s: MatchState): MatchState => idleMatch(s.teams, s.round)
/** a frame of whoever decides: the players these rules give a team get it, a match that starts by itself begins once
 * there are players enough, the countdown ends, the time runs out and the result goes away */
export function matchStep(s: MatchState, dt: number, live: MatchRules, rand: () => number = Math.random): MatchState {
  const settled = matchSettle(s, live, rand)
  if (settled.phase === 'idle') return live.start === 'auto' && matchCount(settled) >= live.need ? begin(settled, live, rand) : settled
  if (dt <= 0) return settled
  if (settled.phase === 'countdown') {
    if (settled.rules.start === 'auto' && matchCount(settled) < settled.rules.need) return idleMatch(settled.teams, settled.round)
    // (who came during the countdown plays too)
    return settled.t - dt <= 0 ? { ...drawAll(settled, settled.rules, rand), phase: 'playing', t: 0 } : { ...settled, t: settled.t - dt }
  }
  if (settled.phase === 'over') return settled.t + dt >= settled.rules.resultTime ? rest(settled) : { ...settled, t: settled.t + dt }
  const t = settled.t + dt, { duration } = settled.rules
  if (settled.sudden || duration <= 0 || t < duration) return { ...settled, t }
  const ended = { ...settled, t: duration }
  return ended.rules.suddenDeath && matchTied(ended) ? { ...ended, sudden: true } : finish(ended)
}
/** a frame of who only shows the match of another browser: its time runs on between two messages */
export function matchDrift(s: MatchState, dt: number): MatchState {
  if (s.phase === 'idle' || dt <= 0) return s
  if (s.phase === 'countdown') return { ...s, t: Math.max(0, s.t - dt) }
  return { ...s, t: s.phase === 'playing' && s.rules.duration > 0 ? Math.min(s.rules.duration, s.t + dt) : s.t + dt }
}
/** whether a soul of `who`'s counts now */
export const canBank = (s: MatchState, who: string) => s.phase === 'playing' && teamOf(s, who) !== undefined
/** whether `who` banks in a Ninho of `team` (hers, or anyone's) */
export const banksAt = (s: MatchState, who: string, team: ElementTeam) => canBank(s, who) && (team === -1 || s.rules.format === 'ffa' || team === teamOf(s, who))
/** a soul banked: it counts as it is worth. The goal reached, a tie broken in sudden death or (when the rules say
 * so) a Beija-flor-dourado ends the match */
export function matchBank(s: MatchState, who: string, worth: number, gold = false): MatchState {
  const team = teamOf(s, who)
  if (s.phase !== 'playing' || team === undefined || !(worth > 0)) return s
  const n = Math.round(worth), scores = s.scores.slice()
  scores[team] += n
  const mine = (s.banked[who] ?? 0) + n, next = { ...s, scores, banked: { ...s.banked, [who]: mine } }
  const { goal, format, goldEnds } = s.rules
  if ((gold && goldEnds) || (goal > 0 && (format === 'ffa' ? mine : scores[team]) >= goal) || (s.sudden && !matchTied(next))) return finish(next)
  return next
}
/** mm:ss */
export const matchClockText = (seconds: number) => { const s = Math.max(0, Math.ceil(seconds)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }
/** the players of a match by what they banked, the best first */
export const matchRanking = (s: MatchState): [string, number][] => Object.entries(s.banked).sort((a, b) => b[1] - a[1])

// ---------- over the network ----------

// [phase, t, round, rules, scores, teams, banked, winner (-1: a draw, null: none yet), winnerWho, sudden]
export type NetMatch = [number, number, number, MatchRules, number[], [string, number][], [string, number][], number | null, string | null, 0 | 1]
export const exportMatch = (s: MatchState): NetMatch =>
  [MATCH_PHASES.indexOf(s.phase), Math.round(s.t * 10) / 10, s.round, s.rules, s.scores, Object.entries(s.teams), Object.entries(s.banked), s.winner === 'draw' ? -1 : s.winner, s.winnerWho, s.sudden ? 1 : 0]
const WHO = /^-?\d{1,9}:[\w-]{1,24}$/
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(99_999, Math.round(v))) : 0)
/** a match as another browser said it (null: not one) */
export function importMatch(raw: unknown): MatchState | null {
  if (!Array.isArray(raw)) return null
  const phase = MATCH_PHASES[raw[0] as number]
  if (!phase || typeof raw[1] !== 'number' || !Number.isFinite(raw[1]) || !Array.isArray(raw[4]) || !Array.isArray(raw[5]) || !Array.isArray(raw[6])) return null
  const teams: Record<string, ElementTeam> = {}, banked: Record<string, number> = {}
  for (const e of raw[5].slice(0, 64)) if (Array.isArray(e) && typeof e[0] === 'string' && WHO.test(e[0]) && (isMatchTeam(e[1]) || e[1] === -1)) teams[e[0]] = e[1]
  for (const e of raw[6].slice(0, 64)) if (Array.isArray(e) && typeof e[0] === 'string' && WHO.test(e[0])) banked[e[0]] = count(e[1])
  const w = raw[7], who = raw[8]
  return {
    phase, t: Math.max(0, Math.min(36_000, raw[1])), round: count(raw[2]), rules: normalizeMatchRules(raw[3]),
    scores: [0, 1, 2, 3].map(i => count((raw[4] as unknown[])[i])), teams, banked,
    winner: phase !== 'over' ? null : isMatchTeam(w) ? w : 'draw', winnerWho: phase === 'over' && typeof who === 'string' && WHO.test(who) ? who : null, sudden: raw[9] === 1,
  }
}
