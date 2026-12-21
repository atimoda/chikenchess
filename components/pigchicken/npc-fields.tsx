"use client"

// The Editar panel of an NPC (lib/pigchicken/npc.ts): its name, look, the way it faces, its routine round its spot, its
// level and its own AI. The AI's numbers start as the bots' in use for its level (the Bots editor); one changed here
// turns amber and counts only for this NPC (its reset takes it back to the bots').
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { useT } from "@/lib/i18n"
import { PatioRange } from "@/components/ui/patio-range"
import { StepSelect } from "@/components/ui/step-select"
import { botField, type BotNum } from "@/components/pigchicken/bots-panel"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { BOT_FOLLOW_META, BOT_LEVEL_KEYS, BOT_LEVEL_META, type BotParams } from "@/lib/chicken/bot-brain"
import { botParams, subscribeBotParams } from "@/lib/chicken/bot-params"
import { NPC_NAME_MAX, NPC_RADIUS, NPC_ROUTINES, NPC_ROUTINE_LABELS, npcBotParams, npcLevelKey, type NpcAi, type NpcParams, type NpcRoutine } from "@/lib/pigchicken/npc"

const FIELD = "h-9 rounded-md border border-white/15 bg-[#0b110e] px-2"
// what an NPC's AI shows: how it moves (it carries no item and has no owner on a toy)
const LEVEL_FIELDS = BOT_LEVEL_META[0].fields.filter(m => m.key !== "seek")
const FOLLOW_FIELDS = BOT_FOLLOW_META.filter(m => m.key !== "rideDelay" && m.key !== "rideLeave" && m.key !== "lostDist" && m.key !== "lostTime")
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export function NpcFields({ npc, onChange, onEnd }: { npc: NpcParams; onChange: (npc: NpcParams, step?: string) => void; onEnd?: () => void }) {
  const t = useT()
  const [bots, setBots] = useState<BotParams>(botParams)
  useEffect(() => { setBots(botParams()); return subscribeBotParams(setBots) }, [])
  const key = npcLevelKey(npc)
  const own = npcBotParams({ ...npc, routine: "wander" }, bots)
  // one field of its AI: kept on it only while it differs from the bots'
  const setAi = (part: keyof NpcAi, k: string, v: BotNum, base: BotNum) => {
    const next = { ...(npc.ai[part] ?? {}) }
    if (same(v, base)) delete next[k]
    else next[k] = (Array.isArray(v) ? [v[0], v[1]] : v) as number | [number, number]
    const ai: NpcAi = { ...npc.ai }
    if (Object.keys(next).length) ai[part] = next
    else delete ai[part]
    onChange({ ...npc, ai }, `npc-${part}-${k}`)
  }
  const L = own.levels[key] as unknown as Record<string, BotNum>, BL = bots.levels[key] as unknown as Record<string, BotNum>
  const F = own.follow as unknown as Record<string, BotNum>, BF = bots.follow as unknown as Record<string, BotNum>
  return <div className="grid gap-field">
    <label className="grid gap-1">
      <span>{t("Nome")}</span>
      <input aria-label={t("Nome do NPC")} maxLength={NPC_NAME_MAX} value={npc.name} onChange={e => onChange({ ...npc, name: e.target.value }, "npc-name")} className={FIELD} />
    </label>
    <div className="grid grid-cols-2 gap-2">
      <label className="grid gap-1">
        <span>{t("Raça")}</span>
        <StepSelect aria-label={t("Raça")} value={npc.breed} onChange={e => onChange({ ...npc, breed: e.target.value })} className={FIELD}>
          {LOOK_ART.BREEDS.map(b => <option key={b.id} value={b.id}>{t(b.label)}</option>)}
        </StepSelect>
      </label>
      <label className="grid gap-1">
        <span>{t("Direção inicial")}</span>
        <StepSelect aria-label={t("Direção inicial")} value={npc.face} onChange={e => onChange({ ...npc, face: e.target.value === "-1" ? -1 : 1 })} className={FIELD}>
          <option value={1}>{t("Direita")}</option><option value={-1}>{t("Esquerda")}</option>
        </StepSelect>
      </label>
    </div>
    <label className="grid gap-1">
      <span>{t("Rotina")}</span>
      <StepSelect aria-label={t("Rotina")} value={npc.routine} onChange={e => onChange({ ...npc, routine: e.target.value as NpcRoutine })} className={FIELD}>
        {NPC_ROUTINES.map(r => <option key={r} value={r}>{t(NPC_ROUTINE_LABELS[r])}</option>)}
      </StepSelect>
    </label>
    {npc.routine === "follow" && <PatioRange label={t("Raio em que nota alguém")} min={NPC_RADIUS.min} max={NPC_RADIUS.max} step={NPC_RADIUS.step} value={npc.radius}
      display={`${npc.radius} px`} changed={npc.radius !== NPC_RADIUS.value} onEnd={onEnd}
      onReset={() => onChange({ ...npc, radius: NPC_RADIUS.value })} onChange={v => onChange({ ...npc, radius: v }, "npc-radius")} />}
    <div role="tablist" aria-label={t("Nível")} className="grid grid-cols-5 gap-1">
      {BOT_LEVEL_KEYS.map(k => (
        <button key={k} type="button" role="tab" aria-selected={key === k} onClick={() => onChange({ ...npc, level: Number(k) })}
          className={cn("h-8 rounded-md border text-sm font-bold tabular-nums", key === k ? "border-primary bg-primary/20 text-white" : "border-white/15 text-[#b9c7b9] hover:border-primary")}>{k}</button>
      ))}
    </div>
    <section className="grid gap-field border-t border-white/10 pt-3">
      <h3 className="text-[11px] text-[#93a79a]">{t("IA deste NPC")}</h3>
      {LEVEL_FIELDS.map(m => botField(t, m, L[m.key], BL[m.key], v => setAi("level", m.key, v, BL[m.key])))}
      {FOLLOW_FIELDS.map(m => botField(t, m, F[m.key], BF[m.key], v => setAi("follow", m.key, v, BF[m.key])))}
    </section>
  </div>
}

// the palette's card: a chicken's head
export function NpcThumb() {
  const look = LOOK_ART.breedLook("caipira")
  return <svg aria-hidden="true" viewBox={LOOK_ART.headView(look)} className="h-9 w-9" dangerouslySetInnerHTML={{ __html: LOOK_ART.headSvg(look) }} />
}
