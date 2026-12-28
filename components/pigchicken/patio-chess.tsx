"use client"

// The match of a Mesa de xadrez over the Pátio (lib/pigchicken/chess-table.ts, chess-table-store.ts): a count
// of big numbers in the middle of the screen for its players, then the match itself, see-through over the game and
// under the Pátio's header, coming out of the table like a window out of the Dock: plain chess (only the board and
// the captured pieces) or ChickenChess (the same board, widgets and powers as the campaign), with the face of whoever
// sits at each side. Anyone near the table sees it on the board over the table and opens it with Usar; its players
// play it, each on their screen (moves go through the table). Each screen can drag it by its title and minimize it back into the table (its music
// stops there); its players can end it. Its music is heard as loud as the table's Raio do som says where the first
// player is (off outside it), times the Pátio's volume for these matches (lib/pigchicken/mixer.ts, which its sound
// effects follow too). While this screen plays it with the board open it is in the "modo chickenchess"
// (lib/pigchicken/chess-table.ts): the Pátio behind the board is darkened by half.
import dynamic from "next/dynamic"
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react"
import { getCityById } from "@/lib/cities-data"
import { isCampaignTable } from "@/lib/campaign-playgrounds"
import { winPhaseMatch } from "@/lib/campaign-rewards"
import { conquerCity } from "@/lib/game-progression"
import { lobbyFromUrl } from "@/lib/pigchicken/patio-store"
import { CHESS_COUNTDOWN_MS, chessTop, chessVolume, chessWhoParts, isBot, npcOf, whoOf, type ChessTableState } from "@/lib/pigchicken/chess-table"
import { getNetState } from "@/lib/chicken/online-room"
import { readNetRoles } from "@/lib/chicken/roles"
import { readNetBaby } from "@/lib/chicken/net-baby"
import { readNetGroove } from "@/lib/pigchicken/groove"
import { LOOK_ART, type ChickenLook } from "@/lib/chicken/look-art"
import { npcNames } from "@/lib/pigchicken/npc-talk-store"
import { chessMatchAct, chessMatchOf, chessMatchEggs, chessMatchQuit, chessMatchResult, chessMinimize, chessNpcs, chessTableStore, chessWinsPhase, type ChessView } from "@/lib/pigchicken/chess-table-store"
import { liveCamera } from "@/lib/pigchicken/live-camera"
import { mixGain, subscribeMix } from "@/lib/pigchicken/mixer"
import { stageHeight, stageTop, stageWidth } from "@/lib/stage-size"
import { cn } from "@/lib/utils"
import { useT } from "@/lib/i18n"
import { Button } from "@/components/ui/button"
import { MATCH_HEADER_BUTTON_CLASS } from "@/components/match/match-view-controls"
import { Minimize2, X } from "lucide-react"

const ChessGame = dynamic(() => import("@/components/chess-game").then(m => m.ChessGame), { ssr: false })

// how long the music stays loaded after its radius was left (ms): walking along the edge does not restart it
const KEEP_AUDIBLE_MS = 2000
// the genie into and out of the table (ms)
const GENIE_MS = 620
// where this screen dragged the match (px from where it opens), kept in this browser only
const OFFSET_KEY = "chickenchess:patio-chess-offset:v1"

type People = { names: Record<string, string>; looks: Record<string, Record<string, string> | null> }
type Face = { look: ChickenLook | null; name?: string } | null

// who sits at a side of the table, as the match shows them: their face and their name (a bot that is no NPC: its own
// avatar, components/chess-game.tsx)
function faceOf(seat: ChessTableState["seats"][number], people: People): Face {
  if (!seat) return null
  const npc = npcOf(seat), who = whoOf(seat)
  if (npc) { const breed = chessNpcs.get(npc)?.breed; return { look: LOOK_ART.BREEDS.some(b => b.id === breed) ? LOOK_ART.breedLook(breed!) : null, name: npcNames.get(npc) } }
  if (isBot(seat) || !who) return null
  const mine = chessTableStore.local(who)
  if (mine !== null) return { look: (people.looks[mine] as ChickenLook | null | undefined) ?? null, name: people.names[mine] }
  const { pid, local } = chessWhoParts(who), p = getNetState().info?.players.find(o => o.pid === pid)
  if (!p) return null
  const n = Number(/^p(\d+)$/.exec(local)?.[1] ?? 1)
  return { look: readNetBaby(readNetGroove(readNetRoles(p.looks[n - 1] ?? p.looks[0] ?? null).look).look).look as ChickenLook | null, name: p.chickens > 1 ? `${p.name} ${n}` : p.name }
}

export function PatioChess({ names, looks }: People) {
  useSyncExternalStore(chessTableStore.subscribe, chessTableStore.version, chessTableStore.version)
  const view = chessTableStore.view
  return <>
    <Dim on={chessTableStore.mode()} />
    {!view ? null : view.phase === "countdown" ? (view.side ? <Countdown key={view.key} since={view.since} /> : null) : <Match key={view.key} view={view} names={names} looks={looks} />}
  </>
}

// where the Pátio's header ends (px from the top of the window): the match and its dark background sit under it, so
// its buttons stay reachable
function useHeaderBottom() {
  const [top, setTop] = useState(56)
  useEffect(() => {
    const header = document.querySelector("main header")
    const measure = () => setTop(Math.max(0, header?.getBoundingClientRect().bottom ?? 56))
    measure()
    const ro = header ? new ResizeObserver(measure) : null
    if (header) ro!.observe(header)
    window.addEventListener("resize", measure)
    return () => { ro?.disconnect(); window.removeEventListener("resize", measure) }
  }, [])
  return top
}

// the modo chickenchess: the Pátio behind the board half black (it fades in and out), so the eyes stay on the match.
// Two pieces that meet at the header's foot: the scene behind the Pátio's header darkens too, from the top of the
// window, but one layer lower, so the header's own buttons stay lit
function Dim({ on }: { on: boolean }) {
  const top = Math.ceil(useHeaderBottom())
  const look = cn("pointer-events-none fixed inset-x-0 bg-black/50 transition-opacity duration-500", on ? "opacity-100" : "opacity-0")
  return <>
    <div aria-hidden="true" className={cn(look, "top-0 z-[205]")} style={{ height: top }} />
    <div aria-hidden="true" className={cn(look, "bottom-0 z-[206]")} style={{ top }} />
  </>
}

// 3, 2, 1: big, in the middle of the screen, in the grid's numbers' style
function Countdown({ since }: { since: number }) {
  const [now, setNow] = useState(() => performance.now())
  useEffect(() => {
    let raf = 0
    const tick = () => { setNow(performance.now()); raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  const left = Math.max(0, CHESS_COUNTDOWN_MS - (now - since))
  const n = Math.max(1, Math.ceil(left / 1000)), k = 1 - (left % 1000) / 1000
  return <div aria-live="assertive" className="pointer-events-none fixed inset-0 z-[207] flex items-center justify-center">
    <span key={n} className="font-mono font-bold leading-none text-white" style={{
      fontSize: "min(42vh, 42vw)", opacity: 1 - k * 0.55, transform: `scale(${1.15 - k * 0.25})`,
      textShadow: "0 0 3px #14181d, 0 4px 0 #14181d, 0 0 28px rgba(0,0,0,0.55)",
    }}>{n}</span>
  </div>
}

// where a point of the world is on the window now (the Pátio's camera, its zoom around the stage's middle)
function onScreen(x: number, y: number) {
  const z = liveCamera.zoom, cx = stageWidth() / 2, cy = stageHeight() / 2
  return { x: cx + (x - liveCamera.x - cx) * z, y: stageTop() + cy + (y + liveCamera.y - cy) * z }
}

function readOffset() {
  try {
    const v = JSON.parse(localStorage.getItem(OFFSET_KEY) ?? "null") as { x?: unknown; y?: unknown } | null
    if (v && typeof v.x === "number" && typeof v.y === "number" && Number.isFinite(v.x) && Number.isFinite(v.y)) return { x: v.x, y: v.y }
  } catch { /* no storage here */ }
  return { x: 0, y: 0 }
}

function Match({ view, names, looks }: { view: ChessView } & People) {
  const t = useT()
  const match = chessMatchOf(view.tableId)
  const params = chessTableStore.params(view.tableId)
  const box = chessTableStore.boxes.find(b => b.id === view.tableId)
  const city = getCityById(match?.city ?? "") ?? getCityById("dusseldorf")!
  // the match starts again from the table's acts when this screen's copy went astray
  const [round, setRound] = useState(0)
  // under the Pátio's header (its buttons stay reachable)
  const top = useHeaderBottom()
  useEffect(() => {
    // the match's menus open over the Pátio (globals.css)
    document.body.classList.add("patio-chess")
    return () => { document.body.classList.remove("patio-chess") }
  }, [])
  // the Pátio's volume for these matches (Volume geral × Partidas de ChickenChess; nothing while muted)
  const mix = useSyncExternalStore(subscribeMix, () => mixGain("chess"), () => 1)
  // how loud, from where the first player is
  const [volume, setVolume] = useState(1)
  const [audible, setAudible] = useState(true)
  const heard = useRef(performance.now())
  useEffect(() => {
    const id = window.setInterval(() => {
      const b = chessTableStore.boxes.find(o => o.id === view.tableId)
      if (!b) return
      const at = chessTableStore.listener
      const v = chessVolume(chessTableStore.params(b.id).radius, Math.hypot(at.x - (b.x + b.w / 2), at.y - (b.y + b.h)))
      const now = performance.now()
      if (v > 0) heard.current = now
      setVolume(Math.round(v * 100) / 100)
      setAudible(v > 0 || now - heard.current < KEEP_AUDIBLE_MS)
    }, 150)
    return () => window.clearInterval(id)
  }, [view.tableId])

  // where this screen dragged the match
  const outer = useRef<HTMLDivElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const offset = useRef(readOffset())
  const tablePoint = useCallback(() => {
    const b = chessTableStore.boxes.find(o => o.id === view.tableId)
    if (!b) return null
    const t = chessTop(b)
    return onScreen((t.l + t.r) / 2, t.top)
  }, [view.tableId])
  const place = useCallback(() => {
    const el = outer.current
    if (el) el.style.transform = `translate3d(${offset.current.x}px,${offset.current.y}px,0)`
  }, [])
  useLayoutEffect(place, [place])
  // dragging the match by its title (the city's name over the board) moves it on this screen only
  useEffect(() => {
    const el = outer.current
    if (!el) return
    let drag: { id: number; x: number; y: number; ox: number; oy: number } | null = null
    const down = (e: PointerEvent) => {
      if (e.button !== 0 || !(e.target as HTMLElement | null)?.closest("[data-embed-drag]")) return
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, ox: offset.current.x, oy: offset.current.y }
      e.preventDefault()
    }
    const move = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      const lim = { x: window.innerWidth / 2, y: window.innerHeight * 0.7 }
      offset.current = { x: Math.max(-lim.x, Math.min(lim.x, drag.ox + e.clientX - drag.x)), y: Math.max(-top, Math.min(lim.y, drag.oy + e.clientY - drag.y)) }
      place()
    }
    const up = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      drag = null
      try { localStorage.setItem(OFFSET_KEY, JSON.stringify(offset.current)) } catch { /* no storage here */ }
    }
    el.addEventListener("pointerdown", down, true)
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
    return () => { el.removeEventListener("pointerdown", down, true); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up) }
  }, [top, place])

  // the genie: out of the table when the board opens or comes back, into it when minimized
  // (hidden with display, since the board's own layers would show through a hidden parent; inert while it goes in)
  const shown = useRef(false)
  useLayoutEffect(() => {
    const el = inner.current, p = tablePoint()
    if (!el) return
    const out = !view.minimized
    if (out === shown.current) { if (!out) el.style.display = "none"; return }
    shown.current = out
    el.style.display = ""
    el.inert = !out
    if (!p || typeof el.animate !== "function") { el.style.display = out ? "" : "none"; return }
    const r = el.getBoundingClientRect()
    const ox = ((p.x - r.left) / Math.max(1, r.width)) * 100
    el.style.transformOrigin = `${p.x - r.left}px ${p.y - r.top}px`
    const funnel = (w: number) => `polygon(0% 0%, 100% 0%, ${Math.min(100, ox + w)}% 100%, ${Math.max(0, ox - w)}% 100%)`
    const frames: Keyframe[] = [
      { offset: 0, clipPath: "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)", transform: "scale(1, 1)", opacity: 1 },
      { offset: 0.42, clipPath: funnel(14), transform: "scale(0.92, 0.7)", opacity: 1 },
      { offset: 1, clipPath: funnel(2), transform: "scale(0.02, 0.01)", opacity: 0.15 },
    ]
    const anim = el.animate(out ? [...frames].reverse().map(f => ({ ...f, offset: 1 - (f.offset as number) })) : frames, { duration: GENIE_MS, easing: out ? "cubic-bezier(0.2, 0.7, 0.3, 1)" : "cubic-bezier(0.6, 0, 0.8, 0.4)", fill: "both" })
    anim.onfinish = () => { if (!out) el.style.display = "none"; anim.cancel() }
    return () => { anim.onfinish = null }
  }, [view.minimized, tablePoint])

  // the faces of whoever sits down; a player who left her stool keeps hers until the match closes
  const seats = chessTableStore.state(view.tableId).seats
  const [kept, setKept] = useState<Record<"w" | "b", Face>>({ w: null, b: null })
  const faces = { w: seats[0] ? faceOf(seats[0], { names, looks }) : kept.w, b: seats[1] ? faceOf(seats[1], { names, looks }) : kept.b }
  if (JSON.stringify(faces) !== JSON.stringify(kept)) setKept(faces)

  if (!box || !match) return null
  const playing = view.side !== null
  // Minimizar: whoever watches, and the players of a match between two people; Encerrar: its players
  const canMinimize = !playing || view.hotseat
  // Encerrar partida (its players) and Minimizar partida (into the table), right of the match's Harmonia dropdown
  const buttons = <>
    {playing && <Button variant="outline" size="icon" onClick={() => chessMatchQuit(view.tableId, view.serial)} aria-label={t("Encerrar partida")} title={t("Encerrar partida")} className={MATCH_HEADER_BUTTON_CLASS}>
      <X className="w-4 h-4" />
    </Button>}
    {canMinimize && <Button variant="outline" size="icon" onClick={() => chessMinimize(true)} aria-label={t("Minimizar partida")} title={t("Minimizar partida")} className={MATCH_HEADER_BUTTON_CLASS}>
      <Minimize2 className="w-4 h-4" />
    </Button>}
  </>
  // (data-pad-scope: a match on the Pátio is a popup for the gamepad: its pad leaves the chicken while it is open)
  return <div ref={outer} data-pad-scope className="fixed inset-x-0 bottom-0 z-[207]" style={{ top, "--patio-chess-top": `${top}px` } as React.CSSProperties}>
    <div ref={inner} className="h-full w-full">
      <ChessGame key={`${view.key}:${round}`} city={city} panelsFollowPlayerTurn={false}
        onBack={() => chessMatchQuit(view.tableId, view.serial)}
        embed={{
          plain: match.mode === "chess", bot: match.bot, faces,
          hotseat: view.hotseat, side: view.side, botHere: view.botHere, acts: match.acts,
          volume: params.radius > 0 ? volume * mix : 0, audible: params.radius > 0 && audible && !view.silent,
          sfxVolume: mix, headerEnd: buttons,
          onAct: (act, n, fen) => chessMatchAct(view.tableId, view.serial, n, act, fen),
          onResult: result => {
            if (!playing) return
            chessMatchResult(view.tableId, view.serial, result)
            // in the phase's own playground, beating the bot at the phase's game is winning the campaign's match (its
            // eggs go by the cesto)
            if (result === "w" && view.botHere && chessWinsPhase(match.mode) && isCampaignTable(lobbyFromUrl(), city.id)) { conquerCity(city.id); winPhaseMatch(city.id, npcOf(chessTableStore.state(view.tableId).seats[1]) !== null) }
          },
          onEggs: (eggs, side) => { if (playing) chessMatchEggs(view.tableId, side, eggs) },
          onDesync: () => setRound(r => r + 1),
        }} />
    </div>
  </div>
}
