// The houses of the style "Rua alemã" (lib/pigchicken/houses.ts): the front of a house in a German street of the
// sixties, wall to wall with the next one. The shops are at the bottom, the storeys over them have the same windows, and
// there may be a balcony. Everything in % of the house's box, shared by the art (components/pigchicken/street/), the
// floors one stands on and the inside of the house. Pure.
import { msg } from '../i18n'
import type { HouseOpening, HouseParams } from './houses'

export const HOUSE_SHOPS = {
  none: msg('Sem loja'), cafe: msg('Café'), hats: msg('Chapelaria'), cinema: msg('Cinema'), music: msg('Casa de música'), flowers: msg('Floricultura'),
} as const
export type HouseShop = keyof typeof HOUSE_SHOPS
/** What only this style has: a shop with its lit sign, a balcony over it, and a door somebody left open. */
export type TownParams = { shop: HouseShop; sign: string; neon: string; balcony: boolean; ajar: boolean }
export const SIGN_MAX = 14
/** What each shop writes over its window until somebody writes something else, and the colour of its light. */
export const SHOP_SIGNS: Record<HouseShop, readonly [sign: string, neon: string]> = {
  none: ['', '#ffd27a'], cafe: ['CAFÉ', '#ff6f91'], hats: ['HÜTE', '#ffc85a'], cinema: ['LICHTSPIELE', '#6fe6dc'], music: ['MUSIKHAUS', '#ff8b55'], flowers: ['BLUMEN', '#ff6f7d'],
}

/** The walls go almost from side to side: the next house begins where this one ends. */
export const TOWN_WALL = { left: 1, right: 99, bottom: 100 } as const
type Box = { x: number; y: number; w: number; h: number }
export type TownFront = {
  eaves: number
  /** The top of the ground floor, and of every storey over it from the top down (the first one is the eaves). */
  ground: number; storeys: number[]; storey: number
  windows: (Box & { floor: number; col: number })[]
  door: Box | null
  /** The windows of the ground floor: a shop's, or the rooms'. */
  panes: Box[]
  /** The board with the shop's name, over its window. */
  board: Box | null
  balcony: { l: number; r: number; y: number } | null
}

const TOP = 3
export const townShop = (p: HouseParams): HouseShop => p.shop ?? 'none'
export function townFront(p: HouseParams): TownFront {
  const shop = townShop(p) !== 'none', eaves = p.pitch + TOP, k = shop ? 1.5 : 1.36, size = p.windowSize / 100
  const storey = (100 - eaves) / (p.floors - 1 + k), high = storey * k, ground = 100 - high
  const storeys = Array.from({ length: p.floors - 1 }, (_, i) => eaves + i * storey)
  const cols = p.windows, step = 90 / Math.max(1, cols), w = Math.min(14, step * 0.54) * size, h = Math.min(storey * 0.8, storey * 0.6 * size)
  const at = (col: number) => 5 + step * (col + 0.5)
  const windows = storeys.flatMap((y, floor) => Array.from({ length: cols }, (_, col) => ({ x: at(col), y: y + storey * 0.55 - h / 2, w, h, floor, col })))
  const doorW = shop ? 15 : 14, doorX = { left: 4 + doorW / 2 + 2, center: 50, right: 96 - doorW / 2 - 2 }[p.doorPosition]
  const door = p.door ? { x: doorX, y: ground + high * (shop ? 0.27 : 0.2), w: doorW, h: high * (shop ? 0.73 : 0.8) } : null
  const free = door ? [[5, door.x - doorW / 2 - 3], [door.x + doorW / 2 + 3, 95]].filter(([l, r]) => r - l > 8) : [[5, 95]]
  const panes: Box[] = shop
    ? free.map(([l, r]) => ({ x: (l + r) / 2, y: ground + high * 0.27, w: r - l, h: high * 0.6 }))
    : Array.from({ length: cols }, (_, col) => ({ x: at(col), y: ground + high * 0.23, w, h: high * 0.44 })).filter(b => !door || Math.abs(b.x - door.x) > (b.w + door.w) / 2 + 2)
  const board = shop ? { x: 50, y: ground + high * 0.045, w: 92, h: high * 0.165 } : null
  // the balcony: over the shop (or the door), in front of the middle windows
  const over = windows.filter(o => o.floor === storeys.length - 1), mid = over.slice(Math.floor((over.length - 1) / 2), Math.floor(over.length / 2) + 1)
  const balcony = p.balcony && mid.length ? { l: mid[0].x - w / 2 - 4.5, r: mid.at(-1)!.x + w / 2 + 4.5, y: ground } : null
  return { eaves, ground, storeys, storey, windows, door, panes, board, balcony }
}

/** The windows and the door as every other house has them, for its floors and its inside. */
export function townOpenings(p: HouseParams): HouseOpening[] {
  const f = townFront(p), open = (kind: 'window' | 'door', { x, y, w, h }: Box): HouseOpening => ({ kind, shape: kind === 'door' ? p.doorShape : p.windowShape, x, y, w, h })
  return [...f.windows.map(o => open('window', o)), ...f.panes.map(o => open('window', o)), ...(f.door ? [open('door', f.door)] : [])]
}

/** The floors of the front: the roof, the cornice, every sill, the board of the shop or the lintel of the door, the balcony
 * and the pavement. */
export function townFloors(p: HouseParams): { id: string; points: [number, number][] }[] {
  const f = townFront(p), level = (id: string, l: number, r: number, y: number) => ({ id, points: [[l, y], [r, y]] as [number, number][] })
  return [
    ...(p.roof === 'gable' || p.roof === 'stepped' || p.roof === 'flat' ? [] : [level('cornice', TOWN_WALL.left - 1, TOWN_WALL.right + 1, f.eaves)]),
    ...f.windows.filter(o => !f.balcony || o.floor < f.storeys.length - 1 || o.x < f.balcony.l || o.x > f.balcony.r).map(o => level(`sill-${o.floor}-${o.col}`, o.x - o.w / 2 - 2, o.x + o.w / 2 + 2, o.y + o.h)),
    ...(f.balcony ? [level('balcony', f.balcony.l, f.balcony.r, f.balcony.y)] : []),
    ...(f.board ? [level('board', f.board.x - f.board.w / 2, f.board.x + f.board.w / 2, f.board.y)] : f.door ? [level('lintel', f.door.x - f.door.w / 2 - 2, f.door.x + f.door.w / 2 + 2, f.door.y - 2)] : []),
    ...(f.board ? [] : f.panes.map((o, i) => level(`pane-${i}`, o.x - o.w / 2 - 2, o.x + o.w / 2 + 2, o.y + o.h))),
    level('base', TOWN_WALL.left, TOWN_WALL.right, 100),
  ]
}
/** A house whose windows and shop give light (its light is drawn apart, out of the hour's shade). */
export const shiningHouse = (el: { kind: string; params: { house?: HouseParams } }) => el.kind === 'house' && el.params.house?.style === 'town' && el.params.house.roof !== 'parapet' && el.params.house.glass !== 'dark'
/** The y of the floors between the storeys, inside. */
export const townStoreys = (p: HouseParams) => { const f = townFront(p); return [...f.storeys.slice(1), ...(p.floors > 1 ? [f.ground] : [])] }

const bool = (v: unknown, d = false) => typeof v === 'boolean' ? v : d
const text = (v: unknown, d: string) => typeof v === 'string' ? v.replace(/\s+/g, ' ').slice(0, SIGN_MAX) : d
export function normalizeTown(raw: Partial<TownParams>, preset: Partial<TownParams>): TownParams {
  const shop = typeof raw.shop === 'string' && Object.hasOwn(HOUSE_SHOPS, raw.shop) ? raw.shop : preset.shop ?? 'none', [sign, neon] = SHOP_SIGNS[shop]
  return { shop, sign: text(raw.sign, preset.shop === shop ? preset.sign ?? sign : sign), neon: typeof raw.neon === 'string' && /^#[0-9a-f]{6}$/i.test(raw.neon) ? raw.neon.toLowerCase() : neon, balcony: bool(raw.balcony, preset.balcony), ajar: bool(raw.ajar, preset.ajar) }
}
