"use client"

import { useId, useState, useSyncExternalStore } from "react"
import * as Popover from "@radix-ui/react-popover"
import { Settings2 } from "lucide-react"
import { Button } from "./ui/button"
import { FpsCounter, FpsPreferences } from "./fps-preferences"
import { QualityPreferences } from "./quality-preferences"
import { RecordingPreferences } from "./recording-preferences"
import { LanguageField } from "./language-select"
import { useT } from "@/lib/i18n"
import { getServerSimultaneousPulses, getSimultaneousPulses, setSimultaneousPulses, subscribeSimultaneousPulses } from "@/lib/music/pulse-preference"
import type { PowerDisplay } from "@/hooks/use-power-display"
import type { ChancePosition } from "@/hooks/use-chance-position"
import type { CrossfaderPosition } from "@/hooks/use-crossfader-position"
import type { SpectrogramMode } from "@/hooks/use-spectrogram-mode"

export function GamePreferences({
  display,
  onDisplayChange,
  chancePosition = "board",
  onChancePositionChange,
  spectrogramMode = "crossfader",
  onSpectrogramModeChange,
  crossfaderSync = true,
  onCrossfaderSyncChange,
  crossfaderPosition = "board",
  onCrossfaderPositionChange,
  awardAnimations = true,
  onAwardAnimationsChange,
  onCopyMatchLog,
  className,
}: {
  display?: PowerDisplay
  onDisplayChange?: (value: PowerDisplay) => void
  chancePosition?: ChancePosition
  onChancePositionChange?: (value: ChancePosition) => void
  spectrogramMode?: SpectrogramMode
  onSpectrogramModeChange?: (value: SpectrogramMode) => void
  crossfaderSync?: boolean
  onCrossfaderSyncChange?: (value: boolean) => void
  crossfaderPosition?: CrossfaderPosition
  onCrossfaderPositionChange?: (value: CrossfaderPosition) => void
  /** Flying eggs and the Best/Worst whistle when a move earns golden eggs. */
  awardAnimations?: boolean
  onAwardAnimationsChange?: (value: boolean) => void
  /** Copies the match's full log (moves, powers, Undo/Redo, egg rewards) for bug reports; resolves to whether it was copied. */
  onCopyMatchLog?: () => Promise<boolean>
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const t = useT()
  const simultaneousPulses = useSyncExternalStore(subscribeSimultaneousPulses, getSimultaneousPulses, getServerSimultaneousPulses)
  const titleId = useId()
  const switchLabelId = useId()
  const chanceLabelId = useId()
  const spectrogramLabelId = useId()
  const crossfaderLabelId = useId()
  const crossfaderPositionLabelId = useId()
  const awardLabelId = useId()
  const [matchLogCopy, setMatchLogCopy] = useState<"idle" | "copied" | "failed">("idle")
  const copyMatchLog = async () => {
    if (!onCopyMatchLog) return
    setMatchLogCopy(await onCopyMatchLog() ? "copied" : "failed")
    window.setTimeout(() => setMatchLogCopy("idle"), 2000)
  }
  return <><Popover.Root open={open} onOpenChange={setOpen} modal={false}>
    <Popover.Trigger asChild>
      <Button variant="outline" size="icon" aria-label={t("Preferências")} title={t("Preferências")} className={className}>
        <Settings2 className="size-4" />
      </Button>
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Content align="end" sideOffset={4} aria-labelledby={titleId}
        className="z-[200] max-h-[var(--radix-popover-content-available-height)] min-w-64 overflow-y-auto overscroll-contain rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
        <h2 id={titleId} className="px-2 py-1.5 text-sm font-medium">{t("Preferências")}</h2>
        <LanguageField rowClassName="flex cursor-pointer items-center justify-between gap-5 border-t border-border/40 px-2 py-2 text-sm"
          selectClassName="rounded-md border border-border/60 bg-background px-1.5 py-0.5 text-sm" />
        {display && onDisplayChange && <>
        <div className="flex items-center justify-between gap-5 px-2 py-2">
          <div><div className="text-sm font-medium" id={switchLabelId}>{t("Super-power")}</div>
            <div className="text-xs text-muted-foreground">{display === "cards" ? t("Modo cards") : t("Modo botões")}</div>
          </div>
          <button type="button" role="switch" aria-checked={display === "cards"} aria-labelledby={switchLabelId}
            onClick={() => onDisplayChange(display === "cards" ? "buttons" : "cards")}
            className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/25 transition-colors data-[checked=true]:bg-green-600 bg-zinc-700"
            data-checked={display === "cards"}>
            <span className="absolute left-0.5 top-0.5 size-[18px] rounded-full bg-white transition-transform" style={{ transform: display === "cards" ? "translateX(20px)" : undefined }} />
          </button>
        </div>
        <div className="flex items-center justify-between gap-5 px-2 py-2 border-t border-border/40">
          <div><div className="text-sm font-medium" id={chanceLabelId}>{t("Chance position")}</div>
            <div className="text-xs text-muted-foreground">{chancePosition === "board" ? t("Board's side") : t("Footer")}</div>
          </div>
          <button type="button" role="switch" aria-checked={chancePosition === "board"} aria-labelledby={chanceLabelId}
            onClick={() => onChancePositionChange?.(chancePosition === "board" ? "footer" : "board")}
            className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/25 transition-colors data-[checked=true]:bg-green-600 bg-zinc-700"
            data-checked={chancePosition === "board"}>
            <span className="absolute left-0.5 top-0.5 size-[18px] rounded-full bg-white transition-transform" style={{ transform: chancePosition === "board" ? "translateX(20px)" : undefined }} />
          </button>
        </div>
        <div className="flex items-center justify-between gap-5 px-2 py-2 border-t border-border/40">
          <div><div className="text-sm font-medium" id={spectrogramLabelId}>{t("Spectrogram")}</div>
            <div className="text-xs text-muted-foreground">{spectrogramMode === "widget" ? t("Widget") : t("as Crossfader background")}</div>
          </div>
          <button type="button" role="switch" aria-checked={spectrogramMode === "crossfader"} aria-labelledby={spectrogramLabelId}
            onClick={() => onSpectrogramModeChange?.(spectrogramMode === "widget" ? "crossfader" : "widget")}
            className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/25 transition-colors data-[checked=true]:bg-green-600 bg-zinc-700"
            data-checked={spectrogramMode === "crossfader"}>
            <span className="absolute left-0.5 top-0.5 size-[18px] rounded-full bg-white transition-transform" style={{ transform: spectrogramMode === "crossfader" ? "translateX(20px)" : undefined }} />
          </button>
        </div>
        <div className="flex items-center justify-between gap-5 px-2 py-2 border-t border-border/40">
          <div><div className="text-sm font-medium" id={crossfaderLabelId}>{t("Crossfader")}</div>
            <div className="text-xs text-muted-foreground">{crossfaderSync ? t("Sync with player's chance") : t("Manual only")}</div>
          </div>
          <button type="button" role="switch" aria-checked={crossfaderSync} aria-labelledby={crossfaderLabelId}
            onClick={() => onCrossfaderSyncChange?.(!crossfaderSync)}
            className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/25 transition-colors data-[checked=true]:bg-green-600 bg-zinc-700"
            data-checked={crossfaderSync}>
            <span className="absolute left-0.5 top-0.5 size-[18px] rounded-full bg-white transition-transform" style={{ transform: crossfaderSync ? "translateX(20px)" : undefined }} />
          </button>
        </div>
        <div className="flex items-center justify-between gap-5 px-2 py-2 border-t border-border/40">
          <div><div className="text-sm font-medium" id={crossfaderPositionLabelId}>{t("Crossfader position")}</div>
            <div className="text-xs text-muted-foreground">{crossfaderPosition === "board" ? t("Board's side") : t("Mixer")}</div>
          </div>
          <button type="button" role="switch" aria-checked={crossfaderPosition === "board"} aria-labelledby={crossfaderPositionLabelId}
            onClick={() => onCrossfaderPositionChange?.(crossfaderPosition === "board" ? "mixer" : "board")}
            className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/25 transition-colors data-[checked=true]:bg-green-600 bg-zinc-700"
            data-checked={crossfaderPosition === "board"}>
            <span className="absolute left-0.5 top-0.5 size-[18px] rounded-full bg-white transition-transform" style={{ transform: crossfaderPosition === "board" ? "translateX(20px)" : undefined }} />
          </button>
        </div>
        <div className="flex items-center justify-between gap-5 px-2 py-2 border-t border-border/40">
          <div><div className="text-sm font-medium" id={awardLabelId}>{t("Award animations")}</div>
            <div className="text-xs text-muted-foreground">{awardAnimations ? t("Flying eggs and sounds") : t("No flying eggs and sounds")}</div>
          </div>
          <button type="button" role="switch" aria-checked={awardAnimations} aria-labelledby={awardLabelId}
            onClick={() => onAwardAnimationsChange?.(!awardAnimations)}
            className="relative h-6 w-11 shrink-0 cursor-pointer rounded-full border border-white/25 transition-colors data-[checked=true]:bg-green-600 bg-zinc-700"
            data-checked={awardAnimations}>
            <span className="absolute left-0.5 top-0.5 size-[18px] rounded-full bg-white transition-transform" style={{ transform: awardAnimations ? "translateX(20px)" : undefined }} />
          </button>
        </div>
        </>}
        {onCopyMatchLog && <div className="flex items-center justify-between gap-5 border-t border-border/40 px-2 py-2">
          <div className="text-sm font-medium">{t("Match log")}</div>
          <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs hover:text-foreground" onClick={() => { void copyMatchLog() }}>
            <span aria-live="polite">{matchLogCopy === "copied" ? t("Copied") : matchLogCopy === "failed" ? t("Copy failed") : t("Copy")}</span>
          </Button>
        </div>}
        <label className="flex cursor-pointer items-center justify-between gap-5 border-t border-border/40 px-2 py-2 text-sm">
          {t("Pulsos simultâneos no tabuleiro")}
          <input type="checkbox" className="size-4 accent-primary" checked={simultaneousPulses}
            onChange={e => setSimultaneousPulses(e.target.checked)} />
        </label>
        <QualityPreferences />
        <FpsPreferences />
        <RecordingPreferences />
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root><FpsCounter /></>
}
