// The hall of the Casa de ópera (components/pigchicken/opera-art.tsx): the red wall with its panels of walnut, the
// ceiling's wooden sails, the great lamp, the four boxes and the gold line one can walk on. The boxes' parapets, the
// doors' leaves and the seats are on the canvas (components/pigchicken/draw/opera.ts): people pass behind them.
import { OPERA_BOXES, OPERA_BRACKET, OPERA_DOORS, OPERA_DOORWAY, OPERA_LEDGE, OPERA_PARAPET, OPERA_WALLS, operaVault } from "@/lib/pigchicken/opera"
import { Glow, H, box, dot, folds, many, poly, rnd, type Paint } from "./parts"

const L = OPERA_WALLS.divider[1], R = OPERA_WALLS.frame[0], LINE = H - OPERA_LEDGE.high, UNDER = LINE + OPERA_LEDGE.thick, MID = (L + R) / 2
const vault = Array.from({ length: 41 }, (_, i) => { const x = L + (R - L) * i / 40; return [x, operaVault(x)] as const })
const slope = (x: number) => Math.atan2(operaVault(x + 5) - operaVault(x - 5), 10) * 180 / Math.PI
const SAILS = Array.from({ length: 9 }, (_, i) => { const x = L + 86 + (R - L - 172) * i / 8; return { x, y: operaVault(x) + 62 + (i % 2) * 14, a: slope(x) * 0.82 } })
const PANELS = [958, ...OPERA_DOORS.slice(1), 2530]
const ARMS = Array.from({ length: 30 }, (_, i) => { const a = i * 2.39996, r = 50 + rnd(i, 4) * 50; return { x: Math.cos(a) * r, y: Math.sin(a) * r * 0.92, r: 4.2 + rnd(i, 6) * 3.4 } })

function Panel({ x, u }: { x: number; u: Paint }) {
  const top = Math.max(operaVault(x - 62), operaVault(x + 62)) + 118, foot = LINE - 74
  return <>
    <path d={box(x - 62, top, x + 62, foot)} fill={u("walnutRound")} />
    <path d={many(3, i => box(x - 62, top + (foot - top) * (i + 1) / 4 - 1.5, x + 62, top + (foot - top) * (i + 1) / 4 + 1.5))} fill="#2c1509" opacity=".55" />
    <path d={box(x - 62, top, x + 62, top + 4)} fill="#dba661" /><path d={box(x - 62, foot - 4, x + 62, foot)} fill="#2c1509" />
    {/* a lamp of brass that throws its light up and down the wood */}
    <Glow x={x} y={foot - 118} rx={92} ry={210} u={u} kind="pool" />
    <path d={`M${x - 11} ${foot - 146} H${x + 11} L${x + 7} ${foot - 118} L${x + 11} ${foot - 90} H${x - 11} L${x - 7} ${foot - 118} Z`} fill={u("brassAcross")} /><path d={`M${x - 10} ${foot - 148} h20 v3 h-20 Z M${x - 10} ${foot - 91} h20 v3 h-20 Z`} fill="#fff6da" />
  </>
}

function OperaBox({ x, u }: { x: number; u: Paint }) {
  const plate = H - OPERA_BRACKET.high, rail = H - OPERA_PARAPET.high + 8, spring = rail - 104, crown = rail - 176, half = 106
  const arch = (k: number) => `M${x - half - k} ${rail} V${spring} C${x - half - k} ${crown + 14 - k} ${x - 58} ${crown - k} ${x} ${crown - k} S${x + half + k} ${crown + 14 - k} ${x + half + k} ${spring} V${rail} Z`
  const drape = (s: 1 | -1) => {
    // held to the side by a gold cord
    const e = x + s * half
    return <g key={s}>
      <path d={`M${x + s * 14} ${crown + 4} C${x + s * 60} ${crown + 4} ${e} ${crown + 18} ${e} ${spring} V${rail} H${e - s * 26} C${e - s * 20} ${rail - 34} ${e - s * 24} ${rail - 52} ${e - s * 12} ${rail - 62} C${e - s * 52} ${rail - 92} ${x + s * 30} ${crown + 70} ${x + s * 14} ${crown + 4} Z`} fill={u("drape")} />
      <path d={`M${x + s * 32} ${crown + 8} C${x + s * 48} ${crown + 70} ${e - s * 42} ${rail - 88} ${e - s * 12} ${rail - 62} M${x + s * 60} ${crown + 14} C${x + s * 72} ${crown + 70} ${e - s * 24} ${rail - 92} ${e - s * 9} ${rail - 62} M${e - s * 6} ${rail - 60} C${e - s * 14} ${rail - 40} ${e - s * 13} ${rail - 20} ${e - s * 16} ${rail}`} stroke="#5d0f1b" strokeWidth="5" fill="none" opacity=".7" strokeLinecap="round" />
      <path d={`M${x + s * 24} ${crown + 7} C${x + s * 40} ${crown + 70} ${e - s * 48} ${rail - 90} ${e - s * 14} ${rail - 64} M${e - s * 20} ${rail - 48} C${e - s * 24} ${rail - 32} ${e - s * 21} ${rail - 14} ${e - s * 23} ${rail}`} stroke="#e2606a" strokeWidth="2.6" fill="none" opacity=".6" strokeLinecap="round" />
      <path d={`M${e - s * 16} ${rail - 66} L${e} ${rail - 58} v7 L${e - s * 16} ${rail - 58} Z`} fill="#f0c873" /><path d={`M${e - s * 9} ${rail - 56} l-3 17 h7 Z`} fill="#c08f42" />
    </g>
  }
  return <>
    <Glow x={x} y={rail + 128} rx={150} ry={60} u={u} kind="shade" o={0.75} />
    <path d={arch(13)} fill={u("brass")} /><path d={arch(7)} fill="#7a4e1d" /><path d={arch(4)} fill="#f6dc9c" />
    <path d={arch(0)} fill="#150810" /><path d={`M${x - 74} ${rail} V${spring + 10} C${x - 70} ${crown + 40} ${x + 70} ${crown + 40} ${x + 74} ${spring + 10} V${rail} Z`} fill="#260f1b" />
    {([1, -1] as const).map(drape)}
    {/* the valance and the shell over the arch */}
    <path d={`M${x - 84} ${crown + 18} Q${x} ${crown - 16} ${x + 84} ${crown + 18} ${many(5, i => `Q${(x + 84 - (i + 0.5) * 33.6).toFixed(1)} ${crown + 50 + (i === 2 ? 4 : 0)} ${(x + 84 - (i + 1) * 33.6).toFixed(1)} ${crown + (i === 4 ? 18 : 22 - Math.abs(i - 1.5) * 3)}`)} Z`} fill={u("drape")} />
    <path d={`M${x - 84} ${crown + 18} ${many(5, i => `Q${(x - 84 + (i + 0.5) * 33.6).toFixed(1)} ${crown + 50 + (i === 2 ? 4 : 0)} ${(x - 84 + (i + 1) * 33.6).toFixed(1)} ${crown + (i === 4 ? 18 : 22 - Math.abs(i - 1.5) * 3)}`)}`} fill="none" stroke="#f0c873" strokeWidth="3.4" strokeDasharray="4 1.6" />
    <path d={`M${x - 30} ${crown - 6} Q${x - 34} ${crown - 44} ${x} ${crown - 46} Q${x + 34} ${crown - 44} ${x + 30} ${crown - 6} Q${x} ${crown + 4} ${x - 30} ${crown - 6} Z`} fill={u("brass")} /><path d={`M${x} ${crown - 2} V${crown - 42} M${x - 9} ${crown - 3} L${x - 15} ${crown - 39} M${x + 9} ${crown - 3} L${x + 15} ${crown - 39} M${x - 18} ${crown - 4} L${x - 26} ${crown - 30} M${x + 18} ${crown - 4} L${x + 26} ${crown - 30}`} stroke="#8f6428" strokeWidth="2.2" />
    {/* what holds it up: a drum on a gold plate one can stand on, over a carved foot */}
    <path d={box(x - 58, H - OPERA_PARAPET.low - 4, x + 58, plate)} fill={u("cream")} /><path d={many(7, i => box(x - 50 + i * 15.4, H - OPERA_PARAPET.low + 4, x - 45 + i * 15.4, plate - 5))} fill="#c0904a" opacity=".55" />
    <path d={`M${x - 74} ${plate + 8} H${x + 74} C${x + 62} ${plate + 34} ${x + 26} ${plate + 36} ${x} ${plate + 66} C${x - 26} ${plate + 36} ${x - 62} ${plate + 34} ${x - 74} ${plate + 8} Z`} fill={u("cream")} /><path d={`M${x - 66} ${plate + 20} Q${x} ${plate + 38} ${x + 66} ${plate + 20}`} fill="none" stroke="#c0904a" strokeWidth="3" /><path d={`M${x} ${plate + 60} v13`} stroke="#d3a350" strokeWidth="7" strokeLinecap="round" />
    <path d={`M${x - OPERA_BRACKET.half} ${plate} H${x + OPERA_BRACKET.half} L${x + OPERA_BRACKET.half - 9} ${plate + 11} H${x - OPERA_BRACKET.half + 9} Z`} fill={u("brass")} /><path d={box(x - OPERA_BRACKET.half, plate, x + OPERA_BRACKET.half, plate + 2.6)} fill="#fff6d0" />
  </>
}

export function Hall({ u }: { u: Paint }) {
  const D = OPERA_DOORWAY, low = [...OPERA_DOORS.slice(1)]
  const gaps = [1055, 1240, 1450, 1650, 1860, 2060, 2270, 2440]
  return <>
    <path d={`${poly([...vault, [R, H], [L, H]])}`} fill={u("wall")} />
    <path d={many(43, i => { const x = L + 18 + i * 40; return `M${x} ${(operaVault(x) + 60).toFixed(0)} V${LINE - 74}` })} stroke="#2f0d18" strokeWidth="3" opacity=".5" /><path d={many(43, i => { const x = L + 21 + i * 40; return `M${x} ${(operaVault(x) + 60).toFixed(0)} V${LINE - 74}` })} stroke="#a2404a" strokeWidth="1.4" opacity=".35" />

    {/* the ceiling: dark, with the light that leaks between the sails */}
    <path d={poly([...vault, ...[...vault].reverse().map(([x, y]) => [x, y + 128] as const)])} fill={u("vault")} />
    {SAILS.map((s, i) => <Glow key={i} x={s.x + 96} y={s.y - 20 + slope(s.x + 96) * 1.6} rx={118} ry={54} u={u} kind="pool" o={0.75} />)}
    {[1340, 1546, 1954, 2160].map((x, i) => { const y = operaVault(x) + 92, to = x + (i - 1.5) * 26; return <path key={x} d={poly([[x - 9, y], [x + 9, y], [to + 120, LINE - 60], [to - 120, LINE - 60]])} fill={u("beam")} opacity=".5" /> })}
    {SAILS.map((s, i) => <g key={i} transform={`translate(${s.x.toFixed(1)} ${s.y.toFixed(1)}) rotate(${s.a.toFixed(1)})`}>
      <path d="M-122 -10 Q0 -34 122 -10 L112 14 Q0 40 -112 14 Z" fill={u("sail")} /><path d="M-112 14 Q0 40 112 14" fill="none" stroke="#ffe0a8" strokeWidth="2.6" /><path d="M-119 -3 Q0 -20 119 -3 M-116 5 Q0 8 116 5" fill="none" stroke="#6b3d20" strokeWidth="1.8" opacity=".55" />
      <path d={dot(-52, 22, 4.4) + dot(0, 26, 4.4) + dot(52, 22, 4.4)} fill="#fff6da" /><path d={dot(-52, 22, 10) + dot(0, 26, 10) + dot(52, 22, 10)} fill="#ffd894" opacity=".22" />
    </g>)}

    {PANELS.map(x => <Panel key={x} x={x} u={u} />)}
    {OPERA_BOXES.map(b => <OperaBox key={b.x} x={b.x} u={u} />)}

    {/* the great lamp, a burst of brass */}
    <Glow x={MID} y={operaVault(MID) + 176} rx={330} ry={250} u={u} o={0.6} />
    <path d={`M${MID} ${operaVault(MID)} V${operaVault(MID) + 160}`} stroke="#8a5d24" strokeWidth="6" /><path d={`M${MID - 1} ${operaVault(MID)} V${operaVault(MID) + 160}`} stroke="#f0c873" strokeWidth="2" />
    <g transform={`translate(${MID} ${operaVault(MID) + 176})`}>
      <path d={ARMS.map(a => `M0 0 L${a.x.toFixed(1)} ${a.y.toFixed(1)}`).join(" ")} stroke="#a87732" strokeWidth="3" /><path d={ARMS.map(a => `M-.8 -.8 L${(a.x - 0.8).toFixed(1)} ${(a.y - 0.8).toFixed(1)}`).join(" ")} stroke="#ffe09a" strokeWidth="1.1" />
      <path d={ARMS.map(a => dot(a.x, a.y, a.r * 2.4)).join(" ")} fill="#ffd488" opacity=".28" /><path d={ARMS.map(a => dot(a.x, a.y, a.r)).join(" ")} fill="#fff7de" />
      <circle r="21" fill={u("brass")} /><circle cx="-6" cy="-7" r="6" fill="#fff6d2" opacity=".85" />
    </g>

    {/* under the line: the wall's foot, its lamps and its doors */}
    <path d={box(L, LINE, R, H)} fill={u("plinth")} />
    <path d={gaps.map(x => `${box(x - 58, UNDER + 24, x + 58, H - 32)} M${x - 53} ${UNDER + 29} V${H - 37} H${x + 53} V${UNDER + 29} Z`).join(" ")} fillRule="evenodd" fill="#9a6234" opacity=".55" />
    {gaps.map(x => <Glow key={x} x={x} y={UNDER + 60} rx={70} ry={112} u={u} kind="pool" o={0.9} />)}
    <path d={gaps.map(x => `M${x - 8} ${UNDER + 50} h16 l-4 22 h-8 Z`).join(" ")} fill={u("brass")} /><path d={gaps.map(x => dot(x, UNDER + 46, 7)).join(" ")} fill="#fff4d2" />
    {low.map((x, i) => <g key={x}>
      <path d={box(x - D.half - D.frame, H - D.high - D.frame, x + D.half + D.frame, H)} fill={u("walnut")} /><path d={`${box(x - D.half - D.frame, H - D.high - D.frame, x + D.half + D.frame, H)} M${x - D.half - D.frame + 3} ${H - D.high - D.frame + 3} V${H} H${x + D.half + D.frame - 3} V${H - D.high - D.frame + 3} Z`} fillRule="evenodd" fill="#d3a350" />
      <path d={box(x - D.half, H - D.high, x + D.half, H)} fill="#0d060a" /><path d={box(x - D.half, H - D.high, x + D.half, H - D.high + 46)} fill={u("beam")} opacity=".7" />
      <path d={box(x - 19, H - D.high - D.frame - 13, x + 19, H - D.high - D.frame + 3)} fill="#210d14" stroke="#d3a350" strokeWidth="2" /><text x={x} y={H - D.high - D.frame - 0.6} fontSize="11.5" fontWeight="700" textAnchor="middle" fill="#ffe3a0">{["II", "III", "IV"][i]}</text>
    </g>)}
    <path d={box(L, H - 30, R, H - 12)} fill="#1d0b0e" /><path d={box(L, H - 31.5, R, H - 29)} fill="#b98440" />
    <path d={box(L, H - 12, R, H)} fill="#6d1a29" /><path d={box(L, H - 12, R, H - 9.6)} fill="#c7505a" />

    {/* the rail behind the line, and the line itself: gold, lit from under */}
    <path d={many(65, i => box(L + 14 + i * 26.6, LINE - 56, L + 16.6 + i * 26.6, LINE))} fill="#9c6c2e" /><path d={many(17, i => box(L + 10 + i * 106.4, LINE - 60, L + 17 + i * 106.4, LINE))} fill={u("brass")} />
    <path d={box(L, LINE - 62, R, LINE - 55)} fill={u("brass")} />
    <Line u={u} />

    {/* the way in from the foyer: its curtains on both floors */}
    {([[H - 400, LINE], [UNDER, H - 12]] as const).map(([t, b], i) => { const [light, shade] = folds(L - 4, L + 26, t, b, 3); return <g key={i}><path d={box(L - 4, t, L + 26, b)} fill={u("drape")} /><path d={shade} fill="#4d0c17" opacity=".7" /><path d={light} fill="#dd5b64" opacity=".4" /><path d={box(L - 6, t + (b - t) * 0.58, L + 28, t + (b - t) * 0.58 + 6)} fill="#f0c873" /></g> })}
  </>
}

/** The gold line, from the foyer's upper floor to the stage's frame. */
function Line({ u }: { u: Paint }) {
  const { l, r } = OPERA_LEDGE
  return <>
    <path d={box(L, UNDER, R, UNDER + 40)} fill={u("shade")} opacity=".5" />
    <path d={many(18, i => { const x = L + 28 + i * 101; return `M${x - 11} ${UNDER} H${x + 11} C${x + 9} ${UNDER + 14} ${x + 4} ${UNDER + 18} ${x} ${UNDER + 27} C${x - 4} ${UNDER + 18} ${x - 9} ${UNDER + 14} ${x - 11} ${UNDER} Z` })} fill="#c79547" /><path d={many(18, i => { const x = L + 28 + i * 101; return `M${x - 11} ${UNDER} H${x - 4} C${x - 4} ${UNDER + 12} ${x - 3} ${UNDER + 18} ${x} ${UNDER + 27} C${x - 4} ${UNDER + 18} ${x - 9} ${UNDER + 14} ${x - 11} ${UNDER} Z` })} fill="#ffe3a0" opacity=".7" />
    <path d={box(l, LINE, r, UNDER)} fill={u("brass")} /><path d={box(l, LINE, r, LINE + 3)} fill="#fff6d0" /><path d={box(l, UNDER - 3, r, UNDER)} fill="#6f4a1b" />
    <path d={many(54, i => dot(l + 18 + i * 35.6, LINE + 9, 2.5))} fill="#fff9e2" /><path d={many(54, i => dot(l + 18 + i * 35.6, LINE + 9, 5.6))} fill="#ffe7ac" opacity=".4" />
  </>
}
