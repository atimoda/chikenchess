// The enemies and the houses (docs/mechanics/patio/enemies.md, "Inimigos e a porta das casas"): whoever hunts a player who is in
// another room goes for that house's door and passes through it, one at a time. `Target.room` says where each one is.
// Only whoever moves the enemy (the lobby's owner, online) runs this; the others read its room from the network.
import type { ShotRoom, Target } from './combat'
import type { RoomRect } from './house-rooms'

/** s between two enemies through the same house's door. */
export const DOOR_GAP = 0.9
/** How far from the walls an enemy stays inside. */
const WALL_GAP = 26

export type Hunted = { x: number; y: number; room?: string | null }
/** Where an enemy goes. pass: that place is a door, and this takes it through once it is there (false: it has to wait). */
export type FoeWay = { x: number; y: number; pass?: () => boolean }

/** The enemies that live in the Pátio and can be inside a house: the hordes' and the training ones. The Templo's and
 *  the songs' own aliens are everywhere their music is. */
export function hasPlace(t: Pick<Target, 'kind' | 'data'>) {
  if (t.kind === 'zombie') return true
  const d = t.data as { kind?: string } | undefined
  return t.kind === 'alien' && (d?.kind === 'alien' || (d?.kind === 'temple' && 'variant' in d))
}

/** A wall is between this target and whoever is in `room` (none: outside). What has no place of its own (the dummies
 *  and buttons of outside, the Templo's aliens) is reached from everywhere. */
export const wallBetween = (t: Pick<Target, 'kind' | 'data' | 'room'>, room: string | null | undefined) =>
  (!!t.room || hasPlace(t)) && (t.room ?? null) !== (room ?? null)

export function createFoeDoors() {
  let clock = 0
  const free = new Map<string, number>()
  // the height each one walked at outside, where it goes back to
  const outside = new WeakMap<Target, number>()
  const near = (list: readonly Hunted[], x: number, y: number) => {
    let best: Hunted | null = null, dist = Infinity
    for (const p of list) { const d = Math.hypot(p.x - x, p.y - y); if (d < dist) { dist = d; best = p } }
    return best
  }
  return {
    step(dt: number) { clock += dt },
    way(t: Target, x: number, y: number, players: readonly Hunted[], rooms: ReadonlyMap<string, ShotRoom>): FoeWay | null {
      const here = t.room ? rooms.get(t.room) : undefined
      // the house is gone, or has no door any more: it is outside again
      if (t.room && !here) this.leave(t)
      const to = (here && near(players.filter(p => p.room === here.id), x, y)) || near(players, x, y)
      if (!to || (to.room ?? null) === (t.room ?? null)) return to
      const house = here ?? rooms.get(to.room!)
      const doors = house?.doors
      if (!house || !doors?.length) return to
      const middle = (d: RoomRect) => (d.l + d.r) / 2
      const door = doors.reduce((a, b) => Math.abs(middle(b) - x) < Math.abs(middle(a) - x) ? b : a)
      return {
        x: middle(door), y: door.b,
        pass: () => {
          if (clock < (free.get(house.id) ?? 0)) return false
          free.set(house.id, clock + DOOR_GAP)
          if (here) this.leave(t)
          else { outside.set(t, t.y); t.room = house.id; if (t.kind === 'zombie') t.y = house.groundY }
          return true
        },
      }
    },
    leave(t: Target) {
      delete t.room
      if (t.kind === 'zombie') t.y = outside.get(t) ?? t.y
    },
    /** Inside, the walls hold it. */
    hold(t: Target, rooms: ReadonlyMap<string, ShotRoom>): RoomRect | null {
      const r = t.room ? rooms.get(t.room)?.rect : undefined
      return r ? { l: r.l + WALL_GAP, r: r.r - WALL_GAP, t: r.t + WALL_GAP, b: r.b } : null
    },
  }
}
