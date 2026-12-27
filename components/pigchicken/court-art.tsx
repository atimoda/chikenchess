"use client"

// The Quadra de futebol (lib/pigchicken/football.ts) as part of the scenery: the fence behind, the painted floor, the
// goals, the gate and the scoreboard's box, and in a layer of its own, over the ball and behind the characters, the
// fence in front, which opens while a player of this screen is inside. The ball, the score's numbers and its life bar
// move, so they are drawn by draw/football.ts.
import { memo, useId, useSyncExternalStore } from "react"
import { COURT_POST, courtShape, defaultCourt, goalTop, type CourtParams } from "@/lib/pigchicken/football"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"
import type { LayoutElement } from "@/lib/pigchicken/layout"
import { useCameraOccupied } from "./room-camera"
import { SceneryRegion } from "./scenery-region"

const STEEL = "#2f6f5b", STEEL_LIGHT = "#5fa88e", WIRE = "#c9d8d0"
const FLOOR = 24

function Mesh({ id, size, color, width }: { id: string; size: number; color: string; width: number }) {
  return <pattern id={id} width={size} height={size} patternUnits="userSpaceOnUse"><path d={`M0 0 L${size} ${size} M${size} 0 L0 ${size}`} stroke={color} strokeWidth={width} fill="none" /></pattern>
}
const post = (x: number, y: number, h: number, w = COURT_POST) => <g key={x}><rect x={x} y={y} width={w} height={h} fill={STEEL} /><rect x={x + 2} y={y} width={2.5} height={h} fill={STEEL_LIGHT} /></g>

export const CourtArt = memo(function CourtArt({ court, w, h, hot = false }: { court: CourtParams; w: number; h: number; hot?: boolean }) {
  const id = useId().replace(/:/g, ""), c = courtShape({ x: 0, y: 0, w, h }, court), { gate, board } = c, mid = w / 2
  const spans = Math.max(3, Math.round(w / 260)), rim = hot ? "#ffd34a" : STEEL_LIGHT
  return <svg aria-hidden="true" data-court viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
    <defs>
      <Mesh id={`${id}b`} size={26} color={WIRE} width={1.1} />
      <Mesh id={`${id}n`} size={17} color="#ffffff" width={1.3} />
      <Mesh id={`${id}g`} size={20} color="#e4efe9" width={1.3} />
    </defs>
    {/* the fence behind */}
    <rect x={0} y={0} width={w} height={h} fill="#0f2a24" opacity={0.2} />
    <rect x={0} y={0} width={w} height={h} fill={`url(#${id}b)`} opacity={0.32} />
    {Array.from({ length: spans - 1 }, (_, i) => post((i + 1) * w / spans - 4, 0, h - FLOOR, 8))}
    <rect x={0} y={h * 0.5 - 3} width={w} height={6} fill={STEEL} />
    {/* the low wall and the painted floor */}
    <rect x={0} y={h - FLOOR - 26} width={w} height={26} fill="#a9b3ae" /><rect x={0} y={h - FLOOR - 26} width={w} height={5} fill="#c8d0cb" />
    <rect x={0} y={h - FLOOR} width={w} height={FLOOR} fill="#2f7fa6" /><rect x={0} y={h - FLOOR} width={w} height={4} fill="#25678a" />
    <g fill="#eef5f2">
      <path d={`M${mid - 3} ${h - FLOOR} h6 l2 ${FLOOR} h-10 Z`} /><rect x={0} y={h - FLOOR + 3} width={w} height={2.5} opacity={0.85} />
      {c.goals.map(g => <path key={g.side} d={`M${g.line - 2.5} ${h - FLOOR} h5 l1.5 ${FLOOR} h-8 Z`} />)}
    </g>
    <ellipse cx={mid} cy={h - FLOOR / 2} rx={130} ry={8} fill="none" stroke="#eef5f2" strokeWidth={3} />
    {/* the goals, from the side: the net goes up from the crossbar to the fence, so a ball on it rolls back */}
    {c.goals.map((g, i) => {
      const [ax, ay, bx, by] = goalTop(c, i as 0 | 1), back = 16 * g.side
      return <g key={g.side}>
        <path d={`M${ax} ${ay} L${bx} ${by} L${bx} ${h} L${ax} ${h} Z`} fill={`url(#${id}n)`} opacity={0.72} />
        <path d={`M${ax + back} ${ay - 9} L${ax + back} ${h - 14}`} stroke="#cfd6d6" strokeWidth={6} />
        <path d={`M${ax} ${ay} L${ax + back} ${ay - 9} M${ax} ${ay} L${bx} ${by}`} stroke="#ffffff" strokeWidth={7} strokeLinecap="round" />
        <path d={`M${ax} ${ay - 4} L${ax} ${h - 5}`} stroke="#ffffff" strokeWidth={10} strokeLinecap="round" />
      </g>
    })}
    {/* the gate */}
    <g data-court-gate>
      <rect x={gate.l} y={gate.t} width={gate.r - gate.l} height={h - gate.t} fill="#12332b" opacity={hot ? 0.35 : 0.55} />
      <rect x={gate.l} y={gate.t} width={gate.r - gate.l} height={h - gate.t} fill={`url(#${id}g)`} opacity={0.75} />
      <path d={`M${gate.l} ${h} V${gate.t} H${gate.r} V${h} M${gate.l} ${(gate.t + h) / 2} H${gate.r}`} fill="none" stroke={STEEL} strokeWidth={11} />
      <path d={`M${gate.l} ${h} V${gate.t} H${gate.r} V${h}`} fill="none" stroke={rim} strokeWidth={hot ? 5 : 3} />
      <circle cx={gate.r - 16} cy={(gate.t + h) / 2 + 16} r={6} fill="#f2c14e" />
    </g>
    {/* the scoreboard's box, hung from the fence on top */}
    <path d={`M${board.l + 34} 6 V${board.t} M${board.r - 34} 6 V${board.t}`} stroke="#4b525c" strokeWidth={5} />
    <rect x={board.l} y={board.t} width={board.r - board.l} height={board.b - board.t} rx={9} fill="#3b424d" />
    <rect x={board.l + 6} y={board.t + 6} width={board.r - board.l - 12} height={board.b - board.t - 12} rx={5} fill="#0f1217" />
    <path d={`M${mid - 9} ${(board.t + board.b) / 2 - 9} l18 18 m0 -18 l-18 18`} stroke="#8b93a0" strokeWidth={4} strokeLinecap="round" />
    {/* the sides and the top */}
    {post(0, 0, h)}{post(w - COURT_POST, 0, h)}
    <rect x={0} y={0} width={w} height={COURT_POST} fill={STEEL} /><rect x={0} y={1.5} width={w} height={3} fill={STEEL_LIGHT} />
  </svg>
})

export function PlacedCourtArt({ id, court, w, h }: { id: string; court: CourtParams; w: number; h: number }) {
  const hot = useSyncExternalStore(houseRoomsStore.subscribe, () => houseRoomsStore.atDoor(id), () => false)
  return <CourtArt court={court} w={w} h={h} hot={hot} />
}

// the fence in front of the closed courts, with the gate's place left open
export function CourtFronts({ elements, editing }: { elements: LayoutElement[]; editing: boolean }) {
  const inside = useCameraOccupied()
  return elements.map(el => el.kind === "court" && (!el.hidden || editing) && !inside.has(el.id) && (
    <SceneryRegion key={el.id} bounds={el} data-court-front={el.id} className="absolute" style={{ left: el.x, top: el.y, width: el.w, height: el.h, opacity: el.hidden ? 0.35 * el.opacity : el.opacity }}>
      <CourtFront court={el.params.court ?? defaultCourt()} w={el.w} h={el.h} />
    </SceneryRegion>
  ))
}
const CourtFront = memo(function CourtFront({ court, w, h }: { court: CourtParams; w: number; h: number }) {
  const id = useId().replace(/:/g, ""), { gate, board } = courtShape({ x: 0, y: 0, w, h }, court)
  // (round the gate and the scoreboard, which are read through it)
  const holes = [gate, board].map(r => `M${r.l} ${r.t} V${r.b} H${r.r} V${r.t} Z`).join(" ")
  return <svg aria-hidden="true" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="absolute inset-0 size-full">
    <defs><Mesh id={id} size={34} color="#e9f2ee" width={1.6} /></defs>
    <path d={`M0 0 H${w} V${h} H0 Z ${holes}`} fillRule="evenodd" fill={`url(#${id})`} opacity={0.42} />
    <rect x={0} y={h - 8} width={gate.l} height={8} fill={STEEL} /><rect x={gate.r} y={h - 8} width={w - gate.r} height={8} fill={STEEL} />
  </svg>
})
