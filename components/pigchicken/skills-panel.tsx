"use client"

// Níveis de habilidade (Modo editor, beside Config de Itens): what each level of Destreza, from Desastre to Virtuoso,
// does to an instrument (lib/pigchicken/instrument-skill.ts), one table for every instrument. Multipliers over the
// instrument's own numbers (Config de Itens), and how far it drifts out of tune. In three levels like the other panels
// (lib/pigchicken/skill-params.ts): this browser's changes count at once; Salvar no Pátio keeps them in the open Pátio
// and the admin's Salvar no game makes them the game's default for everyone.
import { useT } from "@/lib/i18n"
import { useContext, useEffect, useState } from "react"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"
import { FloatingPanel, PanelInline } from "@/components/ui/floating-panel"
import { PatioRange } from "@/components/ui/patio-range"
import { StepSelect } from "@/components/ui/step-select"
import { SaveToGameButton } from "@/components/admin/save-to-game-button"
import { LockedFieldset, useTuningLocked } from "@/components/pigchicken/tuning-lock"
import { DEX_LEVELS } from "@/lib/chicken/dexterity"
import { SKILL_LEVEL_KEYS, SKILL_META, type SkillMeta, type SkillParams } from "@/lib/pigchicken/instrument-skill"
import { DEFAULT_SKILLS, setSkillParams, skillParams, subscribeSkillParams } from "@/lib/pigchicken/skill-params"
import { saveDefaultSkills } from "@/lib/admin/game-defaults-client"
import { patioSaveOf } from "@/lib/pigchicken/patio-tuning"

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export function SkillsPanel({ onClose }: { onClose: () => void }) {
  const t = useT()
  const inline = Boolean(useContext(PanelInline))
  const [p, setP] = useState<SkillParams>(skillParams)
  useEffect(() => { setP(skillParams()); return subscribeSkillParams(setP) }, [])
  const [level, setLevel] = useState(SKILL_LEVEL_KEYS[0])
  const locked = useTuningLocked()
  const game = DEFAULT_SKILLS
  const set = (key: SkillMeta["key"], v: number) => { const next = structuredClone(p); next.instruments[level][key] = v; setSkillParams(next) }
  const values = p.instruments[level], base = game.instruments[level]
  return (
    <FloatingPanel id="patio-skills" aria-label={t("Níveis de habilidade")} initial={(vw, vh) => ({ x: 12, y: 64, w: Math.min(360, vw - 24), h: Math.min(660, vh - 104) })} minW={260} className="rounded-xl border border-primary/30 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
      <div data-drag-handle={inline ? undefined : ""} className={cn("flex shrink-0 items-center gap-2 border-b border-white/10 px-4", inline ? "pb-2.5" : "py-2.5")}>
        <StepSelect aria-label={t("Nível")} value={level} onChange={e => setLevel(e.target.value)} className="h-8 min-w-0 flex-1 rounded-md border border-white/15 bg-[#0b110e] px-2 text-sm text-white">
          {SKILL_LEVEL_KEYS.map(k => <option key={k} value={k}>{t(DEX_LEVELS[Number(k)])}</option>)}
        </StepSelect>
        {!inline && <button type="button" aria-label={t("Fechar")} onClick={onClose} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 hover:border-primary"><X className="h-4 w-4" /></button>}
      </div>
      <div className={cn("grid min-h-0 flex-1 content-start gap-3 px-4 py-3", !inline && "overflow-y-auto")}>
        <LockedFieldset className="grid gap-3">
          {SKILL_META.map(g => (
            <section key={g.group} className="grid gap-field">
              <h3 className="text-[11px] text-[#93a79a]">{t(g.group)}</h3>
              {g.fields.map(m => (
                <PatioRange key={m.key} label={t(m.label)} min={m.min} max={m.max} step={m.step} value={values[m.key]}
                  display={`${values[m.key].toLocaleString("pt-BR", { maximumFractionDigits: 2 })}${m.unit === "×" ? "×" : ` ${t(m.unit)}`}`}
                  changed={values[m.key] !== base[m.key]} onChange={v => set(m.key, v)} onReset={() => set(m.key, base[m.key])} />
              ))}
            </section>
          ))}
        </LockedFieldset>
        <SaveToGameButton part="skills" save={() => saveDefaultSkills(p)} className="justify-end"
          onRevert={() => setSkillParams(game)} revertDisabled={locked || same(p, game)}
          patio={patioSaveOf("skills", game, p)} />
      </div>
    </FloatingPanel>
  )
}
