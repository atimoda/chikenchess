"use client"

// The art of the Poste de luz and of the Luminária of the Postes de energia (lib/pigchicken/street-lamp.ts): the lamp itself,
// which takes the scenery's light, and its glow, drawn apart so the night's darkening does not dim it. The light is a still
// CSS gradient masked by direction: no filters, no animation.
import { memo, useId } from "react"
import { BELL, GLOBE, lampGlow, poleLampBeam, poleLampShape, streetLampBeam, streetLampShape, type LampBeam, type LampCover, type LampLight, type PoleLampParams, type StreetLampParams } from "@/lib/pigchicken/street-lamp"

const f = (n: number) => n.toFixed(2)

// the covers, around the post's middle (x 0)
function Cover({ cover, fill }: { cover: LampCover; fill: string }) {
  const { y, r } = GLOBE
  if (cover === "cap") return <path d={`M${-r * 0.87} ${y - r * 0.5}A${r} ${r} 0 0 1 ${r * 0.87} ${y - r * 0.5}Q0 ${y - r * 0.32} ${-r * 0.87} ${y - r * 0.5}Z`} fill={fill} />
  if (cover === "half") return <>
    <path d={`M${-r - 1.5} ${y}A${r + 1.5} ${r + 1.5} 0 0 1 ${r + 1.5} ${y}Z`} fill={fill} />
    <rect x={-r - 3} y={y - 1.5} width={r * 2 + 6} height={3.4} rx={1.7} fill={fill} />
  </>
  if (cover === "full") return <>
    <path d={`M${-BELL.half} ${BELL.mouth}C${-BELL.half + 1} 22 -17 5 0 4C17 5 ${BELL.half - 1} 22 ${BELL.half} ${BELL.mouth}Z`} fill={fill} />
    <rect x={-BELL.half - 2} y={BELL.mouth - 2.6} width={BELL.half * 2 + 4} height={3.6} rx={1.8} fill={fill} />
  </>
  return null
}

export const StreetLampPost = memo(function StreetLampPost({ lamp, w, h }: { lamp: StreetLampParams; w: number; h: number }) {
  const id = useId()
  const { cx, W, H } = streetLampShape(w, h)
  const metal = `url(#${id}m)`
  const collar = 56 + (H - 100) * 0.62 // where the thin shaft meets the thicker foot
  return <svg aria-hidden="true" viewBox={`0 0 ${f(W)} ${f(H)}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
    <defs>
      <linearGradient id={`${id}m`} gradientUnits="userSpaceOnUse" x1={-22} x2={22} y1={0} y2={0}>
        <stop offset="0" stopColor="#1a2029" /><stop offset="0.4" stopColor="#465162" /><stop offset="1" stopColor="#11161d" />
      </linearGradient>
    </defs>
    <g transform={`translate(${f(cx)} 0)`}>
      {lamp.cover !== "full" && <circle cx={0} cy={GLOBE.y} r={GLOBE.r} fill="#8d97a3" />}
      {/* the cup that holds the bulb, the shaft, its collars and the foot */}
      <path d="M-11 45H11L7 53H-7Z" fill={metal} />
      <rect x={-9} y={52} width={18} height={3.4} rx={1.7} fill={metal} />
      {lamp.cover === "full" && <rect x={-3} y={30} width={6} height={18} fill={metal} />}
      <path d={`M-3.4 55H3.4L4.6 ${f(collar)}H-4.6Z`} fill={metal} />
      <rect x={-7} y={f(collar - 2)} width={14} height={4} rx={2} fill={metal} />
      <path d={`M-5.6 ${f(collar + 2)}H5.6L6.6 ${f(H - 30)}H-6.6Z`} fill={metal} />
      <rect x={-9.5} y={f(H - 31)} width={19} height={4} rx={2} fill={metal} />
      <path d={`M-8.5 ${f(H - 27)}H8.5L10.5 ${f(H - 9)}H-10.5Z`} fill={metal} />
      <path d={`M-13 ${f(H - 9)}H13L16 ${f(H)}H-16Z`} fill={metal} />
      <Cover cover={lamp.cover} fill={metal} />
    </g>
  </svg>
})

// the arm and head on a Poste de energia, in the post's silhouette colour
export const PoleLampArt = memo(function PoleLampArt({ lamp, w, h }: { lamp: PoleLampParams; w: number; h: number }) {
  const { k, dir, x0, y0, x, y } = poleLampShape(w, h, lamp.side)
  return <svg aria-hidden="true" viewBox={`0 0 ${f(w)} ${f(h)}`} className="absolute inset-0 size-full overflow-visible" fill="currentColor">
    <path d={`M${f(x0)} ${f(y0)}C${f(x0 + dir * 34 * k)} ${f(y0 - 26 * k)} ${f(x0 + dir * 62 * k)} ${f(y - 1 * k)} ${f(x - dir * 14 * k)} ${f(y - 2 * k)}`} fill="none" stroke="currentColor" strokeWidth={4.4 * k} strokeLinecap="round" />
    <rect x={f(x0 - 9 * k)} y={f(y0 - 6 * k)} width={f(18 * k)} height={f(12 * k)} rx={f(2 * k)} />
    <g transform={`translate(${f(x)} ${f(y)}) scale(${f(dir * k)} ${f(k)})`}>
      <path d="M-22 -5C-10 -11 12 -11 21 -2C23 2 20 4.6 16 4.6H-12C-17 4.6 -20 1 -22 1Z" />
    </g>
  </svg>
})

function Beam({ beam, light, power }: { beam: LampBeam; light: LampLight; power: number }) {
  const at = `${f(beam.ox)}px ${f(beam.oy)}px`
  const c = (a: number) => `color-mix(in srgb, ${light.color} ${Math.round(a * 100)}%, transparent)`
  const stops: [number, number][] = beam.cone ? [[0, 0.95], [0.3, 0.62], [0.65, 0.3], [1, 0]] : [[0, 1], [0.12, 0.75], [0.32, 0.38], [0.62, 0.14], [1, 0]]
  const mask = beam.rays ? `conic-gradient(from 0deg at ${at}, ${beam.rays.map(([a, v]) => `rgba(0,0,0,${f(v)}) ${f(a)}deg`).join(", ")})` : undefined
  return <>
    <div data-lamp-beam className="absolute" style={{
      left: beam.left, top: beam.top, width: beam.width, height: beam.height, opacity: power,
      background: `radial-gradient(circle ${f(beam.radius)}px at ${at}, ${stops.map(([t, a]) => `${c(a)} ${f(t * 100)}%`).join(", ")})`,
      maskImage: mask, WebkitMaskImage: mask,
    }} />
    {beam.pool && <div className="absolute" style={{
      left: beam.pool.x - beam.pool.rx, top: beam.pool.y - beam.pool.rx * 0.1, width: beam.pool.rx * 2, height: beam.pool.rx * 0.2, opacity: power,
      background: `radial-gradient(closest-side, ${c(0.75)}, ${c(0.3)} 55%, ${c(0)})`,
    }} />}
  </>
}

// the shine right around the bulb
function Halo({ x, y, r, color, power }: { x: number; y: number; r: number; color: string; power: number }) {
  return <div className="absolute" style={{ left: x - r, top: y - r, width: r * 2, height: r * 2, opacity: power,
    background: `radial-gradient(closest-side, color-mix(in srgb, ${color} 75%, white), color-mix(in srgb, ${color} 34%, transparent) 45%, transparent)` }} />
}

export const StreetLampGlow = memo(function StreetLampGlow({ lamp, w, h }: { lamp: StreetLampParams; w: number; h: number }) {
  const id = useId()
  const beam = streetLampBeam(lamp, w, h)
  if (!beam) return null
  const { s, cx, W, H } = streetLampShape(w, h), g = lampGlow(lamp.intensity), { y, r } = GLOBE
  return <div aria-hidden="true" data-lamp-glow={lamp.cover} className="pointer-events-none absolute inset-0">
    <Beam beam={beam} light={lamp} power={g.light} />
    {lamp.cover === "globe" && <Halo x={w / 2} y={y * s} r={r * 2.4 * s} color={lamp.color} power={g.bulb * 0.8} />}
    <svg viewBox={`0 0 ${f(W)} ${f(H)}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
      <defs>
        <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={0} cy={lamp.cover === "full" ? BELL.mouth : y + 2} r={r * 1.15}>
          <stop offset="0" stopColor="#fff" /><stop offset="0.45" stopColor="#fff" stopOpacity="0.96" /><stop offset="1" stopColor={lamp.color} />
        </radialGradient>
      </defs>
      <g transform={`translate(${f(cx)} 0)`} opacity={g.bulb} fill={`url(#${id})`}>
        {lamp.cover === "globe" && <circle cx={0} cy={y} r={r} />}
        {lamp.cover === "cap" && <path d={`M${-r * 0.87} ${y - r * 0.5}A${r} ${r} 0 1 0 ${r * 0.87} ${y - r * 0.5}Q0 ${y - r * 0.32} ${-r * 0.87} ${y - r * 0.5}Z`} />}
        {lamp.cover === "half" && <path d={`M${-r} ${y + 1.9}A${r} ${r} 0 0 0 ${r} ${y + 1.9}Z`} />}
        {lamp.cover === "full" && <ellipse cx={0} cy={BELL.mouth + 1.4} rx={BELL.half - 3} ry={2.8} />}
      </g>
    </svg>
  </div>
})

export const PoleLampGlow = memo(function PoleLampGlow({ lamp, w, h }: { lamp: PoleLampParams; w: number; h: number }) {
  const beam = poleLampBeam(lamp, w, h)
  if (!beam) return null
  const { k, x, y } = poleLampShape(w, h, lamp.side), g = lampGlow(lamp.intensity)
  return <div aria-hidden="true" data-lamp-glow="pole" className="pointer-events-none absolute inset-0">
    <Beam beam={beam} light={lamp} power={g.light} />
    <div className="absolute" style={{ left: x - 13 * k, top: y + 3 * k, width: 26 * k, height: 5 * k, borderRadius: "20% 20% 50% 50%", opacity: g.bulb, background: `radial-gradient(closest-side, #fff 40%, ${lamp.color})` }} />
  </div>
})

// post and light together (previews, cards)
export function StreetLampArt({ lamp, w, h, glow = true }: { lamp: StreetLampParams; w: number; h: number; glow?: boolean }) {
  return <><StreetLampPost lamp={lamp} w={w} h={h} />{glow && <StreetLampGlow lamp={lamp} w={w} h={h} />}</>
}
