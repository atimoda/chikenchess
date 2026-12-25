// The foyer of the Casa de ópera (components/pigchicken/opera-art.tsx): the glass wall with the night behind it, the
// lamps that hang from the slatted ceiling in the band the people of Dortmund call the Milchstraße, the stair up to the
// gold line and the box office, whose window whoever sells the tickets is seen through (components/pigchicken/patio-npcs.ts).
import { OPERA_BOOTH, OPERA_GATES, OPERA_LEDGE, OPERA_STAIR, OPERA_WALLS } from "@/lib/pigchicken/opera"
import { Glow, H, LitText, Plant, SIGN_FONT, box, dot, many, poly, rnd, type Paint } from "./parts"

const L = OPERA_WALLS.front[1], R = OPERA_WALLS.divider[0], TOP = OPERA_WALLS.roof[1] + 30, UP = H - OPERA_LEDGE.high, SKIRT = H - 14

// two bands of lamps that cross and part again
const LAMPS = Array.from({ length: 92 }, (_, i) => {
  const t = (i + 0.5) / 92, side = i % 2 ? 1 : -1, near = 1 - rnd(i, 3) ** 2
  return { x: L + 14 + t * (R - L - 28) + (rnd(i, 1) - 0.5) * 12, y: 604 + side * Math.sin(t * Math.PI * 2.15 + 0.4) * 60 + (rnd(i) - 0.5) * 104, r: 3.2 + near * rnd(i, 2) * 7.5 }
})
const BAYS = 6, bay = (i: number) => L + i * (R - L) / BAYS

// ---------- the stair ----------
const STEPS = 14, rise = OPERA_LEDGE.high / STEPS, run = (OPERA_STAIR.r - OPERA_STAIR.l) / STEPS
/** A tread: where it begins and how high it is. The line one walks on goes through the middle of the risers. */
const tread = (i: number) => ({ x: OPERA_STAIR.l + i * run, y: H - (i + 0.5) * rise })
const RAIL = 66
const railAt = (x: number) => H - (x - OPERA_STAIR.l) * OPERA_LEDGE.high / (OPERA_STAIR.r - OPERA_STAIR.l) - RAIL

function Night() {
  return <>
    {/* the roofs of the city, the tower of St. Reinold and the spire of St. Peter */}
    <path fill="#262a52" d={`M${L} ${UP} V882 h42 v-16 h30 v22 h26 l17 -24 17 24 h14 V806 h-4 v-9 h10 q-6 -16 9 -27 q-3 -13 5 -21 v-12 h3 v12 q8 8 5 21 q15 11 9 27 h10 v9 h-4 v76 h34 v-14 h46 v18 h22 V842 l13 -112 13 112 v44 h30 v-20 h58 v14 h40 l20 -26 20 26 h30 v-22 h62 v18 h48 v-12 h40 V${UP} Z`} />
    <path fill="#ffc978" opacity=".5" d={`${many(26, i => { const x = L + 12 + rnd(i, 7) * (R - L - 30), y = 893 + Math.floor(rnd(i, 8) * 4) * 8; return `M${x.toFixed(0)} ${y} h4 v5 h-4 Z` })}`} />
  </>
}

export function Foyer({ u }: { u: Paint }) {
  const slab = OPERA_LEDGE.thick
  return <>
    <path d={box(L - 8, TOP - 6, R + 8, UP + 4)} fill={u("night")} />
    <Night />
    {/* the foot of the copper shell comes down outside, behind the glass */}
    <path d={poly([[716, TOP], [R, TOP], [R, 520], [676, UP], [560, UP]])} fill="#4b4a72" /><path d={poly([[716, TOP], [736, TOP], [582, UP], [560, UP]])} fill="#7773a0" />
    <path d={many(5, i => { const y = 540 + i * 76, x = 716 - (y - TOP) * 0.344; return `M${x.toFixed(0)} ${y} h${(90 + i * 6).toFixed(0)}` })} stroke="#3b3a60" strokeWidth="2.5" />
    {/* the same lamps in the glass, far and dim, and the light that slides on the panes */}
    <path d={LAMPS.filter((_, i) => i % 2).map(l => dot(L + R - l.x, l.y - 34, l.r * 0.7)).join(" ")} fill="#ffdc9c" opacity=".2" />
    <path d={many(4, i => poly([[bay(i) + 26 + i * 26, TOP], [bay(i) + 62 + i * 26, TOP], [bay(i) - 30 + i * 36, UP], [bay(i) - 58 + i * 36, UP]]))} fill="#cfd8ff" opacity=".055" />
    <path d={many(BAYS - 1, i => box(bay(i + 1) - 4, TOP, bay(i + 1) + 4, UP)) + box(L, 628, R, 633) + box(L, 780, R, 785)} fill="#231a24" />
    <path d={many(BAYS - 1, i => box(bay(i + 1) - 4, TOP, bay(i + 1) - 2, UP)) + box(L, 628, R, 629.5) + box(L, 780, R, 781.5)} fill="#a9793f" />

    {/* the ceiling: slats of wood, lit from between */}
    <path d={box(L, TOP - 30, R, TOP)} fill="#3a2115" /><path d={many(40, i => box(L + i * 20 + 1, TOP - 30, L + i * 20 + 14, TOP - 3))} fill="#96602f" /><path d={many(40, i => box(L + i * 20 + 1, TOP - 7, L + i * 20 + 14, TOP - 3))} fill="#e0a860" />
    <path d={box(L, TOP, R, TOP + 190)} fill={u("beam")} opacity=".5" />

    {/* the Milchstraße */}
    <path d={LAMPS.map(l => `M${l.x.toFixed(1)} ${TOP} V${(l.y - l.r).toFixed(1)}`).join(" ")} stroke="#c69a58" strokeWidth="1.3" opacity=".5" />
    <path d={LAMPS.map(l => dot(l.x, l.y, l.r * 3.6)).join(" ")} fill="#ffb95c" opacity=".1" /><path d={LAMPS.map(l => dot(l.x, l.y, l.r * 1.9)).join(" ")} fill="#ffdc96" opacity=".3" />
    <path d={LAMPS.map(l => dot(l.x, l.y, l.r)).join(" ")} fill="#fff3d0" /><path d={LAMPS.filter(l => l.r > 6).map(l => dot(l.x + l.r * 0.25, l.y + l.r * 0.3, l.r * 0.55)).join(" ")} fill="#ffcf80" opacity=".6" />

    {/* the wall of walnut under the glass */}
    <path d={box(L, UP, R, H)} fill={u("walnut")} />
    <path d={many(21, i => box(L + 36 + i * 38, UP + 14, L + 38.5 + i * 38, SKIRT - 14))} fill="#3c2013" opacity=".6" /><path d={many(21, i => box(L + 38.5 + i * 38, UP + 14, L + 40 + i * 38, SKIRT - 14))} fill="#d19a5f" opacity=".35" />
    <path d={box(L, SKIRT - 14, R, SKIRT)} fill="#2d1810" />
    {/* the thickness of the wall one goes through into the hall */}
    <path d={box(R, H - OPERA_GATES.divider, R + 34, H)} fill="#3a1a14" /><path d={box(R, H - OPERA_GATES.divider, R + 6, H)} fill={u("walnut")} /><path d={box(R + 5, H - OPERA_GATES.divider, R + 7.6, H)} fill="#d3a350" /><path d={box(R + 8, H - OPERA_GATES.divider, R + 34, H - OPERA_GATES.divider + 120)} fill={u("beam")} opacity=".7" />
    {[L + 74, 440, 552, 664, 776].map(x => <Glow key={x} x={x} y={UP + 34} rx={66} ry={150} u={u} kind="pool" />)}
    <path d={box(L, UP - 6, R, UP + 8)} fill={u("brass")} /><path d={box(L, UP + 8, R, UP + 15)} fill="#1f100b" opacity=".5" />
    <Plant x={L + 52} y={UP - 5} k={0.62} /><Plant x={512} y={UP - 5} k={0.55} leaves={7} />

    <Poster x={L + 24} y={H - 176} /><Poster x={724} y={H - 176} other />
    <BoxOffice u={u} />

    {/* under the stair: its shade and a bench where nobody waits */}
    <Glow x={600} y={H - 26} rx={120} ry={70} u={u} kind="shade" o={0.8} />
    <path d="M586 1116 h92 q8 0 8 8 v4 h-108 v-4 q0 -8 8 -8 Z" fill="#a32c39" /><path d="M586 1116 h92 q8 0 8 8 h-108 q0 -8 8 -8 Z" fill="#cf4c55" /><path d="M592 1128 l-7 32 h5 l9 -32 Z M672 1128 l7 32 h-5 l-9 -32 Z" fill="#c69a58" />

    {/* the stair, solid under its steps, with the red carpet over them */}
    <path d={`M${OPERA_STAIR.l} ${H} ${many(STEPS, i => `V${tread(i).y.toFixed(1)} H${(tread(i).x + run).toFixed(1)}`)} V${UP} H${R} V${UP + slab} H${OPERA_STAIR.r + 6} L${OPERA_STAIR.l + 66} ${H} Z`} fill={u("cream")} />
    <path d={poly([[OPERA_STAIR.r + 6, UP + slab], [OPERA_STAIR.l + 66, H], [OPERA_STAIR.l + 56, H], [OPERA_STAIR.r - 2, UP + slab]])} fill="#8d6b47" />
    <path d={many(STEPS, i => box(tread(i).x, tread(i).y, tread(i).x + 3.2, tread(i).y + rise))} fill="#a88358" opacity=".75" />
    <path d={many(STEPS, i => box(tread(i).x - 2, tread(i).y, tread(i).x + run, tread(i).y + 5))} fill="#a92a39" /><path d={many(STEPS, i => box(tread(i).x - 2, tread(i).y, tread(i).x + run, tread(i).y + 1.6))} fill="#e2666c" />
    {/* its rail: glass and brass, on to the gold line */}
    <path d={poly([[OPERA_STAIR.l + 16, railAt(OPERA_STAIR.l + 16) + RAIL - 6], [OPERA_STAIR.l + 16, railAt(OPERA_STAIR.l + 16)], [OPERA_STAIR.r, UP - RAIL], [R, UP - RAIL], [R, UP - 5], [OPERA_STAIR.r, UP - 5]])} fill="#dfe9ff" opacity=".13" />
    <path d={many(6, i => { const x = OPERA_STAIR.l + 16 + i * 54; return `M${x} ${(railAt(x) + RAIL - 2).toFixed(1)} V${railAt(x).toFixed(1)}` }) + ` M740 ${UP - 2} V${UP - RAIL} M792 ${UP - 2} V${UP - RAIL}`} stroke="#c0904a" strokeWidth="3.4" />
    <path d={`M${OPERA_STAIR.l + 4} ${railAt(OPERA_STAIR.l + 4).toFixed(1)} L${OPERA_STAIR.r} ${UP - RAIL} H${R}`} fill="none" stroke="#8a5d24" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
    <path d={`M${OPERA_STAIR.l + 4} ${railAt(OPERA_STAIR.l + 4) - 1.4} L${OPERA_STAIR.r} ${UP - RAIL - 1.4} H${R}`} fill="none" stroke="#ffdf98" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />

    {/* the floor, polished, with the carpet that comes in from the street */}
    <path d={box(L, SKIRT, R + 32, H)} fill={u("marble")} /><path d={many(9, i => box(L + 10 + i * 92, SKIRT + 2, L + 44 + i * 92, H - 5))} fill="#fff0cc" opacity=".2" />
    <path d={box(L, H - 7, R + 32, H)} fill="#8d2130" /><path d={box(L, H - 7, R + 32, H - 5.4)} fill="#e07a78" />
  </>
}

/** A poster of the season in its frame. */
function Poster({ x, y, other = false }: { x: number; y: number; other?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-5 -5 H83 V117 H-5 Z" fill="#c0904a" /><path d="M-5 -5 H83 V-2 H-5 Z" fill="#ffe3a0" /><path d="M0 0 H78 V112 H0 Z" fill={other ? "#1f2c52" : "#f3e7cd"} />
      {other ? <>
        <path d="M0 112 V74 Q20 60 39 74 T78 70 V112 Z" fill="#2f4378" /><circle cx="54" cy="26" r="13" fill="#f3e2a8" /><circle cx="49" cy="23" r="12" fill="#1f2c52" />
        <path d="M22 88 q4 -34 16 -40 q12 6 16 40 Z" fill="#c33a48" /><circle cx="38" cy="42" r="7.5" fill="#f0c9a0" /><path d="M30 41 q8 -14 16 0 q-8 -5 -16 0 Z" fill="#241820" />
        <text x="39" y="104" fontSize="10.5" fontWeight="700" textAnchor="middle" fill="#f3e2a8" style={{ fontFamily: SIGN_FONT }}>CARMEN</text>
      </> : <>
        {/* the silver rose */}
        <path d="M39 86 V48 M39 72 q-14 -2 -17 -13 q13 0 17 13 M39 64 q13 -2 16 -12 q-12 0 -16 12" stroke="#7f8ba6" strokeWidth="2.6" fill="#a9b4cc" />
        <circle cx="39" cy="32" r="19" fill="#c23341" /><path d="M39 17 q15 3 13 17 q-3 13 -14 12 q-13 -2 -11 -15 q3 -10 12 -9 q9 2 7 11 q-3 7 -8 5" fill="none" stroke="#ffd9d2" strokeWidth="2.6" strokeLinecap="round" />
        <text x="39" y="98" fontSize="8.4" fontWeight="700" textAnchor="middle" textLength="68" lengthAdjust="spacingAndGlyphs" fill="#6d1220" style={{ fontFamily: SIGN_FONT }}>ROSENKAVALIER</text><path d="M12 104 H66" stroke="#6d1220" strokeWidth="1.6" />
      </>}
    </g>
  )
}

/** Its window, its counter and its lit sign. The words come over it (BoxOfficeSign). */
function BoxOffice({ u }: { u: Paint }) {
  const { l, r } = OPERA_BOOTH, sill = H - OPERA_BOOTH.sill, top = H - OPERA_BOOTH.top, a = l - 24, b = r + 24, high = H - 238
  return <>
    <Glow x={(l + r) / 2} y={H - 120} rx={190} ry={170} u={u} kind="pool" o={0.8} />
    <path d={box(a, high, b, H)} fill={u("walnutRound")} /><path d={box(a, high, b, high + 5)} fill="#d8a05f" />
    {/* the room behind the glass: the shelf of tickets, the calendar of that night, a clock that stopped */}
    <path d={box(l, top, r, sill)} fill={u("office")} />
    <path d={box(l, top + 28, r, top + 32)} fill="#9a6a3c" /><path d={many(7, i => box(l + 5 + i * 17, top + 14 + (i % 3) * 3, l + 15 + i * 17, top + 28))} fill="#b85a4d" opacity=".8" /><path d={many(7, i => box(l + 5 + i * 17, top + 19 + (i % 3) * 2, l + 15 + i * 17, top + 22 + (i % 3) * 2))} fill="#ffe9c4" opacity=".9" />
    <path d={box(l + 9, top + 42, l + 31, top + 66)} fill="#fffaf0" /><path d={box(l + 9, top + 42, l + 31, top + 48)} fill="#b52b3a" /><text x={l + 20} y={top + 62} fontSize="14" fontWeight="800" textAnchor="middle" fill="#3a2226" style={{ fontFamily: SIGN_FONT }}>3</text>
    <circle cx={r - 20} cy={top + 54} r="10.5" fill="#fffaf0" stroke="#7a4a26" strokeWidth="2.6" /><path d={`M${r - 20} ${top + 54} v-7 M${r - 20} ${top + 54} l5 2`} stroke="#3a2226" strokeWidth="1.8" strokeLinecap="round" />
    {/* the frame, and the lamps that light the counter from its corners */}
    <path d={`${box(l - 7, top - 6, r + 7, sill)} M${l} ${top} V${sill} H${r} V${top} Z`} fillRule="evenodd" fill={u("brass")} />
    {/* the counter: a brass top over fluted wood */}
    <path d={box(a + 5, sill + 8, b - 5, H - 9)} fill="#5a321c" /><path d={many(14, i => box(a + 9 + i * 11.6, sill + 12, a + 15 + i * 11.6, H - 12))} fill="#9c6539" /><path d={many(14, i => box(a + 9 + i * 11.6, sill + 12, a + 11 + i * 11.6, H - 12))} fill="#d59a60" opacity=".7" />
    <path d={box(a - 6, sill - 2, b + 6, sill + 8)} fill={u("brass")} /><path d={box(a - 3, sill + 8, b + 3, sill + 13)} fill="#1c0e09" opacity=".5" /><path d={box(a + 2, H - 10, b - 2, H)} fill="#c0904a" /><path d={box(a + 2, H - 10, b - 2, H - 8)} fill="#ffe3a0" />
  </>
}

/** The box office's sign: the city's own word and, hanging from it, the same word for whoever reads another language. */
export function BoxOfficeSign({ word }: { word: string }) {
  const { l, r } = OPERA_BOOTH, x = (l + r) / 2, top = H - 250, plate = H - 204, wide = Math.max(74, Math.min(152, 22 + word.length * 9.4)), size = Math.min(15, (wide - 14) / (word.length * 0.6))
  return <>
    <path d={box(x - 104, top, x + 104, top + 38)} fill="#210d14" stroke="#e0b466" strokeWidth="3" /><path d={box(x - 104, top - 1.5, x + 104, top + 1)} fill="#fff0bf" />
    <LitText x={x} y={top + 27.5} size={23} width={184}>THEATERKASSE</LitText>
    <path d={`M${x - wide / 2 + 12} ${top + 39} V${plate} M${x + wide / 2 - 12} ${top + 39} V${plate}`} stroke="#d3a350" strokeWidth="2" strokeDasharray="3 1.6" />
    <path d={`M${x - wide / 2 + 4} ${plate} H${x + wide / 2 - 4} q4 0 4 4 v14 q0 4 -4 4 H${x - wide / 2 + 4} q-4 0 -4 -4 v-14 q0 -4 4 -4 Z`} fill="#fbf3e0" stroke="#7a4a26" strokeWidth="1.6" />
    <text x={x} y={plate + 11.4 + size * 0.34} fontSize={size} fontStyle="italic" textAnchor="middle" fill="#4a2a2c" style={{ fontFamily: "Georgia, 'Times New Roman', ui-serif, serif" }}>{word}</text>
  </>
}
