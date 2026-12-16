"use client"

import { useState } from "react"
import { StepSelect } from "@/components/ui/step-select"
import { PatioRange } from "@/components/ui/patio-range"
import { msg, useT } from "@/lib/i18n"
import { DOME_DOOR_GAP, DOME_DOOR_RANGE, DOME_LIMITS, domeMesh, domeVertexRange, domeWindows, moveDomeVertex, type DomeParams } from "@/lib/pigchicken/dome"

import { DomeArt } from "./dome-art"

const sliders = [
  { key: "thickness", label: msg("Espessura da estrutura"), unit: "" },
  { key: "transparency", label: msg("Transparência 1"), unit: "%" },
  { key: "transparency2", label: msg("Transparência 2"), unit: "%" },
  { key: "zoom", label: msg("Zoom interno"), unit: "%" },
] as const

const selectClass = "h-9 rounded-md border border-white/15 bg-[#0b110e] px-2"

export function DomeFields({ dome, id, onChange, onEnd }: {
  dome: DomeParams; id: string; onChange: (dome: DomeParams, step?: string) => void; onEnd: () => void
}) {
  const t = useT()
  const [mode, setMode] = useState<"windows" | "angles">("windows")
  const [vertex, setVertex] = useState(0)
  const windows = dome.windows ?? [...domeWindows(id, dome.windowPercent)]
  const selectCell = (i: number) => onChange({ ...dome, windows: windows.includes(i) ? windows.filter(index => index !== i) : [...windows, i] })
  const modeClass = "rounded-md border border-white/15 px-2 py-1.5 aria-pressed:border-primary aria-pressed:text-primary"
  return <>
    <div role="group" aria-label={t("Frente")} className="grid grid-cols-2 gap-1">
      <button type="button" aria-pressed={mode === "windows"} className={modeClass} onClick={() => setMode("windows")}>{t("Janelas")}</button>
      <button type="button" aria-pressed={mode === "angles"} className={modeClass} onClick={() => setMode("angles")}>{t("Ângulos")}</button>
    </div>
    <div className="relative aspect-[1000/580]">
      <DomeArt id={id} dome={dome} editor={{ mode, vertex, onCell: selectCell, onVertex: setVertex }} />
    </div>
    {mode === "angles" && <PatioRange key={vertex} label={t("Altura do vértice")} {...domeVertexRange(vertex)}
      value={domeMesh(dome).handles[vertex][1]} onChange={value => onChange(moveDomeVertex(dome, vertex, value), `vertex-${vertex}`)} onEnd={onEnd} />}
    {mode === "windows" && <>
      <PatioRange label={t("Células com transparência 2")} {...DOME_LIMITS.windowPercent} value={dome.windowPercent}
        display={dome.windows ? t("Manual") : `${dome.windowPercent}%`}
        onChange={windowPercent => onChange({ ...dome, windows: undefined, windowPercent }, "windowPercent")} onEnd={onEnd} />
      {dome.windows && <button type="button" className={modeClass} onClick={() => onChange({ ...dome, windows: undefined })}>{t("Automático")}</button>}
      <label className="flex items-center justify-between gap-2">
        <span>{t("Cor 2")}</span>
        <input type="color" value={dome.color2 ?? (dome.cover === "glass" ? "#a8d0cf" : "#b0b3b1")}
          onChange={e => onChange({ ...dome, color2: e.target.value }, "color2")} onBlur={onEnd} />
      </label>
    </>}
    <label className="grid gap-1">
      <span>{t("Portas")}</span>
      <StepSelect value={dome.doors} onChange={e => onChange({ ...dome, doors: e.target.value === "2" ? 2 : 1 })} className={selectClass}>
        <option value="1">1</option>
        <option value="2">2</option>
      </StepSelect>
    </label>
    <label className="grid gap-1">
      <span>{t("Formato da porta")}</span>
      <StepSelect value={dome.doorShape} className={selectClass}
        onChange={e => onChange({ ...dome, doorShape: e.target.value === "rounded" ? "rounded" : "round" })}>
        <option value="round">{t("Redonda")}</option>
        <option value="rounded">{t("Arredondada")}</option>
      </StepSelect>
    </label>
    <PatioRange label={dome.doors === 2 ? t("Porta esquerda") : t("Posição da porta")} min={DOME_DOOR_RANGE.min}
      max={dome.doors === 2 ? dome.doorRight - DOME_DOOR_GAP : DOME_DOOR_RANGE.max} value={dome.doorLeft} display={`${dome.doorLeft}%`}
      onChange={doorLeft => onChange({ ...dome, doorLeft }, "doorLeft")} onEnd={onEnd} />
    {dome.doors === 2 && <PatioRange label={t("Porta direita")} min={dome.doorLeft + DOME_DOOR_GAP}
      max={DOME_DOOR_RANGE.max} value={dome.doorRight} display={`${dome.doorRight}%`}
      onChange={doorRight => onChange({ ...dome, doorRight }, "doorRight")} onEnd={onEnd} />}
    <label className="grid gap-1">
      <span>{t("Estrutura")}</span>
      <StepSelect value={dome.frame} onChange={e => onChange({ ...dome, frame: e.target.value === "metal" ? "metal" : "wood" })} className={selectClass}>
        <option value="wood">{t("Madeira")}</option>
        <option value="metal">{t("Metal")}</option>
      </StepSelect>
    </label>
    <label className="grid gap-1">
      <span>{t("Cobertura")}</span>
      <StepSelect value={dome.cover} onChange={e => onChange({ ...dome, cover: e.target.value === "metal" ? "metal" : "glass" })} className={selectClass}>
        <option value="glass">{t("Vidro")}</option>
        <option value="metal">{t("Metal")}</option>
      </StepSelect>
    </label>
    {sliders.map(({ key, label, unit }) => (
      <PatioRange key={key} label={t(label)} {...DOME_LIMITS[key]} value={dome[key]} display={`${dome[key]}${unit}`}
        onChange={value => onChange({ ...dome, [key]: value }, key)} onEnd={onEnd} />
    ))}
    <label className="flex items-center justify-between gap-2">
      <span>{t("Travar zoom interno")}</span>
      <input type="checkbox" checked={dome.lockZoom} onChange={e => onChange({ ...dome, lockZoom: e.target.checked })}
        className="h-5 w-5 shrink-0 accent-[var(--primary)]" />
    </label>
  </>
}
