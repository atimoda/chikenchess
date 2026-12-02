"use client"

import { msg, useT } from "@/lib/i18n"
import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { ChickenPortal, playPortalSound } from '@/components/chicken/chicken-portal'
import type { ChickenEngine } from '@/lib/chicken/engine'
import { portalGate, PORTAL_TRANSITION_MS } from '@/lib/chicken/portal'
import { elementsInWorld, LAYOUT_VERSION, portalPartner, type LayoutElement } from '@/lib/pigchicken/layout'
import { portalTarget } from '@/lib/pigchicken/portal-links'
import { worldPointOnStage } from '@/lib/pigchicken/live-camera'
import { elementRoom, houseRooms } from '@/lib/pigchicken/house-rooms'
import { houseRoomsStore } from '@/lib/pigchicken/house-rooms-store'

// the houses' rooms (lib/pigchicken/house-rooms.ts): a portal that stands inside one is seen only while its house is
// open on this screen and used only by whoever is in there; drawn over the open house
export const useRoomShown = () => useSyncExternalStore(houseRoomsStore.subscribe, () => houseRoomsStore.open, () => houseRoomsStore.open)
export const ROOM_PORTAL_Z = 2
// this browser's players (p1 and the others by their ids) who are in that room (null: outside), and whoever is
// going into or coming out of a portal (the ring stays open for her)
export function roomActors(engine: ChickenEngine | null, extras: ReadonlyMap<string, ChickenEngine>, room: string | null) {
  const out: ChickenEngine[] = []
  const has = (who: string, eng: ChickenEngine) => houseRoomsStore.inRoom(who, room) || eng.getMotionState().state.startsWith('portal')
  if (engine && has('p1', engine)) out.push(engine)
  extras.forEach((eng, who) => { if (has(who, eng)) out.push(eng) })
  return out
}

// where a portal to another Pátio sends her: the page checks the Pátio and opens it (her drawing stays hidden in
// the portal meanwhile), or brings her back out of this portal with the notice
export type PatioPortalTravel = (target: string, portal: { id: string; centre: () => { x: number; y: number } | null }, actor: ChickenEngine) => void

export function PatioPortals({ engine, extras, worldRef, elements, screens, editing, onTravel }: {
  engine: ChickenEngine | null
  extras: React.RefObject<Map<string, ChickenEngine>>
  worldRef: React.RefObject<HTMLDivElement | null>
  elements?: LayoutElement[]
  screens: number
  editing: boolean
  onTravel?: PatioPortalTravel
}) {
  const t = useT()
  const { portals, rooms } = useMemo(() => {
    const shown = elementsInWorld({ v: LAYOUT_VERSION, elements: elements ?? [] }, screens), houses = houseRooms(shown)
    const portals = shown.filter(e => e.kind === 'portal')
    return { portals, rooms: new Map(portals.map(el => [el.id, elementRoom(houses, el)])) }
  }, [elements, screens])
  useRoomShown()
  const actorsIn = useCallback((room: string | null) => () => roomActors(engine, extras.current, room), [engine, extras])
  return <>{portals.map(el => {
    const target = portalTarget(el)
    const destination = target === undefined ? portalPartner(el, portals) : null
    const room = rooms.get(el.id) ?? null
    return <ChickenPortal key={el.id} id={el.id} engine={engine} actors={actorsIn(room)} visible={editing || houseRoomsStore.shows(room)}
      world={{ host: worldRef, x: el.x + el.w / 2, groundY: el.y + el.h - 6, d: el.w, z: room ? ROOM_PORTAL_Z : undefined }}
      enabled={!editing && (target === undefined ? !!destination : !!target && !!onTravel)}
      label={t(el.params.portalLabel ?? msg('Entrar no portal?'))} instructionMode={el.params.portalInstruction}
      onEnter={actor => {
        const box = worldRef.current?.getBoundingClientRect()
        if (!box || editing) return false
        if (target) {
          if (!onTravel) return false
          onTravel(target, { id: el.id, centre: () => {
            const b = worldRef.current?.getBoundingClientRect()
            return b ? worldPointOnStage(b, el.x + el.w / 2, el.y + el.h / 2) : null
          } }, actor)
          return true
        }
        if (!destination) return false
        portalGate(actor, destination.id).block()
        // (the camera runs from this portal to the other one while she comes out of it)
        actor.arriveAtPortal({ ...worldPointOnStage(box, destination.x + destination.w / 2, destination.y + destination.h / 2), durationMs: PORTAL_TRANSITION_MS, glide: true })
        playPortalSound('arrive')
        return true
      }} />
  })}</>
}
