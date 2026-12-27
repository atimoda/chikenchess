"use client"

import { createContext, useContext, useMemo, useSyncExternalStore } from "react"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"

export const RoomCamera = createContext<string | null>(null)

export function useCameraRooms(includeDomes = false) {
  const player = useContext(RoomCamera)
  const all = useSyncExternalStore(houseRoomsStore.subscribe, () => includeDomes ? houseRoomsStore.visible : houseRoomsStore.open, () => includeDomes ? houseRoomsStore.visible : houseRoomsStore.open)
  const room = useSyncExternalStore(houseRoomsStore.subscribe, () => player ? houseRoomsStore.roomOf(player) : null, () => null)
  const domes = useSyncExternalStore(houseRoomsStore.subscribe, () => houseRoomsStore.domes, () => houseRoomsStore.domes)
  return useMemo(() => {
    if (!player) return all
    const rooms = new Set(includeDomes ? domes : undefined)
    if (room) rooms.add(room)
    return rooms
  }, [player, all, room, domes, includeDomes])
}

/** The rooms the players of this camera are in, the Quadras (which hide nothing) included. */
export function useCameraOccupied() {
  const player = useContext(RoomCamera)
  const all = useSyncExternalStore(houseRoomsStore.subscribe, () => houseRoomsStore.occupied, () => houseRoomsStore.occupied)
  const room = useSyncExternalStore(houseRoomsStore.subscribe, () => player ? houseRoomsStore.roomOf(player) : null, () => null)
  return useMemo(() => player ? new Set(room ? [room] : []) : all, [player, all, room])
}
