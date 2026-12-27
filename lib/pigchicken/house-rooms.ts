// The inside of a house (docs/mechanics/patio/houses.md): a room between its walls, under the lowest point
// of its roof, with one floor for each storey, entered and left through its door with Usar. Whoever is inside is in
// that room only: the floors and walls of the Pátio outside are not hers, and the ones here are no one else's. The
// measures come from the façade's own (lib/pigchicken/houses.ts). The art is in components/pigchicken/house-art.tsx,
// who is where in house-rooms-store.ts, the frame's loop in components/pigchicken/house-doors.tsx.
import { houseOpenings, houseRoof, houseWall, openingGeometry, type HouseParams } from './houses'
import { townStoreys } from './town-front'
import { domeDoors, domeWorldOutline, type DomeParams } from './dome'
import { polygonContains } from '../chicken/hard-shapes'
import { courtShape, defaultCourt, goalTop, type CourtShape } from './football'
import type { LayoutElement } from './layout'

export type RoomRect = { l: number; t: number; r: number; b: number }
// floors: the y of each storey's floor above the ground one, from the top down
export type HouseInterior = { room: RoomRect; door: RoomRect; floors: number[] }
// the same in the world's units, with the house's id
export type HouseRoom = HouseInterior & { id: string; secondDoor?: RoomRect; dome?: DomeParams; outline?: [number, number][]; court?: CourtShape }

// the least height of a storey (in % of the house) for it to have a floor of its own
const STOREY_MIN = 9
// how thick the walls and the ceiling are for what is fired inside, and the ground floor for her (world px)
export const ROOM_WALL = 160

// in % of the house's box; null without a door
export function houseInterior(p: HouseParams): HouseInterior | null {
  const opening = houseOpenings(p).find(o => o.kind === 'door')
  if (!opening) return null
  const d = openingGeometry(p, opening)
  const top = Math.max(...houseRoof(p).map(point => point[1])) + 1
  const first = p.pitch + 10, storey = (94 - first) / p.floors
  const floors: number[] = [], wall = houseWall(p)
  for (const y of p.style === 'town' ? townStoreys(p) : Array.from({ length: p.floors - 1 }, (_, f) => first + (f + 1) * storey)) {
    if (y - (floors.at(-1) ?? top) >= STOREY_MIN && 100 - y >= STOREY_MIN) floors.push(y)
  }
  return { room: { l: wall.left, t: top, r: wall.right, b: wall.bottom }, door: { l: d.left, t: d.y, r: d.right, b: 100 }, floors }
}

type HouseElement = Pick<LayoutElement, 'id' | 'kind' | 'x' | 'y' | 'w' | 'h' | 'rot' | 'layer' | 'solid' | 'hidden' | 'depth' | 'params'>

// a house she can go into: with a door, standing behind the characters, with its floors on and not part of the
// scenery far away
export function houseRoom(el: HouseElement): HouseRoom | null {
  if (el.depth || el.hidden || el.rot) return null
  if (el.layer === 'front' || el.layer === 'frontGhost') return null
  const rect = (r: RoomRect): RoomRect => ({ l: el.x + r.l * el.w / 100, t: el.y + r.t * el.h / 100, r: el.x + r.r * el.w / 100, b: el.y + r.b * el.h / 100 })
  if (el.kind === 'dome' && el.params.dome) {
    const [door, second] = domeDoors(el.params.dome)
    const outline = domeWorldOutline(el.params.dome, el)
    const room = { l: el.x, t: Math.min(...outline.map(([, y]) => y)), r: el.x + el.w, b: el.y + el.h }
    return { id: el.id, room, door: rect(door), secondDoor: second && rect(second), floors: [], dome: el.params.dome, outline }
  }
  // a Quadra de futebol: a room with a fence for walls, seen through from both sides
  if (el.kind === 'court') {
    const court = courtShape(el, el.params.court ?? defaultCourt())
    return { id: el.id, room: court.room, door: court.gate, floors: [], court }
  }
  if (el.kind !== 'house' || !el.params.house || !el.solid) return null
  const inside = houseInterior(el.params.house)
  if (!inside) return null
  return { id: el.id, room: rect(inside.room), door: rect(inside.door), floors: inside.floors.map(y => el.y + y * el.h / 100) }
}

export const houseRooms = (elements: readonly HouseElement[]) => elements.flatMap(el => houseRoom(el) ?? [])

// what of the layout belongs to the room it is placed in: the item racks, the loose items, the Baús, the portals,
// the Quadros de lousa and the Textos (seen and used only by whoever is inside, like the rest of the inside). Items
// and portals must stand wholly between the room's walls with their middle under the ceiling. Quadros de lousa and
// Textos (which are clipped to the room) belong to the room when their centre is inside it (and not in a parallax
// depth of their own). A dome, whose inside shows through its cover, also has the targets, the buttons, the music's
// devices and the platforms and walls that stand wholly in it: a house's façade is behind those.
export const ROOM_KINDS: readonly LayoutElement['kind'][] = ['rack', 'loose', 'chest', 'portal', 'entry', 'spawn', 'chalkboard', 'ball']
export const DOME_SOLIDS: readonly LayoutElement['kind'][] = ['platform', 'terrace', 'pillar', 'ground', 'wall']
export const DOME_KINDS: readonly LayoutElement['kind'][] = ['jukebox', 'vitrola', 'gong', 'resetstone', 'dummy', 'button', ...DOME_SOLIDS]
type Placed = Pick<LayoutElement, 'kind' | 'x' | 'y' | 'w' | 'h'> & { depth?: number; rot?: number; layer?: LayoutElement['layer'] }
export function elementRoom(rooms: readonly HouseRoom[], el: Placed): string | null {
  const domeOnly = DOME_KINDS.includes(el.kind)
  if (!(domeOnly || ROOM_KINDS.includes(el.kind)) || el.depth) return null
  const cx = el.x + el.w / 2, cy = el.y + el.h / 2
  const byCenter = el.kind === 'chalkboard'
  if (DOME_SOLIDS.includes(el.kind)) {
    if (el.layer !== 'back' && el.layer !== 'scene') return null
    // its four corners as it is turned (standing on the dome's floor, a little into it counts)
    const a = (el.rot ?? 0) * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a)
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = i * el.w / 2, y = j * el.h / 2; return [cx + x * cos - y * sin, cy + x * sin + y * cos] })
    return rooms.find(({ outline, room }) => outline && corners.every(([x, y]) => y <= room.b + 8 && polygonContains(outline, x, Math.min(y, room.b - 1))))?.id ?? null
  }
  for (const { id, room, outline, dome, court } of rooms) {
    if (domeOnly && !dome && !court) continue
    if (outline) {
      const points = byCenter ? [cx] : [el.x, el.x + el.w]
      if (points.every(x => polygonContains(outline, x, cy))) return id
      continue
    }
    if (cy <= room.t || cy >= room.b) continue
    if (byCenter ? cx >= room.l && cx <= room.r : el.x >= room.l && el.x + el.w <= room.r) return id
  }
  return null
}

// her feet (world units) and her size
export type RoomBody = { x: number; y: number; scale: number }

// standing at the door: her middle between its sides and her feet on the ground floor (a step above or below it)
function distanceToDoor(door: RoomRect, body: RoomBody) {
  const reach = 10 * body.scale
  return body.x >= door.l - reach && body.x <= door.r + reach && Math.abs(body.y - door.b) <= 26 * body.scale + 4
    ? Math.abs(body.x - (door.l + door.r) / 2) : Infinity
}

export function doorIndex(room: HouseRoom, body: RoomBody): 0 | 1 | null {
  const first = distanceToDoor(room.door, body)
  const second = room.secondDoor ? distanceToDoor(room.secondDoor, body) : Infinity
  return second < first ? 1 : Number.isFinite(first) ? 0 : null
}

function doorDistance(room: HouseRoom, body: RoomBody) {
  const index = doorIndex(room, body)
  return index === null ? Infinity : distanceToDoor(index === 1 ? room.secondDoor! : room.door, body)
}

export const atDoor = (room: HouseRoom, body: RoomBody) => Number.isFinite(doorDistance(room, body))

// the room of the nearest usable door
export function doorAt(rooms: readonly HouseRoom[], body: RoomBody): HouseRoom | null {
  let best: HouseRoom | null = null, bestD = Infinity
  for (const room of rooms) {
    const d = doorDistance(room, body)
    if (d < bestD) { best = room; bestD = d }
  }
  return best
}

// still in the room: something else took her away (a portal, being born again, the house moved) when she is not
export function withinRoom(room: HouseRoom, body: RoomBody) {
  const m = 60 + 40 * body.scale
  if (body.x < room.room.l - m || body.x > room.room.r + m || body.y < room.room.t - m || body.y > room.room.b + m) return false
  if (!room.outline) return true
  // A clinging actor's anchor sits on the edge, and a moving collider is checked with the same leeway as houses.
  const x = Math.max(room.room.l + 0.01, Math.min(room.room.r - 0.01, body.x))
  return polygonContains(room.outline, x, Math.min(room.room.b - 0.01, body.y + m))
}

// One press of Usar for one character (a rising edge that began while she stood at that door): she goes in, or out
// when she is inside that house. Holding Usar while walking up to the door does nothing.
export function createDoorGate() {
  let was = false, armed: string | null = null
  return {
    update(at: string | null, using: boolean): boolean {
      const press = using && !was
      was = using
      // the door has to be met with Usar up
      if (!using) armed = at
      return press && !!at && armed === at
    },
  }
}

// While a player of this screen is inside a house the scenery outside goes dark: how much of its light is left, and
// the CSS filter of a layer of scenery with it (`filter`: the one it already has, 'none' without one)
export const HOUSE_DUSK = 0.4
export const houseDuskFilter = (filter: string, dark: boolean) => (dark ? `${filter === 'none' ? '' : `${filter} `}brightness(${HOUSE_DUSK})` : filter)

// what another browser says of its players (online): the house of each slot ('' outside); null when it is not that
export function cleanNetHouses(raw: unknown): string[] | null {
  if (!Array.isArray(raw) || raw.length > 4) return null
  return raw.every(v => typeof v === 'string' && v.length <= 80) ? (raw as string[]) : null
}

/** What the enemies need of a room to come in (lib/pigchicken/enemy-doors.ts). */
export const roomWays = (room: HouseRoom) => ({ rect: room.room, doors: room.secondDoor ? [room.door, room.secondDoor] : [room.door] })

// the walls of a room as the boxes that stop what is fired inside it (lib/pigchicken/combat.ts Box), its ground floor
// and the floors of its storeys (where what lies inside it rests)
export function roomShotWalls(room: HouseRoom) {
  const { l, t, r, b } = room.room, T = ROOM_WALL
  const wall = (box: RoomRect) => ({ ...box, solid: true, shots: true, notes: true })
  const outline = room.outline
  if (outline) {
    const shell = wall({ l: l - T, t: t - T, r: r + T, b: b + T })
    return { boxes: [{ ...shell, occludedAt: (x: number, y: number) => polygonContains(outline, x, y), topsAt: () => [] }], groundY: b, floors: room.floors }
  }
  return { boxes: [wall({ l: l - T, t: t - T, r: l, b: b + T }), wall({ l: r, t: t - T, r: r + T, b: b + T }), wall({ l: l - T, t: t - T, r: r + T, b: t })], groundY: b, floors: room.floors }
}

// the lines she can stand on besides the storeys' floors: the nets on top of a Quadra's goals
export const roomLedges = (room: HouseRoom) => (room.court ? [goalTop(room.court, 0), goalTop(room.court, 1)] : [])

// For her body the walls and the ceiling are the engine's own limits, moved to the room (`setBounds`); the ground
// floor is a hard slab under it (the engine's `data-chicken-shape`), so she cannot drop through it out of the house.
export function roomFloorSlab(room: HouseRoom): RoomRect {
  const { l, r, b } = room.room, T = ROOM_WALL
  return { l: l - T, t: b, r: r + T, b: b + T }
}
