"use client"

// The Editar panels of a Galinheiro and of a Peça de sítio (lib/pigchicken/farm.ts), and the palette's drawings of them.
import { PatioRange } from "@/components/ui/patio-range"
import { StepSelect } from "@/components/ui/step-select"
import { useT } from "@/lib/i18n"
import { COOP_HENS, COOP_KEEP, COOP_ROOSTERS, COOP_SIZE, FARM_PROPS, FARM_PROP_LABELS, FARM_PROP_SIZE, defaultCoop, type CoopParams, type FarmPropParams, type FarmPropStyle } from "@/lib/pigchicken/farm"
import { CoopArt, FarmPropArt } from "./farm-art"

const Flip = ({ on, label, onChange }: { on: boolean; label: string; onChange: (on: boolean) => void }) => (
  <label className="flex items-center justify-between gap-3">
    <span>{label}</span>
    <input type="checkbox" checked={on} onChange={e => onChange(e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" />
  </label>
)

export function CoopFields({ coop, onChange, onEnd }: { coop: CoopParams; onChange: (coop: CoopParams, step?: string) => void; onEnd?: () => void }) {
  const t = useT()
  const bar = (k: "hens" | "roosters" | "keep", r: { min: number; max: number; default: number }, label: string, hint?: string) => (
    <PatioRange label={label} hint={hint} min={r.min} max={r.max} step={k === "keep" ? 10 : 1} value={coop[k]} display={k === "keep" ? `${coop[k]} px` : coop[k]} changed={coop[k] !== r.default}
      onEnd={onEnd} onReset={() => onChange({ ...coop, [k]: r.default })} onChange={v => onChange({ ...coop, [k]: v }, `coop-${k}`)} />
  )
  return <div className="grid gap-field">
    {bar("hens", COOP_HENS, t("Galinhas"), t("Raças criadas no Brasil. Elas começam no galinheiro e seguem o jogador."))}
    {bar("roosters", COOP_ROOSTERS, t("Galos"))}
    {bar("keep", COOP_KEEP, t("Distância do jogador"), t("A que distância do jogador a primeira galinha para. As outras ficam atrás dela."))}
    <Flip on={coop.flip} label={t("Virado para o outro lado")} onChange={flip => onChange({ ...coop, flip })} />
  </div>
}

export function FarmPropFields({ prop, onChange }: { prop: FarmPropParams; onChange: (prop: FarmPropParams) => void }) {
  const t = useT()
  return <div className="grid gap-field">
    <label className="grid gap-1">
      <span>{t("Modelo")}</span>
      <StepSelect aria-label={t("Modelo")} value={prop.style} onChange={e => onChange({ ...prop, style: e.target.value as FarmPropStyle })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        {FARM_PROPS.map(k => <option key={k} value={k}>{t(FARM_PROP_LABELS[k])}</option>)}
      </StepSelect>
    </label>
    <Flip on={prop.flip} label={t("Virado para o outro lado")} onChange={flip => onChange({ ...prop, flip })} />
  </div>
}

export function CoopThumb() {
  return <span aria-hidden="true" className="relative block h-7 w-14" style={{ aspectRatio: `${COOP_SIZE.w} / ${COOP_SIZE.h}` }}><CoopArt coop={defaultCoop()} /></span>
}
export function FarmPropThumb({ prop }: { prop: FarmPropParams }) {
  const s = FARM_PROP_SIZE[prop.style], k = Math.min(56 / s.w, 36 / s.h)
  return <span aria-hidden="true" className="relative block" style={{ width: s.w * k, height: s.h * k }}><FarmPropArt prop={prop} w={s.w} h={s.h} /></span>
}
