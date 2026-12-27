// The drawings of a Brazilian sítio (lib/pigchicken/farm.ts): the Galinheiro and the Peças de sítio (a wooden fence, a
// patch of corn, banana trees, a vegetable bed). Still scenery, in SVG.
import { memo, useId } from "react"
import { COOP_HUT as H, COOP_RAMP as R, COOP_RUN as Y, COOP_VIEW, type CoopParams, type FarmPropParams } from "@/lib/pigchicken/farm"

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
// the same scatter every time
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s) }

export const CoopArt = memo(function CoopArt({ coop }: { coop: Pick<CoopParams, "flip"> }) {
  const id = useId().replace(/:/g, ""), W = COOP_VIEW.w, B = COOP_VIEW.h, mid = (H.l + H.r) / 2
  const planks = range(11).map(i => H.l + (i + 1) * (H.r - H.l) / 12)
  return <svg aria-hidden="true" data-coop viewBox={`0 0 ${W} ${B}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
    <defs><pattern id={id} width="15" height="13" patternUnits="userSpaceOnUse"><path d="M0 3 L4 0 M11 0 L15 3 M4 0 V-3 M11 0 V-3 M0 3 V10 M15 3 V10 M0 10 L4 13 L11 13 L15 10 M4 0 H11" stroke="#e9eee6" strokeWidth="1" fill="none" /></pattern></defs>
    <g transform={coop.flip ? `translate(${W} 0) scale(-1 1)` : undefined}>
      {/* the run: posts, wire, and straw on the ground */}
      <rect x={Y.l} y={Y.top} width={Y.r - Y.l} height={B - Y.top} fill={`url(#${id})`} opacity="0.62" />
      {[Y.l + 118, Y.l + 246, Y.r - 6].map((x, i) => <g key={x}><path d={`M${x - 6} ${B} L${x - 5} ${Y.top - 10 + i * 3} L${x + 5} ${Y.top - 13 + i * 3} L${x + 6} ${B} Z`} fill="#7a5533" /><path d={`M${x - 2} ${B} L${x - 1} ${Y.top - 6 + i * 3}`} stroke="#a17a4e" strokeWidth="2.5" /></g>)}
      <path d={`M${H.r - 6} ${Y.top + 4} L${Y.r + 6} ${Y.top - 2} M${H.r - 6} ${B - 66} L${Y.r + 2} ${B - 63}`} stroke="#8c6540" strokeWidth="8" strokeLinecap="round" />
      <path d={range(34).map(i => { const x = Y.l + 14 + hash(i) * (Y.r - Y.l - 40), l = 14 + hash(i + 50) * 20; return `M${x} ${B - 2 - hash(i + 9) * 5} l${l} ${-3 + hash(i + 70) * 6}` }).join(" ")} stroke="#dcb962" strokeWidth="2.4" strokeLinecap="round" />
      {/* the water and the corn */}
      <path d={`M${Y.r - 104} ${B - 20} h62 l-7 20 h-48 Z`} fill="#6f8794" /><ellipse cx={Y.r - 73} cy={B - 20} rx="31" ry="5" fill="#a9dcec" />
      {/* the hut on its stilts */}
      <path d={`M${H.l + 20} ${H.floor} V${B} M${H.r - 26} ${H.floor} V${B} M${mid} ${H.floor} V${B}`} stroke="#6b4729" strokeWidth="13" />
      <path d={`M${H.l + 20} ${B - 20} L${mid} ${H.floor + 16} M${mid} ${B - 20} L${H.r - 26} ${H.floor + 16}`} stroke="#7a5533" strokeWidth="7" />
      <path d={`M${H.l} ${H.floor} V${H.eaves} L${mid} ${H.ridge + 12} L${H.r} ${H.eaves} V${H.floor} Z`} fill="#c08a52" />
      <path d={planks.map(x => `M${x} ${H.eaves - 30 + Math.abs(x - mid) * 0.35} V${H.floor}`).join(" ")} stroke="#9c6a3a" strokeWidth="2.4" />
      <path d={`M${H.l + 20} ${H.eaves + 26} h66 v46 h-66 Z`} fill="#3a2718" /><path d={`M${H.l + 20} ${H.eaves + 26} h66 v46 h-66 Z M${H.l + 53} ${H.eaves + 26} v46 M${H.l + 20} ${H.eaves + 49} h66`} fill="none" stroke="#8c5f34" strokeWidth="6" />
      {/* the nest box seen by the window, with its eggs */}
      <path d={`M${H.l + 25} ${H.eaves + 66} q28 -9 56 0 v4 h-56 Z`} fill="#dcb962" /><ellipse cx={H.l + 46} cy={H.eaves + 62} rx="6" ry="7" fill="#f4e6cf" /><ellipse cx={H.l + 58} cy={H.eaves + 63} rx="6" ry="7" fill="#e6c9a0" />
      <path d={`M${H.door - 32} ${H.floor} v-64 q30 -34 60 0 v64 Z`} fill="#2b1c11" /><path d={`M${H.door - 32} ${H.floor} v-64 q30 -34 60 0 v64`} fill="none" stroke="#8c5f34" strokeWidth="7" />
      <rect x={H.l - 8} y={H.floor - 4} width={H.r - H.l + 12} height="12" rx="2" fill="#7a5533" />
      {/* the ramp with its rungs */}
      <path d={`M${R.top[0]} ${R.top[1]} L${R.foot[0]} ${R.foot[1]}`} stroke="#8c6540" strokeWidth="13" strokeLinecap="round" />
      {range(7).map(i => { const k = (i + 0.7) / 7.4, x = R.top[0] + (R.foot[0] - R.top[0]) * k, y = R.top[1] + (R.foot[1] - R.top[1]) * k; return <path key={i} d={`M${x - 6} ${y + 1} L${x + 4} ${y - 9}`} stroke="#5f3f24" strokeWidth="4.5" strokeLinecap="round" /> })}
      {/* the clay tiles */}
      <path d={`M${H.l - 20} ${H.eaves + 10} L${mid} ${H.ridge} L${H.r + 20} ${H.eaves + 10} L${H.r + 14} ${H.eaves + 24} L${mid} ${H.ridge + 18} L${H.l - 14} ${H.eaves + 24} Z`} fill="#c25a35" />
      {range(12).map(i => { const a = i < 6, k = ((i % 6) + 0.5) / 6, x = a ? H.l - 16 + (mid - H.l + 16) * k : mid + (H.r + 16 - mid) * k, y = a ? H.eaves + 14 + (H.ridge + 6 - H.eaves - 14) * k : H.ridge + 6 + (H.eaves + 8 - H.ridge) * k; return <ellipse key={i} cx={x} cy={y + 4} rx="11" ry="8" fill={i % 2 ? "#a8482a" : "#d9714a"} /> })}
      <circle cx={mid} cy={H.ridge + 4} r="10" fill="#a8482a" />
    </g>
  </svg>
})

function Fence({ w, h }: { w: number; h: number }) {
  const n = Math.max(2, Math.round(w / 78)), step = (w - 14) / (n - 1)
  return <>
    {[0.32, 0.68].map((k, r) => <g key={k}><path d={`M0 ${h * k + 3} ${range(n).map(i => `L${7 + i * step} ${h * k + (hash(i + r * 31) - 0.5) * 6}`).join(" ")} L${w} ${h * k}`} stroke="#8f6a43" strokeWidth={h * 0.12} fill="none" /><path d={`M0 ${h * k} ${range(n).map(i => `L${7 + i * step} ${h * k - 3 + (hash(i + r * 31) - 0.5) * 6}`).join(" ")} L${w} ${h * k - 3}`} stroke="#b58d5e" strokeWidth={h * 0.035} fill="none" /></g>)}
    {range(n).map(i => { const x = 7 + i * step, t = hash(i + 5) * h * 0.09; return <g key={i}><path d={`M${x - 7} ${h} V${t + 7} L${x} ${t} L${x + 7} ${t + 7} V${h} Z`} fill="#77532f" /><path d={`M${x - 3} ${h} V${t + 8}`} stroke="#a17a4e" strokeWidth="3" /></g> })}
  </>
}
function Corn({ w, h }: { w: number; h: number }) {
  const n = Math.max(3, Math.round(w / 34))
  return <>{[1, 0].map(back => range(n).map(i => {
    const x = (i + (back ? 0.9 : 0.4)) * w / (n + 0.3), top = h * (back ? 0.05 : 0.14) + hash(i + back * 40) * h * 0.13, stem = back ? "#4f7f35" : "#5f9640", leaf = back ? "#5b8f3b" : "#79b348"
    return <g key={`${back}${i}`}>
      <path d={`M${x} ${h} Q${x + 5} ${(h + top) / 2} ${x} ${top}`} stroke={stem} strokeWidth="6" fill="none" />
      {range(5).map(j => { const y = top + (h - top) * (0.16 + j * 0.17), s = (i + j) % 2 ? 1 : -1, l = 26 + hash(i * 7 + j) * 16; return <path key={j} d={`M${x} ${y} Q${x + s * l * 0.6} ${y - 26} ${x + s * l} ${y + 12} Q${x + s * l * 0.5} ${y - 10} ${x} ${y + 9} Z`} fill={leaf} /> })}
      <path d={`M${x} ${top + 4} l-7 -13 M${x} ${top + 4} l0 -17 M${x} ${top + 4} l7 -13`} stroke="#d8b25a" strokeWidth="3" strokeLinecap="round" />
      {!back && i % 2 === 0 && <g transform={`rotate(${hash(i) > 0.5 ? 16 : -16} ${x} ${top + (h - top) * 0.45})`}><ellipse cx={x + 6} cy={top + (h - top) * 0.42} rx="7.5" ry="17" fill="#f2c53d" /><path d={`M${x - 3} ${top + (h - top) * 0.45} q8 26 17 0 q-3 28 -9 30 q-8 -4 -8 -30 Z`} fill="#8dbd5b" /></g>}
    </g>
  }))}</>
}
function Banana() {
  const plant = (x: number, top: number, s: number, fruit: boolean) => <g key={x} transform={`translate(${x} 330) scale(${s})`}>
    <path d={`M-13 0 Q-9 ${top / 2} -7 ${top} L8 ${top} Q9 ${top / 2} 14 0 Z`} fill="#8a9a4c" /><path d={`M-4 0 Q-1 ${top / 2} 0 ${top}`} stroke="#6d7d3a" strokeWidth="3" fill="none" />
    {[[-150, 30, 1], [-28, 26, 1], [-120, -8, 0], [-60, -12, 0], [-92, -46, 0]].map(([a, dip, front], i) => {
      const r = a * Math.PI / 180, L = 118, ex = Math.cos(r) * L, ey = top + Math.sin(r) * L * 0.75 + dip, mx = Math.cos(r) * L * 0.55, my = top + Math.sin(r) * L * 0.95 - 18
      return <g key={i}><path d={`M0 ${top} Q${mx - 8} ${my - 20} ${ex} ${ey} Q${mx + 10} ${my + 26} 0 ${top + 4} Z`} fill={front ? "#4c9a45" : "#66b354"} /><path d={`M0 ${top} Q${mx} ${my} ${ex} ${ey}`} stroke="#a7d67d" strokeWidth="2.5" fill="none" /></g>
    })}
    {fruit && <g><path d={`M6 ${top + 4} q26 6 24 34`} stroke="#6d7d3a" strokeWidth="6" fill="none" />{range(3).map(j => range(4).map(k => <path key={`${j}${k}`} d={`M${20 + k * 6} ${top + 36 + j * 16} q-5 10 1 18`} stroke={k % 2 ? "#f4cf3f" : "#e0b52c"} strokeWidth="6.5" strokeLinecap="round" fill="none" />))}<ellipse cx="30" cy={top + 98} rx="8" ry="13" fill="#8b2f4e" /></g>}
  </g>
  return <>{plant(196, -190, 0.86, false)}{plant(52, -130, 0.7, false)}{plant(122, -226, 1, true)}</>
}
function Garden({ w, h }: { w: number; h: number }) {
  const n = Math.max(3, Math.round(w / 48))
  return <>
    <path d={`M8 ${h} Q14 ${h - 28} 40 ${h - 28} H${w - 40} Q${w - 14} ${h - 28} ${w - 8} ${h} Z`} fill="#6b4327" />
    <path d={`M34 ${h - 25} H${w - 34}`} stroke="#8a5a36" strokeWidth="5" strokeLinecap="round" strokeDasharray="18 9" />
    {range(n).map(i => { const x = 36 + i * (w - 72) / (n - 1), y = h - 26
      if (i % 3 === 0) return <g key={i}>{[-15, 15, -8, 8, 0].map((d, j) => <ellipse key={d} cx={x + d} cy={y - 8 - j * 2.4} rx={11 - j} ry="12" fill={j % 2 ? "#8ccb57" : "#5fa43c"} />)}</g>
      if (i % 3 === 1) return <g key={i}><path d={`M${x} ${y + 4} q-13 -16 -17 -34 M${x} ${y + 4} q0 -20 0 -40 M${x} ${y + 4} q13 -16 17 -34`} stroke="#4c9a45" strokeWidth="4" fill="none" strokeLinecap="round" /><ellipse cx={x} cy={y + 4} rx="9" ry="7" fill="#e8792f" /></g>
      return <g key={i}><path d={`M${x} ${y + 4} V${h * 0.06}`} stroke="#9c7648" strokeWidth="3.5" />{[[-9, 0.32], [10, 0.42], [-7, 0.55], [8, 0.2]].map(([dx, k]) => <circle key={dx} cx={x + dx} cy={h * k + 4} r="8" fill="#4c9a45" />)}<circle cx={x + 7} cy={h * 0.5} r="6.5" fill="#e2412f" /><circle cx={x - 8} cy={h * 0.4} r="6" fill="#e2412f" /></g>
    })}
  </>
}
export const FarmPropArt = memo(function FarmPropArt({ prop, w, h }: { prop: FarmPropParams; w: number; h: number }) {
  // (the fence, the corn and the bed grow by pieces; the banana trees stretch)
  const box = prop.style === "banana" ? [260, 330] : [w, h]
  return <svg aria-hidden="true" data-farm-prop={prop.style} viewBox={`0 0 ${box[0]} ${box[1]}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
    <g transform={prop.flip ? `translate(${box[0]} 0) scale(-1 1)` : undefined}>
      {prop.style === "fence" ? <Fence w={w} h={h} /> : prop.style === "corn" ? <Corn w={w} h={h} /> : prop.style === "banana" ? <Banana /> : <Garden w={w} h={h} />}
    </g>
  </svg>
})
