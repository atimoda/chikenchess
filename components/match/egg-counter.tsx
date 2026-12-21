"use client"

import type { CSSProperties, ReactNode, Ref } from "react"
import { cn } from "@/lib/utils"
import { msg, useT } from "@/lib/i18n"

interface EggCounterProps {
  ref?: Ref<HTMLDivElement>
  value: number
  /** Counts shown on both sides; the wider one sets a shared width so both boxes match. */
  widthFor: readonly number[]
  tone: "player" | "opponent"
  empty?: boolean
  className?: string
  "aria-label"?: string
  "aria-hidden"?: boolean | "true" | "false"
  role?: string
  title?: string
  /** Text shown instead of the number, such as the Creative's endless "∞". */
  display?: ReactNode
  /** The player's avatar (components/match/match-avatars.tsx): left of the egg above the board, right below it. */
  avatar?: ReactNode
  /** Only the avatar: an opponent without golden eggs (the Xadrez Puro bot). */
  eggsHidden?: boolean
}

// the box's padding and border, the egg, the "×" and the gaps between them (px), and the avatar with its gap
const EGG_PART_PX = 49
const AVATAR_PX = 30

/** Golden-egg box used above (opponent) and below (player) the board in every match mode: egg × number. */
export function EggCounter({ ref, value, widthFor, tone, empty, className, display, avatar, eggsHidden, role, title, ...aria }: EggCounterProps) {
  const digits = Math.max(...widthFor.map(n => n.toLocaleString().length))
  const avatarSlot = avatar ? <span className="flex shrink-0 items-center">{avatar}</span> : null
  return <div
    ref={ref}
    className={cn(
      "flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-md border bg-black/45 px-2 font-mono text-xs font-bold",
      tone === "opponent" ? "border-zinc-500/50 text-zinc-300" : empty ? "border-red-500/80 text-red-400" : "border-amber-400/50 text-amber-200",
      className,
    )}
    style={eggsHidden ? undefined : { width: `max(3.5rem, calc(${digits}ch + ${EGG_PART_PX + (avatar ? AVATAR_PX : 0)}px))` }}
  >
    {tone === "opponent" && avatarSlot}
    {!eggsHidden && <span role={role} title={title} {...aria} className="flex items-center gap-1">
      <span
        aria-hidden="true"
        className={cn(
          "inline-block h-[19px] w-[15px] shrink-0 rounded-[50%_50%_45%_45%/60%_60%_40%_40%]",
          tone === "opponent"
            ? "bg-[radial-gradient(circle_at_32%_25%,#f4f4f5_0%,#a1a1aa_43%,#52525b_100%)] shadow-[0_0_6px_#a1a1aa33]"
            : "bg-[radial-gradient(circle_at_32%_25%,#fff8c4_0%,#facc15_43%,#b45309_100%)] shadow-[0_0_8px_#fbbf24]",
        )}
      />
      <span aria-hidden="true" className="font-normal opacity-80">×</span>
      <span>{display ?? value.toLocaleString()}</span>
    </span>}
    {tone === "player" && avatarSlot}
  </div>
}

interface MatchStatusProps {
  text: string
  color: string
  /** Opponent's turn shows the status above the board; anything else shows it below. */
  placement: "top" | "bottom"
  onCrossfader?: boolean
  pulse?: boolean
  className?: string
  style?: CSSProperties
}

/**
 * Turn status line, centered on the board. The top slot floats above the opponent row so the
 * board never shifts; the bottom slot keeps its height to avoid moving the cards each turn.
 */
export function MatchStatus({ text, color, placement, onCrossfader, pulse, className, style }: MatchStatusProps) {
  const t = useT()
  // "Your move" blinks once each time it shows up, so the player notices their turn.
  const yourMove = text.startsWith(msg("Your move")) || text.startsWith(t("Your move"))
  return <div
    role="status"
    className={cn(
      "text-center pointer-events-none",
      onCrossfader
        ? cn("absolute inset-x-0 text-[11px] font-semibold leading-3.5 text-balance [overflow-wrap:anywhere] [text-shadow:0_0_2px_black,0_1px_3px_black,0_0_5px_black]",
            placement === "top" ? "bottom-full mb-1" : "top-full mt-1")
        : cn("w-[var(--game-board-width)] h-4 text-[9px] sm:text-xs leading-4 font-mono truncate",
            placement === "top" && "absolute bottom-full left-1/2 -translate-x-1/2 mb-0.5"),
      pulse && "animate-pulse",
      className,
    )}
    style={{ ...style, color }}
  ><span key={yourMove ? "your-move" : "status"} className={cn(yourMove && "match-status-your-move")}>{t(text)}</span></div>
}
