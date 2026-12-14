// Farol (coastal striped lighthouse with rotating volumetric light beam) element for the Pátio.
// Pure: parameters, limits, normalization and beam optical metrics; the SVG art and GPU rotation live in
// components/pigchicken/lighthouse-art.tsx.

export const LIGHTHOUSE_SIZE = { w: 200, h: 360 } as const

export type LighthouseParams = {
  // 0..200% (default 100; 0 = light off; above 100% boosts brightness, halo and beam reach)
  intensity: number
  // -180..180 deg/s (default 45; 0 = still beam aimed right; negative = reverse rotation)
  speed: number
}

export const LIGHTHOUSE_LIMITS = {
  intensity: { min: 0, max: 200, step: 5 },
  speed: { min: -180, max: 180, step: 5 },
} as const

export function defaultLighthouse(): LighthouseParams {
  return { intensity: 100, speed: 45 }
}

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function normalizeLighthouse(raw: unknown): LighthouseParams {
  const d = defaultLighthouse()
  if (!raw || typeof raw !== 'object') return d
  const r = raw as Record<string, unknown>
  const intensity = Math.round(clamp(num(r.intensity, d.intensity), LIGHTHOUSE_LIMITS.intensity.min, LIGHTHOUSE_LIMITS.intensity.max))
  const speed = Math.round(clamp(num(r.speed, d.speed), LIGHTHOUSE_LIMITS.speed.min, LIGHTHOUSE_LIMITS.speed.max))
  return { intensity, speed }
}

export type LighthouseBeamMetrics = {
  on: boolean
  // horizontal scale of the volumetric cone in SVG units (1 = 620 SVG units from lantern center)
  reachScale: number
  // layer opacities (0..1) driven smoothly by intensity (0..200)
  beamOpacity: number
  coreOpacity: number
  haloOpacity: number
  flashOpacity: number
  glassGlow: number
}

// Pure optical curve for the lantern and volumetric beam across 0..200% intensity.
export function lighthouseBeamMetrics(intensity: number): LighthouseBeamMetrics {
  const clamped = clamp(Number.isFinite(intensity) ? intensity : 0, LIGHTHOUSE_LIMITS.intensity.min, LIGHTHOUSE_LIMITS.intensity.max)
  if (clamped <= 0) {
    return { on: false, reachScale: 0, beamOpacity: 0, coreOpacity: 0, haloOpacity: 0, flashOpacity: 0, glassGlow: 0 }
  }
  const low = Math.min(1, clamped / 100) // 0..1 for 0..100%
  const high = Math.max(0, (clamped - 100) / 100) // 0..1 for 100..200%
  return {
    on: true,
    reachScale: 0.68 + low * 0.32 + high * 0.38,
    beamOpacity: Math.min(1, 0.22 + low * 0.62 + high * 0.16),
    coreOpacity: Math.min(1, 0.18 + low * 0.54 + high * 0.28),
    haloOpacity: Math.min(1, 0.16 + low * 0.5 + high * 0.34),
    flashOpacity: Math.min(1, 0.2 + low * 0.58 + high * 0.22),
    glassGlow: Math.min(1, 0.35 + low * 0.55 + high * 0.1),
  }
}

// How far past the lighthouse box the beam reaches in world units, so off-screen culling keeps a lighthouse active
// while its sweeping beam still crosses the visible viewport.
export function lighthouseBeamReach(w: number, intensity: number): number {
  const m = lighthouseBeamMetrics(intensity)
  if (!m.on || !Number.isFinite(w) || w <= 0) return 0
  // In the 200x360 viewBox the cone extends 640 units from center (100), so ~540 units past the box edge at reachScale 1.
  return Math.ceil(w * 2.85 * m.reachScale)
}
