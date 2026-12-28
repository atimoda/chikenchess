"use client"

// Itens → Dinâmica pelo estado: an instrument's table of what her body is doing (lib/pigchicken/stance-dynamics.ts).
// One row per stance: the dynamic of the notes played in it (Pianississimo … Fortississimo) and, with the + at its
// right, the numbers of the instrument that change while she is in it (each one a slider, with an × to take it out).
// On an instrument whose Som is the Synth the + also offers the Synth's numbers (lib/pigchicken/hand-synth.ts).
import { X } from "lucide-react"
import { useT } from "@/lib/i18n"
import { cn } from "@/lib/utils"
import { StepSelect } from "@/components/ui/step-select"
import { PatioRange } from "@/components/ui/patio-range"
import { ResetArrow } from "@/components/ui/reset-arrow"
import { stanceParamMeta, type ItemDef } from "@/lib/pigchicken/items"
import { SYNTH_VOICE, isSynthKey } from "@/lib/pigchicken/hand-synth"
import { INTERVALS, intervalName, intervalNotes, isIntervalKey } from "@/lib/pigchicken/chord-intervals"
import { chordChoices } from "@/lib/pigchicken/guitar-ring"
import { INSTRUMENT_SCALES } from "@/lib/pigchicken/instrument-scales"
import { stanceParamLabel, stanceValueLabel } from "@/lib/pigchicken/stance-labels"
import { DYNAMICS, DYNAMIC_NAMES, STANCES, STANCE_LABELS, STANCE_PARAMS, type Dynamic, type Stance, type StanceParam, type StanceTable, withStanceSet } from "@/lib/pigchicken/stance-dynamics"

const BOX = "h-8 rounded-md border border-white/15 bg-[#0b110e]"

/** item: the instrument (a new number starts at its own value); base: the game's table, for what counts as changed. */
export function StanceEditor({ item, base, onChange }: { item: ItemDef; base: StanceTable; onChange: (fn: (table: StanceTable) => void) => void }) {
  const t = useT()
  // the Synth's numbers are offered only on an instrument that plays through it
  const synth = item.voice === SYNTH_VOICE
  // the Afinação only on an instrument that can play one of the Violão's scales, the Acorde only where the stance says
  // the chord (the horizontal ones and the Clavemusicum, which has its own kinds: `fine`)
  const ring = item.scales.some(s => INSTRUMENT_SCALES[s].stanceChords), fine = item.scales.includes("clave")
  const guitar = item.scales.some(s => s === "guitar" || s === "guitarRing" || s === "bass" || s === "bassRing")
  const same = (s: Stance) => JSON.stringify(item.stances[s]) === JSON.stringify(base[s])
  return (
    <>
      {STANCES.map(s => {
        const rule = item.stances[s], changed = !same(s), notes = rule.set.find(e => e.key === "pellets")?.value ?? item.pellets, free = STANCE_PARAMS.filter(k => k !== "damage" && (!isIntervalKey(k) || notes >= intervalNotes(k)) && (k !== "noteFan" || notes > 1) && ((k !== "slapPop" && k !== "palmMute") || item.voice === "ebass") && !rule.set.some(e => e.key === k) && (!isSynthKey(k) || synth) && (k !== "tuning" || guitar) && (k !== "chordType" || ring))
        return (
          <div key={s} className="grid gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className={cn("flex min-w-0 items-center gap-1", changed && "text-amber-300")}>
                {changed && <ResetArrow label={t(STANCE_LABELS[s])} onReset={() => onChange(table => { table[s] = structuredClone(base[s]) })} />}
                {t(STANCE_LABELS[s])}
              </span>
              <span className="flex shrink-0 items-center gap-1">
                <StepSelect aria-label={t("Dinâmica: {estado}", { estado: t(STANCE_LABELS[s]) })} value={rule.dyn} onChange={e => { const v = e.target.value as Dynamic; onChange(table => { table[s].dyn = v }) }} className={cn(BOX, "w-48 px-2")}>
                  {DYNAMICS.map(d => <option key={d} value={d}>{`${DYNAMIC_NAMES[d]} (${d})`}</option>)}
                </StepSelect>
                {/* a list that always shows +: picking a number adds it to this stance, at the instrument's own value */}
                <select aria-label={t("Alterar um parâmetro em {estado}", { estado: t(STANCE_LABELS[s]) })} title={t("Alterar um parâmetro do instrumento neste estado")} value="" disabled={!free.length}
                  onChange={e => { const k = e.target.value as StanceParam; if (k) onChange(table => { table[s].set = withStanceSet(table[s].set, k, item[k]) }) }}
                  className={cn(BOX, "w-8 cursor-pointer appearance-none text-center hover:border-primary disabled:opacity-40")}>
                  <option value="">+</option>
                  {free.map(k => <option key={k} value={k}>{t(stanceParamLabel(k))}</option>)}
                </select>
              </span>
            </div>
            {/* (a note's force is the Pátio's, the same in every stance: lib/pigchicken/note-force.ts) */}
            {rule.set.filter(e => e.key !== "damage" && (e.key !== "chordType" || ring)).map(({ key: k, value: v }) => {
              const m = stanceParamMeta(k)
              return (
                <div key={k} className="flex items-center gap-1 pl-3">
                  <div className="min-w-0 flex-1">
                    {isIntervalKey(k) || k === "chordType" ? (
                      <div className="flex items-center justify-between gap-2">
                        <span>{t(stanceParamLabel(k))}</span>
                        <StepSelect aria-label={t(stanceParamLabel(k))} value={v} onChange={e => { const n = Number(e.target.value); onChange(table => { table[s].set = withStanceSet(table[s].set, k, n) }) }} className={cn(BOX, "w-44 px-2")}>
                          {k === "chordType" ? chordChoices(fine, v).map(c => <option key={c.value} value={c.value}>{t(c.label)}</option>) : INTERVALS.map(n => <option key={n} value={n}>{intervalName(n, t)}</option>)}
                        </StepSelect>
                      </div>
                    ) : <PatioRange label={t(stanceParamLabel(k))} min={m.min} max={m.max} step={m.step} value={v} display={stanceValueLabel(k, v, t)}
                      onChange={n => onChange(table => { table[s].set = withStanceSet(table[s].set, k, n) })} />}
                  </div>
                  <button type="button" aria-label={t("Remover {label}", { label: t(stanceParamLabel(k)) })} title={t("Remover")} onClick={() => onChange(table => { table[s].set = withStanceSet(table[s].set, k, undefined) })}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/15 hover:border-primary"><X className="h-4 w-4" /></button>
                </div>
              )
            })}
          </div>
        )
      })}
    </>
  )
}
