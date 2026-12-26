// The ground of a street, seen a little from above and wet with rain: rows of stones that grow toward whoever looks. The
// Chão "Paralelepípedo" is a road of setts behind a curb, with the rails of a tram if it has them; "Calçada" is the big
// slabs of a square. Both take the outline of their element (components/pigchicken/surface-art.tsx).
import { memo, useId } from "react"
import { box, many, n1, oval, rnd } from "../art-kit"

const TILE = 480
type Stones = { gap: string; tones: readonly string[]; shine: string; curb: readonly [face: string, light: string]; sky: string; first: number; grows: number; wide: number; round: number; from: number }
const STONES: Record<"cobbles" | "paving", Stones> = {
  cobbles: { gap: "#1d2036", tones: ["#40456a", "#363b5c", "#4b5076", "#51496b"], shine: "#a5add8", curb: ["#6d7090", "#c4c8e2"], sky: "#a88fb0", first: 6, grows: 1.25, wide: 1.75, round: 0.36, from: 6 },
  paving: { gap: "#544c64", tones: ["#766d86", "#6b637c", "#82788f", "#7c7089"], shine: "#d8cbdc", curb: ["#8d849b", "#efe3e2"], sky: "#c9a5b4", first: 7, grows: 1.62, wide: 4.6, round: 0.06, from: 5 },
}

export const PavementArt = memo(function PavementArt({ kind, points, w, h, rails = false }: { kind: keyof typeof STONES; points: string; w: number; h: number; rails?: boolean }) {
  const id = useId(), s = STONES[kind], rows: { y: number; high: number; count: number }[] = []
  for (let y = s.from, high = s.first; y < h && rows.length < 14; y += high, high *= s.grows) rows.push({ y, high, count: Math.max(3, Math.round(TILE / (high * s.wide))) })
  // each stone of the tile: its row, its place in it and its tone
  const stones = rows.flatMap((r, i) => Array.from({ length: r.count }, (_, k) => ({ x: (k + (i % 2) / 2) * TILE / r.count, y: r.y, w: TILE / r.count, h: r.high, tone: Math.floor(rnd(i * 31 + k, 61) * s.tones.length), wet: rnd(i * 31 + k, 62) })))
  // (the one at the end of a row goes on at its start)
  const wrap = stones.flatMap(o => o.x + o.w > TILE ? [o, { ...o, x: o.x - TILE }] : [o])
  const stone = (o: typeof stones[number]) => { const g = kind === "cobbles" ? 1.1 : 0.7, r = Math.min(o.h * s.round, 7), l = o.x + g, t = o.y + g * 0.7, e = o.x + o.w - g, b = o.y + o.h - g * 0.5; return `M${n1(l + r)} ${n1(t)} H${n1(e - r)} Q${n1(e)} ${n1(t)} ${n1(e)} ${n1(t + r)} V${n1(b - r)} Q${n1(e)} ${n1(b)} ${n1(e - r)} ${n1(b)} H${n1(l + r)} Q${n1(l)} ${n1(b)} ${n1(l)} ${n1(b - r)} V${n1(t + r)} Q${n1(l)} ${n1(t)} ${n1(l + r)} ${n1(t)} Z` }
  const puddles = Array.from({ length: Math.floor(w / 460) }, (_, i) => ({ x: (i + 0.2 + rnd(i, 63) * 0.6) * w / Math.max(1, Math.floor(w / 460)), y: 13 + rnd(i, 64) * 14, r: 44 + rnd(i, 65) * 52 }))
  return <>
    <defs>
      <clipPath id={`${id}clip`}><polygon points={points} /></clipPath>
      <pattern id={`${id}stones`} patternUnits="userSpaceOnUse" width={TILE} height={h}>
        {s.tones.map((c, i) => <path key={c} d={wrap.filter(o => o.tone === i).map(stone).join(" ")} fill={c} />)}
        <path d={wrap.filter(o => o.wet > 0.3).map(o => `M${n1(o.x + o.w * 0.2)} ${n1(o.y + Math.max(1.6, o.h * 0.2))} h${n1(o.w * (0.25 + o.wet * 0.35))}`).join(" ")} stroke={s.shine} strokeOpacity=".38" strokeWidth="1.3" strokeLinecap="round" />
      </pattern>
      <linearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2={Math.min(h, 64)} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={s.sky} stopOpacity=".42" /><stop offset=".45" stopColor={s.sky} stopOpacity=".12" /><stop offset="1" stopColor="#120f22" stopOpacity=".34" /></linearGradient>
      <linearGradient id={`${id}water`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#c08a86" /><stop offset=".5" stopColor="#7a5f86" /><stop offset="1" stopColor="#3a3f6e" /></linearGradient>
    </defs>
    <g clipPath={`url(#${id}clip)`}>
      <path d={box(0, 0, w, h)} fill={s.gap} /><path d={box(0, 0, w, h)} fill={`url(#${id}stones)`} /><path d={box(0, 0, w, h)} fill={`url(#${id}sky)`} />
      {kind === "cobbles" && <>
        <path d={puddles.map(p => oval(p.x, p.y, p.r, p.r * 0.085) + oval(p.x + p.r * 0.5, p.y + p.r * 0.05, p.r * 0.62, p.r * 0.06)).join(" ")} fill={`url(#${id}water)`} opacity=".8" /><path d={puddles.map(p => `M${n1(p.x - p.r * 0.6)} ${n1(p.y - 0.6)} h${n1(p.r * 0.7)} M${n1(p.x + p.r * 0.3)} ${n1(p.y + 2)} h${n1(p.r * 0.4)}`).join(" ")} stroke="#ffd9c4" strokeOpacity=".55" strokeWidth="1.2" strokeLinecap="round" />
        {rails && [19, 41].map(y => <g key={y}><path d={box(0, y - 2.4, w, y + 3.4)} fill="#12132a" /><path d={box(0, y - 1.4, w, y + 1.2)} fill="#8d95bd" /><path d={box(0, y - 1.4, w, y - 0.4)} fill="#e8ecff" /></g>)}
      </>}
      {/* the curb it begins with */}
      <path d={box(0, 0, w, s.from)} fill={s.curb[0]} /><path d={box(0, 0, w, 1.8)} fill={s.curb[1]} /><path d={many(Math.floor(w / 74), i => `M${n1((i + 1) * 74)} 0 V${s.from}`)} stroke="#1d2036" strokeOpacity=".7" strokeWidth="1.4" /><path d={box(0, s.from, w, s.from + 2)} fill="#0e0f1f" opacity=".5" />
    </g>
  </>
})
