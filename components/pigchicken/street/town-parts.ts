// The front of a house of the style "Rua alemã" (lib/pigchicken/town-front.ts) in pixels, and the shapes its drawings
// share (components/pigchicken/street/). The ground is at y = h.
import { houseRoof, houseWallPolygon, houseWallTexture, type HouseParams } from "@/lib/pigchicken/houses"
import { mix } from "@/lib/pigchicken/sky"
import { TOWN_WALL, townFront } from "@/lib/pigchicken/town-front"
import { box, many, n1, rnd, type XY } from "../art-kit"

export type Rect = { l: number; t: number; r: number; b: number }
export type Pane = Rect & { i: number; lit: boolean; arch: boolean }
export const inset = (b: Rect, x: number, top = x, bottom = x): Rect => ({ l: b.l + x, t: b.t + top, r: b.r - x, b: b.b - bottom })
export const rectOf = (b: Rect) => box(b.l, b.t, b.r, b.b)
/** An opening: straight, or with a round top. */
export function opening({ l, t, r, b }: Rect, arch: boolean) {
  if (!arch) return box(l, t, r, b)
  const rise = Math.min((r - l) / 2, (b - t) * 0.45)
  return `M${n1(l)} ${n1(b)} V${n1(t + rise)} A${n1((r - l) / 2)} ${n1(rise)} 0 0 1 ${n1(r)} ${n1(t + rise)} V${n1(b)} Z`
}

export function townInk(house: HouseParams) {
  const { wall, trim, roofColor, doorColor } = house
  return {
    wall, trim, door: doorColor, roof: roofColor,
    wallHigh: mix(wall, "#2a3160", 0.36), wallLow: mix(wall, "#ffc98a", 0.14), wallDark: mix(wall, "#1d1830", 0.5), wallLight: mix(wall, "#fff0d8", 0.32),
    trimDark: mix(trim, "#4a3b4c", 0.42), trimLight: mix(trim, "#fff8e8", 0.5), trimShade: mix(trim, wall, 0.45),
    roofHigh: mix(roofColor, "#5d6494", 0.3), roofLow: mix(roofColor, "#120e1a", 0.22), roofDark: mix(roofColor, "#120e1c", 0.55), roofLight: mix(roofColor, "#ffd9b0", 0.34),
    doorDark: mix(doorColor, "#0d0a14", 0.5), doorLight: mix(doorColor, "#ffe2b4", 0.26),
  }
}
export type Ink = ReturnType<typeof townInk>

export type Front = ReturnType<typeof townPixels>
export function townPixels(house: HouseParams, w: number, h: number) {
  const f = townFront(house), X = (v: number) => v * w / 100, Y = (v: number) => v * h / 100, seed = house.seed % 997
  const rect = (o: { x: number; y: number; w: number; h: number }): Rect => ({ l: X(o.x - o.w / 2), t: Y(o.y), r: X(o.x + o.w / 2), b: Y(o.y + o.h) })
  const share = { warm: 0.62, blue: 0.24, dark: 0 }[house.glass], shop = house.shop ?? "none"
  const windows: Pane[] = f.windows.map((o, i) => ({ ...rect(o), i, lit: rnd(seed + i, 1) < share, arch: house.windowShape !== "rect" }))
  const panes: Pane[] = f.panes.map((o, i) => ({ ...rect(o), i: i + 40, lit: share > 0 && (shop !== "none" || rnd(seed + i, 2) < share), arch: shop === "none" && house.windowShape !== "rect" }))
  const balcony = f.balcony && { l: X(f.balcony.l), r: X(f.balcony.r), y: Y(f.balcony.y) }
  // the window over a balcony is the door out to it
  if (balcony) for (const o of windows) if (o.l > balcony.l && o.r < balcony.r && o.b > balcony.y - Y(f.storey)) o.b = balcony.y - 5
  return {
    w, h, seed, shop, texture: houseWallTexture(house), roof: houseRoof(house).map(([x, y]) => [X(x), Y(y)] as XY), wall: houseWallPolygon(house).map(([x, y]) => [X(x), Y(y)] as XY),
    l: X(TOWN_WALL.left), r: X(TOWN_WALL.right), eaves: Y(f.eaves), ground: Y(f.ground), storey: Y(f.storey), lines: [...f.storeys.slice(1), ...(house.floors > 1 ? [f.ground] : [])].map(Y),
    windows, panes, door: f.door && rect(f.door), board: f.board && rect(f.board), balcony,
    /** The middle of a gap between two columns of windows, the nearest to the middle of the house. */
    gap: house.windows > 1 ? X(5 + 90 / house.windows * Math.floor(house.windows / 2)) : null,
  }
}

/** A leafy box or a plant: leaves in two tones round (x, y). */
export const tuft = (x: number, y: number, r: number, i: number, count = 7) => many(count, k => {
  const a = -Math.PI * (0.08 + 0.84 * (k + rnd(i, k + 20) * 0.7) / count), len = r * (0.7 + rnd(i, k + 30) * 0.5), px = x + Math.cos(a) * len, py = y + Math.sin(a) * len, sx = -Math.sin(a) * r * 0.2, sy = Math.cos(a) * r * 0.2
  return `M${n1(x)} ${n1(y)} Q${n1((x + px) / 2 + sx)} ${n1((y + py) / 2 + sy)} ${n1(px)} ${n1(py)} Q${n1((x + px) / 2 - sx)} ${n1((y + py) / 2 - sy)} ${n1(x)} ${n1(y)} Z`
})
