"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { createChickenEngine } from "@/lib/chicken/engine"
import { playMovement } from "@/lib/chicken/movement-preview"
import type { BodyMove } from "@/lib/chicken/movement-editor"
import type { ChickenParams } from "@/lib/chicken/params"
import type { ChickenArtSet, ChickenLook } from "@/lib/chicken/look-art"

// The drawing and SVG handles share rig units, with the feet at (0,0). Only the available
// space is React state. Changing a skin, a pose or a class never writes back an engine scale.
export function RigPreview({ look, art, state, vx = 0, cling, demo, width, height, children }: {
  look: ChickenLook; art?: ChickenArtSet | null; state: string; vx?: number; cling?: number
  demo?: { id: BodyMove; params: ChickenParams }
  width: number; height: number; children?: (zoom: number) => ReactNode
}) {
  const box = useRef<HTMLDivElement>(null), host = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const live = useRef({ state, vx, cling })
  live.current = { state, vx, cling }
  useEffect(() => {
    const el = box.current!
    const ro = new ResizeObserver(() => {
      const w = el.clientWidth, h = el.clientHeight
      setSize(s => s.w === w && s.h === h ? s : { w, h })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const currentDemo = useRef(demo)
  currentDemo.current = demo
  const movement = demo?.id
  const initial = useRef({ look, art })
  const engine = useRef<ReturnType<typeof createChickenEngine> | null>(null)
  useEffect(() => {
    const { look, art } = initial.current
    const eng = createChickenEngine(host.current!, { groundHeight: 0, fixedScale: true, rigPreview: movement ? "motion" : true, ghost: true, look, art: art ?? undefined, species: art ? "chick" : undefined })
    eng.setGame({ gameMode: true })
    if (movement) playMovement(eng, movement, () => currentDemo.current!.params)
    else eng.setRemote(() => ({ x: 0, y: 0, vy: 0, face: 1, ...live.current }))
    engine.current = eng
    return () => { eng.destroy(); engine.current = null }
  }, [movement])
  useEffect(() => {
    const eng = engine.current!
    eng.setSpecies(art ? "chick" : undefined)
    eng.setArt(art ?? null)
    eng.setLook(look)
  }, [look, art])

  const zoom = Math.max(.1, Math.min(3, size.w * (cling ? .68 : .92) / width, size.h * .76 / height))
  return <div ref={box} className="absolute inset-0 overflow-hidden">
    <div className="absolute inset-0 origin-top-left" style={{ visibility: size.w ? "visible" : "hidden", transform: `translate(${cling ? '75%' : '50%'}, ${cling ? '50%' : '83%'}) scale(${zoom})` }}>
      <div ref={host} className="pointer-events-none absolute inset-0" />
      {children?.(zoom)}
    </div>
  </div>
}
