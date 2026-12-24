// Poste de luz (a street lamp with four kinds of cover) and the Luminária of the Postes de energia: parameters, limits,
// normalization, the lamp's shape and the light it throws (where it starts, how far it goes and in which directions).
// Pure: no DOM; the art lives in components/pigchicken/street-lamp-art.tsx.

import { msg } from '../i18n'

export const STREET_LAMP_SIZE = { w: 90, h: 360 } as const

// globe: a bare globe, light everywhere; cap: a globe with a small lid, light leaks up around it; half: the lid covers the
// globe's top half, light to the sides and down; full: a bell around the bulb, only a cone to the ground
export const LAMP_COVERS = ['globe', 'cap', 'half', 'full'] as const
export type LampCover = (typeof LAMP_COVERS)[number]
export const LAMP_COVER_LABELS: Record<LampCover, string> = { globe: msg('Globo aberto'), cap: msg('Globo com tampa'), half: msg('Meia cúpula'), full: msg('Cúpula fechada') }

// intensity: brightness (0 = off); reach: how far the light goes; spread: how open the cone is (only where there is one),
// all in % of the lamp's own; color: the light's; auto: it turns itself off from the hour offFrom to offTo of the Pátio's sky
export type LampLight = { intensity: number; reach: number; spread: number; color: string; auto: boolean; offFrom: number; offTo: number }
export type StreetLampParams = LampLight & { cover: LampCover }
// the arm of a Poste de energia's Luminária goes out to one side
export type PoleLampParams = LampLight & { side: 'left' | 'right' }

export const LAMP_LIMITS = {
  intensity: { min: 0, max: 200, step: 5 },
  reach: { min: 50, max: 200, step: 5 },
  spread: { min: 50, max: 200, step: 5 },
} as const
export const LAMP_HOUR = { min: 0, max: 24, step: 0.5 } as const
export const LAMP_DEFAULT: LampLight = { intensity: 100, reach: 100, spread: 100, color: '#ffd27a', auto: true, offFrom: 8, offTo: 18 }

export const defaultStreetLamp = (cover: LampCover = 'full'): StreetLampParams => ({ cover, ...LAMP_DEFAULT })
export const defaultPoleLamp = (): PoleLampParams => ({ side: 'left', ...LAMP_DEFAULT })

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const hourOf = (v: unknown, d: number) => typeof v === 'number' && Number.isFinite(v) ? Math.round(clamp(v, LAMP_HOUR.min, LAMP_HOUR.max) / LAMP_HOUR.step) * LAMP_HOUR.step : d
const pct = (v: unknown, key: keyof typeof LAMP_LIMITS) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(clamp(v, LAMP_LIMITS[key].min, LAMP_LIMITS[key].max)) : LAMP_DEFAULT[key]

function normalizeLight(r: Record<string, unknown>): LampLight {
  return {
    intensity: pct(r.intensity, 'intensity'), reach: pct(r.reach, 'reach'), spread: pct(r.spread, 'spread'),
    color: typeof r.color === 'string' && /^#[0-9a-f]{6}$/i.test(r.color) ? r.color.toLowerCase() : LAMP_DEFAULT.color,
    auto: r.auto !== false, offFrom: hourOf(r.offFrom, LAMP_DEFAULT.offFrom), offTo: hourOf(r.offTo, LAMP_DEFAULT.offTo),
  }
}
const record = (raw: unknown) => (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
export function normalizeStreetLamp(raw: unknown): StreetLampParams {
  const r = record(raw)
  return { cover: LAMP_COVERS.includes(r.cover as LampCover) ? r.cover as LampCover : 'full', ...normalizeLight(r) }
}
export function normalizePoleLamp(raw: unknown): PoleLampParams {
  const r = record(raw)
  return { side: r.side === 'right' ? 'right' : 'left', ...normalizeLight(r) }
}

// whether it shines at an hour (0 to 24) of the sky; the hours off may cross midnight, and equal ones turn nothing off
export function lampOn(light: LampLight, hour: number): boolean {
  if (light.intensity <= 0) return false
  if (!light.auto) return true
  const h = ((hour % 24) + 24) % 24, a = light.offFrom, b = light.offTo
  return a <= b ? h < a || h >= b : h < a && h >= b
}

// ---------- shape ----------
// The head keeps its proportions from the element's width; the height only stretches the post. `s` is the scale of the
// drawing's units, `cx` the post's middle and `H` the height, both in those units.
export function streetLampShape(w: number, h: number) {
  const s = Math.max(0.001, Math.min(w / STREET_LAMP_SIZE.w, h / 150))
  return { s, cx: w / s / 2, W: w / s, H: h / s }
}
export const GLOBE = { y: 26, r: 20 } as const // the bulb's globe, in the head's units
export const BELL = { mouth: 38, half: 23 } as const // the bell's open bottom

// the Luminária on a Poste de energia: the arm leaves the post at (x0, y0) and ends in the head at (x, y), in the
// element's own pixels; k is the scale of the head (it does not stretch with the post's box)
export function poleLampShape(w: number, h: number, side: PoleLampParams['side']) {
  const k = h / 440, dir = side === 'left' ? -1 : 1
  return { k, dir, x0: w / 2, y0: h * 0.41, x: w / 2 + dir * 104 * k, y: h * 0.285 }
}

// ---------- light ----------
// box: where the light is painted (left, top, width, height) in the element's pixels; (ox, oy): where it starts, from that
// box's corner; radius: where it has faded out; rays: how strong it is by direction, [degrees clockwise from straight up,
// 0 to 1], from 0 to 360 (null: the same everywhere); pool: the lit patch on the floor
export type LampBeam = {
  left: number; top: number; width: number; height: number; ox: number; oy: number; radius: number
  rays: [number, number][] | null; pool: { x: number; y: number; rx: number } | null; cone: boolean
}

// the same on both sides of the lamp: the right half given, from up (0) to down (180)
const symmetric = (half: [number, number][]): [number, number][] =>
  [...half, ...half.slice(0, -1).reverse().map(([a, v]): [number, number] => [360 - a, v])]

// a cone toward the floor out of an opening `half` wide on each side at (x, y): it starts above the opening, where its
// edges meet, and is cut at the opening and at the lamp's foot
function coneBeam(x: number, y: number, half: number, foot: number, angle: number, reach: number): LampBeam {
  const tan = Math.tan(angle * Math.PI / 180)
  const up = half / tan, fall = Math.max(1, foot - y)
  const radius = up + fall * 1.3 * reach
  const soft = Math.min(89, angle * 1.3)
  const low = Math.min(fall, radius - up)
  const wide = Math.min(radius, (up + low) * Math.tan(soft * Math.PI / 180))
  return {
    left: x - wide, top: y, width: wide * 2, height: low, ox: wide, oy: -up, radius, cone: true,
    rays: symmetric([[0, 0], [180 - soft, 0], [180 - angle * 0.85, 0.62], [180 - angle * 0.4, 0.95], [180, 1]]),
    pool: low >= fall ? { x, y: foot, rx: (up + fall) * tan * 1.15 } : null,
  }
}

export function streetLampBeam(lamp: StreetLampParams, w: number, h: number): LampBeam | null {
  if (lamp.intensity <= 0) return null
  const { s } = streetLampShape(w, h), x = w / 2, reach = lamp.reach / 100, open = lamp.spread / 100
  if (lamp.cover === 'full') return coneBeam(x, BELL.mouth * s, BELL.half * 0.9 * s, h, clamp(21 * open, 8, 60), reach)
  const y = GLOBE.y * s, r = (lamp.cover === 'half' ? 190 : lamp.cover === 'cap' ? 165 : 180) * s * reach
  // the lid's edge: past it the light opens out (spread moves the edge, up to a little over the horizon)
  const edge = clamp(92 - (open - 1) * 24, 68, 104)
  const rays = lamp.cover === 'globe' ? null : lamp.cover === 'half'
    ? symmetric([[0, 0], [edge - 14, 0], [edge, 0.75], [edge + 14, 1], [180, 0.8]])
    : symmetric([[0, 0], [14, 0.04], [clamp(32 * open, 22, 62), 0.95], [clamp(46 * open, 36, 78), 0.42], [100, 0.5], [180, 0.6]])
  return { left: x - r, top: y - r, width: r * 2, height: Math.min(r * 2, h - (y - r)), ox: r, oy: r, radius: r, rays, pool: null, cone: false }
}

export function poleLampBeam(lamp: PoleLampParams, w: number, h: number): LampBeam | null {
  if (lamp.intensity <= 0) return null
  const p = poleLampShape(w, h, lamp.side)
  return coneBeam(p.x, p.y + 5 * p.k, 13 * p.k, h, clamp(32 * lamp.spread / 100, 10, 68), lamp.reach / 100)
}

// brightness of each part (0 to 1) for an intensity of 0 to 200
export function lampGlow(intensity: number) {
  const low = Math.min(1, intensity / 100), high = clamp((intensity - 100) / 100, 0, 1)
  return intensity <= 0 ? { light: 0, bulb: 0 } : { light: 0.12 + low * 0.5 + high * 0.38, bulb: 0.4 + low * 0.5 + high * 0.1 }
}

// ---------- in a layout ----------
type Lit = { kind: string; x: number; y: number; w: number; h: number; rot: number; params: { streetlamp?: StreetLampParams; power?: { lamp?: PoleLampParams } } }
export const poleLamp = (el: Pick<Lit, 'kind' | 'params'>) => (el.kind === 'pole' ? el.params.power?.lamp : undefined)

// how far the light and the arm go past the element's box (a turned one's too), so it is still drawn when only they are
// on the screen; 0 for one with no lamp
export function lampOverhang(el: Pick<Lit, 'kind' | 'w' | 'h' | 'params'>): number {
  const pole = poleLamp(el), street = el.kind === 'streetlamp' ? el.params.streetlamp ?? defaultStreetLamp() : undefined
  const beam = pole ? poleLampBeam(pole, el.w, el.h) : street ? streetLampBeam(street, el.w, el.h) : null
  const arm = pole ? 130 * el.h / 440 : 0
  if (!beam) return Math.ceil(arm)
  const pool = beam.pool ? Math.max(beam.pool.rx - beam.pool.x, beam.pool.x + beam.pool.rx - el.w) : 0
  return Math.ceil(Math.max(0, arm, -beam.left, -beam.top, beam.left + beam.width - el.w, pool))
}
