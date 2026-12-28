"use client"

import type { Color, Move } from "chess.js"
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react"
import { cancelGameFrame, requestGameFrame } from "@/lib/game-frame"
import { toast } from "sonner"
import { t as tr } from "@/lib/i18n"
import { PIECE_IMAGE_PX, pieceImage, type PieceId } from "@/lib/chess-piece-image"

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

const FLIGHT_MS = 430
// where the flight is sampled: its curve in a few steps, which the browser plays by itself
const FLIGHT_STEPS = 12

/** The taken piece flies from its square to its slot of the row, which stays empty until it gets there. It is one
 * image moved by the browser's own animation: nothing is measured nor painted again on the way. */
function flyCapture(square: HTMLElement, target: HTMLElement) {
  const icon = target.querySelector('svg'), piece = target.dataset.piece as PieceId | undefined
  if (!icon || !piece || !square.offsetWidth) return
  const image = pieceImage(piece, target.dataset.outline)
  let flight: HTMLCanvasElement | null = null, animation: Animation | null = null
  target.style.visibility = 'hidden'
  const finish = () => {
    cancelGameFrame(frame)
    animation?.cancel()
    flight?.remove()
    target.style.visibility = ''
  }
  // measured once, when the move is already laid out
  const frame = requestGameFrame(() => {
    const from = square.getBoundingClientRect(), to = icon.getBoundingClientRect()
    if (!image || !to.width || typeof target.animate !== 'function') return finish()
    // (outside the row, which clips; under no other layer)
    flight = document.createElement('canvas')
    flight.width = flight.height = PIECE_IMAGE_PX
    flight.getContext('2d')?.drawImage(image, 0, 0)
    flight.dataset.captureFlight = square.dataset.square
    flight.setAttribute('aria-hidden', 'true')
    flight.className = 'fixed left-0 top-0 z-[210] pointer-events-none origin-top-left'
    const side = PIECE_IMAGE_PX / 2, lift = Math.min(42, from.height * 0.65) * 4
    Object.assign(flight.style, { width: `${side}px`, height: `${side}px`, willChange: 'transform' })
    document.body.append(flight)
    const frames = Array.from({ length: FLIGHT_STEPS + 1 }, (_, i): Keyframe => {
      const t = i / FLIGHT_STEPS, progress = t * (2 - t), mix = (a: number, b: number) => a * (1 - progress) + b * progress
      const size = mix(from.width * 0.85, to.width)
      const x = mix(from.left + from.width / 2, to.left + to.width / 2) - size / 2
      const y = mix(from.top + from.height / 2, to.top + to.height / 2) - size / 2 - lift * progress * (1 - progress)
      return { transform: `translate3d(${x}px, ${y}px, 0) scale(${size / side})`, opacity: 1 - progress * 0.1 }
    })
    animation = flight.animate(frames, { duration: FLIGHT_MS, fill: 'both' })
    animation.onfinish = finish
  })
  return finish
}
