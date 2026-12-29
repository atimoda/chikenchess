// The campaign playground of Düsseldorf 1970 (lib/campaign-playgrounds.ts), the second phase of the story: Pig wanted
// to be served and is on the menu. For now only the mustard factory (lib/pigchicken/factory.ts) with its yard, where the drummer waits at the table, to play
// the line before the river, the avenue and the bar are built. The database keeps its own copy: after a change here,
// scripts/example-layout-migration.cjs writes the migration that puts this layout in it.
import { DEFAULT_PATIO_TARGET, ELEMENT_DEFS, LAYOUT_VERSION, createElement, entryPortalElement, normalizeElement, storeElementPosition, type ElementKind, type LayoutElement, type PatioLayout } from './layout'
import { CHESS_TABLE_BOX, campaignChessTable } from './chess-table'
import { defaultNpc, npcKeyChallenge, type NpcLine, type NpcParams } from './npc'
import { MENU_NAME, patioPortal } from './example-menu'
import { FACTORY_SIZE, defaultFactory } from './factory'
import { FACTORY_BPM } from './factory-score'
import { SKY_DEFAULT, type SkyParams } from './sky'
import { defaultSoundZone } from './sound-zones'
import { SCENE_W, WORLD_GROUND_Y, worldScenes } from './world'

export const DUSSELDORF_ID = '5e7a0c11-0014-4e5a-9c0d-ec5a3b1e0014'
/** The game played here. The Pátio's title is "year city - game", as in every campaign phase. */
export const DUSSELDORF_GAME = 'A linha'
export const DUSSELDORF_NAME = `1970 Düsseldorf - ${DUSSELDORF_GAME}`
export const DUSSELDORF_CITY = 'dusseldorf'
export const DUSSELDORF_SCREENS = 1
export const DUSSELDORF_FACTORY_X = 1500
export const DUSSELDORF_TABLE_X = 1000 // the middle of the table
const G = WORLD_GROUND_Y
const say = (id: string, text: string): NpcLine => ({ id, who: 'npc', text, to: 'next', choices: [] })

/** The drummer: he asks for the Chave the factory gives, and without it plays plain chess. (His migration,
 * scripts/dusseldorf-drummer-migration.cjs, reads him from the layout.) */
function drummer(): NpcParams {
  const talk = npcKeyChallenge([
    say('l1', 'A fábrica perdeu o compasso, e eu perdi o sono.'),
    say('l2', 'Vi um porco entrar lá de guardanapo. Ele achou que era jantar.'),
  ], 'As cartas do chickenchess estão trancadas. Trouxe a Chave?', 'Ela ficou na fábrica. Serve um xadrez normal?')
  return { ...defaultNpc(), name: 'Baterista', breed: 'humano-baterista', face: -1, routine: 'chess', level: 3, ...talk, chess: { ...talk.chess, bot: 'medium' }, barks: ['Se eu parar, tudo para.'] }
}

// a cold evening of November
export const DUSSELDORF_SKY: SkyParams = {
  ...SKY_DEFAULT, hour: 17.4, follow: false, haze: 45, clouds: 60, light: 40,
  stops: [{ at: 0, color: '#2b3a55' }, { at: 0.5, color: '#5d7290' }, { at: 0.85, color: '#b9b7a6' }, { at: 1, color: '#e3c58c' }],
}

export function dusseldorfLayout(): PatioLayout {
  let n = 0
  const out: LayoutElement[] = []
  const add = (kind: ElementKind, raw: Partial<LayoutElement>): LayoutElement => {
    const e = normalizeElement({ ...createElement(kind, 0, 0), id: `${kind}-dusseldorf${++n}`, ...raw })!
    out.push(e)
    return e
  }
  const width = worldScenes(DUSSELDORF_SCREENS) * SCENE_W
  add('factory', { x: DUSSELDORF_FACTORY_X, y: G - FACTORY_SIZE.h, params: { factory: defaultFactory() } })
  const entry = entryPortalElement()
  out.push(normalizeElement({ ...entry, x: 420, y: G - entry.h + 6 })!)
  add('chesstable', { x: DUSSELDORF_TABLE_X - CHESS_TABLE_BOX.w / 2, y: G - CHESS_TABLE_BOX.h, params: { chessTable: campaignChessTable(DUSSELDORF_CITY) } })
  add('rack', { x: 1290 - ELEMENT_DEFS.rack.w / 2, y: G - ELEMENT_DEFS.rack.h, params: { ...createElement('rack', 0, 0).params, item: 'handsynth', respawnDelay: 1, hideName: true } })
  add('npc', { x: DUSSELDORF_TABLE_X - 270 - ELEMENT_DEFS.npc.w / 2, y: G - ELEMENT_DEFS.npc.h, params: { npc: drummer() } })
  out.push(patioPortal('portal-dusseldorf-back', width - 420, G, DEFAULT_PATIO_TARGET, MENU_NAME))
  // the line's own key and tempo, its chords under the machines' (factory-score.ts), and not a sound of its own
  add('zone', { x: 0, y: G - 1500, w: width, h: 1510, params: { zone: { ...defaultSoundZone(), name: DUSSELDORF_GAME, root: 64, scale: 'dorian', chordScale: 'dorian', bpm: FACTORY_BPM, feel: 'straight', progression: [0, 0, 0, 0, 2, 2, 3, 3], color: '#e0a81e' } } })
  const elements = out.map(e => normalizeElement(storeElementPosition(e, DUSSELDORF_SCREENS))!)
  return { v: LAYOUT_VERSION, elements, settings: { screens: DUSSELDORF_SCREENS, height: 1500, sky: DUSSELDORF_SKY, temple: false, sceneMusic: false, noteAttack: 50 } }
}
