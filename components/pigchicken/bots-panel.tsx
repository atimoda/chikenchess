"use client"

// The Bots editor (opened from the Players panel): every number behind the bots of the Players panel's Bot / Level
// column (lib/chicken/bot-brain.ts), by level (1 to 5), the following shared by every level, and the general options.
// A value off the game's default turns amber with the small reset in front. In three levels (lib/chicken/bot-params.ts):
// this browser's changes count at once; Salvar no Pátio keeps them in the open Pátio (whoever may edit it) and the
// admin's Salvar no game makes them the game's default for everyone.
import { useT } from "@/lib/i18n"
import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { FloatingPanel } from "@/components/ui/floating-panel"
import { PatioRange } from "@/components/ui/patio-range"
import { PatioDualRange } from "@/components/ui/patio-dual-range"
import { ResetArrow } from "@/components/ui/reset-arrow"
import { SaveToGameButton } from "@/components/admin/save-to-game-button"
import { LockedFieldset, useTuningLocked } from "@/components/pigchicken/tuning-lock"
import { BOT_FOLLOW_META, BOT_LEVEL_KEYS, BOT_LEVEL_META, type BotLevelKey, type BotParamMeta, type BotParams } from "@/lib/chicken/bot-brain"
import { DEFAULT_BOTS, botParams, setBotParams, subscribeBotParams } from "@/lib/chicken/bot-params"
import { saveDefaultBots } from "@/lib/admin/game-defaults-client"
import { patioSaveOf } from "@/lib/pigchicken/patio-tuning"

type Num = BotNum
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const fmt = (v: number, m: BotParamMeta) => {
  const n = v * (m.scale ?? 1)
  const digits = m.step >= 1 ? 0 : m.step >= 0.1 ? 1 : 2
  return n.toLocaleString("pt-BR", { maximumFractionDigits: digits, useGrouping: false })
}

// one number or one range (two points) of an object of params: amber with its reset when off its base
export type BotNum = number | readonly [number, number]
export function botField(t: (s: string) => string, m: BotParamMeta, value: BotNum, base: BotNum, set: (v: BotNum) => void) {
  const k = m.scale ?? 1, unit = m.unit ? (m.unit.startsWith("°") || m.unit === "×" ? m.unit : ` ${m.unit}`) : ""
  const changed = !same(value, base)
  if (Array.isArray(value)) {
    const [a, b] = value as readonly [number, number]
    return <PatioDualRange key={m.key} label={t(m.label)} min={m.min} max={m.max} step={m.step} lo={a * k} hi={b * k} hint={m.hint && t(m.hint)}
      display={a === b ? `${fmt(a, m)}${unit}` : `${fmt(a, m)}–${fmt(b, m)}${unit}`} changed={changed}
      onChange={(lo, hi) => set([lo / k, hi / k])} onReset={() => set(base)} />
  }
  const v = value as number
  return <PatioRange key={m.key} label={t(m.label)} min={m.min} max={m.max} step={m.step} value={Number((v * k).toFixed(4))} hint={m.hint && t(m.hint)}
    display={m.off !== undefined && v >= m.off ? t("Desativado") : `${fmt(v, m)}${unit}`} changed={changed} onChange={n => set(n / k)} onReset={() => set(base)} />
}

export function BotsPanel({ onClose, level: startLevel = 3 }: { onClose: () => void; level?: number }) {
  const t = useT()
  const [p, setP] = useState<BotParams>(botParams)
  useEffect(() => { setP(botParams()); return subscribeBotParams(setP) }, [])
  const [level, setLevel] = useState<BotLevelKey>(BOT_LEVEL_KEYS[Math.max(0, Math.min(4, Math.round(startLevel) - 1))])
  const locked = useTuningLocked()
  const game = DEFAULT_BOTS
  const change = (fn: (next: BotParams) => void) => { const next = structuredClone(p); fn(next); setBotParams(next) }

  const L = p.levels[level] as unknown as Record<string, Num>, GL = game.levels[level] as unknown as Record<string, Num>
  const F = p.follow as unknown as Record<string, Num>, GF = game.follow as unknown as Record<string, Num>
  const flag = (key: "showAim" | "idleNotes", label: string) => {
    const changed = p[key] !== game[key]
    return (
      <label key={key} className="flex items-center justify-between gap-3">
        <span className={cn("flex items-center gap-1", changed && "text-amber-300")}>
          {changed && <ResetArrow label={label} onReset={() => change(n => { n[key] = game[key] })} />}
          {label}
        </span>
        <input type="checkbox" checked={p[key]} onChange={e => change(n => { n[key] = e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
      </label>
    )
  }
  const levelChanged = (k: BotLevelKey) => !same(p.levels[k], game.levels[k])

  return (
    <FloatingPanel id="patio-bots" aria-label={t("Bots")} initial={(vw, vh) => { const w = Math.min(380, vw - 24); return { x: Math.max(12, vw - w - 12), y: 64, w, h: Math.min(720, vh - 80) } }} minW={280} minH={280} className="rounded-xl border border-primary/30 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
      <div data-drag-handle className="flex shrink-0 items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <h2 className="flex-1 text-sm text-white">{t("Bots")}</h2>
        <button type="button" aria-label={t("Fechar")} onClick={onClose} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 hover:border-primary"><X className="h-4 w-4" /></button>
      </div>
      <div className="grid min-h-0 flex-1 content-start gap-3 overflow-y-auto px-4 py-3">
        <LockedFieldset className="grid gap-3">
          <div role="tablist" aria-label={t("Nível")} className="grid grid-cols-5 gap-1">
            {BOT_LEVEL_KEYS.map(k => (
              <button key={k} type="button" role="tab" aria-selected={level === k} onClick={() => setLevel(k)}
                className={cn("h-8 rounded-md border text-sm font-bold tabular-nums", level === k ? "border-primary bg-primary/20 text-white" : "border-white/15 text-[#b9c7b9] hover:border-primary", levelChanged(k) && "text-amber-300")}>{k}</button>
            ))}
          </div>
          {BOT_LEVEL_META.map(g => (
            <section key={g.group} className="grid gap-field">
              <h3 className="text-[11px] text-[#93a79a]">{t(g.group)}</h3>
              {g.fields.map(m => botField(t, m, L[m.key], GL[m.key], v => change(n => { (n.levels[level] as unknown as Record<string, Num>)[m.key] = v })))}
            </section>
          ))}
          <section className="grid gap-field border-t border-white/10 pt-3">
            <h3 className="text-[11px] text-[#93a79a]">{t("Seguir (todos os níveis)")}</h3>
            {BOT_FOLLOW_META.map(m => botField(t, m, F[m.key], GF[m.key], v => change(n => { (n.follow as unknown as Record<string, Num>)[m.key] = v })))}
          </section>
          <section className="grid gap-field border-t border-white/10 pt-3">
            {flag("showAim", t("Mostrar a mira dos bots"))}
            {flag("idleNotes", t("Musical toca sem inimigo"))}
          </section>
        </LockedFieldset>
        <SaveToGameButton part="bots" save={() => saveDefaultBots(p)} className="justify-end"
          onRevert={() => setBotParams(game)} revertDisabled={locked || same(p, game)}
          patio={patioSaveOf("bots", game, p)} />
      </div>
    </FloatingPanel>
  )
}
