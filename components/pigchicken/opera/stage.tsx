// The stage of the Casa de ópera (components/pigchicken/opera-art.tsx): its gold frame, its curtains, the cloth painted
// for the second act of Der Rosenkavalier, the ropes and lamps over it, the boards with their steps, and the empty chairs
// of the orchestra. The instruments, each on its stand, are on the canvas (components/pigchicken/draw/opera.ts).
import { OPERA_GATES, OPERA_HALL, OPERA_PEDESTAL, OPERA_PODIUM, OPERA_STAGE, OPERA_WALLS } from "@/lib/pigchicken/opera"
import { Glow, H, box, dot, folds, many, poly, rnd, type Paint } from "./parts"

const L = OPERA_WALLS.frame[1], R = OPERA_WALLS.back[0], TOP = OPERA_WALLS.loft[1], FLOOR = H - OPERA_STAGE.h, HEAD = H - OPERA_GATES.frame, HEM = FLOOR - 14
const STEPS = 6, rise = OPERA_STAGE.h / STEPS, run = (OPERA_STAGE.l - OPERA_HALL.r) / STEPS
const tread = (i: number) => ({ x: OPERA_HALL.r + i * run, y: H - (i + 0.5) * rise })
const ARCHES = [2816, 3073, 3330], PILASTERS = [2703, 2944, 3202, 3443]

/** The painted palace: silver and blue, three windows on a garden under the moon. */
function Cloth({ u }: { u: Paint }) {
  const base = HEM - 34, spring = 762, half = 82
  const arch = (x: number, k: number) => `M${x - half - k} ${base} V${spring} A${half + k} ${half + k} 0 0 1 ${x + half + k} ${spring} V${base} Z`
  return <>
    <path d={box(L, HEAD - 60, R, HEM)} fill={u("cloth")} />
    <path d={box(L, 632, R, 650)} fill="#c4cde4" opacity=".55" /><path d={box(L, 650, R, 655)} fill="#2b3860" opacity=".5" />
    <path d={many(9, i => { const x = L + 45 + i * 90.4; return `M${x - 45} 656 Q${x} 700 ${x + 45} 656` })} stroke="#d9d0ac" strokeWidth="5" fill="none" opacity=".6" /><path d={many(10, i => dot(L + i * 90.4, 658, 6))} fill="#e6d9ac" opacity=".75" />
    {ARCHES.map((x, i) => <g key={x}>
      <path d={arch(x, 9)} fill="#d3dbed" opacity=".85" /><path d={arch(x, 0)} fill="#6e83b8" /><path d={`M${x - half} ${spring + 90} V${spring} A${half} ${half} 0 0 1 ${x + half} ${spring} V${spring + 90} Z`} fill="#4a5f9c" />
      {i === 1 ? <><circle cx={x} cy={spring - 12} r="30" fill="#f4eed4" opacity=".9" /><circle cx={x} cy={spring - 12} r="50" fill="#f4eed4" opacity=".16" /></> : <path d={many(9, k => dot(x - 62 + rnd(k, i) * 124, spring - 58 + rnd(k, i + 3) * 90, 1.6))} fill="#f4eed4" opacity=".8" />}
      {/* the garden: hedges, trees cut round, a fountain nobody hears */}
      <path d={`M${x - half} ${base} V${base - 74} Q${x - 50} ${base - 104} ${x - 22} ${base - 70} T${x + 30} ${base - 78} T${x + half} ${base - 84} V${base} Z`} fill="#3f5686" /><path d={`${dot(x - 52, base - 92, 23)} ${dot(x + 52, base - 92, 23)} M${x - 54} ${base - 74} h4 v40 h-4 Z M${x + 50} ${base - 74} h4 v40 h-4 Z`} fill="#354b7a" /><path d={`${dot(x - 58, base - 99, 13)} ${dot(x + 46, base - 99, 13)}`} fill="#5b76ab" />
      <path d={`M${x - half} ${base} V${base - 30} H${x + half} V${base} Z`} fill="#8d9fcb" /><path d={poly([[x - 12, base - 30], [x + 12, base - 30], [x + 40, base], [x - 40, base]])} fill="#c9d2e8" opacity=".8" />
      {i === 1 && <path d={`M${x - 26} ${base - 34} q26 14 52 0 l-7 14 h-38 Z M${x - 3} ${base - 36} v-22 h6 v22 Z M${x - 13} ${base - 60} q13 9 26 0 l-4 7 h-18 Z`} fill="#dde4f2" />}
      <path d={`M${x} ${spring - half} V${base - 30} M${x - half} ${spring} H${x + half} M${x - half} ${spring + 120} H${x + half}`} stroke="#d3dbed" strokeWidth="4" opacity=".75" />
      {/* the shell over each window */}
      <path d={`M${x} ${spring - half - 46} c-17 0 -27 13 -23 29 c-15 -6 -31 2 -31 15 c12 -7 23 -3 28 6 h52 c5 -9 16 -13 28 -6 c0 -13 -16 -21 -31 -15 c4 -16 -6 -29 -23 -29 Z`} fill="#dccf9f" opacity=".85" /><path d={`M${x} ${spring - half - 40} V${spring - half + 2} M${x - 12} ${spring - half - 32} L${x - 6} ${spring - half + 2} M${x + 12} ${spring - half - 32} L${x + 6} ${spring - half + 2}`} stroke="#8f8761" strokeWidth="2.4" opacity=".7" />
    </g>)}
    {PILASTERS.map(x => <g key={x}>
      <path d={box(x - 19, 690, x + 19, base)} fill="#b6c1dc" /><path d={many(4, i => box(x - 13 + i * 8, 712, x - 10 + i * 8, base - 16))} fill="#7484b0" /><path d={box(x - 25, 676, x + 25, 692) + box(x - 24, base - 14, x + 24, base)} fill="#d9dff0" /><path d={`M${x - 21} 692 q6 18 14 5 q7 14 14 0 q8 13 14 -5 Z`} fill="#d8c88f" />
    </g>)}
    <path d={box(L, base, R, HEM)} fill="#93a2ca" /><path d={many(16, i => i % 2 ? "" : poly([[L + i * 52, base], [L + 52 + i * 52, base], [L + 40 + (i - 7.6) * 6 + 24 + i * 52, HEM], [L - 12 + (i - 7.6) * 6 + 24 + i * 52, HEM]]))} fill="#d6dcec" opacity=".8" />
    {/* the cloth is old and the light on it comes from the side */}
    <path d={many(7, i => `M${L + 70 + i * 116} ${HEAD} C${L + 62 + i * 116} 800 ${L + 80 + i * 116} 920 ${L + 70 + i * 116} ${HEM}`)} stroke="#1c274c" strokeWidth="9" fill="none" opacity=".1" />
    <path d={box(L, HEAD - 60, R, HEM)} fill="#141b3c" opacity=".34" /><Glow x={(L + R) / 2} y={HEM - 90} rx={430} ry={330} u={u} kind="pool" o={0.6} />
    <path d={box(L, HEM - 5, R, HEM)} fill="#e8dcb9" opacity=".6" />
  </>
}

/** Over the stage: bars of lamps, cloths rolled up and the ropes that hold them. */
function Loft({ u }: { u: Paint }) {
  const bars = [238, 318, 398]
  const lamp = (x: number, y: number, a: number) => <g key={`${x}:${y}`} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M-3 -12 h6 v14 h-6 Z" fill="#6b6572" /><path d="M-13 0 h26 l4 30 h-34 Z" fill="#3b3542" /><path d="M-13 0 h9 l-2 30 h-11 Z" fill="#5d5666" /><path d="M-17 30 h34 v5 h-34 Z" fill="#ffe6ab" /></g>
  return <>
    <path d={box(L, TOP, R, HEAD + 30)} fill={u("loft")} />
    <path d={many(23, i => `M${L + 22 + i * 34.4} ${TOP} V${bars[i % 3]}`)} stroke="#8d7a5c" strokeWidth="1.7" opacity=".6" />
    <path d={box(L + 14, 276, R - 60, 300)} fill="#8f98b3" /><path d={box(L + 14, 276, R - 60, 283)} fill="#c3cadd" /><path d={many(9, i => box(L + 60 + i * 84, 276, L + 64 + i * 84, 300))} fill="#5b6280" />
    <path d={box(L + 40, 352, R - 20, 372)} fill="#6f3a34" /><path d={box(L + 40, 352, R - 20, 358)} fill="#a35a4d" /><path d={many(8, i => box(L + 90 + i * 88, 352, L + 94 + i * 88, 372))} fill="#3a1b19" />
    <path d={bars.map(y => box(L, y - 3, R, y + 3)).join(" ")} fill="#4d4656" /><path d={bars.map(y => box(L, y - 3, R, y - 1)).join(" ")} fill="#8d8598" />
    {[2740, 2860, 2980, 3160, 3280, 3400].map((x, i) => lamp(x, bars[0] + 4, [-16, -9, -4, 4, 9, 16][i]))}
    {[2790, 2930, 3073, 3216, 3356].map((x, i) => lamp(x, bars[2] + 4, [-20, -11, 0, 11, 20][i]))}
  </>
}

function Curtains({ u }: { u: Paint }) {
  const head = HEAD - 22, w = (R - L) / 9
  const [light, shade] = folds(L, R, head, 526, 36)
  // each side: gathered by a cord two thirds of the way down
  const side = (x: number, s: 1 | -1, wide: number) => {
    const tie = 822, out = (k: number) => x + s * wide * k
    return <g key={s}>
      <path d={`M${x} ${head} H${out(1)} C${out(0.98)} 640 ${out(0.62)} ${tie - 70} ${out(0.36)} ${tie} C${out(0.52)} ${tie + 70} ${out(0.66)} 980 ${out(0.7)} ${FLOOR - 4} H${x} Z`} fill={u("drape")} />
      <path d={many(4, i => { const k = 0.16 + i * 0.22; return `M${out(k)} ${head} C${out(k)} 640 ${out(k * 0.62)} ${tie - 70} ${out(k * 0.36)} ${tie} C${out(k * 0.5)} ${tie + 70} ${out(k * 0.64)} 980 ${out(k * 0.7)} ${FLOOR - 4}` })} stroke="#560c18" strokeWidth="8" fill="none" opacity=".62" />
      <path d={many(4, i => { const k = 0.25 + i * 0.22; return `M${out(k)} ${head} C${out(k)} 640 ${out(k * 0.62)} ${tie - 70} ${out(k * 0.36)} ${tie} C${out(k * 0.5)} ${tie + 70} ${out(k * 0.64)} 980 ${out(k * 0.7)} ${FLOOR - 4}` })} stroke="#ea6a72" strokeWidth="3.4" fill="none" opacity=".5" />
      <path d={`M${x} ${tie - 5} L${out(0.4)} ${tie + 1} V${tie + 11} L${x} ${tie + 7} Z`} fill="#f0c873" /><path d={`M${out(0.34)} ${tie + 9} q${s * -2} 8 ${s * -5} 12 l${s * 2} 30 h${s * 12} l${s * -1} -30 q${s * -2} -5 ${s * -2} -12 Z`} fill="#d3a350" />
      <path d={`M${x} ${FLOOR - 12} H${out(0.7)} V${FLOOR - 4} H${x} Z`} fill="#f0c873" opacity=".85" />
    </g>
  }
  const swags = many(9, i => `Q${(L + (i + 0.5) * w).toFixed(1)} 604 ${(L + (i + 1) * w).toFixed(1)} 530`)
  return <>
    {side(L, 1, 118)}{side(R, -1, 118)}
    <path d={`M${L} ${head} V530 ${swags} V${head} Z`} fill={u("drape")} /><path d={shade} fill="#560c18" opacity=".5" /><path d={light} fill="#e2606a" opacity=".28" />
    <path d={many(9, i => many(3, k => `M${(L + (i + 0.16) * w).toFixed(1)} ${head + 40 + k * 14} Q${(L + (i + 0.5) * w).toFixed(1)} ${530 + k * 26} ${(L + (i + 0.84) * w).toFixed(1)} ${head + 40 + k * 14}`))} stroke="#560c18" strokeWidth="4" fill="none" opacity=".5" />
    <path d={`M${L} 530 ${swags}`} fill="none" stroke="#8f6428" strokeWidth="11" /><path d={`M${L} 530 ${swags}`} fill="none" stroke="#f6d587" strokeWidth="9" strokeDasharray="4 2" />
    <path d={many(8, i => `M${(L + (i + 1) * w - 5).toFixed(1)} ${head + 30} h10 v78 h-10 Z M${(L + (i + 1) * w - 8).toFixed(1)} 556 h16 l3 24 h-22 Z`)} fill="#d3a350" />
  </>
}

/** An empty chair of the orchestra, and the sheets that stayed open in front of it. */
const Chair = ({ x, s = 1 }: { x: number; s?: 1 | -1 }) => (
  <g transform={`translate(${x} ${FLOOR}) scale(${s} 1)`} stroke="#1d1420" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13 0 L10 -32 M-13 0 L-12 -32 M17 0 L13 -32 M-9 0 L-8 -32" /><path d="M13 -32 L19 -74" strokeWidth="5" /><path d="M-17 -33 H15" strokeWidth="7" stroke="#7c2230" />
    <path d="M12 -46 L16 -70" stroke="#7c2230" strokeWidth="7" />
  </g>
)
const Sheets = ({ x }: { x: number }) => (
  <g transform={`translate(${x} ${FLOOR})`}>
    <path d="M0 0 V-62 M-13 0 L0 -12 L13 0" stroke="#1d1420" strokeWidth="3.4" fill="none" strokeLinecap="round" /><path d="M-20 -88 L20 -84 L18 -58 L-22 -62 Z" fill="#1d1420" /><path d="M-18 -90 L-1 -88 L-3 -65 L-20 -67 Z" fill="#fbf3dc" /><path d="M1 -88 L18 -86 L16 -63 L-1 -65 Z" fill="#e5d7b6" />
    <path d="M-15 -84 l12 1 M-16 -78 l12 1 M-16 -72 l12 1 M3 -82 l12 1 M2 -76 l12 1 M2 -70 l12 1" stroke="#8d7f68" strokeWidth="1.3" />
  </g>
)

export function Stage({ u }: { u: Paint }) {
  const P = OPERA_PEDESTAL
  return <>
    <Cloth u={u} /><Loft u={u} /><Curtains u={u} />
    {/* the light of the bars falls on the boards */}
    {[[2790, 2860], [3073, 3060], [3356, 3300]].map(([a, b]) => <path key={a} d={poly([[a - 16, HEAD - 34], [a + 16, HEAD - 34], [b + 130, FLOOR], [b - 130, FLOOR]])} fill={u("beam")} opacity=".42" />)}
    <path d={box(L, HEM, R, FLOOR)} fill="#b57a45" /><path d={box(L, HEM, R, HEM + 5)} fill="#3a2017" opacity=".55" />

    {[2792, 2874].map(x => <Chair key={x} x={x} s={-1} />)}{[3114, 3244, 3300].map(x => <Chair key={x} x={x} />)}
    {[2866, 3192].map(x => <Sheets key={x} x={x} />)}

    {/* its gold frame: a fluted column on a pedestal one can stand on */}
    <path d={box(P.l + 8, HEAD + 26, P.r - 8, H - P.high)} fill={u("brassAcross")} /><path d={many(5, i => box(P.l + 17 + i * 12.4, HEAD + 40, P.l + 21 + i * 12.4, H - P.high - 16))} fill="#7a4f1c" opacity=".6" /><path d={many(5, i => box(P.l + 21 + i * 12.4, HEAD + 40, P.l + 22.8 + i * 12.4, H - P.high - 16))} fill="#fff3c9" opacity=".6" />
    <path d={`M${P.l - 4} ${HEAD} H${P.r + 4} V${HEAD + 12} L${P.r - 4} ${HEAD + 30} H${P.l + 4} L${P.l - 4} ${HEAD + 12} Z`} fill={u("brass")} /><path d={`M${P.l + 8} ${HEAD + 30} q8 26 18 6 q9 22 18 0 q9 22 18 0 q10 20 18 -6 Z`} fill="#e9c274" />
    <path d={box(P.l + 2, H - P.high - 14, P.r - 2, H - P.high)} fill={u("brass")} />
    <path d={box(P.l, H - P.high, P.r, H)} fill={u("cream")} /><path d={box(P.l - 4, H - P.high, P.r + 4, H - P.high + 10)} fill={u("brass")} /><path d={box(P.l - 4, H - P.high, P.r + 4, H - P.high + 2.6)} fill="#fff6d0" />
    <path d={`M${P.l + 11} ${H - P.high + 24} H${P.r - 11} V${H - 50} H${P.l + 11} Z`} fill="none" stroke="#c0904a" strokeWidth="3" /><path d={`M${(P.l + P.r) / 2} ${H - 118} q15 14 0 30 q-15 -16 0 -30 Z M${(P.l + P.r) / 2 - 22} ${H - 104} q14 -4 18 6 q-12 8 -18 -6 Z M${(P.l + P.r) / 2 + 22} ${H - 104} q-14 -4 -18 6 q12 8 18 -6 Z`} fill="#d3a350" />
    {/* the boards, solid down to the ground, and the steps up to them */}
    <path d={`M${OPERA_HALL.r} ${H} ${many(STEPS, i => `V${tread(i).y.toFixed(1)} H${(tread(i).x + run).toFixed(1)}`)} V${FLOOR} H${R} V${H} Z`} fill={u("boards")} />
    <path d={many(20, i => box(OPERA_STAGE.l + 12 + i * 36, FLOOR + 16, OPERA_STAGE.l + 14 + i * 36, H - 10))} fill="#22110c" opacity=".75" /><path d={many(20, i => box(OPERA_STAGE.l + 14 + i * 36, FLOOR + 16, OPERA_STAGE.l + 15.4 + i * 36, H - 10))} fill="#b87a48" opacity=".4" />
    <path d={many(6, i => { const x = OPERA_STAGE.l + 66 + i * 118; return `M${x - 17} ${H - 20} V${H - 38} A17 17 0 0 1 ${x + 17} ${H - 38} V${H - 20} Z` })} fill="#1a0c0a" stroke="#d3a350" strokeWidth="2.6" /><path d={many(6, i => many(3, k => `M${OPERA_STAGE.l + 57 + i * 118 + k * 9} ${H - 21} v-28`))} stroke="#d3a350" strokeWidth="2" />
    <path d={box(OPERA_STAGE.l, FLOOR + 10, R, FLOOR + 16)} fill="#1a0c0a" opacity=".5" /><path d={box(OPERA_STAGE.l, FLOOR, R, FLOOR + 10)} fill="#cf9152" /><path d={box(OPERA_STAGE.l, FLOOR, R, FLOOR + 2.6)} fill="#ffdca4" />
    <path d={many(18, i => box(OPERA_STAGE.l + 40 * i + 38, FLOOR + 2.6, OPERA_STAGE.l + 40 * i + 39.6, FLOOR + 10))} fill="#8a5630" />
    <path d={many(STEPS, i => box(tread(i).x, tread(i).y + 6, tread(i).x + run, tread(i).y + 9))} fill="#22110c" opacity=".55" />
    <path d={many(STEPS, i => box(tread(i).x - 3, tread(i).y, tread(i).x + run, tread(i).y + 6))} fill="#b02b3a" /><path d={many(STEPS, i => box(tread(i).x - 3, tread(i).y, tread(i).x + run, tread(i).y + 2))} fill="#ee7a7c" /><path d={many(STEPS, i => dot(tread(i).x + 1, tread(i).y + 8, 2.2))} fill="#f0c873" />
    {/* the lamps at its edge */}
    <path d={many(3, i => { const x = OPERA_STAGE.l + 15 + i * 30; return `M${x - 10} ${FLOOR} a10 11 0 0 1 20 0 Z` })} fill={u("brass")} /><Glow x={OPERA_STAGE.l + 60} y={FLOOR - 4} rx={90} ry={56} u={u} o={0.55} />

    {/* where the conductor stood */}
    <path d={box(OPERA_PODIUM - 48, FLOOR - 14, OPERA_PODIUM + 48, FLOOR)} fill="#7c1c2b" /><path d={box(OPERA_PODIUM - 50, FLOOR - 16, OPERA_PODIUM + 50, FLOOR - 11)} fill={u("brass")} /><path d={`M${OPERA_PODIUM - 43} ${FLOOR - 15} V${FLOOR - 70} q0 -8 8 -8`} fill="none" stroke="#d3a350" strokeWidth="5" strokeLinecap="round" />
    <path d={`M${OPERA_PODIUM + 39} ${FLOOR - 15} V${FLOOR - 66}`} stroke="#1d1420" strokeWidth="4" /><path d={poly([[OPERA_PODIUM + 17, FLOOR - 68], [OPERA_PODIUM + 63, FLOOR - 90], [OPERA_PODIUM + 66, FLOOR - 84], [OPERA_PODIUM + 20, FLOOR - 62]])} fill="#1d1420" /><path d={poly([[OPERA_PODIUM + 16, FLOOR - 71], [OPERA_PODIUM + 62, FLOOR - 93], [OPERA_PODIUM + 63, FLOOR - 90], [OPERA_PODIUM + 17, FLOOR - 68]])} fill="#fbf3dc" />

  </>
}
