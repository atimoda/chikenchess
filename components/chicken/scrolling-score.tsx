import { useEffect, useRef, useState } from "react"
import { cancelGameFrame, requestGameFrame } from "@/lib/game-frame"
import { followScore, type Engraving } from "@/lib/score/notation"
import type { StageMusic } from "./use-stage-music"

// Mounted only when requested. Translate the engraved strip and update just the sounding heads.
export function ScrollingScore({ music, part, height }: { music: StageMusic; part: string; height: number }) {
  const { score, player, position, id } = music
  const path = `/scores/${id}-${part}`
  const [sheet, setSheet] = useState<Engraving | null>(null)
  const strip = useRef<HTMLDivElement>(null)
  const lights = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const controller = new AbortController()
    void fetch(path + ".json", { signal: controller.signal }).then(r => r.json())
      .then(data => { if (!controller.signal.aborted) setSheet(data) }).catch(() => { /* offline */ })
    return () => controller.abort()
  }, [path])

  useEffect(() => {
    const el = strip.current, layer = lights.current
    if (!score || !sheet || !el || !layer) return
    const cursor = followScore(score, sheet)
    let raf = 0, last = -1, active = false
    const draw = () => {
      raf = requestGameFrame(draw)
      const p = player.current, seconds = p?.position() ?? position.current
      if (seconds === last && active === !!p) return
      active = !!p
      last = seconds
      el.style.transform = `translateX(${-cursor.x(seconds) * height / sheet.height}px)`
      const notes = p?.sounding(part) ?? []
      let count = 0
      for (const note of notes) {
        const head = cursor.head(note, seconds)
        if (!head) continue
        let dot = layer.children[count++]
        if (!dot) {
          dot = document.createElementNS("http://www.w3.org/2000/svg", "circle")
          dot.setAttribute("r", "1.01")
          layer.appendChild(dot)
        }
        if (dot.getAttribute("cx") !== String(head[2]) || dot.getAttribute("cy") !== String(head[3])) {
          dot.setAttribute("cx", String(head[2]))
          dot.setAttribute("cy", String(head[3]))
        }
      }
      while (layer.children.length > count) layer.lastChild?.remove()
    }
    draw()
    return () => cancelGameFrame(raf)
  }, [score, sheet, height, player, position, part])

  if (!sheet || !score) return null
  return (
    <div role="img" aria-label={score.title} className="relative overflow-hidden drop-shadow-[0_1px_2px_#000]" style={{ height }}>
      <div className="absolute inset-y-0 left-[39%] w-px bg-amber-300/70" />
      <div ref={strip} className="absolute left-[39%] h-full" style={{ width: height * sheet.width / sheet.height }}>
        <div className="absolute inset-0 bg-[#fff7e5]" style={{ mask: `url(${path}.svg) 0 0 / 100% 100% no-repeat` }} />
        <svg ref={lights} className="absolute inset-0 h-full w-full" viewBox={`0 0 ${sheet.width} ${sheet.height}`} fill="#ffad33" fillOpacity={0.9} />
      </div>
    </div>
  )
}
