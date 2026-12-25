// SVG art of the Casa de ópera (lib/pigchicken/opera.ts), after the Opernhaus Dortmund of 1966 seen in a cut: the glass
// foyer with its ceiling of small lamps, the hall under the copper shell that rests on three points, and the stage under
// its tower. What moves (doors, seats, people, the dark) is drawn on the canvas, components/pigchicken/draw/opera.ts.
import { memo, useId } from "react"
import { OPERA_BOXES, OPERA_DOORS, OPERA_HALL, OPERA_SIZE, OPERA_STAGE } from "@/lib/pigchicken/opera"

const { w: W, h: H } = OPERA_SIZE
const L = OPERA_HALL.l, R = OPERA_HALL.r, SL = OPERA_STAGE.l, SR = OPERA_STAGE.r
// the foyer's lamps, always in the same places
const LAMPS = Array.from({ length: 74 }, (_, i) => {
  const a = Math.sin(i * 127.1) * 43758.5, b = Math.sin(i * 311.7) * 24634.6
  return { x: 60 + (a - Math.floor(a)) * 770, y: 470 + (b - Math.floor(b)) ** 1.6 * 170, r: 2.5 + ((i * 7) % 5) }
})

export const OperaArt = memo(function OperaArt() {
  const id = useId().replace(/:/g, "")
  const u = (n: string) => `url(#${id}${n})`
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full overflow-visible">
      <defs>
        <linearGradient id={`${id}cu`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8fd0b4" /><stop offset=".55" stopColor="#5aa38b" /><stop offset="1" stopColor="#356f61" /></linearGradient>
        <linearGradient id={`${id}hall`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b1c22" /><stop offset=".5" stopColor="#6d2a30" /><stop offset="1" stopColor="#8a3a36" /></linearGradient>
        <linearGradient id={`${id}glass`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffdf9e" /><stop offset="1" stopColor="#f3b968" /></linearGradient>
        <linearGradient id={`${id}cloth`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#20304f" /><stop offset="1" stopColor="#4c5f8c" /></linearGradient>
        <linearGradient id={`${id}red`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7c1522" /><stop offset=".5" stopColor="#c22c3b" /><stop offset="1" stopColor="#7c1522" /></linearGradient>
        <linearGradient id={`${id}wood`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9793f" /><stop offset="1" stopColor="#7a4a26" /></linearGradient>
        <pattern id={`${id}pleat`} width="44" height="10" patternUnits="userSpaceOnUse"><rect width="44" height="10" fill={u("red")} /></pattern>
      </defs>

      {/* the copper shell, on its three points (the far one stands behind the stage's tower) */}
      <path d="M700 560 Q1750 -170 2800 560 V640 H700 Z" fill="#2a1217" />
      <path d="M540 620 Q1750 -430 2960 620 L2850 620 Q1750 -250 650 620 Z" fill={u("cu")} stroke="#2c5d51" strokeWidth="7" strokeLinejoin="round" />
      {[0.14, 0.26, 0.38, 0.5, 0.62, 0.74, 0.86].map(t => { const q = (a: number, b: number, c: number) => (1 - t) ** 2 * a + 2 * t * (1 - t) * b + t * t * c; return <path key={t} d={`M${q(540, 1750, 2960)} ${q(620, -430, 620)} L${q(650, 1750, 2850)} ${q(620, -250, 620)}`} stroke="#3f8371" strokeWidth="6" /> })}
      <path d="M600 590 Q1750 -388 2900 590" fill="none" stroke="#b9ead4" strokeOpacity=".5" strokeWidth="7" />

      {/* the stage's tower */}
      <path d={`M${SL - 70} ${H} V130 H${W - 30} V${H} Z`} fill="#8d8a84" />
      <path d={`M${SL - 70} 130 H${W - 30} v26 H${SL - 70} Z`} fill="#6f6c67" />
      {[0, 1, 2, 3, 4].map(i => <path key={i} d={`M${SL + 90 + i * 150} 156 V${H - 640}`} stroke="#7b7872" strokeWidth="6" />)}

      {/* the foyer: glass between thin concrete posts, warm inside */}
      <path d={`M30 ${H} V430 H${L} V${H} Z`} fill={u("glass")} />
      <path d={`M30 640 H${L} V660 H30 Z M30 ${H - 8} H${L} V${H} H30 Z`} fill="#c98f4c" opacity=".55" />
      {/* its stair, up to the first floor */}
      <path d={`M420 ${H} L760 650 H${L} V680 H780 L470 ${H} Z`} fill="#a86f3a" />
      {Array.from({ length: 15 }, (_, i) => <path key={i} d={`M${436 + i * 22} ${H - 26 - i * 33} v-74`} stroke="#7c5128" strokeWidth="4" />)}
      <path d={`M430 ${H - 96} L762 580 H${L}`} stroke="#5e3b1c" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path d="M30 430 H860 V660 H30 Z" fill="#8c5a2c" opacity=".28" />
      {LAMPS.map((l, i) => <g key={i}><circle cx={l.x} cy={l.y} r={l.r * 2.6} fill="#fff3c4" opacity=".28" /><circle cx={l.x} cy={l.y} r={l.r} fill="#fffbe8" /></g>)}
      {[30, 196, 362, 528, 694].map(x => <path key={x} d={`M${x} 420 h16 V${x === 30 ? H - 260 : H} h-16 Z`} fill="#ded9cc" />)}
      <path d={`M20 404 H${L + 10} V440 H20 Z`} fill="#ece7da" /><path d={`M20 436 H${L + 10} v8 H20 Z`} fill="#b7b1a2" />
      <path d={`M540 620 L650 620 L628 ${H - 4} H574 Z`} fill="#c9c3b4" stroke="#9b9586" strokeWidth="5" /><path d="M528 606 H664 V630 H528 Z" fill="#356f61" />
      {/* the way in, with its awning */}
      <path d={`M-70 ${H - 268} H214 V${H - 246} H-70 Z`} fill="#ece7da" /><path d={`M-70 ${H - 248} H214 v7 H-70 Z`} fill="#b7b1a2" />
      {/* the ticket window and the posters */}
      <path d={`M232 ${H} v-150 h112 v150 Z`} fill="#6b4425" /><path d={`M242 ${H - 140} h92 v72 h-92 Z`} fill="#fff1cc" /><path d={`M226 ${H - 70} h124 v12 h-124 Z`} fill="#8f5f34" />
      {[660, 762].map((x, i) => <g key={x} transform={`translate(${x} ${H - 204}) scale(.92)`}>
        <path d="M0 0 H92 V132 H0 Z" fill="#f4ead2" stroke="#7a5a36" strokeWidth="5" />
        <circle cx="46" cy="48" r={i ? 25 : 28} fill={i ? "#20304f" : "#b3263c"} /><path d={i ? "M34 58 V34 L60 28 V52" : "M46 62 V108 M46 88 q14 -4 16 -16 M46 98 q-14 -4 -16 -14"} stroke={i ? "#f4d58a" : "#3f6d4a"} strokeWidth="5" fill="none" />
        <path d="M18 118 H74" stroke="#7a5a36" strokeWidth="5" />
      </g>)}

      {/* the hall */}
      <path d={`M${L} ${H} V462 Q1750 -96 ${R} 462 V${H} Z`} fill={u("hall")} />
      {[0, 1, 2, 3, 4, 5].map(i => { const t = (i + 0.5) / 6, x = L + t * (R - L), y = (1 - t) ** 2 * 462 - 2 * t * (1 - t) * 96 + t * t * 462, a = (t - 0.5) * 34; return <path key={i} transform={`translate(${x} ${y + 34}) rotate(${a})`} d="M-118 -12 Q0 -26 118 -12 L104 16 Q0 34 -104 16 Z" fill="#a9713f" opacity=".85" /> })}
      {Array.from({ length: 18 }, (_, i) => <path key={i} d={`M${L + 40 + i * 100} 520 V${H - 230}`} stroke="#4c1c22" strokeOpacity=".35" strokeWidth="5" />)}
      <path d={`M${L} ${H - 232} H${R} v14 H${L} Z`} fill="#c99a4e" /><path d={`M${L} ${H - 218} H${R} V${H} H${L} Z`} fill="#4f2026" />
      {/* the boxes */}
      {OPERA_BOXES.map(b => <g key={b.x} transform={`translate(${b.x} ${H - b.y})`}>
        <path d="M-112 72 V-60 Q-112 -128 0 -128 Q112 -128 112 -60 V72 Z" fill="#1c0d12" /><path d="M-112 72 V-60 Q-112 -128 0 -128 Q112 -128 112 -60 V72" fill="none" stroke="#c99a4e" strokeWidth="9" />
        <path d="M-112 -60 Q-112 -128 0 -128 V-104 Q-70 -96 -84 44 L-112 72 Z M112 -60 Q112 -128 0 -128 V-104 Q70 -96 84 44 L112 72 Z" fill="#a02331" />
      </g>)}
      {/* the doorways (their leaves are on the canvas) */}
      {OPERA_DOORS.slice(1).map(x => <g key={x}><path d={`M${x - 58} ${H} V${H - 196} Q${x} ${H - 226} ${x + 58} ${H - 196} V${H} Z`} fill="#c99a4e" /><path d={`M${x - 48} ${H} V${H - 188} Q${x} ${H - 212} ${x + 48} ${H - 188} V${H} Z`} fill="#170b0f" /></g>)}
      <path d={`M${L - 16} ${H - 236} V430 h32 V${H - 236} Z`} fill="#d9d3c4" /><path d={`M${L - 24} ${H - 250} h48 v22 h-48 Z`} fill="#c99a4e" />

      {/* the stage */}
      <path d={`M${R} ${H} V380 H${SR} V${H} Z`} fill={u("cloth")} />
      <path d={`M${SL} ${H - 84} H${SR} V${H - 230} Q3120 ${H - 280} ${SL} ${H - 230} Z`} fill="#2a3557" opacity=".5" />
      <path d={`M${R} 380 H${SR} V470 ${Array.from({ length: 10 }, () => `q-42 56 -84 0`).join(" ")} Z`} fill={u("pleat")} />
      <path d={`M${SR - 96} 400 H${SR} V${H - 84} H${SR - 70} Q${SR - 96} 800 ${SR - 96} 400 Z`} fill={u("pleat")} />
      <path d={`M${R} ${H} L${SL} ${H - 84} H${SR} V${H} Z`} fill={u("wood")} /><path d={`M${SL} ${H - 84} H${SR} v12 H${SL} Z`} fill="#d79a58" />
      {[0, 1, 2, 3].map(i => <path key={i} d={`M${R + i * 30} ${H - i * 21} v-21 h30`} fill="none" stroke="#d79a58" strokeWidth="6" />)}
      {/* its gold frame */}
      <path d={`M${R - 34} ${H - 60} V360 H${R + 26} V${H - 80} Z`} fill="#d8ac5c" /><path d={`M${R - 24} ${H - 70} V380 h12 V${H - 74} Z M${R + 4} ${H - 74} V380 h10 V${H - 78} Z`} fill="#a97b34" />
      <path d={`M${SR - 6} 360 h46 V${H} h-46 Z`} fill="#77736c" />
    </svg>
  )
})
