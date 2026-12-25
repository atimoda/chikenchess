// What the drawings of the Casa de ópera share (components/pigchicken/opera-art.tsx): its light and its colours, and the
// small shapes they repeat. All of it in the building's own pixels, with the ground at y = H.
import type { ReactNode } from "react"
import { OPERA_SIZE } from "@/lib/pigchicken/opera"

export const { w: W, h: H } = OPERA_SIZE
/** The fill of one of the building's gradients. */
export type Paint = (name: PaintName) => string
export type PaintName = keyof typeof PAINTS

/** A number from 0 to 1, always the same for the same pair. */
export const rnd = (i: number, k = 0) => { const a = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return a - Math.floor(a) }
const n = (v: number) => Math.round(v * 10) / 10
export const poly = (points: readonly (readonly [number, number])[]) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join(" L")} Z`
export const box = (l: number, t: number, r: number, b: number) => `M${n(l)} ${n(t)} H${n(r)} V${n(b)} H${n(l)} Z`
export const dot = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)} a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0 a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0 Z`
export const many = (count: number, one: (i: number) => string) => Array.from({ length: count }, (_, i) => one(i)).join(" ")

type Stops = readonly (readonly [at: number, color: string, opacity?: number])[]
// name: [x2, y2] of a linear gradient (0 0 → x2 y2), or "round", and its colours
const PAINTS = {
  concrete: [[0, 1], [[0, "#d9d2c6"], [0.5, "#bdb6ad"], [1, "#a29b96"]]],
  concreteSide: [[1, 0], [[0, "#cdc5b8"], [0.45, "#b5aea5"], [1, "#8b8690"]]],
  night: [[0, 1], [[0, "#141c3c"], [0.45, "#2b3263"], [0.8, "#5a4a74"], [1, "#8b617a"]]],
  walnut: [[0, 1], [[0, "#a06a3e"], [0.55, "#7d4c2b"], [1, "#55301d"]]],
  walnutRound: [[1, 0], [[0, "#4a2716"], [0.3, "#8a5530"], [0.55, "#b07642"], [0.8, "#7d4a29"], [1, "#43230f"]]],
  brass: [[0, 1], [[0, "#ffe9ae"], [0.35, "#dcae5c"], [1, "#8e6227"]]],
  brassAcross: [[1, 0], [[0, "#8a5d24"], [0.3, "#e6bd6d"], [0.48, "#fff0bf"], [0.7, "#cd9a48"], [1, "#754c1c"]]],
  cream: [[0, 1], [[0, "#fbf1da"], [0.6, "#e6d2ab"], [1, "#b89669"]]],
  wall: [[0, 1], [[0, "#2a0e19"], [0.35, "#571b2a"], [0.75, "#7d2835"], [1, "#6a202d"]]],
  plinth: [[0, 1], [[0, "#5b2c22"], [0.4, "#4a2119"], [1, "#2b1214"]]],
  vault: [[0, 1], [[0, "#1a0b14"], [1, "#3c1620"]]],
  sail: [[0, 1], [[0, "#7c4c2a"], [0.55, "#b57b45"], [1, "#eebf7f"]]],
  drape: [[0, 1], [[0, "#8f1c2c"], [0.5, "#b92a39"], [1, "#6d1220"]]],
  cloth: [[0, 1], [[0, "#1f2a4e"], [0.45, "#46598c"], [0.85, "#8d9cc4"], [1, "#a5afcb"]]],
  boards: [[0, 1], [[0, "#8f5a31"], [0.4, "#6d4024"], [1, "#3a2017"]]],
  marble: [[0, 1], [[0, "#e6c79a"], [0.5, "#b48a5e"], [1, "#7c573c"]]],
  under: [[0, 1], [[0, "#4b4551"], [0.35, "#37333f"], [1, "#211f2a"]]],
  office: [[0, 1], [[0, "#fff0c4"], [0.6, "#f8cf86"], [1, "#d99a50"]]],
  loft: [[0, 1], [[0, "#0d0b14"], [1, "#221a28"]]],
  glow: ["round", [[0, "#fff0c0", 0.85], [0.25, "#ffd98a", 0.45], [0.6, "#ffb757", 0.14], [1, "#ffa640", 0]]],
  pool: ["round", [[0, "#ffd898", 0.62], [0.5, "#ffbd6b", 0.24], [1, "#ffa64a", 0]]],
  shade: ["round", [[0, "#0a0509", 0.6], [0.6, "#0a0509", 0.28], [1, "#0a0509", 0]]],
  beam: [[0, 1], [[0, "#ffe7b0", 0.3], [1, "#ffd58c", 0]]],
  rise: [[0, 1], [[0, "#ffb865", 0], [1, "#ffcf8c", 0.42]]],
} as const satisfies Record<string, readonly [readonly [number, number] | "round", Stops]>

export function Paints({ id }: { id: string }) {
  return <>{(Object.entries(PAINTS) as [string, readonly [readonly [number, number] | "round", Stops]][]).map(([name, [to, stops]]) => {
    const colors = stops.map(([at, color, opacity]) => <stop key={at} offset={at} stopColor={color} stopOpacity={opacity} />)
    return to === "round" ? <radialGradient key={name} id={id + name}>{colors}</radialGradient> : <linearGradient key={name} id={id + name} x1="0" y1="0" x2={to[0]} y2={to[1]}>{colors}</linearGradient>
  })}</>
}

/** Light round a lamp, or on a wall: an ellipse that fades to nothing. */
export const Glow = ({ x, y, rx, ry = rx, u, kind = "glow", o = 1 }: { x: number; y: number; rx: number; ry?: number; u: Paint; kind?: "glow" | "pool" | "shade"; o?: number }) =>
  <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={u(kind)} opacity={o} />

/** Cloth hanging in folds from y = t to b: the folds in the light and the ones in the shade. */
export function folds(l: number, r: number, t: number, b: number, count: number, sway = 0): [string, string] {
  const w = (r - l) / count, at = (i: number) => l + i * w + sway * Math.sin(i * 1.7)
  const strip = (from: number, to: number) => many(count, i => `M${n(l + (i + from) * w)} ${t} L${n(at(i + from))} ${b} L${n(at(i + to))} ${b} L${n(l + (i + to) * w)} ${t} Z`)
  return [strip(0.1, 0.42), strip(0.62, 1)]
}

/** Lit letters on a board: the same words behind themselves, wide and dim, are their glow. */
export function LitText({ x, y, size, width, children, color = "#fff3d2", glow = "#ff9f43" }: { x: number; y: number; size: number; width?: number; children: ReactNode; color?: string; glow?: string }) {
  const p = { x, y, fontSize: size, textAnchor: "middle" as const, textLength: width, lengthAdjust: "spacingAndGlyphs" as const, fontWeight: 700, style: { fontFamily: SIGN_FONT } }
  return <><text {...p} fill="none" stroke={glow} strokeOpacity=".34" strokeWidth={size * 0.3} strokeLinejoin="round">{children}</text><text {...p} fill={color}>{children}</text></>
}
export const SIGN_FONT = "Futura, 'Avenir Next', 'Century Gothic', 'Trebuchet MS', ui-sans-serif, system-ui, sans-serif"

/** A plant in a white pot: its foot at (x, y). */
export function Plant({ x, y, k = 1, leaves = 9 }: { x: number; y: number; k?: number; leaves?: number }) {
  const leaf = (i: number) => {
    const a = -Math.PI / 2 + ((i + 0.5) / leaves - 0.5) * 2.5, len = 46 + rnd(i, 5) * 26, cx = Math.cos(a), cy = Math.sin(a), sx = -cy * 8.5, sy = cx * 8.5
    return `M0 -26 Q${n(cx * len * 0.5 + sx)} ${n(-26 + cy * len * 0.5 + sy)} ${n(cx * len)} ${n(-26 + cy * len + Math.abs(cx) * 12)} Q${n(cx * len * 0.5 - sx)} ${n(-26 + cy * len * 0.5 - sy)} 0 -26 Z`
  }
  const of = (kind: number) => Array.from({ length: leaves }, (_, i) => i).filter(i => i % 3 === kind).map(leaf).join(" ")
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <path d={of(0)} fill="#24503f" /><path d={of(1)} fill="#357357" /><path d={of(2)} fill="#4f9470" />
      <path d="M-16 -28 H16 L12 0 H-12 Z" fill="#efe4cd" /><path d="M4 -28 H16 L12 0 H4 Z" fill="#c3ab87" /><path d="M-18 -31 H18 V-25 H-18 Z" fill="#fff6e2" />
    </g>
  )
}
