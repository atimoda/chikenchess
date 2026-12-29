"use client"

// The Editar panel of a Jogo musical (lib/pigchicken/lessons/): which game it is, its own numbers (each game lists its
// fields, lessons/types.ts), what helps the player, and what a round done and the win do.
import { useState, type ReactNode } from "react"
import { PatioDisclosure } from "@/components/ui/patio-disclosure"
import { PatioRange } from "@/components/ui/patio-range"
import { PatioSelect } from "@/components/ui/patio-select"
import { useT } from "@/lib/i18n"
import { LESSONS, defaultLesson } from "@/lib/pigchicken/lessons"
import { fieldsOf } from "@/lib/pigchicken/lessons/core"
import { LESSON_IDS, type FieldGroup, type LessonField, type LessonId, type LessonParams, type LessonValue } from "@/lib/pigchicken/lessons/types"
import type { WinEvent } from "@/lib/pigchicken/win-event"
import { WinEventFields } from "./win-event-fields"

export function LessonFields({ lesson, onChange, onEnd, onTest }: {
  lesson: LessonParams; onChange: (lesson: LessonParams, step: string) => void; onEnd?: () => void; onTest?: (event: WinEvent) => void
}) {
  const t = useT(), game = LESSONS[lesson.game], [open, setOpen] = useState("")
  const set = (key: string, value: LessonValue) => onChange({ ...lesson, v: { ...lesson.v, [key]: value } }, `lesson-${key}`)
  const written = (f: LessonField & { kind: "range" }, v: number) => !v && f.zero ? t(f.zero)
    : f.unit === "s" ? `${v.toLocaleString(undefined, { maximumFractionDigits: 2 })} s` : f.unit === "bpm" ? `${v} bpm` : f.unit === "%" ? `${v}%` : f.unit === "cents" ? t("{n} centésimos", { n: v }) : undefined
  const field = (f: LessonField) => {
    const v = lesson.v[f.key]
    if (f.kind === "range") return <PatioRange key={f.key} label={t(f.label)} hint={f.hint && t(f.hint)} min={f.min} max={f.max} step={f.step} value={v as number} display={written(f, v as number)} changed={v !== f.value}
      onEnd={onEnd} onReset={() => set(f.key, f.value)} onChange={n => set(f.key, n)} />
    if (f.kind === "select") return <PatioSelect key={f.key} label={t(f.label)} value={v as string} options={Object.fromEntries(Object.entries(f.options).map(([k, label]) => [k, t(label)]))} onChange={k => set(f.key, k)} />
    if (f.kind === "steps") return <div key={f.key} className="rounded-md bg-[#22302a] px-3 py-2">
      <div className="mb-2">{t(f.label)}</div>
      <div className="grid gap-1" style={{ gridTemplateColumns: "repeat(8, minmax(0, 1fr))" }}>
        {Array.from({ length: f.steps }, (_, i) => { const on = ((v as number) >> i & 1) === 1; return <button key={i} type="button" aria-label={String(i + 1)} aria-pressed={on} onClick={() => { const next = (v as number) ^ (1 << i); if (next) set(f.key, next) }}
          className={`h-7 rounded-sm ${on ? "bg-[var(--primary)]" : i % 4 ? "bg-[#33443c]" : "bg-[#445a50]"}`} /> })}
      </div>
    </div>
    return <label key={f.key} className="flex h-10 items-center justify-between gap-3 rounded-md bg-[#22302a] px-3" title={f.hint && t(f.hint)}>
      <span>{t(f.label)}</span>
      <input type="checkbox" checked={v as boolean} onChange={e => set(f.key, e.target.checked)} className="h-5 w-5 accent-[var(--primary)]" />
    </label>
  }
  const shown = fieldsOf(game).filter(f => !f.when || f.when(lesson.v)), of = (group: FieldGroup) => shown.filter(f => (f.group ?? "game") === group).map(field)
  const group = (id: string, title: string, children: ReactNode[]) => children.length > 0 && <PatioDisclosure title={title} open={open === id} onToggle={on => setOpen(was => on ? id : was === id ? "" : was)}>
    {open === id && <div className="grid gap-field px-1 pb-2">{children}</div>}
  </PatioDisclosure>
  return <div className="grid min-w-0 gap-field">
    <PatioSelect<LessonId> label={t("Jogo")} value={lesson.game} options={Object.fromEntries(LESSON_IDS.map(id => [id, t(LESSONS[id].label)])) as Record<LessonId, string>}
      onChange={id => onChange({ ...defaultLesson(id), clear: lesson.clear, win: lesson.win }, "lesson-game")} />
    {of("game")}
    {group("music", t("Música"), of("music"))}
    {group("help", t("Ajuda"), of("help"))}
    <WinEventFields title={t("Ao completar uma rodada")} name="clear" value={lesson.clear} onEnd={onEnd} onTest={onTest && (() => onTest(lesson.clear))} onChange={(clear, step) => onChange({ ...lesson, clear }, step)} />
    <WinEventFields title={t("Ao vencer")} name="win" value={lesson.win} onEnd={onEnd} onTest={onTest && (() => onTest(lesson.win))} onChange={(win, step) => onChange({ ...lesson, win }, step)} />
  </div>
}
