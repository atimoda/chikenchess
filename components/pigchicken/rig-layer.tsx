"use client"

import { useEffect, useRef, useSyncExternalStore } from "react"
import { serverDrawing, subscribeDrawing, wantedDrawing, webglLost } from "@/lib/drawing-mode"
import { afterGameFrame } from "@/lib/game-frame"
import { stageHeight, stageWidth } from "@/lib/stage-size"
import type { GlStage } from "./draw/gl/batch"
import { openStage } from "./draw/gl/layer"
import { RigPainter } from "./draw/gl/rigs"

// back to front, as the page stacks their hosts
const depth = new WeakMap<Element, number>()
function actors(stage: HTMLElement) {
  const hosts = [...stage.children].filter(el => el.hasAttribute("data-patio-actors"))
  for (const h of hosts) if (!depth.has(h)) depth.set(h, Number(getComputedStyle(h).zIndex) || 0)
  return hosts.sort((a, b) => depth.get(a)! - depth.get(b)!).flatMap(h => [...h.querySelectorAll<SVGSVGElement>("svg[data-chicken-rig]")])
}

/**
 * The Pátio's characters in WebGL (draw/gl/rigs.ts), on one canvas over the hosts of their SVGs (`data-patio-actors`).
 * In a split screen they stay SVG: the other views show the same drawings (split-view.tsx).
 */
export function RigLayer() {
  return useSyncExternalStore(subscribeDrawing, wantedDrawing, serverDrawing) === "webgl" ? <RigCanvas /> : null
}
function RigCanvas() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!, painter = new RigPainter()
    let gl: GlStage | null = openStage(canvas), losses = 0, blank = true
    if (!gl) return
    const lost = (e: Event) => { e.preventDefault(); gl = null; losses++; canvas.hidden = true; painter.release(); webglLost("rigs", true) }
    const back = () => { if (losses < 3) { gl = openStage(canvas); canvas.hidden = !gl; webglLost("rigs", !gl) } }
    canvas.addEventListener("webglcontextlost", lost); canvas.addEventListener("webglcontextrestored", back)
    const stage = canvas.parentElement!
    const off = afterGameFrame(() => {
      if (!gl) return
      const split = stage.closest("[data-patio-split]") !== null, svgs = split ? [] : actors(stage)
      if (!svgs.length && blank) return
      const W = stageWidth(), H = stageHeight(), density = Math.min(2, Math.max(1, window.devicePixelRatio || 1))
      gl.begin(W, H, density, null)
      painter.paint(gl, svgs, W, H)
      gl.end()
      blank = !svgs.length
    })
    return () => { off(); painter.release(); webglLost("rigs", false); canvas.removeEventListener("webglcontextlost", lost); canvas.removeEventListener("webglcontextrestored", back) }
  }, [])
  return <canvas ref={ref} data-rig-layer aria-hidden="true" className="pointer-events-none fixed inset-0 z-[200] h-full w-full" />
}
