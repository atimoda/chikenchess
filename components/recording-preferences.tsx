"use client"

import { useId, useSyncExternalStore } from "react"
import { StepSelect } from "@/components/ui/step-select"
import { useT } from "@/lib/i18n"
import {
  getRecordingPreferences,
  getServerRecordingPreferences,
  RECORDING_FORMAT_LABELS,
  RECORDING_FORMAT_OPTIONS,
  RECORDING_FPS_OPTIONS,
  RECORDING_QUALITY_LABELS,
  RECORDING_QUALITY_LEVELS,
  setRecordingPreference,
  subscribeRecordingPreferences,
  type RecordingFormat,
  type RecordingFps,
  type RecordingQuality,
} from "@/lib/screen-recorder"

export const useRecordingPreferences = () =>
  useSyncExternalStore(subscribeRecordingPreferences, getRecordingPreferences, getServerRecordingPreferences)

/** Recording settings shared by Preferências (globe, match, online, Creative) and the Pátio's Ajustes panel. */
export function RecordingFields({
  patio = false,
  rowClassName,
  selectClassName,
  checkboxClassName,
}: {
  patio?: boolean
  rowClassName: string
  selectClassName: string
  checkboxClassName: string
}) {
  const prefs = useRecordingPreferences()
  const t = useT()
  const id = useId()
  const Select = patio ? StepSelect : "select"
  return <>
    <div className={rowClassName}>
      <label htmlFor={`${id}-quality`}>{t("Qualidade do vídeo")}</label>
      <Select
        id={`${id}-quality`}
        aria-label={t("Qualidade do vídeo")}
        value={prefs.quality}
        onChange={e => setRecordingPreference("quality", e.target.value as RecordingQuality)}
        className={selectClassName}
      >
        {RECORDING_QUALITY_LEVELS.map(level => (
          <option key={level} value={level}>{t(RECORDING_QUALITY_LABELS[level])}</option>
        ))}
      </Select>
    </div>
    <div className={rowClassName}>
      <label htmlFor={`${id}-fps`}>{t("FPS do vídeo")}</label>
      <Select
        id={`${id}-fps`}
        aria-label={t("FPS do vídeo")}
        value={prefs.fps}
        onChange={e => setRecordingPreference("fps", Number(e.target.value) as RecordingFps)}
        className={selectClassName}
      >
        {RECORDING_FPS_OPTIONS.map(fps => (
          <option key={fps} value={fps}>{t("{n} FPS", { n: fps })}</option>
        ))}
      </Select>
    </div>
    <div className={rowClassName}>
      <label htmlFor={`${id}-format`}>{t("Formato do vídeo")}</label>
      <Select
        id={`${id}-format`}
        aria-label={t("Formato do vídeo")}
        value={prefs.format}
        onChange={e => setRecordingPreference("format", e.target.value as RecordingFormat)}
        className={selectClassName}
      >
        {RECORDING_FORMAT_OPTIONS.map(format => (
          <option key={format} value={format}>{format === "auto" ? t(RECORDING_FORMAT_LABELS[format]) : RECORDING_FORMAT_LABELS[format]}</option>
        ))}
      </Select>
    </div>
    <label className={rowClassName}>
      <span>{t("Áudio do jogo")}</span>
      <input
        type="checkbox"
        checked={prefs.gameAudio}
        onChange={e => setRecordingPreference("gameAudio", e.target.checked)}
        className={checkboxClassName}
      />
    </label>
    <label className={rowClassName}>
      <span>{t("Microfone")}</span>
      <input
        type="checkbox"
        checked={prefs.mic}
        onChange={e => setRecordingPreference("mic", e.target.checked)}
        className={checkboxClassName}
      />
    </label>
  </>
}

export function RecordingPreferences() {
  const t = useT()
  return (
    <div className="grid gap-2 border-t border-border/40 px-2 py-2 text-sm">
      <div className="text-xs font-medium text-muted-foreground">{t("Gravação de vídeo")}</div>
      <RecordingFields
        rowClassName="flex cursor-pointer items-center justify-between gap-5"
        selectClassName="rounded-md border border-border/60 bg-background px-1.5 py-0.5 text-sm"
        checkboxClassName="size-4 accent-primary"
      />
    </div>
  )
}
