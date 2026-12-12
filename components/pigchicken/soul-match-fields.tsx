"use client"

// The Editar panels of the Pátio's match (lib/pigchicken/soul-match.ts): every rule of the Gerenciador de partida, what
// a Botão de partida does, and the team of a Placa de time, a Ninho de almas and a Portal de nascimento. Double click
// on a bar: the default.
import { PatioRange } from "@/components/ui/patio-range"
import { StepSelect } from "@/components/ui/step-select"
import {
  LATE_JOINS, MATCH_ACTIONS, MATCH_DEFAULTS, MATCH_FLAG_LABELS, MATCH_FORMATS, MATCH_NUMBER_LABELS, MATCH_PVPS, MATCH_RANGES, MATCH_STARTS, MATCH_TEAMS, TEAM_PICKS, matchClockText,
  type ElementTeam, type MatchAction, type MatchFlag, type MatchNumber, type MatchRules,
} from "@/lib/pigchicken/soul-match"
import { matchAskRestart } from "@/lib/pigchicken/soul-match-store"
import { lobbyRules, type LobbyKit, type MatchKit } from "@/lib/pigchicken/match-kits"
import { FireworkFields } from "./firework-fields"
import { useT } from "@/lib/i18n"

const SELECT = "h-9 rounded-md border border-white/15 bg-[#0b110e] px-2"
const HEAD = "pt-1 text-[11px] uppercase tracking-wide text-[#93a79a]"

export function MatchManagerFields({ rules, onChange, onEnd, onTestFireworks }: { rules: MatchRules; onChange: (rules: MatchRules, step?: string) => void; onEnd?: () => void; onTestFireworks?: () => void }) {
  const t = useT()
  const teams = rules.format === "teams"
  const bar = (k: MatchNumber) => {
    const r = MATCH_RANGES[k], m = MATCH_NUMBER_LABELS[k], v = rules[k]
    // (the bars whose start means something else than zero; the time reads in minutes)
    const text = k === "duration" ? (v === 0 ? t("Sem tempo") : matchClockText(v)) : k === "goal" ? (v === 0 ? t("Sem meta") : String(v))
      : k === "countdown" || k === "bankEvery" || k === "resultTime" ? `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} s` : String(v)
    return <PatioRange key={k} label={t(m.label)} hint={t(m.hint)} min={r.min} max={r.max} step={r.step} value={v} display={text} changed={v !== MATCH_DEFAULTS[k]}
      onEnd={onEnd} onReset={() => onChange({ ...rules, [k]: MATCH_DEFAULTS[k] })} onChange={x => onChange({ ...rules, [k]: x }, `match-${k}`)} />
  }
  const flag = (k: MatchFlag) => (
    <label key={k} className="flex items-center justify-between gap-3" title={t(MATCH_FLAG_LABELS[k].hint)}>
      <span>{t(MATCH_FLAG_LABELS[k].label)}</span>
      <input type="checkbox" checked={rules[k]} onChange={e => onChange({ ...rules, [k]: e.target.checked })} className="h-5 w-5 shrink-0 accent-[var(--primary)]" />
    </label>
  )
  const pick = <K extends "format" | "pick" | "start" | "late" | "pvp">(k: K, label: string, options: Record<MatchRules[K], string>) => (
    <label key={k} className="grid gap-1">
      <span>{label}</span>
      <StepSelect aria-label={label} value={rules[k]} onChange={e => onChange({ ...rules, [k]: e.target.value as MatchRules[K] })} className={SELECT}>
        {(Object.keys(options) as MatchRules[K][]).map(o => <option key={o} value={o}>{t(options[o])}</option>)}
      </StepSelect>
    </label>
  )
  return <div className="grid gap-field">
    <span className={HEAD}>{t("Times")}</span>
    {pick("format", t("Formato da partida"), MATCH_FORMATS)}
    {teams && bar("teamCount")}
    {teams && pick("pick", t("Como os times são escolhidos"), TEAM_PICKS)}
    {teams && rules.pick !== "draw" && flag("balanced")}
    {teams && rules.pick === "choose" && flag("swap")}
    {teams && flag("keepTeams")}
    <span className={HEAD}>{t("Início")}</span>
    {pick("start", t("Começa"), MATCH_STARTS)}
    {bar("need")}
    {rules.start === "button" && flag("ownerOnly")}
    {bar("countdown")}
    {flag("toBase")}
    {flag("emptyCages")}
    <span className={HEAD}>{t("Pontos e fim")}</span>
    {bar("duration")}
    {bar("goal")}
    {bar("bankEvery")}
    {rules.duration > 0 && flag("suddenDeath")}
    {flag("goldEnds")}
    <span className={HEAD}>{t("Depois do fim")}</span>
    {bar("winPiks")}
    <FireworkFields value={rules.fireworks} onChange={(fireworks, step) => onChange({ ...rules, fireworks }, step && `match-${step}`)} onEnd={onEnd} onTest={onTestFireworks} />
    {bar("resultTime")}
    {flag("toLobby")}
    <span className={HEAD}>{t("Jogadores")}</span>
    {pick("late", t("Quem chega com a partida valendo"), LATE_JOINS)}
    {pick("pvp", t("Dano entre jogadores"), MATCH_PVPS)}
    {teams && flag("friendlyFire")}
    <span className={HEAD}>{t("Aparência")}</span>
    {flag("show")}
    <button type="button" onClick={matchAskRestart} title={t("Volta a partida para a espera, com o placar zerado, para testar de novo.")} className="mt-1 h-9 rounded-md border border-white/15 px-3 hover:border-primary">{t("Reiniciar partida")}</button>
  </div>
}

/** what Usar on a Botão de partida does */
export function MatchActionField({ action, onChange }: { action: MatchAction; onChange: (action: MatchAction) => void }) {
  const t = useT()
  return <label className="grid gap-1">
    <span>{t("Ação")}</span>
    <StepSelect aria-label={t("Ação")} value={action} onChange={e => onChange(e.target.value as MatchAction)} className={SELECT}>
      {(Object.keys(MATCH_ACTIONS) as MatchAction[]).map(a => <option key={a} value={a}>{t(MATCH_ACTIONS[a])}</option>)}
    </StepSelect>
  </label>
}

/** the team of a Placa de time, of a Ninho de almas (`free`: or anyone's) or of a Portal de nascimento (`free`: or
 * of who has no team) */
export function TeamField({ team, free, onChange }: { team: ElementTeam; free?: string; onChange: (team: ElementTeam) => void }) {
  const t = useT()
  return <label className="grid gap-1">
    <span>{t("Time")}</span>
    <StepSelect aria-label={t("Time")} value={String(team)} onChange={e => onChange(Number(e.target.value) as ElementTeam)} className={SELECT}>
      {free && <option value="-1">{free}</option>}
      {MATCH_TEAMS.map((m, i) => <option key={i} value={i}>{t(m.name)}</option>)}
    </StepSelect>
  </label>
}

// the palette's cards
export function MatchThumb({ kind }: { kind: "matchmanager" | "matchbutton" | "teamsign" | "soulnest" }) {
  if (kind === "matchmanager") return <span aria-hidden="true" className="relative block h-9 w-9">
    <span className="absolute bottom-0 left-[16px] h-5 w-[4px] bg-[#4a3320]" />
    <span className="absolute left-[6px] top-0 h-[22px] w-[22px] rounded-full border-[3px] border-[#7a5230] bg-[#fff7dc]" />
    <span className="absolute left-[16px] top-[5px] h-[7px] w-[2px] bg-[#2a1c10]" />
  </span>
  if (kind === "matchbutton") return <span aria-hidden="true" className="relative block h-9 w-9">
    <span className="absolute bottom-0 left-[14px] h-4 w-[8px] bg-[#4a3320]" />
    <span className="absolute bottom-[14px] left-[5px] h-[6px] w-[26px] rounded-sm bg-[#2c3530]" />
    <span className="absolute bottom-[19px] left-[9px] h-[9px] w-[18px] rounded-t-full bg-[#5ad66f] shadow-[0_0_6px_#5ad66f]" />
  </span>
  if (kind === "teamsign") return <span aria-hidden="true" className="relative block h-9 w-9">
    <span className="absolute bottom-0 left-[16px] h-5 w-[3px] bg-[#4a3320]" />
    <span className="absolute left-[4px] top-[2px] h-[18px] w-[28px] rounded-[4px] border-2 border-[#4a3320] bg-[#4d9bff]" />
  </span>
  return <span aria-hidden="true" className="relative block h-9 w-9">
    <span className="absolute bottom-0 left-[16px] h-3 w-[4px] bg-[#4a3320]" />
    <span className="absolute bottom-[10px] left-[3px] h-[12px] w-[28px] rounded-b-full bg-[#8a6238]" />
    <span className="absolute bottom-[20px] left-[3px] h-[4px] w-[28px] rounded-full bg-[#5c3f22]" />
    <span className="absolute left-[27px] top-[2px] h-[16px] w-[2px] bg-[#4a3320]" />
    <span className="absolute left-[29px] top-[2px] h-[8px] w-[7px] bg-[#ff5a5a] [clip-path:polygon(0_0,100%_50%,0_100%)]" />
  </span>
}

// a lobby (a closed room: a dot for each team that plays, a white one each for herself; a golden one, the
// Beija-flor-dourado ends the match; a green one, it starts by itself) or a team's base (its portal and its nest)
export function KitThumb({ kit }: { kit: MatchKit }) {
  if (kit.startsWith("base")) {
    const color = MATCH_TEAMS[Number(kit.slice(4))].color
    return <span aria-hidden="true" className="relative block h-9 w-12">
      <span className="absolute bottom-0 left-0 h-[22px] w-[22px] rounded-full border-[3px]" style={{ borderColor: color }} />
      <span className="absolute bottom-0 left-[26px] h-[10px] w-[22px] rounded-b-full bg-[#8a6238]" />
      <span className="absolute bottom-[9px] left-[26px] h-[3px] w-[22px] rounded-full bg-[#5c3f22]" />
      <span className="absolute bottom-[10px] left-[44px] h-[14px] w-[2px] bg-[#4a3320]" />
      <span className="absolute bottom-[17px] left-[37px] h-[7px] w-[7px] [clip-path:polygon(100%_0,0_50%,100%_100%)]" style={{ background: color }} />
    </span>
  }
  const rules = lobbyRules(kit as LobbyKit)
  const dots = rules.format === "ffa" ? ["#ffffff"] : MATCH_TEAMS.slice(0, rules.teamCount).map(m => m.color)
  return <span aria-hidden="true" className="flex h-8 w-12 items-end justify-center gap-[3px] rounded-[3px] border-[3px] border-[#7c8892] bg-[#0b110e] pb-[3px]">
    {dots.map((c, i) => <span key={i} className="h-[7px] w-[7px] rounded-full" style={{ background: c }} />)}
    {rules.goldEnds && <span className="h-[7px] w-[7px] rounded-full bg-[#ffd34a] shadow-[0_0_5px_#ffd34a]" />}
    {rules.start === "auto" && <span className="h-[7px] w-[7px] rounded-full bg-[#5ad66f] shadow-[0_0_5px_#5ad66f]" />}
  </span>
}
