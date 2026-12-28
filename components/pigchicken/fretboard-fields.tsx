"use client"

// The Editar panel of a Braço do violão (lib/pigchicken/fretboard.ts).
import { PatioRange } from "@/components/ui/patio-range"
import { useT } from "@/lib/i18n"
import { FRETBOARD_LIMITS, defaultFretboard, type FretboardParams } from "@/lib/pigchicken/fretboard"

export function FretboardFields({ fretboard, onChange, onEnd }: { fretboard: FretboardParams; onChange: (fretboard: FretboardParams, step: string) => void; onEnd?: () => void }) {
  const t = useT(), standard = defaultFretboard()
  const range = (key: keyof FretboardParams, label: string, hint: string) => <PatioRange label={label} hint={hint} min={FRETBOARD_LIMITS[key][0]} max={FRETBOARD_LIMITS[key][1]} value={fretboard[key]} changed={fretboard[key] !== standard[key]}
    onEnd={onEnd} onReset={() => onChange({ ...fretboard, [key]: standard[key] }, `fretboard-${key}`)} onChange={v => onChange({ ...fretboard, [key]: v }, `fretboard-${key}`)} />
  return <div className="grid gap-field">
    {range("rounds", t("Rodadas"), t("Quantas notas é preciso achar no braço inteiro para ganhar a chave. Cada rodada é um grau diferente do tom."))}
    {range("misses", t("Erros até quebrar"), t("Quantas notas erradas o braço aguenta no jogo inteiro. Na última, ele quebra."))}
  </div>
}
