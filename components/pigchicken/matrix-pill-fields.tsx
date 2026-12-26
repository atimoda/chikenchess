"use client"

// The Editar panel of a Pílula da Visão Matrix (lib/pigchicken/matrix-pill.ts): its colour, how long the red one keeps
// the vision on and when a taken one comes back. Double click on a bar: the default.
import { PatioRange } from "@/components/ui/patio-range"
import { StepSelect } from "@/components/ui/step-select"
import { MATRIX_PILL_RESPAWN, MATRIX_PILL_SECONDS, type MatrixPillParams, type PillColor } from "@/lib/pigchicken/matrix-pill"
import { useT } from "@/lib/i18n"

export function MatrixPillFields({ pill, onChange, onEnd }: { pill: MatrixPillParams; onChange: (pill: MatrixPillParams, step?: string) => void; onEnd?: () => void }) {
  const t = useT()
  return <div className="grid gap-field">
    <label className="grid gap-1">
      <span>{t("Cor")}</span>
      <StepSelect aria-label={t("Cor")} value={pill.color} onChange={e => onChange({ ...pill, color: e.target.value as PillColor })} className="h-9 rounded-md border border-white/15 bg-[#0b110e] px-2">
        <option value="red">{t("Vermelha: liga a Visão Matrix")}</option>
        <option value="blue">{t("Azul: desliga a Visão Matrix")}</option>
      </StepSelect>
    </label>
    {pill.color === "red" && <PatioRange label={t("Duração")} min={MATRIX_PILL_SECONDS.min} max={MATRIX_PILL_SECONDS.max} step={MATRIX_PILL_SECONDS.step} value={pill.seconds}
      display={pill.seconds === 0 ? t("Sem fim") : `${pill.seconds} s`} changed={pill.seconds !== MATRIX_PILL_SECONDS.default} onEnd={onEnd}
      hint={t("Sem fim: a visão só some com uma pílula azul ou outro evento.")}
      onReset={() => onChange({ ...pill, seconds: MATRIX_PILL_SECONDS.default })} onChange={seconds => onChange({ ...pill, seconds }, "pill-seconds")} />}
    <PatioRange label={t("Volta depois de")} min={MATRIX_PILL_RESPAWN.min} max={MATRIX_PILL_RESPAWN.max} step={MATRIX_PILL_RESPAWN.step} value={pill.respawn}
      display={pill.respawn === 0 ? t("Não volta") : `${pill.respawn} s`} changed={pill.respawn !== MATRIX_PILL_RESPAWN.default} onEnd={onEnd}
      onReset={() => onChange({ ...pill, respawn: MATRIX_PILL_RESPAWN.default })} onChange={respawn => onChange({ ...pill, respawn }, "pill-respawn")} />
  </div>
}

// the palette's card: the capsule, tilted, in its colour
export function MatrixPillThumb({ color }: { color: PillColor }) {
  const [light, mid, dark, glow] = color === "red" ? ["#ff9a9a", "#e3122a", "#7d0614", "#ff2b3d"] : ["#9ad2ff", "#1667e8", "#06307a", "#3d8bff"]
  return <span aria-hidden="true" className="relative flex h-9 w-9 items-center justify-center">
    <span className="block h-[12px] w-[30px] -rotate-[30deg] rounded-full" style={{ background: `linear-gradient(${light}, ${mid} 45%, ${dark})`, boxShadow: `0 0 7px ${glow}` }} />
  </span>
}
