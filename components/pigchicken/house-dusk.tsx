"use client"

// While one of this browser's players is inside a house (docs/mechanics/patio/houses.md), the rest of the scenery
// goes dark: a veil over the whole world, with the open houses drawn again over it, and the layers in front of the
// characters dimmed by the same amount. The characters, the items and what is fired keep their colours, as with the
// hour's light.
import { useEffect, useMemo, useState, useSyncExternalStore } from "react"
import { elementRoom, HOUSE_DUSK, houseDuskFilter, houseRooms } from "@/lib/pigchicken/house-rooms"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"
import { normalizeHouse } from "@/lib/pigchicken/houses"
import { elementBounds, isChalkElement, type LayoutElement } from "@/lib/pigchicken/layout"
import { DomeDoorArt } from "./dome-art"
import { PlacedHouseArt } from "./house-art"
import { ElementArt } from "./patio-layout"
import { SceneryRegion } from "./scenery-region"

const FADE_MS = 280
export const HOUSE_DUSK_FADE = `${FADE_MS}ms ease`

const useOpenHouses = () => useSyncExternalStore(houseRoomsStore.subscribe, () => houseRoomsStore.open, () => houseRoomsStore.open)

// the filter of a layer drawn in front of the world (ParquinhoForeground)
export function useHouseDuskFilter(filter: string) {
  return houseDuskFilter(filter, useOpenHouses().size > 0)
}

// in the world, over everything of it. lit: the hour's light on the scenery, for the houses drawn again
export function HouseDusk({ elements, lit }: { elements: LayoutElement[]; lit?: React.CSSProperties }) {
  const open = useOpenHouses()
  const dark = open.size > 0
  // it comes and goes softly: in the page a moment before it darkens and a moment after it clears
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    if (dark) { setMounted(true); return }
    const t = setTimeout(() => setMounted(false), FADE_MS)
    return () => clearTimeout(t)
  }, [dark])
  if (!dark && !mounted) return null
  return <div aria-hidden="true" data-house-dusk className="pointer-events-none absolute inset-0" style={{ zIndex: 1 }}>
    <div className="absolute" style={{ left: -4000, right: -4000, top: -6000, bottom: -4000, background: "#05060c", opacity: dark && mounted ? 1 - HOUSE_DUSK : 0, transition: `opacity ${HOUSE_DUSK_FADE}` }} />
    {elements.map(el => (el.kind === "house" || el.kind === "dome") && open.has(el.id) && <div key={el.id} className="absolute" style={{ left: el.x, top: el.y, width: el.w, height: el.h, opacity: el.opacity, ...lit }}>
      {el.kind === "dome" ? <DomeDoorArt el={el} part="interior" /> : <PlacedHouseArt id={el.id} house={el.params.house ?? normalizeHouse(null)} />}
    </div>)}
  </div>
}

// Quadros de lousa and Textos placed inside a house: hidden behind the closed façade, drawn over the open house's
// interior (un-dimmed by HouseDusk and clipped to the room's walls/ceiling/floor) when someone is inside, and always
// shown while the Modo editor is on.
export function HouseRoomArt({ elements, editing, lit }: { elements: LayoutElement[]; editing: boolean; lit?: React.CSSProperties }) {
  const visibleRooms = useSyncExternalStore(houseRoomsStore.subscribe, () => houseRoomsStore.visible, () => houseRoomsStore.visible)
  const items = useMemo(() => {
    const rooms = houseRooms(elements)
    if (!rooms.length) return []
    const byId = new Map(rooms.map(r => [r.id, r]))
    const out: { el: LayoutElement; roomId: string; rect: { l: number; t: number; r: number; b: number }; clipPath?: string }[] = []
    for (const el of elements) {
      if (!isChalkElement(el.kind)) continue
      const roomId = elementRoom(rooms, el)
      const room = roomId ? byId.get(roomId) : undefined
      if (roomId && room) {
        const { l, t } = room.room
        const clipPath = room.outline && `polygon(${room.outline.map(([x, y]) => `${x - l}px ${y - t}px`).join(",")})`
        out.push({ el, roomId, rect: room.room, clipPath })
      }
    }
    return out
  }, [elements])
  const visible = items.filter(({ el, roomId }) => (!el.hidden || editing) && (editing || visibleRooms.has(roomId)))
  if (!visible.length) return null
  return <div aria-hidden="true" data-house-room-art className="pointer-events-none absolute inset-0" style={{ zIndex: 2 }}>
    {visible.map(({ el, rect, clipPath }) => {
      const baseOpacity = el.layer === "frontGhost" ? el.opacity * 0.55 : el.opacity
      return (
        <div key={el.id} className="absolute overflow-hidden" style={{ left: rect.l, top: rect.t, width: rect.r - rect.l, height: rect.b - rect.t, clipPath }}>
          <SceneryRegion
            bounds={elementBounds(el)}
            aria-hidden="true"
            data-patio-el={el.id}
            className="absolute"
            style={{
              left: el.x - rect.l, top: el.y - rect.t, width: el.w, height: el.h,
              opacity: el.hidden ? 0.35 * baseOpacity : baseOpacity,
              outline: el.hidden ? "2px dashed rgba(255,255,255,0.5)" : undefined,
              ...lit,
            }}
          >
            <ElementArt el={el} editing={editing} placed />
          </SceneryRegion>
        </div>
      )
    })}
  </div>
}
