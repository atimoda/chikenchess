// Galo dos ventos (a rooster weathervane with a pinwheel on its post): its parameters, palettes, shape and how the wind
// moves it. The rooster turns to face where the wind comes from; the pinwheel spins with its strength, to the side it
// blows. Pure: no DOM; the art lives in components/pigchicken/wind-vane-art.tsx.
import { msg } from '../i18n'
import type { Wind } from './weather'

export const WIND_VANE_SIZE = { w: 130, h: 300 } as const

export const VANE_METALS = ['copper', 'verdigris', 'iron', 'gold'] as const
export type VaneMetal = (typeof VANE_METALS)[number]
export const VANE_METAL_LABELS: Record<VaneMetal, string> = { copper: msg('Cobre'), verdigris: msg('Cobre envelhecido'), iron: msg('Ferro preto'), gold: msg('Dourado') }
export const VANE_METAL_COLORS: Record<VaneMetal, { light: string; mid: string; deep: string; line: string }> = {
  copper: { light: '#f0a872', mid: '#c06a3a', deep: '#7c3a1d', line: '#3b1a0d' },
  verdigris: { light: '#a9dcc6', mid: '#5fa58d', deep: '#2f6659', line: '#17352f' },
  iron: { light: '#6c7684', mid: '#39414d', deep: '#1b2028', line: '#0b0e12' },
  gold: { light: '#ffe9a0', mid: '#e0a92f', deep: '#95640f', line: '#4a2f06' },
}

export const VANE_WHEELS = ['red', 'blue', 'color', 'zinc'] as const
export type VaneWheel = (typeof VANE_WHEELS)[number]
export const VANE_WHEEL_LABELS: Record<VaneWheel, string> = { red: msg('Vermelho e creme'), blue: msg('Azul e amarelo'), color: msg('Colorido'), zinc: msg('Zinco') }
// the blades' colours in turn: the front of each and its folded back
export const VANE_WHEEL_COLORS: Record<VaneWheel, [front: string, back: string][]> = {
  red: [['#e2483d', '#9c2620'], ['#f7ead0', '#c4b08a']],
  blue: [['#3f8fd8', '#215a94'], ['#ffd255', '#bd8a1c']],
  color: [['#e2483d', '#9c2620'], ['#ffc93f', '#b98414'], ['#4fb56a', '#2a7340'], ['#3f8fd8', '#215a94']],
  zinc: [['#cfd6dd', '#8a949f']],
}

/** pinwheel: whether it has one under the rooster */
export type WindVaneParams = { pinwheel: boolean; metal: VaneMetal; wheel: VaneWheel; blades: number }
// (always even, so two colours take turns all the way round)
export const VANE_BLADES = { min: 4, max: 8, step: 2 } as const
export const defaultWindVane = (): WindVaneParams => ({ pinwheel: true, metal: 'copper', wheel: 'red', blades: 6 })

export function normalizeWindVane(raw: unknown): WindVaneParams {
  const d = defaultWindVane(), r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    pinwheel: r.pinwheel !== false,
    metal: VANE_METALS.includes(r.metal as VaneMetal) ? r.metal as VaneMetal : d.metal,
    wheel: VANE_WHEELS.includes(r.wheel as VaneWheel) ? r.wheel as VaneWheel : d.wheel,
    blades: typeof r.blades === 'number' && Number.isFinite(r.blades) ? 2 * Math.round(Math.max(VANE_BLADES.min, Math.min(VANE_BLADES.max, r.blades)) / 2) : d.blades,
  }
}

// The head (rooster and pinwheel) keeps its proportions; what is left of the height only stretches the post. `s` is the
// scale of the drawing's units, W and H the box in those units.
export const VANE_ARROW_Y = 102, VANE_HUB_Y = 154, VANE_HEAD = 206, VANE_BARE_HEAD = 134
export function windVaneShape(w: number, h: number, pinwheel = true) {
  const s = Math.max(0.001, Math.min(w / WIND_VANE_SIZE.w, h / (pinwheel ? VANE_HEAD : VANE_BARE_HEAD)))
  return { s, W: w / s, H: h / s }
}

// ---------- the wind on it ----------
/** yaw: which way the rooster faces, in rad around the post (0: right, PI: left); turn: how fast it changes; angle and
 * spin: the pinwheel's, in degrees and degrees per s (positive: clockwise); t: its own clock */
export type VaneState = { yaw: number; turn: number; angle: number; spin: number; t: number }
export const vaneAtRest = (): VaneState => ({ yaw: 0, turn: 0, angle: 0, spin: 0, t: 0 })
/** Wind (px/s) too weak to move it. */
export const VANE_CALM = 12
/** Degrees per s for each px/s of wind, and at most (faster, the blades would seem to go backward at 30 FPS). */
const SPIN = 0.9
export const VANE_SPIN_MAX = 600

/** One frame of it. still: reduced motion, where the rooster only points and the pinwheel stands. */
export function vaneStep(s: VaneState, wind: Wind, dt: number, still = false) {
  const calm = Math.abs(wind.x) < VANE_CALM, force = calm ? 0 : Math.min(1, Math.abs(wind.x) / 500)
  dt = Math.max(0, Math.min(0.05, dt))
  s.t += dt
  // into the wind: blowing to the right, it faces left. Calm, it stays on the side it is on
  const side = calm ? (Math.cos(s.yaw) >= 0 ? 0 : Math.PI) : wind.x > 0 ? Math.PI : 0
  if (still) { s.yaw = side; s.turn = s.spin = 0; return }
  const aim = side + force * (0.45 * Math.sin(s.t * 3.1) + 0.25 * Math.sin(s.t * 6.7 + 1))
  const stiff = 5 + 40 * force
  s.turn += ((aim - s.yaw) * stiff - s.turn * 0.7 * Math.sqrt(stiff)) * dt
  s.yaw += s.turn * dt
  if (calm && Math.abs(s.turn) < 0.01 && Math.abs(aim - s.yaw) < 0.01) { s.yaw = aim; s.turn = 0 }
  // the pinwheel takes the wind fast and coasts for a while when it is over
  const spin = calm ? 0 : Math.max(-VANE_SPIN_MAX, Math.min(VANE_SPIN_MAX, wind.x * SPIN))
  s.spin += (spin - s.spin) * (1 - Math.exp(-dt * (Math.abs(spin) > Math.abs(s.spin) ? 2.4 : 0.8)))
  if (!spin && Math.abs(s.spin) < 1) s.spin = 0
  s.angle = (s.angle + s.spin * dt) % 360
}
/** How wide the turned rooster looks (1 to -1, negative facing left); never so thin that it vanishes. */
export function vaneWidth(yaw: number) { const c = Math.cos(yaw); return Math.abs(c) < 0.05 ? (c < 0 ? -0.05 : 0.05) : c }
