"use client"

import { memo, useId, useMemo, useSyncExternalStore } from "react"
import { defaultDome, domeDoorPath, domeDoors, domeMesh, domeWindows, type DomeParams } from "@/lib/pigchicken/dome"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"
import { useT } from "@/lib/i18n"
import type { LayoutElement } from "@/lib/pigchicken/layout"
import { SceneryRegion } from "./scenery-region"
const glass = ["#93bfc4", "#a8d0cf", "#d6e6dc", "#bfdad5", "#719ba9"]
const metal = ["#819098", "#b0b3b1", "#e2dbcb", "#bfc3bc", "#8c9ca6"]
const interior = ["#30434a", "#40555a", "#536363", "#486066", "#374d57"]

type MeshEditor = {
  mode: "windows" | "angles"
  vertex: number
  onCell: (i: number) => void
  onVertex: (i: number) => void
}

export const DomeArt = memo(function DomeArt({ dome, id = "preview", part = "preview", hot = 0, editor }: {
  dome: DomeParams; id?: string; part?: "preview" | "interior" | "front" | "back"; hot?: number; editor?: MeshEditor
}) {
  const t = useT()
  const clip = useId()
  const mesh = useMemo(() => domeMesh(dome), [dome])
  const frontPoints = mesh.cells.map(cell => cell.map(point => point.join(",")).join(" "))
  const backPoints = useMemo(() => part === "front" ? [] : domeMesh(dome, true).cells.map(cell => cell.map(point => point.join(",")).join(" ")), [dome, part])
  const silhouette = `M${mesh.outline.map(point => point.join(" ")).join(" L")} Z`
  const windows = useMemo(() => dome.windows ? new Set(dome.windows) : domeWindows(id, dome.windowPercent), [id, dome.windowPercent, dome.windows])
  const doors = domeDoors(dome)
  const skin = dome.cover === "glass" ? glass : metal
  const frame = dome.frame === "metal" ? "#596870" : "#563d2a"
  const beamWidth = dome.thickness / 30
  const front = part === "preview" || part === "front"
  const doorCutouts = doors.map(door => domeDoorPath(door, dome.doorShape))
  const button = (label: string, pressed: boolean, activate: () => void) => ({
    role: "button", tabIndex: 0, "aria-label": label, "aria-pressed": pressed,
    className: "cursor-pointer focus-visible:outline-none focus-visible:stroke-white",
    onClick: activate,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " ") return
      e.preventDefault(); e.stopPropagation(); activate()
    },
  })
  return (
    <svg aria-hidden={editor ? undefined : true} viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
      {part !== "front" && <>
        <path d={silhouette} fill="#253438" fillOpacity=".82" />
        {backPoints.map((value, i) => <polygon key={i} points={value} fill={interior[(i * 7 + Math.floor(i / 3)) % interior.length]} fillOpacity={0.78}
          stroke={dome.frame === "metal" ? "#74848d" : "#8b6748"} strokeWidth={beamWidth * 0.75} strokeLinejoin="round" />)}
        <path d="M1 100 Q50 84 99 100Z" fill={dome.frame === "metal" ? "#677576" : "#77624b"} />
        <path d="M1 100H99" stroke={frame} strokeWidth="1.1" />
        {part === "interior" && doorCutouts.map((d, i) => <path key={d} d={d} fill="none"
          stroke={(hot & (1 << i)) ? "#efd195" : dome.frame === "metal" ? "#94a5ac" : "#aa8560"} strokeWidth={beamWidth + 0.35} />)}
      </>}
      {front && <>
        <defs><clipPath id={clip}><path clipRule="evenodd" d={silhouette + doorCutouts.map(d => d + "Z").join("")} /></clipPath></defs>
        <g clipPath={`url(#${clip})`}>
          {frontPoints.map((value, i) => <polygon key={i} points={value} fill={windows.has(i) && dome.color2 ? dome.color2 : skin[(i * 7 + Math.floor(i / 3)) % skin.length]}
            fillOpacity={1 - (windows.has(i) ? dome.transparency2 : dome.transparency) / 100} stroke={frame} strokeWidth={beamWidth} strokeLinejoin="round" />)}
        </g>
        {doorCutouts.map((d, i) => <path key={d} d={d} fill="none" stroke={(hot & (1 << i)) ? "#efd195" : frame} strokeWidth={0.35 + beamWidth} />)}
      </>}
      {editor?.mode === "windows" && <g clipPath={`url(#${clip})`}>
        {frontPoints.map((value, i) => <polygon key={i} points={value} fill={windows.has(i) ? "#f6d483" : "transparent"}
          fillOpacity={0.22} stroke={windows.has(i) ? "#f6d483" : "transparent"} strokeWidth={0.48}
          {...button(t("Célula {n}", { n: i + 1 }), windows.has(i), () => editor.onCell(i))} />)}
      </g>}
      {editor?.mode === "angles" && mesh.handles.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={2.05} fill={editor.vertex === i ? "#f6d483" : "#30434a"} stroke="#f6d483" strokeWidth={0.55}
          {...button(t("Vértice {n}", { n: i + 1 }), editor.vertex === i, () => editor.onVertex(i))} />
      ))}
    </svg>
  )
})

export function PlacedDomeArt({ el }: { el: Pick<LayoutElement, "id" | "params"> }) {
  const open = useSyncExternalStore(houseRoomsStore.subscribe, () => houseRoomsStore.isOpen(el.id), () => false)
  return open ? null : <DomeArt dome={el.params.dome ?? defaultDome()} id={el.id} part="back" />
}

export function DomeFronts({ elements, editing }: { elements: LayoutElement[]; editing: boolean }) {
  const open = useSyncExternalStore(houseRoomsStore.subscribe, () => houseRoomsStore.open, () => houseRoomsStore.open)
  return elements.map(el => el.kind === "dome" && (!el.hidden || editing) && !open.has(el.id) && (
    <SceneryRegion key={el.id} bounds={el} data-dome-front={el.id} className="absolute" style={{ left: el.x, top: el.y, width: el.w, height: el.h, opacity: el.hidden ? 0.35 * el.opacity : el.opacity }}>
      <DomeDoorArt el={el} part="front" />
    </SceneryRegion>
  ))
}

export function DomeDoorArt({ el, part }: { el: LayoutElement; part: "front" | "interior" }) {
  const hot = useSyncExternalStore(houseRoomsStore.subscribe, () => houseRoomsStore.doorHighlights(el.id), () => 0)
  return <DomeArt dome={el.params.dome ?? defaultDome()} id={el.id} part={part} hot={hot} />
}
