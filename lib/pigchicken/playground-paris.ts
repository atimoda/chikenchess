// The campaign playground of Paris 1913 (lib/campaign-playgrounds.ts): a duel at dawn in a Paris park. The year of the
// phase's ballet is also the year the international fencing federation was founded, in Paris, so its own mechanic is
// the Espada de esgrima (lib/pigchicken/fencing.ts): a fencing master who explains it, swords on racks, a stone strip
// to duel on (the players hurt each other here) with a button that calls zombies for whoever came alone, and at the
// end of the avenue the Mesa de chickenchess with the phase's match. The database keeps its own copy: after a change
// here, scripts/example-layout-migration.cjs writes the migration that puts this layout in it.
import { DEFAULT_PATIO_TARGET, ELEMENT_DEFS, LAYOUT_VERSION, createElement, entryPortalElement, normalizeElement, storeElementPosition, type ElementKind, type LayoutElement, type PatioLayout } from './layout'
import { CHESS_TABLE_BOX, campaignChessTable } from './chess-table'
import { defaultChalkboard } from './chalkboard'
import { CLOUDS_DEFAULT } from './clouds'
import { MENU_NAME, patioPortal } from './example-menu'
import { housePreset } from './houses'
import { MOUNTAINS_DEFAULT } from './mountains'
import { defaultNpc, type NpcLine } from './npc'
import { paletteOf } from './palette'
import { POWER_MODELS, defaultPower } from './power-lines'
import { SKY_DEFAULT, type SkyParams } from './sky'
import { skylineRowFrom } from './skyline'
import { defaultSoundZone } from './sound-zones'
import { defaultStreetLamp } from './street-lamp'
import type { SurfacePoint } from './surfaces'
import { treeDraftSize, treePreset, type TreeStyle } from './trees'
import { SCENE_W, WORLD_GROUND_Y, worldScenes } from './world'
import { msg } from '../i18n'

export const PARIS_ID = '5e7a0c11-0012-4e5a-9c0d-ec5a3b1e0012'
/** The Pátio's title is "year city - game", as in every campaign phase. */
export const PARIS_NAME = '1913 Paris - Duelo de esgrima'
export const PARIS_CITY = 'paris-1913'
export const PARIS_SCREENS = 1
const G = WORLD_GROUND_Y
// the strip: a low stone floor, long enough to retreat on
export const PARIS_STRIP = { x: 1720, w: 1560, h: 26 } as const
export const PARIS_TABLE_X = 4420

// the first light, pink over the roofs, with the mist still on the grass
export const PARIS_SKY: SkyParams = {
  ...SKY_DEFAULT, hour: 6.3, follow: false, haze: 75, clouds: 40, silhouette: 45, light: 70, sunSize: 60, glow: 80,
  stops: [{ at: 0, color: '#5b6488' }, { at: 0.3, color: '#8d83a3' }, { at: 0.55, color: '#c78891' }, { at: 0.8, color: '#eab596' }, { at: 1, color: '#f8dcae' }],
}

const say = (id: string, text: string, to = 'next', choices: NpcLine['choices'] = []): NpcLine => ({ id, who: 'npc', text, to, choices })
const MASTER_LINES: NpcLine[] = [
  say('l1', 'Chegou cedo. Um duelo começa antes do sol. O que quer treinar?', 'end', [
    { text: 'A estocada', to: 'l2' }, { text: 'A parada', to: 'l4' }, { text: 'O afundo', to: 'l6' }, { text: 'Só vim lutar', to: 'l8' },
  ]),
  say('l2', 'Golpe estica o braço. Só a ponta vale: acerte de longe e o toque dói mais.'),
  say('l3', 'O segundo golpe da frase passa por baixo da lâmina do outro e fura a parada dele.', 'l1'),
  say('l4', 'Toque em Atirar bem na hora do golpe dele. A lâmina cruza e desvia o que vier de frente.'),
  say('l5', 'Desviou? Responda já. O golpe logo depois da parada é o mais forte.', 'l1'),
  say('l6', 'Segure Atirar para ficar em guarda, mire e solte: o corpo vai atrás da lâmina.'),
  say('l7', 'Se soltar correndo, vira flecha e vai mais longe. Mas, se errar, fica sem defesa.', 'l1'),
  say('l8', 'Pegue uma espada e suba na pista. Sozinho? Bata no botão: os zumbis também mordem de frente.', 'end'),
]

export function parisLayout(): PatioLayout {
  let n = 0
  const out: LayoutElement[] = []
  const add = (kind: ElementKind, raw: Partial<LayoutElement>): LayoutElement => {
    const e = normalizeElement({ ...createElement(kind, 0, 0), id: `${kind}-paris${++n}`, ...raw })!
    out.push(e)
    return e
  }
  // something standing on a floor, by its middle
  const stand = (kind: ElementKind, cx: number, floor: number, params: LayoutElement['params'] = {}) => {
    const d = ELEMENT_DEFS[kind]
    return add(kind, { x: cx - d.w / 2, y: floor - d.h, params: { ...createElement(kind, 0, 0).params, ...params } })
  }
  const width = worldScenes(PARIS_SCREENS) * SCENE_W

  // ---------- far away: the iron tower and the street of tall slate roofs ----------
  const iron = POWER_MODELS.ferro
  add('tower', { x: 1330, y: G - iron.h * 0.82, w: iron.w * 0.82, h: iron.h * 0.82, layer: 'back', depth: 0.72, params: { power: { ...defaultPower('tower'), model: 'ferro', links: [] } } })
  for (let i = 0; i < 5; i++) {
    const w = 360, h = 470 + ((i * 5) % 4) * 14
    add('house', {
      x: 4040 + i * 352, y: G + 4 - h, w, h, layer: 'back', depth: 0.08, solid: false,
      params: { house: { ...housePreset('ornamental', 1913 + i * 17), roof: 'mansard', roofTexture: 'slate', roofColor: '#4d5668', wall: ['#e3d3b8', '#d9c6ab', '#eadcc4'][i % 3], trim: '#f6ead3', doorColor: '#3d4a45', texture: 'smooth', wear: 12, pitch: 15, floors: 4, windows: 3, windowShape: 'rect', glass: i % 3 === 1 ? 'warm' : 'blue', shutters: false } },
    })
  }

  // ---------- the park ----------
  const tree = (style: TreeStyle, cx: number, k: number, seed: number, layer: LayoutElement['layer'] = 'back', depth = 0) => {
    const size = treeDraftSize({ style, seed })
    add('tree', { x: cx - size.w * k / 2, y: G + 8 - size.h * k, w: size.w * k, h: size.h * k, layer, depth, params: { tree: { ...treePreset(style, seed), climbTrunk: false, walkBranches: false, walkCrown: false } } })
  }
  ;[80, 620, 1010].forEach((x, i) => tree('oak', x, 0.75 + (i % 2) * 0.12, 31 + i, 'back', 0.3))
  ;[330, 1330, 1950, 2500, 3060].forEach((x, i) => tree('birch', x, 0.8 + (i % 3) * 0.08, 61 + i, 'back', 0.15))
  ;[3780, 5080].forEach((x, i) => tree('plum', x, 1, 91 + i))
  const lamp = (cx: number) => stand('streetlamp', cx, G, { streetlamp: { ...defaultStreetLamp('cap'), intensity: 85, color: '#ffd9a0' } })
  ;[1010, PARIS_STRIP.x - 40, PARIS_STRIP.x + PARIS_STRIP.w + 60, PARIS_TABLE_X - 330, PARIS_TABLE_X + 330].forEach(lamp)

  // ---------- the start: the way back, the master and the swords ----------
  out.push(patioPortal('portal-paris-back1', 130, G, DEFAULT_PATIO_TARGET, MENU_NAME))
  const entry = entryPortalElement()
  out.push(normalizeElement({ ...entry, x: 330, y: G - entry.h + 6 })!)
  add('chalkboard', { x: 540, y: G - 430, w: 400, h: 230, params: { chalkboard: { ...defaultChalkboard(), text: msg('DUELO EM PARIS\n[C]  estocada\n[V]  parada, na hora do golpe\nsegure [V] e solte: afundo\n[pad]  [pad:Y] [pad:RT]') } } })
  stand('npc', 1130, G, { npc: { ...defaultNpc(), name: 'Mestre de armas', breed: 'humano-homem', face: -1, routine: 'stay', level: 3, lines: MASTER_LINES, barks: ['En garde!', 'Braço primeiro, pé depois.', 'A pressa é do outro.'] } })
  ;[1340, 1470, 1600].forEach(x => stand('rack', x, G, { item: 'epee', respawnDelay: 1 }))

  // ---------- the strip ----------
  const top = G - PARIS_STRIP.h
  add('ground', { x: PARIS_STRIP.x, y: top, w: PARIS_STRIP.w, h: PARIS_STRIP.h, hard: true, params: { surface: { style: 'stone', points: [[0, 0], [100, 0], [100, 100], [0, 100]] as SurfacePoint[] } } })
  add('balustrade', { x: PARIS_STRIP.x + 40, y: G - ELEMENT_DEFS.balustrade.h, w: PARIS_STRIP.w - 80, h: ELEMENT_DEFS.balustrade.h, layer: 'back', depth: 0.1, solid: false, params: { balustrade: { courtyard: false } } })
  const bell = stand('button', PARIS_STRIP.x + PARIS_STRIP.w + 190, G, { action: 'zombies', pressLimit: 3, pressWindow: 30 })
  bell.y = G - 46 - bell.h
  // still partners, past the strip
  ;[3600, 3700].forEach(x => stand('dummy', x, G))

  // ---------- the table, on the avenue ----------
  add('chesstable', { x: PARIS_TABLE_X - CHESS_TABLE_BOX.w / 2, y: G - CHESS_TABLE_BOX.h, params: { chessTable: campaignChessTable(PARIS_CITY) } })
  out.push(patioPortal('portal-paris-back2', width - 260, G, DEFAULT_PATIO_TARGET, MENU_NAME))

  // a dark, restless music, quiet enough to hear the blades
  add('zone', { x: 0, y: G - 1500, w: width, h: 1510, params: { zone: { ...defaultSoundZone(), name: 'Duelo em Paris', root: 62, scale: 'harmonicMinor', chordScale: 'harmonicMinor', bpm: 105, feel: 'straight', progression: [0, 1, 0, 6], color: '#c78891', ambienceOn: true, ambience: { beat: 'pulse', bass: 'droneDark' } } } })

  const elements = out.map(e => normalizeElement(storeElementPosition(e, PARIS_SCREENS))!)
  const row = skylineRowFrom('cidade', 13)
  return {
    v: LAYOUT_VERSION, elements,
    settings: {
      screens: PARIS_SCREENS, height: 1500, sky: PARIS_SKY, pvp: true, temple: false, sceneMusic: false,
      palette: { ...paletteOf('sepia')!.params, amount: 45 },
      mountains: { ...MOUNTAINS_DEFAULT, ranges: 1, height: 30 },
      clouds: { ...CLOUDS_DEFAULT, amount: 70 },
      skyline: { rows: [{ ...row, depth: 78, haze: 80, height: 40, heightVar: 15, width: 150, gap: 5, antenna: 0, roof: 80, lit: 8, wall: '#8c7f86', wallAmount: 60, light: '#ffd9a0' }] },
    },
  }
}
