// Vagalumes (Configurações do Pátio → Vagalumes): glowing fireflies drifting across the Pátio and softly illuminating
// the scenery and characters around them, saved with each Pátio in `settings.fireflies`.
// amount: 0 to 100 (0 = off); lightRadius: 0 to 300 px (gradual radial glow around each firefly; 0 = core only).
// Drawn by components/pigchicken/fireflies.tsx.

export type FirefliesParams = { amount: number; lightRadius: number }

export const FIREFLIES_RANGE = { min: 0, max: 100, step: 1 } as const
export const FIREFLIES_LIGHT_RADIUS = { min: 0, max: 300, step: 5, default: 90 } as const
export const FIREFLIES_DEFAULT: FirefliesParams = { amount: 0, lightRadius: FIREFLIES_LIGHT_RADIUS.default }

const clampInt = (v: unknown, d: number, a: number, b: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(a, Math.min(b, v))) : d

/** Cleans a saved value (object or legacy number): returns undefined when off with default radius. */
export function normalizeFireflies(raw: unknown): FirefliesParams | undefined {
  if (typeof raw === 'number') {
    const amount = clampInt(raw, 0, FIREFLIES_RANGE.min, FIREFLIES_RANGE.max)
    return amount > 0 ? { amount, lightRadius: FIREFLIES_DEFAULT.lightRadius } : undefined
  }
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const amount = clampInt(r.amount, FIREFLIES_DEFAULT.amount, FIREFLIES_RANGE.min, FIREFLIES_RANGE.max)
  const lightRadius = clampInt(r.lightRadius, FIREFLIES_DEFAULT.lightRadius, FIREFLIES_LIGHT_RADIUS.min, FIREFLIES_LIGHT_RADIUS.max)
  if (amount === 0 && lightRadius === FIREFLIES_DEFAULT.lightRadius) return undefined
  return { amount, lightRadius }
}

/** How many fireflies to show for a screen of w × h px (about 120 on a 1600 × 900 screen at 100). */
export function fireflyCount(amount: number, w: number, h: number): number {
  const a = Math.max(FIREFLIES_RANGE.min, Math.min(FIREFLIES_RANGE.max, amount))
  if (a <= 0 || w <= 0 || h <= 0) return 0
  return Math.max(1, Math.round((a / 100) * 120 * (w * h) / (1600 * 900)))
}

/** Organic bioluminescent pulse (0..1): mostly dim with soft warm peaks. */
export function fireflyGlow(phase: number): number {
  const wave = 0.5 + 0.5 * Math.sin(phase)
  return 0.08 + 0.92 * (wave * wave * wave)
}
