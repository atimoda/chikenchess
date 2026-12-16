"use client"

import { PatioRange } from "@/components/ui/patio-range"
import { ResetArrow } from "@/components/ui/reset-arrow"
import { StepSelect } from "@/components/ui/step-select"
import type { ChickenArtSet, ChickenLook } from "@/lib/chicken/look-art"
import { BODY_MOVES, MOVEMENT_SPECIES, MOVE_IDS, movementFields, movementValue, setMovementValue, type AnimalClass, type BodyMove } from "@/lib/chicken/movement-editor"
import { CLASS_FACTOR_MAX, isClassBool, isClassCount, speciesParams } from "@/lib/chicken/species"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import type { BodyEdit } from "./body-editor"
import { RigPreview } from "./rig-preview"

type Props = { edit: BodyEdit; cls: AnimalClass; move: BodyMove }

export function movementChanged(edit: BodyEdit, cls: AnimalClass, move: BodyMove) {
  const { value, saved } = edit
  if (move === "lookUp") {
    const a = value.lookUp[cls], b = saved.lookUp[cls]
    return a.angle !== b.angle || a.x !== b.x || a.y !== b.y
  }
  return BODY_MOVES[move].keys.some(k => movementValue(value, cls, k) !== movementValue(saved, cls, k))
}

export function MovementPicker({ edit, cls, move, onPick }: Props & { onPick: (id: BodyMove) => void }) {
  const t = useT()
  return <div className="px-4 pt-3">
    <StepSelect aria-label={t("Movimento")} value={move} onChange={e => onPick(e.target.value as BodyMove)}
      className={cn("h-9 w-full rounded-md border border-primary/40 bg-[#182820] px-3 font-semibold", movementChanged(edit, cls, move) && "text-amber-300")}>
      {MOVE_IDS.map(id => <option key={id} value={id}>{t(BODY_MOVES[id].label)}{movementChanged(edit, cls, id) ? " •" : ""}</option>)}
    </StepSelect>
  </div>
}

function effective({ edit, cls }: Props) {
  return speciesParams(MOVEMENT_SPECIES[cls], edit.value.params, edit.value.classes)
}

export function MovementPreview(props: Props & { look: ChickenLook; art: ChickenArtSet | null }) {
  const { look, art, move } = props
  const wall = move === "cling"
  const airborne = ["jump", "airJump", "superJump", "broodJump", "airBroodJump", "fly", "fastFall", "throw", "push"].includes(move)
  return <RigPreview key={move} look={look} art={art} state="idle" demo={{ id: move, params: effective(props) }}
    width={wall ? 290 : 255} height={wall ? 560 : airborne ? 390 : 280} cling={wall ? -Math.PI / 2 : undefined}>
    {zoom => move !== "held" && <div className="absolute bg-primary/45" style={wall
      ? { top: -800, height: 1600, width: 2 / zoom }
      : { left: -800, width: 1600, height: 2 / zoom }} />}
  </RigPreview>
}

const number = (n: number) => String(Math.round(n * 1000) / 1000)

export function MovementControls(props: Props) {
  const t = useT()
  const { cls, edit, move } = props
  const applied = effective(props)
  return <section className="grid gap-1.5 px-4 py-3.5 [&_[data-patio-range]_.truncate]:whitespace-normal [&_[data-patio-range]_.truncate]:leading-tight">
    {movementFields(move).map(m => {
      const key = m.key, label = t(m.label)
      const value = movementValue(edit.value, cls, key), saved = movementValue(edit.saved, cls, key)
      const changed = value !== saved
      const set = (v: number | boolean) => edit.update(c => setMovementValue(c, cls, key, v), "movement:" + cls + ":" + key)
      if (m.type === "bool") return <div key={key} className="flex items-center gap-1 py-2">
        {changed && <ResetArrow label={label} onReset={() => set(!!saved)} />}
        <label className={cn("flex flex-1 cursor-pointer items-center justify-between gap-2", changed && "text-amber-300")} title={m.hint && t(m.hint)}>
          <span>{isClassBool(key) ? label : `${label} · ${t("Todas as classes")}`}</span>
          <input type="checkbox" checked={!!value} onChange={e => set(e.target.checked)} className="size-4 accent-[var(--primary)]" />
        </label>
      </div>
      if (m.type || typeof value !== "number" || typeof saved !== "number") return null
      const factor = cls !== "chi" && !isClassCount(key)
      const unit = m.unit ? " " + t(m.unit) : ""
      const name = factor ? t("{name} (× o valor da galinha)", { name: label }) : label
      const result = number(Number(applied[key])) + unit
      const hint = [factor && ("Chi " + edit.value.params[key] + unit + " × " + value + " → " + result), m.hint && t(m.hint)].filter(Boolean).join(" · ")
      return <PatioRange key={key} label={label} name={name} value={value} changed={changed} hint={hint}
        min={factor ? 0 : m.min} max={factor ? CLASS_FACTOR_MAX : m.max} step={factor ? .01 : m.step}
        display={factor ? <><span className="font-normal opacity-75">×{number(value)} Chi</span> · {result}</> : result}
        onChange={set} onReset={() => set(saved)} />
    })}
  </section>
}
