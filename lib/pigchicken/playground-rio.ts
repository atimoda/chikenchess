// The campaign playground of Rio de Janeiro 1960 (lib/campaign-playgrounds.ts), bossa nova: the promenade by the sea at
// the end of the afternoon, with a guitar taller than the palms stuck in the pavement. Its own mechanic is the Braço
// do violão (lib/pigchicken/fretboard.ts): hear a note and find it all over the neck. Beaten, the guitar gives the
// Chave of the phase's table, further along. The guitar is in F major, the city's key, and the zone's bass stays on F,
// so each note is heard against the same root. The database keeps its own copy: after a change here,
// scripts/example-layout-migration.cjs writes the migration that puts this layout in it.
import { DEFAULT_PATIO_TARGET, ELEMENT_DEFS, LAYOUT_VERSION, createElement, entryPortalElement, normalizeElement, storeElementPosition, type ElementKind, type LayoutElement, type PatioLayout } from './layout'
import { CHESS_TABLE_BOX, campaignChessTable } from './chess-table'
import { CLOUDS_DEFAULT } from './clouds'
import { ITEM_GLOW_STANDARD } from './item-glow'
import { MENU_NAME, patioPortal } from './example-menu'
import { FOREST_DEFAULT } from './forest'
import { FRETBOARD_SIZE, defaultFretboard } from './fretboard'
import { MOUNTAINS_DEFAULT } from './mountains'
import { defaultNpc, type NpcLine } from './npc'
import { SEAGULLS_DEFAULT } from './seagulls'
import { SKY_DEFAULT, type SkyParams } from './sky'
import { skylineRowFrom } from './skyline'
import { defaultSoundZone } from './sound-zones'
import { defaultStreetLamp } from './street-lamp'
import type { SurfacePoint } from './surfaces'
import { treeDraftSize, treePreset } from './trees'
import { SCENE_W, WORLD_GROUND_Y, worldScenes } from './world'

export const RIO_ID = '5e7a0c11-0015-4e5a-9c0d-ec5a3b1e0015'
/** The game played here. The Pátio's title is "year city - game", as in every campaign phase. */
export const RIO_GAME = 'Violão na calçada'
export const RIO_NAME = `1960 Rio de Janeiro - ${RIO_GAME}`
export const RIO_CITY = 'rio-1960'
export const RIO_SCREENS = 1
const G = WORLD_GROUND_Y
/** The middles of the guitar and of the phase's table. */
export const RIO_GUITAR_X = 2080, RIO_TABLE_X = 3860

// the sun low over the sea, the hills going blue
export const RIO_SKY: SkyParams = {
  ...SKY_DEFAULT, hour: 16.6, follow: false, haze: 45, clouds: 30, silhouette: 8, light: 100, sunSize: 55, glow: 75,
  stops: [{ at: 0, color: '#4f8fb8' }, { at: 0.35, color: '#8dbcc4' }, { at: 0.62, color: '#f0d3a2' }, { at: 0.84, color: '#f3ab77' }, { at: 1, color: '#e88a6d' }],
}

const FLAT: SurfacePoint[] = [[0, 0], [100, 0], [100, 100], [0, 100]]
const say = (id: string, text: string, to = 'next'): NpcLine => ({ id, who: 'npc', text, to, choices: [] })

export function rioLayout(): PatioLayout {
  let n = 0
  const out: LayoutElement[] = []
  const add = (kind: ElementKind, raw: Partial<LayoutElement>): LayoutElement => {
    const e = normalizeElement({ ...createElement(kind, 0, 0), id: `${kind}-rio${++n}`, ...raw })!
    out.push(e)
    return e
  }
  // something standing on a floor, by its middle
  const stand = (kind: ElementKind, cx: number, floor: number, params: LayoutElement['params'] = {}) => {
    const d = ELEMENT_DEFS[kind]
    return add(kind, { x: cx - d.w / 2, y: floor - d.h, params: { ...createElement(kind, 0, 0).params, ...params } })
  }
  const width = worldScenes(RIO_SCREENS) * SCENE_W

  // ---------- the promenade: its stones, the parapet over the sand and the palms ----------
  add('ground', { x: -700, y: G, w: width + 1400, h: 70, layer: 'back', solid: false, hard: false, params: { surface: { style: 'paving', points: FLAT } } })
  const palm = (cx: number, k: number, seed: number, depth = 0) => {
    const size = treeDraftSize({ style: 'palm', seed })
    add('tree', { x: cx - size.w * k / 2, y: G + 8 - size.h * k, w: size.w * k, h: size.h * k, layer: 'back', depth, params: { tree: { ...treePreset('palm', seed), climbTrunk: false, walkBranches: false, walkCrown: false } } })
  }
  ;[180, 960, 2760, 3560, 4900].forEach((x, i) => palm(x, 0.62 + (i % 2) * 0.1, 11 + i, 0.3))
  ;[720, 1380, 2900, 4460, 5120].forEach((x, i) => palm(x, 1 + (i % 3) * 0.08, 41 + i))
  const lamp = (cx: number) => stand('streetlamp', cx, G, { streetlamp: { ...defaultStreetLamp('cap'), intensity: 55, color: '#ffe0a8' } })
  ;[1120, 3200, RIO_TABLE_X - 320, RIO_TABLE_X + 320].forEach(lamp)

  // ---------- the way back and the start ----------
  out.push(patioPortal('portal-rio-back1', 130, G, DEFAULT_PATIO_TARGET, MENU_NAME))
  const entry = entryPortalElement()
  out.push(normalizeElement({ ...entry, x: 400, y: G - entry.h + 6 })!)

  // ---------- the guitar, and the man who plays the small one ----------
  add('fretboard', { x: RIO_GUITAR_X - FRETBOARD_SIZE.w / 2, y: G - FRETBOARD_SIZE.h, params: { fretboard: defaultFretboard() } })
  stand('npc', 1560, G, { npc: { ...defaultNpc(), name: 'Violonista', breed: 'humano-homem', face: 1, routine: 'stay', level: 2, lines: [
    say('l1', 'Cada nota mora em várias casas do braço.'),
    say('l2', 'Escuta uma e procura as irmãs dela. O número é o mesmo.'),
    say('l3', 'Com calma. Nota errada racha a madeira.', 'end'),
  ], barks: ['Ouve primeiro.', 'Baixinho, que tem vizinho.'] } })

  // ---------- the table, that the guitar's key opens ----------
  add('chesstable', { x: RIO_TABLE_X - CHESS_TABLE_BOX.w / 2, y: G - CHESS_TABLE_BOX.h, params: { chessTable: campaignChessTable(RIO_CITY) } })
  out.push(patioPortal('portal-rio-back2', width - 260, G, DEFAULT_PATIO_TARGET, MENU_NAME))

  // the brushes and the bass, soft, on one chord
  add('zone', { x: 0, y: G - 1500, w: width, h: 1510, params: { zone: { ...defaultSoundZone(), name: RIO_GAME, root: 65, scale: 'major', chordScale: 'major', bpm: 116, feel: 'straight', progression: [0], color: '#80c9d2', ambienceOn: true, ambience: { beat: 'bossa', bass: 'bossa' } } } })

  const elements = out.map(e => normalizeElement(storeElementPosition(e, RIO_SCREENS))!)
  const row = skylineRowFrom('cidade', 60)
  return {
    v: LAYOUT_VERSION, elements,
    settings: {
      screens: RIO_SCREENS, height: 1500, sky: RIO_SKY, temple: false, sceneMusic: false, itemGlow: ITEM_GLOW_STANDARD,
      mountains: { ...MOUNTAINS_DEFAULT, ranges: 2, height: 150, rough: 35, lift: 6, tint: '#2f7f80', tintAmount: 70, shape: 21 },
      clouds: { ...CLOUDS_DEFAULT, amount: 35 },
      seagulls: { ...SEAGULLS_DEFAULT, amount: 14, height: 60, style: 'clean' },
      forest: { far: { ...FOREST_DEFAULT.far, show: false }, near: { ...FOREST_DEFAULT.near, show: false } },
      skyline: { rows: [{ ...row, depth: 74, haze: 70, height: 45, heightVar: 30, width: 90, gap: 10, antenna: 0, roof: 5, lit: 10, wall: '#e8dcc6', wallAmount: 65, light: '#ffe2a6' }] },
    },
  }
}
