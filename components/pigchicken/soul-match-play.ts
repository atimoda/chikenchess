// The match of the Pátio in the Parquinho (lib/pigchicken/soul-match.ts has the rules, soul-match-store.ts the match
// and who decides): Usar on a Botão de partida and on a Placa de time, the souls a player banks while she stands on a
// Ninho, the Gaiolas emptied and everyone taken to her base when a match begins (and back when it is over), who
// hurts whom, and the words and sparks of each moment.
import type { ChickenEngine } from "@/lib/chicken/engine"
import { t as tr } from "@/lib/i18n"
import type { Combat, FrameInput } from "@/lib/pigchicken/combat"
import { liveCamera } from "@/lib/pigchicken/live-camera"
import { MATCH_REACH, MATCH_TEAMS, matchPvp, sameTeam, teamOf, type ButtonPrompt, type ElementTeam, type MatchPhase, type MatchRules } from "@/lib/pigchicken/soul-match"
import { matchBankSoul, matchPickTeam, matchUseButton, soulMatchStore, stepSoulMatch } from "@/lib/pigchicken/soul-match-store"
import { soulWorth } from "@/lib/pigchicken/souls"
import { emitFireworkEvent, queueFireworkBurst } from "@/lib/pigchicken/firework-bus"

// what Usar would do on each Botão or Placa a player of this screen stands at now, with that player's key
// (`join`: pick that Placa's team)
export const matchHints = new Map<string, { prompt: ButtonPrompt | "join"; key: string; by: string }>()

const bodyOf = (e: ChickenEngine) => {
  const st = e.getMotionState()
  return { x: st.x + liveCamera.x, y: st.y - liveCamera.y }
}
const at = (b: { x: number; y: number }, box: { x: number; y: number; w: number; h: number }) =>
  b.x >= box.x - MATCH_REACH.side && b.x <= box.x + box.w + MATCH_REACH.side && b.y >= box.y - MATCH_REACH.over && b.y <= box.y + box.h + MATCH_REACH.under

export function bindSoulMatchPlay(combat: Combat, o: {
  engines: () => [string, ChickenEngine][]
  present?: (pid: number) => boolean
  /** a player of this screen goes to a Portal de nascimento of her team, to one of any team ("any": each for
   * herself) or (-1) to one without a team */
  move?: (local: string, team: ElementTeam | "any") => void
}) {
  // s until each player may bank her next soul
  const bankIn = new Map<string, number>()
  let phase: MatchPhase = "idle", round = 0, dt = 0
  let last: MatchRules | null = null
  // the team each player of this screen had a frame ago
  const had = new Map<string, number | undefined>()
  // team mates do not hurt each other, unless the rules say so
  // (another browser's shots carry no player: its first one stands for it)
  const mates = (a: string, b: string) => soulMatchStore.on && !soulMatchStore.rules.friendlyFire && sameTeam(soulMatchStore.state, soulMatchStore.live, a, b)
  combat.setAllies((a, b) => mates(soulMatchStore.who(a), soulMatchStore.who(b)), (local, pid) => mates(soulMatchStore.who(local), `${pid}:p1`))
  return {
    /** whether players hurt each other now, the Pátio's own setting given */
    pvp: (patio: boolean) => (soulMatchStore.on ? matchPvp(soulMatchStore.state, soulMatchStore.live, patio) : patio),
    // once a frame, before the players: the match, and what a match that began or ended does to this screen's players
    step(seconds: number) {
      dt = seconds
      matchHints.clear()
      const engines = o.engines()
      stepSoulMatch(seconds, engines.map(([id]) => id), o.present)
      const s = soulMatchStore.state
      const say = (text: string, color: string) => { for (const [, e] of engines) { const b = bodyOf(e); combat.addText(b.x, b.y - 230, text, color, 26); combat.burst(b.x, b.y - 200, 24, color, 320, 3) } }
      // a match began: empty Gaiolas, everyone at her base
      const base = (team: number) => (s.rules.format === "ffa" ? "any" : (team as ElementTeam))
      if (s.round !== round) {
        if (s.phase !== "idle" && s.round > round) for (const [id] of engines) {
          const team = soulMatchStore.teamOf(id)
          if (team === undefined) continue
          if (s.rules.emptyCages) { combat.use(id); combat.emptyCages() }
          if (s.rules.toBase) o.move?.(id, base(team))
          had.set(id, team)
        }
        combat.use("p1")
        round = s.round
      }
      // who gets a team (or another one) with the match on goes to her base as well
      for (const [id] of engines) {
        const team = soulMatchStore.teamOf(id)
        if (s.phase === "playing" && s.rules.toBase && team !== undefined && had.get(id) !== team) o.move?.(id, base(team))
        had.set(id, team)
      }
      if (s.phase !== phase) {
        if (s.phase === "playing") {
          say(tr("Valendo!"), "#ffd34a")
          emitFireworkEvent("matchStart", "#ffd34a")
        }
        if (s.phase === "over") {
          const w = s.winner, mine = s.winnerWho !== null && soulMatchStore.local(s.winnerWho) !== null
          const winColor = typeof w === "number" ? MATCH_TEAMS[w].color : "#ffd34a"
          if (s.rules.format === "ffa") say(w === "draw" ? tr("Empate!") : mine ? tr("Vitória!") : tr("Fim da partida"), "#ffffff")
          else say(typeof w === "number" ? tr("Time {team} venceu!", { team: tr(MATCH_TEAMS[w].name) }) : tr("Empate!"), typeof w === "number" ? MATCH_TEAMS[w].color : "#ffffff")
          if (w !== "draw" && w !== null) {
            if (s.rules.fireworks.style !== "off" && engines.length) {
              const b = bodyOf(engines[0][1])
              queueFireworkBurst({ x: b.x, y: b.y - 80, config: s.rules.fireworks, accent: winColor, spreadX: 380 })
            }
            emitFireworkEvent("matchWin", winColor)
          }
          // the winners' Piks: each player of the winning team on this screen (each for herself: the one who won)
          if (s.rules.winPiks > 0 && w !== "draw" && w !== null) {
            const ffaWinner = s.rules.format === "ffa" ? (s.winnerWho !== null ? soulMatchStore.local(s.winnerWho) : null) : undefined
            for (const [id] of engines) if (ffaWinner === undefined ? soulMatchStore.teamOf(id) === w : ffaWinner === id) { combat.use(id); combat.grantPiks(s.rules.winPiks) }
            combat.use("p1")
          }
        }
        // the result is gone: back to the lobby
        if (phase === "over" && s.phase === "idle" && last?.toLobby) for (const [id] of engines) o.move?.(id, -1)
        phase = s.phase
      }
      last = s.phase === "idle" ? null : s.rules
    },
    // a player of this screen: her hint at the Botão or the Placa she stands at, Usar there (it is the element's, not
    // Pegar's), and the souls of her Gaiolas into the Ninho she stands on while the match is on
    player(who: string, eng: ChickenEngine, input: FrameInput & { grabHeld?: boolean }, key: string) {
      if (!soulMatchStore.on) return
      const b = bodyOf(eng), { buttons, signs, nests } = soulMatchStore.boxes
      const take = () => { input.grab = false; input.grabReleased = false; if (input.grabHeld !== undefined) input.grabHeld = false }
      const button = buttons.find(c => at(b, c))
      if (button) {
        const prompt = soulMatchStore.buttonPrompt(button.action)
        if (prompt) {
          if (!matchHints.has(button.id)) matchHints.set(button.id, { prompt, key, by: who })
          if (input.grab) matchUseButton(button.id)
          take()
          return
        }
      }
      const sign = signs.find(n => at(b, n) && soulMatchStore.canChoose(who, n.team))
      if (sign) {
        const color = MATCH_TEAMS[sign.team].color
        if (!matchHints.has(sign.id)) matchHints.set(sign.id, { prompt: "join", key, by: who })
        if (input.grab && matchPickTeam(who, sign.team)) { combat.addText(b.x, b.y - 190, tr("Time {team}", { team: tr(MATCH_TEAMS[sign.team].name) }), color, 20); combat.burst(b.x, b.y - 120, 16, color, 240, 3) }
        take()
        return
      }
      // a Ninho she banks in, the match on: a soul every `bankEvery` seconds
      const nest = nests.find(n => at(b, n) && soulMatchStore.banksAt(who, n.team))
      if (!nest) { bankIn.delete(who); return }
      const left = (bankIn.get(who) ?? 0) - dt
      if (left > 0) { bankIn.set(who, left); return }
      combat.use(who)
      const soul = combat.bankSoul()
      combat.use("p1")
      if (!soul) { bankIn.delete(who); return }
      bankIn.set(who, soulMatchStore.state.rules.bankEvery)
      const worth = soulWorth(soul), nx = nest.x + nest.w / 2, ny = nest.y + nest.h * 0.45
      const team = teamOf(soulMatchStore.state, soulMatchStore.who(who)), color = soulMatchStore.state.rules.format === "teams" && team !== undefined ? MATCH_TEAMS[team].color : "#ffffff"
      matchBankSoul(who, worth, soul.species === "gold")
      combat.puff(nx, ny)
      combat.addText(nx, ny - 40, `+${worth}`, color, worth > 1 ? 24 : 18)
      combat.burst(nx, ny, worth > 1 ? 30 : 8, worth > 1 ? soul.color : color, 220, 3)
    },
  }
}
