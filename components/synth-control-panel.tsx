"use client"

import type React from "react"
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, forwardRef } from "react"
import { Knob, LARGE_KNOB_SIZE } from "./knob"
import type { SquareEffects } from "@/lib/types"
import { cn, stableHtml } from "@/lib/utils"
import { LockKeyhole, Power } from "lucide-react"
import { Draggable } from "@/components/ui/draggable"
import { Resizable } from "re-resizable"
import { msg, useT } from "@/lib/i18n"
import { useWidgetResize } from "@/hooks/use-widget-resize"
import { WIDGET_MINIMIZED_CLASS, WidgetBackAnchor, WidgetMinimizeAnchor, WidgetTitleStrip } from "./widget-minimize"
import { MusicPlaybackViewport } from "./music-playback"
import { KnobPanelTitle, NoteParamsHostContext, type NoteParamsSelection } from "./music-note-params"
import type { DuckSource } from "./music-sound-design"
import { InstrumentParameters, paramsSection } from "./creative/instrument-parameters"
import { useParamsScope } from "@/hooks/use-params-scope"
import type { Arrangement } from "@/lib/music/arrangement"
import type { Instrument, InstrumentPerformanceEdit, MusicPiece } from '@/lib/music/model'
import { filterDialHertz, filterDialLabel, filterDialValue } from '@/lib/music/team-mixer'
import type { MusicMonitor, TrackFrame } from '@/lib/music/monitor'

const EMPTY_VOICE_VALUES: TrackFrame['values'] = {}
// Header height: below it the panel would hide its own title and controls.
const MIN_PANEL_HEIGHT = 80

interface SynthControlPanelProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onDrag" | "onDragStart" | "onDragEnd"> {
  selectedSquare: string | null
  selectedPieceInfo: string | null
  effects: SquareEffects
  onEffectChange: (effect: keyof SquareEffects, value: number) => void
  cityColor: string
  position?: { x: number; y: number }
  onPositionChange?: (pos: { x: number; y: number }) => void
  handleRef?: React.RefObject<HTMLDivElement | null>
  toggleRef?: React.RefObject<HTMLButtonElement | null>
  backRef?: React.RefObject<HTMLButtonElement | null>
  togglePortalized?: boolean
  isOn: boolean
  onToggle: () => void
  /** Folded down to its title strip (components/widget-minimize.tsx). */
  minimized?: boolean
  onMinimize?: () => void
  /** Deselects the piece, back to the Song & Instruments list. */
  onDeselect?: () => void
  /** Piece mute (loop on/off) and solo controls shown right-aligned on the FX title row. */
  loopOn?: boolean
  onLoopToggle?: () => void
  soloOn?: boolean
  onSoloToggle?: () => void
  playback?: React.ReactNode
  instrument?: Instrument | null
  onInstrumentChange?: (patch: InstrumentPerformanceEdit) => void
  pieceSvg?: string | null
  selectedStatus?: React.ReactNode
  monitor?: MusicMonitor
  monitorId?: string
  selectedPiece?: MusicPiece | null
  readOnly?: boolean
  readOnlyMessage?: string
  /** Song & Instruments view, shown while no piece is selected or `showSong` is set. */
  song?: React.ReactNode
  /** Keeps the Song & Instruments list with a piece selected (Piece Params closed). */
  showSong?: boolean
  /** Global Sections bar shown above the variation tabs in Piece Params. */
  sections?: React.ReactNode
  /** "midi" eye toggle for the list's MIDI strips. */
  songMidi?: { on: boolean; onToggle: () => void }
  /** Teammates offered as sidechain sources on the FX/MOD page. */
  duckSources?: readonly DuckSource[]
  /** Global form and the section picked in the Sections bar, for the Section scope. */
  arrangement?: Arrangement
  selectedSectionId?: string | null
}

export const SynthControlPanel = forwardRef<HTMLDivElement, SynthControlPanelProps>(({
  selectedSquare,
  selectedPieceInfo,
  effects,
  onEffectChange,
  cityColor,
  position,
  onPositionChange,
  handleRef,
  toggleRef,
  backRef,
  togglePortalized = false,
  isOn,
  onToggle,
  minimized = false,
  onMinimize,
  onDeselect,
  loopOn = false,
  onLoopToggle,
  soloOn = false,
  onSoloToggle,
  playback,
  instrument,
  onInstrumentChange,
  pieceSvg,
  selectedStatus,
  monitor,
  monitorId,
  selectedPiece,
  readOnly = false,
  readOnlyMessage = msg("Piece Params locked"),
  song,
  sections,
  showSong = false,
  songMidi: _songMidi,
  duckSources,
  arrangement,
  selectedSectionId,
  ...props
}, ref) => {
  const t = useT()
  const isStatic = props.style?.position === 'static'
  const resize = useWidgetResize({
    isStatic,
    left: false,
    minimized,
    position,
    onPositionChange,
    handleStyles: { bottom: { zIndex: 90, height: 10, bottom: 0, cursor: 'ns-resize' }, right: { zIndex: 90, width: 10, right: -5, cursor: 'ew-resize' }, bottomRight: { zIndex: 90, width: 16, height: 16, right: -6, bottom: -6, cursor: 'nwse-resize' } },
  })
  const contentViewportRef = useRef<HTMLDivElement>(null)
  const knobGridRef = useRef<HTMLDivElement>(null)
  const [midiVisualUpdatesEnabled, setMidiVisualUpdatesEnabled] = useState(true)
  // A note selected in the MIDI editor swaps the knob panel to its Note params.
  const [noteSelection, setNoteSelection] = useState<NoteParamsSelection | null>(null)
  const noteMode = !!noteSelection && !!playback
  const paramsSectionInfo = instrument ? paramsSection(arrangement, instrument, selectedSectionId) : null
  const params = useParamsScope(noteMode ? noteSelection : null, paramsSectionInfo?.id ?? null)
  // The section picked in the Sections bar opens the Section scope.
  const lastSection = useRef<string | null | undefined>(selectedSectionId)
  useEffect(() => { if (selectedSectionId && selectedSectionId !== lastSection.current) params.showSection(); lastSection.current = selectedSectionId }, [selectedSectionId, params])
  const songMode = !!song && (!selectedSquare || showSong)
  const panelStyle = {
    "--city-neon": cityColor,
  } as React.CSSProperties

  const localHandleRef = useRef<HTMLDivElement>(null)
  const effectiveHandleRef = handleRef || localHandleRef

  useEffect(() => {
    // The song list renders its own editors; only the Piece Params editor is watched here.
    if (isStatic || !isOn || songMode || minimized) {
      setMidiVisualUpdatesEnabled(true)
      return
    }
    const viewport = contentViewportRef.current
    if (!viewport || typeof IntersectionObserver === 'undefined') return

    setMidiVisualUpdatesEnabled(true)
    const editor = viewport.querySelector<HTMLElement>('[data-midi-visual-panel]')
    const observer = new window.IntersectionObserver(entries => {
      for (const entry of entries) {
        const visible = entry.isIntersecting && entry.intersectionRect.width > 0 && entry.intersectionRect.height > 0
        if (entry.target === editor) setMidiVisualUpdatesEnabled(visible)
      }
    }, { root: viewport, threshold: 0 })
    if (editor) observer.observe(editor)
    return () => observer.disconnect()
  }, [isStatic, isOn, selectedSquare, selectedPiece?.id, instrument?.pianoRolls.length, playback !== undefined, songMode, minimized])

  const subscribeMonitor = useCallback((listener: () => void) => monitor?.subscribe(listener) ?? (() => {}), [monitor])
  const readMonitorValues = useCallback(() => monitor && monitorId
    ? monitor.getSnapshot().tracks[monitorId]?.values ?? EMPTY_VOICE_VALUES
    : EMPTY_VOICE_VALUES, [monitor, monitorId])
  const monitorValues = useSyncExternalStore(subscribeMonitor, readMonitorValues, () => EMPTY_VOICE_VALUES)

  const widgetBorderColor = !isOn 
    ? "rgba(255,255,255,0.1)" 
    : "rgba(255,255,255,0.3)"

  return (
    <Draggable
      data-widget="piece"
      ref={ref}
      position={position}
      onDrag={onPositionChange}
      handleRef={effectiveHandleRef}
      dragFromBackground
      className={cn(
        "pointer-events-auto", // Remove z-50 and visual styles from container
        props.className
      )}
      style={{
        ...props.style,
        zIndex: undefined // Ensure no z-index on container
      }}
      {...props}
    >
      <Resizable
        defaultSize={{ width: 340, height: '72vh' }}
        size={isStatic ? { width: '100%', height: 'auto' } : undefined}
        minWidth={isStatic ? '100%' : 340}
        maxWidth={isStatic ? '100%' : '92vw'}
        // Free resize: wider shows more knobs per row; the content scrolls inside when the panel is short.
        minHeight={isStatic ? 'auto' : MIN_PANEL_HEIGHT}
        maxHeight={isStatic ? undefined : '90vh'}
        {...resize}
        handleWrapperStyle={{ zIndex: 90 }}
        handleComponent={{ bottom: minimized ? undefined : <div className="pointer-events-none absolute bottom-1 left-1/2 h-1 w-8 -translate-x-1/2 rounded-full bg-white/35" />, right: <div data-no-drag="true" className="h-full w-full" />, bottomRight: <div data-no-drag="true" className="h-full w-full" />, top: <div data-no-drag="true" className="h-full w-full" />, topRight: <div data-no-drag="true" className="h-full w-full" /> }}
        className={cn('relative flex flex-col', isStatic && 'w-full', minimized && WIDGET_MINIMIZED_CLASS)}
      >
      {/* Widget Background/Box - z-50 */}
      <div 
        className={cn(
            "absolute inset-0 z-50 rounded-md transition-all duration-300",
            isOn ? "border bg-black/80 backdrop-blur-md opacity-100" : "border bg-black/60 backdrop-blur-sm opacity-60",
            "border-white/30",
        )}
        style={{
            ...panelStyle,
            borderColor: widgetBorderColor,
            boxShadow: isOn && selectedSquare ? `0 0 20px ${cityColor}40` : "none",
        }}
      />

      {/* Toggle Button (On/Off) - Top Left - z-70 */}
      <button
        aria-label={isOn ? t('Desligar Partitura') : t('Ligar Partitura')}
        aria-hidden={togglePortalized || undefined}
        tabIndex={togglePortalized ? -1 : 0}
        ref={toggleRef}
        className={cn(
          "absolute w-8 h-8 bg-background border rounded-full flex items-center justify-center transition-all z-70 shadow-md group cursor-pointer hover:text-[#60a5fa]",
          togglePortalized && "invisible pointer-events-none",
          !isOn && "hover:drop-shadow-[0_0_8px_#60a5fa]",
          isOn ? "text-[var(--city-neon)]" : "text-white",
        )}
        style={{ 
          ...panelStyle,
          borderColor: widgetBorderColor,
          backgroundColor: isOn ? undefined : "color-mix(in srgb, var(--background) 50%, transparent)",
          top: -5, 
          left: -8,
          boxShadow: isOn ? `0 0 10px ${cityColor}40` : "none"
        }}
        onClick={(e) => {
          e.stopPropagation()
          onToggle()
        }}
      >
        <Power className={cn("w-4 h-4", isOn ? "drop-shadow-[0_0_8px_currentColor]" : "")} />
      </button>

      {onMinimize && <WidgetMinimizeAnchor name="Score" minimized={minimized} onToggle={onMinimize} isOn={isOn} portalized={togglePortalized} />}
      {!songMode && onDeselect && <WidgetBackAnchor buttonRef={backRef} onBack={onDeselect} isOn={isOn} portalized={togglePortalized} />}

      {/* Invisible Drag Handle Header - z-60 */}
      <div 
        ref={effectiveHandleRef}
        className="absolute inset-x-0 top-0 h-8 z-60"
      />

      <WidgetTitleStrip dimmed={!isOn} className={!songMode && onDeselect ? "pr-10" : undefined}>{songMode ? t('Score') : minimized && selectedSquare ? selectedPieceInfo ?? t('Instrumento') : t('FX')}</WidgetTitleStrip>

      {/* Main Content - z-50 */}
      {!minimized && <div ref={contentViewportRef} inert={readOnly} aria-disabled={readOnly || undefined} className={cn("relative z-50 max-w-full px-2.5", isStatic ? "w-full max-h-none overflow-visible pb-2.5 pt-1" : "flex-1 w-full min-h-0 overflow-hidden pt-0.5 pb-0", !isOn && "opacity-50 grayscale")} style={panelStyle}>
        <div className={cn("flex flex-col gap-3", !isStatic && (songMode ? "h-full min-h-0 overflow-hidden" : "scrollbar-hide h-full min-h-0 overflow-y-auto pb-2.5"))}>
          <style jsx global>{`
            .scrollbar-hide::-webkit-scrollbar {
              display: none;
            }
            .scrollbar-hide {
              -ms-overflow-style: none;
              scrollbar-width: none;
            }
          `}</style>
          {/* The tab strip already keeps 13 px of pin headroom above it. */}
          {isOn && sections && !songMode && <div className="-mb-1 flex-none">{sections}</div>}
          {!songMode && <div className="flex items-center gap-3 px-1 min-h-11 relative -mb-2">
            {pieceSvg && selectedSquare ? <div className="w-11 h-11 shrink-0 rounded border border-white/20 bg-white/10 p-1" aria-hidden="true" dangerouslySetInnerHTML={stableHtml(pieceSvg)} /> : <div className="w-11 h-11 shrink-0 rounded border border-white/10 bg-white/5" />}
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-mono font-bold text-white transition-colors duration-300">{selectedSquare ? selectedPieceInfo ?? t('Instrumento') : t('No piece selected')}</h2>
              {selectedSquare && <span className="flex items-center gap-1 text-[10px] font-mono text-white/50"><span>{selectedSquare}</span>{isOn&&selectedStatus&&<><span>·</span>{selectedStatus}</>}</span>}
            </div>
            {selectedSquare && (onLoopToggle || onSoloToggle) && <div className="flex shrink-0 items-center self-center">
              {onLoopToggle && <button type="button" className={cn('w-5 h-6 cursor-pointer bg-transparent p-0 font-mono text-[10px] font-semibold leading-none', !loopOn ? 'text-white' : 'text-[#849389] hover:text-white/80')}
                aria-label={loopOn ? t('Mute the piece') : t('Unmute the piece')} title={loopOn ? t('Mute') : t('Unmute')} aria-pressed={!loopOn} onClick={onLoopToggle}>M</button>}
              {onSoloToggle && <button type="button" className={cn('w-5 h-6 cursor-pointer bg-transparent p-0 font-mono text-[10px] font-semibold leading-none', soloOn ? 'text-white' : 'text-[#849389] hover:text-white/80')}
                aria-label={soloOn ? t('Disable solo') : t('Enable solo')} title={t('Solo')} aria-pressed={soloOn} onClick={onSoloToggle}>S</button>}
            </div>}
          </div>}
          {playback && !songMode && <div className="flex flex-none flex-col">
            <NoteParamsHostContext.Provider value={setNoteSelection}>
              <MusicPlaybackViewport visualUpdatesEnabled={isStatic || midiVisualUpdatesEnabled} pieceParamsLayout={!isStatic}>
                {playback}
              </MusicPlaybackViewport>
            </NoteParamsHostContext.Provider>
          </div>}
          {songMode ? song : instrument ? <div className={cn("flex-none pb-2 -mt-2", (!selectedSquare && isOn) && "opacity-50 pointer-events-none grayscale", !isOn && "pointer-events-none")}>
            <InstrumentParameters variant="match" updateMode="on-release" instrument={instrument} effects={effects}
              updateInstrument={patch => onInstrumentChange?.(patch as InstrumentPerformanceEdit)}
              updateEffects={patch => { for (const [key, value] of Object.entries(patch)) if (value !== undefined) onEffectChange(key as keyof SquareEffects, value as number) }}
              duckSources={duckSources} tab={params.tab} onTab={params.setTab} scope={params.scope} onScope={params.setScope}
              section={paramsSectionInfo} noteSelection={noteMode ? noteSelection : null}
              monitorValues={{ gain: monitorValues.gain, pan: monitorValues.pan, delay: monitorValues.delay, lpf: monitorValues.lpf, room: monitorValues.room }} />
          </div> : <section aria-label={t('Piece params')} className="flex flex-none flex-col">
            <KnobPanelTitle noteMode={false} />
            {/* Without an instrument (no piece selected) only the square's effects are shown. */}
            <div ref={knobGridRef} className={cn("grid grid-cols-5 gap-x-2 gap-y-[13px] py-2", (!selectedSquare && isOn) && "opacity-50 pointer-events-none grayscale", !isOn && "pointer-events-none")}>
              <Knob labelPosition="bottom" size={LARGE_KNOB_SIZE} label="GAIN" value={effects.gain} min={0} max={2} monitorValue={monitorValues.gain} updateMode="on-release" onChange={v => onEffectChange("gain", v)} neon={isOn} />
              <Knob labelPosition="bottom" size={LARGE_KNOB_SIZE} label="PITCH" value={effects.pitch} min={0.5} max={2} updateMode="on-release" onChange={v => onEffectChange("pitch", v)} neon={isOn} />
              <Knob labelPosition="bottom" size={LARGE_KNOB_SIZE} label="PAN" value={effects.pan} min={-1} max={1} monitorValue={monitorValues.pan === undefined ? undefined : monitorValues.pan * 2 - 1} updateMode="on-release" onChange={v => onEffectChange("pan", v)} neon={isOn} />
              <Knob labelPosition="bottom" size={LARGE_KNOB_SIZE} label="DELAY" value={effects.delay} min={0} max={1} monitorValue={monitorValues.delay} updateMode="on-release" onChange={v => onEffectChange("delay", v)} neon={isOn} />
              <Knob labelPosition="bottom" size={LARGE_KNOB_SIZE} label="LPF / HPF" value={filterDialValue(effects.lpf, effects.hpf)} min={-1} max={1} step={.01} formatValue={filterDialLabel} updateMode="on-release"
                monitorValue={monitorValues.lpf !== undefined && Number.isFinite(monitorValues.lpf) ? filterDialValue(monitorValues.lpf) : undefined}
                onChange={value => { onEffectChange("lpf", value < 0 ? filterDialHertz(value) : 20000); onEffectChange("hpf", value > 0 ? filterDialHertz(value) : 0) }} neon={isOn} />
              <Knob labelPosition="bottom" size={LARGE_KNOB_SIZE} label="REVERB" value={effects.reverb} min={0} max={1} monitorValue={monitorValues.room} updateMode="on-release" onChange={v => onEffectChange("reverb", v)} neon={isOn} />
              <Knob labelPosition="bottom" size={LARGE_KNOB_SIZE} label="DECAY" value={effects.decay} min={0.01} max={2} updateMode="on-release" onChange={v => onEffectChange("decay", v)} neon={isOn} />
            </div>
          </section>}
        </div>
      </div>}
      {!minimized && isOn && readOnly && <div className={cn("absolute inset-0 z-[65] flex items-center justify-center rounded-md bg-black/35", isStatic ? "touch-pan-y" : "touch-none")}>
        <div className="pointer-events-none flex items-center gap-2 rounded-lg border border-white/20 bg-black/90 p-4 text-sm text-white">
          <LockKeyhole className="h-5 w-5" />{t(readOnlyMessage)}
        </div>
      </div>}
      {!isOn && <div className={cn("absolute inset-0 z-[65]", props.style?.position === 'static' ? "touch-pan-y" : "touch-none")} aria-hidden="true" />}
      </Resizable>
    </Draggable>
  )
})

SynthControlPanel.displayName = "SynthControlPanel"
