"use client"

import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent, type PointerEvent, type RefObject } from 'react'
import type { Square } from 'chess.js'
import type { MatchPowerKind } from '@/lib/chess-powers'
import { computeMiniPowerCardLayout, POWER_CARD_LIFT_MS, type ScreenRect } from '@/lib/power-card-flight'

interface Options {
  armedPower: MatchPowerKind | null
  enabled: boolean
  boardRef: RefObject<HTMLDivElement | null>
  showCard?: boolean
  getCardButton?: (kind: MatchPowerKind) => HTMLButtonElement | null
  onArm: (kind: MatchPowerKind | null) => void
  canArm: () => boolean
  onBegin: () => void
  onTarget: (square: Square, kind: MatchPowerKind, meta?: { cardRect?: ScreenRect | null }) => void
  onHover: (kind: MatchPowerKind) => void
}

type CardMetrics = {
  centerX: number
  centerY: number
  baseWidth: number
  baseHeight: number
  angleDeg: number
}

type Gesture = {
  pointerId: number
  kind: MatchPowerKind
  origin: 'button' | 'board'
  previous: MatchPowerKind | null
  x: number
  y: number
  pointerType: string
  dragged: boolean
  buttonBounds?: { left: number; right: number; top: number; bottom: number }
}

function measureCardMetrics(element: HTMLElement): CardMetrics {
  const rect = element.getBoundingClientRect()
  const baseWidth = element.offsetWidth || rect.width || 88
  const baseHeight = element.offsetHeight || rect.height || baseWidth * 1.5
  const rawAngle = window.getComputedStyle(element).getPropertyValue('--angle').trim()
  const angleDeg = Number.parseFloat(rawAngle) || 0
  return {
    centerX: rect.left + rect.width / 2,
    centerY: rect.top + rect.height / 2,
    baseWidth,
    baseHeight,
    angleDeg,
  }
}

/** Pointer motion updates only the cursor, floating mini-card, and frost layers, never the chess/audio snapshot. */
export function usePowerTargetingGesture(options: Options) {
  const latest = useRef(options)
  latest.current = options
  const armed = useRef(options.armedPower)
  armed.current = options.armedPower
  const cursorRef = useRef<HTMLDivElement | null>(null)
  const cardOuterRef = useRef<HTMLDivElement | null>(null)
  const cardInnerRef = useRef<HTMLDivElement | null>(null)
  const cursorPoint = useRef<{ x: number; y: number; visible: boolean; pointerType: string } | null>(null)
  const cardMetricsRef = useRef<CardMetrics | null>(null)
  const pendingLiftRef = useRef<{ kind: MatchPowerKind; metrics: CardMetrics } | null>(null)
  const liftAnimRef = useRef<Animation | null>(null)
  const gesture = useRef<Gesture | null>(null)
  const completedPress = useRef<{ kind: MatchPowerKind } | null>(null)
  const preview = useRef<{ square: Square; layer: HTMLElement; kind: MatchPowerKind } | null>(null)
  const floatingVisibleRef = useRef(false)
  const [floatingVisible, setFloatingVisible] = useState(false)

  const setFloatingVisibleState = (next: boolean) => {
    if (floatingVisibleRef.current === next) return
    floatingVisibleRef.current = next
    setFloatingVisible(next)
  }

  const syncTargetCursor = () => {
    if (armed.current) document.documentElement.dataset.powerTargetingCursor = gesture.current ? 'grabbing' : 'grab'
    else delete document.documentElement.dataset.powerTargetingCursor
  }

  const getFloatingCardRect = (): ScreenRect | null => {
    if (!floatingVisibleRef.current || !cardInnerRef.current) return null
    const rect = cardInnerRef.current.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return null
    return { left: rect.left, top: rect.top, width: rect.width, height: rect.height }
  }

  const positionOverlay = (x: number, y: number, visible: boolean, pointerType: string, liftFrom?: CardMetrics) => {
    cursorPoint.current = { x, y, visible, pointerType }
    if (cursorRef.current) {
      cursorRef.current.style.transform = `translate3d(${x - 10}px, ${y - 10}px, 0) translate(-50%, -50%)`
      cursorRef.current.style.opacity = visible ? '1' : '0'
    }
    const showCard = visible && !!latest.current.showCard && !!armed.current
    setFloatingVisibleState(showCard)
    if (!cardOuterRef.current || !cardInnerRef.current) return
    if (!showCard) {
      cardOuterRef.current.style.opacity = '0'
      return
    }
    if (!cardMetricsRef.current && armed.current) {
      const btn = latest.current.getCardButton?.(armed.current)
      if (btn) cardMetricsRef.current = measureCardMetrics(btn)
    }
    const metrics = cardMetricsRef.current
    const layout = computeMiniPowerCardLayout(
      x,
      y,
      pointerType,
      metrics?.baseWidth ?? 88,
      metrics?.baseHeight ?? 132,
      window.innerWidth,
      window.innerHeight,
    )
    cardOuterRef.current.style.width = `${layout.baseWidth}px`
    cardOuterRef.current.style.height = `${layout.baseHeight}px`
    cardOuterRef.current.style.transform = `translate3d(${layout.centerX - layout.baseWidth / 2}px, ${layout.centerY - layout.baseHeight / 2}px, 0)`
    cardOuterRef.current.style.opacity = '1'
    cardInnerRef.current.style.transform = `scale(${layout.scale})`

    if (liftFrom && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && typeof cardInnerRef.current.animate === 'function') {
      liftAnimRef.current?.cancel()
      const dx0 = liftFrom.centerX - layout.centerX
      const dy0 = liftFrom.centerY - layout.centerY
      liftAnimRef.current = cardInnerRef.current.animate(
        [
          { transform: `translate3d(${dx0}px, ${dy0}px, 0) scale(1) rotate(${liftFrom.angleDeg}deg)` },
          { transform: `translate3d(0px, 0px, 0) scale(${layout.scale}) rotate(0deg)` },
        ],
        { duration: POWER_CARD_LIFT_MS, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      )
    }
  }

  const leaveSquare = (fade = true) => {
    const current = preview.current
    if (!current) return
    current.layer.style.transition = fade && current.kind === 'freeze' ? 'opacity 2s ease-out' : 'none'
    current.layer.style.opacity = '0'
    preview.current = null
  }

  const squareAt = (x: number, y: number) => {
    const cell = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-square]')
    return cell && latest.current.boardRef.current?.contains(cell) ? cell : null
  }

  const updatePreview = (x: number, y: number) => {
    const kind = armed.current
    const cell = kind ? squareAt(x, y) : null
    const square = cell?.dataset.square as Square | undefined
    if (preview.current?.square === square && preview.current?.kind === kind) return
    leaveSquare()
    const layer = cell?.querySelector<HTMLElement>('[data-power-preview]')
    if (!kind || !square || !layer) return
    layer.style.transition = 'none'
    const existingEffect = kind === 'freeze'
      ? cell?.querySelector('[data-power-frost]')
      : cell?.querySelector('[data-power-shield]')
    layer.style.opacity = existingEffect ? '0' : '0.7'
    preview.current = { square, layer, kind }
    latest.current.onHover(kind)
  }

  const arm = (kind: MatchPowerKind | null) => {
    armed.current = kind
    syncTargetCursor()
    latest.current.onArm(kind)
    if (!kind) {
      pendingLiftRef.current = null
      cardMetricsRef.current = null
      liftAnimRef.current?.cancel()
      liftAnimRef.current = null
      leaveSquare()
      if (cursorRef.current) cursorRef.current.style.opacity = '0'
      if (cardOuterRef.current) cardOuterRef.current.style.opacity = '0'
      setFloatingVisibleState(false)
    }
  }

  const toggleButtonPower = (kind: MatchPowerKind, point: { x: number; y: number; visible: boolean; pointerType: string } | null) => {
    if (!latest.current.enabled) return
    if (armed.current === kind) { arm(null); return }
    if (!latest.current.canArm()) { arm(null); return }
    latest.current.onBegin()
    if (point) positionOverlay(point.x, point.y, point.visible, point.pointerType)
    else cursorPoint.current = null
    arm(kind)
  }

  const cancel = () => {
    const current = gesture.current
    if (current?.origin === 'button') completedPress.current = { kind: current.kind }
    gesture.current = null
    arm(null)
  }

  useLayoutEffect(() => {
    if (!options.enabled) cancel()
    if (!options.armedPower) {
      if (gesture.current?.origin === 'board') gesture.current = null
      pendingLiftRef.current = null
      cardMetricsRef.current = null
      liftAnimRef.current?.cancel()
      liftAnimRef.current = null
      leaveSquare()
      setFloatingVisibleState(false)
    } else if (cursorPoint.current) {
      const point = cursorPoint.current
      const lift = pendingLiftRef.current?.kind === options.armedPower ? pendingLiftRef.current.metrics : undefined
      pendingLiftRef.current = null
      positionOverlay(point.x, point.y, point.visible, point.pointerType, lift)
    }
    syncTargetCursor()
  }, [options.armedPower, options.enabled, options.showCard])

  useEffect(() => {
    const down = (event: globalThis.PointerEvent) => {
      if (!event.isPrimary || event.button !== 0 || !armed.current || gesture.current || !latest.current.enabled) return
      if (!squareAt(event.clientX, event.clientY)) {
        const target = event.target
        const isPowerButton = target instanceof Element && target.closest('[data-match-power-action]')
        if (!isPowerButton) arm(null)
        return
      }
      const wasHidden = !floatingVisibleRef.current
      let liftMetrics: CardMetrics | undefined
      if (wasHidden && latest.current.showCard) {
        const btn = latest.current.getCardButton?.(armed.current)
        if (btn) {
          liftMetrics = measureCardMetrics(btn)
          cardMetricsRef.current = liftMetrics
        }
      }
      gesture.current = {
        pointerId: event.pointerId,
        kind: armed.current,
        origin: 'board',
        previous: armed.current,
        x: event.clientX,
        y: event.clientY,
        pointerType: event.pointerType,
        dragged: false,
      }
      syncTargetCursor()
      positionOverlay(event.clientX, event.clientY, true, event.pointerType, liftMetrics)
      updatePreview(event.clientX, event.clientY)
    }
    const move = (event: globalThis.PointerEvent) => {
      if (!event.isPrimary) return
      const current = gesture.current
      if (current) {
        if (current.pointerId !== event.pointerId) return
        if (Math.hypot(event.clientX - current.x, event.clientY - current.y) > 5) current.dragged = true
      }
      if (!armed.current) return
      const visible = event.pointerType !== 'touch' || !!current
      if (visible && !cardMetricsRef.current && latest.current.showCard) {
        const btn = latest.current.getCardButton?.(armed.current)
        if (btn) cardMetricsRef.current = measureCardMetrics(btn)
      }
      positionOverlay(event.clientX, event.clientY, visible, event.pointerType)
      if (visible) updatePreview(event.clientX, event.clientY)
    }
    const up = (event: globalThis.PointerEvent) => {
      const current = gesture.current
      if (!current || current.pointerId !== event.pointerId) return
      const dist = Math.hypot(event.clientX - current.x, event.clientY - current.y)
      let releasedOnButton = false
      if (current.origin === 'button' && current.buttonBounds) {
        const { left, right, top, bottom } = current.buttonBounds
        releasedOnButton = event.clientX >= left && event.clientX <= right && event.clientY >= top && event.clientY <= bottom
      }
      const movedFar = dist > 16 || (current.origin === 'button' && !releasedOnButton)
      current.dragged ||= dist > 5 || (current.origin === 'button' && !releasedOnButton)
      gesture.current = null
      syncTargetCursor()

      const cell = squareAt(event.clientX, event.clientY)
      if (cell && latest.current.enabled && armed.current === current.kind) {
        if (current.origin === 'button') completedPress.current = { kind: current.kind }
        const cardRect = getFloatingCardRect()
        leaveSquare(false)
        latest.current.onTarget(cell.dataset.square as Square, current.kind, { cardRect })
        positionOverlay(event.clientX, event.clientY, event.pointerType !== 'touch' && !!armed.current, event.pointerType)
        if (event.pointerType === 'touch') leaveSquare()
        return
      }

      if (current.origin === 'button') {
        completedPress.current = { kind: current.kind }
        if (movedFar) {
          arm(null)
        } else if (current.previous === current.kind) {
          arm(null)
        } else {
          positionOverlay(event.clientX, event.clientY, event.pointerType !== 'touch', event.pointerType)
        }
        return
      }

      leaveSquare(false)
      arm(null)
    }
    const pointerCancel = (event: globalThis.PointerEvent) => { if (gesture.current?.pointerId === event.pointerId) cancel() }
    const key = (event: KeyboardEvent) => { if (event.key === 'Escape') cancel() }
    const out = (event: globalThis.PointerEvent) => {
      if (event.relatedTarget) return
      leaveSquare()
      if (cursorRef.current) cursorRef.current.style.opacity = '0'
      if (cardOuterRef.current) cardOuterRef.current.style.opacity = '0'
      setFloatingVisibleState(false)
      if (gesture.current) cancel()
    }
    const hidden = () => { if (document.visibilityState !== 'visible') cancel() }
    window.addEventListener('pointerdown', down, true)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', pointerCancel)
    window.addEventListener('keydown', key)
    window.addEventListener('blur', cancel)
    document.addEventListener('pointerout', out)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pointerdown', down, true)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', pointerCancel)
      window.removeEventListener('keydown', key)
      window.removeEventListener('blur', cancel)
      document.removeEventListener('pointerout', out)
      document.removeEventListener('visibilitychange', hidden)
      liftAnimRef.current?.cancel()
      leaveSquare(false)
      delete document.documentElement.dataset.powerTargetingCursor
    }
  }, [])

  const onButtonPointerDown = (kind: MatchPowerKind, event: PointerEvent<HTMLButtonElement>) => {
    if (!event.isPrimary || event.button !== 0 || !latest.current.enabled) return
    completedPress.current = null
    const previous = armed.current
    const bounds = event.currentTarget.getBoundingClientRect()
    const isCard = !!event.currentTarget.closest('[data-power-card]')
    const metrics = isCard ? measureCardMetrics(event.currentTarget) : null

    if (previous !== kind) {
      if (!latest.current.canArm()) {
        completedPress.current = { kind }
        if (previous) arm(null)
        return
      }
      latest.current.onBegin()
    }

    if (metrics) cardMetricsRef.current = metrics
    gesture.current = {
      pointerId: event.pointerId,
      kind,
      origin: 'button',
      previous,
      x: event.clientX,
      y: event.clientY,
      pointerType: event.pointerType,
      dragged: false,
      buttonBounds: { left: bounds.left, right: bounds.right, top: bounds.top, bottom: bounds.bottom },
    }

    if (previous !== kind) {
      pendingLiftRef.current = metrics ? { kind, metrics } : null
      cursorPoint.current = { x: event.clientX, y: event.clientY, visible: true, pointerType: event.pointerType }
      arm(kind)
    } else {
      syncTargetCursor()
      positionOverlay(event.clientX, event.clientY, true, event.pointerType)
    }
  }

  const onButtonClick = (kind: MatchPowerKind, event: MouseEvent<HTMLButtonElement>) => {
    const completed = completedPress.current
    completedPress.current = null
    if (completed?.kind === kind && event.detail > 0) return
    toggleButtonPower(kind, null)
  }

  const onLostPointerCapture = (event: PointerEvent<HTMLButtonElement>) => {
    if (gesture.current?.pointerId === event.pointerId) cancel()
  }

  return {
    cursorRef,
    cardOuterRef,
    cardInnerRef,
    floatingVisible,
    getFloatingCardRect,
    onButtonPointerDown,
    onButtonClick,
    onLostPointerCapture,
    cancel,
  }
}
