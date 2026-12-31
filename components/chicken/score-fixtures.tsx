// The drawings of the instruments of the performers (lib/score/fixtures.ts), in the chickens' own units, the ground at
// the bottom. Every pipe has a lit copy over it (`data-pipe`), shown while its note sounds.
import { FIXTURES } from "@/lib/score/fixtures"

// the organ's front: the pipes from the lowest (the longest, by the player) to the highest
export const ORGAN_PIPES = 13
const { w: W, h: H } = FIXTURES.organ
const PIPES = Array.from({ length: ORGAN_PIPES }, (_, i) => ({ x: 105.5 + i * 7.1, top: 24 + 48 * (i / (ORGAN_PIPES - 1)) ** 0.8 }))
const FOOT = 112

const pipe = (x: number, top: number, metal: string) => (
  <>
    <path d={`M${x - 2.9} ${top + 1.5} Q${x} ${top - 1} ${x + 2.9} ${top + 1.5} V${FOOT - 9} L${x + 0.9} ${FOOT} H${x - 0.9} L${x - 2.9} ${FOOT - 9} Z`} fill={metal} stroke="#3d2a18" strokeWidth="0.7" />
    <path d={`M${x - 1.9} ${FOOT - 12} Q${x} ${FOOT - 16} ${x + 1.9} ${FOOT - 12} Z`} fill="#2b1d10" />
  </>
)

function Bench() {
  return (
    <>
      <path d={`M10 ${H} L14 ${H - 38} M54 ${H} L50 ${H - 38}`} stroke="#4a2d16" strokeWidth="5" strokeLinecap="square" />
      <path d={`M13 ${H - 16} H51`} stroke="#4a2d16" strokeWidth="3" />
      <rect x="4" y={H - 42} width="56" height="7" rx="2" fill="url(#score-organ-wood)" stroke="#3d2412" strokeWidth="1" />
    </>
  )
}

export function OrganArt() {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="score-organ-wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8a5a33" /><stop offset="1" stopColor="#5d3a1e" /></linearGradient>
        <linearGradient id="score-organ-metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#7d868d" /><stop offset="0.4" stopColor="#c9d0d4" /><stop offset="1" stopColor="#7a8289" /></linearGradient>
        <linearGradient id="score-organ-lit" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#d9a93c" /><stop offset="0.4" stopColor="#fff2c2" /><stop offset="1" stopColor="#d39a2c" /></linearGradient>
      </defs>
      <Bench />
      {/* the back of the case, dark, behind the pipes */}
      <path d={`M99 118 V22 Q100 14 108 16 L196 62 Q202 65 202 72 V118 Z`} fill="#2c1b0e" />
      {PIPES.map((p, i) => <g key={i}>{pipe(p.x, p.top, "url(#score-organ-metal)")}<g data-pipe={i} style={{ opacity: 0, transition: "opacity 140ms" }}>{pipe(p.x, p.top, "url(#score-organ-lit)")}</g></g>)}
      {/* the crown and the posts */}
      <path d="M96 26 Q95 10 109 13 L198 58 Q206 62 205 70 L200 70 Q199 65 194 63 L108 20 Q102 18 101 26 Z" fill="url(#score-organ-wood)" stroke="#3d2412" strokeWidth="1" />
      <rect x="96" y="22" width="5.5" height="98" fill="#7a4d2a" stroke="#3d2412" strokeWidth="0.8" />
      <rect x="199" y="66" width="5.5" height="54" fill="#7a4d2a" stroke="#3d2412" strokeWidth="0.8" />
      {/* the cabinet */}
      <rect x="97" y="112" width="107" height={H - 112} rx="2" fill="url(#score-organ-wood)" stroke="#3d2412" strokeWidth="1.2" />
      <rect x="93" y={H - 7} width="113" height="7" rx="1.5" fill="#4a2d16" />
      <rect x="94" y="109" width="112" height="6" rx="1.5" fill="#94643a" stroke="#3d2412" strokeWidth="0.8" />
      {[108, 156].map(x => <rect key={x} x={x} y="142" width="38" height="38" rx="2" fill="#6b4425" stroke="#40270f" strokeWidth="1.2" />)}
      {/* the keyboard, out towards the player, and the stops over it */}
      <path d="M99 140 L84 134 V127 H99 Z" fill="#6b4425" stroke="#3d2412" strokeWidth="1" />
      <rect x="80" y="124" width="21" height="4" rx="1" fill="#f3ead6" stroke="#3d2412" strokeWidth="0.8" />
      <rect x="90" y="121.6" width="11" height="3" rx="0.8" fill="#1d1712" />
      {[0, 1, 2].map(i => <g key={i}><rect x={108 + i * 11} y="126" width="5" height="3" fill="#3d2412" /><circle cx={110.5 + i * 11} cy="127.5" r="3.4" fill="#e9dcc0" stroke="#3d2412" strokeWidth="0.8" /></g>)}
    </svg>
  )
}

export function PianoArt() {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <Bench />
      <g stroke="#0c0b11" strokeWidth="1.2" strokeLinejoin="round">
        <path d="M103 136h13l-4 55h-7z M182 136h13l-3 55h-7z" fill="#211d24" />
        <path d="M143 135h6v36h-6z" fill="#735033" />
        <path d="M137 172h15v4h-19z" fill="#d8a550" />
        <path d="M99 114V78l5 1v35z" fill="#c29246" />
        <path d="M94 70l110 37v5L94 75z" fill="#3c343b" />
        <path d="M93 107h107q6 0 6 6v21q0 6-11 6h-94l-9-4z" fill="#211e27" />
        <path d="M93 124l-12 3v6l12 3h10v-12z" fill="#211e27" />
        <path d="M108 191h5v5h-9v-5z M184 191h9v5h-9z" fill="#cb9842" />
      </g>
      <path d="M95 111h108 M103 135h100" stroke="#c4974a" strokeWidth="1.2" />
      <path d="M111 114h79l-13 18h-79z" fill="#393340" />
      <path d="M113 114h13l-13 18h-13z" fill="#514958" />
      <rect x="80" y="124" width="21" height="5" rx="1" fill="#fff6e3" />
      <path d="M85 124v3m4-3v3m5-3v3m4-3v3" stroke="#15121b" strokeWidth="2" />
      {PIPES.map((_, i) => <rect key={i} data-pipe={i} x={80 + i * 1.5} y="123" width="3" height="6" fill="#ffc041" opacity="0" />)}
    </svg>
  )
}
