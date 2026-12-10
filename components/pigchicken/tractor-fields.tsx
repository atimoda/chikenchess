"use client"

// The Editar panel of a Trator com caçamba (lib/pigchicken/tractor.ts): how it is when the Pátio opens, what makes it
// drive by itself and how, and whether a player may get in and drive it. Double click on a bar: the default.
import { PatioRange } from "@/components/ui/patio-range"
import { StepSelect } from "@/components/ui/step-select"
import { TRACTOR_DEFAULTS, TRACTOR_ENDS, TRACTOR_LABELS, TRACTOR_RANGES, TRACTOR_STARTS, TRACTOR_TRIGGERS, type TractorEnd, type TractorNumber, type TractorParams, type TractorStart, type TractorTrigger } from "@/lib/pigchicken/tractor"
import { useT } from "@/lib/i18n"

const SELECT = "h-9 rounded-md border border-white/15 bg-[#0b110e] px-2"

export function TractorFields({ tractor, onChange, onEnd }: { tractor: TractorParams; onChange: (tractor: TractorParams, step?: string) => void; onEnd?: () => void }) {
  const t = useT()
  const bar = (k: TractorNumber) => {
    const r = TRACTOR_RANGES[k], m = TRACTOR_LABELS[k], v = tractor[k]
    const text = k === "distance" && v === 0 ? t("Até o fim do Pátio") : `${v.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}${k === "delay" ? " s" : k === "distance" ? " px" : " px/s"}`
    return <PatioRange key={k} label={t(m.label)} hint={t(m.hint)} min={r.min} max={r.max} step={r.step} value={v} display={text} changed={v !== TRACTOR_DEFAULTS[k]}
      onEnd={onEnd} onReset={() => onChange({ ...tractor, [k]: TRACTOR_DEFAULTS[k] })} onChange={x => onChange({ ...tractor, [k]: x }, `tractor-${k}`)} />
  }
  const check = (k: "gather" | "drive" | "flip", label: string, hint: string) => (
    <label className="flex items-center justify-between gap-3" title={hint}>
      <span>{label}</span>
      <input type="checkbox" checked={tractor[k]} onChange={e => onChange({ ...tractor, [k]: e.target.checked })} className="h-5 w-5 accent-[var(--primary)]" />
    </label>
  )
  const auto = tractor.trigger !== "none"
  return <div className="grid gap-field">
    <label className="grid gap-1" title={t("Como o trator está quando o Pátio abre. Ligado: solta fumaça e treme um pouco.")}>
      <span>{t("Ao abrir o Pátio")}</span>
      <StepSelect aria-label={t("Ao abrir o Pátio")} value={tractor.start} onChange={e => onChange({ ...tractor, start: e.target.value as TractorStart })} className={SELECT}>
        {(Object.keys(TRACTOR_STARTS) as TractorStart[]).map(k => <option key={k} value={k}>{t(TRACTOR_STARTS[k])}</option>)}
      </StepSelect>
    </label>
    <label className="grid gap-1" title={t("O evento do Pátio que faz o trator andar sozinho para a frente. No início da partida: quando a partida do Gerenciador de partida fica valendo.")}>
      <span>{t("Andar automático")}</span>
      <StepSelect aria-label={t("Andar automático")} value={tractor.trigger} onChange={e => onChange({ ...tractor, trigger: e.target.value as TractorTrigger })} className={SELECT}>
        {(Object.keys(TRACTOR_TRIGGERS) as TractorTrigger[]).map(k => <option key={k} value={k}>{t(TRACTOR_TRIGGERS[k])}</option>)}
      </StepSelect>
    </label>
    {auto && <>
      {bar("delay")}
      {bar("speed")}
      {bar("distance")}
      <label className="grid gap-1" title={t("O que o trator faz quando chega ao fim do percurso.")}>
        <span>{t("No fim do percurso")}</span>
        <StepSelect aria-label={t("No fim do percurso")} value={tractor.end} onChange={e => onChange({ ...tractor, end: e.target.value as TractorEnd })} className={SELECT}>
          {(Object.keys(TRACTOR_ENDS) as TractorEnd[]).map(k => <option key={k} value={k}>{t(TRACTOR_ENDS[k])}</option>)}
        </StepSelect>
      </label>
    </>}
    {tractor.trigger === "match" && check("gather", t("Põe os jogadores na caçamba"), t("Quando a partida começa, os jogadores dela vão para dentro da caçamba deste trator. Desligue “Levar cada um ao portal do seu time” no Gerenciador de partida."))}
    {check("drive", t("Pode ser dirigido"), t("Um jogador parado junto da cabine aperta Usar para entrar e dirigir com esquerda e direita. Usar ou Pular sai."))}
    {tractor.drive && bar("driveSpeed")}
    {check("flip", t("Virado para a esquerda"), t("A cabine fica à esquerda e o trator anda para a esquerda."))}
  </div>
}

// the palette's card: the yellow tractor and its green trailer
export function TractorThumb() {
  return <svg aria-hidden="true" viewBox="0 0 80 30" className="h-8 w-14">
    <rect x="1" y="9" width="44" height="12" rx="1.5" fill="#2f9e3c" />
    <rect x="1" y="9" width="44" height="2" fill="#55c463" />
    {[1, 12, 23, 34, 43].map(x => <rect key={x} x={x} y="9" width="2" height="12" fill="#1c6e27" />)}
    <rect x="45" y="19" width="6" height="2" fill="#2b2b2e" />
    <rect x="50" y="3" width="14" height="2" rx="1" fill="#f6c21c" />
    <rect x="50" y="4" width="2" height="12" fill="#f6c21c" /><rect x="61" y="4" width="2" height="12" fill="#f6c21c" />
    <rect x="49" y="15" width="31" height="9" rx="2" fill="#f6c21c" />
    <rect x="67" y="8" width="1.5" height="7" fill="#3a3c40" />
    <circle cx="19" cy="25" r="4.5" fill="#1d1d1f" /><circle cx="29" cy="25" r="4.5" fill="#1d1d1f" />
    <circle cx="56" cy="22" r="7.5" fill="#1d1d1f" /><circle cx="56" cy="22" r="3.5" fill="#d9dbde" />
    <circle cx="73" cy="25" r="4.5" fill="#1d1d1f" /><circle cx="73" cy="25" r="2" fill="#d9dbde" />
  </svg>
}
