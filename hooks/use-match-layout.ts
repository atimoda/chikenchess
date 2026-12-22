"use client"

import type { Color, Move } from "chess.js"
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react"
import { cancelGameFrame, requestGameFrame } from "@/lib/game-frame"
import { toast } from "sonner"
import { t as tr } from "@/lib/i18n"

/** Mobile layout switch shared by campaign and online matches. */
export function useMatchViewport(boardScale = 1) {
  const [isMobile, setIsMobile] = useState(false)
  const [isPortraitMobile, setIsPortraitMobile] = useState(false)
  useEffect(() => {
    const update = () => {
      const { innerWidth: width, innerHeight: height } = window
      const boardWidth = Math.min(Math.max(0, height - 270), 512) * boardScale
      const mobile = width <= boardWidth + 16 || (width <= 528 && height > width)
      setIsMobile(mobile)
      setIsPortraitMobile(mobile && height > width)
    }
    update()
    window.addEventListener("resize", update)
    return () => window.removeEventListener("resize", update)
  }, [boardScale])
  return { isMobile, isPortraitMobile }
}

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false)
  useEffect(() => {
    const update = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener("fullscreenchange", update)
    return () => document.removeEventListener("fullscreenchange", update)
  }, [])
  const toggleFullscreen = useCallback(() => {
    void (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())
      .catch(() => toast.error(tr("Fullscreen unavailable")))
  }, [])
  return { isFullscreen, toggleFullscreen }
}

function useFitScale(count: number) {
  const viewportRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)
  const [scale, setScale] = useState(1)
  useEffect(() => {
    const viewport = viewportRef.current, content = contentRef.current
    if (!viewport || !content) return
    const update = () => {
      const available = viewport.clientWidth, width = content.scrollWidth
      const next = available > 0 && width > available ? available / width : 1
      setScale(current => Math.abs(current - next) < 0.001 ? current : next)
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(viewport)
    observer.observe(content)
    return () => observer.disconnect()
  }, [count])
  return { viewportRef, contentRef, scale }
}

/** Only a new ply can launch a capture. Reopening a game, browsing history
 * and confirming an already projected online move leave the rows in place. */
export function useCapturedPieces(history: readonly Move[], boardRef: RefObject<HTMLElement | null>, player: Color) {
  const white: string[] = [], black: string[] = []
  for (const move of history) {
    if (move.captured) (move.color === 'w' ? white : black).push(move.captured)
  }
  const byWhite = useFitScale(white.length), byBlack = useFitScale(black.length)
  const latest = history.at(-1)
  const ply = history.length
  const before = latest?.before, after = latest?.after
  const previous = useRef({ ply, after })
  const origin = latest?.captured
    ? latest.flags.includes('e') ? latest.to[0] + latest.from[1] : latest.to
    : null
  const destination = latest?.color === 'w' ? byWhite.contentRef : byBlack.contentRef
  useLayoutEffect(() => {
    const prior = previous.current
    previous.current = { ply, after }
    if (!origin || ply !== prior.ply + 1 || (prior.after && prior.after !== before)) return
    const square = boardRef.current?.querySelector<HTMLElement>(`[data-square="${origin}"]`)
    const target = destination.current?.lastElementChild as HTMLElement | null
    if (!square || !target || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    return flyCapture(square, target)
  }, [boardRef, destination, origin, ply, before, after])

  const whiteRow = { ...byWhite, pieces: white, color: 'b' as const }
  const blackRow = { ...byBlack, pieces: black, color: 'w' as const }
  return player === 'w' ? { player: whiteRow, opponent: blackRow } : { player: blackRow, opponent: whiteRow }
}

function flyCapture(square: HTMLElement, target: HTMLElement) {
  const icon = target.querySelector('svg')
  if (!icon || !square.offsetWidth || !icon.getBoundingClientRect().width) return
  // Leave the trophy in the flex layout. The copy is outside both clipping
  // containers and follows the live slot even as the row shrinks to fit.
  const flight = target.cloneNode(true) as HTMLElement
  flight.dataset.captureFlight = square.dataset.square
  flight.setAttribute('aria-hidden', 'true')
  flight.className = 'fixed left-0 top-0 z-[210] pointer-events-none origin-top-left'
  Object.assign(flight.style, { width: '64px', height: '64px' })
  target.style.visibility = 'hidden'
  document.body.append(flight)
  let frame = 0
  const finish = () => {
    cancelGameFrame(frame)
    flight.remove()
    target.style.visibility = ''
  }
  const start = performance.now()
  const draw = (now: number) => {
    const t = Math.max(0, (now - start) / 430)
    if (t >= 1 || !target.isConnected) return finish()
    const from = square.getBoundingClientRect(), to = icon.getBoundingClientRect()
    const progress = t * (2 - t)
    const size = from.width * 0.85 * (1 - progress) + to.width * progress
    const x = (from.left + from.width / 2) * (1 - progress) + (to.left + to.width / 2) * progress
    const y = (from.top + from.height / 2) * (1 - progress) + (to.top + to.height / 2) * progress
    const lift = Math.min(42, from.height * 0.65) * 4 * progress * (1 - progress)
    flight.style.transform = `translate3d(${x - size / 2}px, ${y - size / 2 - lift}px, 0) scale(${size / 64})`
    flight.style.opacity = String(1 - progress * 0.1)
    frame = requestGameFrame(draw)
  }
  draw(start)
  return finish
}
