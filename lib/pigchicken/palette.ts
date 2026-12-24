// Paleta de cores (Configurações do Pátio → Paleta de cores, and the question on entering a Pátio one may edit): a
// colour filter over the whole scene, saved with the Pátio in `settings.palette`. Without it: Sem filtro.
// A palette is four inks: where the scene is dark (dark), light (light), warm (warm: reds, oranges, yellows) and
// cool (cool: blues). Every colour of the scene is redrawn between them, by its lightness and by how warm or cool it is.
// amount: how much of the filter shows over the scene's own colours; contrast (100 = usual) and brightness (0 = usual)
// act on the lightness; split (100 = usual): how strongly the warm and the cool inks show (0: only dark and light).
import { msg } from '../i18n'

export type PaletteInk = 'dark' | 'light' | 'warm' | 'cool'
export type PaletteLevel = 'amount' | 'contrast' | 'brightness' | 'split'
export type PaletteParams = { id: string } & Record<PaletteInk, string> & Record<PaletteLevel, number>

export const PALETTE_INKS: { id: PaletteInk; label: string }[] = [
  { id: 'dark', label: msg('Sombras') }, { id: 'cool', label: msg('Cores frias') },
  { id: 'warm', label: msg('Cores quentes') }, { id: 'light', label: msg('Luzes') },
]
export const PALETTE_RANGE: Record<PaletteLevel, { min: number; max: number; step: number }> = {
  amount: { min: 5, max: 100, step: 1 }, contrast: { min: 50, max: 200, step: 5 },
  brightness: { min: -50, max: 50, step: 1 }, split: { min: 0, max: 200, step: 5 },
}

const preset = (id: string, label: string, dark: string, cool: string, warm: string, light: string, levels: Partial<Record<PaletteLevel, number>> = {}) =>
  ({ label, params: { id, dark, light, warm, cool, amount: 100, contrast: 100, brightness: 0, split: 100, ...levels } as PaletteParams })
export const PALETTES = [
  preset('indigo', msg('Índigo'), '#14233a', '#5b4fd0', '#f4702c', '#f6e7c8', { contrast: 115 }),
  preset('woodblock', msg('Gravura'), '#1d2b49', '#4c8ba5', '#d8573d', '#f3e6cd', { contrast: 110 }),
  preset('neon', msg('Neon'), '#190a3a', '#1fc4ee', '#ff3b98', '#fdeeff', { contrast: 120, split: 130 }),
  preset('candy', msg('Algodão-doce'), '#5b4b7d', '#93c6f4', '#ffa3b4', '#fff6ec', { contrast: 90 }),
  preset('moss', msg('Musgo'), '#14271d', '#3f8c7c', '#d9a23b', '#f0edcf', { contrast: 110 }),
  preset('abyss', msg('Abismo'), '#04101f', '#0f6f9c', '#4fd6c0', '#dcf7f2', { contrast: 115 }),
  preset('sepia', msg('Foto antiga'), '#2a1a10', '#87786a', '#c98848', '#f7e8c8'),
  preset('noir', msg('Noir'), '#0b0b0e', '#59616d', '#d3282b', '#f5f3ee', { contrast: 125 }),
  preset('handheld', msg('Portátil'), '#10380f', '#326530', '#8dac12', '#cbdc5a', { contrast: 115 }),
]
export const paletteOf = (id: string) => PALETTES.find(p => p.params.id === id)

const HEX = /^#[0-9a-f]{6}$/i
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

/** What was saved, cleaned; undefined (Sem filtro) when it names no palette. */
export function normalizePalette(raw: unknown): PaletteParams | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const base = typeof r.id === 'string' ? paletteOf(r.id)?.params : undefined
  if (!base) return undefined
  const out = { ...base }
  for (const { id } of PALETTE_INKS) { const v = r[id]; if (typeof v === 'string' && HEX.test(v)) out[id] = v.toLowerCase() }
  for (const k of Object.keys(PALETTE_RANGE) as PaletteLevel[]) {
    const v = r[k], g = PALETTE_RANGE[k]
    if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.round(clamp(v, g.min, g.max))
  }
  return out
}

// ---------- the filter: two colour matrices (rows R, G, B of an SVG feColorMatrix, colours 0 to 1) ----------
// lightness of a colour, and how fast a colour counts as fully warm or cool (red minus blue)
const LUMA = [0.3, 0.59, 0.11]
const SPLIT = 1.7
// the lightness at which a fully warm / cool colour is exactly its ink
const WARM_AT = 0.6, COOL_AT = 0.5
const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)

export type PaletteMatrices = { measure: number[][]; ink: number[][] }
/** measure: a scene colour → (lightness, warmth, coolness), each cut to 0..1 by the filter; ink: those → the palette. */
export function paletteMatrices(p: PaletteParams): PaletteMatrices {
  const c = p.contrast / 100, k = SPLIT * p.split / 100
  const [dark, light, warm, cool] = [p.dark, p.light, p.warm, p.cool].map(rgb)
  const at = (l: number, i: number) => dark[i] + (light[i] - dark[i]) * l
  return {
    measure: [
      [...LUMA.map(v => v * c), 0, 0.5 - 0.5 * c + p.brightness / 100],
      [k, 0, -k, 0, 0],
      [-k, 0, k, 0, 0],
    ],
    ink: [0, 1, 2].map(i => [light[i] - dark[i], warm[i] - at(WARM_AT, i), cool[i] - at(COOL_AT, i), 0, dark[i]]),
  }
}
export const matrixValues = (rows: number[][]) => [...rows, [0, 0, 0, 1, 0]].map(r => r.map(v => +v.toFixed(4)).join(' ')).join(' ')
/** The colour (0 to 1 each) the filter gives a scene colour, as the browser computes it. */
export function paletteColor(p: PaletteParams, color: number[]): number[] {
  const { measure, ink } = paletteMatrices(p), k = p.amount / 100
  const apply = (m: number[][], v: number[]) => m.map(r => clamp(r[0] * v[0] + r[1] * v[1] + r[2] * v[2] + r[4], 0, 1))
  return apply(ink, apply(measure, color)).map((v, i) => v * k + color[i] * (1 - k))
}

// ---------- the question on entering (this browser's preference, on by default) ----------
const ASK_KEY = 'chickenchess:patio-look-ask:v1'
export const loadLookAsk = () => { try { return localStorage.getItem(ASK_KEY) !== 'off' } catch { return true } }
export const saveLookAsk = (on: boolean) => { try { if (on) localStorage.removeItem(ASK_KEY); else localStorage.setItem(ASK_KEY, 'off') } catch { /* private window: it asks again */ } }
