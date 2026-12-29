// Where the globe's ranking board stands (components/chicken/ranking-board.tsx): over the portal, or where the player
// dragged it to. The dragged place is kept as a share of the free room (0 to 1 each way), so it is always whole on the
// screen, whatever its size.
export const BOARD_W = 132, BOARD_H = 264
// room between the board and the portal, and what a dragged board leaves free at the bottom (the footer's buttons)
const GAP = 20, FOOT = 60
const STORE = 'chickenchess:globe-ranking-place'

export type BoardPlace = { x: number; y: number }
/** left, bottom: px from the screen's corner; k: the board's scale. */
export type BoardSpot = { left: number; bottom: number; k: number }
type Portal = { d: number; right: number; bottom: number }

const share = (v: number) => Math.min(1, Math.max(0, v))

const baseScale = (width: number) => (width < 768 ? 0.64 : 1)
const room = (width: number, height: number, k: number) => ({ x: Math.max(0, width - BOARD_W * k), y: Math.max(0, height - FOOT - BOARD_H * k) })

/** Over the portal (null: it does not fit there). */
export function homeSpot(width: number, height: number, portal: Portal): BoardSpot | null {
  const bottom = portal.bottom + portal.d + GAP
  // smaller with the phones' portal, and on low screens, where the lobbies come down to it
  const k = Math.min(baseScale(width), (height - bottom - 150) / BOARD_H)
  return k < 0.5 ? null : { left: width - portal.right - portal.d / 2 - (BOARD_W * k) / 2, bottom, k }
}

export function placedSpot(width: number, height: number, place: BoardPlace): BoardSpot {
  const k = Math.max(0.5, Math.min(baseScale(width), (height - FOOT) / BOARD_H)), free = room(width, height, k)
  return { left: place.x * free.x, bottom: FOOT + place.y * free.y, k }
}

/** The place that puts the board nearest to this corner. */
export function placeAt(width: number, height: number, left: number, bottom: number): BoardPlace {
  const free = room(width, height, placedSpot(width, height, { x: 0, y: 0 }).k)
  return { x: free.x ? share(left / free.x) : 0, y: free.y ? share((bottom - FOOT) / free.y) : 0 }
}

export function loadBoardPlace(): BoardPlace | null {
  try {
    const p = JSON.parse(window.localStorage.getItem(STORE) || 'null')
    return p && Number.isFinite(p.x) && Number.isFinite(p.y) ? { x: share(p.x), y: share(p.y) } : null
  } catch { return null }
}
export function saveBoardPlace(place: BoardPlace) {
  try { window.localStorage.setItem(STORE, JSON.stringify(place)) } catch { /* storage unavailable */ }
}
