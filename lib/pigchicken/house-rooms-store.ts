// Who is inside which house, on this browser (the rules are in lib/pigchicken/house-rooms.ts). `inside`: this
// browser's players ('p1', 'p2'…) by the house they are in; `net`: the other browsers' players (`pid:slot`), as each
// browser says (lib/chicken/online-room.ts). A house is open on this screen, its façade gone and its inside shown,
// while one of this browser's players is in it. Domes also show their contents through their foreground shell. While the
// first player, whom the camera follows, is inside a house, the screen looks into the houses: whoever is not in a
// house open here (outside, or in a closed one) is out of sight, this browser's other players included.
const FIRST = 'p1'
const inside = new Map<string, string>()
const net = new Map<string, string>()
// the doors a player of this browser stands at (the door shows it), and whose door each one is
let doors: ReadonlyMap<string, number> = new Map()
let doorBy: ReadonlyMap<string, string> = new Map()
let open: ReadonlySet<string> = new Set()
let ghostRoom: string | null = null
let domes: ReadonlySet<string> = new Set()
// the rooms with a fence for walls (the Quadras de futebol): whoever is inside sees out and is seen from outside, so
// for the screen they are outside too. Only the doors, the floors and what is fired treat them as a room
let clear: ReadonlySet<string> = new Set()
let occupied: ReadonlySet<string> = new Set()
// the room with shut walls a player is in
const shut = (room: string | null | undefined) => (room && !clear.has(room) ? room : undefined)
const shutOf = (who: string) => shut(inside.get(who))
let visible: ReadonlySet<string> = new Set()
// the Modo editor is on: everything inside every house shows
let editing = false
const listeners = new Set<() => void>()

const updateVisible = () => {
  visible = new Set([...open, ...domes])
  listeners.forEach(fn => fn())
}

const changed = () => {
  occupied = new Set([...inside.values(), ...(ghostRoom ? [ghostRoom] : [])])
  open = new Set([...occupied].filter(room => !clear.has(room)))
  updateVisible()
}

export const houseRoomsStore = {
  subscribe(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn) } },
  /** the house this browser's player is in */
  roomOf: (who: string) => inside.get(who) ?? null,
  /** the same, but a Quadra (a fence, seen through) counts as outside */
  shutRoomOf: (who: string) => shutOf(who) ?? null,
  /** the rooms with someone of this browser inside, the Quadras included */
  get occupied() { return occupied },
  /** the houses open on this screen */
  get open() { return open },
  get visible() { return visible },
  get domes() { return domes },
  showsFrom: (who: string, room: string | null | undefined) => !room || editing || inside.get(who) === room || domes.has(room),
  sameRoom: (viewer: string, who: string) => shutOf(viewer) === shutOf(who),
  sameNetRoom: (viewer: string, pid: number, slot: number) => shutOf(viewer) === shut(net.get(`${pid}:${slot}`)),
  isOpen: (house: string) => open.has(house),
  /** Outside, an open house, a dome whose shell renders over the contents, or a room in the editor. */
  shows: (room: string | null | undefined) => !room || editing || visible.has(room),
  /** An enemy in this room (none: outside) is in sight of `viewer` (null: this screen, whose camera follows the first
   *  player): from inside a house, only who came in is. */
  showsFoe: (viewer: string | null, room: string | null | undefined) => editing || (shut(room)
    ? viewer ? inside.get(viewer) === room || domes.has(room!) && !shutOf(viewer) : shutOf(FIRST) ? open.has(room!) : visible.has(room!)
    : !shutOf(viewer ?? FIRST)),
  /** this browser's player `who` is in this room (none: outside), where what lies there is hers to take or use */
  inRoom: (who: string, room: string | null | undefined) => (inside.get(who) ?? null) === (room || null),
  get editing() { return editing },
  atDoor: (house: string) => doors.has(house),
  doorHighlights: (house: string) => doors.get(house) ?? 0,
  /** the door this browser's player `who` stands at, where Usar takes her in or out (none: null) */
  doorOf: (who: string) => doorBy.get(who) ?? null,
  /** this browser's players in their houses, by player */
  get inside(): ReadonlyMap<string, string> { return inside },
  /** the screen looks into the houses: its first player is inside one */
  get indoors() { return !!shutOf(FIRST) },
  /** this browser's player `who` is out of sight: outside while the screen looks into the houses */
  localHidden: (who: string) => !!shutOf(FIRST) && !shutOf(who),
  /** A remote player inside a room appears when this screen opens that room. */
  netHidden(pid: number, slot: number) { const house = shut(net.get(`${pid}:${slot}`)); return house ? !open.has(house) : !!shutOf(FIRST) },
  netRoom: (pid: number, slot: number) => net.get(`${pid}:${slot}`) ?? null,
}

/** the rooms whose inside always shows; fenced: the ones among them seen through both ways (the Quadras) */
export function setVisibleDomes(ids: readonly string[], fenced: readonly string[] = []) {
  if (ids.length === domes.size && ids.every(id => domes.has(id)) && fenced.length === clear.size && fenced.every(id => clear.has(id))) return
  domes = new Set(ids); clear = new Set(fenced)
  changed()
}

// The recording camera can see a room without making the recorder a gameplay occupant.
export function setGhostRoom(room: string | null) {
  if (room === ghostRoom) return
  ghostRoom = room
  changed()
}

export function setHouseRoom(who: string, house: string | null) {
  if ((inside.get(who) ?? null) === house) return
  if (house) inside.set(who, house); else inside.delete(who)
  changed()
}

/** the door each of this browser's players stands at, by player */
export function setHouseDoors(at: ReadonlyMap<string, string>, indices: ReadonlyMap<string, number> = new Map()) {
  const next = new Map<string, number>()
  for (const [who, house] of at) next.set(house, (next.get(house) ?? 0) | (1 << (indices.get(who) ?? 0)))
  if (at.size === doorBy.size && [...at].every(([who, house]) => doorBy.get(who) === house)
    && next.size === doors.size && [...next].every(([house, mask]) => doors.get(house) === mask)) return
  doorBy = new Map(at); doors = next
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
  inside.clear(); doors = new Map(); doorBy = new Map()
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
