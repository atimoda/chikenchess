// What stands still in each Jogo musical (lib/pigchicken/lessons/): the place it is played in. What moves, lights or
// breaks is on the canvas, over it: components/pigchicken/lessons/*-draw.ts.
import { memo, type ReactNode } from "react"
import { LESSONS } from "@/lib/pigchicken/lessons"
import type { LessonId } from "@/lib/pigchicken/lessons/types"

const INK = "#2b1a14"
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const STILLS: Record<LessonId, () => ReactNode> = {
  // the dance hall: a stage of arches, a lamp in each
  clave: () => <>
    {[[520, "#7a2f45"], [440, "#b8404a"], [360, "#e0705a"], [282, "#f0a05c"]].map(([r, c]) => <path key={r} d={`M${550 - (r as number)} 640V${Math.max(262, 640 - (r as number) * 0.72)}A${r} ${(r as number) * 0.86} 0 0 1 ${550 + (r as number)} ${Math.max(262, 640 - (r as number) * 0.72)}V640Z`} fill={c as string} />)}
    <rect x="0" y="626" width="1100" height="14" fill="#5a2436" /><rect x="0" y="622" width="1100" height="5" fill="#f4d9a0" />
    {range(9).map(i => { const a = Math.PI * (0.08 + i * 0.105); return <circle key={i} cx={550 - Math.cos(a) * 480} cy={330 - Math.sin(a) * 330} r="7" fill="#f4d9a0" /> })}
  </>,
  // the corner: the pavement and a lamp post (the houses are on the canvas: how many they are is the game's)
  chords: () => <>
    <rect x="96" y="626" width="958" height="14" fill="#5a5560" /><rect x="96" y="622" width="958" height="5" fill="#8a8490" />
    <path d="M1112 640V236q0 -36 -30 -36" stroke="#26303a" strokeWidth="10" fill="none" /><circle cx="1078" cy="218" r="17" fill="#ffe6a3" stroke="#26303a" strokeWidth="5" /><rect x="1100" y="620" width="24" height="20" rx="4" fill="#26303a" />
  </>,
  // the field: grass, and the fold the sheep come out of
  staff: () => <>
    <path d="M0 600Q40 500 300 486T640 478T960 488Q1170 494 1200 600Z" fill="#8ba35d" /><path d="M0 600Q60 524 420 518T860 514Q1150 520 1200 600Z" fill="#76904d" />
    {range(26).map(i => <path key={i} d={`M${20 + i * 46} 598q-3 -14 -9 -20m9 20q0 -16 3 -24m-3 24q4 -12 11 -17`} stroke="#5d7739" strokeWidth="4" fill="none" strokeLinecap="round" />)}
    <path d="M-96 574V470L-24 418L48 470V574Z" fill="#a9743f" stroke="#4e3218" strokeWidth="5" strokeLinejoin="round" /><path d="M-110 476L-24 408L62 476" stroke="#6b3f22" strokeWidth="14" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M-36 574V496H48V574Z" fill="#2b1a14" /><path d="M-84 486V570M-68 480V570M-52 480V570" stroke="#8a5a34" strokeWidth="4" />
  </>,
  // the station: the board's frame and its legs
  blues: () => <>
    <path d="M150 640V20M1150 640V20" stroke="#2c2622" strokeWidth="16" /><rect x="104" y="12" width="1092" height="108" rx="14" fill="#2c2622" /><rect x="114" y="22" width="1072" height="88" rx="9" fill="#17120f" />
    <path d="M60 640V486H1240V640Z" fill="#6f655c" /><path d="M60 486H1240V498H60Z" fill="#8d8276" />
    <path d="M60 486L96 246H1204L1240 486Z" fill="#8b7d6b" /><path d="M94 246H1206L1207 256H92Z" fill="#a39480" />
  </>,
  // the machine: its cabinet, its shelf and its pipes
  timbre: () => <>
    <path d="M60 600V130Q60 90 100 90H1020Q1060 90 1060 130V600Z" fill="#33465c" stroke="#1c2430" strokeWidth="8" /><rect x="84" y="242" width="952" height="212" rx="14" fill="#1f2c3b" /><rect x="70" y="440" width="980" height="22" rx="6" fill="#8fa3b8" stroke="#1c2430" strokeWidth="4" />
    <path d="M200 90V50Q200 24 226 24H508V50M920 90V50Q920 24 894 24H612V50" stroke="#8fa3b8" strokeWidth="18" fill="none" /><rect x="460" y="36" width="200" height="74" rx="16" fill="#46566b" stroke="#1c2430" strokeWidth="6" />
    <rect x="110" y="492" width="900" height="44" rx="8" fill="#26364a" />{range(14).map(i => <rect key={i} x={132 + i * 62} y="506" width="38" height="8" rx="4" fill="#46566b" />)}
  </>,
  // the road out of the village
  poly: () => <>
    <path d="M0 540V474H1200V540Z" fill="#c79a62" /><path d="M0 474H1200V486H0Z" fill="#dcb47c" />
    {range(6).map(i => <rect key={i} x={6 + i * 235} y="166" width="20" height="312" rx="4" fill="#8a5a34" stroke="#4e3218" strokeWidth="4" />)}
    {range(9).map(i => <path key={i} d={`M${60 + i * 130} 476q-4 -26 -14 -38m14 38q0 -30 6 -46m-6 46q6 -20 16 -28`} stroke="#8f8a3f" strokeWidth="5" fill="none" strokeLinecap="round" />)}
  </>,
  // the hill of who speaks, and the road the buses stop on
  contour: () => <>
    <path d="M-130 600Q-60 560 -24 470Q20 350 120 344Q210 346 256 430L330 600Z" fill="#b5764a" /><path d="M-96 600Q-30 560 2 480Q40 370 120 364Q196 370 232 444L296 600Z" fill="#c98a5e" />
    <path d="M250 600L300 486H1200L1290 600Z" fill="#7d5a4a" /><path d="M300 486H1200L1206 494H297Z" fill="#a67a60" />{range(8).map(i => <path key={i} d={`M${350 + i * 110} 543h56`} stroke="#d9b08a" strokeWidth="5" />)}
    <path d="M424 600V300" stroke="#3b3230" strokeWidth="9" /><rect x="392" y="262" width="64" height="48" rx="8" fill="#2f8a7f" stroke={INK} strokeWidth="5" /><path d="M404 276h40v18h-40zM410 298v4M438 298v4" stroke="#fff6e2" strokeWidth="5" fill="none" strokeLinejoin="round" strokeLinecap="round" />
  </>,
  // the river's far side, and the bank she stands on
  tuning: () => <>
    <path d="M0 316V268H1300V316Z" fill="#7f8f58" />{range(12).map(i => <ellipse key={i} cx={40 + i * 112} cy={268 - (i % 3) * 8} rx={64 + (i % 4) * 9} ry={38 + (i % 3) * 10} fill={i % 2 ? "#6c7f4b" : "#5f7345"} />)}
    <path d="M0 580V452H1300V580Z" fill="#a98a5c" /><path d="M0 452H1300V464H0Z" fill="#c4a573" />
    <path d="M300 580V528M1000 580V528" stroke="#5c4030" strokeWidth="16" />
  </>,
  // the house of this side of the canal
  interval: () => <>
    <rect x="14" y="40" width="226" height="560" fill="#d98e6b" /><rect x="4" y="28" width="246" height="18" fill="#f4e4c3" /><rect x="14" y="290" width="226" height="10" fill="#f4e4c3" />
    <path d="M56 262V150q0 -52 52 -66q52 14 52 66V262Z" fill="#3d3342" stroke="#f4e4c3" strokeWidth="8" />
    {[36, 192].map(x => <path key={x} d={`M${x} 214v-62q0 -24 14 -32q14 8 14 32v62z`} fill="#3d3342" stroke="#f4e4c3" strokeWidth="5" />)}
    <rect x="1140" y="452" width="140" height="148" fill="#b7a98d" /><rect x="1134" y="444" width="152" height="16" rx="3" fill="#e6dcc4" /><rect x="1160" y="170" width="116" height="274" fill="#d9b26b" /><rect x="1150" y="158" width="136" height="16" fill="#f4e4c3" />
    {[1182, 1226].map(x => <path key={x} d={`M${x} 290v-60q0 -24 14 -32q14 8 14 32v60z`} fill="#3d3342" stroke="#f4e4c3" strokeWidth="5" />)}<path d="M1196 444V384q22 -30 44 0V444Z" fill="#3d3342" />
  </>,
  // the frozen lake, and the hills behind it
  dynamics: () => <>
    <path d="M-150 600Q60 486 260 484T640 462T1000 458T1400 600Z" fill="#cfdce6" /><path d="M-210 600Q60 528 340 526T900 522T1460 600Z" fill="#e6eef4" /><path d="M-240 600Q60 564 480 566T1000 564T1490 600Z" fill="#f4f8fb" />
    {[[1196, 486, 1], [374, 486, 0.72], [1130, 470, 0.66]].map(([x, y, k]) => <path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M0 -90L34 -34H18L44 8H8V26H-8V8H-44L-18 -34H-34Z" fill="#6f8ba0" />)}
  </>,
  // the way out to the threshing floor
  meter: () => <>
    <path d="M-190 560Q-80 462 60 456Q320 446 575 452T1090 456Q1230 462 1340 560Z" fill="#d8ccae" /><path d="M-130 560Q-60 526 60 522Q320 512 620 518T1090 522Q1200 526 1280 560Z" fill="#c4b58f" />
    {range(18).map(i => <ellipse key={i} cx={30 + i * 65} cy={532 + (i * 7 % 3) * 7} rx={9 + i % 3 * 4} ry="4" fill="#a99b7c" />)}
  </>,
  // the ground the stair and the stones stand on
  scale: () => <>
    <path d="M824 640V196H812V178H1176V640Z" fill="#c9a468" /><path d="M836 178V60H1160V178Z" fill="#d6b57c" />
    <path d="M824 60v-18h26v-16h26v16h26v18h26v-18h26v-16h26v16h26v18h26v-18h26v-16h26v16h26v18h26v-18h10v18Z" fill="#d6b57c" />
    <rect x="796" y="192" width="380" height="16" fill="#8a6234" />
    {[960, 1060].map(x => <g key={x}><rect x={x - 32} y="84" width="64" height="76" rx="6" fill="#7a5228" />{range(3).map(i => <path key={i} d={`M${x - 28 + i * 20} 90l16 16l-16 16l-0 0l16 16l-16 16`} stroke="#c9a468" strokeWidth="4" fill="none" />)}</g>)}
    {[250, 296, 342].map((y, r) => range(3).map(i => <rect key={`${r}-${i}`} x={870 + i * 104} y={y} width="70" height="20" rx="3" fill={r % 2 ? "#bd9658" : "#b88f52"} />))}
    <path d="M150 640V604H1176V640Z" fill="#b8935a" /><path d="M150 604H1176V614H150Z" fill="#dcbf86" />
    <path d="M836 640V452q0 -10 10 -10H1164q10 0 10 10V640Z" fill="#8a6234" />
  </>,
  // the temple's yard: steps up to the gate, an umbrella on each side
  hocket: () => <>
    <path d="M330 580V552H870V580ZM380 552V534H820V552ZM410 534V512H790V534Z" fill="#a3654c" /><path d="M330 552H870V559H330ZM380 534H820V540H380ZM410 512H790V519H410Z" fill="#cf8d6d" />
    {[50, 1150].map(x => <g key={x}><path d={`M${x} 580V150`} stroke="#8a5226" strokeWidth="9" /><path d={`M${x - 78} 210Q${x} 90 ${x + 78} 210Z`} fill="#e9c46a" stroke="#a87a24" strokeWidth="4" /><path d={`M${x - 78} 210q0 20 6 30M${x - 39} 210q0 22 4 32M${x} 210v34M${x + 39} 210q0 22 -4 32M${x + 78} 210q0 20 -6 30`} stroke="#f7f2e6" strokeWidth="6" fill="none" /></g>)}
  </>,
}
export const LessonArt = memo(function LessonArt({ game }: { game: LessonId }) {
  const { w, h } = LESSONS[game].size
  return <svg aria-hidden="true" viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 size-full overflow-visible">{STILLS[game]()}</svg>
})

const THUMBS: Record<LessonId, ReactNode> = {
  clave: <><circle cx="30" cy="30" r="24" fill="#8b2f42" />{range(16).map(k => { const a = k / 16 * Math.PI * 2 - Math.PI / 2, on = [0, 3, 6, 10, 12].includes(k); return <circle key={k} cx={30 + Math.cos(a) * 20} cy={30 + Math.sin(a) * 20} r={on ? 3.6 : 2} fill={on ? "#ffd24a" : "#d9a08a"} /> })}</>,
  chords: <>{range(5).map(i => <g key={i}><rect x={3 + i * 11} y={34 - i * 7} width="10" height={24 + i * 7} fill={i % 2 ? "#7d5160" : "#9a4b3c"} /><rect x={5 + i * 11} y={38 - i * 7} width="6" height="8" fill={i % 2 ? "#2a2236" : "#ffdf8c"} /></g>)}</>,
  staff: <>{[14, 22, 30, 38, 46].map(y => <path key={y} d={`M4 ${y}h52`} stroke="#dfe5da" strokeWidth="2" />)}<circle cx="18" cy="38" r="7" fill="#fff" /><circle cx="26" cy="36" r="4" fill="#3b3230" /><circle cx="40" cy="22" r="7" fill="#fff" /><circle cx="48" cy="20" r="4" fill="#3b3230" /></>,
  blues: <>{[1, 1, 4, 1, 5, 1].map((c, i) => <rect key={i} x={4 + (i % 3) * 18} y={10 + Math.floor(i / 3) * 21} width="16" height="18" rx="3" fill={c === 1 ? "#2f7fb0" : c === 4 ? "#d9962c" : "#c9423a"} />)}</>,
  timbre: <>{["#e8574b", "#f2b632", "#2f9e77"].map((c, i) => <g key={c}><rect x={5 + i * 18} y="18" width="14" height="32" rx="4" fill="#d8ecf0" /><rect x={5 + i * 18} y="30" width="14" height="20" rx="4" fill={c} /><rect x={6 + i * 18} y={i === 1 ? 6 : 12} width="12" height="5" rx="2" fill="#8a5a34" /></g>)}</>,
  poly: <>{[[16, "#d8433b", 2], [44, "#2f8fb0", 3]].map(([x, c, n]) => <g key={x}><circle cx={x} cy="34" r="12" fill="none" stroke="#a4662f" strokeWidth="4" />{range(n as number).map(k => { const a = k / (n as number) * Math.PI * 2 - Math.PI / 2; return <circle key={k} cx={(x as number) + Math.cos(a) * 12} cy={34 + Math.sin(a) * 12} r="4" fill={c as string} /> })}</g>)}</>,
  contour: <><path d="M4 46V20q0 -5 5 -5H44l8 16V46Z" fill="#f2b632" stroke={INK} strokeWidth="2.5" /><rect x="8" y="19" width="32" height="17" rx="2" fill="#fffaf0" /><path d="M12 32L20 23L28 29L36 22" stroke="#2b2a33" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx="16" cy="47" r="5" fill={INK} /><circle cx="42" cy="47" r="5" fill={INK} /></>,
  tuning: <><path d="M4 22q6.5 -14 13 0t13 0t13 0t13 0" stroke="#79b3b8" strokeWidth="4" fill="none" /><path d="M4 42h52" stroke="#a6d2d2" strokeWidth="4" /></>,
  interval: <><path d="M4 44h52v12H4z" fill="#2f7f86" />{range(4).map(i => <rect key={i} x={5 + i * 11} y={36 - i * 4} width="9" height="8" rx="2" fill="#f6ead0" />)}<path d="M50 44V22" stroke="#c9a07c" strokeWidth="8" /><circle cx="50" cy="14" r="4" fill="#ffd24a" /></>,
  dynamics: <><path d="M4 50Q22 48 30 32T56 10" stroke="#ffffff" strokeWidth="2.5" strokeDasharray="3 4" fill="none" />{[[14, 47], [30, 32], [46, 15]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#ff9d3b" />)}</>,
  meter: <>{[[10, 8], [36, 6], [52, 6]].map(([x, r]) => <ellipse key={x} cx={x} cy="44" rx={r} ry="4" fill={r > 6 ? "#e2a336" : "#2f8fb0"} />)}<path d="M10 38Q23 2 36 38Q44 18 52 38" stroke="#fff6e2" strokeWidth="2.5" strokeDasharray="3 3" fill="none" /></>,
  scale: <>{[[0, 8], [1, 13], [2, 28], [3, 33], [4, 42]].map(([i, h]) => <rect key={i} x={5 + i * 10} y={52 - h} width="10" height={h} fill="#d9c08c" stroke="#6b4f2a" strokeWidth="1.5" />)}</>,
  hocket: <><path d="M4 46h20v8H4z" fill="#d8433b" /><path d="M36 46h20v8H36z" fill="#2f8fb0" /><path d="M14 42Q30 2 46 42" stroke="#ffd98a" strokeWidth="2.5" strokeDasharray="3 4" fill="none" /><circle cx="30" cy="21" r="5" fill="#ffd24a" /></>,
}
/** The palette's card of a game. */
export const LessonThumb = ({ game }: { game: LessonId }) => <svg aria-hidden="true" viewBox="0 0 60 60" className="h-9 w-9">{THUMBS[game]}</svg>
