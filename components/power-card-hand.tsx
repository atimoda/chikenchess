"use client"

import React, { useEffect, useState } from "react"
import styles from "./power-card-hand.module.css"
import { MULLIGAN_ANIMATION_MS } from "@/lib/power-presentation"
import { BoardResizeHandles } from "./board-resize-handles"
import type { BoardResizeCorner } from "@/hooks/use-board-resize"
import { msg, useT } from "@/lib/i18n"

export type PowerCardKind = "best" | "worst" | "undo" | "freeze" | "shield"
export type PowerCardAction = React.ButtonHTMLAttributes<HTMLButtonElement> & { ref?: React.Ref<HTMLButtonElement> }
const cards = [
  { kind: "best", name: msg("Best moves"), cost: 1, color: "#39ff72", art: [42, 140, 345, 377] },
  { kind: "worst", name: msg("Worst moves"), cost: 1, color: "#ff454e", art: [445, 140, 345, 377] },
  { kind: "undo", name: "Mulligan", cost: 2, color: "#cf65ff", art: [845, 140, 345, 377] },
  { kind: "freeze", name: "Freeze", cost: 3, color: "#36dcff", art: [217, 718, 368, 398] },
  { kind: "shield", name: "Shield", cost: 3, color: "#ffc337", art: [638, 718, 368, 398] },
] as const
const BASE_ANGLES = [-10, -5, 0, 5, 10]
const BASE_ARC_Y = [14, 4, 0, 4, 14]
// Indexed by card distance from the hovered/focused card so the parting ripples organically outward.
const HOVER_SPREAD = [0, 20, 24, 27, 29]
const HOVER_ROTATE = [0, 5, 3, 1.5, 0.5]
const HOVER_DROP_Y = [0, 2, 3, 3.5, 4]
const HOVER_DELAY_MS = [0, 0, 18, 36, 54]

export interface PowerCardResize {
  enabled: boolean
  onStart: (event: React.PointerEvent<HTMLButtonElement>, corner: BoardResizeCorner) => void
  onResizeBy: (delta: number) => void
  onCancel: () => void
}

/** Drag from the hand's empty background moves the cards (session-only `translate`, see useBoardPan). */
export interface PowerCardMove {
  translate: string
  moving: boolean
  onPointerDown: (event: React.PointerEvent<HTMLElement>) => void
}

/**
 * The hand is sized by `--power-cards-width`, independent of the board: resizing the board never
 * resizes the cards. `resize` adds the four corner handles of the board to the hand's container, and
 * `move` lets the empty background of the container drag the whole hand.
 */
export function PowerCardHand({ visible, actions, undoAnimationKey, rowRef, resize, move, hideCost = false, liftedCard = null, locked = false }: { /** The move history is on the board (or a Mulligan chain runs): the cards wait. */ locked?: boolean; visible: boolean; actions: Record<PowerCardKind, PowerCardAction>; undoAnimationKey?: number; rowRef?: React.Ref<HTMLDivElement>; resize?: PowerCardResize; move?: PowerCardMove; /** Creative cards are free: no egg price. */ hideCost?: boolean; /** Card currently lifted above the pointer or flying to a board square. */ liftedCard?: PowerCardKind | null }) {
  const t = useT()
  const [active, setActive] = useState<number | null>(null)
  const [angles, setAngles] = useState(BASE_ANGLES)
  const [mulliganAnimating, setMulliganAnimating] = useState(false)
  const [entryAnimating, setEntryAnimating] = useState(false)
  const previousUndoKey = React.useRef(undoAnimationKey ?? 0)
  const pointerStartRef = React.useRef<{ pointerId: number; x: number; y: number; dragged: boolean } | null>(null)
  useEffect(() => setAngles(BASE_ANGLES.map(angle => angle + Math.random() * 2 - 1)), [])
  useEffect(() => {
    if (!visible) {
      setEntryAnimating(false)
      return
    }
    setEntryAnimating(true)
    const timeout = window.setTimeout(() => setEntryAnimating(false), 740)
    return () => window.clearTimeout(timeout)
  }, [visible])
  useEffect(() => {
    const nextKey = undoAnimationKey ?? 0
    if (nextKey <= previousUndoKey.current) {
      previousUndoKey.current = nextKey
      return
    }
    previousUndoKey.current = nextKey
    setMulliganAnimating(true)
    const timeout = window.setTimeout(() => setMulliganAnimating(false), MULLIGAN_ANIMATION_MS)
    return () => window.clearTimeout(timeout)
  }, [undoAnimationKey])
  return <div ref={rowRef} className={styles.row} data-power-cards data-pad-zone="hand" data-locked={locked ? "true" : undefined}
    data-movable={move && visible ? "true" : undefined} data-moving={move?.moving ? "true" : undefined}
    onPointerDown={move ? event => {
      // Only the background: cards and resize handles keep their own gestures.
      const target = event.target as HTMLElement
      if (target.closest("button, [data-resize-target]")) return
      move.onPointerDown(event)
    } : undefined}
    style={{ opacity: visible ? 1 : 0, visibility: visible ? "visible" : "hidden", translate: move?.translate }}>
    <div className={styles.hand} data-pad-row aria-label={t("Super-powers")} onPointerLeave={() => setActive(null)}>
      {resize && <BoardResizeHandles target="cards" enabled={resize.enabled && visible} onStart={resize.onStart} onResizeBy={resize.onResizeBy} onCancel={resize.onCancel} />}
      {cards.map((card, index) => {
        const action = actions[card.kind]
        const [x, y, width, height] = card.art
        const focused = active === index
        const distance = active === null ? 0 : Math.abs(index - active)
        const side = active === null ? 0 : Math.sign(index - active)
        const spread = active === null ? 0 : side * HOVER_SPREAD[distance]
        const angle = focused ? angles[index] * 0.65 : angles[index] + side * HOVER_ROTATE[distance]
        const arcY = BASE_ARC_Y[index] + (active === null ? 0 : HOVER_DROP_Y[distance])
        const delayMs = active === null ? 0 : HOVER_DELAY_MS[distance]
        return <button key={card.kind} {...action} type="button" className={styles.card}
          aria-label={hideCost ? t(card.name) : card.cost === 1 ? t("{name} · 1 golden egg", { name: t(card.name) }) : t("{name} · {n} golden eggs", { name: t(card.name), n: card.cost })}
          data-power-card={card.kind} data-match-power-action={card.kind === "freeze" || card.kind === "shield" ? card.kind : undefined}
          data-ranked-move-action={card.kind === "best" || card.kind === "worst" ? card.kind : undefined}
          onPointerDown={event => {
            if (event.isPrimary && event.button === 0) {
              pointerStartRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, dragged: false }
            }
            action.onPointerDown?.(event)
          }}
          onPointerMove={event => {
            const start = pointerStartRef.current
            if (start && start.pointerId === event.pointerId && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 5) {
              start.dragged = true
            }
            action.onPointerMove?.(event)
          }}
          onPointerCancel={event => {
            if (pointerStartRef.current?.pointerId === event.pointerId) pointerStartRef.current = null
            action.onPointerCancel?.(event)
          }}
          onClick={event => {
            const start = pointerStartRef.current
            pointerStartRef.current = null
            if (start?.dragged && event.detail > 0) {
              event.preventDefault()
              return
            }
            action.onClick?.(event)
          }}
          onPointerEnter={event => { setActive(index); action.onPointerEnter?.(event) }}
          onPointerLeave={event => { action.onPointerLeave?.(event) }}
          onMouseEnter={event => { action.onMouseEnter?.(event) }}
          onMouseLeave={event => { action.onMouseLeave?.(event) }}
          onFocus={event => { setActive(index); action.onFocus?.(event) }}
          onBlur={event => { setActive(null); action.onBlur?.(event) }}
          style={{ "--card-color": card.color, "--angle": `${angle.toFixed(2)}deg`, "--arc-y": `${arcY}px`, "--spread": `${spread}%`, "--lift": focused ? "-12px" : "0px", "--card-delay": `${delayMs}ms`, "--entry-delay": `${index * 55}ms`, "--mulligan-ms": `${MULLIGAN_ANIMATION_MS}ms`, zIndex: mulliganAnimating && card.kind === "undo" ? 20 : focused ? 10 : index + 1 } as React.CSSProperties}
          data-entry-animating={entryAnimating ? "true" : undefined}
          data-visible={visible ? "true" : undefined}
          data-mulligan-animating={mulliganAnimating && card.kind === "undo" ? "true" : undefined}
          data-card-lifted={liftedCard === card.kind ? "true" : undefined}>
          <span className={styles.title}>{t(card.name)}</span>
          {!hideCost && <span className={styles.cost} aria-hidden="true">{card.cost}<span className={styles.egg} /></span>}
          <span className={styles.art} aria-hidden="true" style={{ aspectRatio: `${width}/${height}` }}>
            <img src="/power-cards/powers-art.png" alt="" draggable={false} style={{ width: `${1254 / width * 100}%`, left: `${-x / width * 100}%`, top: `${-y / height * 100}%` }} />
          </span>
        </button>
      })}
    </div>
  </div>
}
