"use client"

// The week's ranking of the matches between players at the Pátio's chess tables (lib/online/chess-ranking.ts), written
// in chalk on a narrow board that hangs over the globe's portal. Scenery: it takes no clicks. Nobody scored yet, or no
// connection: the places are there, empty.
import { useEffect, useState } from "react"
import { chalkFont, ChalkFrame } from "@/components/pigchicken/chalkboard-art"
import { useT } from "@/lib/i18n"
import { loadChessRanking, type RankingRow } from "@/lib/online/chess-ranking"
import { stageHeight, stageWidth } from "@/lib/stage-size"
import { globePortalBox } from "./chicken-portal"

const W = 132, H = 264, GAP = 20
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
  if (!width) return null
  const portal = globePortalBox(width), bottom = portal.bottom + portal.d + GAP
  // smaller with the phones' portal, and on low screens, where the lobbies come down to it
  const k = Math.min(width < 768 ? 0.64 : 1, (height - bottom - 150) / H)
  if (k < 0.5) return null
  const places = Array.from({ length: Math.max(EMPTY_PLACES, rows.length) }, (_, i) => rows[i] ?? null)
  return (
    <aside
      aria-label={t("Placar da semana")}
      className={`${chalkFont.className} pointer-events-none fixed z-[65] origin-bottom brightness-[0.82] text-[15px] leading-tight text-[rgba(248,250,246,0.9)] [text-shadow:0_0_1px_rgba(255,255,255,0.55)]`}
      style={{ width: W, height: H, right: portal.right + (portal.d - W) / 2, bottom, transform: `scale(${k})` }}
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
