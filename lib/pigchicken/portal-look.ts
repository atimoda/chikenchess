// How a portal looks: its shape (the egg, or the round ring it always had), its style, and the style's hue and
// strength. A portal that says nothing has the game's look (an egg of lightning); only what differs from it is kept in
// the layout, so every portal saved before this has the egg too. Drawn by components/pigchicken/draw/portal-paint.ts.
import { msg } from '@/lib/i18n'

export const PORTAL_SHAPES = ['egg', 'round'] as const
export type PortalShape = typeof PORTAL_SHAPES[number]
export const PORTAL_SHAPE_LABELS: Record<PortalShape, string> = { egg: msg('Ovo'), round: msg('Redondo') }

// hue: the colour (degrees) its sparks and its flash take
export const PORTAL_STYLES = [
  { id: 'bolt', label: msg('Eletricidade'), hue: 210 },
  { id: 'crystal', label: msg('Cristal'), hue: 190 },
  { id: 'galaxy', label: msg('Galáxia'), hue: 290 },
  { id: 'stars', label: msg('Estrelas'), hue: 190 },
  { id: 'vortex', label: msg('Vórtice'), hue: 280 },
  { id: 'sparks', label: msg('Faíscas'), hue: 42 },
  { id: 'fire', label: msg('Fogo'), hue: 28 },
  { id: 'hole', label: msg('Buraco negro'), hue: 212 },
  { id: 'twin', label: msg('Gelo e fogo'), hue: 250 },
  { id: 'beams', label: msg('Feixes de luz'), hue: 45 },
] as const
export type PortalStyle = typeof PORTAL_STYLES[number]['id']

export type PortalLook = { shape: PortalShape; style: PortalStyle; hue: number; glow: number }
export const PORTAL_LOOK: Readonly<PortalLook> = { shape: 'egg', style: 'bolt', hue: 0, glow: 100 }
/** hue: degrees turned from the style's own colours; glow: % of the style's own strength */
export const PORTAL_HUE_MAX = 359
export const PORTAL_GLOW = { min: 20, max: 200 }

const whole = (v: unknown, lo: number, hi: number, d: number) => typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.max(lo, Math.min(hi, v))) : d
/** The whole look of a portal, whatever its params say. */
export function portalLook(raw?: unknown): PortalLook {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof PortalLook, unknown>>
  return {
    shape: PORTAL_SHAPES.find(s => s === p.shape) ?? PORTAL_LOOK.shape,
    style: PORTAL_STYLES.find(s => s.id === p.style)?.id ?? PORTAL_LOOK.style,
    hue: whole(p.hue, 0, PORTAL_HUE_MAX, PORTAL_LOOK.hue),
    glow: whole(p.glow, PORTAL_GLOW.min, PORTAL_GLOW.max, PORTAL_LOOK.glow),
  }
}
/** What a layout keeps of it: only what is not the game's look (undefined: nothing). */
export function storedPortalLook(raw: unknown): Partial<PortalLook> | undefined {
  const look = portalLook(raw), kept = Object.entries(look).filter(([k, v]) => PORTAL_LOOK[k as keyof PortalLook] !== v)
  return kept.length ? Object.fromEntries(kept) as Partial<PortalLook> : undefined
}

// ---------- the shape ----------
/** An egg is the ring's lower half and, over its middle, the same half this many times as tall. */
export const EGG_TOP = 1.6
export const portalTop = (shape: PortalShape) => (shape === 'egg' ? EGG_TOP : 1)
/** How much taller than the ring (its diameter d) it stands. */
export const portalRise = (shape: PortalShape, d: number) => (d / 2) * (portalTop(shape) - 1)
/** The colour of what it throws around (its sparks, its flash). */
export const portalHue = (look: PortalLook) => (PORTAL_STYLES.find(s => s.id === look.style)!.hue + look.hue) % 360
