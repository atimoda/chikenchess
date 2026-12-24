// Catavento (solar leaf-blade windmill) element for the Pátio, inspired by floating-island wind turbines:
// a slender tapered tower with metallic bronze bands, mechanical base with a small side walkway, and translucent
// veined leaf-shaped blades rotating gently in the wind. Pure: params, palettes and normalization; the SVG art lives
// in components/pigchicken/windmill-art.tsx.
import { msg } from '../i18n'

export const WINDMILL_SIZE = { w: 280, h: 360 } as const

export const WINDMILL_BLADE_STYLES = ['gold', 'ivory', 'emerald', 'azure', 'crimson'] as const
export type WindmillBladeStyle = (typeof WINDMILL_BLADE_STYLES)[number]

export const WINDMILL_BLADE_LABELS: Record<WindmillBladeStyle, string> = {
  gold: msg('Âmbar solar'),
  ivory: msg('Vela clara'),
  emerald: msg('Folha esmeralda'),
  azure: msg('Cristal celeste'),
  crimson: msg('Rubi dourado'),
}

export const WINDMILL_TOWER_STYLES = ['ivory', 'stone', 'wood'] as const
export type WindmillTowerStyle = (typeof WINDMILL_TOWER_STYLES)[number]

export const WINDMILL_TOWER_LABELS: Record<WindmillTowerStyle, string> = {
  ivory: msg('Marfim e bronze'),
  stone: msg('Pedra antiga'),
  wood: msg('Madeira'),
}

export type WindmillParams = {
  blades: number // 2..6 leaf blades (default 3)
  speed: number // -60..60 deg/s (default 18; 0 = still; negative = counter-clockwise)
  bladeStyle: WindmillBladeStyle
  towerStyle: WindmillTowerStyle
  collider: boolean // opt-in climbable tower walls & walkable ledges (default false)
}

export const WINDMILL_LIMITS = {
  blades: { min: 2, max: 6, step: 1 },
  speed: { min: -60, max: 60, step: 2 },
} as const

export function defaultWindmill(): WindmillParams {
  return { blades: 3, speed: 18, bladeStyle: 'gold', towerStyle: 'ivory', collider: false }
}

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

export function normalizeWindmill(raw: unknown): WindmillParams {
  const d = defaultWindmill()
  if (!raw || typeof raw !== 'object') return d
  const r = raw as Record<string, unknown>
  const blades = Math.round(clamp(num(r.blades, d.blades), WINDMILL_LIMITS.blades.min, WINDMILL_LIMITS.blades.max))
  const speed = Math.round(clamp(num(r.speed, d.speed), WINDMILL_LIMITS.speed.min, WINDMILL_LIMITS.speed.max))
  const bladeStyle: WindmillBladeStyle = typeof r.bladeStyle === 'string' && (WINDMILL_BLADE_STYLES as readonly string[]).includes(r.bladeStyle)
    ? (r.bladeStyle as WindmillBladeStyle)
    : d.bladeStyle
  const towerStyle: WindmillTowerStyle = typeof r.towerStyle === 'string' && (WINDMILL_TOWER_STYLES as readonly string[]).includes(r.towerStyle)
    ? (r.towerStyle as WindmillTowerStyle)
    : d.towerStyle
  const collider = !!r.collider
  return { blades, speed, bladeStyle, towerStyle, collider }
}

// Box-local walkable ledges (`data-chicken-line`) and climbable tower walls (`data-chicken-walls`) matching
// WindmillArt's 280x360 viewBox with preserveAspectRatio="xMidYMax meet".
export function windmillColliders(w: number, h: number): { floors: [number, number][][]; walls: [number, number][][] } {
  const scale = Math.min(w / WINDMILL_SIZE.w, h / WINDMILL_SIZE.h)
  const ox = (w - WINDMILL_SIZE.w * scale) / 2
  const oy = h - WINDMILL_SIZE.h * scale
  const pt = (sx: number, sy: number): [number, number] => [ox + sx * scale, Math.min(h - 4, oy + sy * scale)]
  const floors: [number, number][][] = [
    [pt(172, 330), pt(210, 330)], // side mechanical walkway deck
    [pt(175, 314), pt(207, 314)], // side walkway top railing
    [pt(106, 313), pt(174, 313)], // lower bronze pedestal collar
    [pt(114, 270), pt(166, 270)], // mid bronze tower belt
    [pt(123, 174), pt(157, 174)], // upper bronze tower belt
    [pt(122, 148), pt(158, 148)], // top nacelle collar
    [pt(124, 125), pt(156, 125)], // central hub cap crown
  ]
  const walls: [number, number][][] = [
    [pt(126, 154), pt(111, 318), pt(98, 354)], // left tapered tower & base flank
    [pt(154, 154), pt(169, 318), pt(182, 354)], // right tapered tower & base flank
  ]
  return { floors, walls }
}

export const WINDMILL_BLADE_COLORS: Record<WindmillBladeStyle, { light: string; mid: string; deep: string; frame: string; vein: string; glow: string }> = {
  gold: { light: '#fff2a6', mid: '#f2b838', deep: '#c87212', frame: '#4a3623', vein: '#ffe694', glow: '#ffd866' },
  ivory: { light: '#ffffff', mid: '#ede5d2', deep: '#bfb39b', frame: '#524030', vein: '#fffbf0', glow: '#fff4d6' },
  emerald: { light: '#d6ffad', mid: '#5cc954', deep: '#247533', frame: '#2a3d24', vein: '#c4f799', glow: '#82eb78' },
  azure: { light: '#dffaff', mid: '#4ec6fa', deep: '#1b68b3', frame: '#23364a', vein: '#c4f2ff', glow: '#78d8ff' },
  crimson: { light: '#ffd4a8', mid: '#e8523f', deep: '#911f24', frame: '#45201c', vein: '#ffcf96', glow: '#ff8a66' },
}

export const WINDMILL_TOWER_COLORS: Record<WindmillTowerStyle, { light: string; mid: string; shadow: string; band: string; bandDark: string; base: string; outline: string }> = {
  ivory: { light: '#f8f3e8', mid: '#dedbd6', shadow: '#a9b1be', band: '#d6a648', bandDark: '#7a561e', base: '#6b6764', outline: '#342d28' },
  stone: { light: '#b5b1b8', mid: '#8a858f', shadow: '#54515e', band: '#bfa060', bandDark: '#695328', base: '#494652', outline: '#27242e' },
  wood: { light: '#ba8556', mid: '#8e5d34', shadow: '#57361c', band: '#cfa14e', bandDark: '#6e4d18', base: '#4a2f1a', outline: '#26170c' },
}
