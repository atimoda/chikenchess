"use client"

/* global PointerEvent */

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from "react"

/** Same distance that turns a square tap into a drag, so a pan never also counts as a click. */
const PAN_THRESHOLD = 12
/** Part of the board that always stays inside the viewport. */
const VISIBLE_MARGIN = 96

export interface BoardPanOffset { x: number; y: number }
const ZERO_OFFSET: BoardPanOffset = { x: 0, y: 0 }

/**
 * Session-only board pan: dragging an empty square moves the board (and what follows it) with a
 * CSS `translate`, without touching its layout size. Escape, pointer cancel or window blur put the
 * board back where the gesture started; a viewport resize keeps it reachable.
 */
export function useBoardPan({ boardRef, enabled, defaultOffset }: {
  boardRef: RefObject<HTMLElement | null>
  enabled: boolean
  /** Where the board rests before any drag (tablet/desktop layout); a cancel or a disabled pan returns here. */
  defaultOffset?: BoardPanOffset
}) {
  const rest = defaultOffset ?? ZERO_OFFSET
  const restRef = useRef(rest)
  restRef.current = rest
  const [offset, setOffset] = useState<BoardPanOffset>(rest)
  const [panning, setPanning] = useState(false)
  const offsetRef = useRef(offset)
  offsetRef.current = offset
  const gesture = useRef<{ pointerId: number; x: number; y: number; origin: BoardPanOffset; rect: DOMRect; moved: boolean } | null>(null)

  const clamp = useCallback((next: BoardPanOffset, rect: DOMRect, origin: BoardPanOffset) => {
    // `rect` was measured with `origin` applied; bound the board's own box to the viewport.
    const baseLeft = rect.left - origin.x, baseTop = rect.top - origin.y
    const minX = VISIBLE_MARGIN - rect.width - baseLeft, maxX = window.innerWidth - VISIBLE_MARGIN - baseLeft
    const minY = VISIBLE_MARGIN - rect.height - baseTop, maxY = window.innerHeight - VISIBLE_MARGIN - baseTop
    return { x: Math.round(Math.max(minX, Math.min(maxX, next.x))), y: Math.round(Math.max(minY, Math.min(maxY, next.y))) }
  }, [])

  const finish = useCallback((cancel: boolean) => {
    const current = gesture.current
    if (!current) return
    gesture.current = null
    if (cancel && current.moved) setOffset(current.origin)
    setPanning(false)
    document.body.style.userSelect = ""
  }, [])

  useEffect(() => {
    // Mobile browser chrome resizes the viewport while scrolling. A board outside
    // the scrolled viewport must not be clamped back into view when pan is disabled.
    if (!enabled) return
    const move = (event: PointerEvent) => {
      const current = gesture.current
      if (!current || current.pointerId !== event.pointerId) return
      const dx = event.clientX - current.x, dy = event.clientY - current.y
      if (!current.moved) {
        if (Math.hypot(dx, dy) < PAN_THRESHOLD) return
        current.moved = true
        setPanning(true)
        document.body.style.userSelect = "none"
      }
      event.preventDefault()
      setOffset(clamp({ x: current.origin.x + dx, y: current.origin.y + dy }, current.rect, current.origin))
    }
    const up = (event: PointerEvent) => { if (event.pointerId === gesture.current?.pointerId) finish(false) }
    const cancel = (event: PointerEvent) => { if (event.pointerId === gesture.current?.pointerId) finish(true) }
    const blur = () => finish(true)
    const key = (event: KeyboardEvent) => { if (event.key === "Escape" && gesture.current?.moved) { event.preventDefault(); finish(true) } }
    const resize = () => {
      finish(true)
      const rect = boardRef.current?.getBoundingClientRect()
      if (rect) setOffset(current => {
        const next = clamp(current, rect, current)
        return next.x === current.x && next.y === current.y ? current : next
      })
    }
    window.addEventListener("pointermove", move, { passive: false })
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", cancel)
    window.addEventListener("blur", blur)
    window.addEventListener("keydown", key)
    window.addEventListener("resize", resize)
    return () => {
      finish(true)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", cancel)
      window.removeEventListener("blur", blur)
      window.removeEventListener("keydown", key)
      window.removeEventListener("resize", resize)
    }
  }, [boardRef, clamp, finish, enabled])

  useEffect(() => {
    if (enabled) return
    finish(true)
    setOffset(restRef.current)
  }, [enabled, finish])

  const startPan = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    if (!enabled || !event.isPrimary || event.button !== 0 || gesture.current) return
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect) return
    gesture.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, origin: offsetRef.current, rect, moved: false }
  }, [boardRef, enabled])

  const appliedOffset = enabled ? offset : rest
  return { offset: appliedOffset, panning: enabled && panning, startPan, enabled, translate: `${appliedOffset.x}px ${appliedOffset.y}px` }
}

/** Card hand width on tablet/desktop before any resize (phones keep the board's width). */
export const DESKTOP_CARDS_WIDTH = 686

/**
 * Where they rest in a match over the Pátio: the board a little to the left, over the table, and the hand under the
 * half of the board where this screen's player sits, never pushed past the window's edge.
 */
export function embedRestOffsets(viewportWidth: number, viewportHeight: number, seat: 'left' | 'right'): { board: BoardPanOffset; cards: BoardPanOffset } {
  const cards = Math.min(viewportWidth * 0.9, viewportHeight * 0.446, 512), room = Math.max(0, (viewportWidth - cards) / 2 - 16)
  return { board: { x: -36, y: 0 }, cards: { x: Math.round(seat === 'left' ? -Math.min(246, room) : Math.min(174, room)), y: 30 } }
}

/**
 * Where the board and the card hand rest when a tablet/desktop match opens (21/12/2026 layout): the board a little
 * up and to the left, the larger hand under the board's left half, never pushed past the window's left edge.
 */
export function matchRestOffsets(viewportWidth: number): { board: BoardPanOffset; cards: BoardPanOffset } {
  const cardsRoom = Math.max(0, (viewportWidth - DESKTOP_CARDS_WIDTH) / 2 - 16)
  return { board: { x: -27, y: -35 }, cards: { x: -Math.round(Math.min(210, cardsRoom)), y: -17 } }
}
