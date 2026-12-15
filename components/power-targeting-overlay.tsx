"use client"

import React from "react"
import { createPortal } from "react-dom"
import { Shield, Snowflake } from "lucide-react"
import type { MatchPowerKind } from "@/lib/chess-powers"
import { MATCH_POWER_CARD_META, POWER_CARD_SPRITE_WIDTH } from "@/lib/power-card-flight"
import styles from "./power-targeting-overlay.module.css"

interface PowerTargetingOverlayProps {
  armedPower: MatchPowerKind | null
  showCard: boolean
  cursorRef: React.RefObject<HTMLDivElement | null>
  cardOuterRef: React.RefObject<HTMLDivElement | null>
  cardInnerRef: React.RefObject<HTMLDivElement | null>
}

/**
 * Portal rendered while Freeze or Shield is armed/dragged:
 * - Always keeps the circular Snowflake/Shield cursor badge.
 * - In Modo cards (`showCard`), also carries the smaller floating card above the pointer/touch.
 */
export function PowerTargetingOverlay({
  armedPower,
  showCard,
  cursorRef,
  cardOuterRef,
  cardInnerRef,
}: PowerTargetingOverlayProps) {
  if (!armedPower || typeof document === "undefined") return null
  const meta = MATCH_POWER_CARD_META[armedPower]
  const [artX, artY, artW, artH] = meta.art

  return createPortal(
    <>
      {showCard && (
        <div
          ref={cardOuterRef}
          data-power-floating-card={armedPower}
          aria-hidden="true"
          className={styles.floatingOuter}
          style={{ transform: "translate3d(-200px, -200px, 0)" }}
        >
          <div
            ref={cardInnerRef}
            className={styles.floatingCard}
            style={{ "--card-color": meta.color } as React.CSSProperties}
          >
            <span className={styles.title}>{meta.name}</span>
            <span className={styles.cost}>
              {meta.cost}
              <span className={styles.egg} />
            </span>
            <span className={styles.art} style={{ aspectRatio: `${artW}/${artH}` }}>
              <img
                src="/power-cards/powers-art.png"
                alt=""
                draggable={false}
                style={{
                  width: `${(POWER_CARD_SPRITE_WIDTH / artW) * 100}%`,
                  left: `${(-artX / artW) * 100}%`,
                  top: `${(-artY / artH) * 100}%`,
                }}
              />
            </span>
          </div>
        </div>
      )}
      <div
        ref={cursorRef}
        data-power-cursor={armedPower}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-[9999] flex h-7 w-7 items-center justify-center rounded-full border border-cyan-100/60 bg-black/75 text-cyan-100 opacity-0 shadow-[0_0_12px_rgba(165,243,252,.55)]"
        style={{ transform: "translate3d(-100px, -100px, 0)" }}
      >
        {armedPower === "freeze" ? <Snowflake className="h-[18px] w-[18px]" /> : <Shield className="h-[18px] w-[18px]" />}
      </div>
    </>,
    document.body,
  )
}
