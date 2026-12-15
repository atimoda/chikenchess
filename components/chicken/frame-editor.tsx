"use client"

// The Vestiário's Hit-area editor (admin): each class's body frame (lib/chicken/body-frame.ts) in each pose, drawn over
// a real character in that pose (a chicken engine driven like another browser's chicken, so the pose is the game's),
// with the box and the health bar draggable, and matching sliders beside it.
import { useRef, useState } from "react"
import { RigPreview } from "./rig-preview"
import { PatioRange } from "@/components/ui/patio-range"
import type { ChickenArtSet, ChickenLook } from "@/lib/chicken/look-art"
import {
  FRAME_KEYS, FRAME_POSES, POSE_LABEL, frameFor, withFrame,
  type BodyFrame, type BodyFrames, type FrameClass, type FramePose,
} from "@/lib/chicken/body-frame"
import { cn } from "@/lib/utils"
import { useT } from "@/lib/i18n"

type Drag = { kind: "move" | "w" | "h" | "bar"; x0: number; y0: number; f: BodyFrame }
// the state the engine animates for each pose, and the surface she is on (a wall on her right while clinging)
const POSE_STATE: Record<FramePose, string> = { stand: "idle", crouch: "crouch", brood: "brood", air: "jump", seat: "seat", cling: "cling" }
const CLING_ANGLE = -Math.PI / 2
const angleOf = (pose: FramePose) => (pose === "cling" ? CLING_ANGLE : 0)

/** The character in `pose` with `cls`'s frame over it; `look` (Chi, Pig, Ken) or `art` (a Kid). */
export function PosePreview({ cls, pose, look, art, frames, onChange }: { cls: FrameClass; pose: FramePose; look: ChickenLook; art: ChickenArtSet | null; frames: BodyFrames; onChange: (f: BodyFrames) => void }) {
  const t = useT()
  const svg = useRef<SVGSVGElement>(null)
  const f = frameFor(frames, cls, pose), angle = angleOf(pose)
  const [fixed, setFixed] = useState<BodyFrame | null>(null)
  const fit = fixed ?? f
  const width = Math.max(190, fit.w + 2 * Math.abs(fit.x)), height = Math.max(245, fit.h + fit.y, fit.bar + 16)
  // her axes on screen: along the surface (t) and away from it (n)
  const tx = Math.cos(angle), ty = Math.sin(angle), nx = Math.sin(angle), ny = -Math.cos(angle)
  const pt = (a: number, u: number) => ({ x: tx * a + nx * u, y: ty * a + ny * u })
  const corners = [pt(f.x - f.w / 2, f.y), pt(f.x + f.w / 2, f.y), pt(f.x + f.w / 2, f.y + f.h), pt(f.x - f.w / 2, f.y + f.h)]
  const aabb = { l: Math.min(...corners.map(c => c.x)), r: Math.max(...corners.map(c => c.x)), t: Math.min(...corners.map(c => c.y)), b: Math.max(...corners.map(c => c.y)) }
  const wHandle = pt(f.x + f.w / 2, f.y + f.h / 2), hHandle = pt(f.x, f.y + f.h), bar = pt(0, f.bar)

  const drag = useRef<Drag | null>(null)
  const at = (e: React.PointerEvent) => {
    const m = svg.current?.getScreenCTM()
    return m ? new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()) : new DOMPoint(0, 0)
  }
  const start = (kind: Drag["kind"]) => (e: React.PointerEvent) => {
    e.stopPropagation(); e.preventDefault()
    ;(e.target as Element).setPointerCapture(e.pointerId)
    const p = at(e)
    setFixed(f)
    drag.current = { kind, x0: p.x, y0: p.y, f: { ...f } }
  }
  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const p = at(e), dx = p.x - d.x0, dy = p.y - d.y0
    // the pointer's move in her own units: along the surface (a) and away from it (u)
    const a = (dx * tx + dy * ty), u = (dx * nx + dy * ny)
    const n = { ...d.f }
    if (d.kind === "move") { n.x = d.f.x + a; n.y = d.f.y + u }
    else if (d.kind === "w") n.w = Math.max(10, d.f.w + a * 2)
    else if (d.kind === "h") n.h = Math.max(10, d.f.h + u)
    else n.bar = Math.max(0, d.f.bar + u)
    for (const { key, min, max } of FRAME_KEYS) n[key] = Math.round(Math.max(min, Math.min(max, n[key])))
    onChange(withFrame(frames, cls, pose, n))
  }
  const end = () => { drag.current = null; setFixed(null) }

  return (
    <RigPreview look={look} art={art} state={POSE_STATE[pose]} cling={angle || undefined} width={angle ? height : width} height={angle ? width : height}>
      {zoom => <svg ref={svg} className="absolute inset-0 h-full w-full touch-none overflow-visible" onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
          <title>{t("Hit-area: arraste a caixa, a bolinha da borda, a do topo ou a barra de vida")}</title>
          {/* the floor, or the wall she clings to */}
          {pose === "cling"
            ? <line x1={0} x2={0} y1={-4000} y2={4000} stroke="rgba(31,211,154,0.55)" strokeWidth={2 / zoom} />
            : <line x1={-4000} x2={4000} y1={0} y2={0} stroke="rgba(31,211,154,0.55)" strokeWidth={2 / zoom} />}
          {/* turned with her on a wall: what the game tests is the box around it (dotted) */}
          {angle !== 0 && <rect x={aabb.l} y={aabb.t} width={aabb.r - aabb.l} height={aabb.b - aabb.t} fill="none" stroke="rgba(76,201,240,0.5)" strokeWidth={1 / zoom} strokeDasharray={`${2 / zoom} ${3 / zoom}`} />}
          <polygon points={corners.map(c => `${c.x},${c.y}`).join(" ")} fill="rgba(76,201,240,0.14)" stroke="#4cc9f0" strokeWidth={1.5 / zoom} strokeDasharray={`${5 / zoom} ${4 / zoom}`} className="cursor-move" onPointerDown={start("move")} />
          <circle cx={wHandle.x} cy={wHandle.y} r={6 / zoom} fill="#4cc9f0" className={angle ? "cursor-ns-resize" : "cursor-ew-resize"} onPointerDown={start("w")} />
          <circle cx={hHandle.x} cy={hHandle.y} r={6 / zoom} fill="#4cc9f0" className={angle ? "cursor-ew-resize" : "cursor-ns-resize"} onPointerDown={start("h")} />
          <g className={angle ? "cursor-ew-resize" : "cursor-ns-resize"} onPointerDown={start("bar")} transform={`translate(${bar.x} ${bar.y}) scale(1.6)`}>
            <rect x={-40} y={-9} width={80} height={18} fill="transparent" />
            <rect x={-32} y={-4} width={64} height={8} rx={4} fill="#0b0f0c" opacity={0.8} />
            <rect x={-30} y={-2} width={60} height={4} rx={2} fill="#3fcf6b" />
          </g>
        </svg>}
    </RigPreview>
  )
}

export function FrameControls({ cls, pose, onPose, frames, saved, onChange }: {
  cls: FrameClass; pose: FramePose; onPose: (p: FramePose) => void; frames: BodyFrames; saved: BodyFrames; onChange: (f: BodyFrames) => void
}) {
  const t = useT()
  const f = frameFor(frames, cls, pose), s = frameFor(saved, cls, pose)
  const own = pose === "stand" || !!frames[cls].poses?.[pose]
  const set = (key: keyof BodyFrame, v: number) => { if (Number.isFinite(v)) onChange(withFrame(frames, cls, pose, { ...f, [key]: v })) }
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
  const seg = (on: boolean, changed: boolean) => cn("h-8 flex-1 whitespace-nowrap rounded-md px-2 font-semibold", on ? "bg-[#22302a] text-white shadow-[inset_0_0_0_1px_rgba(31,211,154,0.6)]" : "text-[#93a79a] hover:text-white", changed && "text-amber-300")
  return (
    <section className="grid gap-3 px-4 py-3.5">
      {/* a pose without its own frame uses the standing one: its name is dimmed */}
      <div role="radiogroup" aria-label={t("Pose")} className="grid grid-cols-3 gap-1">
        {FRAME_POSES.map(p => (
          <button key={p} type="button" role="radio" aria-checked={pose === p} onClick={() => onPose(p)}
            className={cn(seg(pose === p, !same(frameFor(frames, cls, p), frameFor(saved, cls, p))), p !== "stand" && !frames[cls].poses?.[p] && pose !== p && "opacity-60")}>{t(POSE_LABEL[p])}</button>
        ))}
      </div>
      <div className="grid gap-1.5 @2xl:grid-cols-2">
        {FRAME_KEYS.map(k => <PatioRange key={k.key} label={t(k.label)} min={k.min} max={k.max} value={f[k.key]}
          changed={f[k.key] !== s[k.key]} onChange={v => set(k.key, v)} onReset={() => set(k.key, s[k.key])} />)}
      </div>
      <div className="flex justify-end">
        {pose === "stand"
          ? <button type="button" onClick={() => onChange(withFrame(frames, cls, "stand", null))} className="h-8 rounded-md border border-white/20 px-3 hover:border-primary">{t("Padrão")}</button>
          : <button type="button" disabled={!own} onClick={() => onChange(withFrame(frames, cls, pose, null))} className="h-8 rounded-md border border-white/20 px-3 hover:border-primary disabled:opacity-45">{t("Igual a Em pé")}</button>}
      </div>
    </section>
  )
}
