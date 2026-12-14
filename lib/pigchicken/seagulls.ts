// Gaivotas (Configurações do Pátio → Gaivotas): flocks of birds flying across the sky with an animated wing-flap
// cycle (opening and closing their wings), saved with each Pátio in `settings.seagulls`. Purely decorative, never
// interacts with gameplay. Inspired by brush-painted gouache silhouettes, with an optional clean style.
// Drawn by components/pigchicken/seagulls.tsx.

import { msg } from '../i18n'

export type SeagullStyle = 'gouache' | 'clean'
export const SEAGULL_STYLES: { id: SeagullStyle; label: string }[] = [
  { id: 'gouache', label: msg('Guache') },
  { id: 'clean', label: msg('Suave') },
]

export type SeagullParams = {
  amount: number
  size: number
  speed: number
  height: number
  flock: number
  color: string
  style: SeagullStyle
}

export const SEAGULL_PCT = { min: 0, max: 100, step: 1 } as const
export const SEAGULL_SCALE = { min: 30, max: 300, step: 5 } as const
export const SEAGULL_SPEED = { min: 0, max: 300, step: 5 } as const

export const SEAGULLS_DEFAULT: SeagullParams = {
  amount: 0,
  size: 100,
  speed: 100,
  height: 70,
  flock: 65,
  color: '#151312',
  style: 'gouache',
}

const HEX = /^#[0-9a-f]{6}$/i
const num = (v: unknown, d: number, a: number, b: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(a, Math.min(b, v))) : d

export function normalizeSeagulls(raw: unknown): SeagullParams | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>, d = SEAGULLS_DEFAULT
  return {
    amount: num(r.amount, d.amount, SEAGULL_PCT.min, SEAGULL_PCT.max),
    size: num(r.size, d.size, SEAGULL_SCALE.min, SEAGULL_SCALE.max),
    speed: num(r.speed, d.speed, SEAGULL_SPEED.min, SEAGULL_SPEED.max),
    height: num(r.height, d.height, SEAGULL_PCT.min, SEAGULL_PCT.max),
    flock: num(r.flock, d.flock, SEAGULL_PCT.min, SEAGULL_PCT.max),
    color: typeof r.color === 'string' && HEX.test(r.color) ? r.color.toLowerCase() : d.color,
    style: SEAGULL_STYLES.some(s => s.id === r.style) ? r.style as SeagullStyle : d.style,
  }
}

/** How many seagulls to fly across a screen of w × h px (~36 on 1600×900 at 100, ~7 at 20, min 1 when amount > 0). */
export function seagullCount(amount: number, w: number, h: number): number {
  const a = Math.max(SEAGULL_PCT.min, Math.min(SEAGULL_PCT.max, amount))
  if (a <= 0 || w <= 0 || h <= 0) return 0
  const areaScale = Math.max(0.55, Math.min(1.6, Math.sqrt((w * h) / (1600 * 900))))
  return Math.max(1, Math.round((a / 100) * 36 * areaScale))
}

export type SeagullWingPose = {
  /** Wing tip vertical elevation: +1 raised high in a tight V (upstroke), 0 open wide, -1 swept down (downstroke). */
  lift: number
  /** Horizontal wingspan factor: 0.62 when wings close up/down, 1.0 when open wide mid-flap. */
  spread: number
  /** Elbow bend (0..1): positive arches the inner wing upward like a soaring gull. */
  bend: number
  /** Subtle vertical counter-bob of the bird's body during the stroke (-1..1). */
  bodyBob: number
}

/** Smooth flapping + brief gliding pose from a continuous phase (radians). Pure. */
export function seagullWingPose(phase: number): SeagullWingPose {
  // Blend a natural wingbeat with brief soaring glides every ~4 beats (starts mid-flap at phase 0)
  const glideGate = 0.5 - 0.5 * Math.cos(phase * 0.22)
  const glide = glideGate > 0.84 ? (glideGate - 0.84) / 0.16 : 0
  // Asymmetric stroke: brisk downstroke, slightly softer upstroke
  const s = Math.sin(phase)
  const flap = s + 0.18 * Math.sin(phase * 2 - 0.6)
  const rawLift = Math.max(-1, Math.min(1, flap / 1.15))
  // While gliding, hold a relaxed slightly raised V-arc
  const lift = rawLift * (1 - glide) + 0.34 * glide
  // Wings open widest around lift = 0 and tuck inward when raised high or tucked down
  const spread = 1 - 0.34 * (lift * lift)
  const bend = 0.35 + 0.45 * Math.max(0, -lift) + 0.25 * glide
  // Body rises slightly on the downstroke and dips slightly on the upstroke
  const bodyBob = -lift * 0.65
  return { lift, spread, bend, bodyBob }
}
