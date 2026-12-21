"use client"

import React, { useEffect, useLayoutEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import styles from "../power-targeting-overlay.module.css"
import { measurePowerCardRect, POWER_CARD_SPRITE_WIDTH } from "@/lib/power-card-flight"
import { HISTORY_CARD_FLIGHT_MS, MULLIGAN_ANIMATION_MS } from "@/lib/power-presentation"
import type { HistoryMulliganCardState, HistoryRect } from "@/hooks/use-history-mulligan"
import { useT } from "@/lib/i18n"

const COLOR = "#cf65ff"
const ART = [845, 140, 345, 377] as const
const WIDTH = 64
const HEIGHT = 96
const PARKED_SCALE = 0.6

type Pose = { x: number; y: number; scale: number; rotate: number }

/** Where the Mulligan of the hand (or the Undo button) is now, as a pose of this card. */
function originPose(): Pose | null {
  const element = document.querySelector<HTMLElement>('[data-power-card="undo"]') ?? document.querySelector<HTMLElement>('[data-history-mulligan-origin]')
  const rect = measurePowerCardRect(element)
  if (!rect) return null
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, scale: rect.width / WIDTH, rotate: 0 }
}

function parkedPose(anchor: HistoryRect): Pose {
  const halfW = WIDTH * PARKED_SCALE / 2
  const x = Math.max(halfW + 6, Math.min(window.innerWidth - halfW - 6, anchor.left + anchor.width / 2))
  return { x, y: anchor.top - 6 - HEIGHT * PARKED_SCALE / 2, scale: PARKED_SCALE, rotate: -360 }
}

const outer = (pose: Pose) => `translate3d(${pose.x}px,${pose.y}px,0)`
const inner = (pose: Pose) => `scale(${pose.scale}) rotate(${pose.rotate}deg)`

/**
 * The Mulligan card floating above a move of the history: it leaves the hand spinning, parks above the
 * hovered move with the price of the chain over it ("X" and a golden egg), and goes back to the hand
 * when the preview ends. A click (or a tap) on it runs the chain.
 */
export function HistoryMulliganCard({ card, onPresenceChange }: { card: HistoryMulliganCardState; onPresenceChange?: (present: boolean) => void }) {
  const t = useT()
  const [present, setPresent] = useState(false)
  const [parked, setParked] = useState(false)
  const outerRef = useRef<HTMLDivElement | null>(null)
  const innerRef = useRef<HTMLDivElement | null>(null)
  const spinRef = useRef<HTMLDivElement | null>(null)
  const poseRef = useRef<Pose | null>(null)
  const animationsRef = useRef<Animation[]>([])
  const presenceRef = useRef(onPresenceChange)
  presenceRef.current = onPresenceChange
  const anchor = card.anchor
  const anchorKey = anchor ? `${Math.round(anchor.left)}:${Math.round(anchor.top)}:${Math.round(anchor.width)}` : null

  useEffect(() => {
    if (anchorKey) setPresent(true)
  }, [anchorKey])
  useEffect(() => { presenceRef.current?.(present) }, [present])

  const fly = (to: Pose, duration: number, done?: () => void) => {
    const from = poseRef.current ?? to
    animationsRef.current.forEach(animation => { animation.onfinish = null; animation.cancel() })
    animationsRef.current = []
    poseRef.current = to
    const o = outerRef.current, i = innerRef.current
    if (!o || !i) { done?.(); return }
    o.style.transform = outer(to)
    i.style.transform = inner(to)
    if (duration <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof o.animate !== "function") { done?.(); return }
    const options: KeyframeAnimationOptions = { duration, easing: "ease-in-out" }
    const a = o.animate([{ transform: outer(from) }, { transform: outer(to) }], options)
    const b = i.animate([{ transform: inner(from) }, { transform: inner(to) }], options)
    animationsRef.current = [a, b]
    a.onfinish = () => done?.()
  }

  useLayoutEffect(() => {
    if (!present) return
    if (anchor) {
      const to = parkedPose(anchor)
      const first = !poseRef.current
      if (first) poseRef.current = originPose() ?? { ...to, scale: 0, rotate: 0 }
      setParked(false)
      fly(to, first ? HISTORY_CARD_FLIGHT_MS : 220, () => setParked(true))
      return
    }
    setParked(false)
    const home = originPose()
    fly(home ?? { ...(poseRef.current as Pose), scale: 0 }, HISTORY_CARD_FLIGHT_MS, () => {
      poseRef.current = null
      setPresent(false)
    })
  }, [present, anchorKey])

  // One full turn for each Mulligan of the chain.
  useEffect(() => {
    if (!card.spinKey || !spinRef.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    spinRef.current.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(-360deg)" }], { duration: MULLIGAN_ANIMATION_MS, easing: "ease-in-out" })
  }, [card.spinKey])

  useEffect(() => () => animationsRef.current.forEach(animation => animation.cancel()), [])

  if (!present || typeof document === "undefined") return null
  const [artX, artY, artW, artH] = ART
  const interactive = parked && !!anchor && !card.running
  return createPortal(
    <div ref={outerRef} data-history-mulligan-card="" className="pointer-events-none fixed left-0 top-0 z-[9998]" style={{ width: 0, height: 0 }}>
      <span ref={card.labelRef} aria-hidden="true"
        className="absolute left-0 flex -translate-x-1/2 items-center gap-1 whitespace-nowrap rounded-full border bg-black/85 px-1.5 py-0.5 font-mono text-[12px] font-bold leading-none text-white transition-opacity duration-150"
        style={{ bottom: HEIGHT * PARKED_SCALE / 2 + 4, borderColor: COLOR, opacity: parked && anchor ? 1 : 0 }}>
        {card.cost}<span className={styles.egg} />
      </span>
      <div ref={innerRef} className="absolute" style={{ left: -WIDTH / 2, top: -HEIGHT / 2, width: WIDTH, height: HEIGHT, transformOrigin: "50% 50%" }}>
        <div ref={spinRef} className="h-full w-full">
          <button type="button"
            aria-label={t("Mulligan · {n} golden eggs", { n: card.cost })}
            tabIndex={interactive ? 0 : -1}
            className={styles.floatingCard}
            style={{ "--card-color": COLOR, pointerEvents: interactive ? "auto" : "none", cursor: "pointer", padding: 0, display: "block" } as React.CSSProperties}
            onPointerEnter={card.onEnter}
            onPointerLeave={event => card.onLeave(event.pointerType)}
            onClick={card.onPress}>
            <span className={styles.title}>Mulligan</span>
            <span className={styles.art} style={{ aspectRatio: `${artW}/${artH}` }}>
              <img src="/power-cards/powers-art.png" alt="" draggable={false}
                style={{ width: `${(POWER_CARD_SPRITE_WIDTH / artW) * 100}%`, left: `${(-artX / artW) * 100}%`, top: `${(-artY / artH) * 100}%` }} />
            </span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
