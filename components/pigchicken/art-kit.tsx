// Small shapes the Pátio's drawn buildings share (components/pigchicken/opera/, components/pigchicken/street/), in pixels:
// each one is a piece of an SVG path, so a hundred windows are one element.
import type { ReactNode } from "react"

export type XY = readonly [number, number]
/** A number from 0 to 1, always the same for the same pair. */
export const rnd = (i: number, k = 0) => { const a = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return a - Math.floor(a) }
export const n1 = (v: number) => Math.round(v * 10) / 10
export const poly = (points: readonly XY[]) => `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join(" L")} Z`
export const run = (points: readonly XY[]) => `M${points.map(([x, y]) => `${n1(x)} ${n1(y)}`).join(" L")}`
export const box = (l: number, t: number, r: number, b: number) => `M${n1(l)} ${n1(t)} H${n1(r)} V${n1(b)} H${n1(l)} Z`
export const dot = (x: number, y: number, r: number) => `M${n1(x - r)} ${n1(y)} a${n1(r)} ${n1(r)} 0 1 0 ${n1(r * 2)} 0 a${n1(r)} ${n1(r)} 0 1 0 ${n1(-r * 2)} 0 Z`
export const oval = (x: number, y: number, rx: number, ry: number) => `M${n1(x - rx)} ${n1(y)} a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(rx * 2)} 0 a${n1(rx)} ${n1(ry)} 0 1 0 ${n1(-rx * 2)} 0 Z`
export const many = (count: number, one: (i: number) => string) => Array.from({ length: Math.max(0, count) }, (_, i) => one(i)).join(" ")

/** Lit letters on a board: the same words behind themselves, wide and dim, are their glow. `far`: how far it reaches, for
 * their light drawn again over the hour's shade. */
export function LitText({ x, y, size, width, children, color = "#fff3d2", glow = "#ff9f43", far = false }: { x: number; y: number; size: number; width?: number; children: ReactNode; color?: string; glow?: string; far?: boolean }) {
  const p = { x, y, fontSize: size, textAnchor: "middle" as const, textLength: width, lengthAdjust: "spacingAndGlyphs" as const, fontWeight: 700, style: { fontFamily: SIGN_FONT } }
  return <>{(far ? [[1.05, .06], [.72, .08], [.44, .1]] as const : [[.3, .34]] as const).map(([wide, o]) => <text key={wide} {...p} fill="none" stroke={glow} strokeOpacity={o} strokeWidth={size * wide} strokeLinejoin="round">{children}</text>)}<text {...p} fill={color}>{children}</text></>
}
export const SIGN_FONT = "Futura, 'Avenir Next', 'Century Gothic', 'Trebuchet MS', ui-sans-serif, system-ui, sans-serif"
