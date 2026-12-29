"use client"

// The week's ranking of the matches between players at the Pátio's chess tables (lib/online/chess-ranking.ts), written
// in chalk on a narrow board that hangs over the globe's portal until the player drags it somewhere else
// (lib/chicken/ranking-place.ts, kept in this browser). Nobody scored yet, or no connection: the places are there, empty.
import { useEffect, useRef, useState } from "react"
import { chalkFont, ChalkFrame } from "@/components/pigchicken/chalkboard-art"
import { BOARD_H, BOARD_W, homeSpot, loadBoardPlace, placeAt, placedSpot, saveBoardPlace, type BoardPlace } from "@/lib/chicken/ranking-place"
import { useT } from "@/lib/i18n"
import { loadChessRanking, type RankingRow } from "@/lib/online/chess-ranking"
import { stageHeight, stageWidth } from "@/lib/stage-size"
import { cn } from "@/lib/utils"
import { globePortalBox } from "./chicken-portal"

// a tab that comes back asks again, at most this often (ms)
const FRESH_MS = 60_000
const EMPTY_PLACES = 3
// what is written stays while the globe is left and opened again
let last: RankingRow[] = []

export function RankingBoard() {
  const t = useT(), [{ width, height }, setSize] = useState({ width: 0, height: 0 })
  const [rows, setRows] = useState(last)
  useEffect(() => {
    let on = true, at = -Infinity
    const ask = () => {
      if (document.visibilityState !== "visible" || performance.now() - at < FRESH_MS) return
      at = performance.now()
      void loadChessRanking().then(got => { if (on && got) { last = got; setRows(got) } })
    }
    ask()
    document.addEventListener("visibilitychange", ask)
    return () => { on = false; document.removeEventListener("visibilitychange", ask) }
  }, [])
  useEffect(() => {
    const size = () => setSize({ width: stageWidth(), height: stageHeight() })
    size()
    window.addEventListener("resize", size)
    return () => window.removeEventListener("resize", size)
  }, [])
  // where it was dragged to (null: over the portal)
  const [place, setPlace] = useState<BoardPlace | null>(null)
  useEffect(() => setPlace(loadBoardPlace()), [])
  const drag = useRef<{ id: number; x: number; y: number; left: number; bottom: number; to: BoardPlace | null } | null>(null)
  const [dragging, setDragging] = useState(false)
  if (!width) return null
  // (the egg is taller than it is wide: homeSpot measures from the top of a round portal)
  const portal = globePortalBox(width)
  const spot = place ? placedSpot(width, height, place) : homeSpot(width, height, { ...portal, bottom: portal.bottom + portal.h - portal.d })
  if (!spot) return null
  const { left, bottom, k } = spot
  const grab = (e: React.PointerEvent) => {
    if (e.button !== 0 || drag.current) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, left, bottom, to: null }
    setDragging(true)
  }
  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    // a press that hardly moves is not a drag
    if (!d.to && Math.hypot(dx, dy) < 4) return
    d.to = placeAt(width, height, d.left + dx, d.bottom - dy)
    setPlace(d.to)
  }
  const drop = (e: React.PointerEvent) => {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    drag.current = null
    setDragging(false)
    if (d.to) saveBoardPlace(d.to)
  }
  const places = Array.from({ length: Math.max(EMPTY_PLACES, rows.length) }, (_, i) => rows[i] ?? null)
  return (
    <aside
      aria-label={t("Placar da semana")}
      // (not a click on the scene for the chicken)
      data-chicken-ignore
      onPointerDown={grab}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={drop}
      // over the portal the lobbies pass in front of it; once dragged it is in front, so it can always be taken again
      className={cn(chalkFont.className, "pointer-events-auto fixed origin-bottom-left touch-none select-none brightness-[0.82] text-[15px] leading-tight text-[rgba(248,250,246,0.9)] [text-shadow:0_0_1px_rgba(255,255,255,0.55)]", place ? "z-[71]" : "z-[65]", dragging ? "cursor-grabbing" : "cursor-grab")}
      style={{ width: BOARD_W, height: BOARD_H, left, bottom, transform: `scale(${k})` }}
    >
      <ChalkFrame>
        <div className="flex h-full flex-col px-2 pt-2.5">
          <p className="text-center text-[17px] font-bold leading-[1.05]">{t("Placar da semana")}</p>
          <ol className="mt-2 grid grid-cols-[minmax(0,1fr)] gap-1">
            {places.map((row, i) => (
              <li key={i} className="flex min-w-0 gap-1.5" style={row?.me ? { color: "#ffe27a" } : undefined}>
                <span>{i + 1}.</span>
                {row && <span className="min-w-0 flex-1"><span className="block truncate font-bold">{row.name}</span><span className="block text-[12px] opacity-80">{t("{n} pts", { n: row.points })}</span></span>}
              </li>
            ))}
          </ol>
        </div>
      </ChalkFrame>
    </aside>
  )
}
