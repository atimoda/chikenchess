// The campaign playground of Dortmund 1966 (lib/campaign-playgrounds.ts), the first phase of the story: the night the
// opera house opens and the music is stolen. Where the first cutscene ends, at the tractor's trailer, a street of
// zombies in evening dress leads to a square where none of them goes; there, the phase's table and its caretaker. Past
// it the opera stands open (lib/pigchicken/opera.ts), with a Batuta on the conductor's podium. Nothing here explains
// the game: people talk about the night, the street shows the way. The database keeps its own copy: after a change
// here, scripts/example-layout-migration.cjs writes the migration that puts this layout in it.
import { DEFAULT_PATIO_TARGET, ELEMENT_DEFS, LAYOUT_VERSION, createElement, entryPortalElement, normalizeElement, storeElementPosition, type ElementKind, type LayoutElement, type PatioLayout } from './layout'
import { CHESS_TABLE_BOX, campaignChessTable } from './chess-table'
import { CLOUDS_DEFAULT } from './clouds'
import { MENU_NAME, patioPortal } from './example-menu'
import { MOUNTAINS_DEFAULT } from './mountains'
import { FOREST_DEFAULT } from './forest'
import { housePreset, type HouseParams } from './houses'
import { defaultNpc, npcChessChallenge, type NpcLine } from './npc'
import { OPERA_BOOTH, OPERA_PODIUM, OPERA_SIZE, OPERA_STAGE, defaultOpera } from './opera'
import { SKY_DEFAULT, type SkyParams } from './sky'
import { defaultSoundZone } from './sound-zones'
import { defaultStreetLamp } from './street-lamp'
import type { SurfacePoint } from './surfaces'
import { defaultTractor } from './tractor'
import { treeDraftSize, treePreset, type TreeStyle } from './trees'
import { SCENE_W, WORLD_GROUND_Y, worldScenes } from './world'

export const DORTMUND_ID = '5e7a0c11-0013-4e5a-9c0d-ec5a3b1e0013'
/** The game played here. The Pátio's title is "year city - game", as in every campaign phase. */
export const DORTMUND_GAME = 'Noite na Ópera'
export const DORTMUND_NAME = `1966 Dortmund - ${DORTMUND_GAME}`
export const DORTMUND_CITY = 'dortmund-1966'
export const DORTMUND_SCREENS = 3
const G = WORLD_GROUND_Y
/** The square, where no zombie goes, and the opera after it. */
export const DORTMUND_SQUARE = { l: 3000, r: 4800 } as const
export const DORTMUND_OPERA_X = 4900
export const DORTMUND_TABLE_X = 3900

// late, just after the rain: a deep blue that is still warm over the roofs
export const DORTMUND_SKY: SkyParams = {
  ...SKY_DEFAULT, hour: 21.6, follow: false, haze: 55, clouds: 55, silhouette: 6, light: 22, sunSize: 34, glow: 60,
  stops: [{ at: 0, color: '#0d1530' }, { at: 0.35, color: '#1b2750' }, { at: 0.65, color: '#3b3f6e' }, { at: 0.86, color: '#7a5a78' }, { at: 1, color: '#c98a72' }],
}

const say = (id: string, text: string, to = 'next'): NpcLine => ({ id, who: 'npc', text, to, choices: [] })

/** The caretaker's talk: an easy match of plain chess, his cap on the table. (Its migration reads it from here.) */
export const DORTMUND_CARETAKER = npcChessChallenge([
  say('l1', 'Eu jogava com o maestro toda quinta. Ele me deve uma revanche.'),
  say('l2', 'Aqui já teve outra música. Tiraram antes de tirar a nossa.'),
], { yes: 'Valendo minha boina.', no: 'Te dou minha boina se você ganhar.' })

const FLAT: SurfacePoint[] = [[0, 0], [100, 0], [100, 100], [0, 100]]

export function dortmundLayout(): PatioLayout {
  let n = 0
  const out: LayoutElement[] = []
  const add = (kind: ElementKind, raw: Partial<LayoutElement>): LayoutElement => {
    const e = normalizeElement({ ...createElement(kind, 0, 0), id: `${kind}-dortmund${++n}`, ...raw })!
    out.push(e)
    return e
  }
  // something standing on a floor, by its middle
  const stand = (kind: ElementKind, cx: number, floor: number, params: LayoutElement['params'] = {}, more: Partial<LayoutElement> = {}) => {
    const d = ELEMENT_DEFS[kind]
    return add(kind, { x: cx - d.w / 2, y: floor - d.h, params: { ...createElement(kind, 0, 0).params, ...params }, ...more })
  }
  const width = worldScenes(DORTMUND_SCREENS) * SCENE_W

  // ---------- the opera, at the end of everything ----------
  add('opera', { x: DORTMUND_OPERA_X, y: G - OPERA_SIZE.h, params: { opera: { ...defaultOpera(), street: DORTMUND_SQUARE.l - 260, square: DORTMUND_OPERA_X - DORTMUND_SQUARE.l, piks: 1500 } } })
  stand('rack', DORTMUND_OPERA_X + OPERA_PODIUM, G - OPERA_STAGE.h - 14, { item: 'baton', respawnDelay: 1, hideName: true })

  // ---------- the street of the delivery ----------
  // the road and its rails, wet: only seen, the ground of the world is what one walks on
  add('ground', { x: -700, y: G, w: DORTMUND_SQUARE.l + 700, h: 84, layer: 'back', solid: false, hard: false, params: { surface: { style: 'cobbles', rails: true, points: FLAT } } })
  // (wall to wall, each a hair over the next one)
  const house = (l: number, r: number, h: number, seed: number, p: Partial<HouseParams>, depth = 0) =>
    add('house', { x: l - 4, y: G + 4 - h, w: r - l + 8, h, layer: 'back', depth, solid: !depth, params: { house: { ...housePreset('town', seed), shop: 'none', sign: '', balcony: false, shutters: false, windows: 3, ...p } as HouseParams } })
  // the other side of the next street, seen between the houses
  ;[[-260, 250, 700], [250, 700, 640], [700, 1240, 730], [1240, 1700, 660], [1700, 2160, 720], [2160, 2660, 650], [2660, 3040, 690]].forEach(([l, r, h], i) => house(l, r, h, 1900 + i * 13, {
    floors: 4, windows: 4, wear: 30, roof: (['hip', 'gable', 'mansard', 'flat'] as const)[i % 4], pitch: i % 4 === 3 ? 9 : 17, roofTexture: 'tile', texture: (['plaster', 'brick', 'stone'] as const)[i % 3], shutters: i % 3 === 0,
    wall: ['#6d6a80', '#775f66', '#5f6a80', '#7a6f78'][i % 4], roofColor: ['#3c3650', '#4a3642', '#333a56'][i % 3], trim: '#a59cab', doorColor: '#3a3448',
  }, 0.22))
  // the house of the delivery: its door was left open and the light on
  house(1270, 1690, 610, 1966, { floors: 3, roof: 'gable', pitch: 22, roofTexture: 'tile', texture: 'plaster', shutters: true, wall: '#a8977c', roofColor: '#643a38', trim: '#e0d2b2', doorColor: '#6e2430', doorPosition: 'center', ajar: true, balcony: true, wear: 40 })
  house(1690, 2110, 660, 1952, { floors: 3, roof: 'stepped', pitch: 20, roofTexture: 'tile', texture: 'brick', wall: '#94604f', roofColor: '#4f3438', trim: '#cfae98', doorColor: '#33425e', shop: 'music', sign: 'MUSIKHAUS', neon: '#ff8b55', doorPosition: 'right' })
  // (an alley between them)
  house(2250, 2720, 640, 1961, { floors: 3, windows: 4, roof: 'flat', pitch: 9, texture: 'smooth', wall: '#7f8a98', trim: '#c2cad2', doorColor: '#33425e', shop: 'cinema', sign: 'LICHTSPIELE', neon: '#6fe6dc', doorPosition: 'center' })
  house(2720, 3010, 620, 1938, { floors: 3, windows: 2, roof: 'mansard', pitch: 20, roofTexture: 'tile', texture: 'stone', wall: '#8a7a90', roofColor: '#46384e', trim: '#cabdcb', doorColor: '#4a3040', shop: 'hats', sign: 'HÜTE', neon: '#ffc85a', windowShape: 'arch', doorPosition: 'left' })
  const lamp = (cx: number, intensity = 85) => stand('streetlamp', cx, G, { streetlamp: { ...defaultStreetLamp('cap'), intensity, color: '#ffd59a' } })
  ; [1010, 1790, 2430, 2880].forEach(x => lamp(x))
  // where the cutscene leaves her: the tractor that came in backwards, the trailer's ramp, the pistol the driver never used
  add('tractor', { x: 130, y: G - ELEMENT_DEFS.tractor.h, params: { tractor: { ...defaultTractor(), start: 'idle', trigger: 'none', drive: false, flip: true } } })
  // (its gate, down on the ground since the crash: 184 long, from the trailer's floor)
  add('wall', { x: 922, y: G - 108, w: 152, h: 108, hard: true, params: { surface: { style: 'wood', points: [[0, 0], [100, 94], [100, 100], [96, 100], [0, 7]] as SurfacePoint[] } } })
  const entry = entryPortalElement()
  out.push(normalizeElement({ ...entry, x: 985, y: G - entry.h + 6 })!)
  add('loose', { x: 1200, y: G - 60, params: { item: 'pistol' } })
  // Ken, already at the corner, looking back
  stand('npc', 2620, G, { npc: { ...defaultNpc(), name: 'Ken', breed: 'raposa-vermelha', face: -1, routine: 'stay', level: 2, lines: [say('l1', 'Vem. Ou fica, tanto faz.', 'end')], barks: ['Vem. Ou fica, tanto faz.'] } })

  // ---------- the square ----------
  add('ground', { x: DORTMUND_SQUARE.l, y: G - 12, w: DORTMUND_SQUARE.r - DORTMUND_SQUARE.l, h: 72, hard: true, params: { surface: { style: 'paving', points: FLAT } } })
  // the same slabs go on under the opera, down in its street
  add('ground', { x: DORTMUND_SQUARE.r - 6, y: G, w: width - DORTMUND_SQUARE.r + 900, h: 60, layer: 'back', solid: false, hard: false, params: { surface: { style: 'paving', points: FLAT } } })
  const S = G - 12
  const tree = (style: TreeStyle, cx: number, k: number, seed: number, depth = 0) => {
    const size = treeDraftSize({ style, seed })
    add('tree', { x: cx - size.w * k / 2, y: S + 6 - size.h * k, w: size.w * k, h: size.h * k, layer: 'back', depth, params: { tree: { ...treePreset(style, seed), climbTrunk: false, walkBranches: false, walkCrown: false } } })
  }
  // (without a leaf, in March)
  ;[3170, 3480, 4330, 4590].forEach((x, i) => tree('plane', x, 0.98 + (i % 2) * 0.14, 66 + i, i < 2 ? 0.12 : 0))
  add('chesstable', { x: DORTMUND_TABLE_X - CHESS_TABLE_BOX.w / 2, y: S - CHESS_TABLE_BOX.h, params: { chessTable: campaignChessTable(DORTMUND_CITY) } })
  const light = lamp(DORTMUND_TABLE_X - 190, 100); light.y = S - light.h
  stand('npc', DORTMUND_TABLE_X + 300, S, { npc: { ...defaultNpc(), name: 'Zelador', breed: 'humano-zelador', face: -1, routine: 'chess', level: 3, ...DORTMUND_CARETAKER, barks: ['Hoje eles não vão embora.'] } })

  // ---------- the foyer ----------
  // (behind the window of the box office, under its sign)
  stand('npc', DORTMUND_OPERA_X + (OPERA_BOOTH.l + OPERA_BOOTH.r) / 2, G, { npc: { ...defaultNpc(), breed: 'humano-bilheteira', face: -1, routine: 'stay', level: 2, lines: [say('l1', 'Lotado. Hoje está lotado. Eles compraram ingresso e continuam vindo.', 'end')], barks: ['Lotado.'] } })
  out.push(patioPortal('portal-dortmund-back', width - 420, G, DEFAULT_PATIO_TARGET, MENU_NAME))

  // the city without music: the waltz's key, and not a sound
  add('zone', { x: 0, y: G - 1500, w: width, h: 1510, params: { zone: { ...defaultSoundZone(), name: DORTMUND_GAME, root: 67, scale: 'major', chordScale: 'major', bpm: 156, feel: 'straight', progression: [0, 3, 1, 4], color: '#c23f4d' } } })

  const elements = out.map(e => normalizeElement(storeElementPosition(e, DORTMUND_SCREENS))!)
  return {
    v: LAYOUT_VERSION, elements,
    settings: {
      screens: DORTMUND_SCREENS, height: 1500, sky: DORTMUND_SKY, temple: false, sceneMusic: false,
      // two notes make a person of a zombie: a hall of them is a lot of notes
      noteAttack: 50,
      clouds: { ...CLOUDS_DEFAULT, amount: 45 },
      // the city itself instead of hills and woods
      skyline: { rows: [], city: 'dortmund' }, mountains: { ...MOUNTAINS_DEFAULT, show: false },
      forest: { far: { ...FOREST_DEFAULT.far, show: false }, near: { ...FOREST_DEFAULT.near, show: false } },
    },
  }
}
