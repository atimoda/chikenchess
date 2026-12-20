// The example Pátio "Coreto dos trombones": a small bandstand at dusk to try the Trombone de vara and the Trombone
// baixo (lib/pigchicken/trombone.ts). Two trombones and a bass trombone on racks on the bandstand's floor, a swing
// in B♭ (the trombone's own key) over the whole Pátio, and three training dummies on the lawn to aim the slide at.
// A portal at each end leads back to the default Pátio (the Praça dos Portais). The database keeps its own copy:
// after a change here, `node scripts/example-layout-migration.cjs <AAAAMMDDNNNN> 'Coreto dos trombones'` writes the
// migration that puts this layout in it.
import { DEFAULT_PATIO_TARGET, ELEMENT_DEFS, LAYOUT_VERSION, createElement, entryPortalElement, normalizeElement, storeElementPosition, type ElementKind, type LayoutElement, type PatioLayout } from './layout'
import type { ItemId } from './items'
import { defaultSoundZone } from './sound-zones'
import { SCENE_W, WORLD_GROUND_Y, worldScenes } from './world'
import { SKY_DEFAULT, hourStops, type SkyParams } from './sky'
import { MOUNTAINS_DEFAULT } from './mountains'
import { MENU_NAME, patioPortal } from './example-menu'

export const BANDSTAND_NAME = 'Coreto dos trombones'
const G = WORLD_GROUND_Y
export const BANDSTAND_SCREENS = 1
export const BANDSTAND_HEIGHT = 1200
// the end of the afternoon, a warm low sun
export const BANDSTAND_SKY: SkyParams = { ...SKY_DEFAULT, hour: 18.5, follow: false, stops: hourStops(18.5), clouds: 30, haze: 20, light: 70 }
// the racks on the bandstand, left to right
export const BANDSTAND_ITEMS: ItemId[] = ['trombone', 'basstrombone', 'trombone']

export function bandstandLayout(): PatioLayout {
  let n = 0
  const out: LayoutElement[] = []
  const add = (kind: ElementKind, raw: Partial<LayoutElement>): LayoutElement => {
    const e = normalizeElement({ ...createElement(kind, 0, 0), id: `${kind}-coreto${++n}`, ...raw })!
    out.push(e)
    return e
  }
  const entry = entryPortalElement()
  out.push({ ...entry, x: 60, y: G - entry.h + 6 })
  out.push(patioPortal('portal-coreto-back1', 330, G, DEFAULT_PATIO_TARGET, MENU_NAME))

  // the bandstand: a floor a little over the lawn, its roof over it, the racks on its floor
  const floor = G - 90, mid = 1300, w = 760
  add('platform', { x: mid - w / 2, y: floor, w, h: 28 })
  add('platform', { x: mid - w / 2 - 40, y: floor - 420, w: w + 80, h: 24 })
  BANDSTAND_ITEMS.forEach((item, i) => {
    const d = ELEMENT_DEFS.rack
    add('rack', { x: mid + (i - 1) * 200 - d.w / 2, y: floor - d.h, params: { item, respawnDelay: 1 } })
  })

  // the lawn: dummies to aim the slide at, near and far (the slide's 1st position and its 7th)
  const dummy = (cx: number, at: number) => { const d = ELEMENT_DEFS.dummy; add('dummy', { x: cx - d.w / 2, y: at - d.h }) }
  dummy(2050, G); dummy(2450, G)
  add('platform', { x: 2700, y: G - 320, w: 260, h: 28 }); dummy(2830, G - 320)
  const end = worldScenes(BANDSTAND_SCREENS) * SCENE_W
  out.push(patioPortal('portal-coreto-back2', Math.min(3200, end - 120), G, DEFAULT_PATIO_TARGET, MENU_NAME))

  // a swing in B♭ for the whole Pátio
  add('zone', { x: 0, y: G - BANDSTAND_HEIGHT, w: end, h: BANDSTAND_HEIGHT + 10, params: { zone: { ...defaultSoundZone(), name: 'Coreto', root: 58, scale: 'mixolydian', chordScale: 'major', bpm: 96, feel: 'swing', progression: [0, 3, 0, 4], color: '#e0a94a', ambience: { beat: 'pulse', bass: 'pad' } } } })

  const elements = out.map(e => normalizeElement(storeElementPosition(e, BANDSTAND_SCREENS))!)
  return { v: LAYOUT_VERSION, elements, settings: { screens: BANDSTAND_SCREENS, height: BANDSTAND_HEIGHT, sky: BANDSTAND_SKY, mountains: { ...MOUNTAINS_DEFAULT, ranges: 2, height: 60 }, temple: false, sceneMusic: false } }
}
