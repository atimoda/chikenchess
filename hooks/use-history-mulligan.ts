"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { Chess } from "chess.js"
import type { MatchPower } from "@/lib/chess-powers"
import { HISTORY_MULLIGAN_STEP_COST, HISTORY_PREVIEW_STEP_MS, historyMulliganPlan, quarterNoteMs, type HistoryMulliganPlan } from "@/lib/power-presentation"

/** No piece glows on the board while it shows the history: the music still plays the live game. */
export const NO_SQUARES = new Set<string>()

export interface HistoryPosition { game: Chess; powers: MatchPower[] }
export interface HistoryRect { left: number; top: number; width: number; height: number }

/** What the move list of the footer needs: which move is under the pointer and the gestures on each move. */
export interface HistoryMoveHandlers {
  activeIndex: number | null
  /** Moves from this index on would be undone by the Mulligan. */
  undoneFrom: number | null
  onEnter: (index: number, element: HTMLElement, pointerType: string) => void
  onLeave: (pointerType: string) => void
  onPress: (index: number, element: HTMLElement, pointerType: string) => void
}

export interface HistoryMulliganCardState {
  /** The move the card floats above; null sends the card back to the hand. */
  anchor: HistoryRect | null
  cost: number
  /** Rises once for each Mulligan of the chain: the card spins. */
  spinKey: number
  running: boolean
  labelRef: React.RefObject<HTMLSpanElement | null>
  onPress: () => void
  onEnter: () => void
  onLeave: (pointerType: string) => void
}

interface Options {
  /** Color of each half-move of the history, in order. */
  colors: readonly string[]
  own: "w" | "b"
  /** A Mulligan may be bought now (the card is not disabled). */
  available: boolean
  bpm: number
  balance: () => number
  /** Position (and powers) after `ply` half-moves. */
  positionAt: (ply: number) => HistoryPosition | null
  /** Not enough eggs for the whole chain: the counter refuses. */
  onInsufficient: (cost: number) => void
  /** One Mulligan of the chain (spend, sound, eggs, Undo); false stops the chain. */
  step: (index: number, total: number, labelRect: HistoryRect | null) => boolean | Promise<boolean>
}

const rectOf = (element: Element): HistoryRect => {
  const rect = element.getBoundingClientRect()
  return { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
}
const sleep = (ms: number) => new Promise<void>(resolve => window.setTimeout(resolve, ms))

/**
 * Mulligan through the move history: hovering (or tapping) a move walks the main board back to where a
 * chain of Mulligans would leave it, the Mulligan card floats above that move with the total price, and
 * a click on the move or the card runs the chain, one Mulligan per quarter note. The board stays locked
 * while the history is shown.
 */
export function useHistoryMulligan({ colors, own, available, bpm, balance, positionAt, onInsufficient, step }: Options) {
  const [hover, setHover] = useState<{ index: number; anchor: HistoryRect } | null>(null)
  const [view, setView] = useState<{ ply: number; back: number } | null>(null)
  const [chain, setChain] = useState<{ plan: HistoryMulliganPlan; remaining: number; spin: number } | null>(null)
  const liveLength = colors.length
  const plan = useMemo(() => hover ? historyMulliganPlan(colors, hover.index, own) : null, [hover, colors, own])
  const activePlan = chain?.plan ?? plan

  const latest = useRef({ plan, available, bpm, balance, positionAt, onInsufficient, step, liveLength })
  latest.current = { plan, available, bpm, balance, positionAt, onInsufficient, step, liveLength }
  const runningRef = useRef(false)
  const chainIdRef = useRef(0)
  const leaveTimerRef = useRef<number | null>(null)
  const labelRef = useRef<HTMLSpanElement | null>(null)

  const clearLeave = useCallback(() => {
    if (leaveTimerRef.current !== null) window.clearTimeout(leaveTimerRef.current)
    leaveTimerRef.current = null
  }, [])
  const cancel = useCallback(() => {
    clearLeave()
    if (runningRef.current) return
    setHover(null)
    setView(null)
  }, [clearLeave])
  const scheduleLeave = useCallback((pointerType: string) => {
    // A finger lifting is not leaving: touch closes the preview by tapping elsewhere.
    if (pointerType === "touch" || runningRef.current) return
    clearLeave()
    leaveTimerRef.current = window.setTimeout(cancel, 140)
  }, [cancel, clearLeave])
  const activate = useCallback((index: number, element: HTMLElement) => {
    if (runningRef.current) return
    clearLeave()
    setHover({ index, anchor: rectOf(element) })
    setView(current => current ?? { ply: latest.current.liveLength, back: 0 })
  }, [clearLeave])

  const confirm = useCallback(async () => {
    const { plan: chosen, available: allowed } = latest.current
    if (!chosen || chosen.steps === 0 || !allowed || runningRef.current) return
    clearLeave()
    if (latest.current.balance() < chosen.cost) {
      latest.current.onInsufficient(chosen.cost)
      cancel()
      return
    }
    runningRef.current = true
    const id = ++chainIdRef.current
    // A click before the board finished walking back jumps straight to where the chain lands.
    setView(current => ({ ply: chosen.targetPly, back: (current?.back ?? 0) + (current?.ply === chosen.targetPly ? 0 : 1) }))
    setChain({ plan: chosen, remaining: chosen.cost, spin: 0 })
    const beat = quarterNoteMs(latest.current.bpm)
    for (let index = 0; index < chosen.steps; index++) {
      const started = performance.now()
      const label = labelRef.current ? rectOf(labelRef.current) : null
      setChain(current => current && { ...current, remaining: chosen.cost - (index + 1) * HISTORY_MULLIGAN_STEP_COST, spin: current.spin + 1 })
      let ok = false
      try { ok = await latest.current.step(index, chosen.steps, label) } catch { ok = false }
      if (chainIdRef.current !== id) return
      if (!ok) break
      // A quarter note per Mulligan; a slow confirmation (online) only delays the next one. The short
      // floor lets the confirmed state render before the next step reads it.
      await sleep(Math.max(40, beat - (performance.now() - started)))
      if (chainIdRef.current !== id) return
    }
    runningRef.current = false
    setChain(null)
    setHover(null)
    setView(null)
  }, [cancel, clearLeave])

  // Walk the board one half-move at a time toward the hovered move (or back toward the live position).
  const goal = chain ? null : plan?.targetPly ?? null
  useEffect(() => {
    if (!view || goal === null || view.ply === goal) return
    const timer = window.setTimeout(() => {
      setView(current => current && { ply: current.ply + Math.sign(goal - current.ply), back: current.back + (goal < current.ply ? 1 : 0) })
    }, view.ply === liveLength ? 0 : HISTORY_PREVIEW_STEP_MS)
    return () => window.clearTimeout(timer)
  }, [view, goal, liveLength])

  // The history changed under the preview: a new move (the opponent's) closes it at once, so the board
  // jumps back to the live game and animates that move; a shorter history (an Undo elsewhere) too.
  const previousLengthRef = useRef(liveLength)
  useEffect(() => {
    const grew = liveLength > previousLengthRef.current
    previousLengthRef.current = liveLength
    if (chain) return
    if ((grew && (hover || view)) || (hover && hover.index >= liveLength) || (view && view.ply > liveLength)) cancel()
  }, [chain, hover, view, liveLength, cancel])

  // Tapping or clicking anywhere else, or Escape, closes the preview.
  const previewing = !!hover && !chain
  useEffect(() => {
    if (!previewing) return
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null
      if (target?.closest("[data-history-move], [data-history-mulligan-card]")) return
      cancel()
    }
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") cancel() }
    document.addEventListener("pointerdown", onPointerDown, true)
    window.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("pointerdown", onPointerDown, true)
      window.removeEventListener("keydown", onKey)
    }
  }, [previewing, cancel])

  useEffect(() => () => {
    chainIdRef.current++
    runningRef.current = false
    if (leaveTimerRef.current !== null) window.clearTimeout(leaveTimerRef.current)
  }, [])

  const viewPly = view?.ply ?? null
  const position = useMemo(() => viewPly === null ? null : latest.current.positionAt(viewPly), [viewPly, liveLength])

  const moves: HistoryMoveHandlers = {
    activeIndex: hover?.index ?? null,
    undoneFrom: activePlan && activePlan.steps > 0 ? activePlan.targetPly : null,
    onEnter: (index, element, pointerType) => { if (pointerType !== "touch") activate(index, element) },
    onLeave: scheduleLeave,
    onPress: (index, element) => {
      if (runningRef.current) return
      if (hover?.index === index) void confirm()
      else activate(index, element)
    },
  }
  const showCard = !!hover && !!activePlan && activePlan.steps > 0 && (available || !!chain)
  const card: HistoryMulliganCardState = {
    anchor: showCard ? hover.anchor : null,
    cost: chain ? chain.remaining : activePlan?.cost ?? 0,
    spinKey: chain?.spin ?? 0,
    running: !!chain,
    labelRef,
    onPress: () => { void confirm() },
    onEnter: clearLeave,
    onLeave: scheduleLeave,
  }
  return {
    /** Position for the main board while the history is shown; null shows the live game. */
    position: view ? position : null,
    /** Add to the board's Undo animation key so each step back animates. */
    backSteps: view?.back ?? 0,
    locked: !!view || !!chain,
    running: !!chain,
    moves,
    card,
  }
}
