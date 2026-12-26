// The campaign playground of Dortmund 1966 (lib/campaign-playgrounds.ts), the first phase of the story: the night the
// opera house opens and the music is stolen. Where the first cutscene ends, at the tractor's trailer, a street of
// zombies in evening dress leads to a square where none of them goes; there, the phase's table and its caretaker. Past
// it the opera stands open (lib/pigchicken/opera.ts), with a Batuta on the conductor's podium. Nothing here explains
// the game: people talk about the night, the street shows the way. The database keeps its own copy: after a change
// here, scripts/example-layout-migration.cjs writes the migration that puts this layout in it.
import { DEFAULT_PATIO_TARGET, ELEMENT_DEFS, LAYOUT_VERSION, createElement, entryPortalElement, normalizeElement, storeElementPosition, type ElementKind, type LayoutElement, type PatioLayout } from './layout'
import { CHESS_TABLE_BOX, defaultChessTable } from './chess-table'
import { CLOUDS_DEFAULT } from './clouds'
import { MENU_NAME, patioPortal } from './example-menu'
import { housePreset, type HouseParams } from './houses'
import { defaultNpc, npcChallenge, type NpcLine } from './npc'
import { OPERA_BOOTH, OPERA_PODIUM, OPERA_SIZE, OPERA_STAGE, defaultOpera } from './opera'
import { SKY_DEFAULT, type SkyParams } from './sky'
import { skylineRowFrom } from './skyline'
import { defaultSoundZone } from './sound-zones'
import { defaultStreetLamp } from './street-lamp'
import type { SurfacePoint } from './surfaces'
import { defaultTractor } from './tractor'
import { treeDraftSize, treePreset, type TreeStyle } from './trees'
import { SCENE_W, WORLD_GROUND_Y, worldScenes } from './world'

export const DORTMUND_ID = '5e7a0c11-0013-4e5a-9c0d-ec5a3b1e0013'
export const DORTMUND_NAME = 'Noite na Ópera'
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
  const house = (cx: number, w: number, h: number, seed: number, p: Partial<HouseParams>, depth = 0) =>
    add('house', { x: cx - w / 2, y: G + 4 - h, w, h, layer: 'back', depth, solid: !depth, params: { house: { ...housePreset('ornamental', seed), pitch: 24, floors: 3, windows: 3, wear: 22, glass: 'warm', shutters: false, ...p } as HouseParams } })
  // plain fronts of the years after the war, over older ones
  ;[180, 700, 1210, 1790, 2330, 2860].forEach((x, i) => house(x, 430, 560 + ((i * 7) % 4) * 26, 1900 + i * 13, { roof: i % 3 === 1 ? 'stepped' : 'gable', roofTexture: 'tile', wall: ['#565a72', '#6a5a62', '#4c566e', '#5f5570'][i % 4], roofColor: ['#34304a', '#40303e', '#2b3350'][i % 3], trim: '#8f8796' }, 0.22))
  // the house of the delivery: its door was left open and the light on
  house(1480, 400, 470, 1966, { floors: 2, roof: 'gable', roofTexture: 'tile', wall: '#94704f', roofColor: '#4a2f33', trim: '#d9c08f', doorColor: '#6e2430' })
  house(2140, 440, 520, 1952, { floors: 2, roof: 'gable', roofTexture: 'tile', wall: '#5f6e84', roofColor: '#2f3a52', trim: '#a9a8b2', doorColor: '#3d4a45' })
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
  const slab = (x: number, w: number) => add('ground', { x, y: G - 12, w, h: 22, hard: true, params: { surface: { style: 'stone', points: [[0, 0], [100, 0], [100, 100], [0, 100]] as SurfacePoint[] } } })
  slab(DORTMUND_SQUARE.l, DORTMUND_SQUARE.r - DORTMUND_SQUARE.l)
  const S = G - 12
  const tree = (style: TreeStyle, cx: number, k: number, seed: number, depth = 0) => {
    const size = treeDraftSize({ style, seed })
    add('tree', { x: cx - size.w * k / 2, y: S + 6 - size.h * k, w: size.w * k, h: size.h * k, layer: 'back', depth, params: { tree: { ...treePreset(style, seed), climbTrunk: false, walkBranches: false, walkCrown: false } } })
  }
  ;[3130, 3420, 4400, 4630].forEach((x, i) => tree('birch', x, 0.85 + (i % 2) * 0.1, 66 + i, i < 2 ? 0.12 : 0))
  add('chesstable', { x: DORTMUND_TABLE_X - CHESS_TABLE_BOX.w / 2, y: S - CHESS_TABLE_BOX.h, params: { chessTable: { ...defaultChessTable(), city: DORTMUND_CITY } } })
  const light = lamp(DORTMUND_TABLE_X - 190, 100); light.y = S - light.h
  stand('npc', DORTMUND_TABLE_X + 300, S, { npc: { ...defaultNpc(), name: 'Zelador', breed: 'humano-homem', face: -1, routine: 'chess', level: 3, ...npcChallenge([
    say('l1', 'Eu jogava com o maestro toda quinta. Ele me deve uma revanche.'),
    say('l2', 'Aqui já teve outra música. Tiraram antes de tirar a nossa.'),
  ]), barks: ['Hoje eles não vão embora.'] } })

  // ---------- the foyer ----------
  // (behind the window of the box office, under its sign)
  stand('npc', DORTMUND_OPERA_X + (OPERA_BOOTH.l + OPERA_BOOTH.r) / 2, G, { npc: { ...defaultNpc(), breed: 'humano-mulher', face: -1, routine: 'stay', level: 2, lines: [say('l1', 'Lotado. Hoje está lotado. Eles compraram ingresso e continuam vindo.', 'end')], barks: ['Lotado.'] } })
  out.push(patioPortal('portal-dortmund-back', width - 420, G, DEFAULT_PATIO_TARGET, MENU_NAME))

  // the city without music: the waltz's key, and not a sound
  add('zone', { x: 0, y: G - 1500, w: width, h: 1510, params: { zone: { ...defaultSoundZone(), name: DORTMUND_NAME, root: 67, scale: 'major', chordScale: 'major', bpm: 156, feel: 'straight', progression: [0, 3, 1, 4], color: '#c23f4d' } } })

  const elements = out.map(e => normalizeElement(storeElementPosition(e, DORTMUND_SCREENS))!)
  const row = skylineRowFrom('cidade', 31)
  return {
    v: LAYOUT_VERSION, elements,
    settings: {
      screens: DORTMUND_SCREENS, height: 1500, sky: DORTMUND_SKY, temple: false, sceneMusic: false,
      // two notes make a person of a zombie: a hall of them is a lot of notes
      noteAttack: 50,
      clouds: { ...CLOUDS_DEFAULT, amount: 45 },
      skyline: { rows: [{ ...row, depth: 74, haze: 70, height: 34, heightVar: 25, width: 130, gap: 6, antenna: 6, roof: 55, lit: 24, wall: '#38405f', wallAmount: 70, light: '#ffcf8a' }] },
    },
  }
}
