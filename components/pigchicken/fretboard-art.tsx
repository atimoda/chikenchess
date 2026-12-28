// What stands still in a Braço do violão (lib/pigchicken/fretboard.ts): the guitar's body, half in the ground, under the
// neck's end. The neck, which breaks, is on the canvas: components/pigchicken/draw/fretboard.ts.
import { memo } from "react"
import { FRETBOARD_SIZE, HOLE, NECK } from "@/lib/pigchicken/fretboard"

const { w: W, h: H } = FRETBOARD_SIZE, TOP = 826, M = NECK.mid
const BODY = `M${M} ${TOP}H${M - 62}C${M - 170} ${TOP - 4} ${M - 252} ${TOP + 62} ${M - 250} ${TOP + 158}C${M - 248} ${TOP + 224} ${M - 214} ${TOP + 252} ${M - 206} ${H}H${M + 206}C${M + 214} ${TOP + 252} ${M + 248} ${TOP + 224} ${M + 250} ${TOP + 158}C${M + 252} ${TOP + 62} ${M + 170} ${TOP - 4} ${M + 62} ${TOP}Z`
export const FretboardArt = memo(function FretboardArt() {
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full overflow-visible">
      <path d={BODY} fill="#e0a356" stroke="#6b3a17" strokeWidth="9" strokeLinejoin="round" />
      <path d={BODY} fill="none" stroke="#f6dca6" strokeWidth="2.5" transform={`translate(${M * 0.05} ${TOP * 0.02 + 2}) scale(.95 .98)`} />
      <circle cx={HOLE.x} cy={HOLE.y} r={HOLE.r + 19} fill="#c98a42" />
      <circle cx={HOLE.x} cy={HOLE.y} r={HOLE.r} fill="#2a140a" />
    </svg>
  )
})
/** The neck alone, as the palette of the Modo editor shows it. */
export function FretboardThumb() {
  const dots = [[0, 0, "#fdf6e0"], [4, 1, "#fdf6e0"], [2, 2, "#1d5bc4"], [5, 3, "#1d5bc4"], [1, 4, "#248a3a"], [3, 5, "#f28c1f"]] as const
  return <svg aria-hidden="true" viewBox="0 0 60 72" className="h-8 w-8">
    <rect x="6" y="2" width="48" height="68" fill="#2f1d17" />
    {[14, 26, 38, 50, 62].map(y => <path key={y} d={`M6 ${y}h48`} stroke="#ece8df" strokeWidth="1.5" />)}
    {[0, 1, 2, 3, 4, 5].map(s => <path key={s} d={`M${10 + s * 8} 2v68`} stroke="#d9a441" strokeWidth="1" />)}
    {dots.map(([s, f, c]) => <circle key={`${s}${f}`} cx={10 + s * 8} cy={8 + f * 12} r="4.6" fill={c} stroke="#fff" />)}
  </svg>
}
