// What stands still in each Jogo musical (lib/pigchicken/lessons/): the place it is played in. What moves, lights or
// breaks is on the canvas, over it: components/pigchicken/lessons/*-draw.ts.
import { memo, type ReactNode } from "react"
import { LESSONS } from "@/lib/pigchicken/lessons"
import { lanternAt } from "@/lib/pigchicken/lessons/dynamics"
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
  // the corner: a brick building with its five windows, a lamp post
  chords: () => <>
    <rect x="96" y="0" width="918" height="640" fill="#a14f3c" />
    {range(20).map(r => <path key={r} d={`M96 ${r * 32}H1014M${120 + (r % 2) * 40} ${r * 32}v32m160 -32v32m160 -32v32m160 -32v32m160 -32v32m160 -32v32`} stroke="#8a3f30" strokeWidth="3" fill="none" />)}
    <rect x="76" y="-16" width="958" height="22" fill="#e2c9a2" /><rect x="90" y="6" width="930" height="8" fill="#b9986c" />
    <rect x="96" y="214" width="918" height="14" fill="#e2c9a2" />
    <path d="M150 300H950L980 250H120Z" fill="#2f7f80" />{range(8).map(i => <path key={i} d={`M${150 + i * 107} 300l${-30 + i * 8.5} -50h52l${28 - i * 8.5} 50z`} fill="#f4e4c3" />)}
    <rect x="150" y="300" width="800" height="170" fill="#59303a" /><rect x="180" y="318" width="250" height="152" fill="#e9b96a" /><rect x="670" y="318" width="250" height="152" fill="#e9b96a" />
    <rect x="490" y="318" width="120" height="152" fill="#3b2026" /><circle cx="594" cy="398" r="5" fill="#e2c9a2" />
    <path d="M60 640V210q0 -40 -34 -40" stroke="#26303a" strokeWidth="10" fill="none" /><circle cx="24" cy="188" r="19" fill="#ffe6a3" stroke="#26303a" strokeWidth="5" />
    <rect x="80" y="462" width="940" height="178" rx="10" fill="#3b3438" />
  </>,
  // the field: grass, and the beam the bells hang from
  staff: () => <>
    <path d="M0 600Q40 424 300 408T640 398T960 412Q1170 420 1200 600Z" fill="#8ba35d" /><path d="M0 600Q60 452 420 446T860 440Q1150 446 1200 600Z" fill="#76904d" />
    {range(26).map(i => <path key={i} d={`M${20 + i * 46} 598q-3 -14 -9 -20m9 20q0 -16 3 -24m-3 24q4 -12 11 -17`} stroke="#5d7739" strokeWidth="4" fill="none" strokeLinecap="round" />)}
    <path d="M176 600V424M1020 600V424" stroke="#6b4a1e" strokeWidth="18" /><rect x="156" y="426" width="884" height="17" rx="6" fill="#a9743f" stroke="#6b4a1e" strokeWidth="4" />
  </>,
  // the station: the board's frame and its legs
  blues: () => <>
    <path d="M150 640V20M1150 640V20" stroke="#2c2622" strokeWidth="16" /><rect x="104" y="12" width="1092" height="108" rx="14" fill="#2c2622" /><rect x="114" y="22" width="1072" height="88" rx="9" fill="#17120f" />
    <path d="M60 640V486H1240V640Z" fill="#6f655c" /><path d="M60 486H1240V498H60Z" fill="#8d8276" />
    <path d="M60 486L96 246H1204L1240 486Z" fill="#8b7d6b" /><path d="M94 246H1206L1207 256H92Z" fill="#a39480" />
  </>,
  // the machine: its cabinet, its shelf and its pipes
  timbre: () => <>
    <path d="M60 600V160Q60 120 100 120H1020Q1060 120 1060 160V600Z" fill="#33465c" stroke="#1c2430" strokeWidth="8" /><rect x="84" y="292" width="952" height="222" rx="14" fill="#1f2c3b" /><rect x="70" y="496" width="980" height="22" rx="6" fill="#8fa3b8" stroke="#1c2430" strokeWidth="5" />
    <path d="M200 120V70Q200 44 226 44H508V70M920 120V70Q920 44 894 44H612V70" stroke="#8fa3b8" strokeWidth="18" fill="none" /><rect x="460" y="66" width="200" height="88" rx="16" fill="#46566b" stroke="#1c2430" strokeWidth="6" />
    <rect x="110" y="536" width="900" height="44" rx="8" fill="#26364a" />{range(14).map(i => <rect key={i} x={132 + i * 62} y="550" width="38" height="8" rx="4" fill="#46566b" />)}
  </>,
  // the road out of the village
  poly: () => <>
    <path d="M0 540V474H1200V540Z" fill="#c79a62" /><path d="M0 474H1200V486H0Z" fill="#dcb47c" />
    {range(6).map(i => <rect key={i} x={6 + i * 235} y="166" width="20" height="312" rx="4" fill="#8a5a34" stroke="#4e3218" strokeWidth="4" />)}
    {range(9).map(i => <path key={i} d={`M${60 + i * 130} 476q-4 -26 -14 -38m14 38q0 -30 6 -46m-6 46q6 -20 16 -28`} stroke="#8f8a3f" strokeWidth="5" fill="none" strokeLinecap="round" />)}
  </>,
  // the radio house, and the hill of who speaks
  contour: () => <>
    <path d="M0 600V360Q60 320 130 330Q200 340 236 420L300 600Z" fill="#b5764a" /><path d="M0 600V380Q70 344 130 350Q184 360 214 430L270 600Z" fill="#c98a5e" />
    <rect x="910" y="470" width="236" height="130" fill="#f0dcb0" stroke={INK} strokeWidth="5" /><path d="M896 474L928 430H1130L1160 474Z" fill="#c94f3a" stroke={INK} strokeWidth="5" strokeLinejoin="round" /><rect x="940" y="510" width="62" height="90" fill="#2f7f80" stroke={INK} strokeWidth="5" /><rect x="1030" y="506" width="86" height="46" fill="#ffe6a3" stroke={INK} strokeWidth="5" />
    <path d="M300 592V390H850V592" stroke="#6b3f22" strokeWidth="14" fill="none" strokeLinejoin="round" /><path d="M395 390v14M575 390v-2M755 390v-16" stroke="#6b3f22" strokeWidth="8" />
  </>,
  // the river's far side, and the bank she stands on
  tuning: () => <>
    <path d="M0 316V268H1300V316Z" fill="#7f8f58" />{range(12).map(i => <ellipse key={i} cx={40 + i * 112} cy={268 - (i % 3) * 8} rx={64 + (i % 4) * 9} ry={38 + (i % 3) * 10} fill={i % 2 ? "#6c7f4b" : "#5f7345"} />)}
    <path d="M0 580V452H1300V580Z" fill="#a98a5c" /><path d="M0 452H1300V464H0Z" fill="#c4a573" />
    <path d="M300 580V528M1000 580V528" stroke="#5c4030" strokeWidth="16" />
  </>,
  // two houses with the canal between them
  interval: () => {
    const house = (x: number, w: number, c: string, d: string) => <g key={x}>
      <rect x={x} y="40" width={w} height="560" fill={c} /><rect x={x - 8} y="30" width={w + 16} height="16" fill={d} /><rect x={x} y="360" width={w} height="12" fill={d} />
      {range(3).map(i => <g key={i}><path d={`M${x + w * (0.18 + i * 0.27)} 210v-60q0 -26 ${w * 0.05} -36q${w * 0.05} 10 ${w * 0.05} 36v60z`} fill="#3d3342" stroke={d} strokeWidth="5" /></g>)}
    </g>
    return <>
      <rect x="0" y="484" width="332" height="116" fill="#b7a98d" /><rect x="1064" y="484" width="136" height="116" fill="#b7a98d" />
      {house(20, 220, "#d98e6b", "#f4e4c3")}{house(1072, 128, "#d9b26b", "#f4e4c3")}
      <path d="M-20 484H342V500H-20ZM1054 484H1220V500H1054Z" fill="#d8ccb2" /><path d="M20 484V400H232V484" fill="#c57f5e" /><path d="M96 484V424q30 -34 60 0V484Z" fill="#3d3342" />
    </>
  },
  // the slope of the lanterns, over the clearing of the piano
  dynamics: () => <>
    <path d="M330 600Q470 470 640 390T980 210Q1090 128 1170 122Q1226 122 1238 260L1250 600Z" fill="#cfdce6" /><path d="M330 600Q480 486 660 410T1010 236Q1100 160 1160 156Q1206 160 1216 300L1236 600Z" fill="#e6eef4" /><path d="M0 600V572Q240 556 480 566T1250 566V600Z" fill="#f4f8fb" />
    {[[880, 470, 1], [1010, 400, 1.2], [1160, 360, 1.35], [760, 520, 0.8]].map(([x, y, k]) => <path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M0 -90L34 -34H18L44 8H8V26H-8V8H-44L-18 -34H-34Z" fill="#6f8ba0" />)}
    {range(5).map(k => { const p = lanternAt(k, 5); return <ellipse key={k} cx={p.x} cy={p.y + 46} rx="26" ry="7" fill="#f4f8fb" /> })}
  </>,
  // the threshing floor, round and of stone
  meter: () => <>
    <ellipse cx="550" cy="446" rx="462" ry="122" fill="#b9ab8d" /><ellipse cx="550" cy="440" rx="456" ry="118" fill="#d8ccae" /><ellipse cx="550" cy="440" rx="412" ry="98" fill="#c9bb9a" /><ellipse cx="550" cy="440" rx="284" ry="62" fill="#d8ccae" />
    {range(20).map(i => { const a = i / 20 * Math.PI * 2; return <path key={i} d={`M${550 + Math.cos(a) * 414} ${440 + Math.sin(a) * 99}L${550 + Math.cos(a) * 454} ${440 + Math.sin(a) * 117}`} stroke="#a99b7c" strokeWidth="4" /> })}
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
    <path d="M330 580V548H870V580ZM380 548V520H820V548ZM430 520V494H770V520Z" fill="#a3654c" /><path d="M330 548H870V555H330ZM380 520H820V527H380ZM430 494H770V501H430Z" fill="#cf8d6d" />
    {[70, 1130].map(x => <g key={x}><path d={`M${x} 580V150`} stroke="#8a5226" strokeWidth="9" /><path d={`M${x - 78} 210Q${x} 90 ${x + 78} 210Z`} fill="#e9c46a" stroke="#a87a24" strokeWidth="4" /><path d={`M${x - 78} 210q0 20 6 30M${x - 39} 210q0 22 4 32M${x} 210v34M${x + 39} 210q0 22 -4 32M${x + 78} 210q0 20 -6 30`} stroke="#f7f2e6" strokeWidth="6" fill="none" /></g>)}
    <path d="M225 17H975" stroke="#6a2f22" strokeWidth="6" transform="translate(0 17)" />
  </>,
}
export const LessonArt = memo(function LessonArt({ game }: { game: LessonId }) {
  const { w, h } = LESSONS[game].size
  return <svg aria-hidden="true" viewBox={`0 0 ${w} ${h}`} className="absolute inset-0 size-full overflow-visible">{STILLS[game]()}</svg>
})

const THUMBS: Record<LessonId, ReactNode> = {
  clave: <><circle cx="30" cy="30" r="24" fill="#8b2f42" />{range(16).map(k => { const a = k / 16 * Math.PI * 2 - Math.PI / 2, on = [0, 3, 6, 10, 12].includes(k); return <circle key={k} cx={30 + Math.cos(a) * 20} cy={30 + Math.sin(a) * 20} r={on ? 3.6 : 2} fill={on ? "#ffd24a" : "#d9a08a"} /> })}</>,
  chords: <><rect x="4" y="14" width="52" height="34" rx="3" fill="#f7f2e6" />{[14, 24, 34, 44].map(x => <path key={x} d={`M${x} 14v34`} stroke={INK} strokeWidth="1.5" />)}{[11, 21, 41].map(x => <rect key={x} x={x} y="14" width="7" height="20" fill={INK} />)}{[9, 29, 49].map(x => <circle key={x} cx={x} cy="41" r="4" fill="#ff8f6b" />)}</>,
  staff: <>{[14, 22, 30, 38, 46].map(y => <path key={y} d={`M4 ${y}h52`} stroke="#dfe5da" strokeWidth="2" />)}<circle cx="18" cy="38" r="7" fill="#fff" /><circle cx="26" cy="36" r="4" fill="#3b3230" /><circle cx="40" cy="22" r="7" fill="#fff" /><circle cx="48" cy="20" r="4" fill="#3b3230" /></>,
  blues: <>{[1, 1, 4, 1, 5, 1].map((c, i) => <rect key={i} x={4 + (i % 3) * 18} y={10 + Math.floor(i / 3) * 21} width="16" height="18" rx="3" fill={c === 1 ? "#2f7fb0" : c === 4 ? "#d9962c" : "#c9423a"} />)}</>,
  timbre: <>{["#e8574b", "#f2b632", "#2f9e77"].map((c, i) => <g key={c}><rect x={5 + i * 18} y="18" width="14" height="32" rx="4" fill="#d8ecf0" /><rect x={5 + i * 18} y="30" width="14" height="20" rx="4" fill={c} /><rect x={6 + i * 18} y="12" width="12" height="5" rx="2" fill="#8a5a34" /></g>)}</>,
  poly: <>{[[16, "#d8433b", 2], [44, "#2f8fb0", 3]].map(([x, c, n]) => <g key={x}><circle cx={x} cy="34" r="12" fill="none" stroke="#a4662f" strokeWidth="4" />{range(n as number).map(k => { const a = k / (n as number) * Math.PI * 2 - Math.PI / 2; return <circle key={k} cx={(x as number) + Math.cos(a) * 12} cy={34 + Math.sin(a) * 12} r="4" fill={c as string} /> })}</g>)}</>,
  contour: <><path d="M6 42L20 20L34 32L52 12" stroke="#ffd24a" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />{[[6, 42], [20, 20], [34, 32], [52, 12]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.5" fill="#fff6e2" />)}</>,
  tuning: <><path d="M4 22q6.5 -14 13 0t13 0t13 0t13 0" stroke="#79b3b8" strokeWidth="4" fill="none" /><path d="M4 42h52" stroke="#a6d2d2" strokeWidth="4" /></>,
  interval: <><path d="M4 40h52v14H4z" fill="#2f7f86" />{range(5).map(i => <rect key={i} x={6 + i * 10} y="28" width="8" height="9" rx="2" fill="#f6ead0" />)}<path d="M10 26Q30 4 50 26" stroke="#ffe08a" strokeWidth="3" fill="none" /></>,
  dynamics: <>{range(4).map(i => <path key={i} transform={`translate(${10 + i * 13} 48) scale(${0.45 + i * 0.32})`} d="M0 0C-9 0 -10 -9 0 -26C10 -9 9 0 0 0Z" fill="#ff9d3b" />)}</>,
  meter: <><path d="M6 40h22" stroke="#e2a336" strokeWidth="12" /><path d="M32 40h10M46 40h10" stroke="#2f8fb0" strokeWidth="12" /><circle cx="10" cy="20" r="6" fill="#ffd24a" /><circle cx="35" cy="20" r="4" fill="#ffd24a" /><circle cx="49" cy="20" r="4" fill="#ffd24a" /></>,
  scale: <>{[[0, 8], [1, 13], [2, 28], [3, 33], [4, 42]].map(([i, h]) => <rect key={i} x={5 + i * 10} y={52 - h} width="10" height={h} fill="#d9c08c" stroke="#6b4f2a" strokeWidth="1.5" />)}</>,
  hocket: <><path d="M26 54V8H20L14 24L8 40V54Z" fill="#b5654a" /><path d="M34 54V8H40L46 24L52 40V54Z" fill="#b5654a" />{[14, 28, 42].map((y, i) => <circle key={y} cx={i % 2 ? 44 : 18} cy={y + 6} r="3.4" fill={i % 2 ? "#2f8fb0" : "#ffd24a"} />)}</>,
}
/** The palette's card of a game. */
export const LessonThumb = ({ game }: { game: LessonId }) => <svg aria-hidden="true" viewBox="0 0 60 60" className="h-9 w-9">{THUMBS[game]}</svg>
