"use client"

// Behind the last picture of a phase's cutscene (lib/cutscene/curtain.ts), the playground says when it may be seen: she is
// out of the portal and on her feet where this Pátio starts, in view of a camera that is settling, her chicks are with her
// and the frames come at an even pace.
// A player who already moves does not wait. Nothing on screen; without a picture up, nothing at all.
import { useEffect, useRef } from "react"
import type { ChickenEngine } from "@/lib/chicken/engine"
import { curtain } from "@/lib/cutscene/curtain"
import { liveCamera } from "@/lib/pigchicken/live-camera"
import { stageWidth } from "@/lib/stage-size"

const NEAR = 60, EVEN = 6, LATE = 60, SETTLING = 3

export function CurtainCall({ engine, patioId, startX }: { engine: ChickenEngine | null; patioId: string | null; startX: number }) {
  const start = useRef(startX)
  useEffect(() => { start.current = startX })
  useEffect(() => {
    if (!engine || !patioId) return
    let frame = 0, last = performance.now(), even = 0, seen = Infinity
    const look = (now: number) => {
      const covered = curtain.over() === patioId, brood = curtain.brood(patioId), took = now - last; last = now
      if (!covered && !brood) return
      frame = requestAnimationFrame(look)
      const her = engine.getMotionState(), here = her.grounded && !her.state.startsWith("portal") && Math.abs(liveCamera.x + her.x - start.current) < NEAR
      if (!curtain.stands(patioId)) {
        // (her chicks are put beside her on the screen: she has to be on it)
        if (here && her.x > NEAR && her.x < stageWidth() - NEAR && Math.abs(her.x - seen) < SETTLING) curtain.stand(patioId)
        seen = her.x
        return
      }
      even = took < LATE && !brood ? even + 1 : 0
      if (!here) curtain.lift(patioId, true); else if (even >= EVEN) curtain.lift(patioId)
    }
    look(last)
    return () => cancelAnimationFrame(frame)
  }, [engine, patioId])
  return null
}
