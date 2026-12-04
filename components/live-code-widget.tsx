"use client"

import type React from "react"
import { useRef, forwardRef, useState } from "react"
import { cn } from "@/lib/utils"
import { Power, Copy, Check } from "lucide-react"
import { Draggable } from "@/components/ui/draggable"
import { toast } from "sonner"
import { useT } from "@/lib/i18n"
import type { CityData } from "@/lib/cities-data"

import { Resizable } from "re-resizable"
import { useWidgetResize } from "@/hooks/use-widget-resize"
import { WIDGET_MINIMIZED_CLASS, WidgetMinimizeAnchor, WidgetTitleStrip } from "./widget-minimize"

interface LiveCodeWidgetProps extends React.HTMLAttributes<HTMLDivElement> {
  pattern: string
  city: CityData
  cityColor: string
  position?: { x: number; y: number }
  onPositionChange?: (pos: { x: number; y: number }) => void
  handleRef?: React.RefObject<HTMLDivElement | null>
  toggleRef?: React.RefObject<HTMLButtonElement | null>
  togglePortalized?: boolean
  isOn: boolean
  onToggle: () => void
  /** Folded down to its title strip (components/widget-minimize.tsx). */
  minimized?: boolean
  onMinimize?: () => void
  isPlaying: boolean
  playback?: React.ReactNode
  stockfishDebugOn: boolean
  onToggleStockfishDebug?: () => void
  botControlOn?: boolean
  onToggleBotControl?: () => void
  onForceWin?: () => void
  onGetEggs?: () => void
  onShowTopMoves?: (button: HTMLButtonElement) => void
  topMovesDisabled?: boolean
  codeVisible?: boolean
  onToggleCodeVisible?: () => void
  pieceDebugOn: boolean
  onTogglePieceDebug: () => void
}

export const LiveCodeWidget = forwardRef<HTMLDivElement, LiveCodeWidgetProps>(({
  pattern,
  city: _city,
  cityColor,
  position,
  onPositionChange,
  handleRef,
  toggleRef,
  togglePortalized = false,
  isOn,
  onToggle,
  minimized = false,
  onMinimize,
  isPlaying: _isPlaying,
  playback,
  stockfishDebugOn,
  onToggleStockfishDebug,
  botControlOn = false,
  onToggleBotControl,
  onForceWin,
  onGetEggs,
  onShowTopMoves,
  topMovesDisabled = false,
  codeVisible = true,
  onToggleCodeVisible,
  pieceDebugOn,
  onTogglePieceDebug,
  ...props
}, ref) => {
  const t = useT()
  // Remove onDrag from props to avoid type conflict with Draggable's onDrag
  const { onDrag: _onDrag, ...restProps } = props as any

  const [copied, setCopied] = useState(false)

  const panelStyle = {
    "--city-neon": cityColor,
  } as React.CSSProperties

  const localHandleRef = useRef<HTMLDivElement>(null)
  const effectiveHandleRef = handleRef || localHandleRef

  const widgetBorderColor = !isOn 
    ? "rgba(255,255,255,0.1)" 
    : "rgba(255,255,255,0.3)"

  const handleCopy = () => {
    navigator.clipboard.writeText(pattern)
    setCopied(true)
    toast.success(t("Code copied to clipboard!"), {
      description: t("Paste it into strudel.cc to jam.")
    })
    setTimeout(() => setCopied(false), 2000)
  }

  const resize = useWidgetResize({ isStatic: props.style?.position === 'static', left: true, minimized, position, onPositionChange })

  return (
    <Draggable
      data-widget="strudel"
      ref={ref}
      position={position}
      onDrag={onPositionChange}
      handleRef={effectiveHandleRef}
      dragFromBackground
      className={cn(
        "pointer-events-auto",
        props.className
      )}
      style={{
        ...props.style,
        zIndex: undefined
      }}
      {...restProps}
    >
      <Resizable
        defaultSize={{
          width: 180,
          height: 200,
        }}
        size={props.style?.position === 'static' ? { width: '100%', height: 200 } : undefined}
        minWidth={150}
        minHeight={200}
        {...resize}
        className={cn("relative", minimized && WIDGET_MINIMIZED_CLASS)}
      >
      {/* Widget Background/Box - z-50 */}
      <div 
        className={cn(
            "absolute inset-0 z-50 rounded-md transition-all duration-300",
            isOn ? "border bg-black/80 backdrop-blur-md opacity-100" : "border bg-black/60 backdrop-blur-sm opacity-60",
            "border-white/30"
        )}
        style={{
            ...panelStyle,
            borderColor: widgetBorderColor,
            boxShadow: isOn ? `0 0 20px ${cityColor}40` : "none",
        }}
      />

      {/* Toggle Button (On/Off) - Top Left - z-70 */}
      <button
        aria-label={isOn ? t('Desligar Debug') : t('Ligar Debug')}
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

      {onMinimize && <WidgetMinimizeAnchor name="Debug" minimized={minimized} onToggle={onMinimize} isOn={isOn} portalized={togglePortalized} />}

      {/* Copy Button - Top Right - z-80 (Higher than Handle) */}
      <button
        aria-label={t('Copy Strudel code')}
        className={cn(
          "absolute top-1.5 right-2 p-1 rounded-md transition-all z-[80] group hover:bg-white/10",
          (!isOn || minimized) && "pointer-events-none opacity-0"
        )}
        onClick={(e) => {
          e.stopPropagation()
          handleCopy()
        }}
        title={copied ? t("copied!") : t("copy strudel code")}
      >
        <span className={cn(
          "pointer-events-none absolute right-full top-1/2 mr-0 -translate-y-1/2 whitespace-nowrap rounded bg-black/90 px-1.5 py-1 font-mono text-[9px] text-white transition-opacity",
          copied ? "opacity-100" : "opacity-0 group-hover:opacity-100"
        )}>
          {copied ? t("copied!") : t("copy strudel code")}
        </span>
        {copied ? (
          <Check className="w-3.5 h-3.5 text-green-400" />
        ) : (
          <Copy className="w-3.5 h-3.5 text-muted-foreground group-hover:text-white" />
        )}
      </button>

      {/* Invisible Drag Handle Header - z-60 */}
      <div 
        ref={effectiveHandleRef}
        className="absolute inset-x-0 top-0 h-8 z-60"
      />

      {/* Main Content - z-50 */}
      {minimized ? <WidgetTitleStrip dimmed={!isOn}>DEBUG</WidgetTitleStrip> : <div className={cn("relative z-50 px-2.5 py-2.5 w-full h-full min-h-0 flex flex-col overflow-hidden", !isOn && "opacity-50 grayscale")}>
        <div className="flex flex-col gap-3 flex-1 min-h-0 overflow-hidden">
          <div className="flex items-center justify-center mb-2 px-1 h-4 relative w-full shrink-0">
             <span className={cn(
               "text-xs font-mono font-bold uppercase tracking-wider transition-colors duration-300 text-center",
               "text-white"
             )}>
                DEBUG
             </span>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={pieceDebugOn}
              onClick={event => { event.stopPropagation(); onTogglePieceDebug() }}
              className={cn("rounded border px-2 py-1 font-mono text-[10px] transition-colors", pieceDebugOn ? "border-sky-300/70 bg-sky-300/15 text-sky-200" : "border-white/25 text-white/70 hover:border-white/60 hover:text-white")}
            >{t('Piece')}</button>
            {onToggleStockfishDebug && <button
              type="button"
              aria-pressed={stockfishDebugOn}
              onClick={event => { event.stopPropagation(); onToggleStockfishDebug() }}
              className={cn("rounded border px-2 py-1 font-mono text-[10px] transition-colors", stockfishDebugOn ? "border-emerald-400/70 bg-emerald-400/20 text-emerald-300" : "border-white/25 text-white/70 hover:border-white/60 hover:text-white")}
            >Stockfish</button>}
            {onToggleBotControl && <button
              type="button"
              aria-pressed={botControlOn}
              onClick={event => { event.stopPropagation(); onToggleBotControl() }}
              className={cn("rounded border px-2 py-1 font-mono text-[10px] transition-colors", botControlOn ? "border-amber-300/70 bg-amber-300/15 text-amber-200" : "border-white/25 text-white/70 hover:border-white/60 hover:text-white")}
            >{t('Bot')}</button>}
            {onShowTopMoves && <button
              type="button"
              disabled={topMovesDisabled}
              title={t('Veja as 10 melhores jogadas · 2 golden eggs')}
              onClick={event => { event.stopPropagation(); onShowTopMoves(event.currentTarget) }}
              className="rounded border border-white/25 px-2 py-1 font-mono text-[10px] text-white/70 transition-colors hover:border-white/60 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
            >{t('Moves')}</button>}
            {onToggleCodeVisible && <button
              type="button"
              aria-pressed={codeVisible}
              title={codeVisible ? t("Esconder o código no fundo") : t("Mostrar o código no fundo")}
              onClick={event => { event.stopPropagation(); onToggleCodeVisible() }}
              className={cn("rounded border px-2 py-1 font-mono text-[10px] transition-colors", codeVisible ? "border-[#78ff93]/60 bg-[#78ff93]/10 text-[#b6ffc4]" : "border-white/25 text-white/70 hover:border-white/60 hover:text-white")}
            >{t('Code')}</button>}
            {onForceWin && <button
              type="button"
              onClick={event => { event.stopPropagation(); onForceWin() }}
              className="rounded border border-white/25 px-2 py-1 font-mono text-[10px] text-white/70 transition-colors hover:border-white/60 hover:text-white"
            >{t('Force win')}</button>}
            {onGetEggs && <button
              type="button"
              onClick={event => { event.stopPropagation(); onGetEggs() }}
              className="rounded border border-white/25 px-2 py-1 font-mono text-[10px] text-white/70 transition-colors hover:border-white/60 hover:text-white"
            >{t('Eggs')}</button>}
          </div>
          {playback && <div className="debug-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden space-y-1 pr-1 font-mono text-[10px] [&_*]:!font-mono [&_*]:!text-[10px]">{playback}</div>}

        </div>
      </div>}
      <style jsx global>{`
        .debug-scroll { scrollbar-width: thin; scrollbar-color: rgba(255,255,255,.5) transparent; }
        .debug-scroll::-webkit-scrollbar { width: 6px; }
        .debug-scroll::-webkit-scrollbar-track { background: transparent; }
        .debug-scroll::-webkit-scrollbar-thumb { background: rgba(255,255,255,.5); border-radius: 999px; }
      `}</style>
      {!isOn && <div className={cn("absolute inset-0 z-[65]", props.style?.position === 'static' ? "touch-pan-y" : "touch-none")} aria-hidden="true" />}
      </Resizable>
    </Draggable>
  )
})

LiveCodeWidget.displayName = "LiveCodeWidget"
