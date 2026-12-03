// The match of souls in the Parquinho (lib/pigchicken/soul-match.ts has the rules, soul-match-store.ts the match and
// who decides): Usar on a Relógio da partida and on a Ninho de almas, the souls a player banks while she stands on her
// team's Ninho, and the words and sparks of each moment.
import type { ChickenEngine } from "@/lib/chicken/engine"
import { t as tr } from "@/lib/i18n"
import type { Combat, FrameInput } from "@/lib/pigchicken/combat"
import { liveCamera } from "@/lib/pigchicken/live-camera"
import { BANK_EVERY, MATCH_REACH, MATCH_TEAMS, canPickTeam, clockPrompt, type ClockPrompt, type MatchPhase } from "@/lib/pigchicken/soul-match"
import { matchBankSoul, matchCanBank, matchPickTeam, matchUseClock, soulMatchStore, stepSoulMatch } from "@/lib/pigchicken/soul-match-store"
import { soulWorth } from "@/lib/pigchicken/souls"

// what Usar would do on each Relógio or Ninho a player of this screen stands at now, with that player's key
// (`join`: pick that Ninho's team)
export const matchHints = new Map<string, { prompt: ClockPrompt | "join"; key: string }>()

const bodyOf = (e: ChickenEngine) => {
  const st = e.getMotionState()
  return { x: st.x + liveCamera.x, y: st.y - liveCamera.y }
}
const at = (b: { x: number; y: number }, box: { x: number; y: number; w: number; h: number }) =>
  b.x >= box.x - MATCH_REACH.side && b.x <= box.x + box.w + MATCH_REACH.side && b.y >= box.y - MATCH_REACH.over && b.y <= box.y + box.h + 6

export function bindSoulMatchPlay(combat: Combat, o: { engines: () => [string, ChickenEngine][]; present?: (pid: number) => boolean }) {
  // s until each player may bank her next soul
  const bankIn = new Map<string, number>()
  let phase: MatchPhase = "idle"
  let dt = 0
  return {
    // once a frame, before the players: the clock, and the words of a match that began or ended
    step(seconds: number) {
      dt = seconds
      matchHints.clear()
      const engines = o.engines()
      stepSoulMatch(seconds, engines.map(([id]) => id), o.present)
      const s = soulMatchStore.state
      if (s.phase !== phase) {
        const box = soulMatchStore.clocks.find(c => c.id === s.clock) ?? soulMatchStore.clocks[0]
        const x = box ? box.x + box.w / 2 : 0, y = box ? box.y - 40 : 0
        if (box && s.phase === "playing") { combat.addText(x, y, tr("Valendo!"), "#ffd34a", 26); combat.burst(x, y, 30, "#ffd34a", 320, 3) }
        if (box && s.phase === "over") {
          const w = s.winner
          combat.addText(x, y, typeof w === "number" ? tr("Time {team} venceu!", { team: tr(MATCH_TEAMS[w].name) }) : tr("Empate!"), typeof w === "number" ? MATCH_TEAMS[w].color : "#ffffff", 26)
          combat.burst(x, y, 40, typeof w === "number" ? MATCH_TEAMS[w].color : "#ffffff", 360, 3)
        }
        phase = s.phase
      }
    },
    // a player of this screen: her hint at the Relógio or the Ninho she stands at, Usar there (it is the element's,
    // not Pegar's), and the souls of her Gaiolas into her team's Ninho while the match is on
    player(who: string, eng: ChickenEngine, input: FrameInput & { grabHeld?: boolean }, key: string) {
      if (!soulMatchStore.on) return
      const b = bodyOf(eng), s = soulMatchStore.state
      const take = () => { input.grab = false; input.grabReleased = false; if (input.grabHeld !== undefined) input.grabHeld = false }
      const clock = soulMatchStore.clocks.find(c => at(b, c))
      if (clock) {
        if (!matchHints.has(clock.id)) matchHints.set(clock.id, { prompt: clockPrompt(s), key })
        if (input.grab) matchUseClock(clock.id)
        take()
        return
      }
      const nest = soulMatchStore.nests.find(n => at(b, n))
      if (!nest) { bankIn.delete(who); return }
      const mine = soulMatchStore.teamOf(who), team = nest.params.team, color = MATCH_TEAMS[team].color
      if (mine !== team && canPickTeam(s, soulMatchStore.who(who))) {
        if (!matchHints.has(nest.id)) matchHints.set(nest.id, { prompt: "join", key })
        if (input.grab && matchPickTeam(who, team)) { combat.addText(b.x, b.y - 190, tr("Time {team}", { team: tr(MATCH_TEAMS[team].name) }), color, 20); combat.burst(b.x, b.y - 120, 16, color, 240, 3) }
        take()
        return
      }
      // her team's Ninho, the match on: a soul every BANK_EVERY seconds
      if (mine !== team || !matchCanBank(who)) { bankIn.delete(who); return }
      const left = (bankIn.get(who) ?? 0) - dt
      if (left > 0) { bankIn.set(who, left); return }
      combat.use(who)
      const soul = combat.bankSoul()
      combat.use("p1")
      if (!soul) { bankIn.delete(who); return }
      bankIn.set(who, BANK_EVERY)
      const worth = soulWorth(soul), nx = nest.x + nest.w / 2, ny = nest.y + nest.h * 0.45
      matchBankSoul(who, worth)
      combat.puff(nx, ny)
      combat.addText(nx, ny - 40, `+${worth}`, color, worth > 1 ? 24 : 18)
      combat.burst(nx, ny, worth > 1 ? 30 : 8, worth > 1 ? soul.color : color, 220, 3)
    },
  }
}
