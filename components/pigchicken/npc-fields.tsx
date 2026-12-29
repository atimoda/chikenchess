"use client"

// The Editar panel of an NPC (lib/pigchicken/npc.ts): its name, look, the way it faces, its routine round its spot, its
// level and its own AI. The AI's numbers start as the bots' in use for its level (the Bots editor); one changed here
// turns amber and counts only for this NPC (its reset takes it back to the bots'). Its talk: the lines in order, each
// with who says it and where it goes after it (or the player's answers), the line of the first talk, Testar conversa
// and the loose phrases it says by itself.
import { useEffect, useRef, useState, type ReactNode } from "react"
import { MessageCircle, Plus, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { msg, useT } from "@/lib/i18n"
import { PatioRange } from "@/components/ui/patio-range"
import { StepSelect } from "@/components/ui/step-select"
import { botField, type BotNum } from "@/components/pigchicken/bots-panel"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { BOT_FOLLOW_META, BOT_LEVEL_KEYS, BOT_LEVEL_META, type BotParamMeta, type BotParams } from "@/lib/chicken/bot-brain"
import { botParams, subscribeBotParams } from "@/lib/chicken/bot-params"
import { NPC_BARKS_MAX, NPC_BARK_MAX, NPC_CHOICES_MAX, NPC_CHOICE_MAX, NPC_GAMES, NPC_GAME_LABELS, NPC_LINES_MAX, NPC_LINE_MAX, NPC_NAME_MAX, NPC_RADIUS, NPC_ROUTINES, NPC_ROUTINE_LABELS, NPC_WAIT, newNpcLineId, npcBotParams, npcInvitation, npcLevelKey, type NpcAi, type NpcGame, type NpcLine, type NpcParams, type NpcRoutine } from "@/lib/pigchicken/npc"
import { BOT_LEVEL_NAMES, type BotLevel } from "@/lib/chess-bots"
import { CHESS_BOT_LEVELS } from "@/lib/pigchicken/chess-table"
import { requestNpcTalk } from "@/lib/pigchicken/npc-talk-store"
import type { ItemId } from "@/lib/pigchicken/items"
import { ItemOptGroups } from "./chest-fields"

const FIELD = "h-9 rounded-md border border-white/15 bg-[#0b110e] px-2"
// what an NPC's AI shows: how it moves (it carries no item and has no owner on a toy)
const LEVEL_FIELDS = BOT_LEVEL_META[0].fields.filter(m => m.key !== "seek")
const FOLLOW_FIELDS = BOT_FOLLOW_META.filter(m => m.key !== "rideDelay" && m.key !== "rideLeave" && m.key !== "lostDist" && m.key !== "lostTime")
const WAIT_FIELD: BotParamMeta = { key: "wait", label: msg("Vai até o player depois de"), min: NPC_WAIT.min, max: NPC_WAIT.max, step: NPC_WAIT.step, unit: "s" }
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

// a text field that keeps what is being typed (the layout trims and joins spaces on every change)
function Draft({ value, onChange, area, className, ...rest }: { value: string; onChange: (v: string) => void; area?: boolean; className?: string; maxLength?: number; rows?: number; "aria-label"?: string; placeholder?: string }) {
  const [v, setV] = useState(value)
  const focused = useRef(false)
  useEffect(() => { if (!focused.current) setV(value) }, [value])
  const props = { ...rest, value: v, className, onFocus: () => { focused.current = true }, onBlur: () => { focused.current = false; setV(value) },
    onChange: (e: { target: { value: string } }) => { setV(e.target.value); onChange(e.target.value) } }
  return area ? <textarea {...props} /> : <input {...props} />
}

export function NpcFields({ id, npc, onChange, onEnd }: { id: string; npc: NpcParams; onChange: (npc: NpcParams, step?: string) => void; onEnd?: () => void }) {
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
      <Draft aria-label={t("Nome do NPC")} maxLength={NPC_NAME_MAX} value={npc.name} onChange={name => onChange({ ...npc, name }, "npc-name")} className={FIELD} />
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
      <StepSelect aria-label={t("Rotina")} value={npc.routine} onChange={e => {
        const routine = e.target.value as NpcRoutine
        // (a challenger with nothing to say starts with the ready-made invitation)
        onChange({ ...npc, routine, ...(routine === "chess" && !npc.lines.length ? npcInvitation(npc.chess.game) : {}) })
      }} className={FIELD}>
        {NPC_ROUTINES.map(r => <option key={r} value={r}>{t(NPC_ROUTINE_LABELS[r])}</option>)}
      </StepSelect>
    </label>
    {npc.routine === "chess" && <div className="grid grid-cols-2 gap-2">
      <label className="grid gap-1">
        <span>{t("O que joga")}</span>
        <StepSelect aria-label={t("O que joga")} value={npc.chess.game} onChange={e => {
          const game = e.target.value as NpcGame
          // (a ready-made invitation nobody rewrote changes with the game; the wait and the difficulty stay)
          const ready = same(npc.lines, npcInvitation(npc.chess.game).lines) ? npcInvitation(game) : null
          onChange(ready ? { ...npc, lines: ready.lines, first: "", chess: { ...ready.chess, wait: npc.chess.wait, bot: npc.chess.bot } } : { ...npc, chess: { ...npc.chess, game } })
        }} className={FIELD}>
          {NPC_GAMES.map(g => <option key={g} value={g}>{t(NPC_GAME_LABELS[g])}</option>)}
        </StepSelect>
      </label>
      <label className="grid gap-1">
        <span>{t("Dificuldade")}</span>
        <StepSelect aria-label={t("Dificuldade")} value={npc.chess.bot} onChange={e => onChange({ ...npc, chess: { ...npc.chess, bot: e.target.value as BotLevel } })} className={FIELD}>
          {CHESS_BOT_LEVELS.map(l => <option key={l} value={l}>{t(BOT_LEVEL_NAMES[l])}</option>)}
        </StepSelect>
      </label>
    </div>}
    {(npc.routine === "follow" || npc.routine === "chess") && <PatioRange label={npc.routine === "chess" ? t("Área em que vê as mesas") : t("Raio em que nota alguém")} min={NPC_RADIUS.min} max={NPC_RADIUS.max} step={NPC_RADIUS.step} value={npc.radius}
      display={`${npc.radius} px`} changed={npc.radius !== NPC_RADIUS.value} onEnd={onEnd}
      onReset={() => onChange({ ...npc, radius: NPC_RADIUS.value })} onChange={v => onChange({ ...npc, radius: v }, "npc-radius")} />}
    {npc.routine === "chess" && botField(t, WAIT_FIELD, npc.chess.wait, NPC_WAIT.value, v => onChange({ ...npc, chess: { ...npc.chess, wait: v as [number, number] } }, "npc-wait"))}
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
    <NpcTalkFields id={id} npc={npc} onChange={onChange} />
  </div>
}

// the talk: a card per line, the line of the first talk, Testar conversa and the loose phrases
function NpcTalkFields({ id, npc, onChange }: { id: string; npc: NpcParams; onChange: (npc: NpcParams, step?: string) => void }) {
  const t = useT()
  const lines = npc.lines
  const setLines = (next: NpcLine[], step?: string) => onChange({ ...npc, lines: next, first: next.some(l => l.id === npc.first) ? npc.first : "" }, step)
  const setLine = (i: number, line: NpcLine, step?: string) => setLines(lines.map((l, k) => (k === i ? line : l)), step)
  const lineName = (l: NpcLine, i: number) => { const s = l.text.length > 18 ? `${l.text.slice(0, 18)}…` : l.text; return s ? `${i + 1} · ${s}` : String(i + 1) }
  // where a line or an answer goes
  const way = (value: string, set: (to: string) => void, label: string): ReactNode => (
    <StepSelect aria-label={label} value={value} onChange={e => set(e.target.value)} className={cn(FIELD, "w-full")}>
      <option value="next">{t("Próxima fala")}</option>
      <option value="end">{t("Fim da conversa")}</option>
      <option value="play">{t("Jogar com ele")}</option>
      <option value="chess">{t("Jogar xadrez normal com ele")}</option>
      <option value="key">{t("Próxima fala, se trouxe a Chave")}</option>
      {lines.map((l, i) => <option key={l.id} value={l.id}>{t("Fala {line}", { line: lineName(l, i) })}</option>)}
    </StepSelect>
  )
  const add = () => setLines([...lines, { id: newNpcLineId(lines), who: "npc", text: "", to: "next", choices: [] }])
  return <section className="grid grid-cols-[minmax(0,1fr)] gap-field border-t border-white/10 pt-3">
    <h3 className="text-[11px] text-[#93a79a]">{t("Conversa")}</h3>
    {lines.map((l, i) => (
      <div key={l.id} className="grid grid-cols-[minmax(0,1fr)] gap-2 rounded-md border border-white/10 p-2">
        <div className="flex items-center gap-2">
          <span className="w-5 text-center tabular-nums text-[#93a79a]">{i + 1}</span>
          <StepSelect aria-label={t("Quem fala")} value={l.who} onChange={e => setLine(i, { ...l, who: e.target.value === "player" ? "player" : "npc" })} className={cn(FIELD, "min-w-0 flex-1")}>
            <option value="npc">{npc.name || t("NPC")}</option>
            <option value="player">{t("Player")}</option>
          </StepSelect>
          <button type="button" aria-label={t("Excluir fala")} onClick={() => setLines(lines.filter((_, k) => k !== i))} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/15 hover:border-red-400 hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
        </div>
        <Draft area rows={2} aria-label={t("Fala {line}", { line: i + 1 })} maxLength={NPC_LINE_MAX} value={l.text} onChange={text => setLine(i, { ...l, text }, `npc-line-${l.id}`)}
          className="resize-y rounded-md border border-white/15 bg-[#0b110e] p-2 text-[#dfe8df] outline-none focus:border-primary" />
        <label className="flex items-center gap-2">
          <span className="shrink-0">{t("Entrega")}</span>
          <StepSelect aria-label={t("Item que entrega na fala {line}", { line: i + 1 })} value={l.give ?? ""} onChange={e => setLine(i, { ...l, give: (e.target.value || undefined) as ItemId | undefined })} className={cn(FIELD, "min-w-0 flex-1")}>
            <option value="">{t("Nada")}</option>
            <ItemOptGroups />
          </StepSelect>
        </label>
        {l.choices.map((c, k) => (
          <div key={k} className="grid grid-cols-[minmax(0,1fr)_auto] gap-1">
            <Draft aria-label={t("Resposta {n}", { n: k + 1 })} maxLength={NPC_CHOICE_MAX} value={c.text} placeholder={t("Resposta {n}", { n: k + 1 })}
              onChange={text => setLine(i, { ...l, choices: l.choices.map((x, j) => (j === k ? { ...x, text } : x)) }, `npc-choice-${l.id}-${k}`)} className={FIELD} />
            <button type="button" aria-label={t("Excluir resposta")} onClick={() => setLine(i, { ...l, choices: l.choices.filter((_, j) => j !== k) })} className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/15 hover:border-red-400 hover:text-red-300"><Trash2 className="h-4 w-4" /></button>
            <div className="col-span-2">{way(c.to, to => setLine(i, { ...l, choices: l.choices.map((x, j) => (j === k ? { ...x, to } : x)) }), t("Depois da resposta {n}", { n: k + 1 }))}</div>
          </div>
        ))}
        <div className="flex items-center gap-2">
          {!l.choices.length && <div className="min-w-0 flex-1">{way(l.to, to => setLine(i, { ...l, to }), t("Depois da fala {line}", { line: i + 1 }))}</div>}
          {l.choices.length < NPC_CHOICES_MAX && <button type="button" onClick={() => setLine(i, { ...l, choices: [...l.choices, { text: "", to: "next" }] })}
            className="inline-flex h-9 shrink-0 items-center gap-1 rounded-md border border-white/15 px-2 hover:border-primary"><Plus className="h-4 w-4" />{t("Resposta")}</button>}
        </div>
      </div>
    ))}
    {lines.length < NPC_LINES_MAX && <button type="button" onClick={add} className="inline-flex h-9 items-center justify-center gap-1 rounded-md border border-white/15 hover:border-primary"><Plus className="h-4 w-4" />{t("Fala")}</button>}
    {lines.length > 1 && <label className="grid grid-cols-[minmax(0,1fr)] gap-1">
      <span>{t("Primeira conversa começa em")}</span>
      <StepSelect aria-label={t("Primeira conversa começa em")} value={npc.first} onChange={e => onChange({ ...npc, first: e.target.value })} className={FIELD}>
        <option value="">{t("Fala {line}", { line: lineName(lines[0], 0) })}</option>
        {lines.slice(1).map((l, i) => <option key={l.id} value={l.id}>{t("Fala {line}", { line: lineName(l, i + 1) })}</option>)}
      </StepSelect>
    </label>}
    {npc.routine === "chess" && lines.length > 0 && ([["approach", t("Ao chegar no player, começa em")], ["other", t("Se alguém já espera na mesa")], ["full", t("Se não há mesa livre")], ["nokey", t("Se não trouxe a Chave")]] as const).filter(([k]) => k !== "nokey" || npc.chess.game === "key").map(([k, label]) => <label key={k} className="grid grid-cols-[minmax(0,1fr)] gap-1">
      <span>{label}</span>
      <StepSelect aria-label={label} value={npc.chess[k]} onChange={e => onChange({ ...npc, chess: { ...npc.chess, [k]: e.target.value } })} className={FIELD}>
        <option value="">{k === "approach" ? t("Fala {line}", { line: lineName(lines[0], 0) }) : t("Não diz nada")}</option>
        {lines.slice(k === "approach" ? 1 : 0).map(l => <option key={l.id} value={l.id}>{t("Fala {line}", { line: lineName(l, lines.indexOf(l)) })}</option>)}
      </StepSelect>
    </label>)}
    {lines.length > 0 && <button type="button" onClick={() => requestNpcTalk(id)} className="inline-flex h-9 items-center justify-center gap-2 rounded-md border border-primary/60 hover:bg-primary/15"><MessageCircle className="h-4 w-4" />{t("Testar conversa")}</button>}
    <label className="grid grid-cols-[minmax(0,1fr)] gap-1">
      <span>{t("Frases soltas")}</span>
      <Draft area rows={3} aria-label={t("Frases soltas")} placeholder={t("Uma por linha")} value={npc.barks.join("\n")}
        onChange={v => onChange({ ...npc, barks: v.split("\n").map(x => x.slice(0, NPC_BARK_MAX)).slice(0, NPC_BARKS_MAX) }, "npc-barks")}
        className="resize-y rounded-md border border-white/15 bg-[#0b110e] p-2 text-[#dfe8df] outline-none focus:border-primary" />
    </label>
  </section>
}

// the palette's card: a chicken's head
export function NpcThumb() {
  const look = LOOK_ART.breedLook("caipira")
  return <svg aria-hidden="true" viewBox={LOOK_ART.headView(look)} className="h-9 w-9" dangerouslySetInnerHTML={{ __html: LOOK_ART.headSvg(look) }} />
}
