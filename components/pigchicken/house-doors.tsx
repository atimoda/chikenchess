"use client"

// Going into the Pátio's houses and out of them (docs/mechanics/patio/houses.md): once a frame, each of
// this browser's players standing at a house's door with Usar goes in, or out when inside; whoever is taken away
// from a room (a portal, the house moved or lost its door) is outside again. The Modo editor changes none of it:
// whoever is inside stays inside, and the door still takes her in and out. Her engine reads only
// that room's floors and walls once they are in the page (components/pigchicken/patio-layout.tsx). The rules are in
// lib/pigchicken/house-rooms.ts, who is where in house-rooms-store.ts. Coming out of a portal that stands inside a
// house (a pair's other portal, a Portal de nascimento, the entry portal) puts her inside it, and out of one outside
// puts her out.
import { useEffect, useMemo, useRef } from "react"
import type { ChickenEngine } from "@/lib/chicken/engine"
import { refreshChickenPlatforms } from "@/lib/chicken/platform-geometry"
import { cancelGameFrame, requestGameFrame } from "@/lib/game-frame"
import { atDoor, createDoorGate, doorAt, doorIndex, elementRoom, houseRooms, withinRoom, type HouseRoom } from "@/lib/pigchicken/house-rooms"
import { clearHouseRooms, houseRoomsStore, setHouseDoors, setHouseEditing, setHouseRoom, setVisibleDomes } from "@/lib/pigchicken/house-rooms-store"
import { elementsInWorld, LAYOUT_VERSION, type LayoutElement } from "@/lib/pigchicken/layout"
import { liveCamera } from "@/lib/pigchicken/live-camera"

export function HouseDoors({ engine, extras, elements, screens, editing }: {
  engine: ChickenEngine | null
  extras: React.RefObject<Map<string, ChickenEngine>>
  elements?: LayoutElement[]
  screens: number
  editing: boolean
}) {
  const { rooms, portals } = useMemo(() => {
    const shown = elementsInWorld({ v: LAYOUT_VERSION, elements: elements ?? [] }, screens), rooms = houseRooms(shown)
    // every portal's middle and the room it stands in (null: outside)
    const portals = shown.filter(el => el.kind === "portal" || el.kind === "entry" || el.kind === "spawn")
      .map(el => ({ x: el.x + el.w / 2, y: el.y + el.h / 2, room: elementRoom(rooms, el) }))
    return { rooms, portals }
  }, [elements, screens])
  const live = useRef({ rooms, portals })
  live.current = { rooms, portals }
  useEffect(() => { setHouseEditing(editing) }, [editing])
  useEffect(() => { setVisibleDomes(rooms.filter(room => room.dome || room.court).map(room => room.id), rooms.filter(room => room.court).map(room => room.id)) }, [rooms])
  useEffect(() => () => setVisibleDomes([]), [])

  useEffect(() => {
    if (!engine) return
    const gates = new Map<string, ReturnType<typeof createDoorGate>>()
    // the room each engine reads now
    const applied = new Map<ChickenEngine, string | null>()
    // whether each one was coming out of a portal last frame
    const arriving = new Map<string, boolean>()
    let byId = new Map<string, HouseRoom>(), mapped: HouseRoom[] | null = null
    let raf = 0
    const frame = (now: number) => {
      raf = requestGameFrame(frame)
      const { rooms, portals } = live.current
      if (mapped !== rooms) { mapped = rooms; byId = new Map(rooms.map(room => [room.id, room])) }
      const actors: [string, ChickenEngine][] = [["p1", engine], ...extras.current.entries()]
      const doors = new Map<string, string>(), indices = new Map<string, number>()
      for (const [who, eng] of actors) {
        const st = eng.getMotionState()
        const body = { x: st.x + liveCamera.x, y: st.y - liveCamera.y, scale: st.scale }
        const busy = st.state === "portal" || st.state === "portalArrival"
        let cur = houseRoomsStore.roomOf(who)
        // she just came out of a portal: she is in the room of the portal she is at (none: outside)
        const arrived = arriving.get(who) && st.state !== "portalArrival"
        arriving.set(who, st.state === "portalArrival")
        if (arrived) {
          let near: (typeof portals)[number] | null = null, best = 160 * Math.max(1, st.scale)
          for (const p of portals) { const d = Math.hypot(p.x - body.x, p.y - body.y); if (d < best) { best = d; near = p } }
          if (near && near.room !== cur && (!near.room || byId.has(near.room))) { setHouseRoom(who, near.room); cur = near.room }
        }
        let room = cur ? byId.get(cur) ?? null : null
        if (cur && (!room || !withinRoom(room, body))) { setHouseRoom(who, null); cur = null; room = null }
        const at = busy || !st.grounded ? null : room ? (atDoor(room, body) ? room : null) : doorAt(rooms, body)
        let gate = gates.get(who)
        if (!gate) { gate = createDoorGate(); gates.set(who, gate) }
        const index = at ? doorIndex(at, body) : null
        if (gate.update(at && index !== null ? `${at.id}:${index}` : null, eng.peekUse(now)) && at) setHouseRoom(who, cur ? null : at.id)
        if (at && index !== null) { doors.set(who, at.id); indices.set(who, index) }
        const want = houseRoomsStore.roomOf(who)
        if (want !== (applied.get(eng) ?? null)) {
          // going in waits for the room's floors and walls to be in the page
          if (!want || document.querySelector(`[data-chicken-room="${CSS.escape(want)}"]`)) {
            eng.setRoom(want); applied.set(eng, want); refreshChickenPlatforms()
          }
        }
      }
      for (const who of [...houseRoomsStore.inside.keys()]) if (!actors.some(([id]) => id === who)) setHouseRoom(who, null)
      setHouseDoors(doors, indices)
    }
    raf = requestGameFrame(frame)
    return () => {
      cancelGameFrame(raf)
      applied.forEach((_, eng) => eng.setRoom(null))
      clearHouseRooms()
    }
  }, [engine, extras])

  return null
}
