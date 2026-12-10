"use client"

// The Modo editor's panel docked at a side of the screen: at the right (top to bottom), at the top (under the header's
// strip, which stays above it, the whole width) or at the bottom (the whole width). The Pátio (header, world, game and
// its floating panels) shrinks to the space left, as if the screen ended there, and the divider between the two
// resizes it. Whether it is docked, the side and its width/height are remembered in this browser. Until someone
// chooses, it opens docked: at the right of a wide screen (a desktop, a phone lying down) and at the bottom of an
// upright one. The side follows the screen as it turns (lib/pigchicken/editor-dock-pref.ts).
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import { setStageDock } from "@/lib/stage-size"
import { registerEscClose } from "@/components/ui/floating-panel"
import { cn } from "@/lib/utils"
import { useT } from "@/lib/i18n"
import { DEFAULT_DOCK_PREF, chooseDockSide, dockSideOf, parseDockPref, tallScreen, type DockPref, type DockSide } from "@/lib/pigchicken/editor-dock-pref"

export type { DockSide }

const KEY = "chickenchess:patio-editor-dock"
export const DOCK_MIN_W = 220
const STAGE_MIN_W = 320 // the Pátio never gets narrower than this
const DOCK_MIN_H = 140
const STAGE_MIN_H = 240 // nor shorter than this
/** The header's strip, kept above the panel docked at the top. */
export const PATIO_HEADER_H = 56

let pref: DockPref | null = null
const listeners = new Set<() => void>()
function readPref(): DockPref {
  if (pref) return pref
  pref = DEFAULT_DOCK_PREF
  try { pref = parseDockPref(JSON.parse(window.localStorage.getItem(KEY) || "null")) } catch { /* ignore */ }
  return pref
}
function writePref(next: DockPref) {
  pref = next
  try { window.localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* ignore */ }
  listeners.forEach(l => l())
}

// which way the screen is turned: upright (taller than wide) or wide
let tall: boolean | null = null
let lastWidth = 0
function isTall() {
  if (tall === null) { tall = tallScreen(window.innerWidth, window.innerHeight); lastWidth = window.innerWidth }
  return tall
}
const typing = () => {
  const el = document.activeElement as HTMLElement | null
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)
}
function onScreen() {
  const was = isTall(), width = window.innerWidth
  // a phone's keyboard only takes height from the window: typing in a field doesn't turn the screen
  const keyboard = width === lastWidth && typing()
  lastWidth = width
  if (keyboard) return
  tall = tallScreen(width, window.innerHeight)
  if (tall !== was) listeners.forEach(l => l())
}
const subscribe = (l: () => void) => {
  // nobody was watching the screen turn: measure it again
  if (!listeners.size) { tall = null; window.addEventListener("resize", onScreen) }
  listeners.add(l)
  return () => { listeners.delete(l); if (!listeners.size) window.removeEventListener("resize", onScreen) }
}
const currentSide = () => dockSideOf(readPref(), isTall())

/** Whether the Modo editor's panel is docked, and the toggle. */
export function useEditorDocked(): [boolean, () => void] {
  const on = useSyncExternalStore(subscribe, () => readPref().on, () => false)
  return [on, () => writePref({ ...readPref(), on: !readPref().on })]
}

/** The side it docks at on this screen, and the choice of a side: the side it is at undocks it, another one moves it
 *  there. */
export function useEditorDockSide(): [DockSide, (side: DockSide) => void] {
  const side = useSyncExternalStore(subscribe, currentSide, () => "right" as DockSide)
  return [side, next => writePref(chooseDockSide(readPref(), isTall(), next))]
}

const fitWidth = (w: number) => Math.round(Math.max(DOCK_MIN_W, Math.min(w, window.innerWidth - STAGE_MIN_W)))
const fitHeight = (h: number, side: DockSide) =>
  Math.round(Math.max(DOCK_MIN_H, Math.min(h, window.innerHeight - STAGE_MIN_H - (side === "top" ? PATIO_HEADER_H : 0))))

export function EditorDock({ children, className, ...rest }: { children: React.ReactNode; className?: string } & Omit<React.HTMLAttributes<HTMLElement>, "children" | "className">) {
  const t = useT()
  const [side] = useEditorDockSide()
  const across = side !== "right"
  // the size asked for (saved or dragged); a smaller window or the other side shows what fits of it
  const want = useRef({ w: readPref().w, h: readPref().h })
  const [width, setWidth] = useState(() => fitWidth(want.current.w))
  const [height, setHeight] = useState(() => fitHeight(want.current.h, side))
  const drag = useRef<number | null>(null)
  const ref = useRef<HTMLElement | null>(null)
  // Esc closes it like the floating panels, in the order they opened
  useEffect(() => (ref.current ? registerEscClose(ref.current) : undefined), [])

  // the Pátio gives up this width (or height) while the dock is open, and gets it back when it closes
  useEffect(() => {
    setStageDock(side === "right" ? { right: width } : side === "top" ? { top: PATIO_HEADER_H + height } : { bottom: height })
  }, [side, width, height])
  useEffect(() => () => setStageDock({}), [])
  useEffect(() => { setWidth(fitWidth(want.current.w)); setHeight(fitHeight(want.current.h, side)) }, [side])
  useEffect(() => {
    const onResize = () => { setWidth(fitWidth(want.current.w)); setHeight(fitHeight(want.current.h, currentSide())) }
    window.addEventListener("resize", onResize)
    return () => window.removeEventListener("resize", onResize)
  }, [])

  const place = side === "right" ? { width } : side === "top" ? { top: PATIO_HEADER_H, height } : { height }
  return createPortal(
    <aside ref={ref} data-chicken-ignore data-patio-dock={side} {...rest} style={{ ...rest.style, ...place }}
      className={cn("fixed z-[200] flex flex-col border-[#ffd166]/40 bg-[#101713]",
        side === "right" ? "inset-y-0 right-0 border-l" : side === "top" ? "inset-x-0 border-b" : "inset-x-0 bottom-0 border-t", className)}>
      {children}
      {/* the divider between the Pátio and the panel */}
      <div role="separator" aria-orientation={across ? "horizontal" : "vertical"} aria-label={across ? t("Altura do painel") : t("Largura do painel")}
        title={across ? t("Arraste para mudar a altura") : t("Arraste para mudar a largura")}
        className={cn("group absolute z-10 touch-none",
          side === "right" ? "inset-y-0 -left-1.5 w-3 cursor-col-resize" : side === "top" ? "inset-x-0 -bottom-1.5 h-3 cursor-row-resize" : "inset-x-0 -top-1.5 h-3 cursor-row-resize")}
        onPointerDown={e => {
          if (e.button !== 0) return
          e.preventDefault(); e.stopPropagation()
          drag.current = e.pointerId
          e.currentTarget.setPointerCapture(e.pointerId)
          document.body.style.userSelect = "none"
        }}
        onPointerMove={e => {
          if (drag.current !== e.pointerId) return
          if (side === "right") setWidth(want.current.w = fitWidth(window.innerWidth - e.clientX))
          else setHeight(want.current.h = fitHeight(side === "top" ? e.clientY - PATIO_HEADER_H : window.innerHeight - e.clientY, side))
        }}
        onPointerUp={e => {
          if (drag.current !== e.pointerId) return
          drag.current = null
          document.body.style.userSelect = ""
          writePref(across ? { ...readPref(), h: height } : { ...readPref(), w: width })
        }}
        onPointerCancel={() => { drag.current = null; document.body.style.userSelect = "" }}>
        <span aria-hidden className={cn("absolute bg-transparent transition-colors group-hover:bg-[#ffd166]/70",
          across ? "inset-x-0 top-1/2 h-0.5 -translate-y-1/2" : "inset-y-0 left-1/2 w-0.5 -translate-x-1/2")} />
      </div>
    </aside>,
    document.body,
  )
}
