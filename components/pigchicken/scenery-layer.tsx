"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"
import { serverDrawing, subscribeDrawing, wantedDrawing, webglLost } from "@/lib/drawing-mode"
import { afterGameFrame } from "@/lib/game-frame"
import type { GlStage } from "./draw/gl/batch"
import { openStage } from "./draw/gl/layer"
import { SceneryPainter } from "./draw/gl/scenery"

/**
 * The Pátio's scenery in WebGL (draw/gl/scenery.ts), on a canvas just under the page's world (`worldRef`), which goes
 * on showing what is not drawn here. off: all of it stays HTML (the Modo editor); so it does in a split screen.
 */
export function SceneryLayer({ worldRef, off = false }: { worldRef: React.RefObject<HTMLDivElement | null>; off?: boolean }) {
  return useSyncExternalStore(subscribeDrawing, wantedDrawing, serverDrawing) === "webgl" && !off ? <SceneryCanvas worldRef={worldRef} /> : null
}
function SceneryCanvas({ worldRef }: { worldRef: React.RefObject<HTMLDivElement | null> }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    let gl: GlStage | null = openStage(canvas), painter: SceneryPainter | null = null, world: HTMLElement | null = null, losses = 0
    if (!gl) return
    const close = () => { painter?.release(); painter = null; world = null }
    const lost = (e: Event) => { e.preventDefault(); close(); gl = null; losses++; canvas.hidden = true; webglLost("scenery", true) }
    const back = () => { if (losses < 3) { gl = openStage(canvas); canvas.hidden = !gl; webglLost("scenery", !gl) } }
    canvas.addEventListener("webglcontextlost", lost); canvas.addEventListener("webglcontextrestored", back)
    const stage = canvas.parentElement!
    const stop = afterGameFrame(() => {
      if (!gl) return
      if (worldRef.current !== world) { close(); world = worldRef.current; if (world) { painter = new SceneryPainter(world, gl); } }
      if (!painter) return
      const split = stage.closest("[data-patio-split]") !== null
      if (canvas.hidden !== split) canvas.hidden = split
      if (split) painter.rest(); else painter.paint(performance.now())
    })
    return () => { stop(); close(); webglLost("scenery", false); canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", back) }
  }, [worldRef])
  return <canvas ref={ref} data-scenery-layer aria-hidden="true" className="pointer-events-none fixed inset-0 h-full w-full" />
}
