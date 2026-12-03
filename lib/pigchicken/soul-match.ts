// The match of souls ("Caça às Almas"): teams bank the souls they caught in their nest, against the clock or up to a
// goal. Two elements of the layout (Modo editor → Partida) make it:
// - the Relógio da partida: Usar on it starts the match (after a countdown), ends it and clears it; its params are
//   the rules (how long, how many souls win);
// - the Ninho de almas, one or more for each team: Usar on it before the match picks that team; during the match a
//   player of the team standing on it banks the souls in her Gaiolas, one after the other (each counts as it is
//   worth, lib/pigchicken/souls.ts).
// A Pátio has one match at a time, whatever the number of clocks. Pure: the params, the state and its steps; who
// decides (online: the lobby's owner) is in soul-match-store.ts, the frame in components/pigchicken/soul-match-play.ts
// and the drawing in components/pigchicken/draw/soul-match.ts.
import { msg } from '../i18n'

// ---------- teams ----------

export type MatchTeam = 0 | 1 | 2 | 3
export const MATCH_TEAMS: readonly { name: string; color: string }[] = [
  { name: msg('Azul'), color: '#4d9bff' }, { name: msg('Vermelho'), color: '#ff5a5a' }, { name: msg('Verde'), color: '#5ad66f' }, { name: msg('Amarelo'), color: '#ffd34a' },
]
export const isMatchTeam = (v: unknown): v is MatchTeam => v === 0 || v === 1 || v === 2 || v === 3

// ---------- the elements' params ----------

export type MatchClockParams = {
  duration: number // s the match lasts; 0: no limit
  goal: number // souls banked that win it at once; 0: none
  countdown: number // s between Usar and the start
}
export type MatchNumber = keyof MatchClockParams
export const MATCH_CLOCK_DEFAULTS: MatchClockParams = { duration: 300, goal: 0, countdown: 3 }
export const MATCH_CLOCK_RANGES: Record<MatchNumber, { min: number; max: number; step: number }> = {
  duration: { min: 0, max: 1800, step: 30 }, goal: { min: 0, max: 500, step: 5 }, countdown: { min: 0, max: 10, step: 1 },
}
export const MATCH_CLOCK_LABELS: Record<MatchNumber, { label: string; hint: string }> = {
  duration: { label: msg('Duração da partida'), hint: msg('Quanto tempo a partida dura. No começo da barra: sem limite de tempo.') },
  goal: { label: msg('Almas para vencer'), hint: msg('O time que depositar esta quantidade de almas vence na hora. No começo da barra: sem meta, vence quem tiver mais quando o tempo acabar.') },
  countdown: { label: msg('Contagem para começar'), hint: msg('Quantos segundos entre o Usar no relógio e o começo da partida.') },
}
export const MATCH_CLOCK_KEYS = Object.keys(MATCH_CLOCK_RANGES) as MatchNumber[]
export const defaultMatchClock = (): MatchClockParams => ({ ...MATCH_CLOCK_DEFAULTS })
const snap = (v: number, r: { min: number; max: number; step: number }) => Math.max(r.min, Math.min(r.max, Math.round(v / r.step) * r.step))
/** what comes from storage, the database or another player, cleaned (a missing number: the default) */
export function normalizeMatchClock(raw: unknown): MatchClockParams {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, out = defaultMatchClock()
  for (const k of MATCH_CLOCK_KEYS) { const v = r[k]; if (typeof v === 'number' && Number.isFinite(v)) out[k] = snap(v, MATCH_CLOCK_RANGES[k]) }
  return out
}

export type SoulNestParams = { team: MatchTeam }
export const defaultSoulNest = (): SoulNestParams => ({ team: 0 })
export function normalizeSoulNest(raw: unknown): SoulNestParams {
  const team = (raw as { team?: unknown } | null)?.team
  return { team: isMatchTeam(team) ? team : 0 }
}

// their boxes in the layout (world units)
export const MATCH_CLOCK_BOX = { w: 90, h: 210 } as const
export const SOUL_NEST_BOX = { w: 170, h: 120 } as const
// how near an element a player's body has to be for Usar to be its (px from its sides and over it)
export const MATCH_REACH = { side: 30, over: 60 } as const
// s between two souls a player banks while she stands on her nest
export const BANK_EVERY = 0.2

// ---------- the match ----------

export type MatchPhase = 'idle' | 'countdown' | 'playing' | 'over'
export const MATCH_PHASES: readonly MatchPhase[] = ['idle', 'countdown', 'playing', 'over']
export type MatchWinner = MatchTeam | 'draw' | null
export type MatchState = {
  phase: MatchPhase
  t: number // countdown: s to the start; playing: s played; over: s since it ended
  clock: string | null // the Relógio it was started at
  rules: MatchClockParams // that clock's params when it started
  scores: number[] // the souls each team banked
  teams: Record<string, MatchTeam> // each player's team (who: `${pid}:${local}`, as in the Mesas de chickenchess)
  banked: Record<string, number> // what each player banked in this match
  winner: MatchWinner // over: who won
}
export const idleMatch = (teams: Record<string, MatchTeam> = {}): MatchState =>
  ({ phase: 'idle', t: 0, clock: null, rules: defaultMatchClock(), scores: [0, 0, 0, 0], teams, banked: {}, winner: null })

/** s left to play (null: no limit, or no match on) */
export const matchTimeLeft = (s: MatchState) => (s.phase === 'playing' && s.rules.duration > 0 ? Math.max(0, s.rules.duration - s.t) : null)
/** the team with the most souls (a tie at the top, or nobody banked anything: a draw) */
export function matchWinner(scores: readonly number[]): MatchWinner {
  const top = Math.max(...scores)
  if (top <= 0) return 'draw'
  const first = scores.indexOf(top)
  return scores.indexOf(top, first + 1) >= 0 ? 'draw' : (first as MatchTeam)
}
const finish = (s: MatchState): MatchState => ({ ...s, phase: 'over', t: 0, winner: matchWinner(s.scores) })
const sizes = (teams: Record<string, MatchTeam>) => { const n = [0, 0, 0, 0]; for (const t of Object.values(teams)) n[t]++; return n }
/** the team with the fewest players among the ones that have a nest (the first one of a tie) */
export function smallestTeam(teams: Record<string, MatchTeam>, open: readonly MatchTeam[]): MatchTeam | null {
  const n = sizes(teams)
  let best: MatchTeam | null = null
  for (const t of open) if (best === null || n[t] < n[best]) best = t
  return best
}
/** whether `who` may pick a team now: before the match and after it anyone; once it is on, only who has none */
export const canPickTeam = (s: MatchState, who: string) => s.phase === 'idle' || s.phase === 'over' || s.teams[who] === undefined

/** a player picks a team (Usar on its nest), or is given the smallest one (`team` -1: she had none when the match
 * began). `open`: the teams that have a nest in this Pátio */
export function matchJoin(s: MatchState, who: string, team: MatchTeam | -1, open: readonly MatchTeam[]): MatchState {
  if (team === -1) {
    if (s.teams[who] !== undefined) return s
    const t = smallestTeam(s.teams, open)
    return t === null ? s : { ...s, teams: { ...s.teams, [who]: t } }
  }
  if (!open.includes(team) || s.teams[who] === team || !canPickTeam(s, who)) return s
  return { ...s, teams: { ...s.teams, [who]: team } }
}
/** a player left the Pátio: her team has one less (what she banked stays with it) */
export function matchLeave(s: MatchState, who: string): MatchState {
  if (s.teams[who] === undefined) return s
  const teams = { ...s.teams }
  delete teams[who]
  return { ...s, teams }
}

// what Usar does on a Relógio now
export type ClockPrompt = 'start' | 'cancel' | 'end' | 'clear'
export const CLOCK_PROMPT_LABELS: Record<ClockPrompt, string> = { start: msg('Começar a partida'), cancel: msg('Cancelar a contagem'), end: msg('Encerrar a partida'), clear: msg('Limpar o placar') }
export const clockPrompt = (s: MatchState): ClockPrompt => (s.phase === 'idle' ? 'start' : s.phase === 'countdown' ? 'cancel' : s.phase === 'playing' ? 'end' : 'clear')
/** Usar on a Relógio: it starts the match by that clock's rules, calls the countdown off, ends the match by hand
 * (whoever is ahead wins) or clears the result */
export function matchUse(s: MatchState, clock: string, rules: MatchClockParams): MatchState {
  if (s.phase === 'idle') {
    const fresh = { ...idleMatch(s.teams), clock, rules: { ...rules } }
    return rules.countdown > 0 ? { ...fresh, phase: 'countdown', t: rules.countdown } : { ...fresh, phase: 'playing' }
  }
  if (s.phase === 'countdown') return idleMatch(s.teams)
  if (s.phase === 'playing') return finish(s)
  return idleMatch(s.teams)
}
/** time passes: the countdown ends and the match begins; its time runs out and whoever is ahead wins */
export function matchTick(s: MatchState, dt: number): MatchState {
  if (s.phase === 'idle' || dt <= 0) return s
  if (s.phase === 'countdown') return s.t - dt <= 0 ? { ...s, phase: 'playing', t: 0 } : { ...s, t: s.t - dt }
  if (s.phase === 'over') return { ...s, t: s.t + dt }
  const t = s.t + dt
  return s.rules.duration > 0 && t >= s.rules.duration ? finish({ ...s, t: s.rules.duration }) : { ...s, t }
}
/** whether a soul of `who`'s counts now */
export const canBank = (s: MatchState, who: string) => s.phase === 'playing' && s.teams[who] !== undefined
/** a soul banked in her team's nest: it counts as it is worth, and the goal reached ends the match */
export function matchBank(s: MatchState, who: string, worth: number): MatchState {
  if (!canBank(s, who) || !(worth > 0)) return s
  const team = s.teams[who], scores = s.scores.slice()
  scores[team] += Math.round(worth)
  const next = { ...s, scores, banked: { ...s.banked, [who]: (s.banked[who] ?? 0) + Math.round(worth) } }
  return s.rules.goal > 0 && scores[team] >= s.rules.goal ? finish(next) : next
}
/** mm:ss */
export const matchClockText = (seconds: number) => { const s = Math.max(0, Math.ceil(seconds)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

// ---------- over the network ----------

// [phase, t, clock, rules, scores, teams, banked, winner (-1: a draw, null: none yet)]
export type NetMatch = [number, number, string | null, MatchClockParams, number[], [string, number][], [string, number][], number | null]
export const exportMatch = (s: MatchState): NetMatch =>
  [MATCH_PHASES.indexOf(s.phase), Math.round(s.t * 10) / 10, s.clock, s.rules, s.scores, Object.entries(s.teams), Object.entries(s.banked), s.winner === 'draw' ? -1 : s.winner]
const WHO = /^-?\d{1,9}:[\w-]{1,24}$/
const count = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(99_999, Math.round(v))) : 0)
/** a match as another browser said it (null: not one) */
export function importMatch(raw: unknown): MatchState | null {
  if (!Array.isArray(raw)) return null
  const phase = MATCH_PHASES[raw[0] as number]
  if (!phase || typeof raw[1] !== 'number' || !Number.isFinite(raw[1]) || !Array.isArray(raw[4]) || !Array.isArray(raw[5]) || !Array.isArray(raw[6])) return null
  const teams: Record<string, MatchTeam> = {}, banked: Record<string, number> = {}
  for (const e of raw[5].slice(0, 64)) if (Array.isArray(e) && typeof e[0] === 'string' && WHO.test(e[0]) && isMatchTeam(e[1])) teams[e[0]] = e[1]
  for (const e of raw[6].slice(0, 64)) if (Array.isArray(e) && typeof e[0] === 'string' && WHO.test(e[0])) banked[e[0]] = count(e[1])
  const w = raw[7]
  return {
    phase, t: Math.max(0, Math.min(36_000, raw[1])), clock: typeof raw[2] === 'string' && raw[2].length <= 80 ? raw[2] : null, rules: normalizeMatchClock(raw[3]),
    scores: [0, 1, 2, 3].map(i => count((raw[4] as unknown[])[i])), teams, banked, winner: phase !== 'over' ? null : isMatchTeam(w) ? w : 'draw',
  }
}
