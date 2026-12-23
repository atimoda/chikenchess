"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { Pause, Play } from "lucide-react"
import { Slider } from "@/components/ui/slider"
import { cn } from "@/lib/utils"
import type { SpectrogramMode } from "@/hooks/use-spectrogram-mode"
import type { ChancePosition } from "@/hooks/use-chance-position"
import { SpectrogramCanvas } from "./spectrogram-widget"
import styles from "./mixer-widget.module.css"

export interface CrossfaderControlProps {
  orientation?: "horizontal" | "vertical"
  crossfader: number
  onCrossfaderChange: (pos: number) => void
  topColor: "w" | "b"
  cityColor: string
  isOn: boolean
  isPlaying: boolean
  onTogglePlay?: () => void
  spectrogramMode?: SpectrogramMode
  getTeamFrequencyData?: (color: "w" | "b", data: Uint8Array<ArrayBuffer>) => void
  getFrequencyData?: (data: Uint8Array<ArrayBuffer>) => void
  compact?: boolean
  className?: string
  /** Evaluation stripe between the track and the Play/Pause thumb. */
  chanceBar?: ReactNode
  turnStatus?: ReactNode
}

export function CrossfaderControl({
  orientation = "horizontal",
  crossfader,
  onCrossfaderChange,
  topColor,
  cityColor,
  isOn,
  isPlaying,
  onTogglePlay,
  spectrogramMode = "crossfader",
  getTeamFrequencyData,
  getFrequencyData,
  compact = false,
  className,
  chanceBar,
  turnStatus,
}: CrossfaderControlProps) {
  const isVertical = orientation === "vertical"
  const portrait = !isVertical && compact
  const [isDragging, setIsDragging] = useState(false)
  const [isThumbDragging, setIsThumbDragging] = useState(false)
  const isDraggingRef = useRef(false)
  const thumbPointerDownRef = useRef<{ x: number; y: number } | null>(null)
  const thumbMovedRef = useRef(false)
  const onTogglePlayRef = useRef(onTogglePlay)
  const bottomColor: "w" | "b" = topColor === "w" ? "b" : "w"

  useEffect(() => {
    onTogglePlayRef.current = onTogglePlay
  }, [onTogglePlay])

  useEffect(() => {
    if (!isOn) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Backspace" || event.defaultPrevented || event.repeat || event.isComposing) return
      if (event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest('input, textarea, select, [contenteditable="true"], [contenteditable=""], [role="textbox"], [role="dialog"]')) return
      if (!onTogglePlayRef.current) return
      event.preventDefault()
      onTogglePlayRef.current()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOn])

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isOn || event.button !== 0) return
    isDraggingRef.current = true
    setIsDragging(true)
    const onThumb = !!(event.target instanceof Element && event.target.closest('[data-slot="slider-thumb"]'))
    if (onThumb) {
      thumbPointerDownRef.current = { x: event.clientX, y: event.clientY }
      thumbMovedRef.current = false
    } else {
      thumbPointerDownRef.current = null
      thumbMovedRef.current = true
      setIsThumbDragging(true)
    }
  }

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (thumbPointerDownRef.current && !thumbMovedRef.current) {
      const dist = Math.hypot(event.clientX - thumbPointerDownRef.current.x, event.clientY - thumbPointerDownRef.current.y)
      if (dist > 3) {
        thumbMovedRef.current = true
        setIsThumbDragging(true)
      }
    }
  }

  const handlePointerUp = () => {
    if (isOn && thumbPointerDownRef.current && !thumbMovedRef.current) {
      onTogglePlay?.()
    }
    thumbPointerDownRef.current = null
    thumbMovedRef.current = false
    isDraggingRef.current = false
    setIsDragging(false)
    setIsThumbDragging(false)
  }

  const handlePointerCancel = () => {
    thumbPointerDownRef.current = null
    thumbMovedRef.current = false
    isDraggingRef.current = false
    setIsDragging(false)
    setIsThumbDragging(false)
  }

  useEffect(() => {
    if (!isDragging) return
    const handleGlobalPointerUp = () => {
      thumbPointerDownRef.current = null
      thumbMovedRef.current = false
      isDraggingRef.current = false
      setIsDragging(false)
      setIsThumbDragging(false)
    }
    window.addEventListener("pointerup", handleGlobalPointerUp)
    window.addEventListener("pointercancel", handleGlobalPointerUp)
    return () => {
      window.removeEventListener("pointerup", handleGlobalPointerUp)
      window.removeEventListener("pointercancel", handleGlobalPointerUp)
    }
  }, [isDragging])

  return (
    <div
      className={cn(
        "relative",
        isVertical
          ? cn("h-full w-full", styles.crossfaderVertical, compact && styles.crossfaderVerticalCompact)
          : cn(styles.crossfader, portrait ? cn("h-9 w-full", styles.crossfaderPortrait) : "mx-auto h-14 w-[calc(100%-20px)]"),
        isDragging && styles.isDragging,
        isDragging && "is-dragging",
        className,
      )}
      style={{ "--city-neon": cityColor } as React.CSSProperties}
      onDoubleClick={event => {
        if (!isOn) return
        if (event.target instanceof Element && event.target.closest('[data-slot="slider-thumb"]')) {
          onCrossfaderChange(0)
        }
      }}
      onPointerDownCapture={handlePointerDown}
      onPointerMoveCapture={handlePointerMove}
      onPointerUpCapture={handlePointerUp}
      onPointerCancelCapture={handlePointerCancel}
    >
      {spectrogramMode === "crossfader" && (
        <div
          className={cn(
            "pointer-events-none absolute inset-0 z-0 flex overflow-hidden rounded",
            isOn ? "opacity-75" : "opacity-30",
            isVertical && "flex-col",
          )}
        >
          <div className={cn("relative overflow-hidden", isVertical ? "h-1/2 w-full" : "h-full w-1/2")}>
            <SpectrogramCanvas
              cityColor={cityColor}
              isOn={isOn}
              isPlaying={isPlaying}
              origin="center"
              orientation={orientation}
              getFrequencyData={getTeamFrequencyData ? (data) => getTeamFrequencyData(topColor, data) : getFrequencyData}
              className="h-full w-full"
            />
          </div>
          <div className={cn("relative overflow-hidden", isVertical ? "h-1/2 w-full" : "h-full w-1/2")}>
            <SpectrogramCanvas
              cityColor={cityColor}
              isOn={isOn}
              isPlaying={isPlaying}
              origin="center"
              orientation={orientation}
              mirrored
              getFrequencyData={getTeamFrequencyData ? (data) => getTeamFrequencyData(bottomColor, data) : getFrequencyData}
              className="h-full w-full"
            />
          </div>
        </div>
      )}

      {isVertical ? (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-0 z-10 flex flex-col items-center justify-between",
            !isOn && "opacity-40",
            compact ? "inset-y-[13px]" : "inset-y-[14px]",
          )}
        >
          {Array.from({ length: 9 }, (_, index) => (
            <span
              key={index}
              className={cn(
                "h-px bg-white/35",
                index === 4
                  ? (compact ? "w-7" : "w-8")
                  : index % 2 === 0
                    ? (compact ? "w-4" : "w-5")
                    : (compact ? "w-3" : "w-3.5"),
              )}
            />
          ))}
        </div>
      ) : (
        <div aria-hidden="true" className={cn("pointer-events-none absolute top-1/2 z-10 flex h-10 -translate-y-1/2 items-center justify-between", portrait ? "inset-x-4" : "inset-x-0", !isOn && "opacity-40")}>
          {Array.from({ length: 9 }, (_, index) => (
            <span key={index} className={cn("w-px bg-white/35", index === 4 ? "h-9" : index % 2 === 0 ? "h-6" : "h-4")} />
          ))}
        </div>
      )}

      {chanceBar}

      <Slider
        aria-label="Crossfader"
        aria-valuetext={`${crossfader > 0 ? "+" : ""}${crossfader.toFixed(2)}`}
        orientation={orientation}
        disabled={!isOn}
        value={[isVertical ? -crossfader : crossfader]}
        min={-1}
        max={1}
        step={0.01}
        onValueChange={([value]) => {
          // A press on the thumb is a click until it moves past the threshold; a shaky one does not move the slider.
          if (thumbPointerDownRef.current && !thumbMovedRef.current) return
          const pos = isVertical ? -value : value
          onCrossfaderChange(Math.abs(pos) < 0.04 ? 0 : pos)
        }}
        thumbOffset={isVertical || portrait ? 0 : 15}
        thumbChildren={
          !isThumbDragging && (
            isPlaying ? (
              <Pause className="w-3.5 h-3.5 fill-white text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] pointer-events-none" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-white text-white translate-x-[0.5px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] pointer-events-none" />
            )
          )
        }
        className={cn(
          "absolute [&_[data-slot=slider-range]]:bg-transparent [&_[data-slot=slider-thumb]]:hover:ring-0",
          isVertical
            ? "inset-y-0 inset-x-0 mx-auto w-fit px-2 [&_[data-slot=slider-track]]:cursor-ns-resize"
            : cn("inset-x-0 py-2 [&_[data-slot=slider-track]]:cursor-ew-resize", portrait ? "inset-y-0 h-full" : "top-1/2 z-20 -translate-y-1/2"),
        )}
        style={{ "--city-neon": cityColor } as React.CSSProperties}
      />
      {turnStatus && (
        // Mirror the thumb's travel inside the track, keeping the live region outside role=slider.
        <div className={cn("pointer-events-none absolute z-40", isVertical ? (compact ? "inset-y-[13px]" : "inset-y-[14px]") : "inset-x-4", isVertical ? "left-1/2" : "top-1/2")}>
          <div
            className={cn(
              "absolute -translate-x-1/2 -translate-y-1/2",
              isVertical ? "w-[60px] h-7" : "w-32 h-8",
              !isDragging && "transition-[left,top] duration-300 ease-in-out",
            )}
            style={isVertical
              ? { top: `${(1 + crossfader) * 50}%` }
              : { left: `clamp(48px, ${(1 + crossfader) * 50}%, 100% - 48px)` }}
          >
            {turnStatus}
          </div>
        </div>
      )}
    </div>
  )
}

export interface BoardCrossfaderProps {
  visible: boolean
  isOn: boolean
  isPlaying: boolean
  onTogglePlay?: () => void
  crossfader: number
  onCrossfaderChange: (pos: number) => void
  topColor: "w" | "b"
  cityColor: string
  spectrogramMode?: SpectrogramMode
  getTeamFrequencyData?: (color: "w" | "b", data: Uint8Array<ArrayBuffer>) => void
  getFrequencyData?: (data: Uint8Array<ArrayBuffer>) => void
  chancePosition?: ChancePosition
  isMobile?: boolean
  side?: "left" | "right"
  aboveBoard?: boolean
  turnStatus?: ReactNode
  chanceBar?: ReactNode
}

export function BoardCrossfader({
  visible,
  isOn,
  isPlaying,
  onTogglePlay,
  crossfader,
  onCrossfaderChange,
  topColor,
  cityColor,
  spectrogramMode = "crossfader",
  getTeamFrequencyData,
  getFrequencyData,
  chancePosition = "board",
  isMobile = false,
  side = "left",
  aboveBoard = false,
  turnStatus,
  chanceBar,
}: BoardCrossfaderProps) {
  const offset = isMobile
    ? (!chanceBar && chancePosition === "board" ? "calc(100% + 12px)" : "calc(100% + 8px)")
    : (!chanceBar && chancePosition === "board" ? "calc(100% + 18px)" : "calc(100% + 14px)")

  return (
    <div
      data-board-crossfader
      data-board-crossfader-side={aboveBoard ? "top" : side}
      className={cn(
        "absolute z-30 select-none transition-opacity duration-1000",
        aboveBoard ? "inset-x-0 bottom-full mb-5 h-9" : cn("inset-y-0", isMobile ? "w-9" : "w-11"),
        !visible
          ? "opacity-0 pointer-events-none"
          : isOn
            ? "opacity-100 pointer-events-auto"
            : "pointer-events-none",
      )}
      style={aboveBoard ? undefined : side === "right" ? { left: offset } : { right: offset }}
      onPointerDown={e => e.stopPropagation()}
      onClick={e => e.stopPropagation()}
    >
      <CrossfaderControl
        orientation={aboveBoard ? "horizontal" : "vertical"}
        compact={isMobile || aboveBoard}
        turnStatus={turnStatus}
        crossfader={crossfader}
        onCrossfaderChange={onCrossfaderChange}
        topColor={topColor}
        cityColor={cityColor}
        isOn={visible && isOn}
        isPlaying={visible && isOn && isPlaying}
        onTogglePlay={onTogglePlay}
        spectrogramMode={spectrogramMode}
        getTeamFrequencyData={getTeamFrequencyData}
        getFrequencyData={getFrequencyData}
        chanceBar={chanceBar}
      />
    </div>
  )
}
