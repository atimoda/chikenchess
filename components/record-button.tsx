"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useT } from "@/lib/i18n"
import {
  formatRecordingDuration,
  getRecorderSnapshot,
  getServerRecorderSnapshot,
  startRecording,
  stopRecording,
  subscribeRecorderError,
  subscribeRecorderState,
} from "@/lib/screen-recorder"

export function useRecorderState() {
  return useSyncExternalStore(subscribeRecorderState, getRecorderSnapshot, getServerRecorderSnapshot)
}

export function RecordButton({
  className,
  variant = "outline",
  patio = false,
}: {
  className?: string
  variant?: "outline" | "ghost"
  /** Matches the Pátio header buttons (`patio-header-btn`). */
  patio?: boolean
}) {
  const t = useT()
  const state = useRecorderState()
  const [now, setNow] = useState(() => Date.now())
  const recording = state.phase === "recording"
  const busy = state.phase === "starting" || state.phase === "stopping"

  useEffect(() => subscribeRecorderError(message => { toast.error(t(message)) }), [t])

  useEffect(() => {
    if (!recording || state.startedAt === null) return
    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(id)
  }, [recording, state.startedAt])

  const handleClick = async () => {
    if (busy) return
    if (recording) {
      stopRecording()
      return
    }
    const result = await startRecording()
    if (result.error) toast.error(t(result.error))
    else if (result.warning) toast.warning(t(result.warning))
  }

  const label = recording ? t("Parar gravação") : t("Gravar vídeo")
  const elapsed = recording && state.startedAt !== null ? formatRecordingDuration(now - state.startedAt) : null

  const icon = recording
    ? <span aria-hidden="true" className="size-2.5 shrink-0 rounded-[2px] bg-red-500 motion-safe:animate-pulse" />
    : <span aria-hidden="true" className="flex size-4 shrink-0 items-center justify-center rounded-full border-[1.5px] border-current"><span className="size-2 rounded-full bg-red-500" /></span>

  if (patio) {
    return (
      <button
        type="button"
        disabled={busy}
        aria-label={label}
        aria-pressed={recording}
        title={label}
        onClick={() => { void handleClick() }}
        className={cn(
          "patio-header-btn inline-flex h-9 shrink-0 items-center justify-center rounded-md border transition-colors",
          recording
            ? "gap-1.5 border-red-500/80 bg-red-500/15 px-2.5 text-red-200 hover:border-red-400 hover:bg-red-500/25 hover:text-white"
            : "w-9 border-white/15 text-[#b9c7b9] hover:border-red-400/80 hover:text-white",
          busy && "opacity-60",
          className,
        )}
      >
        {icon}
        {elapsed && <span className="font-mono text-[11px] leading-none tabular-nums">{elapsed}</span>}
      </button>
    )
  }

  return (
    <Button
      type="button"
      variant={variant}
      size={recording ? "default" : "icon"}
      disabled={busy}
      aria-label={label}
      aria-pressed={recording}
      title={label}
      onClick={() => { void handleClick() }}
      className={cn(
        "cursor-pointer",
        className,
        recording && "h-9 w-auto gap-1.5 border-red-500/80 bg-red-500/15 px-2.5 text-red-200 hover:border-red-400 hover:bg-red-500/25 hover:text-white hover:shadow-[0_0_10px_rgba(239,68,68,0.45)]",
      )}
    >
      {icon}
      {elapsed && <span className="font-mono text-[11px] leading-none tabular-nums">{elapsed}</span>}
    </Button>
  )
}
