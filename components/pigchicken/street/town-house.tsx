"use client"

// A house of the style "Rua alemã" (lib/pigchicken/town-front.ts), drawn in the pixels of its own box so that bricks,
// tiles and letters keep their size however wide the house is: the wall and its band between storeys, the roof with its
// dormers and chimneys, the windows (windows.tsx) and the shop or the door at its foot (shops.tsx). TownHouseGlow is its
// light, drawn out of the hour's shade (patio-layout.tsx).
import { memo, useId, useMemo } from "react"
import type { HouseParams } from "@/lib/pigchicken/houses"
import { mix } from "@/lib/pigchicken/sky"
import { box, dot, many, n1, poly, rnd, run, type XY } from "../art-kit"
import { Blade, ShopFront, ShopSign } from "./shops"
import { inset, opening, rectOf, townInk, townPixels, type Front, type Ink, type Rect } from "./town-parts"
import { Windows } from "./windows"

const BRICK = { w: 24, h: 16 }, TILE = { w: 13, h: 10 }
/** The roofs whose slope is seen from the front; of the others only the edge is. */
const SLOPES: ReadonlySet<string> = new Set(["hip", "mansard", "curved", "tower"])

// ---------- the wall ----------
function Wall({ f, ink, id, house }: { f: Front; ink: Ink; id: string; house: HouseParams }) {
  const { w, h, l, r, texture, seed, eaves, ground, lines } = f, top = Math.min(...f.wall.map(p => p[1])), wear = house.wear / 100, cols = Math.max(1, house.windows)
  const at = (i: number, k: number, from: number, to: number) => from + rnd(seed + i, k) * (to - from)
  // where the plaster is gone and the bricks are seen
  const bare = texture === "brick" || texture === "smooth" ? [] : Array.from({ length: Math.round(wear * 5) }, (_, i) => ({ x: at(i, 21, l + 8, r - 40), y: at(i, 22, eaves + 20, h - 40), a: 12 + rnd(seed + i, 23) * 22, i }))
  const patch = ({ x, y, a, i }: (typeof bare)[number], grow = 0) => poly(Array.from({ length: 9 }, (_, k) => { const t = k / 9 * Math.PI * 2, len = (a + grow) * (0.62 + rnd(seed + i * 9 + k, 24) * 0.5); return [x + Math.cos(t) * len * 1.3, y + Math.sin(t) * len * 0.8] as XY }))
  const quoins = texture === "stone" ? many(Math.floor((ground - eaves) / 18), i => { const y = eaves + 8 + i * 18, k = i % 2 ? 26 : 17; return box(l, y, l + k, y + 15.5) + box(r - k, y, r, y + 15.5) }) : ""
  return <>
    <path d={poly(f.wall)} fill={`url(#${id}wall)`} />
    <g clipPath={`url(#${id}clip)`}>
      {texture === "brick" && <><path d={box(0, top, w, h)} fill={`url(#${id}brick)`} /><path d={many(Math.round(w * h / 4200), i => { const row = Math.floor(at(i, 31, top, h) / 8), y = row * 8, x = Math.floor(at(i, 32, 0, w) / 24) * 24 + (row % 2) * 12; return box(x + 1, y + 1, x + 23, y + 7.4) })} fill={ink.wallDark} opacity=".3" /><path d={many(Math.round(w * h / 5600), i => { const row = Math.floor(at(i, 33, top, h) / 8), y = row * 8, x = Math.floor(at(i, 34, 0, w) / 24) * 24 + (row % 2) * 12; return box(x + 1, y + 1, x + 23, y + 7.4) })} fill={ink.wallLight} opacity=".32" /></>}
      {texture === "stone" && <><path d={many(Math.ceil((h - ground) / 24), i => `M${l} ${n1(ground + 6 + i * 24)} H${r} ${many(Math.ceil(w / 58) + 1, j => `M${n1(l + j * 58 + (i % 2) * 29)} ${n1(ground + 6 + i * 24)} v24`)}`)} fill="none" stroke={ink.wallDark} strokeOpacity=".6" strokeWidth="2.4" /><path d={many(Math.ceil((h - ground) / 24), i => `M${l} ${n1(ground + 8 + i * 24)} H${r}`)} stroke={ink.wallLight} strokeOpacity=".6" strokeWidth="1.3" /><path d={quoins} fill={ink.trimShade} /></>}
      {texture === "smooth" && <><path d={f.windows.map(o => box(o.l - 3, o.b + 8, o.r + 3, Math.min(ground, o.b + f.storey - (o.b - o.t)) - 5)).join(" ")} fill={mix(ink.door, ink.wall, 0.42)} /><path d={f.windows.map(o => box(o.l - 3, o.b + 8, o.r + 3, o.b + 11)).join(" ")} fill="#120e1b" opacity=".25" /><path d={many(cols + 1, i => { const x = w * 0.05 + i * w * 0.9 / cols; return box(x - 3, eaves, x + 3, ground) })} fill={ink.wallLight} opacity=".55" /><path d={many(cols + 1, i => { const x = w * 0.05 + i * w * 0.9 / cols; return box(x + 3, eaves, x + 6, ground) })} fill={ink.wallDark} opacity=".3" /></>}
      {texture === "plaster" && <path d={many(30, i => { const x = at(i, 35, l + 6, r - 40), y = at(i, 36, top + 16, ground - 8), k = 12 + rnd(seed + i, 37) * 26; return `M${n1(x)} ${n1(y)} q${n1(k / 2)} ${n1(-3 - k * 0.12)} ${n1(k)} ${n1(-1)}` })} fill="none" stroke={ink.wallLight} strokeOpacity=".45" strokeWidth="1.8" strokeLinecap="round" />}
      {/* what the rain and the years left: streaks under the sills, damp at the foot, plaster gone and cracks */}
      <path d={f.windows.filter(o => rnd(seed + o.i, 38) < 0.35 + wear * 0.5).map(o => { const k = 26 + rnd(seed + o.i, 39) * 30; return `M${n1(o.l - 5)} ${n1(o.b + 5)} h6 l-1.6 ${n1(k)} h-2 Z M${n1(o.r - 1)} ${n1(o.b + 5)} h6 l-2 ${n1(k * 0.7)} h-2 Z` }).join(" ")} fill={ink.wallDark} opacity={n1(0.14 + wear * 0.35)} />
      {bare.length > 0 && <><path d={bare.map(b => patch(b, 3)).join(" ")} fill={ink.wallLight} opacity=".75" /><path d={bare.map(b => patch(b)).join(" ")} fill="#8a5546" /><path d={bare.map(b => patch(b)).join(" ")} fill={`url(#${id}bare)`} /></>}
      {wear > 0.2 && <path d={many(Math.round(wear * 6), i => { const x = at(i, 41, l + 14, r - 14), y = at(i, 42, eaves + 12, ground), s = rnd(seed + i, 43) < 0.5 ? 1 : -1; return `M${n1(x)} ${n1(y)} l${5 * s} 11 l${-3 * s} 8 l${7 * s} 12 M${n1(x + 2 * s)} ${n1(y + 19)} l${-8 * s} 7` })} fill="none" stroke={ink.wallDark} strokeWidth="1.3" strokeOpacity=".6" />}
      {/* the shade: under the eaves, away from the street lamps, and at the edges */}
      {(SLOPES.has(house.roof) || house.roof === "flat") && <path d={box(0, eaves, w, eaves + 40)} fill={`url(#${id}shade)`} />}<path d={box(l, top, l + 8, h)} fill="#ffeed4" opacity=".12" /><path d={box(r - w * 0.17, top, r, h)} fill={`url(#${id}side)`} />
    </g>
    {/* the band between two storeys */}
    {lines.map((y, i) => texture === "smooth"
      ? <path key={i} d={box(l, y - 2.5, r, y + 1.5)} fill={ink.wallLight} opacity=".8" />
      : <g key={i}><path d={box(l, y + 4, r, y + 10)} fill="#120e1b" opacity=".22" /><path d={box(l - 1.5, y - 5, r + 1.5, y + 4)} fill={ink.trimShade} /><path d={box(l - 1.5, y - 5, r + 1.5, y - 2)} fill={ink.trimLight} opacity=".9" /></g>)}
  </>
}

// ---------- the roof ----------
const Pots = ({ x, y, ink, i, wire }: { x: number; y: number; ink: Ink; i: number; wire: boolean }) => <g>
  <path d={box(x - 15, y - 34, x + 15, y + 26)} fill={mix("#8a4f42", ink.roof, 0.35)} /><path d={many(6, k => `M${n1(x - 15)} ${n1(y - 26 + k * 8)} h30 M${n1(x - 5 + (k % 2) * 10)} ${n1(y - 26 + k * 8)} v8`)} stroke="#2a1822" strokeOpacity=".45" strokeWidth="1.1" /><path d={box(x + 6, y - 34, x + 15, y + 26)} fill="#120d18" opacity=".34" />
  <path d={box(x - 18, y - 40, x + 18, y - 33)} fill={ink.trimShade} /><path d={box(x - 18, y - 40, x + 18, y - 38)} fill={ink.trimLight} />
  <path d={poly([[x - 12, y - 52], [x - 4, y - 52], [x - 3, y - 40], [x - 13, y - 40]]) + poly([[x + 3, y - 49], [x + 11, y - 49], [x + 12, y - 40], [x + 2, y - 40]])} fill="#b56a4c" />
  {wire && <path d={`M${n1(x + 27)} ${n1(y + 14)} V${n1(y - 78)} M${n1(x + 9)} ${n1(y - 74)} h36 M${n1(x + 13)} ${n1(y - 64)} h28 M${n1(x + 13)} ${n1(y - 79)} v10 M${n1(x + 20)} ${n1(y - 79)} v10 M${n1(x + 34)} ${n1(y - 79)} v10 M${n1(x + 41)} ${n1(y - 79)} v10 M${n1(x + 27)} ${n1(y - 46)} l${i % 2 ? 9 : -9} 40`} fill="none" stroke="#17131f" strokeWidth="1.8" />}
</g>

/** How high the roof is at x. */
function roofAt(roof: XY[], x: number) {
  for (let i = 1; i < roof.length; i++) { const [a, b] = [roof[i - 1], roof[i]]; if (x >= a[0] && x <= b[0] && b[0] > a[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]) }
  return Math.min(...roof.map(p => p[1]))
}
/** The chimneys, behind the house. */
const Chimneys = ({ f, ink }: { f: Front; ink: Ink }) => <>{[0.2 + rnd(f.seed, 51) * 0.12, 0.7 + rnd(f.seed, 52) * 0.12].slice(0, f.w > 330 ? 2 : 1).map((k, i) =>
  <Pots key={i} x={k * f.w} y={roofAt(f.roof, k * f.w)} ink={ink} i={f.seed + i} wire={i === f.seed % 2} />)}</>

function Roof({ f, ink, id, house }: { f: Front; ink: Ink; id: string; house: HouseParams }) {
  const { roof, eaves, w, l, r, seed } = f, top = Math.min(...roof.map(p => p[1])), high = eaves - top, yAt = (x: number) => roofAt(roof, x)
  if (SLOPES.has(house.roof)) {
    const n = high < 58 ? 0 : Math.max(1, Math.min(4, Math.round((w - 60) / 150))), dw = 44, dh = Math.min(58, high * 0.62), dy = eaves - 13
    const dormers = Array.from({ length: n }, (_, i) => ({ x: w * (i + 0.5) / n, i, lit: rnd(seed + i, 53) < { warm: 0.55, blue: 0.2, dark: 0 }[house.glass] }))
    return <>
      <path d={poly(roof)} fill={`url(#${id}roof)`} /><path d={poly(roof)} fill={`url(#${id}tile)`} />
      <path d={many(Math.round(w * high / 1500), i => { const row = Math.floor(rnd(seed + i, 54) * high / TILE.h), y = top + row * TILE.h, x = Math.floor(rnd(seed + i, 55) * w / TILE.w) * TILE.w; return yAt(x + 1) < y && yAt(x + TILE.w) < y ? box(x + 0.7, y + 1, x + TILE.w - 0.7, y + TILE.h - 1) : "" })} fill={ink.roofDark} opacity=".34" />
      <path d={run(roof)} fill="none" stroke={ink.roofDark} strokeWidth="8" strokeLinejoin="round" /><path d={run(roof.map(([x, y]) => [x, y - 0.6]))} fill="none" stroke={ink.roofLight} strokeWidth="3.4" strokeLinejoin="round" />
      {dormers.map(({ x, i, lit }) => {
        const t = dy - dh, glass = { l: x - dw / 2 + 8, t: t + 14, r: x + dw / 2 - 8, b: dy - 6 }
        return <g key={i}>
          <path d={poly([[x + dw / 2, t + 8], [x + dw / 2 + 16, dy], [x + dw / 2, dy]])} fill="#120d18" opacity=".35" /><path d={box(x - dw / 2, t + 6, x + dw / 2, dy)} fill={ink.wallHigh} /><path d={box(x - dw / 2, t + 6, x - dw / 2 + 4, dy) + box(x + dw / 2 - 4, t + 6, x + dw / 2, dy)} fill={ink.trimShade} />
          <path d={rectOf(glass)} fill={lit ? "#ffc874" : "#28304f"} />{lit ? <path d={box(glass.l + 3, glass.t + 8, glass.r - 3, glass.b)} fill="#ffe7ae" opacity=".6" /> : <path d={poly([[glass.l + 9, glass.t], [glass.l + 18, glass.t], [glass.l + 6, glass.b], [glass.l, glass.b], [glass.l, glass.b - 10]])} fill="#6f7fb4" opacity=".3" />}
          <path d={`${rectOf(glass)} M${n1(x)} ${n1(glass.t)} V${n1(glass.b)} M${n1(glass.l)} ${n1(glass.t + 12)} H${n1(glass.r)}`} fill="none" stroke="#e6dccb" strokeWidth="2.4" />
          <path d={poly([[x - dw / 2 - 8, t + 9], [x - dw / 2 + 5, t - 4], [x + dw / 2 - 5, t - 4], [x + dw / 2 + 8, t + 9]])} fill={ink.roofLow} /><path d={`M${n1(x - dw / 2 - 8)} ${n1(t + 8.6)} H${n1(x + dw / 2 + 8)} M${n1(x - dw / 2 + 5)} ${n1(t - 4)} H${n1(x + dw / 2 - 5)}`} stroke={ink.roofLight} strokeWidth="2.2" />
        </g>
      })}
      {/* the cornice and the gutter over it */}
      <path d={box(l - 1, eaves + 3, r + 1, eaves + 13)} fill={ink.trimShade} /><path d={many(Math.floor((r - l) / 15), i => box(l + 4 + i * 15, eaves + 5, l + 12 + i * 15, eaves + 12))} fill={ink.trimDark} opacity=".55" /><path d={box(l - 1, eaves + 13, r + 1, eaves + 16)} fill={ink.trimDark} />
      <path d={box(-w * 0.004, eaves - 4, w * 1.004, eaves + 5)} fill="#3a3b4e" /><path d={box(-w * 0.004, eaves - 4, w * 1.004, eaves - 1.4)} fill="#9ba3bd" />
    </>
  }
  if (house.roof === "flat") return <>
    <path d={box(l, eaves + 8, r, eaves + 22)} fill="#120e1b" opacity=".3" /><path d={box(-w * 0.006, eaves - 3, w * 1.006, eaves + 9)} fill={ink.trim} /><path d={box(-w * 0.006, eaves + 5, w * 1.006, eaves + 9)} fill={ink.trimDark} /><path d={box(-w * 0.006, eaves - 3, w * 1.006, eaves)} fill={ink.trimLight} />
  </>
  // the edge of a gable or of the steps: stone over the wall
  const stepped = house.roof === "stepped", flat = roof.slice(1).flatMap((b, i) => { const a = roof[i]; return a[1] === b[1] ? [[a, b] as const] : [] })
  const attic = { l: w / 2 - w * 0.05, r: w / 2 + w * 0.05, t: top + high * 0.4, b: top + high * 0.4 + Math.min(high * 0.42, w * 0.13) }, lit = house.glass === "warm" && seed % 2 === 0
  return <>
    {high > 60 && <>
      <path d={opening({ l: attic.l - 5, t: attic.t - 5, r: attic.r + 5, b: attic.b + 1 }, true)} fill={ink.trimShade} /><path d={opening(attic, true)} fill="#1a1523" /><path d={opening(inset(attic, 3), true)} fill={lit ? "#ffc874" : "#28304f"} /><path d={`M${n1(w / 2)} ${n1(attic.t + 2)} V${n1(attic.b)}`} stroke="#e6dccb" strokeWidth="2.6" /><path d={box(attic.l - 7, attic.b, attic.r + 7, attic.b + 4.5)} fill={ink.trimLight} />
    </>}
    {stepped ? <><path d={flat.map(([a, b]) => box(a[0] - 4, a[1] + 5, b[0] + 4, a[1] + 11)).join(" ")} fill="#120e1b" opacity=".28" /><path d={flat.map(([a, b]) => box(Math.max(a[0] - 5, 0), a[1] - 3, Math.min(b[0] + 5, w), a[1] + 6)).join(" ")} fill={ink.trimShade} /><path d={flat.map(([a, b]) => box(Math.max(a[0] - 5, 0), a[1] - 3, Math.min(b[0] + 5, w), a[1])).join(" ")} fill={ink.trimLight} /></> : <>
      <path d={run(roof.map(([x, y]) => [x, y + 11]))} fill="none" stroke="#120e1b" strokeOpacity=".3" strokeWidth="9" strokeLinejoin="round" /><path d={run(roof.map(([x, y]) => [x, y + 4]))} fill="none" stroke={ink.roofLow} strokeWidth="13" strokeLinejoin="round" />
      <path d={run(roof.map(([x, y]) => [x, y + 8]))} fill="none" stroke={ink.roofDark} strokeWidth="3" strokeLinejoin="round" /><path d={run(roof)} fill="none" stroke={ink.roofLight} strokeWidth="3.6" strokeLinejoin="round" />
    </>}
  </>
}

// ---------- the foot of a house with no shop ----------
function HouseDoor({ o, ink, house, f }: { o: Rect; ink: Ink; house: HouseParams; f: Front }) {
  const arch = house.doorShape === "arch", w = o.r - o.l, x = (o.l + o.r) / 2, lit = house.glass !== "dark", leafTop = o.t + w * (arch ? 0.5 : 0.36), leaf = { l: o.l + 4, t: leafTop + 4, r: o.r - 4, b: o.b - 10 }, open = house.ajar, half = (leaf.r - leaf.l) / 2
  return <>
    {/* its frame of stone with a roof over it, the step, and the light over the leaf */}
    <path d={opening({ l: o.l - 11, t: o.t - 11, r: o.r + 11, b: o.b }, arch)} fill={ink.trim} /><path d={opening({ l: o.l - 4, t: o.t - 4, r: o.r + 4, b: o.b }, arch)} fill={ink.trimDark} /><path d={box(o.l - 11, o.t + 16, o.l - 8.4, o.b)} fill={ink.trimLight} />
    {!arch && <><path d={box(o.l - 18, o.t - 5, o.r + 18, o.t + 2)} fill="#120e1b" opacity=".35" /><path d={box(o.l - 20, o.t - 15, o.r + 20, o.t - 5)} fill={ink.trimShade} /><path d={box(o.l - 20, o.t - 15, o.r + 20, o.t - 11.5)} fill={ink.trimLight} /></>}
    <path d={opening(o, arch)} fill="#1a1523" /><path d={opening({ l: o.l + 4, t: o.t + 4, r: o.r - 4, b: leafTop }, arch)} fill={lit ? "#ffd288" : "#28304f"} /><path d={arch ? `M${n1(x)} ${n1(leafTop)} L${n1(x)} ${n1(o.t + 4)} M${n1(x)} ${n1(leafTop)} L${n1(o.l + w * 0.2)} ${n1(o.t + w * 0.2)} M${n1(x)} ${n1(leafTop)} L${n1(o.r - w * 0.2)} ${n1(o.t + w * 0.2)}` : `M${n1(x - w * 0.16)} ${n1(o.t + 4)} V${n1(leafTop)} M${n1(x + w * 0.16)} ${n1(o.t + 4)} V${n1(leafTop)}`} stroke="#3a2a30" strokeWidth="2.6" />
    {open ? <>
      {/* left open: the hall with its lamp, a coat and a chair on the floor */}
      <path d={rectOf(leaf)} fill={lit ? "#eaa75f" : "#241f30"} />{lit && <><path d={box(leaf.l + half * 0.42, leaf.t, leaf.r, leaf.b)} fill="#ffcf85" /><path d={dot(x + half * 0.35, leaf.t + 13, 7)} fill="#fff4d4" /><path d={`M${n1(x + half * 0.35)} ${n1(leaf.t)} v7`} stroke="#5a3a34" strokeWidth="1.6" /></>}
      <path d={`M${n1(leaf.r - 14)} ${n1(leaf.t + 34)} q8 -2 9 6 v28 h-14 v-26 q1 -6 5 -8 Z`} fill="#6b3b3f" /><path d={`M${n1(x)} ${n1(leaf.b - 4)} l22 -7 l1.5 4 l-22 7 Z M${n1(x + 17)} ${n1(leaf.b - 10)} l3 -14 l3.5 1 l-3 14 Z M${n1(x + 4)} ${n1(leaf.b - 6)} l-6 -13 l3.4 -1.4 l6 13 Z`} fill="#5a3424" />
      <path d={poly([[leaf.l, leaf.t], [leaf.l + half * 0.62, leaf.t + 9], [leaf.l + half * 0.62, leaf.b + 5], [leaf.l, leaf.b + 6]])} fill={ink.doorLight} /><path d={poly([[leaf.l + 5, leaf.t + 14], [leaf.l + half * 0.62 - 4, leaf.t + 19], [leaf.l + half * 0.62 - 4, leaf.t + 62], [leaf.l + 5, leaf.t + 60]]) + poly([[leaf.l + 5, leaf.t + 72], [leaf.l + half * 0.62 - 4, leaf.t + 73], [leaf.l + half * 0.62 - 4, leaf.b - 8], [leaf.l + 5, leaf.b - 8]])} fill={ink.doorDark} opacity=".5" />
    </> : <>
      <path d={rectOf(leaf)} fill={ink.door} />{[leaf.l, x].map((l0, i) => <g key={i}>
        <path d={box(l0 + 6, leaf.t + 8, l0 + half - 6, leaf.t + (leaf.b - leaf.t) * 0.48)} fill={lit ? "#f0b566" : "#28304f"} /><path d={box(l0 + 6, leaf.t + (leaf.b - leaf.t) * 0.55, l0 + half - 6, leaf.b - 8)} fill={ink.doorDark} opacity=".6" /><path d={`M${n1(l0 + 6)} ${n1(leaf.b - 8)} V${n1(leaf.t + (leaf.b - leaf.t) * 0.55)} H${n1(l0 + half - 6)}`} fill="none" stroke={ink.doorDark} strokeWidth="1.6" /><path d={`M${n1(l0 + half / 2)} ${n1(leaf.t + 8)} v${n1((leaf.b - leaf.t) * 0.48 - 8)} M${n1(l0 + 6)} ${n1(leaf.t + 28)} h${n1(half - 12)}`} stroke={ink.doorDark} strokeWidth="1.5" />
      </g>)}
      <path d={`M${n1(x)} ${n1(leaf.t)} V${n1(leaf.b)}`} stroke={ink.doorDark} strokeWidth="2.2" /><path d={`M${n1(leaf.l + 1.4)} ${n1(leaf.b)} V${n1(leaf.t + 1.4)} H${n1(leaf.r)}`} fill="none" stroke={ink.doorLight} strokeWidth="1.8" /><path d={dot(x + 6.5, leaf.t + (leaf.b - leaf.t) * 0.52, 3)} fill="#f0c672" />
    </>}
    <path d={box(o.l - 15, o.b - 10, o.r + 15, o.b)} fill={ink.trimShade} /><path d={box(o.l - 15, o.b - 10, o.r + 15, o.b - 7)} fill={ink.trimLight} />
    {/* the number of the house, the bells and the lamp */}
    <path d={box(o.r + 19, o.t + 28, o.r + 37, o.t + 42)} fill="#f3ead6" /><path d={box(o.r + 20.4, o.t + 29.4, o.r + 35.6, o.t + 40.6)} fill="#244a8c" /><text x={o.r + 28} y={o.t + 38.8} fontSize="9.5" fontWeight="700" textAnchor="middle" fill="#fff6e4" style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}>{(f.seed % 79) + 2}</text>
    <path d={box(o.r + 21, o.t + 58, o.r + 35, o.t + 82)} fill="#b99a5e" /><path d={many(3, i => dot(o.r + 25, o.t + 63 + i * 7, 1.8) + box(o.r + 28, o.t + 62 + i * 7, o.r + 33, o.t + 64 + i * 7))} fill="#3a2a30" />
    <path d={`M${n1(o.l - 27)} ${n1(o.t + 26)} h9 M${n1(o.l - 27)} ${n1(o.t + 26)} v7`} stroke="#17131f" strokeWidth="2.6" fill="none" /><path d={poly([[o.l - 33, o.t + 37], [o.l - 27, o.t + 31], [o.l - 21, o.t + 37]])} fill="#17131f" /><path d={poly([[o.l - 32, o.t + 37], [o.l - 22, o.t + 37], [o.l - 24, o.t + 52], [o.l - 30, o.t + 52]])} fill={lit ? "#ffe3a0" : "#4a5272"} />
  </>
}
/** The dark stone at the foot of the wall with the little windows of the cellar. */
function Plinth({ f, ink }: { f: Front; ink: Ink }) {
  const { l, r, h, panes, door } = f, t = h - Math.min(34, (h - f.ground) * 0.2), cellars = panes.filter(o => !door || Math.abs((o.l + o.r) / 2 - (door.l + door.r) / 2) > 60)
  return <>
    <path d={box(l, t, r, h)} fill={mix(ink.wallDark, "#5c5566", 0.4)} /><path d={box(l, t - 2, r, t + 2)} fill={ink.wallLight} opacity=".7" /><path d={many(Math.ceil((r - l) / 48), i => `M${n1(l + i * 48 + 24)} ${n1(t + 3)} V${h}`) + ` M${l} ${n1((t + h) / 2 + 2)} H${r}`} stroke="#120e1b" strokeOpacity=".3" strokeWidth="1.6" />
    <path d={cellars.map(o => { const x = (o.l + o.r) / 2; return box(x - 19, t + 8, x + 19, h - 6) }).join(" ")} fill="#16121e" /><path d={cellars.map(o => { const x = (o.l + o.r) / 2; return many(5, i => `M${n1(x - 14 + i * 7)} ${n1(t + 8)} V${h - 6}`) }).join(" ")} stroke="#6b6478" strokeWidth="2" />
  </>
}
function Balcony({ f, ink }: { f: Front; ink: Ink }) {
  const b = f.balcony
  if (!b) return null
  const rail = b.y - 40, n = Math.round((b.r - b.l - 8) / 9)
  return <>
    {!f.board && <><path d={box(b.l + 4, b.y + 9, b.r - 4, b.y + 20)} fill="#120d18" opacity=".32" /><path d={`M${n1(b.l + 8)} ${n1(b.y + 8)} h10 q-2 12 -10 14 Z M${n1(b.r - 8)} ${n1(b.y + 8)} h-10 q2 12 10 14 Z`} fill={ink.trimDark} /></>}
    <path d={box(b.l - 2, b.y - 1, b.r + 2, b.y + 6)} fill={ink.trimShade} /><path d={box(b.l - 2, b.y - 1, b.r + 2, b.y + 2.2)} fill={ink.trimLight} />
    <path d={`M${n1(b.l + 3)} ${n1(rail)} H${n1(b.r - 3)} M${n1(b.l + 3)} ${n1(b.y - 5)} H${n1(b.r - 3)} M${n1(b.l + 3)} ${n1(rail - 3)} V${n1(b.y)} M${n1(b.r - 3)} ${n1(rail - 3)} V${n1(b.y)}`} stroke="#1c1826" strokeWidth="3.2" /><path d={many(n - 1, i => { const x = b.l + 4 + (i + 1) * (b.r - b.l - 8) / n; return `M${n1(x)} ${n1(rail)} V${n1(b.y - 5)}` })} stroke="#1c1826" strokeWidth="1.7" /><path d={many(Math.floor(n / 2), i => dot(b.l + 4 + (i * 2 + 2) * (b.r - b.l - 8) / n, b.y - 23, 2.6))} fill="#1c1826" /><path d={`M${n1(b.l + 1)} ${n1(rail - 1.6)} H${n1(b.r - 1)}`} stroke="#8c91ac" strokeWidth="1.5" />
  </>
}

export const TownHouseArt = memo(function TownHouseArt({ house, w, h, hot = false }: { house: HouseParams; w: number; h: number; hot?: boolean }) {
  const id = useId(), f = useMemo(() => townPixels(house, w, h), [house, w, h]), ink = useMemo(() => townInk(house), [house]), pipe = house.doorPosition === "right" ? f.l + 6 : f.r - 6
  return <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
    <defs>
      <clipPath id={`${id}clip`}><path d={poly(f.wall)} /></clipPath>
      <linearGradient id={`${id}wall`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={ink.wallHigh} /><stop offset=".5" stopColor={ink.wall} /><stop offset="1" stopColor={ink.wallLow} /></linearGradient>
      <linearGradient id={`${id}roof`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={ink.roofHigh} /><stop offset="1" stopColor={ink.roofLow} /></linearGradient>
      <linearGradient id={`${id}shade`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#120e1b" stopOpacity=".5" /><stop offset="1" stopColor="#120e1b" stopOpacity="0" /></linearGradient>
      <linearGradient id={`${id}side`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#161228" stopOpacity="0" /><stop offset="1" stopColor="#161228" stopOpacity=".42" /></linearGradient>
      <pattern id={`${id}brick`} width={BRICK.w} height={BRICK.h} patternUnits="userSpaceOnUse"><path d="M0 .5H24M0 8.5H24M.5 0V8M12.5 8V16" fill="none" stroke={ink.wallDark} strokeOpacity=".55" strokeWidth="1.2" /><path d="M1.6 1.8H23.4M0 9.8H11.6M13.6 9.8H24" fill="none" stroke={ink.wallLight} strokeOpacity=".28" strokeWidth=".9" /></pattern>
      <pattern id={`${id}bare`} width="16" height="12" patternUnits="userSpaceOnUse"><path d="M0 .5H16M0 6.5H16M.5 0V6M8.5 6V12" fill="none" stroke="#4d2c2c" strokeWidth="1.2" /></pattern>
      <pattern id={`${id}tile`} width={TILE.w} height={TILE.h} patternUnits="userSpaceOnUse"><path d={`M0 ${TILE.h - 3} q${TILE.w / 4} 4.4 ${TILE.w / 2} 0 q${TILE.w / 4} 4.4 ${TILE.w / 2} 0`} fill="none" stroke={ink.roofDark} strokeOpacity=".8" strokeWidth="1.6" /><path d={`M${TILE.w / 2} 0 V${TILE.h - 3}`} stroke={ink.roofLight} strokeOpacity=".22" strokeWidth="1.4" /></pattern>
    </defs>
    <Chimneys f={f} ink={ink} />
    <Wall f={f} ink={ink} id={id} house={house} />
    <Roof f={f} ink={ink} id={id} house={house} />
    <path d={box(pipe - 3, f.eaves + 4, pipe + 3, h - 12)} fill="#4a4c60" /><path d={box(pipe - 3, f.eaves + 4, pipe - 1, h - 12)} fill="#8f96b0" /><path d={many(Math.floor((h - f.eaves) / 90), i => box(pipe - 5, f.eaves + 50 + i * 90, pipe + 5, f.eaves + 54 + i * 90))} fill="#2c2b3b" />
    <Windows f={f} ink={ink} house={house} panes={f.windows} />
    {f.shop === "none" ? <><Plinth f={f} ink={ink} /><Windows f={f} ink={ink} house={house} panes={f.panes} />{f.door && <HouseDoor o={f.door} ink={ink} house={house} f={f} />}<path d={box(f.l, h - 4, f.r, h)} fill="#120e1b" opacity=".4" /></> : <ShopFront f={f} ink={ink} house={house} />}
    <Balcony f={f} ink={ink} />
    <Blade f={f} house={house} />
    {hot && f.door && <path d={`M${n1(f.door.l - 7)} ${h} V${n1(f.door.t - 7)} H${n1(f.door.r + 7)} V${h}`} fill="none" stroke="#fff3c4" strokeWidth="4" strokeLinejoin="round" />}
  </svg>
})

/** The light it gives: round its lit windows, on the letters of the shop, and on the wet stones before it. */
export const TownHouseGlow = memo(function TownHouseGlow({ house, w, h }: { house: HouseParams; w: number; h: number }) {
  const id = useId(), f = useMemo(() => townPixels(house, w, h), [house, w, h])
  const lit = [...f.windows, ...f.panes].filter(o => o.lit), low = f.panes.filter(o => o.lit), open = f.door && house.glass !== "dark" && (house.ajar || f.shop !== "none") ? f.door : null, neon = f.shop === "none" ? "#ffcf86" : mix(house.neon ?? "#ffd27a", "#ffcf86", 0.35)
  if (!lit.length && !open) return null
  const halo = [...lit.map(o => rectOf(o)), ...(open ? [rectOf(open)] : [])].join(" "), spill = [...low.map(o => [o.l, o.r] as const), ...(open ? [[open.l, open.r] as const] : [])]
  return <svg aria-hidden="true" className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
    <defs><linearGradient id={`${id}spill`} x1="0" y1={h} x2="0" y2={h + 60} gradientUnits="userSpaceOnUse"><stop offset="0" stopColor={neon} stopOpacity=".5" /><stop offset=".4" stopColor={neon} stopOpacity=".2" /><stop offset="1" stopColor={neon} stopOpacity="0" /></linearGradient></defs>
    {[56, 42, 29, 17, 7].map(wide => <path key={wide} d={halo} fill="none" stroke="#ffb45e" strokeOpacity=".034" strokeWidth={wide} strokeLinejoin="round" />)}<path d={halo} fill="#ffc06a" opacity=".16" />
    <path d={spill.map(([a, b]) => poly([[a, h], [b, h], [b + 22, h + 60], [a - 22, h + 60]])).join(" ")} fill={`url(#${id}spill)`} />
    <ShopSign f={f} house={house} glow /><Blade f={f} house={house} glow />
  </svg>
})
