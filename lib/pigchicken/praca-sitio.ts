// The two ends of the "Praça dos Portais" (docs/mechanics/patio/lobbies.md): at its left, where the players are born, a
// Brazilian sítio with its Galinheiro; after a walk, the square itself; at its right, the football court with its ball.
// `withSitio` puts them round a square: the code's own (example-menu.ts) and, through the migration that
// scripts/praca-sitio-migration.cjs writes, the one of the database, which the admin went on changing in the Modo editor.
import { createElement, normalizeElement, type ElementKind, type LayoutElement, type PatioLayout } from './layout'
import { COURT_SIZE, defaultCourt } from './football'
import { COOP_SIZE, defaultCoop, defaultFarmProp, type FarmPropStyle } from './farm'
import { housePreset } from './houses'
import { treePreset, type TreeStyle } from './trees'
import { WORLD_GROUND_Y } from './world'

const G = WORLD_GROUND_Y
/** how far right everything the square had goes */
export const SITIO_SHIFT = 4000
/** where the entry portal stands: in the Galinheiro's run */
export const SITIO_ENTRY = { x: 1105, y: G - 144 }

/** an element of the square in its new place (one in a depth slides less, as it does with the camera) */
export const shiftedX = (el: { x: number; depth?: number }) => Math.round((el.x + SITIO_SHIFT * (1 - (el.depth ?? 0))) * 10) / 10

function maker() {
  let n = 0
  const out: LayoutElement[] = []
  const add = (kind: ElementKind, raw: Partial<LayoutElement>) => { out.push(normalizeElement({ ...createElement(kind, 0, 0), id: `${kind}-sitio${++n}`, ...raw })!) }
  const prop = (style: FarmPropStyle, x: number, w: number, h: number, extra: Partial<LayoutElement> & { flip?: boolean } = {}) => {
    const { flip = false, ...rest } = extra
    add('farmprop', { x, y: G - h, w, h, params: { farmProp: { ...defaultFarmProp(style), flip } }, ...rest })
  }
  // (a depth is only for the background: it slides as the camera goes)
  const tree = (style: TreeStyle, mid: number, scale: number, seed: number, layer: LayoutElement['layer'] = 'scene', depth = 0, more: object = {}) => {
    const w = 380 * scale, h = 460 * scale
    add('tree', { x: mid - w / 2, y: G + 8 - h, w, h, layer, depth, params: { tree: { ...treePreset(style, 4200 + seed), ...more } } })
  }
  return { out, add, prop, tree }
}

/** the sítio, from the Pátio's left end to about x = 3600 */
export function sitioElements(): LayoutElement[] {
  const { out, add, prop, tree } = maker()
  // the woods far behind it
  tree('brazilwood', 260, 0.8, 1, 'back', 0.45); tree('palm', 700, 0.85, 2, 'back', 0.4); tree('ipe', 1120, 0.7, 3, 'back', 0.45, { bloom: 'yellow' }); tree('brazilwood', 1620, 0.75, 4, 'back', 0.4)
  tree('palm', 330, 1.2, 5)
  // the maize behind the yard, and the fence round it
  prop('corn', 1690, 620, 230, { layer: 'back' })
  prop('fence', 20, 860, 92, { layer: 'back' }); prop('fence', 1590, 760, 92, { layer: 'back' })
  // the house: white, blue frames, clay tiles, one storey
  add('house', { x: 130, y: G - 340, w: 540, h: 340, params: { house: { ...housePreset('painted', 31), roof: 'gable', pitch: 34, roofTexture: 'tile', roofColor: '#b9553a', wall: '#f4efe2', trim: '#3d74a8', doorColor: '#3d74a8', floors: 1, windows: 3, windowSize: 110, panes: true, shutters: true, wear: 6, texture: 'plaster', doorPosition: 'center' } } })
  prop('banana', 640, 250, 318)
  add('coop', { x: 880, y: G - COOP_SIZE.h, ...COOP_SIZE, params: { coop: defaultCoop() } })
  tree('ipe', 1700, 1.45, 6, 'scene', 0, { bloom: 'yellow' })
  prop('garden', 1830, 400, 74)
  tree('shrub', 2360, 0.42, 7)
  // the way to the square
  prop('fence', 2470, 400, 92); prop('banana', 2700, 230, 292, { flip: true }); tree('palm', 3080, 1.15, 8); tree('shrub', 3300, 0.38, 9); tree('brazilwood', 3520, 1.05, 10)
  tree('ipe', 1700, 0.6, 11, 'back', 0.35, { bloom: 'pink' }); tree('palm', 2150, 0.7, 12, 'back', 0.35)
  return out
}
/** the football court, from x on, with its ball in the middle */
export function courtElements(x: number): LayoutElement[] {
  const { out, add, tree } = maker()
  add('court', { id: 'court-sitio', x, y: G - COURT_SIZE.h, ...COURT_SIZE, params: { court: defaultCourt() } })
  add('ball', { id: 'ball-sitio', x: x + COURT_SIZE.w / 2 - 21, y: G - 42 })
  tree('ipe', x - 130, 1.1, 20); tree('palm', x + COURT_SIZE.w + 130, 1.25, 21)
  return out.map((el, i) => (el.kind === 'tree' ? { ...el, id: `tree-quadra${i}` } : el))
}

/** the square with the sítio before it and the court after it (courtX) */
export function withSitio(layout: PatioLayout, courtX: number, screens: number): PatioLayout {
  const square = layout.elements.map(el => (el.kind === 'entry' ? { ...el, ...SITIO_ENTRY } : { ...el, x: shiftedX(el) }))
  const entry = square.filter(el => el.kind === 'entry')
  return { ...layout, elements: [...sitioElements(), ...entry, ...square.filter(el => el.kind !== 'entry'), ...courtElements(courtX)].flatMap(el => normalizeElement(el) ?? []), settings: { ...layout.settings, screens } }
}
