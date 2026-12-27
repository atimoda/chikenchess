"use client"

// The Editar panel of a hummingbird's flower (lib/pigchicken/gold-bird.ts): which hummingbird lives by it, how it flies
// and runs while it is loose in the Pátio, and what it is worth once somebody caught it (the Beija-flor-dourado also
// hunts). Double click on a bar: the default.
import { PatioRange } from "@/components/ui/patio-range"
import { StepSelect } from "@/components/ui/step-select"
import { GOLD_BIRD_DEFAULTS, GOLD_BIRD_LABELS, GOLD_BIRD_RANGES, GOLD_CAUGHT_KEYS, GOLD_WILD_KEYS, HUMMER_IDS, type GoldBirdParams, type GoldNumber, type HummerId } from "@/lib/pigchicken/gold-bird"
import { SOUL_HUNTS, SOUL_HUNT_ORDER, type SoulHunt } from "@/lib/pigchicken/soul-acts"
import { hummerEntry } from "@/lib/pigchicken/soul-library"
import { useT } from "@/lib/i18n"

// how each number reads on its bar
const UNITS: Partial<Record<GoldNumber, "s" | "px">> = { react: "s", hover: "s", stamina: "s", rest: "s", respawn: "s", huntEvery: "s", range: "px", alert: "px", height: "px", huntRange: "px" }

const select = "h-9 rounded-md border border-white/15 bg-[#0b110e] px-2"

export function GoldBirdFields({ bird, onChange, onEnd }: { bird: GoldBirdParams; onChange: (bird: GoldBirdParams, step?: string) => void; onEnd?: () => void }) {
  const t = useT()
  const bar = (k: GoldNumber) => {
    const r = GOLD_BIRD_RANGES[k], m = GOLD_BIRD_LABELS[k], v = bird[k], unit = UNITS[k]
    // (the bars whose start means something else than zero)
    const off = v === 0 && (k === "range" ? t("Pátio inteiro") : k === "stamina" ? t("Nunca cansa") : k === "respawn" ? t("Não nasce de novo") : null)
    const text = off || `${v.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}${unit ? ` ${unit}` : ""}`
    return <PatioRange key={k} label={t(m.label)} hint={t(m.hint)} min={r.min} max={r.max} step={r.step} value={v} display={text} changed={v !== GOLD_BIRD_DEFAULTS[k]}
      onEnd={onEnd} onReset={() => onChange({ ...bird, [k]: GOLD_BIRD_DEFAULTS[k] })} onChange={x => onChange({ ...bird, [k]: x }, `gold-${k}`)} />
  }
  return <div className="grid gap-field">
    <label className="grid gap-1">
      <span>{t("Espécie")}</span>
      <StepSelect aria-label={t("Espécie")} value={bird.kind} onChange={e => onChange({ ...bird, kind: e.target.value as HummerId })} className={select}>
        {HUMMER_IDS.map(k => <option key={k} value={k}>{t(hummerEntry(k).name)}</option>)}
      </StepSelect>
    </label>
    <span className="text-[11px] uppercase tracking-wide text-[#93a79a]">{t("Solto no Pátio")}</span>
    {GOLD_WILD_KEYS.map(bar)}
    <span className="pt-1 text-[11px] uppercase tracking-wide text-[#93a79a]">{t("Capturado")}</span>
    {bar("worth")}
    {bird.kind === "gold" && <><label className="grid gap-1" title={t("Solto da gaiola, ele caça almas para o dono. Almas livres: os pássaros soltos no Pátio. Almas capturadas: as dos outros players, nas gaiolas deles ou voando com eles.")}>
      <span>{t("O que caça")}</span>
      <StepSelect aria-label={t("O que caça")} value={bird.hunt} onChange={e => onChange({ ...bird, hunt: e.target.value as SoulHunt })} className={select}>
        {SOUL_HUNT_ORDER.map(h => <option key={h} value={h}>{t(SOUL_HUNTS[h])}</option>)}
      </StepSelect>
    </label>
    {GOLD_CAUGHT_KEYS.filter(k => k !== "worth").map(bar)}</>}
  </div>
}

// the palette's card: a flower with its bird over it
export function GoldBirdThumb() {
  return <span aria-hidden="true" className="relative block h-9 w-9">
    <span className="absolute bottom-0 left-[16px] h-4 w-[3px] rounded-sm bg-[#3f8f4f]" />
    <span className="absolute bottom-[12px] left-[10px] h-[14px] w-[14px] rounded-full bg-[#ffc21a] shadow-[0_0_6px_#ffd34a]" />
    <span className="absolute bottom-[16px] left-[14px] h-[6px] w-[6px] rounded-full bg-[#8a5a00]" />
    <span className="absolute left-[18px] top-[2px] h-[6px] w-[9px] rounded-full bg-[#ffe27a]" />
    <span className="absolute left-[26px] top-[4px] h-[2px] w-[8px] bg-[#5a3d0a]" />
  </span>
}
