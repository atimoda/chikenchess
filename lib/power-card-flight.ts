import type { MatchPowerKind } from './chess-powers'

export interface PowerCardVisualMeta {
  kind: MatchPowerKind
  name: string
  cost: number
  color: string
  art: readonly [number, number, number, number]
}

export const POWER_CARD_SPRITE_WIDTH = 1254
export const POWER_CARD_LIFT_MS = 160
export const POWER_CARD_FLIGHT_MS = 260

export const MATCH_POWER_CARD_META: Record<MatchPowerKind, PowerCardVisualMeta> = {
  freeze: { kind: 'freeze', name: 'Freeze', cost: 3, color: '#36dcff', art: [217, 718, 368, 398] },
  shield: { kind: 'shield', name: 'Shield', cost: 3, color: '#ffc337', art: [638, 718, 368, 398] },
}

export interface ScreenRect {
  left: number
  top: number
  width: number
  height: number
}

/** Measures an element's unrotated box centered on its visual bounding box (safe for tilted hand cards). */
export function measurePowerCardRect(element: HTMLElement | null | undefined): ScreenRect | null {
  if (!element) return null
  const rect = element.getBoundingClientRect()
  const width = element.offsetWidth || rect.width
  const height = element.offsetHeight || rect.height
  if (width <= 0 || height <= 0) return null
  return {
    left: rect.left + rect.width / 2 - width / 2,
    top: rect.top + rect.height / 2 - height / 2,
    width,
    height,
  }
}

export interface MiniPowerCardLayout {
  scale: number
  baseWidth: number
  baseHeight: number
  visualWidth: number
  visualHeight: number
  centerX: number
  centerY: number
}

/**
 * Computes the smaller floating card scale and viewport-clamped center position
 * above the pointer/touch and above the existing circular cursor badge.
 */
export function computeMiniPowerCardLayout(
  pointerX: number,
  pointerY: number,
  pointerType: string,
  baseWidth: number,
  baseHeight: number,
  viewportWidth: number,
  viewportHeight: number,
): MiniPowerCardLayout {
  const safeW = Math.max(40, baseWidth || 88)
  const safeH = Math.max(60, baseHeight || safeW * 1.5)
  const scale = Math.min(0.62, Math.max(0.42, 54 / safeW))
  const visualWidth = safeW * scale
  const visualHeight = safeH * scale
  const gapAbovePointer = pointerType === 'touch' ? 38 : 26
  const rawCenterX = pointerX
  const rawCenterY = pointerY - gapAbovePointer - visualHeight / 2
  const padX = visualWidth / 2 + 4
  const padY = visualHeight / 2 + 4
  const centerX = viewportWidth > padX * 2
    ? Math.max(padX, Math.min(viewportWidth - padX, rawCenterX))
    : rawCenterX
  const centerY = viewportHeight > padY * 2
    ? Math.max(padY, Math.min(viewportHeight - padY, rawCenterY))
    : rawCenterY
  return { scale, baseWidth: safeW, baseHeight: safeH, visualWidth, visualHeight, centerX, centerY }
}

/**
 * Flies a Freeze or Shield power card rapidly from its current floating or hand rect
 * into the center of the selected board square. Cleaned up via `cleanups`.
 */
export function launchPowerCardFlight(
  kind: MatchPowerKind,
  fromRect: ScreenRect | null | undefined,
  targetSquareEl: HTMLElement | null | undefined,
  cleanups: Set<() => void>,
  { hideCost = false, onFinish }: { hideCost?: boolean; onFinish?: () => void } = {},
) {
  if (!fromRect || !targetSquareEl || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    onFinish?.()
    return
  }
  const meta = MATCH_POWER_CARD_META[kind]
  const toRect = targetSquareEl.getBoundingClientRect()
  if (toRect.width <= 0 || toRect.height <= 0) {
    onFinish?.()
    return
  }

  const width = Math.max(32, fromRect.width)
  const height = Math.max(48, fromRect.height)
  const x0 = fromRect.left + fromRect.width / 2
  const y0 = fromRect.top + fromRect.height / 2
  const x1 = toRect.left + toRect.width / 2
  const y1 = toRect.top + toRect.height / 2
  const dx = x1 - x0
  const dy = y1 - y0
  const tilt = Math.max(-16, Math.min(16, dx * 0.045))
  const liftArc = Math.min(28, Math.max(10, Math.hypot(dx, dy) * 0.08))

  const card = document.createElement('div')
  card.setAttribute('aria-hidden', 'true')
  card.dataset.powerCardFlight = kind
  card.style.cssText = [
    'position:fixed',
    'left:0',
    'top:0',
    `width:${width}px`,
    `height:${height}px`,
    `border:1px solid ${meta.color}`,
    'border-radius:6px',
    'background:#080b0d',
    'color:#fff9e7',
    `box-shadow:0 0 12px ${meta.color},2px 6px 14px rgba(0,0,0,.72)`,
    'overflow:hidden',
    'pointer-events:none',
    'z-index:10000',
    'will-change:transform,opacity',
    'transform-origin:50% 50%',
  ].join(';')

  const title = document.createElement('span')
  title.textContent = meta.name
  title.style.cssText = [
    'position:absolute',
    'top:5%',
    'left:6%',
    'width:58%',
    `font-size:${Math.max(7, width * 0.135)}px`,
    'font-weight:750',
    'line-height:1',
    'text-align:left',
    'z-index:1',
    'letter-spacing:-0.04em',
  ].join(';')
  card.appendChild(title)

  if (!hideCost) {
    const cost = document.createElement('span')
    cost.style.cssText = [
      'position:absolute',
      'top:3%',
      'right:3%',
      'display:flex',
      'align-items:center',
      'justify-content:center',
      'gap:2px',
      `border:1px solid ${meta.color}`,
      'background:#090a0c',
      'border-radius:999px',
      'padding:1px 3px',
      `font-size:${Math.max(7.5, width * 0.16)}px`,
      'font-weight:700',
      'line-height:1',
      'z-index:2',
    ].join(';')
    cost.textContent = String(meta.cost)
    const egg = document.createElement('span')
    egg.style.cssText = 'display:inline-block;width:.48em;height:.7em;border-radius:50% 50% 45% 45% / 60% 60% 40% 40%;background:radial-gradient(circle at 32% 25%,#fff8c4 0%,#facc15 43%,#b45309 100%);box-shadow:0 0 3px #fbbf24;'
    cost.appendChild(egg)
    card.appendChild(cost)
  }

  const [artX, artY, artW, artH] = meta.art
  const art = document.createElement('span')
  art.style.cssText = `position:absolute;left:3%;right:3%;bottom:3%;overflow:hidden;border-radius:4px;aspect-ratio:${artW}/${artH};`
  const img = document.createElement('img')
  img.src = '/power-cards/powers-art.png'
  img.alt = ''
  img.draggable = false
  img.style.cssText = `position:absolute;height:auto;max-width:none;user-select:none;pointer-events:none;width:${(POWER_CARD_SPRITE_WIDTH / artW) * 100}%;left:${(-artX / artW) * 100}%;top:${(-artY / artH) * 100}%;`
  art.appendChild(img)
  card.appendChild(art)

  const midX = x0 + dx * 0.58
  const midY = y0 + dy * 0.58 - liftArc
  const startTransform = `translate3d(${x0 - width / 2}px,${y0 - height / 2}px,0) scale(1) rotate(0deg)`
  const midTransform = `translate3d(${midX - width / 2}px,${midY - height / 2}px,0) scale(0.84) rotate(${tilt}deg)`
  const endTransform = `translate3d(${x1 - width / 2}px,${y1 - height / 2}px,0) scale(0.32) rotate(${tilt * 1.4}deg)`

  card.style.transform = startTransform
  document.body.appendChild(card)

  let done = false
  let animation: Animation | null = null
  const cleanup = () => {
    if (done) return
    done = true
    if (animation) {
      animation.onfinish = null
      animation.oncancel = null
      animation.cancel()
    }
    card.remove()
    cleanups.delete(cleanup)
    onFinish?.()
  }
  cleanups.add(cleanup)

  if (typeof card.animate !== 'function') {
    cleanup()
    return
  }

  animation = card.animate(
    [
      { transform: startTransform, opacity: 1, offset: 0 },
      { transform: midTransform, opacity: 1, offset: 0.62 },
      { transform: endTransform, opacity: 0, offset: 1 },
    ],
    { duration: POWER_CARD_FLIGHT_MS, easing: 'cubic-bezier(0.2, 0.85, 0.25, 1)', fill: 'forwards' },
  )
  animation.onfinish = cleanup
  animation.oncancel = cleanup
}
