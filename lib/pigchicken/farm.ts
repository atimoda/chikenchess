// The things of a Brazilian sítio (docs/mechanics/patio/farm.md): the Galinheiro, whose hens and roosters come out and
// follow the first player of each screen from a distance (the flock is components/pigchicken/coop-flock.ts, how they
// walk lib/chicken/chick-follow.ts), and the Peças de sítio, which are only scenery.
import { msg } from '../i18n'

export type CoopParams = {
  hens: number // the Carijó first, then the other Brazilian hens in turn
  roosters: number
  keep: number // how far behind the player the nearest one stays (world px)
  flip: boolean
}
export const COOP_SIZE = { w: 660, h: 330 }
export const COOP_MIN = { w: 420, h: 210 }
export const COOP_HENS = { min: 0, max: 8, default: 4 }
export const COOP_ROOSTERS = { min: 0, max: 2, default: 1 }
export const COOP_KEEP = { min: 120, max: 600, default: 230 }
export const defaultCoop = (): CoopParams => ({ hens: COOP_HENS.default, roosters: COOP_ROOSTERS.default, keep: COOP_KEEP.default, flip: false })
const whole = (v: unknown, r: { min: number; max: number; default: number }) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(r.min, Math.min(r.max, v))) : r.default
export function normalizeCoop(raw: unknown): CoopParams {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof CoopParams, unknown>>
  return { hens: whole(p.hens, COOP_HENS), roosters: whole(p.roosters, COOP_ROOSTERS), keep: whole(p.keep, COOP_KEEP), flip: p.flip === true }
}

// The drawing's own measures (components/pigchicken/farm-art.tsx draws in this box): the hut on its stilts at the left
// with its ramp, the wire run at the right.
export const COOP_VIEW = { w: 660, h: 330 }
export const COOP_HUT = { l: 26, r: 264, floor: 214, eaves: 92, ridge: 26, door: 212 }
export const COOP_RAMP = { top: [250, 214], foot: [356, 326] } as const
export const COOP_RUN = { l: 264, r: 644, top: 118 }

const at = (el: { x: number; y: number; w: number; h: number }, flip: boolean) => (x: number, y: number): [number, number] =>
  [el.x + (flip ? COOP_VIEW.w - x : x) * el.w / COOP_VIEW.w, el.y + y * el.h / COOP_VIEW.h]
/** the roof's two slopes, the porch at its door and the ramp, as floors she can stand on (world points) */
export function coopFloors(el: { x: number; y: number; w: number; h: number }, flip: boolean): [number, number][][] {
  const p = at(el, flip), H = COOP_HUT, mid = (H.l + H.r) / 2
  const lines = [
    [p(H.l - 18, H.eaves + 8), p(mid, H.ridge), p(H.r + 18, H.eaves + 8)],
    [p(COOP_RAMP.top[0] - 40, H.floor), p(...COOP_RAMP.top), p(...COOP_RAMP.foot)],
  ]
  return lines.map(l => (l[0][0] <= l[l.length - 1][0] ? l : l.reverse()))
}
/** where the nth bird of the coop stands when the Pátio opens: in the run, on the ground */
export function coopSpot(el: { x: number; y: number; w: number; h: number }, flip: boolean, n: number, of: number): { x: number; y: number } {
  const [x, y] = at(el, flip)(COOP_RUN.l + 60 + (COOP_RUN.r - COOP_RUN.l - 100) * (of < 2 ? 0.5 : n / (of - 1)), COOP_VIEW.h)
  return { x, y }
}

export const FARM_PROPS = ['fence', 'corn', 'banana', 'garden'] as const
export type FarmPropStyle = (typeof FARM_PROPS)[number]
export type FarmPropParams = { style: FarmPropStyle; flip: boolean }
export const FARM_PROP_LABELS: Record<FarmPropStyle, string> = { fence: msg('Cerca de madeira'), corn: msg('Milharal'), banana: msg('Bananeira'), garden: msg('Horta') }
export const FARM_PROP_SIZE: Record<FarmPropStyle, { w: number; h: number }> = { fence: { w: 480, h: 96 }, corn: { w: 420, h: 230 }, banana: { w: 260, h: 330 }, garden: { w: 380, h: 74 } }
export const defaultFarmProp = (style: FarmPropStyle = 'fence'): FarmPropParams => ({ style, flip: false })
export function normalizeFarmProp(raw: unknown): FarmPropParams {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof FarmPropParams, unknown>>
  return { style: FARM_PROPS.includes(p.style as FarmPropStyle) ? p.style as FarmPropStyle : 'fence', flip: p.flip === true }
}
