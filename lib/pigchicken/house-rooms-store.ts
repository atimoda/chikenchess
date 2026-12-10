// Who is inside which house, on this browser (the rules are in lib/pigchicken/house-rooms.ts). `inside`: this
// browser's players ('p1', 'p2'…) by the house they are in; `net`: the other browsers' players (`pid:slot`), as each
// browser says (lib/chicken/online-room.ts). A house is open on this screen, its façade gone and its inside shown,
// while one of this browser's players is in it; whoever is inside a closed one is hidden behind its façade. While the
// first player, whom the camera follows, is inside a house, the screen looks into the houses: whoever is not in a
// house open here (outside, or in a closed one) is out of sight, this browser's other players included.
const FIRST = 'p1'
const inside = new Map<string, string>()
const net = new Map<string, string>()
// the doors a player of this browser stands at (the door shows it), and whose door each one is
let doors: ReadonlySet<string> = new Set()
let doorBy: ReadonlyMap<string, string> = new Map()
let open: ReadonlySet<string> = new Set()
// the Modo editor is on: everything inside every house shows
let editing = false
const listeners = new Set<() => void>()

const changed = () => {
  open = new Set(inside.values())
  listeners.forEach(fn => fn())
}

export const houseRoomsStore = {
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } },
  /** the house this browser's player is in */
  roomOf: (who: string) => inside.get(who) ?? null,
  /** the houses open on this screen */
  get open() { return open },
  isOpen: (house: string) => open.has(house),
  /** what lies in this room (none: outside) is seen on this screen: its house is open here, or the Modo editor is on */
  shows: (room: string | null | undefined) => !room || editing || open.has(room),
  /** this browser's player `who` is in this room (none: outside), where what lies there is hers to take or use */
  inRoom: (who: string, room: string | null | undefined) => (inside.get(who) ?? null) === (room || null),
  get editing() { return editing },
  atDoor: (house: string) => doors.has(house),
  /** the door this browser's player `who` stands at, where Usar takes her in or out (none: null) */
  doorOf: (who: string) => doorBy.get(who) ?? null,
  /** this browser's players in their houses, by player */
  get inside(): ReadonlyMap<string, string> { return inside },
  /** the screen looks into the houses: its first player is inside one */
  get indoors() { return inside.has(FIRST) },
  /** this browser's player `who` is out of sight: outside while the screen looks into the houses */
  localHidden: (who: string) => inside.has(FIRST) && !inside.has(who),
  /** another browser's player is out of sight: inside a house that is closed on this screen, or outside while the
   * screen looks into the houses */
  netHidden(pid: number, slot: number) { const house = net.get(`${pid}:${slot}`); return house ? !open.has(house) : inside.has(FIRST) },
  netRoom: (pid: number, slot: number) => net.get(`${pid}:${slot}`) ?? null,
}

export function setHouseRoom(who: string, house: string | null) {
  if ((inside.get(who) ?? null) === house) return
  if (house) inside.set(who, house); else inside.delete(who)
  changed()
}

/** the door each of this browser's players stands at, by player */
export function setHouseDoors(at: ReadonlyMap<string, string>) {
  if (at.size === doorBy.size && [...at].every(([who, house]) => doorBy.get(who) === house)) return
  doorBy = new Map(at); doors = new Set(at.values())
  listeners.forEach(fn => fn())
}

export function setHouseEditing(on: boolean) {
  if (on === editing) return
  editing = on
  listeners.forEach(fn => fn())
}

/** everyone of this browser is outside again (another Pátio) */
export function clearHouseRooms() {
  if (!inside.size && !doors.size) return
  inside.clear(); doors = new Set(); doorBy = new Map()
  changed()
}

/** what another browser says of its players: the house of each slot ('' outside); null when it left */
export function setNetHouseRooms(pid: number, slots: readonly string[] | null) {
  let any = false
  for (const key of [...net.keys()]) if (key.startsWith(`${pid}:`)) { net.delete(key); any = true }
  slots?.forEach((house, slot) => { if (house) { net.set(`${pid}:${slot}`, house); any = true } })
  if (any) listeners.forEach(fn => fn())
}

export function clearNetHouseRooms() {
  if (!net.size) return
  net.clear()
  listeners.forEach(fn => fn())
}
