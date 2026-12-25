// The body of the Casa de ópera (components/pigchicken/opera-art.tsx), cut open: its walls, floors and roofs of concrete
// in one piece, exactly what is solid of it (operaShellOutline in lib/pigchicken/opera-building.ts), the copper skin over
// the hall, and what stands outside: the awning with its letters on one side, the stage door on the other.
import { OPERA_AWNING, OPERA_GATES, OPERA_LANDING, OPERA_SPRING, OPERA_STAGE, OPERA_WALLS, operaShell, operaShellOutline } from "@/lib/pigchicken/opera"
import { Glow, H, LitText, Plant, SIGN_FONT, box, dot, many, poly, rnd, type Paint } from "./parts"

const X = OPERA_WALLS, FLOOR = H - OPERA_STAGE.h
// the skin: how thick it is, and its plates by pairs of triangles
const SKIN = 46, PLATES = 30, A = OPERA_SPRING, B = X.tower
const skin = Array.from({ length: PLATES + 1 }, (_, i) => {
  const x = A + (B - A) * i / PLATES, a = Math.atan2(operaShell(x + 4) - operaShell(x - 4), 8), deep = SKIN * Math.min(1, i * 0.7 + 0.12)
  return { x, y: operaShell(x), ix: Math.min(B, x - Math.sin(a) * deep), iy: operaShell(x) + Math.cos(a) * deep }
})
const GREENS = ["#5ea48b", "#6db59a", "#4f9079", "#7cc3a7", "#589b83", "#8ccfb4"]
const triangles = skin.slice(1).flatMap((q, i) => {
  const p = skin[i], up = i % 2
  return up ? [[[p.x, p.y], [q.x, q.y], [p.ix, p.iy]], [[q.x, q.y], [q.ix, q.iy], [p.ix, p.iy]]] : [[[p.x, p.y], [q.x, q.y], [q.ix, q.iy]], [[p.x, p.y], [q.ix, q.iy], [p.ix, p.iy]]]
}) as [number, number][][]
const trace = (pick: (s: (typeof skin)[number]) => [number, number]) => `M${skin.map(s => pick(s).map(v => v.toFixed(1)).join(" ")).join(" L")}`

/** What the building stands on, over the world's own ground. */
export function Foundation({ u }: { u: Paint }) {
  return <>
    <path d={box(X.eaves, H, X.back[1], H + 260)} fill={u("under")} />
    <path d={many(4, i => box(X.eaves, H + 40 + i * 46, X.back[1], H + 42.5 + i * 46))} fill="#1c1a24" opacity=".6" /><path d={many(32, i => `M${X.eaves + 60 + i * 112} ${H + (i % 2 ? 42 : 0)} v40`)} stroke="#1c1a24" strokeWidth="2.5" opacity=".5" />
    <path d={box(X.eaves, H, X.back[1], H + 9)} fill="#8d8490" /><path d={box(X.eaves, H, X.back[1], H + 2.6)} fill="#d8cdd0" /><path d={box(X.eaves, H + 9, X.back[1], H + 15)} fill="#17151d" opacity=".5" />
  </>
}

export function Building({ u }: { u: Paint }) {
  const face = X.back[1], door = FLOOR - OPERA_GATES.stage
  return <>
    <path d={poly(operaShellOutline())} fill={u("concrete")} />
    {/* the joints of the formwork, and its holes */}
    <path d={many(5, i => box(X.back[0], X.loft[1] + 60 + i * 128, X.back[1], X.loft[1] + 62.4 + i * 128)) + many(2, i => box(X.tower, 232 + i * 92, X.frame[1], 234.4 + i * 92)) + many(6, i => box(170 + i * 118, X.roof[0], 172.4 + i * 118, X.roof[1])) + many(7, i => box(2730 + i * 118, X.loft[0], 2732.4 + i * 118, X.loft[1])) + many(2, i => box(X.divider[0], 540 + i * 110, X.divider[1], 542.4 + i * 110))} fill="#827b7b" />
    <path d={many(5, i => dot(X.back[0] + 22, X.loft[1] + 80 + i * 128, 3) + dot(X.back[1] - 22, X.loft[1] + 80 + i * 128, 3) + dot(X.back[0] + 22, X.loft[1] + 164 + i * 128, 3) + dot(X.back[1] - 22, X.loft[1] + 164 + i * 128, 3))} fill="#6d6669" />
    {/* the edges: warm where the rooms' light reaches, cold where the night does */}
    <path d={box(X.front[1] - 3, X.roof[1], X.front[1], H - OPERA_GATES.front) + box(X.front[1], X.roof[1] - 3.4, X.divider[0], X.roof[1]) + box(X.divider[0], X.roof[1], X.divider[0] + 3, H - OPERA_GATES.divider) + box(X.divider[1] - 3, 474, X.divider[1], H - OPERA_GATES.divider) + box(X.frame[0], 440, X.frame[0] + 3, H - OPERA_GATES.frame) + box(X.back[0], X.loft[1], X.back[0] + 3, door)} fill="#ffe2ab" opacity=".8" />
    <path d={box(face - 5, X.loft[0], face, door) + box(X.tower, X.loft[0], X.tower + 4, 352) + box(X.front[0], X.roof[1], X.front[0] + 3, H - OPERA_GATES.front)} fill="#8f97c4" opacity=".7" />
    <path d={box(X.divider[0] - 6, H - OPERA_GATES.divider - 10, X.divider[1] + 6, H - OPERA_GATES.divider)} fill={u("brass")} />

    {/* the copper over the hall, green from the rain */}
    {GREENS.map((color, k) => <path key={color} d={triangles.filter((_, i) => Math.floor(rnd(i, 11) * GREENS.length) === k).map(poly).join(" ")} fill={color} stroke="#3c7564" strokeWidth="1.8" strokeLinejoin="round" />)}
    <path d={triangles.filter((_, i) => rnd(i, 12) < 0.16).map(poly).join(" ")} fill="#9a6a45" opacity=".34" />
    <path d={many(34, i => { const k = 1 + Math.floor(rnd(i, 13) * (PLATES - 1)), s = skin[k], f = rnd(i, 14) * 0.5; return `M${(s.x + (s.ix - s.x) * f + rnd(i, 15) * 30).toFixed(1)} ${(s.y + (s.iy - s.y) * f + 4).toFixed(1)} v${(9 + rnd(i, 16) * 15).toFixed(1)}` })} stroke="#d5f3e4" strokeWidth="2.2" opacity=".28" strokeLinecap="round" />
    <path d={trace(s => [s.ix, s.iy])} fill="none" stroke="#2f5f51" strokeWidth="5" strokeLinejoin="round" /><path d={trace(s => [s.x, s.y])} fill="none" stroke="#c9f2df" strokeWidth="4" strokeLinejoin="round" />

    {/* the edges of the flat roofs */}
    <path d={box(X.eaves - 6, X.roof[0] - 2, OPERA_SPRING + 4, X.roof[0] + 6) + box(X.tower - 6, X.loft[0] - 2, face + 6, X.loft[0] + 7)} fill="#6f8f88" /><path d={box(X.eaves - 6, X.roof[0] - 2, OPERA_SPRING + 4, X.roof[0]) + box(X.tower - 6, X.loft[0] - 2, face + 6, X.loft[0])} fill="#d6ece4" />
    <Awning u={u} /><StageDoor u={u} />
  </>
}

/** The way in: an awning on two thin posts, the house's name standing on it, the season's posters in their case. */
function Awning({ u }: { u: Paint }) {
  const { l, r, high, thick } = OPERA_AWNING, top = H - high, under = top + thick
  return <>
    {[-176, -78, 20].map(x => <Glow key={x} x={x} y={under + 96} rx={74} ry={170} u={u} kind="pool" o={0.85} />)}
    {/* the case of posters */}
    <path d={box(-198, H - 48, -192, H) + box(-56, H - 48, -50, H)} fill="#3a3340" /><path d={box(-206, H - 178, -42, H - 44)} fill="#3a3340" /><path d={box(-206, H - 178, -42, H - 174)} fill="#8d86a0" /><path d={box(-198, H - 170, -50, H - 52)} fill={u("office")} />
    <g transform={`translate(-192 ${H - 165})`}>
      <path d="M0 0 H66 V108 H0 Z" fill="#74152a" /><circle cx="33" cy="40" r="22" fill="#e8ecf5" /><path d="M33 24 q14 3 12 16 q-3 12 -13 11 q-12 -2 -10 -14 q3 -9 11 -8 q8 2 6 10 q-3 6 -7 4" fill="none" stroke="#7a88a8" strokeWidth="2.6" strokeLinecap="round" /><path d="M33 62 V84 M33 76 q-12 -2 -14 -11 q11 0 14 11 M33 72 q11 -2 13 -10 q-10 0 -13 10" stroke="#c8d0e2" strokeWidth="2.4" fill="#c8d0e2" />
      <text x="33" y="97" fontSize="8" fontWeight="700" textAnchor="middle" textLength="58" lengthAdjust="spacingAndGlyphs" fill="#ffe3b0" style={{ fontFamily: SIGN_FONT }}>ROSENKAVALIER</text>
      <path d="M74 0 H140 V108 H74 Z" fill="#fbf2dc" /><text x="107" y="30" fontSize="26" fontWeight="800" textAnchor="middle" fill="#74152a" style={{ fontFamily: SIGN_FONT }}>3.</text><text x="107" y="50" fontSize="15" fontWeight="700" textAnchor="middle" fill="#74152a" style={{ fontFamily: SIGN_FONT }}>MÄRZ</text><text x="107" y="69" fontSize="15" fontWeight="700" textAnchor="middle" fill="#3a2226" style={{ fontFamily: SIGN_FONT }}>1966</text><path d="M84 78 H130 M84 85 H130 M84 92 H118" stroke="#b39c86" strokeWidth="2.4" />
    </g>
    <path d={poly([[-198, H - 170], [-150, H - 170], [-178, H - 52], [-198, H - 52]])} fill="#fff" opacity=".12" />
    <Plant x={-20} y={H} k={0.95} leaves={11} />
    {/* the carpet, out to the street */}
    <path d={box(-250, H - 5, X.front[1], H)} fill="#8d2130" /><path d={box(-250, H - 5, X.front[1], H - 3.4)} fill="#e07a78" />
    <path d={box(l + 22, under, l + 29, H) + box(r - 178, under, r - 171, H)} fill="#575064" /><path d={box(l + 22, under, l + 24.4, H) + box(r - 178, under, r - 175.6, H)} fill="#b8b1c9" />
    <path d={box(l, top, r, under)} fill={u("concrete")} /><path d={box(l, top, r, top + 3)} fill="#f4ede0" /><path d={box(l, under - 4, r, under)} fill="#6d6669" />
    <path d={many(7, i => box(l + 26 + i * 62, under - 4, l + 50 + i * 62, under - 0.6))} fill="#fff3d0" />
    <Glow x={(l + r) / 2 - 62} y={top - 26} rx={220} ry={60} u={u} o={0.5} />
    <path d={box(l + 14, top - 5, l + 318, top - 1)} fill="#4a4356" /><path d={many(9, i => box(l + 28 + i * 34, top - 12, l + 31 + i * 34, top))} fill="#4a4356" />
    <LitText x={l + 166} y={top - 11} size={47} width={296} color="#fff6e0" glow="#ffab52">OPERNHAUS</LitText>
  </>
}

/** Behind: where the artists come and go. */
function StageDoor({ u }: { u: Paint }) {
  const { r, foot } = OPERA_LANDING, wall = X.back[1], top = FLOOR - OPERA_GATES.stage, steps = 6, dy = OPERA_STAGE.h / steps, dx = (foot - r) / steps
  return <>
    {/* the passage through the wall, and its door left open */}
    <path d={box(X.back[0], top, wall, FLOOR)} fill="#241a22" /><path d={box(X.back[0], top, wall, top + 60)} fill={u("beam")} opacity=".8" />
    <Glow x={wall + 60} y={FLOOR - 70} rx={130} ry={150} u={u} kind="pool" o={0.9} />
    <path d={poly([[wall, top], [wall + 44, top + 7], [wall + 44, FLOOR], [wall, FLOOR]])} fill="#4d6660" /><path d={poly([[wall, top], [wall + 44, top + 7], [wall + 44, top + 11], [wall, top + 4]])} fill="#93aaa3" /><path d={poly([[wall + 11, top + 26], [wall + 34, top + 28], [wall + 34, top + 72], [wall + 11, top + 72]])} fill="#ffdf9d" /><path d={box(wall + 32, FLOOR - 82, wall + 39, FLOOR - 76)} fill="#e6bd6d" />
    <path d={`M${wall} ${top - 22} h20 q8 0 8 8 v4`} fill="none" stroke="#3a3340" strokeWidth="4.5" /><path d={`M${wall + 13} ${top - 2} q2 -11 15 -11 q13 0 15 11 Z`} fill="#3a3340" /><path d={dot(wall + 28, top, 5.4)} fill="#fff6da" /><Glow x={wall + 28} y={top + 2} rx={46} u={u} o={0.9} />
    <path d={box(wall, top - 66, wall + 14, top - 61)} fill="#3a3340" /><path d={box(wall + 10, top - 76, wall + 154, top - 44)} fill="#f8e8c2" stroke="#3a3340" strokeWidth="4" /><text x={wall + 82} y={top - 54.4} fontSize="15.5" fontWeight="700" textAnchor="middle" textLength="126" lengthAdjust="spacingAndGlyphs" fill="#5d1420" style={{ fontFamily: SIGN_FONT }}>BÜHNENEINGANG</text>
    {/* the landing and its steps, solid */}
    <path d={`M${X.back[0]} ${FLOOR} H${r} ${many(steps, i => `V${(FLOOR + (i + 0.5) * dy).toFixed(1)} H${(r + (i + 1) * dx).toFixed(1)}`)} V${H} H${X.back[0]} Z`} fill={u("concrete")} />
    <path d={box(X.back[0], FLOOR, r, FLOOR + 3) + many(steps, i => box(r + i * dx, FLOOR + (i + 0.5) * dy, r + (i + 1) * dx, FLOOR + (i + 0.5) * dy + 3))} fill="#f4ede0" /><path d={many(steps, i => box(r + i * dx - 3, FLOOR + (i - 0.5) * dy + 3, r + i * dx, FLOOR + (i + 0.5) * dy))} fill="#7f7779" />
    <path d={`M${wall + 12} ${FLOOR} V${FLOOR - 58} H${r} L${foot - 8} ${H - 58} V${H} M${r} ${FLOOR - 58} V${FLOOR} M${(r + foot) / 2} ${(FLOOR + H) / 2 - 58} V${(FLOOR + H) / 2}`} fill="none" stroke="#2f2936" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" /><path d={`M${wall + 12} ${FLOOR - 59.6} H${r} L${foot - 8} ${H - 59.6}`} fill="none" stroke="#a7a0bb" strokeWidth="1.8" />
  </>
}

/** What stays behind the hall and the tower. */
export const Behind = ({ u }: { u: Paint }) => <Glow x={-20} y={H - 90} rx={420} ry={190} u={u} kind="pool" o={0.5} />
