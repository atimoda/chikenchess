// Dortmund at dusk in 1966, seen from its opera's square: the steelworks that never sleep on the horizon, the old town
// with its towers (the brewery's, St. Reinold's, St. Peter's, the television tower, seven years old) and the roofs just
// behind the square. One layer each (lib/pigchicken/cityscape.ts), in the colours the sky has at that depth.
import { memo } from "react"
import { WORLD_GROUND_Y } from "@/lib/pigchicken/world"
import { depthColor, mix, type SkyLook } from "@/lib/pigchicken/sky"
import { CITY_LAYERS, type CityLayer } from "@/lib/pigchicken/cityscape"
import { box, dot, many, n1, oval, poly, rnd } from "./art-kit"

const G = WORLD_GROUND_Y, FOOT = G + 60
type Bits = { solid: string[]; side: string[]; lit: string[]; dim: string[]; line: string[] }
const bits = (): Bits => ({ solid: [], side: [], lit: [], dim: [], line: [] })
const p = (...points: (readonly [number, number])[]) => poly(points as [number, number][])

/** One house of a row: its wall, its roof, a chimney, an antenna, and the windows with somebody home. */
function house(b: Bits, x: number, w: number, h: number, seed: number, detail: number) {
  const top = G - h, kind = Math.floor(rnd(seed, 1) * 3), up = w * (0.28 + rnd(seed, 2) * 0.16)
  b.solid.push(box(x, top, x + w, FOOT))
  if (kind === 0) b.solid.push(p([x - 3, top], [x + w / 2, top - up * 1.25], [x + w + 3, top])) // the gable to the street
  else if (kind === 1) { b.solid.push(p([x - 3, top], [x + w * 0.2, top - up], [x + w * 0.8, top - up], [x + w + 3, top])); b.side.push(p([x + w * 0.8, top - up], [x + w + 3, top], [x + w * 0.62, top])) }
  else b.solid.push(p([x, top], [x + w * 0.1, top - up * 0.8], [x + w * 0.24, top - up * 1.1], [x + w * 0.76, top - up * 1.1], [x + w * 0.9, top - up * 0.8], [x + w, top]))
  const cx = x + w * (0.22 + rnd(seed, 3) * 0.5)
  b.solid.push(box(cx, top - up * 1.25 - 6, cx + 5 + detail * 5, top))
  if (rnd(seed, 4) < 0.35 * detail) { const ax = x + w * 0.7, ay = top - up - 34; b.line.push(`M${n1(ax)} ${n1(top - up * 0.6)} V${n1(ay)} M${n1(ax - 9)} ${n1(ay + 4)} h18 M${n1(ax - 6)} ${n1(ay + 10)} h12`) }
  b.side.push(box(x + w - 2.5, top, x + w, FOOT))
  const cols = Math.max(2, Math.round(w / (22 + detail * 12))), step = w / cols, ww = step * 0.36, wh = ww * 1.5
  for (let y = top + wh * 0.8, row = 0; y < G - 14; y += wh * 2.05, row++) for (let i = 0; i < cols; i++) {
    const d = box(x + step * (i + 0.5) - ww / 2, y, x + step * (i + 0.5) + ww / 2, y + wh), r = rnd(seed * 13 + row * 7 + i, 5)
    if (r < 0.34) b.lit.push(d); else if (r < 0.75) b.dim.push(d)
  }
}
function row(w: number, seed: number, wide: number, low: number, high: number, detail: number, free: readonly (readonly [number, number])[] = []) {
  const b = bits()
  for (let x = -40, i = 0; x < w; i++) {
    const hw = wide * (0.7 + rnd(i, seed) * 0.7), h = low + rnd(i, seed + 1) * (high - low)
    house(b, x, hw + 1, free.some(([l, r]) => x < r && x + hw > l) ? low * 0.72 : h, i * 3 + seed * 101, detail)
    x += hw
  }
  return b
}

/** A headframe over a pit, its two wheels at the top. */
const headframe = (x: number, s: number) => { const at = (dx: number, dy: number) => `${n1(x + dx * s)} ${n1(G - dy * s)}`; return `M${at(-10, 0)} L${at(-5, 104)} M${at(12, 0)} L${at(6, 104)} M${at(-9, 34)} L${at(11, 34)} L${at(-7, 68)} H${n1(x + 8 * s)} M${at(6, 104)} L${at(54, 0)} ` + dot(x - 5 * s, G - 112 * s, 10 * s) + dot(x + 10 * s, G - 112 * s, 10 * s) }

function works(w: number) {
  const b = bits(), wheels: string[] = [], glows: [number, number][] = [], smoke: string[] = []
  b.solid.push(many(Math.ceil(w / 46), i => box(i * 46, G - 26 - rnd(i, 71) * 34, i * 46 + 47, FOOT)))
  for (let x = 620, k = 0; x < w; x += 1180 + rnd(k, 72) * 420, k++) {
    for (let i = 0; i < 5; i++) { const cx = x + i * 38 + (i > 2 ? 120 : 0), h = 168 + rnd(i + k * 9, 73) * 66; b.solid.push(p([cx - 7, G], [cx - 4, G - h], [cx + 4, G - h], [cx + 7, G])); b.lit.push(box(cx - 1.4, G - h - 3, cx + 1.4, G - h)); if (i % 2 === 0) smoke.push(plume(cx, G - h, 0.75 + rnd(i + k, 74) * 0.5)) }
    const f = x + 158
    b.solid.push(p([f - 30, G], [f - 22, G - 92], [f - 8, G - 126], [f + 14, G - 126], [f + 28, G - 92], [f + 34, G]), box(f - 62, G - 44, f + 70, G), p([f + 14, G - 118], [f + 18, G - 126], [f + 92, G - 40], [f + 84, G - 40]))
    glows.push([f, G - 70])
    b.solid.push(box(x + 380, G - 104, x + 468, G), oval(x + 424, G - 104, 44, 9)); b.side.push(many(5, i => box(x + 380 + i * 22 - 0.8, G - 104, x + 380 + i * 22 + 0.8, G)))
    wheels.push(headframe(x + 610, 1.05), headframe(x - 170, 0.86)); b.solid.push(box(x + 570, G - 34, x + 604, G))
  }
  return { b, wheels: wheels.join(" "), glows, smoke: smoke.join(" ") }
}
// smoke leaning with the wind, wider as it goes
const plume = (x: number, y: number, k: number) => `M${n1(x - 3)} ${n1(y)} C${n1(x)} ${n1(y - 40 * k)} ${n1(x + 34 * k)} ${n1(y - 58 * k)} ${n1(x + 96 * k)} ${n1(y - 84 * k)} C${n1(x + 170 * k)} ${n1(y - 112 * k)} ${n1(x + 214 * k)} ${n1(y - 104 * k)} ${n1(x + 262 * k)} ${n1(y - 126 * k)} C${n1(x + 226 * k)} ${n1(y - 70 * k)} ${n1(x + 150 * k)} ${n1(y - 74 * k)} ${n1(x + 104 * k)} ${n1(y - 50 * k)} C${n1(x + 48 * k)} ${n1(y - 30 * k)} ${n1(x + 12 * k)} ${n1(y - 20 * k)} ${n1(x + 3)} ${n1(y)} Z`

/** Where the towers stand, for whoever looks from the square, and how much bigger than their drawing they are. */
const BIG = 1.42, AT = { reinold: 3050 / BIG, peter: 3345 / BIG, television: 3640 / BIG, brewery: 3890 / BIG }
function towers() {
  const b = bits(), { brewery: u, reinold: r, peter: s, television: f } = AT
  // St. Reinold's: a square tower, its bells, and the copper cap with two bulbs
  b.solid.push(box(r - 30, G - 262, r + 30, FOOT), box(r - 34, G - 268, r + 34, G - 258), box(r - 32, G - 176, r + 32, G - 171))
  b.solid.push(`M${r - 33} ${G - 266} C${r - 33} ${G - 304} ${r - 13} ${G - 300} ${r - 13} ${G - 322} L${r - 16} ${G - 332} C${r - 24} ${G - 346} ${r - 6} ${G - 354} ${r - 2} ${G - 414} L${r + 2} ${G - 414} C${r + 6} ${G - 354} ${r + 24} ${G - 346} ${r + 16} ${G - 332} L${r + 13} ${G - 322} C${r + 13} ${G - 300} ${r + 33} ${G - 304} ${r + 33} ${G - 266} Z`)
  b.solid.push(box(r + 28, G - 142, r + 176, FOOT), p([r + 28, G - 142], [r + 42, G - 196], [r + 162, G - 196], [r + 180, G - 142]))
  b.side.push(box(r + 18, G - 258, r + 30, FOOT), many(4, i => p([r + 48 + i * 32, G - 40], [r + 48 + i * 32, G - 104], [r + 56 + i * 32, G - 120], [r + 64 + i * 32, G - 104], [r + 64 + i * 32, G - 40])))
  b.dim.push(many(2, i => p([r - 20 + i * 22, G - 196], [r - 20 + i * 22, G - 236], [r - 12 + i * 22, G - 248], [r - 4 + i * 22, G - 236], [r - 4 + i * 22, G - 196])))
  b.lit.push(dot(r, G - 154, 10)); b.line.push(`M${r} ${G - 154} v-7 M${r} ${G - 154} h5`)
  // St. Peter's: the needle
  b.solid.push(box(s - 24, G - 166, s + 24, FOOT), p([s - 26, G - 164], [s, G - 398], [s + 26, G - 164]), box(s + 20, G - 104, s + 124, FOOT), p([s + 20, G - 104], [s + 30, G - 156], [s + 112, G - 156], [s + 128, G - 104]))
  b.side.push(p([s + 6, G - 164], [s, G - 398], [s + 26, G - 164], [s + 24, G - 100], [s + 8, G - 100])); b.dim.push(box(s - 8, G - 150, s + 4, G - 112))
  // the Union brewery, the only tower block there is, its letter lit on the roof
  b.solid.push(box(u - 96, G - 150, u + 96, FOOT), box(u - 60, G - 214, u + 60, G - 150), box(u - 40, G - 262, u + 40, G - 214))
  b.dim.push(many(9, i => box(u - 86 + i * 20, G - 140, u - 78 + i * 20, G - 40)), many(5, i => box(u - 48 + i * 21, G - 206, u - 40 + i * 21, G - 160)))
  // the television tower: a needle with a crown where one eats turning around
  b.solid.push(p([f - 9, G], [f - 4, G - 356], [f + 4, G - 356], [f + 9, G]), p([f - 26, G - 322], [f + 26, G - 322], [f + 34, G - 342], [f + 29, G - 360], [f - 29, G - 360], [f - 34, G - 342]), box(f - 15, G - 374, f + 15, G - 358), box(f - 3, G - 474, f + 3, G - 372), box(f - 5, G - 420, f + 5, G - 408))
  b.lit.push(box(f - 31, G - 347, f + 31, G - 343)); b.side.push(p([f + 2, G], [f + 1, G - 322], [f + 4, G - 322], [f + 9, G]))
  return { b, letter: [u, G - 286] as const, beacons: [[f, G - 476], [f - 14, G - 376], [f + 14, G - 376]] as const }
}

const Bitwise = ({ b, wall, light, dim }: { b: Bits; wall: string; light: string; dim: number }) => <>
  <path d={b.solid.join(" ")} fill={wall} />
  <path d={b.side.join(" ")} fill={mix(wall, "#0c0a18", 0.22)} />
  <path d={b.dim.join(" ")} fill={mix(wall, "#0c0a18", dim)} />
  <path d={b.lit.join(" ")} fill={light} />
  {b.line.length > 0 && <path d={b.line.join(" ")} stroke={wall} strokeWidth={2} fill="none" />}
</>

/** One layer in the colours of this sky, with the haze that rises from its feet. */
export const CityscapeArt = memo(function CityscapeArt({ layer, w, look, id }: { layer: CityLayer; w: number; look: SkyLook; id: string }) {
  const depth = CITY_LAYERS.find(l => l.id === layer)!.p, amount = Math.min(1, look.hazeAmount), top = G - 170
  return <>
    <Layer layer={layer} w={w} wall={mix(depthColor(look, depth), look.haze, amount * Math.max(0, depth - 0.4) * 0.5)} haze={look.haze} id={id} />
    <defs><linearGradient id={`${id}haze`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={look.haze} stopOpacity="0" /><stop offset="1" stopColor={look.haze} stopOpacity={(0.1 + depth * 0.4) * amount} /></linearGradient></defs>
    <rect x={0} y={top} width={w} height={FOOT - top} fill={`url(#${id}haze)`} />
  </>
})
function Layer({ layer, w, wall, haze, id }: { layer: CityLayer; w: number; wall: string; haze: string; id: string }) {
  if (layer === "works") {
    const { b, wheels, glows, smoke } = works(w)
    return <>
      <defs><radialGradient id={`${id}fire`}><stop offset="0" stopColor="#ff8a3c" stopOpacity=".62" /><stop offset=".4" stopColor="#ff6a34" stopOpacity=".22" /><stop offset="1" stopColor="#ff6a34" stopOpacity="0" /></radialGradient></defs>
      {glows.map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx={330} ry={210} fill={`url(#${id}fire)`} />)}
      <path d={smoke} fill={mix(haze, "#ffb27a", 0.25)} opacity=".5" />
      <Bitwise b={b} wall={wall} light="#ff9d52" dim={0.2} />
      <path d={wheels} stroke={wall} strokeWidth={4} fill="none" strokeLinejoin="round" />
    </>
  }
  if (layer === "town") {
    const t = towers(), b = row(w, 81, 74, 84, 158, 0.25)
    return <>
      <g transform={`translate(0 ${n1(G - G * BIG)}) scale(${BIG})`}><Bitwise b={t.b} wall={mix(wall, "#2b2440", 0.12)} light="#ffd59a" dim={0.3} />
      <path d={`M${t.letter[0] - 13} ${t.letter[1] - 16} v20 a13 13 0 0 0 26 0 v-20`} stroke="#ffd98c" strokeWidth={7} fill="none" /><ellipse cx={t.letter[0]} cy={t.letter[1]} rx={46} ry={40} fill={`url(#${id}sign)`} />
      <defs><radialGradient id={`${id}sign`}><stop offset="0" stopColor="#ffc86e" stopOpacity=".42" /><stop offset="1" stopColor="#ffc86e" stopOpacity="0" /></radialGradient></defs>
      {t.beacons.map(([x, y]) => <circle key={`${x}`} cx={x} cy={y} r={2.8} fill="#ff5a48" />)}</g>
      <Bitwise b={b} wall={wall} light="#f3bd80" dim={0.16} />
    </>
  }
  return <Bitwise b={row(w, 91, 104, 84, 168, 1, [[3400, 4150]])} wall={wall} light="#ffcf8a" dim={0.3} />
}
