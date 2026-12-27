"use client"

// SVG art of the Galo dos ventos (lib/pigchicken/wind-vane.ts): a metal rooster on its arrow, turning on the post, and a
// pinwheel under it. The two moving parts are around (0, 0) of their own groups; wind-vane-motion.ts moves them.
import { memo, useEffect, useId, useRef } from "react"
import { VANE_ARROW_Y, VANE_HUB_Y, VANE_METAL_COLORS, VANE_WHEEL_COLORS, windVaneShape, type WindVaneParams } from "@/lib/pigchicken/wind-vane"
import { followSampleWind, followWind } from "./wind-vane-motion"

const f = (n: number) => n.toFixed(2)
const R = 37 // the pinwheel's radius

// the rooster and its arrow, facing right, the post's top at (0, 0)
function Rooster({ metal, fill }: { metal: WindVaneParams["metal"]; fill: string }) {
  const c = VANE_METAL_COLORS[metal]
  return <>
    <g stroke={c.line} strokeWidth="1.8" strokeLinejoin="round" fill={fill}>
      <path d="M-47 -2.4H45V-9L62 0L45 9V2.4H-47L-54 9.5H-63L-56 0L-63 -9.5H-54Z" />
      <path d="M-3 -20L-7 -2H-2L3 -18ZM9 -20L7 -2H12L15 -20Z" />
      {/* tail feathers, the lowest first */}
      <path d="M-14 -24C-28 -20 -40 -24 -45 -15C-56 -32 -38 -45 -17 -40Z" />
      <path d="M-14 -30C-30 -32 -44 -40 -54 -31C-60 -52 -36 -60 -14 -44Z" />
      <path d="M-12 -36C-26 -46 -40 -58 -53 -52C-51 -74 -24 -72 -8 -48Z" />
      <path d="M-8 -40C-16 -58 -26 -72 -39 -73C-28 -90 -4 -78 1 -50Z" />
      {/* comb and wattle */}
      <path d="M22 -76C17 -84 21 -89 25 -84C25 -93 32 -94 33 -86C37 -93 43 -89 40 -80L39 -73Z" />
      <path d="M38 -62C44 -60 45 -50 40 -48C35 -49 35 -57 36 -62Z" />
      <path d="M41 -73L54 -67L41 -64Z" />
      {/* body, neck and head */}
      <path d="M-19 -46C-10 -36 4 -44 11 -54C17 -62 17 -72 23 -76C31 -82 42 -78 42 -69C42 -61 35 -58 36 -48C38 -28 25 -14 8 -14C-9 -14 -21 -26 -19 -46Z" />
    </g>
    <g fill="none" stroke={c.line} strokeLinecap="round" strokeWidth="1.7">
      <path d="M-9 -34C2 -22 17 -24 23 -38C12 -37 8 -42 4 -44" fill={c.deep} fillOpacity=".45" />
      <path d="M-3 -32C4 -28 11 -29 16 -34" />
      <path d="M18 -62L22 -56L26 -61L30 -55L34 -60" />
      <path d="M-44 -23C-36 -31 -28 -33 -20 -32M-50 -41C-40 -47 -28 -44 -20 -39M-46 -58C-34 -62 -22 -54 -14 -45M-31 -76C-20 -76 -10 -64 -6 -51" opacity=".55" />
    </g>
    <circle cx="33" cy="-70" r="2.3" fill={c.line} />
    <path d="M25 -74C29 -78 35 -78 38 -74M-15 -42C-15 -30 -8 -20 4 -18" fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth="1.6" strokeLinecap="round" />
  </>
}

// folded paper blades around the pin at (0, 0); they lean the way they take the wind
function Pinwheel({ wheel, blades }: Pick<WindVaneParams, "wheel" | "blades">) {
  const colors = VANE_WHEEL_COLORS[wheel], step = Math.PI * 2 / blades
  const at = (a: number, r: number) => `${f(Math.sin(a) * r)} ${f(-Math.cos(a) * r)}`
  return <>{Array.from({ length: blades }, (_, i) => {
    const [front, back] = colors[i % colors.length], a = i * step
    return <g key={i} stroke="#2a2320" strokeWidth="1.1" strokeLinejoin="round">
      <path d={`M0 0L${at(a, R)}Q${at(a + step * .55, R * 1.02)} ${at(a + step * .8, R * .62)}Z`} fill={front} />
      <path d={`M0 0Q${at(a + step * .35, R * .5)} ${at(a + step * .8, R * .62)}Q${at(a + step * .8, R * .3)} 0 0Z`} fill={back} />
    </g>
  })}</>
}

/** x, y: where it is in the world, whose wind moves it; sample: moved by a made-up wind (the editor's preview); neither: still. */
export const WindVaneArt = memo(function WindVaneArt({ vane, w, h, x, y, sample = false }: { vane: WindVaneParams; w: number; h: number; x?: number; y?: number; sample?: boolean }) {
  const id = useId(), rooster = useRef<SVGGElement>(null), wheel = useRef<SVGGElement>(null)
  useEffect(() => {
    if (!rooster.current) return
    if (sample) return followSampleWind(rooster.current, wheel.current)
    if (x !== undefined && y !== undefined) return followWind(rooster.current, wheel.current, x, y)
  }, [x, y, sample, vane.pinwheel])
  const { W, H } = windVaneShape(w, h, vane.pinwheel), c = VANE_METAL_COLORS[vane.metal], post = `url(#${id}p)`
  return <svg aria-hidden="true" viewBox={`0 0 ${f(W)} ${f(H)}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
    <defs>
      <linearGradient id={`${id}m`} gradientUnits="userSpaceOnUse" x1="0" y1="-92" x2="0" y2="10">
        <stop offset="0" stopColor={c.light} /><stop offset=".5" stopColor={c.mid} /><stop offset="1" stopColor={c.deep} />
      </linearGradient>
      <linearGradient id={`${id}p`} gradientUnits="userSpaceOnUse" x1="-9" y1="0" x2="9" y2="0">
        <stop offset="0" stopColor="#2a3039" /><stop offset=".4" stopColor="#68727f" /><stop offset="1" stopColor="#1b2027" />
      </linearGradient>
    </defs>
    <g transform={`translate(${f(W / 2)} 0)`} stroke="#12161b" strokeWidth="1.2" strokeLinejoin="round">
      <path d={`M-2.6 ${VANE_ARROW_Y}H2.6L4.4 ${f(H - 9)}H-4.4Z`} fill={post} />
      <path d={`M-8 ${f(H - 9)}H8L13 ${f(H)}H-13Z`} fill={post} />
      <circle cy={VANE_ARROW_Y + 9} r="4.6" fill={c.mid} stroke={c.line} />
    </g>
    <g transform={`translate(${f(W / 2)} ${VANE_ARROW_Y})`}><g ref={rooster} className="wind-vane-rooster" style={{ transformOrigin: "0px 0px" }}><Rooster metal={vane.metal} fill={`url(#${id}m)`} /></g></g>
    <circle cx={f(W / 2)} cy={VANE_ARROW_Y} r="3.6" fill={c.light} stroke={c.line} strokeWidth="1.4" />
    {vane.pinwheel && <>
    <g transform={`translate(${f(W / 2)} ${VANE_HUB_Y})`}><g ref={wheel} className="wind-vane-wheel" style={{ transformOrigin: "0px 0px" }}><Pinwheel wheel={vane.wheel} blades={vane.blades} /></g></g>
    <circle cx={f(W / 2)} cy={VANE_HUB_Y} r="4.6" fill={c.light} stroke={c.line} strokeWidth="1.5" />
    </>}
  </svg>
})
