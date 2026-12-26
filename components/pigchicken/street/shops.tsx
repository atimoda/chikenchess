// The shops at the foot of the houses of the style "Rua alemã": the board with the name in lit letters, the window and
// what each one sells, and the door of glass. Drawn in pixels with the ground at y = h.
import type { ReactNode } from "react"
import { mix } from "@/lib/pigchicken/sky"
import type { HouseParams } from "@/lib/pigchicken/houses"
import type { HouseShop } from "@/lib/pigchicken/town-front"
import { LitText, box, dot, many, n1, oval, poly, rnd } from "../art-kit"
import { inset, rectOf, tuft, type Front, type Ink, type Rect } from "./town-parts"

type Goods = { p: Rect; seed: number; neon: string }
const span = (p: Rect) => p.r - p.l, across = (p: Rect, count: number, one: (x: number, i: number) => string) => many(count, i => one(p.l + (i + 0.5) * span(p) / count, i))
/** As many of them as fit, one every `step` px. */
const fits = (p: Rect, step: number) => Math.max(1, Math.floor(span(p) / step))
const Lamps = ({ p, color = "#fff2c8", step = 58, drop = 22 }: { p: Rect; color?: string; step?: number; drop?: number }) => {
  const n = fits(p, step)
  return <><path d={across(p, n, x => `M${n1(x)} ${p.t} V${n1(p.t + drop - 7)}`)} stroke="#5a3a34" strokeWidth="1.6" /><path d={across(p, n, x => dot(x, p.t + drop, 15))} fill={color} opacity=".22" /><path d={across(p, n, x => `M${n1(x - 9)} ${n1(p.t + drop)} q0 -9 9 -9 q9 0 9 9 Z`)} fill="#7a3340" /><path d={across(p, n, x => box(x - 6, p.t + drop, x + 6, p.t + drop + 2.6))} fill={color} /></>
}

// ---------- what each one has in its window ----------
function Cafe({ p, seed }: Goods) {
  const n = fits(p, 74), y = p.b
  return <>
    {/* the shelves with cups, behind */}
    <path d={box(p.l, p.t + 40, p.r, p.t + 43) + box(p.l, p.t + 62, p.r, p.t + 65)} fill="#8a4d34" />
    <path d={across(p, fits(p, 15), (x, i) => rnd(seed + i, 1) < 0.72 ? box(x - 4, p.t + 33, x + 3, p.t + 40) + ` M${n1(x + 3)} ${p.t + 35} q4 1 0 4 Z` : "")} fill="#fff6e2" /><path d={across(p, fits(p, 17), (x, i) => rnd(seed + i, 2) < 0.7 ? `M${n1(x - 3)} ${p.t + 62} v-9 q0 -4 3 -5 q3 1 3 5 v9 Z` : "")} fill="#a8563e" />
    {/* the tables: a cake under its glass, cups that steam, and the chairs */}
    <path d={across(p, n, x => `M${n1(x - 34)} ${y} l3 -34 q1 -12 -3 -20 h4 q5 8 4 20 h9 v3 h-9 l1 31 h-3 l-1 -30 h-1 l-2 30 Z`)} fill="#54303a" />
    <path d={across(p, n, x => box(x - 22, y - 44, x + 26, y - 40) + box(x, y - 40, x + 4, y - 3) + box(x - 11, y - 3, x + 15, y))} fill="#3b2431" /><path d={across(p, n, x => `M${n1(x - 23)} ${y - 44} h50 l3 13 q-7 4 -13 0 q-7 4 -14 0 q-7 4 -14 0 q-7 4 -14 0 Z`)} fill="#f7e8cf" />
    <path d={across(p, n, (x, i) => i % 2 ? "" : box(x + 1, y - 58, x + 21, y - 47))} fill="#b5523f" /><path d={across(p, n, (x, i) => i % 2 ? "" : `M${n1(x - 1)} ${y - 57} q12 -10 24 0 v4 q-4 3 -8 0 q-4 3 -8 0 q-4 3 -8 0 Z`)} fill="#fff4e4" /><path d={across(p, n, (x, i) => i % 2 ? "" : box(x - 3, y - 47, x + 25, y - 44.5))} fill="#d8b98c" />
    <path d={across(p, n, x => `M${n1(x - 19)} ${y - 53} h11 v5 q0 4 -4 4 h-3 q-4 0 -4 -4 Z M${n1(x - 8)} ${y - 52} q5 1 0 5 Z`)} fill="#fffaf0" /><path d={across(p, n, x => `M${n1(x - 15)} ${y - 57} q-3 -5 0 -9 M${n1(x - 11)} ${y - 57} q3 -5 0 -9`)} fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="1.5" />
    {/* one of the others has been waiting for the bill */}
    {span(p) > 200 && <g fill="#54754f"><path d={`${oval(p.r - 27, y - 78, 11, 13)} ${box(p.r - 31, y - 68, p.r - 24, y - 60)}`} /><path d={`M${n1(p.r - 58)} ${y - 53} l22 -9 l2 6 l-21 9 Z`} /><path d={`M${n1(p.r - 44)} ${y} v-34 q0 -26 17 -28 q17 2 17 28 v34 Z`} fill="#3d4260" /><path d={`M${n1(p.r - 40)} ${y - 86} q13 -14 26 0 l-2 6 q-11 -7 -21 0 Z`} fill="#2a2a33" /><path d={dot(p.r - 32, y - 79, 2.6)} fill="#fff6cf" /></g>}
    <Lamps p={p} step={74} />
  </>
}

function Hats({ p, seed }: Goods) {
  const n = fits(p, 44), y = p.b, colors = ["#2b2634", "#7a4a34", "#a93b45", "#3d5a58", "#6a5a86", "#c08a3e"], hat = (i: number) => Math.floor(rnd(seed + i, 1) * 5), stand = (i: number) => 26 + (i % 2) * 24
  const shape = (x: number, top: number, kind: number) => [
    `${box(x - 11, top - 26, x + 11, top)} ${oval(x, top, 19, 3.6)}`, // a top hat
    `M${n1(x - 12)} ${n1(top)} q-1 -17 12 -17 q13 0 12 17 Z ${oval(x, top, 18, 3.6)}`, // a bowler
    `M${n1(x - 12)} ${n1(top)} q0 -15 5 -17 q7 4 14 0 q5 2 5 17 Z M${n1(x - 21)} ${n1(top + 1)} q21 -9 42 0 q-21 6 -42 0 Z`, // a felt hat
    `M${n1(x - 13)} ${n1(top + 4)} q-2 -22 13 -22 q15 0 13 22 q-13 5 -26 0 Z`, // a cloche
    `M${n1(x - 14)} ${n1(top)} q3 -13 17 -11 q12 2 13 11 Z ${oval(x - 9, top, 13, 2.6)}`, // a cap
  ][kind]
  return <>
    <path d={box(p.l, p.t + 14, p.r, p.t + 17)} fill="#8a5a3a" /><path d={across(p, fits(p, 52), (x, i) => box(x - 17, p.t + 1, x + 14, p.t + 14) + (i % 2 ? box(x - 12, p.t - 9, x + 9, p.t + 1) : ""))} fill="#d98d76" /><path d={across(p, fits(p, 52), x => box(x - 3.5, p.t + 1, x + 0.5, p.t + 14))} fill="#fff1d6" />
    <path d={box(p.l, y - 12, p.r, y)} fill="#6d2233" /><path d={box(p.l, y - 12, p.r, y - 9)} fill="#a33d4c" />
    <path d={across(p, n, (x, i) => box(x - 1.6, y - 12 - stand(i), x + 1.6, y - 12) + oval(x, y - 12, 10, 3))} fill="#b98a4c" />
    {colors.map((c, k) => <path key={c} d={across(p, n, (x, i) => (hat(i) + i) % colors.length === k ? shape(x, y - 12 - stand(i), hat(i)) : "")} fill={c} />)}
    <path d={across(p, n, (x, i) => { const top = y - 12 - stand(i), k = hat(i); return k === 0 ? box(x - 11, top - 7, x + 11, top - 2) : k < 3 ? box(x - 12, top - 5.5, x + 12, top - 1.5) : k === 3 ? `M${n1(x - 13)} ${n1(top - 1)} q13 5 26 0 v4 q-13 5 -26 0 Z` : "" })} fill="#f2d9a4" />
    <Lamps p={p} step={66} drop={30} />
  </>
}

function Cinema({ p, neon, seed }: Goods) {
  const n = fits(p, 78), y = p.b - 6, top = p.t + 12
  return <>
    <path d={rectOf(p)} fill="#4a1c34" /><path d={box(p.l, p.b - 6, p.r, p.b)} fill="#c79a4e" />
    {/* the posters in their lit cases: birds, a train at night, two who dance */}
    {Array.from({ length: n }, (_, i) => {
      const x = p.l + (i + 0.5) * span(p) / n, l = x - 28, r = x + 28, k = (i + seed) % 3
      return <g key={i}>
        <path d={box(l - 4, top - 4, r + 4, y)} fill="#d8ac5e" /><path d={box(l, top, r, y - 4)} fill={["#e9c35b", "#26325c", "#d9604f"][k]} />
        {k === 0 ? <><path d={`M${n1(x - 20)} ${top + 26} q8 -12 15 -2 q8 -12 17 -6 q-9 2 -14 14 q-7 -9 -18 -6 Z M${n1(x)} ${top + 48} q6 -9 11 -1 q6 -8 12 -4 q-7 2 -10 10 q-6 -7 -13 -5 Z`} fill="#241d2b" /><path d={`M${n1(l + 4)} ${y - 8} v-10 q6 -10 12 0 v10 Z`} fill="#241d2b" /></>
          : k === 1 ? <><path d={dot(x + 14, top + 16, 8)} fill="#ffe9b0" /><path d={`M${n1(l)} ${y - 24} l20 -12 h${n1(r - l - 20)} v32 h${n1(l - r)} Z`} fill="#10172e" /><path d={many(4, j => box(l + 22 + j * 8.5, y - 32, l + 27.5 + j * 8.5, y - 25))} fill="#ffc860" /></>
          : <><path d={`${dot(x - 7, top + 24, 6)} M${n1(x - 17)} ${y - 8} q2 -34 10 -34 q8 0 8 34 Z`} fill="#241d2b" /><path d={`${dot(x + 8, top + 28, 5.4)} M${n1(x - 3)} ${y - 8} q8 -14 8 -28 h7 q2 14 9 28 Z`} fill="#ffe6c4" /></>}
        <path d={box(l + 5, top + 4, r - 5, top + 9)} fill="#fff4da" opacity=".85" />
      </g>
    })}
    <path d={across(p, n, x => box(x - 24, p.t + 1, x + 24, p.t + 4))} fill={mix(neon, "#ffffff", 0.6)} />
  </>
}

function Music({ p, seed }: Goods) {
  const y = p.b, n = fits(p, 62), violin = (x: number, foot: number, k: number) => `M${n1(x - 3 * k)} ${n1(foot - 46 * k)} h${n1(6 * k)} v${n1(-34 * k)} q${n1(1 * k)} ${n1(-8 * k)} ${n1(-3 * k)} ${n1(-9 * k)} q${n1(-4 * k)} ${n1(1 * k)} ${n1(-3 * k)} ${n1(9 * k)} Z M${n1(x)} ${n1(foot)} q${n1(-17 * k)} ${n1(0)} ${n1(-15 * k)} ${n1(-15 * k)} q${n1(1 * k)} ${n1(-7 * k)} ${n1(5 * k)} ${n1(-11 * k)} q${n1(-6 * k)} ${n1(-6 * k)} ${n1(-2 * k)} ${n1(-15 * k)} q${n1(4 * k)} ${n1(-8 * k)} ${n1(12 * k)} ${n1(-8 * k)} q${n1(8 * k)} 0 ${n1(12 * k)} ${n1(8 * k)} q${n1(4 * k)} ${n1(9 * k)} ${n1(-2 * k)} ${n1(15 * k)} q${n1(4 * k)} ${n1(4 * k)} ${n1(5 * k)} ${n1(11 * k)} q${n1(2 * k)} ${n1(15 * k)} ${n1(-15 * k)} ${n1(15 * k)} Z`
  return <>
    {/* records on the wall, and a stave with notes over them */}
    <path d={many(5, i => `M${p.l} ${p.t + 12 + i * 5} H${p.r}`)} stroke="#a8623e" strokeOpacity=".55" strokeWidth="1.2" /><path d={across(p, fits(p, 26), (x, i) => { const at = p.t + 34 - Math.floor(rnd(seed + i, 4) * 6) * 3; return `${oval(x, at, 4, 3)} ${box(x + 2.6, at - 18, x + 4.2, at)}` })} fill="#7a3f2c" />
    <path d={box(p.l, y - 10, p.r, y)} fill="#5c2436" /><path d={box(p.l, y - 10, p.r, y - 7.5)} fill="#9c4356" />
    {Array.from({ length: n }, (_, i) => {
      const x = p.l + (i + 0.5) * span(p) / n, foot = y - 10
      if (i % 4 === 0) return <g key={i}><path d={violin(x, foot, 0.86)} fill="#a8521f" /><path d={violin(x - 2.5, foot - 2, 0.7)} fill="#cf7a35" /><path d={`M${n1(x)} ${foot - 7} V${n1(foot - 66)}`} stroke="#2d1712" strokeWidth="2.4" /><path d={`M${n1(x + 17)} ${foot} l9 -68`} stroke="#f0dcb4" strokeWidth="1.8" /></g>
      if (i % 4 === 1) return <g key={i} fill="none" stroke="#e0a83e" strokeLinecap="round"><path d={`M${n1(x + 16)} ${foot - 22} a17 17 0 1 1 -8 -15`} strokeWidth="6.5" /><path d={dot(x - 1, foot - 23, 8)} strokeWidth="3.6" /><path d={`M${n1(x + 7)} ${foot - 37} q8 -8 6 -20`} strokeWidth="3.4" /><path d={`M${n1(x + 14)} ${foot - 25} q9 4 13 16 l-20 7 q3 -9 -2 -17 Z`} fill="#f2c763" stroke="none" /></g>
      if (i % 4 === 2) return <g key={i}><path d={dot(x, foot - 24, 23)} fill="#1f1b27" /><path d={dot(x, foot - 24, 17) + dot(x, foot - 24, 12.5)} fill="none" stroke="#4d4658" strokeWidth="1.2" /><path d={dot(x, foot - 24, 7.5)} fill="#e0564a" /><path d={dot(x, foot - 24, 1.7)} fill="#ffe9c8" /></g>
      // the baton of a conductor on its cushion
      return <g key={i}><path d={`M${n1(x - 22)} ${foot} q-3 -14 22 -14 q25 0 22 14 Z`} fill="#7b2b46" /><path d={`M${n1(x - 24)} ${foot - 15} L${n1(x + 25)} ${foot - 31}`} stroke="#fff6e0" strokeWidth="2.6" strokeLinecap="round" /><path d={oval(x - 22, foot - 15.5, 6, 4)} fill="#c98a4a" /></g>
    })}
    <Lamps p={p} step={70} color="#ffe2a6" drop={26} />
  </>
}

function Flowers({ p, seed }: Goods) {
  const y = p.b, n = fits(p, 33), colors = ["#ff7d86", "#ffd05e", "#f4a2c8", "#fff1dc", "#b48be0"], tall = (i: number) => 24 + rnd(seed + i, 3) * 12, bunch = (i: number) => Math.floor(rnd(seed + i, 2) * 5)
  const heads = (k: number, y0: number, step: number, up: (i: number) => number) => across(p, fits(p, step), (x, i) => bunch(i + y0) === k ? many(7, j => { const a = -Math.PI * (0.12 + 0.76 * j / 6), r = 9 + (j % 2) * 8; return dot(x + Math.cos(a) * r, y - y0 - up(i) + Math.sin(a) * r * 0.9 + 6, 4.4) }) : "")
  return <>
    <path d={box(p.l, p.t + 52, p.r, p.t + 55.5)} fill="#7d5a3e" /><path d={across(p, fits(p, 40), (x, i) => tuft(x, p.t + 46, 23, seed + i, 9))} fill="#5f9364" /><path d={across(p, fits(p, 40), x => poly([[x - 9, p.t + 42], [x + 9, p.t + 42], [x + 6, p.t + 52], [x - 6, p.t + 52]]))} fill="#c9714e" />
    <path d={across(p, n, (x, i) => tuft(x, y - tall(i) + 4, 26, seed + i + 60, 9))} fill="#3d7150" />
    {colors.map((c, k) => <path key={c} d={heads(k, 0, 33, i => tall(i) + 12)} fill={c} />)}
    <path d={across(p, n, (x, i) => poly([[x - 13, y - tall(i)], [x + 13, y - tall(i)], [x + 9, y], [x - 9, y]]))} fill="#8794a8" /><path d={across(p, n, (x, i) => poly([[x + 3, y - tall(i)], [x + 13, y - tall(i)], [x + 9, y], [x + 3, y]]))} fill="#5a6580" /><path d={across(p, n, (x, i) => box(x - 14, y - tall(i) - 1, x + 14, y - tall(i) + 2))} fill="#c2ccdb" />
    <Lamps p={p} step={80} />
  </>
}
const GOODS: Record<Exclude<HouseShop, "none">, (g: Goods) => ReactNode> = { cafe: Cafe, hats: Hats, cinema: Cinema, music: Music, flowers: Flowers }
const AWNINGS: Partial<Record<HouseShop, true>> = { cafe: true, flowers: true, hats: true }

/** The small thing drawn at each side of the name: a cup, a hat, a star, a note, a tulip. */
const mark = (shop: HouseShop, x: number, y: number) => ({
  none: "", cinema: `M${n1(x)} ${n1(y - 10)} l3 7 7.4 .6 -5.6 5 1.8 7.4 -6.6 -4 -6.6 4 1.8 -7.4 -5.6 -5 7.4 -.6 Z`,
  cafe: `M${n1(x - 10)} ${n1(y - 5)} h16 v6 q0 7 -8 7 q-8 0 -8 -7 Z M${n1(x + 6)} ${n1(y - 4)} q8 2 0 8 v-3 q3 -1 0 -2 Z M${n1(x - 6)} ${n1(y - 7)} q-2 -3 0 -5 h2 q-2 2 0 5 Z M${n1(x)} ${n1(y - 7)} q-2 -3 0 -5 h2 q-2 2 0 5 Z`,
  hats: `M${n1(x - 8)} ${n1(y + 3)} v-12 h16 v12 h6 v4 h-28 v-4 Z`,
  music: `${oval(x - 6, y + 6, 4.6, 3.4)} ${oval(x + 7, y + 4, 4.6, 3.4)} M${n1(x - 3.6)} ${n1(y + 6)} v-15 l13 -3 v16 h-2 v-10 l-9 2 v10 Z`,
  flowers: `M${n1(x - 7)} ${n1(y - 9)} l4 4 3 -6 3 6 4 -4 q2 14 -6 15 v6 h-2 v-6 q-8 -1 -6 -15 Z`,
})[shop]

export function ShopSign({ f, house, glow = false }: { f: Front; house: HouseParams; glow?: boolean }) {
  const { board, shop } = f, sign = house.sign ?? "", neon = house.neon ?? "#ffd27a", bright = mix(neon, "#ffffff", 0.7)
  if (!board || shop === "none") return null
  const high = board.b - board.t, size = Math.min(high * 0.8, (board.r - board.l) * 0.74 / Math.max(4, sign.length) * 1.32), wide = sign.length * size * 0.76, x = (board.l + board.r) / 2, y = (board.t + board.b) / 2
  const marks = mark(shop, x - wide / 2 - 27, y) + (sign ? ` ${mark(shop, x + wide / 2 + 27, y)}` : "")
  return <>
    <path d={marks} fill="none" stroke={neon} strokeOpacity={glow ? .12 : .35} strokeWidth={glow ? 16 : 6} strokeLinejoin="round" /><path d={marks} fill={bright} />
    {sign && <LitText x={x} y={y + size * 0.36} size={size} width={sign.length > 1 ? wide : undefined} color={bright} glow={neon} far={glow}>{sign}</LitText>}
  </>
}

/** The letters down the front of a cinema, over its door: they begin at the first storey and end on the board. */
export function Blade({ f, house, glow = false }: { f: Front; house: HouseParams; glow?: boolean }) {
  if (f.shop !== "cinema" || f.gap === null || !f.lines.length) return null
  const neon = house.neon ?? "#6fe6dc", word = "KINO", t = Math.max(f.eaves + 34, f.ground - f.storey * 1.72), b = f.ground - 12, x = f.gap, half = 19, step = (b - t - 14) / word.length, size = Math.min(34, step * 0.92)
  return <>
    {!glow && <>
      <path d={box(x - half - 9, t + 18, x - half, t + 22) + box(x - half - 9, b - 24, x - half, b - 20)} fill="#17131f" />
      <path d={`M${n1(x - half)} ${n1(t + 12)} q0 -12 12 -12 h${n1(half * 2 - 24)} q12 0 12 12 V${n1(b)} H${n1(x - half)} Z`} fill="#2a1830" /><path d={`M${n1(x - half + 3)} ${n1(t + 13)} q0 -10 10 -10 h${n1(half * 2 - 26)} q10 0 10 10 V${n1(b - 3)} H${n1(x - half + 3)} Z`} fill="none" stroke="#c9566a" strokeWidth="1.8" />
    </>}
    {[...word].map((c, i) => <LitText key={i} x={x} y={t + 12 + (i + 0.5) * step + size * 0.34} size={size} color={mix(neon, "#ffffff", 0.7)} glow={neon} far={glow}>{c}</LitText>)}
    <path d={many(Math.floor((b - t - 18) / 13), i => dot(x - half + 3.4, t + 16 + i * 13, 1.9) + dot(x + half - 3.4, t + 16 + i * 13, 1.9))} fill="#ffe7a8" />
  </>
}

export function ShopFront({ f, ink, house }: { f: Front; ink: Ink; house: HouseParams }) {
  const { shop, board, door, panes, l, r, h, ground, seed } = f
  if (shop === "none" || !board) return null
  // the posters go on from one window to the next
  const n0 = panes[0] ? fits(inset(panes[0], 5), 78) : 0
  const Things = GOODS[shop], neon = house.neon ?? "#ffd27a", dark = house.glass === "dark", awning = AWNINGS[shop], stripe = 15, foot = panes[0]?.b ?? h - 20
  const strip = (o: Rect, odd: number) => many(Math.ceil((o.r - o.l) / stripe), i => { if (i % 2 !== odd) return ""; const x = o.l + i * stripe, e = Math.min(o.r, x + stripe); return `M${n1(x + (i - 1) * 0)} ${n1(o.t)} H${n1(e)} L${n1(e + 0)} ${n1(o.b - 7)} q${n1((x - e) / 2)} 9 ${n1(x - e)} 0 Z` })
  return <>
    <path d={box(l, ground + 4, r, h)} fill={ink.door} /><path d={box(l, ground + 4, l + 7, h) + box(l + 14, board.b, l + 17, h)} fill={ink.doorLight} opacity=".5" /><path d={box(r - 9, ground + 4, r, h) + box(r - 17, board.b, r - 14, h)} fill={ink.doorDark} opacity=".7" />
    {panes.map((o, i) => {
      const glass = inset(o, 5)
      return <g key={i}>
        <path d={rectOf(o)} fill={ink.doorDark} /><path d={rectOf(glass)} fill={dark ? "#262c49" : "#f3b869"} />
        {dark ? <path d={poly([[glass.l + 20, glass.t], [glass.l + 58, glass.t], [glass.l + 20, glass.b], [glass.l, glass.b], [glass.l, glass.t + 60]])} fill="#6f7fb4" opacity=".22" /> : <>
          <path d={box(glass.l, glass.t, glass.r, glass.t + (glass.b - glass.t) * 0.45)} fill="#ffd796" /><path d={box(glass.l, glass.b - 26, glass.r, glass.b)} fill="#d98a4c" />
          <svg x={glass.l} y={glass.t} width={Math.max(1, glass.r - glass.l)} height={Math.max(1, glass.b - glass.t)} viewBox={`${glass.l} ${glass.t} ${glass.r - glass.l} ${glass.b - glass.t}`}><Things p={glass} seed={shop === "cinema" ? i * n0 : seed + i * 13} neon={neon} /></svg>
        </>}
        {/* the light that slides on the glass, and the bars of its frame */}
        <path d={many(Math.max(1, Math.floor(span(glass) / 150)), j => { const x = glass.l + 26 + j * 150; return poly([[x + 24, glass.t], [x + 44, glass.t], [x + 8, glass.b], [x - 12, glass.b]]) + poly([[x + 50, glass.t], [x + 56, glass.t], [x + 20, glass.b], [x + 14, glass.b]]) })} fill="#fff" opacity=".12" />
        <path d={many(Math.max(0, Math.round(span(o) / 130) - 1), j => { const x = o.l + (j + 1) * span(o) / Math.round(span(o) / 130); return box(x - 2, o.t + 3, x + 2, o.b - 3) })} fill={ink.door} /><path d={`M${n1(o.l + 2.5)} ${n1(o.b - 2.5)} V${n1(o.t + 2.5)} H${n1(o.r - 2.5)} V${n1(o.b - 2.5)} Z`} fill="none" stroke={ink.doorLight} strokeWidth="2.4" />
        <path d={box(o.l - 4, o.b, o.r + 4, o.b + 5)} fill={ink.doorLight} /><path d={box(o.l - 4, o.b + 5, o.r + 4, o.b + 9)} fill={ink.doorDark} />
      </g>
    })}
    {/* the tiles under the window */}
    <path d={panes.map(o => many(Math.floor(span(o) / 23), i => { const x = o.l + i * span(o) / Math.floor(span(o) / 23); return box(x + 1.5, foot + 12, x + span(o) / Math.floor(span(o) / 23) - 1.5, h - 5) })).join(" ")} fill={ink.doorLight} opacity=".26" />
    {door && <ShopDoor o={door} ink={ink} house={house} dark={dark} />}
    <path d={box(l, h - 6, r, h)} fill="#1b1622" opacity=".5" />
    {/* the awning */}
    {awning && panes.map((o, i) => {
      const a = { l: o.l - 3, r: o.r + 3, t: board.b, b: board.b + 30 }
      return <g key={i}><path d={box(a.l + 3, a.b - 2, a.r - 3, a.b + 9)} fill="#120d18" opacity=".32" /><path d={strip(a, 0)} fill={mix(neon, "#7a2434", 0.42)} /><path d={strip(a, 1)} fill="#f6e7cd" /><path d={box(a.l, a.t, a.r, a.t + 6)} fill="#120d18" opacity=".25" /><path d={many(Math.ceil((a.r - a.l) / stripe), j => { const x = a.l + j * stripe, e = Math.min(a.r, x + stripe); return `M${n1(e)} ${n1(a.b - 7)} q${n1((x - e) / 2)} 9 ${n1(x - e)} 0` })} fill="none" stroke="#120d18" strokeOpacity=".3" strokeWidth="1.4" /></g>
    })}
    {/* the board */}
    <path d={box(l + 2, board.b, r - 2, board.b + 6)} fill="#120d18" opacity=".34" /><path d={rectOf(board)} fill={mix(ink.doorDark, "#17111f", 0.45)} /><path d={box(board.l, board.t, board.r, board.t + 3.4)} fill={ink.trimLight} /><path d={`M${n1(board.l + 4)} ${n1(board.t + 7)} H${n1(board.r - 4)} V${n1(board.b - 3.5)} H${n1(board.l + 4)} Z`} fill="none" stroke="#c99b54" strokeWidth="1.6" />
    {shop === "cinema" && <path d={many(Math.floor((board.r - board.l - 10) / 14), i => dot(board.l + 9 + i * 14, board.b - 1, 2.6))} fill="#ffe7a8" />}
    <ShopSign f={f} house={house} />
  </>
}

function ShopDoor({ o, ink, house, dark }: { o: Rect; ink: Ink; house: HouseParams; dark: boolean }) {
  const w = o.r - o.l, glass = { l: o.l + 10, t: o.t + 34, r: o.r - 10, b: o.b - 34 }, over = { l: o.l + 5, t: o.t + 4, r: o.r - 5, b: o.t + 22 }, open = house.ajar
  return <>
    <path d={box(o.l - 4, o.t - 2, o.r + 4, o.b)} fill={ink.doorDark} />
    <path d={rectOf(over)} fill={dark ? "#28304f" : "#ffd48c"} />
    {open ? <><path d={box(o.l, o.t + 26, o.r, o.b)} fill={dark ? "#1a1626" : "#ffc677"} /><path d={box(o.l, o.t + 26, o.l + w * 0.3, o.b)} fill={ink.doorLight} /><path d={box(o.l + 3, o.t + 34, o.l + w * 0.3 - 3, o.b - 30)} fill="#ffe3ae" opacity=".8" /></> : <>
      <path d={box(o.l, o.t + 26, o.r, o.b)} fill={mix(ink.door, "#ffffff", 0.06)} /><path d={rectOf(glass)} fill={dark ? "#28304f" : "#ffce82"} /><path d={box(glass.l, glass.t + (glass.b - glass.t) * 0.55, glass.r, glass.b)} fill="#1b1522" opacity=".16" />
      <path d={poly([[glass.l + w * 0.3, glass.t], [glass.l + w * 0.48, glass.t], [glass.l + w * 0.12, glass.b], [glass.l, glass.b], [glass.l, glass.b - 14]])} fill="#fff" opacity=".22" />
      <path d={`M${n1(glass.l)} ${n1(glass.b)} V${n1(glass.t)} H${n1(glass.r)} V${n1(glass.b)} Z`} fill="none" stroke={ink.doorDark} strokeWidth="2" />
      <path d={box(o.l + 10, o.b - 26, o.r - 10, o.b - 8)} fill={ink.doorDark} opacity=".6" />
      {/* the little card on the glass, and the handle */}
      <path d={`M${n1((o.l + o.r) / 2)} ${n1(glass.t + 6)} l-9 9 h18 Z`} fill="none" stroke="#5a3a34" strokeWidth="1" /><path d={box((o.l + o.r) / 2 - 13, glass.t + 15, (o.l + o.r) / 2 + 13, glass.t + 26)} fill="#fff4dc" /><path d={box((o.l + o.r) / 2 - 9, glass.t + 19, (o.l + o.r) / 2 + 9, glass.t + 21.5)} fill="#a33d4c" />
      <path d={box(o.r - 8, o.t + 70, o.r - 5, o.t + 100)} fill="#e9c072" />
    </>}
    <path d={box(o.l - 6, o.b - 4, o.r + 6, o.b)} fill={ink.trimDark} />
  </>
}
