// What stands still in the Fábrica de mostarda (lib/pigchicken/factory.ts), cut open: its brick, the windows on the
// night, the iron that holds the belts, the empty pipes, and on the roof its name and its pig in neon. It is all grey and
// dim, so that the eye goes to what plays, which is on the canvas (components/pigchicken/draw/factory.ts). `FactoryGlow` is
// its light, drawn out of the hour's shade (patio-layout.tsx).
import { memo, useId } from "react"
import { useT } from "@/lib/i18n"
import { LitText, box, dot, many, poly, rnd, run } from "./art-kit"
import { BELT_THICK, FACTORY_BELTS, FACTORY_CABIN, FACTORY_CHUTE, FACTORY_FEED, FACTORY_LID, FACTORY_LIFT, FACTORY_MACHINES, FACTORY_SIZE, FACTORY_STEP, FACTORY_WHEEL, factoryPipe } from "@/lib/pigchicken/factory-building"

const { w: W, h: H } = FACTORY_SIZE, TOP = H - FACTORY_BELTS[2].high, WALL = 24, GATE = 250
const INK = "#3a3e45", IRON = "#7c838c", IRON_LIT = "#a6adb5"
// the roof: teeth of a saw, each with its glass to the north
const TEETH = 8, TOOTH = W / TEETH, EAVES = -14, RIDGE = -104
const tooth = (i: number) => ({ l: i * TOOTH, r: (i + 1) * TOOTH })
const PANES = Array.from({ length: TEETH }, (_, i) => { const { l } = tooth(i); return [[l + 14, RIDGE + 26], [l + 14, EAVES - 12], [l + 74, EAVES - 12], [l + 74, RIDGE + 42]] as const })
// the windows of each floor, between the machines
const WINDOWS = [
  ...[1090, 1770].map(x => ({ x, floor: 0 })), ...[1080, 1740].map(x => ({ x, floor: 1 })), ...[640, 2010].map(x => ({ x, floor: 2 })),
].map(({ x, floor }) => ({ x, t: H - FACTORY_BELTS[floor].high - 262, w: 200, h: 146 }))
const LAMPS = [[1090, 1], [1770, 1], [2420, 1], [1080, 2], [1740, 2], [560, 1], [560, 2]] as const
const SIGN = { x: W / 2, base: -118, size: 118 }
const PORK = { x: 812, y: -172, r: 104 }

/** The pig of the can, in lines of neon: the head and its ears, and the napkin at his neck. */
const PIG_LINES = [
  "M-58 -6 C-60 -46 -34 -66 2 -66 C40 -66 62 -40 60 -4 C58 34 34 54 0 54 C-34 54 -57 32 -58 -6 Z",
  "M-46 -44 C-62 -68 -82 -66 -92 -52 C-90 -32 -74 -20 -57 -18 M34 -58 C46 -80 68 -82 80 -70 C80 -52 72 -40 57 -32",
  "M6 2 C6 -10 20 -16 34 -14 C48 -12 54 -4 52 6 C50 18 38 22 26 20 C14 18 6 12 6 2 Z M22 -2 V8 M38 0 V10",
  "M-26 -22 q8 -10 16 0 M12 -28 q8 -10 16 0 M-12 28 Q6 42 26 30",
]
const NAPKIN = "M-44 46 Q0 74 46 42 L10 102 Z"

function Neon({ glow }: { glow?: boolean }) {
  const lines = (color: string, w: number, o = 1) => <g fill="none" stroke={color} strokeWidth={w} strokeOpacity={o} strokeLinecap="round" strokeLinejoin="round">{PIG_LINES.map((d, i) => <path key={i} d={d} />)}</g>
  const cloth = (color: string, w: number, o = 1) => <path d={NAPKIN} fill="none" stroke={color} strokeWidth={w} strokeOpacity={o} strokeLinejoin="round" />
  const ring = (color: string, w: number, o = 1) => <circle r={PORK.r} fill="none" stroke={color} strokeWidth={w} strokeOpacity={o} />
  return <g transform={`translate(${PORK.x} ${PORK.y})`}>
    {glow ? <>{ring("#f2b632", 34, 0.1)}{ring("#f2b632", 18, 0.18)}{ring("#ffd36b", 6)}{ring("#fff3cf", 2)}{lines("#ff5f7a", 26, 0.12)}{lines("#ff5f7a", 14, 0.22)}{lines("#ff8fa0", 6)}{lines("#ffe3e6", 2)}{cloth("#bfe6ff", 16, 0.18)}{cloth("#e9f7ff", 5)}</>
      : <><circle r={PORK.r + 13} fill={INK} /><circle r={PORK.r + 9} fill="#54474f" />{ring("#c79a45", 7)}{lines("#c9687a", 7)}{cloth("#b9c9d3", 6)}</>}
  </g>
}

export const FactoryArt = memo(function FactoryArt() {
  const t = useT(), id = useId().replace(/:/g, ""), u = (name: string) => `url(#${id}${name})`, name = t("Fábrica de mostarda")
  const grad = (n: string, stops: readonly string[], across = false) => <linearGradient id={id + n} x1="0" y1="0" x2={across ? 1 : 0} y2={across ? 0 : 1}>{stops.map((c, i) => <stop key={i} offset={i / (stops.length - 1)} stopColor={c} />)}</linearGradient>
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full overflow-visible">
      <defs>
        {grad("wall", ["#a7a3ae", "#97939f", "#88848f"])}{grad("brick", ["#bb6a52", "#a4573f", "#8a4635"])}{grad("roof", ["#7b7f89", "#5c606a"])}{grad("dusk", ["#8794b8", "#a9a6b4", "#c4ae9a"])}{grad("steel", ["#8f97a0", IRON, "#5e656e"], true)}{grad("beam", [IRON_LIT, IRON, "#565d66"])}
        <pattern id={`${id}inner`} width="64" height="40" patternUnits="userSpaceOnUse"><path d="M0 1H64M0 21H64M16 1V21M48 21V41" stroke="#7f7b87" strokeWidth="2" opacity=".55" fill="none" /></pattern>
        <pattern id={`${id}outer`} width="48" height="24" patternUnits="userSpaceOnUse"><path d="M0 1H48M0 13H48M12 1V13M36 13V25" stroke="#d99a80" strokeWidth="1.8" opacity=".6" fill="none" /></pattern>
      </defs>

      {/* the roof, two chimneys behind it, and the sign on its scaffold */}
      {[2360, 2520].map((x, i) => <g key={x}><path d={poly([[x - 34, EAVES], [x - 27, -262 + i * 44], [x + 27, -262 + i * 44], [x + 34, EAVES]])} fill={u("brick")} /><path d={poly([[x - 34, EAVES], [x - 27, -262 + i * 44], [x + 27, -262 + i * 44], [x + 34, EAVES]])} fill={u("outer")} /><path d={box(x - 35, -276 + i * 44, x + 35, -256 + i * 44)} fill="#8a4635" /><path d={box(x - 31, -228 + i * 44, x + 31, -220 + i * 44)} fill="#d9cdbd" /></g>)}
      <path d={many(TEETH, i => { const { l, r } = tooth(i); return poly([[l, 0], [l, RIDGE], [r, EAVES], [r, 0]]) })} fill={u("roof")} />
      <path d={many(TEETH, i => { const { l, r } = tooth(i); return run([[l + 4, RIDGE], [r, EAVES]]) })} stroke={IRON_LIT} strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d={PANES.map(p => poly(p)).join(" ")} fill="#e9c98a" /><path d={PANES.map(([[l, t], , [r, b]]) => `M${l + 30} ${t + 6}V${b} M${l} ${(t + b) / 2 + 6}H${r}`).join(" ")} stroke={INK} strokeWidth="4" />
      <path d={`${many(9, i => `M${SIGN.x - 480 + i * 120} ${SIGN.base + 6}V-20`)} M${SIGN.x - 500} ${SIGN.base + 8}H${SIGN.x + 500} M${SIGN.x - 500} ${SIGN.base + 40}H${SIGN.x + 500} ${many(8, i => `M${SIGN.x - 480 + i * 120} ${SIGN.base + 8}L${SIGN.x - 360 + i * 120} -34`)}`} stroke={INK} strokeWidth="6" fill="none" />
      <path d={`M${PORK.x - 60} ${PORK.y + 90}V-20 M${PORK.x + 60} ${PORK.y + 90}V-20 M${PORK.x - 60} ${PORK.y + 120}L${PORK.x + 60} -26`} stroke={INK} strokeWidth="9" fill="none" />
      <path d={box(SIGN.x - 330, -92, SIGN.x + 330, -14)} fill={INK} /><path d={box(SIGN.x - 324, -86, SIGN.x + 324, -20)} fill="#5a4a3c" />
      <Neon />
      <LitText x={SIGN.x} y={SIGN.base} size={SIGN.size} width={960} color="#d9a441" glow="#8a5a1c">SENFFABRIK</LitText>

      {/* the wall inside, with a brick of another colour here and there */}
      <rect width={W} height={H} fill={u("wall")} /><rect width={W} height={H} fill={u("inner")} />
      <path d={many(120, i => { const row = Math.floor(rnd(i, 1) * 56), x = Math.floor(rnd(i, 2) * 45) * 64 + (row % 2 ? 48 : 16); return box(x + 2, row * 20 + 2, x + 62, row * 20 + 20) })} fill="#7d7986" opacity=".34" />
      <path d={many(90, i => { const row = Math.floor(rnd(i, 5) * 56), x = Math.floor(rnd(i, 6) * 45) * 64 + (row % 2 ? 48 : 16); return box(x + 2, row * 20 + 2, x + 62, row * 20 + 20) })} fill="#c0bbc4" opacity=".28" />
      {/* the windows: the evening outside */}
      {WINDOWS.map(({ x, t, w, h }) => <g key={`${x}-${t}`}>
        <path d={box(x - w / 2 - 12, t - 12, x + w / 2 + 12, t + h + 12)} fill="#6d6974" /><path d={box(x - w / 2, t, x + w / 2, t + h)} fill={u("dusk")} opacity=".8" />
        <path d={`${many(4, i => `M${x - w / 2 + (i + 1) * w / 5} ${t}V${t + h}`)} ${many(2, i => `M${x - w / 2} ${t + (i + 1) * h / 3}H${x + w / 2}`)}`} stroke="#5d5964" strokeWidth="5" /><path d={box(x - w / 2 - 18, t + h + 10, x + w / 2 + 18, t + h + 20)} fill="#b9b4bd" />
      </g>)}
      {/* the shaft of the lift */}
      <path d={box(FACTORY_LIFT.l - 14, H - FACTORY_LIFT.top - 72, FACTORY_LIFT.r + 14, H)} fill="#77737e" /><path d={many(6, i => { const y = H - 40 - i * 82; return `M${FACTORY_LIFT.l - 6} ${y}L${FACTORY_LIFT.r + 6} ${y - 82}` })} stroke="#8a8691" strokeWidth="6" />
      <path d={`${box(FACTORY_LIFT.l - 16, H - FACTORY_LIFT.top - 74, FACTORY_LIFT.l - 4, H)} ${box(FACTORY_LIFT.r + 4, H - FACTORY_LIFT.top - 74, FACTORY_LIFT.r + 16, H)}`} fill={u("steel")} /><path d={box(FACTORY_LIFT.l - 22, H - FACTORY_LIFT.top - 88, FACTORY_LIFT.r + 22, H - FACTORY_LIFT.top - 66)} fill={u("beam")} />
      <path d={`${dot(FACTORY_LIFT.l + 24, H - FACTORY_LIFT.top - 50, 15)} ${dot(FACTORY_LIFT.r - 24, H - FACTORY_LIFT.top - 50, 15)}`} fill={INK} />

      {/* the pipes to the wheel that moves Pig's belt, empty, with their rings */}
      {FACTORY_MACHINES.map((m, i) => { const p = factoryPipe(i).map(([x, high]) => [x, H - high] as const); return <g key={m.id} fill="none" strokeLinejoin="round"><path d={run(p)} stroke="#4b5058" strokeWidth="13" /><path d={run(p)} stroke="#8b929a" strokeWidth="9" /></g> })}
      <path d={[330, 560].map(h => box(1164, H - h - 8, 1250, H - h + 8)).join(" ")} fill={u("beam")} />
      <circle cx={FACTORY_WHEEL.x} cy={H - FACTORY_WHEEL.high} r={FACTORY_WHEEL.r + 16} fill="#7d7985" />
      {/* what the belts stand on: a beam along each, and its legs */}
      {FACTORY_BELTS.map((b, i) => <g key={i}>
        <path d={box(b.l + 14, H - b.high + BELT_THICK, b.r - 14, H - b.high + BELT_THICK + (i ? 13 : 9))} fill={u("beam")} />
        {i ? <path d={many(8, k => { const x = b.l + 50 + k * (b.r - b.l - 100) / 7, y = H - b.high + BELT_THICK + 12; return poly([[x - 9, y], [x + 9, y], [x + 5, y + 36], [x - 5, y + 36]]) })} fill={INK} />
          : <path d={many(9, k => { const x = b.l + 40 + k * (b.r - b.l - 80) / 8; return `${box(x - 8, H - b.high + BELT_THICK + 8, x + 8, H - 6)} ${box(x - 18, H - 8, x + 18, H)}` })} fill={u("beam")} />}
      </g>)}
      <path d={box(FACTORY_STEP.l, H - FACTORY_STEP.high, FACTORY_STEP.r, H)} fill={u("beam")} /><path d={many(4, i => box(FACTORY_STEP.l + 10 + i * 30, H - FACTORY_STEP.high + 14, FACTORY_STEP.l + 28 + i * 30, H - 8))} fill="#565d66" /><path d={box(FACTORY_STEP.l - 4, H - FACTORY_STEP.high, FACTORY_STEP.r + 4, H - FACTORY_STEP.high + 7)} fill={IRON_LIT} />

      {/* the posts of the press, the hopper before it and the chute after it, out through the wall */}
      <path d={`M${FACTORY_LID - 106} ${TOP}v-346h212v346h-24v-318h-164v318z`} fill={INK} /><path d={`M${FACTORY_LID - 102} ${TOP}v-342h204v342h-16v-318h-172v318z`} fill={u("steel")} /><path d={many(5, i => `${dot(FACTORY_LID - 94, TOP - 30 - i * 66, 3.4)} ${dot(FACTORY_LID + 94, TOP - 30 - i * 66, 3.4)}`)} fill={IRON_LIT} />
      <path d={poly([[FACTORY_FEED - 50, 20], [FACTORY_FEED + 74, 20], [FACTORY_FEED + 48, 84], [FACTORY_FEED - 46, 84]])} fill={INK} /><path d={poly([[FACTORY_FEED - 45, 24], [FACTORY_FEED + 68, 24], [FACTORY_FEED + 44, 80], [FACTORY_FEED - 42, 80]])} fill={u("steel")} />
      <path d={run([[FACTORY_CHUTE.l, H - FACTORY_CHUTE.high], [FACTORY_CHUTE.r, H - FACTORY_CHUTE.high + FACTORY_CHUTE.drop]])} stroke={INK} strokeWidth="18" /><path d={run([[FACTORY_CHUTE.l, H - FACTORY_CHUTE.high - 3], [FACTORY_CHUTE.r, H - FACTORY_CHUTE.high + FACTORY_CHUTE.drop - 3]])} stroke={IRON_LIT} strokeWidth="6" />
      <path d={[2560, 2720].map(x => { const y = H - FACTORY_CHUTE.high + (x - FACTORY_CHUTE.l) / (FACTORY_CHUTE.r - FACTORY_CHUTE.l) * FACTORY_CHUTE.drop + 8; return poly([[x - 6, y], [x + 6, y + 2], [x + 4, y + 46], [x - 4, y + 46]]) }).join(" ")} fill={INK} />
      {/* the cabin, dark behind its glass */}
      <path d={box(FACTORY_CABIN.x - 118, H - FACTORY_CABIN.high - 96, FACTORY_CABIN.x + 118, H - FACTORY_CABIN.high + 84)} fill={INK} /><path d={box(FACTORY_CABIN.x - 112, H - FACTORY_CABIN.high - 90, FACTORY_CABIN.x + 112, H - FACTORY_CABIN.high + 78)} fill={u("beam")} /><path d={box(FACTORY_CABIN.x - 100, H - FACTORY_CABIN.high - 78, FACTORY_CABIN.x + 100, H - FACTORY_CABIN.high + 68)} fill="#4f5a62" /><path d={`M${FACTORY_CABIN.x - 90} ${H - FACTORY_CABIN.high + 40}L${FACTORY_CABIN.x - 10} ${H - FACTORY_CABIN.high - 76} M${FACTORY_CABIN.x - 50} ${H - FACTORY_CABIN.high + 60}L${FACTORY_CABIN.x + 46} ${H - FACTORY_CABIN.high - 76}`} stroke="#8b98a0" strokeWidth="12" opacity=".35" />
      {/* the lamps that hang from each floor */}
      <path d={LAMPS.map(([x, f]) => `M${x} ${f === 2 ? 20 : H - FACTORY_BELTS[2].high + BELT_THICK}v${f === 2 ? 30 : 26}`).join(" ")} stroke={INK} strokeWidth="4" />
      <path d={LAMPS.map(([x, f]) => { const y = f === 2 ? 50 : H - FACTORY_BELTS[2].high + BELT_THICK + 26; return `M${x - 30} ${y + 22}Q${x - 26} ${y} ${x} ${y}T${x + 30} ${y + 22}Z` }).join(" ")} fill="#5f6b62" />

      {/* the brick of the outside, cut: a wall at each end over its gate, and the eaves */}
      <path d={`${box(0, 0, W, WALL)} ${box(0, 0, WALL, H - GATE)} ${box(W - WALL, 0, W, H - GATE)}`} fill={u("brick")} /><path d={`${box(0, 0, W, WALL)} ${box(0, 0, WALL, H - GATE)} ${box(W - WALL, 0, W, H - GATE)}`} fill={u("outer")} />
      <path d={`${box(-8, -6, W + 8, 5)} ${box(-6, H - GATE - 14, WALL + 4, H - GATE)} ${box(W - WALL - 4, H - GATE - 14, W + 6, H - GATE)}`} fill="#d9cdbd" />
      <path d={box(W - 46, H - FACTORY_CHUTE.high + FACTORY_CHUTE.drop - 84, W + 4, H - FACTORY_CHUTE.high + FACTORY_CHUTE.drop + 12)} fill={INK} />
      <path d={box(0, H - 5, W, H)} fill="#5f5b66" />
      <LitText x={SIGN.x} y={-38} size={44} color="#f3e4bd" glow={INK}>{name}</LitText>
    </svg>
  )
})

/** Its light: the glass of the roof, the lamps over the belts, the name and the pig. */
export const FactoryGlow = memo(function FactoryGlow() {
  const t = useT(), id = useId().replace(/:/g, "")
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 size-full overflow-visible">
      <defs><radialGradient id={`${id}pool`}><stop offset="0" stopColor="#ffd998" stopOpacity=".5" /><stop offset=".45" stopColor="#ffbf6b" stopOpacity=".17" /><stop offset="1" stopColor="#ffb257" stopOpacity="0" /></radialGradient></defs>
      <path d={PANES.filter(([[l]]) => Math.abs(l + 30 - SIGN.x) > 370).map(p => poly(p)).join(" ")} fill="#ffcf7d" opacity=".62" />
      {LAMPS.map(([x, f]) => { const y = f === 2 ? 74 : H - FACTORY_BELTS[2].high + BELT_THICK + 50; return <g key={`${x}-${f}`}><ellipse cx={x} cy={y + 70} rx="230" ry="190" fill={`url(#${id}pool)`} /><ellipse cx={x} cy={y} rx="22" ry="5" fill="#fff1c8" /></g> })}
      <Neon glow />
      <LitText x={SIGN.x} y={SIGN.base} size={SIGN.size} width={960} color="#ffe9a8" glow="#f2a51e" far>SENFFABRIK</LitText>
      <LitText x={SIGN.x} y={-38} size={44} color="#fff1cf" glow="#ff9f43">{t("Fábrica de mostarda")}</LitText>
    </svg>
  )
})
