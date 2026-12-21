"use client"

// Interactive track node overlay for a selected Montanha-russa in the Modo editor:
// - Displays each segment colored by its track type (Normal, Estação, Corrente, Acelerador, Freio) along the live spline
// - Drag any node to reshape hills, drops and loops in real time (the element box refits automatically)
// - Click anywhere on the track curve to insert a new node and drag it immediately
// - Double-click a node or press Delete/Backspace to remove it (minimum 3 nodes kept)
// - Arrow keys nudge the focused node (1 px, or 10 px with Shift)
import { useRef } from "react"
import { ELEMENT_DEFS, type LayoutElement } from "@/lib/pigchicken/layout"
import {
  COASTER_SEG_COLORS, buildCoasterTrack, coasterWorldNodes, defaultCoaster, fitCoaster,
  insertCoasterNode, nearestCoasterSegment, removeCoasterNode, type WorldCoasterNode,
} from "@/lib/pigchicken/rollercoaster"
import { screenToWorld } from "@/lib/pigchicken/live-camera"
import { useT } from "@/lib/i18n"

const PAD = 32

type Drag = {
  pointer: number
  index: number
  start: WorldCoasterNode[]
  base: LayoutElement
  offset: [number, number]
  sx: number
  sy: number
  moved: boolean
  step: string
}

export function CoasterPoints({
  el,
  selectedNode,
  onSelectNode,
  onChange,
}: {
  el: LayoutElement
  selectedNode: number
  onSelectNode: (index: number) => void
  onChange: (el: LayoutElement, step?: string) => void
}) {
  const t = useT()
  const drag = useRef<Drag | null>(null)
  const coaster = el.params.rollercoaster ?? defaultCoaster()
  const world = coasterWorldNodes(el, coaster.nodes)
  const track = buildCoasterTrack(el, coaster)
  const d = ELEMENT_DEFS[el.kind]
  const activeIdx = Math.max(0, Math.min(world.length - 1, selectedNode))

  const apply = (nextWorld: WorldCoasterNode[], base: LayoutElement, step?: string) => {
    const fit = fitCoaster(nextWorld, d.minW, d.minH)
    const cur = base.params.rollercoaster ?? coaster
    onChange(
      { ...base, x: fit.x, y: fit.y, w: fit.w, h: fit.h, params: { ...base.params, rollercoaster: { ...cur, nodes: fit.nodes } } },
      step,
    )
  }

  const startDrag = (e: React.PointerEvent<SVGElement>, index: number, start: WorldCoasterNode[], moved: boolean) => {
    const p = screenToWorld(e.clientX, e.clientY)
    drag.current = {
      pointer: e.pointerId,
      index,
      start,
      base: el,
      offset: [start[index].x - p.x, start[index].y - p.y],
      sx: e.clientX,
      sy: e.clientY,
      moved,
      step: `coaster:${el.id}:${e.timeStamp}`,
    }
    e.currentTarget.setPointerCapture(e.pointerId)
    onSelectNode(index)
  }

  const onMove = (e: React.PointerEvent<SVGElement>) => {
    const g = drag.current
    if (!g || g.pointer !== e.pointerId) return
    if (!g.moved && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < 2) return
    g.moved = true
    const p = screenToWorld(e.clientX, e.clientY)
    const next = g.start.map((q, i) =>
      i === g.index ? { ...q, x: Math.round(p.x + g.offset[0]), y: Math.round(p.y + g.offset[1]) } : q,
    )
    apply(next, g.base, g.step)
  }

  const onUp = (e: React.PointerEvent<SVGElement>) => {
    if (drag.current?.pointer === e.pointerId) {
      onMove(e)
      drag.current = null
    }
  }

  const remove = (index: number) => {
    const next = removeCoasterNode(world, index)
    if (!next) return
    apply(next, el)
    onSelectNode(Math.max(0, Math.min(next.length - 1, index - 1)))
  }

  // Group sampled front-track points by segment index so each segment renders in its own type color
  const frontSamples = track.samples.filter(sp => !sp.inBack)
  const segPolys: { segIndex: number; color: string; points: string }[] = []
  for (let segIdx = 0; segIdx < world.length - 1; segIdx++) {
    const pts = frontSamples.filter(sp => sp.segIndex === segIdx)
    const nextFirst = frontSamples.find(sp => sp.segIndex === segIdx + 1)
    if (nextFirst) pts.push(nextFirst)
    if (pts.length < 2) continue
    segPolys.push({
      segIndex: segIdx,
      color: COASTER_SEG_COLORS[world[segIdx].seg],
      points: pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
    })
  }
  const fullCurve = frontSamples.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")
  const b = { x: el.x - PAD, y: el.y - PAD, w: el.w + PAD * 2, h: el.h + PAD * 2 }

  return (
    <svg
      data-chicken-ignore
      aria-label={t("Nós do trilho")}
      className="absolute z-[1] overflow-visible"
      style={{ left: b.x, top: b.y, width: b.w, height: b.h, pointerEvents: "none" }}
      viewBox={`${b.x} ${b.y} ${b.w} ${b.h}`}
      onContextMenu={e => e.preventDefault()}
    >
      {/* Colored spline segments */}
      {segPolys.map(s => (
        <g key={s.segIndex}>
          <polyline points={s.points} fill="none" stroke="#120f08" strokeWidth={s.segIndex === activeIdx ? 6 : 4.5} strokeLinejoin="round" opacity={0.75} />
          <polyline
            points={s.points}
            fill="none"
            stroke={s.color}
            strokeWidth={s.segIndex === activeIdx ? 3.4 : 2.2}
            strokeDasharray={s.segIndex === activeIdx ? undefined : "8 5"}
            strokeLinejoin="round"
          />
        </g>
      ))}

      {/* Click anywhere on the track curve to insert a new node and drag it */}
      {fullCurve && (
        <polyline
          points={fullCurve}
          fill="none"
          stroke="transparent"
          strokeWidth={18}
          strokeLinejoin="round"
          style={{ pointerEvents: "stroke", cursor: "copy", touchAction: "none" }}
          onPointerDown={e => {
            if (e.button !== 0) return
            e.preventDefault()
            e.stopPropagation()
            const p = screenToWorld(e.clientX, e.clientY)
            const near = nearestCoasterSegment(world, p.x, p.y)
            const next = insertCoasterNode(world, near.segIndex, { x: Math.round(p.x), y: Math.round(p.y) })
            if (!next) return
            startDrag(e, near.segIndex + 1, next, true)
            apply(next, el, drag.current!.step)
          }}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        />
      )}

      {/* Draggable track control nodes */}
      {world.map((pt, i) => {
        const isSel = i === activeIdx
        const col = COASTER_SEG_COLORS[pt.seg]
        return (
          <g
            key={i}
            role="button"
            tabIndex={0}
            aria-label={t("Ponto {v} de {length} · {v2}, {v3}", { v: i + 1, length: world.length, v2: Math.round(pt.x), v3: Math.round(pt.y) })}
            style={{ pointerEvents: "all", cursor: "grab", touchAction: "none", outline: "none" }}
            onPointerDown={e => {
              if (e.button !== 0) return
              e.preventDefault()
              e.stopPropagation()
              ;(e.currentTarget as SVGGElement).focus({ preventScroll: true })
              startDrag(e, i, world, false)
            }}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onDoubleClick={e => { e.stopPropagation(); remove(i) }}
            onFocus={() => onSelectNode(i)}
            onKeyDown={e => {
              if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); e.stopPropagation(); remove(i); return }
              if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) return
              e.preventDefault()
              e.stopPropagation()
              const k = e.shiftKey ? 10 : 1
              const dx = (Number(e.key === "ArrowRight") - Number(e.key === "ArrowLeft")) * k
              const dy = (Number(e.key === "ArrowDown") - Number(e.key === "ArrowUp")) * k
              apply(world.map((q, j) => (j === i ? { ...q, x: q.x + dx, y: q.y + dy } : q)), el)
            }}
          >
            <circle cx={pt.x} cy={pt.y} r={15} fill="transparent" />
            <circle cx={pt.x} cy={pt.y} r={isSel ? 8.5 : 6.8} fill={isSel ? col : "#2a2438"} stroke="#fff7dc" strokeWidth={2} />
            <circle cx={pt.x} cy={pt.y} r={isSel ? 11.2 : 9.2} fill="none" stroke="#1a1524" strokeWidth={2} />
          </g>
        )
      })}
    </svg>
  )
}
