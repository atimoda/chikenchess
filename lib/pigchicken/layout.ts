// The Pátio's layout: every thing placed in the world (platforms, trees, training dummies, item racks, horde
// buttons) as a list of elements in world units. The Pátio draws itself from it and the editor mode changes it.
// The default layout is the Pátio as the code always had it; a lobby keeps its own copy once someone edits it.
//
// An element is a box (x, y = its top-left corner before turning; w, h) turned by `rot` degrees around its centre.
// The game's things (dummy, rack, button) are drawn by the game itself (canvas); for them the box's bottom middle is
// where they stand. Only the Alvo de treino turns (its hit box is the box around the turned one).
import { CAGE_SOULS_MAX, CONSUMABLE_IDS, INSTRUMENT_IDS, PLACED_ITEM_IDS, WEAPON_IDS, isCage, isPiks, type ItemId } from './items'
import { PIKS_REWARD, cleanPiks } from './piks'
import { storedPortalLook, type PortalLook } from './portal-look'
import { BOSS_WEATHER, isWeatherEvent, type WeatherEvent } from './weather'
import { DUMMY_DEFAULTS, DUMMY_HP_RANGE, dummyTip } from './dummies'
import { SCENE_PLATFORMS, SCENE_W, SHELF_TOP, WORLD_GROUND_Y, templeScene, villageScene, worldScenes } from './world'
import { DEFAULT_PATIO_SETTINGS, PATIO_LOWEST_TOP, PATIO_SCREENS, compactPatioSettings, normalizePatioSettings, type PatioSettings } from './patio-settings'
import type { Box } from './combat'
import { outlineTops } from './box-tops'
import { RACK_TABLE, rackRefillLimit, rackRespawnDelay } from './racks'
import { NEED_COUNT, isNeedBy, type NeedBy } from './button-chain'
import { pressGapParam, pressLimitParam, pressWindowParam } from './button-limit'
import { cleanAlienHorde, type AlienHordeConfig } from './horde-aliens'
import { switchCountParam, switchEveryParam, switchMaxParam } from './horde-switch'
import { BALL_BOX, COURT_MIN, COURT_SIZE, defaultCourt, normalizeCourt, type CourtParams } from './football'
import { COOP_MIN, COOP_SIZE, FARM_PROP_SIZE, defaultCoop, defaultFarmProp, normalizeCoop, normalizeFarmProp, type CoopParams, type FarmPropParams } from './farm'
import { DOME_SIZE, defaultDome, normalizeDome, type DomeParams } from './dome'
import { HOUSE_SIZE, housePreset, houseRoof, houseWallPolygon, newHouseSeed, normalizeHouse, type HouseParams } from './houses'
import { DOME_SOLIDS, elementRoom, houseRooms } from './house-rooms'
import { createCollisionOcclusion, type CollisionMask } from '../chicken/collision-occlusion'
import { TREE_SIZE, newTreeSeed, normalizeTree, treePreset, treeSurfaces, type TreeParams, type TreePoint } from './trees'
import { normalizeTrampoline, type TrampolineParams } from './trampoline'
import { VILLAGE_COLORS, VILLAGE_HOUSES, normalizeVillageRidge } from './village'
import { VILLAGE_GROUND_ID, defaultSurface, fitSurface, normalizeSurface, polygonContains, surfacePolygon, villageGround, type SurfaceKind, type SurfaceParams } from './surfaces'
import { defaultPower, normalizeDepth, normalizePower, type PowerParams } from './power-lines'
import { BACKDROP_DEPTH, isBackdropLayer, type BackdropLayerId } from './backdrop-layers'
import { MINE_ACTIVATOR_BOX, defaultMineActivator, normalizeMineActivator, type MineActivatorParams } from './mine-activator'
import { CHESS_TABLE_BOX, chessTop, defaultChessTable, normalizeChessTable, type ChessTableParams } from './chess-table'
import { GOLD_BIRD_BOX, defaultGoldBird, normalizeGoldBird, type GoldBirdParams } from './gold-bird'
import { MATRIX_PILL_BOX, defaultMatrixPill, normalizeMatrixPill, type MatrixPillParams } from './matrix-pill'
import { NPC_BOX, defaultNpc, normalizeNpc, type NpcParams } from './npc'
import { TRACTOR_BOX, defaultTractor, normalizeTractor, type TractorParams } from './tractor'
import {
  MONKEY_BOX, MONKEY_MIN, SEESAW_BOX, SEESAW_MIN, SLIDE_BOX, SLIDE_MIN, SWING_BOX, SWING_MIN,
  defaultMonkeyBars, defaultSeesaw, defaultSlide, defaultSwing, normalizeMonkeyBars, normalizeSeesaw,
  normalizeSlide, normalizeSwing, type MonkeyBarsParams, type SeesawParams, type SlideParams, type SwingParams,
} from './playground'
import { STARFLYER_BOX, STARFLYER_MIN, defaultStarFlyer, normalizeStarFlyer, type StarFlyerParams } from './starflyer'
import { FERRIS_BOX, FERRIS_MIN, defaultFerris, normalizeFerris, type FerrisParams } from './ferriswheel'
import { COASTER_BOX, COASTER_MIN, defaultCoaster, normalizeCoaster, type CoasterParams } from './rollercoaster'
import { FIREWORK_LAUNCHER_BOX, FIREWORK_PRESETS, normalizeFireworkConfig, normalizeFireworkLauncher, type FireworkConfig, type FireworkLauncherParams } from './fireworks'
import { OPERA_LANDING, OPERA_SIZE, OPERA_STAGE, defaultOpera, normalizeOpera, operaPieces, operaShelves, operaTops, type OperaParams } from './opera'
import { FRETBOARD_SIZE, defaultFretboard, normalizeFretboard, type FretboardParams } from './fretboard'
import { defaultLesson, lessonSize, normalizeLesson } from './lessons/index'
import type { LessonParams } from './lessons/types'
import { BELT_THICK, FACTORY_SIZE, defaultFactory, factoryFloors, factoryTops, normalizeFactory, type FactoryParams } from './factory'
import { WINDMILL_SIZE, defaultWindmill, normalizeWindmill, type WindmillParams } from './windmill'
import { WIND_VANE_SIZE, defaultWindVane, normalizeWindVane, type WindVaneParams } from './wind-vane'
import { LIGHTHOUSE_SIZE, defaultLighthouse, normalizeLighthouse, type LighthouseParams } from './lighthouse'
import { STREET_LAMP_SIZE, defaultStreetLamp, normalizeStreetLamp, type StreetLampParams } from './street-lamp'
import { MATCH_BUTTON_BOX, MATCH_MANAGER_BOX, SOUL_NEST_BOX, TEAM_SIGN_BOX, defaultMatchRules, isMatchTeam, normalizeElementTeam, normalizeMatchAction, normalizeMatchRules, type ElementTeam, type MatchAction, type MatchRules } from './soul-match'
import { GONG_BOX, JUKEBOX_BOX, MIRACAO_BOX, RESET_STONE_BOX, TEMPLE_SPOTS, VITROLA_BOX, defaultGong, defaultPlayer, normalizeGong, normalizePlayer, type GongParams, type PlayerParams } from './gong'
import { BALUSTRADE_FLOOR, BALUSTRADE_SIZE, BUILDING_SIZE, buildingSurfaces, defaultBalustrade, defaultBuilding, normalizeBalustrade, normalizeBuilding, type BalustradeParams, type BuildingParams } from './buildings'
import { chalkboardForDemo, defaultChalkboard, isDemoId, normalizeChalkboard, type ChalkboardParams, type GhostId } from './chalkboard'
import { normalizeGhostCatalog, resolveGhost, type GhostCatalog, type GhostDefinition } from './ghosts'
import { CHEST_BOX, defaultChest, normalizeChest, type ChestParams } from './chests'
import { DRUMKIT_BOX, CLAVEMUSICUM_BOX, GRANDPIANO_BOX, HARP_BOX, isFixedKind } from './fixed-instruments'
import { defaultLanes, defaultSoundZone, normalizeLanes, normalizeSoundZone, normalizeSurfaceRebate, type LanesBox, type LanesParams, type SoundZoneParams, type SurfaceRebate, type ZoneBox } from './sound-zones'
import { msg, t } from '../i18n'

// v2 adds consumable racks, v3 adds houses and scene-local positions, v4 stores shortcut portals and v5 turns the
// Vila's fixed ground (`terrain`) into a ground element. v6 seats the default portals on their starting platforms.
// v7 puts the Hangdrum's rack at the end of the instruments' shelf of the default Pátio. v8: the Gaiola básica's
// rack. v9: the Harpa's floating island over the first scene of the default Pátio. v10 brings that island down
// (v9 had it above what a screen shows from the floor, the Harpa cut by the top of the view). v11: no more
// scene-local positions: what stood in the Templo or the Vila (`region`) gets its world x, like everything else.
// v12: the Templo do Gongo is made of elements (Prédios, Mureta com cerca, trees, the Gongo do Templo, the Recomeçar
// stone, the Jukebox and its racks): a Pátio saved with the Templo gets them where its fixed drawing stood.
export const LAYOUT_VERSION = 12
// how wide the code's own Pátio is (the width setting goes further: PATIO_SCREENS): a narrower world hides the rest
export const LAYOUT_MAX_SCREENS = 8
const LEGACY_REGION_SCENES = 2
const ELEMENT_X_MIN = -2000
const ELEMENT_X_MAX = SCENE_W * (worldScenes(PATIO_SCREENS.max) + LEGACY_REGION_SCENES)
const ELEMENT_Y_MAX = WORLD_GROUND_Y + 200
const FIRST_SCENE_PLATFORMS = SCENE_PLATFORMS[0]
const TEMPLE_START_PLATFORM = FIRST_SCENE_PLATFORMS.find(p => p.x === 538)!
const VILLAGE_START_PLATFORM = FIRST_SCENE_PLATFORMS.find(p => p.x === 1229)!
const LEGACY_MAX_ELEMENTS = 1500
// Reserve space to migrate both shortcut pairs, the Vila's ground, the entry portal and the Templo's elements
// (TEMPLE_ELEMENTS) without dropping any.
const TEMPLE_ELEMENTS = 16
export const LAYOUT_MAX_ELEMENTS = LEGACY_MAX_ELEMENTS + 6 + TEMPLE_ELEMENTS

// the layers, back to front. back: behind the platforms; scene: the platforms' own; behind: in front of the game's
// things (dummies, racks, shots) but behind the characters; front: in front of the characters; frontGhost: in front,
// half see-through (the trees)
export const LAYERS = ['back', 'scene', 'behind', 'front', 'frontGhost'] as const
export type LayoutLayer = (typeof LAYERS)[number]
export const LAYER_LABELS: Record<LayoutLayer, string> = {
  back: msg('Fundo'), scene: msg('Cenário'), behind: msg('Atrás dos bonecos'), front: msg('Frente'), frontGhost: msg('Frente translúcida'),
}
export const LAYER_HINTS: Record<LayoutLayer, string> = {
  back: msg('Atrás das plataformas, logo à frente das montanhas'),
  scene: msg('Onde ficam as plataformas'),
  behind: msg('À frente dos alvos, armas e tiros, atrás da galinha'),
  front: msg('À frente da galinha, opaco'),
  frontGhost: msg('À frente da galinha, meio transparente'),
}

export const ELEMENT_KINDS = ['platform', 'terrace', 'pillar', 'pine', 'blossom', 'dummy', 'rack', 'loose', 'button', 'portal', 'entry', 'spawn', 'house', 'dome', 'tree', 'trampoline', 'zone', 'lanes', 'ground', 'wall', 'pole', 'tower', 'gong', 'jukebox', 'vitrola', 'chalkboard', 'chest', 'pedalharp', 'drumkit', 'grandpiano', 'clavemusicum', 'building', 'balustrade', 'resetstone', 'mineactivator', 'chesstable', 'goldbird', 'matchmanager', 'matchbutton', 'teamsign', 'soulnest', 'miracao', 'tractor', 'firework', 'windmill', 'windvane', 'opera', 'factory', 'fretboard', 'lesson', 'lighthouse', 'streetlamp', 'swing', 'seesaw', 'slide', 'monkeybars', 'starflyer', 'ferriswheel', 'rollercoaster', 'npc', 'matrixpill', 'court', 'ball', 'coop', 'farmprop'] as const
export type ElementKind = (typeof ELEMENT_KINDS)[number]
export const HORDE_BUTTONS = ['aliens', 'pattern', 'zombies', 'zcount'] as const
export type HordeButton = (typeof HORDE_BUTTONS)[number]
// the buttons that call a horde (the others set it up)
export const isSpawnButton = (action: HordeButton | undefined) => action === 'aliens' || action === 'zombies'
export const HORDE_BUTTON_LABELS: Record<HordeButton, string> = { aliens: msg('Aliens'), pattern: msg('Padrão dos aliens'), zombies: msg('Zumbis'), zcount: msg('Quantidade de zumbis') }

export type ElementParams = {
  message?: string; maxHp?: number // dummy
  item?: ItemId; respawnDelay?: number // rack (and loose: its item), seconds after pickup
  refillLimit?: number // rack: how many times it puts the item back after the first one (none: no limit)
  hideName?: boolean // rack: without its item's name written over it (Exibir nome off)
  showTable?: boolean // rack: enable the wooden table (visual + collider/surface; off by default; label, item and countdown stay)
  cageSouls?: number // rack and loose holding a Gaiola: how many souls fit in that one (none: the model's own)
  // rack and loose holding Piks: what the pile is worth; Fogueira da Miração: what tuning its Entidade gives (lib/pigchicken/piks.ts)
  piks?: number
  action?: HordeButton // button
  // the Aliens button: at most pressLimit presses (0: no limit) in any pressWindow seconds, pressGap seconds apart
  // (none: 10, 60 and 0.3; lib/pigchicken/button-limit.ts)
  pressLimit?: number; pressWindow?: number; pressGap?: number
  // the Aliens and Zumbis buttons as an on/off switch (lib/pigchicken/horde-switch.ts): turned on by a melee hit, it
  // calls autoCount creatures every autoEvery seconds while fewer than autoMax (0: no limit) are alive (none: 6, 10, 24)
  hordeSwitch?: boolean; autoCount?: number; autoEvery?: number; autoMax?: number
  // the Aliens button's own horde settings (pattern/random/mixed, formation shape, movement, speed, hp, count)
  alienHorde?: AlienHordeConfig
  // a horde button or a Baú locked until a horde button (its id) is pressed or, with needsBy, its creatures are beaten
  // or needsCount notes are rebated or cancelled
  // (lib/pigchicken/button-chain.ts)
  needs?: string; needsBy?: NeedBy; needsCount?: number
  seed?: number; flip?: boolean // trees; a fixed instrument (the Harpa) turned the other way: its player on its right
  house?: HouseParams
  dome?: DomeParams
  court?: CourtParams // Quadra de futebol: where its gate is and its scoreboard's life (lib/pigchicken/football.ts)
  coop?: CoopParams // Galinheiro: how many hens and roosters live there and how far they follow from (lib/pigchicken/farm.ts)
  farmProp?: FarmPropParams // Peça de sítio: which one
  tree?: TreeParams
  trampoline?: TrampolineParams
  portalPairId?: string; portalLabel?: string; portalInstruction?: 'always' | 'hover'
  // a portal to another Pátio (lib/pigchicken/portal-links.ts): its lobby id or "default"; '' not chosen yet; absent:
  // it leads to its pair. portalTargetName: that Pátio's name when it was chosen (shown even after it is gone)
  portalTarget?: string; portalTargetName?: string
  // how the portal looks (portal, entry and spawn), only what differs from the game's look (lib/pigchicken/portal-look.ts)
  portalLook?: Partial<PortalLook>
  // the entry portal and the Portais de nascimento: the chance of being born at this one, in whole percents
  // (lib/pigchicken/spawn-portals.ts; kept only while the Pátio has more than one of them)
  spawnChance?: number
  // "Bloco liberado": in a Pátio with the Grade de blocos, the block this portal stands in starts open, never hides
  // a bomb and never closes again. Unset: on for the entry portal, off for a Portal de nascimento
  freeBlock?: boolean
  zone?: SoundZoneParams // Zona sonora
  lanes?: LanesParams // Faixas fixas
  surface?: SurfaceParams // Chão (biome) and Parede (style): the outline's points
  power?: PowerParams // Poste de energia and Torre de transmissão: model, line, wires
  gong?: GongParams // Gongo: the strikes to start and stop the song of its zone's sequencer (or the Templo's campaign)
  player?: PlayerParams // Jukebox and Vitrola toca-discos: the goal of the songs they play (least accuracy, hearts)
  building?: BuildingParams // Prédio: its roof, storeys, columns, doors, lanterns (lib/pigchicken/buildings.ts)
  balustrade?: BalustradeParams // Mureta com cerca: the courtyard's stone floor under it
  chalkboard?: ChalkboardParams // Quadro de lousa: its text and the ghost's move
  chest?: ChestParams // Baú: what opens it, what is inside, its rarity
  mineActivator?: MineActivatorParams // Ativador de grid de campo minado: the music and the damage that fill it
  chessTable?: ChessTableParams // Mesa de chickenchess: the year and city of its matches, how far its music is heard
  npc?: NpcParams // NPC: its name, look, routine round its spot, level and own AI (lib/pigchicken/npc.ts)
  matrixPill?: MatrixPillParams // Pílula da Visão Matrix: red turns the vision on (for its seconds), blue turns it off
  goldBird?: GoldBirdParams // Beija-flor-dourado: how it flies and runs loose, and what it is worth and hunts once caught
  tractor?: TractorParams // Trator com caçamba: how it starts, what makes it drive by itself and whether a player drives it
  swing?: SwingParams // Balanço: 1..4 swings hanging from an A-frame (lib/pigchicken/playground.ts)
  seesaw?: SeesawParams // Gangorra: weight-driven pivoting plank (lib/pigchicken/playground.ts)
  slide?: SlideParams // Escorregador: stairs, top deck and curved slide chute (lib/pigchicken/playground.ts)
  monkeybars?: MonkeyBarsParams // Trepa-trepa: climbing ladders and two-sided overhead monkey bars (lib/pigchicken/playground.ts)
  starflyer?: StarFlyerParams // Around the World Star Flyer: giant rotating swing tower with double seats (lib/pigchicken/starflyer.ts)
  ferriswheel?: FerrisParams // Roda-gigante: giant fairground ferris wheel with suspended double-seat gondolas (lib/pigchicken/ferriswheel.ts)
  rollercoaster?: CoasterParams // Montanha-russa: customizable spline track with articulated multi-car train (lib/pigchicken/rollercoaster.ts)
  firework?: FireworkLauncherParams // Lançador de fogos: event trigger, delay and fireworks show config
  weather?: WeatherEvent | 'none' // Fogueira da Miração: the natural event that lasts while its Entity is awake (lib/pigchicken/weather.ts)
  fireworks?: FireworkConfig // Fogueira da Miração: fireworks launched when the Entity is tuned
  fretboard?: FretboardParams // Braço do violão: its rounds and how many mistakes break it (lib/pigchicken/fretboard.ts)
  lesson?: LessonParams // Jogo musical: which one it is and what it asks (lib/pigchicken/lessons/)
  factory?: FactoryParams // Fábrica de mostarda: Pig's time, the belts, the zombies, its prize (lib/pigchicken/factory.ts)
  opera?: OperaParams // Casa de ópera: seats, the street before it, its prize (lib/pigchicken/opera.ts)
  windmill?: WindmillParams // Catavento solar: leaf blades, speed and tower style (lib/pigchicken/windmill.ts)
  windvane?: WindVaneParams // Galo dos ventos: its metal and pinwheel (lib/pigchicken/wind-vane.ts)
  lighthouse?: LighthouseParams // Farol: coastal striped tower with rotating beam intensity and speed (lib/pigchicken/lighthouse.ts)
  streetlamp?: StreetLampParams // Poste de luz: its cover and light (lib/pigchicken/street-lamp.ts)
  match?: MatchRules // Gerenciador de partida: all the rules of the Pátio's match (lib/pigchicken/soul-match.ts)
  matchAction?: MatchAction // Botão de partida: what Usar on it does
  // Placa de time and Ninho de almas: their team (a Ninho's -1: anyone's). Portal de nascimento: the team born at it
  // (unset: who has no team)
  team?: ElementTeam
}

export type LayoutElement = {
  id: string; kind: ElementKind
  // only in layouts saved before v11: x was scene-local in these two scenes. normalizeLayout turns it into a world x
  region?: 'temple' | 'village'
  x: number; y: number; w: number; h: number; rot: number
  layer: LayoutLayer; locked: boolean
  // she stands on it and bumps its sides · bullets stop at it · the instruments' notes stop at it
  solid: boolean; shots: boolean; notes: boolean
  // the notes bounce off it (the "Rebate notas" collision) and play through its chain, the taco's or as they are
  rebate?: SurfaceRebate
  occludesColliders?: boolean
  // "Objeto duro": the characters cannot pass through it from any side (no one-way floors, no dropping through)
  hard?: boolean
  // only shown in the editor mode (invisible walls and floors)
  hidden: boolean
  opacity: number
  // falls until it rests on a solid element (or the ground): settleLayout
  gravity?: boolean
  // parallax depth (0 with the ground, up to 0.95 almost still on the screen): scenery only, never collides; x is
  // where it stands with the camera at 0 (on screen it sits at x - camX × (1 - depth)), see live-camera's followDepth
  depth?: number
  // pinned to a fixed point of a layer of the scenery far behind (a Poste or Torre on a mountain range, say): its
  // depth is that layer's, and it slides like the layer on every screen (x/y are the layer's point with the camera
  // at 0), see lib/pigchicken/backdrop-layers.ts
  backdrop?: BackdropLayerId
  params: ElementParams
}
// settings: the Pátio's limits (width in scenes, height up to the ceiling), from the Sun button's panel
export type PatioLayout = { v: number; elements: LayoutElement[]; settings?: PatioSettings; ghosts?: GhostCatalog }

export function changeLayoutGhost(layout: PatioLayout, sourceId: string, id: GhostId, ghost: GhostDefinition | null): PatioLayout {
  const previous = resolveGhost(layout.ghosts, id)
  const ghosts = { ...layout.ghosts }
  if (ghost || isDemoId(id)) ghosts[id] = ghost
  else delete ghosts[id]
  const elements = layout.elements.map(el => {
    const board = el.params.chalkboard
    if (!board || (board.demo !== id && (!ghost || el.id !== sourceId))) return el
    const next: ChalkboardParams = ghost
      ? chalkboardForDemo(board, id, ghost.text, (board.demo === id ? previous : resolveGhost(layout.ghosts, board.demo))?.text)
      : { ...board, demo: '' }
    return { ...el, params: { ...el.params, chalkboard: next } }
  })
  return { ...layout, ghosts: Object.keys(ghosts).length ? ghosts : undefined, elements }
}

export type ElementDef = {
  label: string; group: string
  w: number; h: number; layer: LayoutLayer; solid: boolean; shots: boolean
  // drawn by the game (canvas): fixed layer, never turns, not a platform
  entity: boolean
  rotatable: boolean; resizable: boolean
  // has an Edit panel
  editable: boolean
  minW: number; minH: number
}
export const ELEMENT_DEFS: Record<ElementKind, ElementDef> = {
  platform: { label: msg('Plataforma'), group: 'Plataformas', w: 230, h: 48, layer: 'scene', solid: true, shots: true, entity: false, rotatable: true, resizable: true, editable: false, minW: 12, minH: 12 },
  terrace: { label: msg('Terraço do templo'), group: 'Plataformas', w: 269, h: 48, layer: 'scene', solid: true, shots: true, entity: false, rotatable: true, resizable: true, editable: false, minW: 12, minH: 12 },
  // the temple's white balustrade over a red wall: a floating floor along the top of the wall (lib/pigchicken/buildings.ts)
  balustrade: { label: msg('Mureta com cerca'), group: 'Plataformas', ...BALUSTRADE_SIZE, layer: 'scene', solid: true, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: 40, minH: BALUSTRADE_FLOOR + 8 },
  trampoline: { label: msg('Trampolim'), group: 'Plataformas', w: 230, h: 56, layer: 'scene', solid: true, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: 72, minH: 20 },
  pillar: { label: msg('Pilar / parede'), group: 'Plataformas', w: 96, h: 288, layer: 'scene', solid: true, shots: true, entity: false, rotatable: true, resizable: true, editable: false, minW: 12, minH: 12 },
  pine: { label: msg('Pinheiro'), group: 'Árvores', w: 340, h: 389, layer: 'frontGhost', solid: false, shots: false, entity: false, rotatable: true, resizable: true, editable: true, minW: 40, minH: 40 },
  blossom: { label: msg('Ameixeira florida'), group: 'Árvores', w: 340, h: 389, layer: 'frontGhost', solid: false, shots: false, entity: false, rotatable: true, resizable: true, editable: true, minW: 40, minH: 40 },
  dummy: { label: msg('Alvo de treino'), group: 'Alvos', w: 46, h: 112, layer: 'scene', solid: false, shots: false, entity: true, rotatable: true, resizable: true, editable: true, minW: 20, minH: 40 },
  rack: { label: msg('Suporte de item'), group: 'Itens', w: 76, h: 62, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: 76, minH: 62 },
  // an item on its own (left where its rack was deleted): it is there once each time the Pátio opens, never comes back
  loose: { label: msg('Item solto'), group: 'Itens', w: 64, h: 62, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: 64, minH: 62 },
  button: { label: msg('Botão da horda'), group: 'Botões', w: 40, h: 40, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: true, editable: true, minW: 20, minH: 20 },
  tree: { label: msg('Árvore'), group: 'Árvores', ...TREE_SIZE, layer: 'scene', solid: false, shots: false, entity: false, rotatable: true, resizable: true, editable: true, minW: 100, minH: 100 },
  dome: { label: msg('Domo geodésico'), group: 'Casas', ...DOME_SIZE, layer: 'scene', solid: false, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: 320, minH: 220 },
  // a football court closed by a fence, entered by its gate like a house, with two goals and a scoreboard
  // (lib/pigchicken/football.ts), and the ball played in it (or anywhere)
  court: { label: msg('Quadra de futebol'), group: 'Futebol', ...COURT_SIZE, layer: 'scene', solid: false, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: COURT_MIN.w, minH: COURT_MIN.h },
  ball: { label: msg('Bola de futebol'), group: 'Futebol', ...BALL_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: false, minW: BALL_BOX.w, minH: BALL_BOX.h },
  // the henhouse of a Brazilian sítio, whose birds follow the players from a distance, and the sítio's scenery (lib/pigchicken/farm.ts)
  coop: { label: msg('Galinheiro'), group: 'Sítio', ...COOP_SIZE, layer: 'scene', solid: false, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: COOP_MIN.w, minH: COOP_MIN.h },
  farmprop: { label: msg('Peça de sítio'), group: 'Sítio', ...FARM_PROP_SIZE.fence, layer: 'scene', solid: false, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: 60, minH: 30 },
  house: { label: msg('Casa'), group: 'Casas', ...HOUSE_SIZE, layer: 'scene', solid: true, shots: false, entity: false, rotatable: true, resizable: true, editable: true, minW: 120, minH: 100 },
  // a hall in the Templo do Gongo's style: its roofs are floors (lib/pigchicken/buildings.ts)
  building: { label: msg('Prédio'), group: 'Casas', ...BUILDING_SIZE, layer: 'scene', solid: true, shots: false, entity: false, rotatable: true, resizable: true, editable: true, minW: 120, minH: 120 },
  // a solar leaf-blade windmill inspired by floating sky islands (lib/pigchicken/windmill.ts)
  windmill: { label: msg('Catavento'), group: 'Cenário', ...WINDMILL_SIZE, layer: 'scene', solid: false, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: 90, minH: 110 },
  // a rooster weathervane with a pinwheel, moved by the Pátio's wind (lib/pigchicken/wind-vane.ts)
  windvane: { label: msg('Galo dos ventos'), group: 'Cenário', ...WIND_VANE_SIZE, layer: 'scene', solid: false, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: 40, minH: 64 },
  // three belts and eight machines out of time, with Pig on the way to the lid (lib/pigchicken/factory.ts)
  factory: { label: msg('Fábrica de mostarda'), group: 'Cenário', ...FACTORY_SIZE, layer: 'back', solid: false, shots: false, entity: false, rotatable: false, resizable: false, editable: true, minW: FACTORY_SIZE.w, minH: FACTORY_SIZE.h },
  // a guitar's neck with all its notes, and the game of finding the same one everywhere on it (lib/pigchicken/fretboard.ts)
  fretboard: { label: msg('Braço do violão'), group: 'Cenário', ...FRETBOARD_SIZE, layer: 'back', solid: false, shots: false, entity: false, rotatable: false, resizable: false, editable: true, minW: FRETBOARD_SIZE.w, minH: FRETBOARD_SIZE.h },
  // a game to learn music with, one of many (lib/pigchicken/lessons/): each one has its own size
  lesson: { label: msg('Jogo musical'), group: 'Cenário', ...lessonSize(undefined), layer: 'back', solid: false, shots: false, entity: false, rotatable: false, resizable: false, editable: true, minW: 200, minH: 200 },
  // a theatre cut open, walked through, with its concert (lib/pigchicken/opera.ts)
  opera: { label: msg('Casa de ópera'), group: 'Cenário', ...OPERA_SIZE, layer: 'back', solid: false, shots: false, entity: false, rotatable: false, resizable: false, editable: true, minW: OPERA_SIZE.w, minH: OPERA_SIZE.h },
  // a striped coastal lighthouse with a rotating volumetric light beam (lib/pigchicken/lighthouse.ts)
  lighthouse: { label: msg('Farol'), group: 'Cenário', ...LIGHTHOUSE_SIZE, layer: 'scene', solid: false, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: 64, minH: 110 },
  // a street lamp with four kinds of cover (lib/pigchicken/street-lamp.ts)
  streetlamp: { label: msg('Poste de luz'), group: 'Iluminação', ...STREET_LAMP_SIZE, layer: 'scene', solid: false, shots: false, entity: false, rotatable: true, resizable: true, editable: true, minW: 24, minH: 60 },
  portal: { label: msg('Par de portais'), group: 'Portais', w: 150, h: 150, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: 150, minH: 150 },
  // the lobby's entry (and way back to the globe): exactly one per Pátio, moved but never deleted or duplicated
  entry: { label: msg('Portal de entrada'), group: 'Portais', w: 150, h: 150, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: 150, minH: 150 },
  // a Portal de nascimento: one more place to be born at, by its chance (spawn-portals.ts); it leads nowhere
  spawn: { label: msg('Portal de nascimento'), group: 'Portais', w: 150, h: 150, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: 150, minH: 150 },
  zone: { label: msg('Zona'), group: 'Música', w: 720, h: 520, layer: 'back', solid: false, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: 80, minH: 80 },
  lanes: { label: msg('Faixas fixas'), group: 'Música', w: 520, h: 280, layer: 'back', solid: false, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: 60, minH: 60 },
  ground: { label: msg('Chão'), group: 'Chãos e paredes', w: 640, h: 200, layer: 'scene', solid: true, shots: true, entity: false, rotatable: false, resizable: true, editable: true, minW: 40, minH: 24 },
  wall: { label: msg('Parede'), group: 'Chãos e paredes', w: 72, h: 320, layer: 'scene', solid: true, shots: true, entity: false, rotatable: false, resizable: true, editable: true, minW: 12, minH: 24 },
  pole: { label: msg('Poste de energia'), group: 'Energia', w: 120, h: 440, layer: 'back', solid: false, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: 16, minH: 60 },
  tower: { label: msg('Torre de transmissão'), group: 'Energia', w: 380, h: 920, layer: 'back', solid: false, shots: false, entity: false, rotatable: false, resizable: true, editable: true, minW: 40, minH: 100 },
  // the guitar hero mode anywhere: the Jukebox and the Vitrola let her pick a song and play it; the Gongo presses
  // Tocar on the one of its zone after its strikes
  gong: { label: msg('Gongo'), group: 'Música', ...GONG_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: GONG_BOX.w, minH: GONG_BOX.h },
  // a green chalkboard with a text in chalk; its ghost chicken shows a move while a player is near (chalkboard.ts).
  // With Exibir quadro off it is the palette's Texto: the same text in chalk, with no wooden frame or board behind it
  chalkboard: { label: msg('Quadro de lousa'), group: 'Treino', w: 420, h: 260, layer: 'back', solid: false, shots: false, entity: false, rotatable: true, resizable: true, editable: true, minW: 120, minH: 80 },
  jukebox: { label: msg('Jukebox'), group: 'Música', ...JUKEBOX_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: JUKEBOX_BOX.w, minH: JUKEBOX_BOX.h },
  vitrola: { label: msg('Vitrola toca-discos'), group: 'Música', ...VITROLA_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: VITROLA_BOX.w, minH: VITROLA_BOX.h },
  // the Recomeçar stone: strikes end the Templo's campaign (or the song playing) and clear its points
  resetstone: { label: msg('Pedra Recomeçar'), group: 'Música', ...RESET_STONE_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: false, minW: RESET_STONE_BOX.w, minH: RESET_STONE_BOX.h },
  // the Fogueira da Miração: the pixel body of an Entity hovers over it; struck awake, it expands into the face of
  // loose parts and its musical battle starts (lib/pigchicken/entity.ts)
  miracao: { label: msg('Fogueira da Miração'), group: 'Música', ...MIRACAO_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: MIRACAO_BOX.w, minH: MIRACAO_BOX.h },
  // a chest the players open with Pegar (lib/pigchicken/chests.ts): free, with a key or by merit (the souls in their Gaiolas)
  chest: { label: msg('Baú'), group: 'Baús', ...CHEST_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: CHEST_BOX.w, minH: CHEST_BOX.h },
  // a fixed instrument (lib/pigchicken/fixed-instruments.ts): the pedal harp and its stool; a player sits at it with Pegar
  pedalharp: { label: msg('Harpa'), group: 'Música', ...HARP_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: HARP_BOX.w, minH: HARP_BOX.h },
  // the acoustic drum kit and its throne
  drumkit: { label: msg('Bateria'), group: 'Música', ...DRUMKIT_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: DRUMKIT_BOX.w, minH: DRUMKIT_BOX.h },
  // the grand piano and its bench (played on the Estrela)
  grandpiano: { label: msg('Piano de cauda'), group: 'Música', ...GRANDPIANO_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: GRANDPIANO_BOX.w, minH: GRANDPIANO_BOX.h },
  clavemusicum: { label: 'Clavemusicum', group: 'Música', ...CLAVEMUSICUM_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: CLAVEMUSICUM_BOX.w, minH: CLAVEMUSICUM_BOX.h },
  // a big blue button that turns the Grade de blocos on once music or damage fills it (lib/pigchicken/mine-activator.ts)
  mineactivator: { label: msg('Ativador de grid de campo minado'), group: 'Grade de blocos', ...MINE_ACTIVATOR_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: MINE_ACTIVATOR_BOX.w, minH: MINE_ACTIVATOR_BOX.h },
  // a little table with a chickenchess board and a stool at each side: a match over the Pátio (lib/pigchicken/chess-table.ts)
  chesstable: { label: msg('Mesa de xadrez'), group: 'Jogos', ...CHESS_TABLE_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: CHESS_TABLE_BOX.w, minH: CHESS_TABLE_BOX.h },
  // a hummingbird's flower (the Beija-flor-dourado's, or another's): the bird is born over it, flies loose and runs from the players (lib/pigchicken/gold-bird.ts)
  // a character with the bots' brain that lives round its spot (lib/pigchicken/npc.ts)
  npc: { label: msg('NPC'), group: 'Personagens', ...NPC_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: NPC_BOX.w, minH: NPC_BOX.h },
  goldbird: { label: msg('Beija-flor'), group: 'Almas', ...GOLD_BIRD_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: GOLD_BIRD_BOX.w, minH: GOLD_BIRD_BOX.h },
  // a yellow tractor pulling a green open-top trailer: the players ride in the trailer and jump out (lib/pigchicken/tractor.ts)
  tractor: { label: msg('Trator com caçamba'), group: 'Veículos', ...TRACTOR_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: TRACTOR_BOX.w, minH: TRACTOR_BOX.h },
  // Parquinho dynamic playground toys (lib/pigchicken/playground.ts)
  swing: { label: msg('Balanço'), group: 'Parquinho', ...SWING_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: true, editable: true, minW: SWING_MIN.w, minH: SWING_MIN.h },
  seesaw: { label: msg('Gangorra'), group: 'Parquinho', ...SEESAW_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: true, editable: true, minW: SEESAW_MIN.w, minH: SEESAW_MIN.h },
  slide: { label: msg('Escorregador'), group: 'Parquinho', ...SLIDE_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: true, editable: true, minW: SLIDE_MIN.w, minH: SLIDE_MIN.h },
  monkeybars: { label: msg('Trepa-trepa'), group: 'Parquinho', ...MONKEY_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: true, editable: true, minW: MONKEY_MIN.w, minH: MONKEY_MIN.h },
  // Around the World Star Flyer (Edinburgh Christmas Market replica, lib/pigchicken/starflyer.ts)
  starflyer: { label: msg('Star Flyer'), group: 'Parquinho', ...STARFLYER_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: true, editable: true, minW: STARFLYER_MIN.w, minH: STARFLYER_MIN.h },
  // Giant Fairground Ferris Wheel (Roda-gigante, lib/pigchicken/ferriswheel.ts)
  ferriswheel: { label: msg('Roda-gigante'), group: 'Parquinho', ...FERRIS_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: true, editable: true, minW: FERRIS_MIN.w, minH: FERRIS_MIN.h },
  // Customizable 2D Roller Coaster (Montanha-russa, lib/pigchicken/rollercoaster.ts)
  rollercoaster: { label: msg('Montanha-russa'), group: 'Parquinho', ...COASTER_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: true, editable: true, minW: COASTER_MIN.w, minH: COASTER_MIN.h },
  // a mortar tube that launches realistic fireworks on a configured game event or when hit (lib/pigchicken/fireworks.ts)
  // a pill floating in the air: the red one turns the Visão Matrix on, the blue one off (lib/pigchicken/matrix-pill.ts)
  matrixpill: { label: msg('Pílula da Visão Matrix'), group: 'Efeitos', ...MATRIX_PILL_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: MATRIX_PILL_BOX.w, minH: MATRIX_PILL_BOX.h },
  firework: { label: msg('Lançador de fogos'), group: 'Efeitos', ...FIREWORK_LAUNCHER_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: FIREWORK_LAUNCHER_BOX.w, minH: FIREWORK_LAUNCHER_BOX.h },
  // the match of the Pátio (lib/pigchicken/soul-match.ts): the totem that keeps its rules, the button that starts and
  // ends it, the sign where a team is picked and the nest where the souls become points
  matchmanager: { label: msg('Gerenciador de partida'), group: 'Partida', ...MATCH_MANAGER_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: MATCH_MANAGER_BOX.w, minH: MATCH_MANAGER_BOX.h },
  matchbutton: { label: msg('Botão de partida'), group: 'Partida', ...MATCH_BUTTON_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: MATCH_BUTTON_BOX.w, minH: MATCH_BUTTON_BOX.h },
  teamsign: { label: msg('Placa de time'), group: 'Partida', ...TEAM_SIGN_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: TEAM_SIGN_BOX.w, minH: TEAM_SIGN_BOX.h },
  soulnest: { label: msg('Ninho de almas'), group: 'Partida', ...SOUL_NEST_BOX, layer: 'scene', solid: false, shots: false, entity: true, rotatable: false, resizable: false, editable: true, minW: SOUL_NEST_BOX.w, minH: SOUL_NEST_BOX.h },
}
// the elements of the Pátio's match (lib/pigchicken/soul-match.ts)
export const isMatchElement = (kind: ElementKind): kind is 'matchmanager' | 'matchbutton' | 'teamsign' | 'soulnest' => kind === 'matchmanager' || kind === 'matchbutton' || kind === 'teamsign' || kind === 'soulnest'
// the Gongo, the Jukebox and the Baú keep their art's size
// the mission a horde button or a Baú waits for, cleaned (lib/pigchicken/button-chain.ts)
function needParams(p: Partial<Record<keyof ElementParams, unknown>>): Pick<ElementParams, 'needs' | 'needsBy' | 'needsCount'> {
  if (typeof p.needs !== 'string' || !p.needs || p.needs.length > 80) return {}
  const by = isNeedBy(p.needsBy) && p.needsBy !== 'press' ? p.needsBy : undefined
  const n = typeof p.needsCount === 'number' && Number.isFinite(p.needsCount) ? Math.round(Math.max(NEED_COUNT.min, Math.min(NEED_COUNT.max, p.needsCount))) : undefined
  return { needs: p.needs, ...(by ? { needsBy: by } : {}), ...((by === 'rebate' || by === 'cancel') && n !== undefined ? { needsCount: n } : {}) }
}
const fixedSize = (kind: ElementKind) => kind === 'loose' || kind === 'portal' || kind === 'entry' || kind === 'spawn' || kind === 'gong' || kind === 'jukebox' || kind === 'vitrola' || kind === 'resetstone' || kind === 'miracao' || kind === 'chest' || kind === 'mineactivator' || kind === 'chesstable' || kind === 'goldbird' || kind === 'matrixpill' || kind === 'ball' || kind === 'npc' || kind === 'tractor' || kind === 'firework' || kind === 'opera' || kind === 'factory' || kind === 'fretboard' || isMatchElement(kind) || isFixedKind(kind)
// Postes and Torres: their wires join the next one of the same model and line (lib/pigchicken/power-lines.ts)
export const isPowerElement = (kind: ElementKind): kind is 'pole' | 'tower' => kind === 'pole' || kind === 'tower'
// Postes and Torres are drawn over the rest of their layer; the iron tower is a landmark and keeps its place in the
// drawing order, behind the houses and trees that come after it
export const drawnApart = (el: Pick<LayoutElement, 'kind' | 'params'>) => isPowerElement(el.kind) && el.params.power?.model !== 'ferro'
// what may stand in a parallax depth of its own: the scenery (not the game's things, the music or the entry)
// what closes round a room or has a life of its own stays in the players' plane
const inPlane = (kind: ElementKind) => kind === 'dome' || kind === 'court' || kind === 'coop' || kind === 'fretboard' || kind === 'lesson'
export const canHaveDepth = (kind: ElementKind) => !inPlane(kind) && !ELEMENT_DEFS[kind].entity && !isMusicElement(kind)
export const elementDepth = (el: Pick<LayoutElement, 'depth'>) => el.depth ?? 0
// the music's elements: no collisions of their own (the zone is never drawn in the game)
export const isMusicElement = (kind: ElementKind) => kind === 'zone' || kind === 'lanes'
// Chãos e Paredes: shaped by their own points (lib/pigchicken/surfaces.ts)
export const isSurfaceElement = (kind: ElementKind): kind is SurfaceKind => kind === 'ground' || kind === 'wall'
// the elements whose collisions offer "Objeto duro" (on by default only on grounds and walls)
export const HARD_KINDS: readonly ElementKind[] = ['platform', 'terrace', 'pillar', 'ground', 'wall']
export const isHard = (el: Pick<LayoutElement, 'kind' | 'hard' | 'solid'>) => el.solid && HARD_KINDS.includes(el.kind) && !!el.hard
// a Quadro de lousa with Exibir quadro off: the palette's Texto, the text in chalk alone
export const isBareText = (el: Pick<LayoutElement, 'kind' | 'params'>) => el.kind === 'chalkboard' && el.params.chalkboard?.frame === false
// Scenery that is only decoration ("Qualidade e efeitos gráficos" Baixíssima leaves it out, outside the Modo editor):
// nothing stands on it, nor do shots, notes or items meet it — the Árvores without Escalar tronco/Andar nos
// galhos/Andar na copa, the Pinheiros and Ameixeiras, and any scenery in a parallax depth of its own. Postes and
// Torres stay (their wires are floors), as do the game's things, the music, the Lousa/Texto and whatever collides.
export function isDecorOnly(el: Pick<LayoutElement, 'kind' | 'solid' | 'shots' | 'notes' | 'rebate' | 'depth' | 'params'>) {
  if (inPlane(el.kind)) return false
  if (ELEMENT_DEFS[el.kind].entity || isPowerElement(el.kind) || isMusicElement(el.kind) || el.kind === 'chalkboard') return false
  if (el.solid || el.shots || el.notes || el.rebate) return false
  if (el.depth) return true
  if (el.kind === 'pine' || el.kind === 'blossom' || el.kind === 'farmprop') return true
  if (el.kind === 'tree') { const t = el.params.tree; return !t || (!t.climbTrunk && !t.walkBranches && !t.walkCrown) }
  return false
}

const r1 = (v: number) => Math.round(v * 10) / 10
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

let idSeq = 0
export function newElementId(kind: ElementKind) {
  idSeq = (idSeq + 1) % 1e6
  return `${kind}-${Date.now().toString(36)}${idSeq.toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`
}

// a new element of a kind, centred on (cx, cy)
export function createElement(kind: ElementKind, cx: number, cy: number, params: ElementParams = {}): LayoutElement {
  const d = ELEMENT_DEFS[kind]
  const p: ElementParams = { ...defaultParams(kind), ...params }
  return normalizeElement({
    id: newElementId(kind), kind, x: cx - d.w / 2, y: cy - d.h / 2, w: d.w, h: d.h, rot: 0, layer: d.layer, locked: false,
    solid: d.solid, shots: d.shots, notes: false, hidden: false, opacity: 1, params: p,
    ...(isSurfaceElement(kind) ? { hard: true } : {}),
  })!
}

export function defaultParams(kind: ElementKind): ElementParams {
  if (kind === 'dome') return { dome: defaultDome() }
  if (kind === 'court') return { court: defaultCourt() }
  if (kind === 'coop') return { coop: defaultCoop() }
  if (kind === 'farmprop') return { farmProp: defaultFarmProp() }
  if (kind === 'house') return { house: housePreset('cliff', newHouseSeed()) }
  if (kind === 'building') return { building: defaultBuilding() }
  if (kind === 'opera') return { opera: defaultOpera() }
  if (kind === 'factory') return { factory: defaultFactory() }
  if (kind === 'fretboard') return { fretboard: defaultFretboard() }
  if (kind === 'lesson') return { lesson: defaultLesson() }
  if (kind === 'windmill') return { windmill: defaultWindmill() }
  if (kind === 'windvane') return { windvane: defaultWindVane() }
  if (kind === 'lighthouse') return { lighthouse: defaultLighthouse() }
  if (kind === 'streetlamp') return { streetlamp: defaultStreetLamp() }
  if (kind === 'balustrade') return { balustrade: defaultBalustrade() }
  if (kind === 'tree') return { tree: treePreset('pine', newTreeSeed()) }
  if (kind === 'dummy') return { message: DUMMY_DEFAULTS.message, maxHp: DUMMY_DEFAULTS.maxHp }
  if (kind === 'rack' || kind === 'loose') return { item: WEAPON_IDS[0] }
  if (kind === 'button') return { action: 'aliens' }
  if (kind === 'portal') return { portalLabel: msg('Entrar no portal?'), portalInstruction: 'hover' }
  if (kind === 'pine' || kind === 'blossom') return { seed: Math.floor(Math.random() * 2 ** 31), flip: Math.random() < 0.5 }
  if (kind === 'zone') return { zone: defaultSoundZone() }
  if (kind === 'lanes') return { lanes: defaultLanes() }
  if (isSurfaceElement(kind)) return { surface: defaultSurface(kind) }
  if (isPowerElement(kind)) return { power: defaultPower(kind) }
  if (kind === 'gong') return { gong: defaultGong() }
  if (kind === 'jukebox' || kind === 'vitrola') return { player: defaultPlayer() }
  if (kind === 'chalkboard') return { chalkboard: defaultChalkboard() }
  if (kind === 'chest') return { chest: defaultChest() }
  if (kind === 'mineactivator') return { mineActivator: defaultMineActivator() }
  if (kind === 'chesstable') return { chessTable: defaultChessTable() }
  if (kind === 'goldbird') return { goldBird: defaultGoldBird() }
  if (kind === 'matrixpill') return { matrixPill: defaultMatrixPill() }
  if (kind === 'npc') return { npc: defaultNpc() }
  if (kind === 'tractor') return { tractor: defaultTractor() }
  if (kind === 'swing') return { swing: defaultSwing() }
  if (kind === 'seesaw') return { seesaw: defaultSeesaw() }
  if (kind === 'slide') return { slide: defaultSlide() }
  if (kind === 'monkeybars') return { monkeybars: defaultMonkeyBars() }
  if (kind === 'starflyer') return { starflyer: defaultStarFlyer() }
  if (kind === 'ferriswheel') return { ferriswheel: defaultFerris() }
  if (kind === 'rollercoaster') return { rollercoaster: defaultCoaster() }
  if (kind === 'firework') return { firework: FIREWORK_PRESETS.launcher() }
  if (kind === 'matchmanager') return { match: defaultMatchRules() }
  if (kind === 'matchbutton') return { matchAction: 'start' }
  if (kind === 'teamsign' || kind === 'soulnest') return { team: 0 }
  if (kind === 'miracao') return { piks: PIKS_REWARD.entity, weather: BOSS_WEATHER, fireworks: FIREWORK_PRESETS.boss() }
  if (isFixedKind(kind)) return { flip: false }
  return {}
}

// the name shown for an element (a portal on its own is not a pair)
export const elementLabel = (el: Pick<LayoutElement, 'kind' | 'params'>) =>
  el.kind === 'portal' && !el.params.portalPairId && el.params.portalTarget !== undefined ? t('Portal para outro Pátio') : isBareText(el) ? t('Texto') : t(ELEMENT_DEFS[el.kind].label)

// a portal to another Pátio: the lobby id (a uuid) or the default Pátio; anything else is "not chosen yet"
export const DEFAULT_PATIO_TARGET = 'default'
const LOBBY_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const normalizePortalTarget = (raw: unknown) =>
  typeof raw !== 'string' ? undefined : raw === DEFAULT_PATIO_TARGET || LOBBY_ID.test(raw) ? raw : ''
// one portal on its own, leading to another Pátio (the palette's "Portal para outro Pátio")
export function createPatioPortal(cx: number, cy: number): LayoutElement {
  return createElement('portal', cx, cy, { portalPairId: '', portalTarget: '' })
}

export function createPortalPair(cx: number, cy: number): [LayoutElement, LayoutElement] {
  const a = createElement('portal', cx, cy), b = createElement('portal', cx + 240, cy)
  a.params.portalPairId = a.id; b.params.portalPairId = a.id
  return [a, b]
}

function shortcutPortals(existing: LayoutElement[] = []): LayoutElement[] {
  const used = new Set(existing.flatMap(el => el.params.portalPairId ? [el.id, el.params.portalPairId] : [el.id]))
  const reserveId = (base: string) => {
    let id = base
    for (let suffix = 2; used.has(id); suffix++) id = `${base}-${suffix}`
    used.add(id)
    return id
  }
  const d = ELEMENT_DEFS.portal
  const portal = (id: string, pairId: string, cx: number, label: string, region?: LayoutElement['region'], platform?: typeof FIRST_SCENE_PLATFORMS[number]) => normalizeElement({
    id, kind: 'portal', region, x: cx - d.w / 2, y: platform ? WORLD_GROUND_Y - platform.bottom - platform.h - d.h + 6 : WORLD_GROUND_Y - d.h + 6,
    params: { portalPairId: pairId, portalLabel: label, portalInstruction: 'always' },
  })!
  const temple = reserveId('shortcut-temple')
  const village = reserveId('shortcut-village')
  return [
    portal(temple, temple, TEMPLE_START_PLATFORM.x + TEMPLE_START_PLATFORM.w / 2, msg('Templo do Gongo'), undefined, TEMPLE_START_PLATFORM),
    portal(reserveId('shortcut-temple-return'), temple, 125, msg('Voltar ao início do Pátio'), 'temple'),
    portal(village, village, VILLAGE_START_PLATFORM.x + VILLAGE_START_PLATFORM.w / 2, msg('Vila dos Telhados'), undefined, VILLAGE_START_PLATFORM),
    portal(reserveId('shortcut-village-return'), village, 150, msg('Voltar ao início do Pátio'), 'village'),
  ]
}

// The entry portal: where she arrives from the globe or another Pátio (and leaves to the globe). It starts over the
// small platform at the far left of the first scene.
export const ENTRY_PORTAL_ID = 'entry-portal'
const ENTRY_PLATFORM = FIRST_SCENE_PLATFORMS[1]
export function entryPortalElement(): LayoutElement {
  const d = ELEMENT_DEFS.entry
  return normalizeElement({
    id: ENTRY_PORTAL_ID, kind: 'entry', x: ENTRY_PLATFORM.x + (ENTRY_PLATFORM.w - d.w) / 2,
    y: WORLD_GROUND_Y - ENTRY_PLATFORM.bottom - ENTRY_PLATFORM.h - d.h + 6,
  })!
}
// the entry portal in the world (elementsInWorld), or the default one when it lies past a narrower world's end
export function entryPortalIn(shown: LayoutElement[]): LayoutElement {
  return shown.find(e => e.kind === 'entry') ?? entryPortalElement()
}
// every portal she may be born at, in the world: the entry portal first, then the Portais de nascimento in the
// layout's order
export function spawnPortalsIn(shown: LayoutElement[]): LayoutElement[] {
  return [entryPortalIn(shown), ...shown.filter(e => e.kind === 'spawn')]
}
// a Pátio with nothing in it but the entry portal, with the game's default settings for a new one
// (data/pigchicken/default-patio.json: no Templo do Gongo nor Vila at the end until "Salvar no game" says otherwise)
export function emptyLayout(): PatioLayout {
  const settings = structuredClone(DEFAULT_PATIO_SETTINGS)
  return { v: LAYOUT_VERSION, elements: [entryPortalElement()], ...(Object.keys(settings).length ? { settings } : {}) }
}

// the Suporte de item's table (./racks.ts): its top board and legs, centered on the element and standing on its
// bottom. For the bonecos it is a platform like the others: a one-way floor on top, sides they climb.
export { RACK_TABLE }
export function rackTable(el: Pick<LayoutElement, 'x' | 'y' | 'w' | 'h'>) {
  return { x: el.x + el.w / 2 - RACK_TABLE.w / 2, y: el.y + el.h - RACK_TABLE.h, w: RACK_TABLE.w, h: RACK_TABLE.h }
}

// deleting a rack leaves its item where it stood, on its own (same id, so the game keeps the item already there)
export function looseFromRack(rack: LayoutElement): LayoutElement {
  const d = ELEMENT_DEFS.loose
  return normalizeElement({ ...rack, kind: 'loose', x: rack.x + rack.w / 2 - d.w / 2, y: rack.y + rack.h - d.h, w: d.w, h: d.h, params: { item: rack.params.item } })!
}

export function portalPartner(portal: LayoutElement, elements: LayoutElement[]) {
  if (portal.kind !== 'portal' || !portal.params.portalPairId) return null
  const peers = elements.filter(e => e.kind === 'portal' && e.params.portalPairId === portal.params.portalPairId)
  return peers.length === 2 ? peers.find(e => e.id !== portal.id) ?? null : null
}

export function duplicatePortalPair(portal: LayoutElement, elements: LayoutElement[], offset = { x: 32, y: -32 }) {
  const copy = (el: LayoutElement) => ({ ...structuredClone(el), id: newElementId('portal'), x: el.x + offset.x, y: el.y + offset.y, locked: false })
  // a portal on its own (to another Pátio): its copy is on its own too, to the same Pátio
  if (!portal.params.portalPairId && portal.params.portalTarget !== undefined) return [copy(portal)]
  const partner = portalPartner(portal, elements)
  if (!partner) return createPortalPair(portal.x + portal.w / 2 + offset.x, portal.y + portal.h / 2 + offset.y)
  const pair = [portal, partner].map(copy)
  pair.forEach(e => { e.params.portalPairId = pair[0].id })
  return pair
}

// ---------- the Templo do Gongo as elements ----------
// Where the temple's fixed drawing stood (until v12), from the scene's left edge L: the far hall and two trees in the
// haze, the main hall with two roofs, the right pavilion with its pyramid, the pine and the plum tree in front, the
// balustrade over the red wall (its floor is the old terrace), the Gongo do Templo, the jukebox, the Recomeçar stone
// and five racks by the entrance. Back to front, in the order the drawing had.
export const TEMPLE_ELEMENT_IDS = ['temple-far-pine', 'temple-far-blossom', 'temple-far-hall', 'temple-hall', 'temple-pavilion', 'temple-pine', 'temple-blossom', 'temple-wall', 'temple-gong', 'temple-jukebox', 'temple-reset', 'temple-rack-bat', 'temple-rack-pistol', 'temple-rack-smg', 'temple-rack-guitar', 'temple-rack-flute'] as const
export function templeElements(L: number): LayoutElement[] {
  const G = WORLD_GROUND_Y
  const el = (raw: Partial<LayoutElement> & Pick<LayoutElement, 'id' | 'kind' | 'x' | 'y'>) => normalizeElement({ ...raw, x: r1(raw.x), y: r1(raw.y) })!
  const tree = (id: string, kind: 'pine' | 'blossom', x: number, base: number, k: number, seed: number, far: boolean) => {
    const w = TREE_BOX.w * k, h = TREE_BOX.h * k
    return el({ id, kind, x: L + x - w / 2, y: base - h, w: r1(w), h: r1(h), layer: far ? 'back' : 'scene', opacity: far ? 0.6 : 1, params: { seed, flip: false } })
  }
  const hall = (id: string, x: number, y: number, w: number, h: number, building: Partial<BuildingParams>, layer: LayoutLayer = 'scene') =>
    el({ id, kind: 'building', x: L + x, y, w, h, layer, solid: !building.haze, params: { building: { ...defaultBuilding(), ...building } } })
  const fixed = (id: string, kind: ElementKind, cx: number, params: ElementParams = {}) => {
    const d = ELEMENT_DEFS[kind]
    return el({ id, kind, x: L + cx - d.w / 2, y: G - d.h, params })
  }
  return [
    tree('temple-far-pine', 'pine', 1230, 800, 0.95, 31337, true),
    tree('temple-far-blossom', 'blossom', 1560, 800, 0.9, 27183, true),
    hall('temple-far-hall', 1176, 422, 488, 381, { roof: 'hip', storeys: 2, columns: 5, doors: 4, lanterns: 0, plaque: false, haze: true }, 'back'),
    hall('temple-hall', 46, 352, 1228, 451, { roof: 'hip', storeys: 2, columns: 14, doors: 13, lanterns: 4, plaque: true }),
    hall('temple-pavilion', 1530, 408, 400, 395, { roof: 'pyramid', storeys: 2, columns: 5, doors: 4, lanterns: 2, plaque: false }),
    tree('temple-pine', 'pine', 110, 830, 0.95, 16180, false),
    tree('temple-blossom', 'blossom', 1890, 830, 0.8, 14142, false),
    el({ id: 'temple-wall', kind: 'balustrade', x: L, y: 800, w: SCENE_W, h: G - 800, params: { balustrade: { courtyard: true } } }),
    fixed('temple-gong', 'gong', TEMPLE_SPOTS.gong, { gong: { ...defaultGong(), temple: true } }),
    fixed('temple-jukebox', 'jukebox', TEMPLE_SPOTS.jukebox),
    fixed('temple-reset', 'resetstone', TEMPLE_SPOTS.reset),
    ...(['bat', 'pistol', 'smg', 'guitar', 'flute'] as ItemId[]).map((item, i) => fixed(`temple-rack-${item}`, 'rack', 60 + i * 90, { item, respawnDelay: rackRespawnDelay(item) })),
  ]
}

// ---------- the default layout: the Pátio as the code always drew it ----------

// the Pátio's seeded trees (the same ones on the server, in the browser and for every player): 3 or 4 per scene,
// each a random variation (size, side it faces, seed of its shape)
export type TreeSeed = { kind: 'pine' | 'blossom'; x: number; h: number; flip: boolean; seed: number; delay: number }
export const TREE_BOX = { w: 420, h: 480 }
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
export function defaultTrees(screens: number): TreeSeed[] {
  const out: TreeSeed[] = []
  const between = (r: () => number, a: number, b: number) => r1(a + r() * (b - a))
  for (let s = 0; s < screens; s++) {
    const r = rng(9173 + s * 7919)
    const count = 3 + Math.floor(r() * 2)
    for (let i = 0; i < count; i++) {
      // spread over the scene; the first scene keeps its start clear for the portal
      const lo = s === 0 ? 320 : 60
      const slot = (SCENE_W - lo - 60) / count
      const x = s * SCENE_W + lo + slot * (i + between(r, 0.15, 0.85))
      out.push({ kind: r() < 0.62 ? 'pine' : 'blossom', x, h: between(r, 0.62, 1), flip: r() < 0.5, seed: Math.floor(r() * 2 ** 31), delay: r() * 7 })
    }
  }
  return out
}

// the consumables' racks: on the floor of the second scene, between the horde buttons and the dummies
// the Hangdrum's rack: at the right end of the instruments' long shelf (first scene), after the Harpa de Lira
const SHELF = SCENE_PLATFORMS[0][0]
function hangdrumRack(): LayoutElement {
  const d = ELEMENT_DEFS.rack, x = SHELF.x + SHELF.w - d.w - 4
  return { id: 'rack-hangdrum', kind: 'rack', x: r1(x), y: r1(SHELF_TOP - d.h), w: d.w, h: d.h, rot: 0, layer: d.layer, locked: false, solid: d.solid, shots: d.shots, notes: false, hidden: false, opacity: 1, params: { item: 'hangdrum', respawnDelay: rackRespawnDelay('hangdrum') } }
}
// the Gaiola básica's rack: on the floor of the first scene, before the weapons (nobody starts with a cage)
function cageRack(): LayoutElement {
  const d = ELEMENT_DEFS.rack, cx = SCENE_W * 0.0875
  return { id: 'rack-cage', kind: 'rack', x: r1(cx - d.w / 2), y: r1(WORLD_GROUND_Y - d.h), w: d.w, h: d.h, rot: 0, layer: d.layer, locked: false, solid: d.solid, shots: d.shots, notes: false, hidden: false, opacity: 1, params: { item: 'cage', respawnDelay: rackRespawnDelay('cage') } }
}
// the Harpa (lib/pigchicken/fixed-instruments.ts) on its floating island: over the middle of the first scene,
// between the two high platforms of the portals and a little under them (a step down from either one, a jump up
// from the instruments' shelf); a flat top with lower rims and a rocky belly, like the islands of "Vales e ilhas
// no céu". Low enough for the whole Harpa to show from the floor on a desktop screen (some 840 px over the floor
// under the header), and its belly high enough to walk under it on the shelf
export const HARP_ISLAND = { cx: FIRST_SCENE_PLATFORMS[2].x + FIRST_SCENE_PLATFORMS[2].w + (FIRST_SCENE_PLATFORMS[3].x - FIRST_SCENE_PLATFORMS[2].x - FIRST_SCENE_PLATFORMS[2].w) / 2, top: WORLD_GROUND_Y - 560, w: 380, t: 70 }
// where v9 had it (the same island, 800 over the floor and 120 thick)
const HARP_ISLAND_V9 = { ...HARP_ISLAND, top: WORLD_GROUND_Y - 800, t: 120 }
function harpIsland(at = HARP_ISLAND): LayoutElement[] {
  const { cx, top: y, w, t } = at, l = cx - w / 2, r = cx + w / 2
  const { points, ...box } = fitSurface([
    [l, y + 16], [l + w * 0.07, y], [r - w * 0.07, y], [r, y + 16],
    [r - w * 0.06, y + t * 0.45], [cx + w * 0.22, y + t * 0.8], [cx + w * 0.05, y + t], [cx - w * 0.2, y + t * 0.85], [l + w * 0.1, y + t * 0.5],
  ], 40, 24)
  return [
    normalizeElement({ id: 'harp-island', kind: 'ground', ...box, hard: true, params: { surface: { style: 'meadow', points } } })!,
    normalizeElement({ id: 'harp', kind: 'pedalharp', x: cx + 30 - HARP_BOX.w / 2, y: y - HARP_BOX.h })!,
  ]
}
function consumableRacks(): LayoutElement[] {
  const d = ELEMENT_DEFS.rack
  return CONSUMABLE_IDS.map((id, i) => {
    const cx = SCENE_W * (1.45 + i * 0.08)
    return { id: `rack-${id}`, kind: 'rack' as ElementKind, x: r1(cx - d.w / 2), y: r1(WORLD_GROUND_Y - d.h), w: d.w, h: d.h, rot: 0, layer: d.layer, locked: false, solid: d.solid, shots: d.shots, notes: false, hidden: false, opacity: 1, params: { item: id, respawnDelay: rackRespawnDelay(id) } }
  })
}

// the Vila's rocky slope (the old fixed "Chão da Vila"), from a saved ridge or the default one
function villageGroundElement(ridge?: ReturnType<typeof normalizeVillageRidge>): LayoutElement {
  const { surface, ...box } = villageGround(ridge)
  return normalizeElement({ id: VILLAGE_GROUND_ID, kind: 'ground', region: 'village', ...box, hard: true, params: { surface } })!
}

function villageHouses(): LayoutElement[] {
  return VILLAGE_HOUSES.map(([x, bottom, w, h, palette, roof, floors], i) => normalizeElement({
    id: `village-house-${i}`, kind: 'house', region: 'village', x, y: bottom - h, w, h,
    params: { house: {
      ...housePreset('cliff', 4537 + i * 71791), ...VILLAGE_COLORS[palette], roof, floors,
      pitch: 17 + i % 5 * 3, wear: 35 + i % 4 * 8, texture: i % 4 === 0 ? 'boards' : 'auto',
      windows: i % 7 === 0 ? 3 : 2, door: i >= 8, doorPosition: i % 2 ? 'left' : 'right',
    } },
  })!)
}

export function defaultLayout(trees: TreeSeed[] = defaultTrees(LAYOUT_MAX_SCREENS)): PatioLayout {
  const out: LayoutElement[] = []
  const G = WORLD_GROUND_Y
  const base = (kind: ElementKind, id: string, x: number, y: number, w: number, h: number, params: ElementParams = {}): LayoutElement => {
    const d = ELEMENT_DEFS[kind]
    if (kind === 'rack') params = { ...params, respawnDelay: rackRespawnDelay(params.item ?? 'pistol', params.respawnDelay) }
    return { id, kind, x: r1(x), y: r1(y), w: r1(w), h: r1(h), rot: 0, layer: d.layer, locked: false, solid: d.solid, shots: d.shots, notes: false, hidden: false, opacity: 1, params }
  }
  for (let s = 0; s < LAYOUT_MAX_SCREENS; s++) {
    SCENE_PLATFORMS[s % SCENE_PLATFORMS.length].forEach((p, i) => {
      // the tall narrow ones are pillars (walls); the rest, platforms. Same boxes, same ids as before.
      const kind: ElementKind = p.h > p.w ? 'pillar' : 'platform'
      out.push(base(kind, `pq${s}-${i}`, s * SCENE_W + p.x, G - p.bottom - p.h, p.w, p.h))
    })
  }
  trees.forEach((t, i) => {
    const w = r1(TREE_BOX.w * t.h), h = r1(TREE_BOX.h * t.h)
    out.push(base(t.kind, `tree-${i}`, t.x - w / 2, G + 6 - h, w, h, { seed: t.seed, flip: t.flip }))
  })
  // the weapons' racks on the floor of the first scene, the instruments on the long shelf above them
  const rack = ELEMENT_DEFS.rack
  WEAPON_IDS.forEach((id, i) => { const cx = SCENE_W * (0.14 + i * 0.105); out.push(base('rack', `rack-${id}`, cx - rack.w / 2, G - rack.h, rack.w, rack.h, { item: id })) })
  INSTRUMENT_IDS.filter(id => id !== 'hangdrum' && id !== 'tripleflute' && id !== 'marimbula' && id !== 'horn' && id !== 'balalaika' && !(['iberian', 'elgar', 'cimbasso', 'trombone', 'basstrombone', 'vuvuzela', 'bassoon', 'oboe', 'clarinet', 'harmonica', 'didgeridoo', 'harpejji', 'handsynth', 'ebass'] as ItemId[]).includes(id)).forEach((id, i) => { const cx = SCENE_W * (0.14 + i * 0.105); out.push(base('rack', `rack-${id}`, cx - rack.w / 2, SHELF_TOP - rack.h, rack.w, rack.h, { item: id })) })
  out.push(hangdrumRack(), ...consumableRacks(), cageRack(), ...harpIsland())
  // the horde buttons on the second scene
  HORDE_BUTTONS.forEach((id, i) => { const cx = SCENE_W * (1.06 + i * 0.09); out.push(base('button', `btn-${id}`, cx - 20, G - 46 - 40, 40, 40, { action: id })) })
  // the training dummies, each with its own tip
  ;[1.7, 2.0, 2.4, 2.8, 3.2].forEach((f, i) => { const d = ELEMENT_DEFS.dummy; out.push(base('dummy', `dummy-${i}`, SCENE_W * f - d.w / 2, G - d.h, d.w, d.h, { message: dummyTip(i), maxHp: DUMMY_DEFAULTS.maxHp })) })
  // the code's Pátio is all of its 8 screens wide, the Templo and the Vila after them (at their world x, like the rest)
  const elements = [villageGroundElement(), ...out, ...villageHouses(), ...shortcutPortals(), entryPortalElement()]
  detachRegions(elements, LAYOUT_MAX_SCREENS, false)
  elements.splice(1, 0, ...templeElements(templeScene(LAYOUT_MAX_SCREENS) * SCENE_W))
  return { v: LAYOUT_VERSION, elements, settings: { screens: LAYOUT_MAX_SCREENS } }
}

// ---------- cleaning what comes from storage, the database or another player ----------

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
export function normalizeElement(raw: unknown): LayoutElement | null {
  if (!raw || typeof raw !== 'object') return null
  const e = raw as Record<string, unknown>
  // the Texto was an element of its own before it became a Quadro de lousa with Exibir quadro off
  const bareText = e.kind === 'text'
  const kind = (bareText ? 'chalkboard' : e.kind) as ElementKind
  if (!ELEMENT_KINDS.includes(kind)) return null
  const d = ELEMENT_DEFS[kind]
  const id = typeof e.id === 'string' && e.id.length > 0 && e.id.length <= 64 ? e.id : newElementId(kind)
  // (a Jogo musical is as big as the game it is)
  const own = kind === 'lesson' ? lessonSize(normalizeLesson((e.params as ElementParams | undefined)?.lesson)) : fixedSize(kind) ? d : null
  const w = own ? own.w : r1(clamp(num(e.w, d.w), d.minW, 20000))
  const h = own ? own.h : r1(clamp(num(e.h, d.h), d.minH, 6000))
  const rot = d.rotatable ? ((Math.round(num(e.rot, 0)) % 360 + 360) % 360) : 0
  const layer = d.entity || inPlane(kind) ? d.layer : LAYERS.includes(e.layer as LayoutLayer) ? (e.layer as LayoutLayer) : d.layer
  const p = (e.params && typeof e.params === 'object' ? e.params : {}) as Record<string, unknown>
  const params: ElementParams = {}
  if (kind === 'dummy') {
    params.message = String(p.message ?? '').trim().slice(0, 280)
    params.maxHp = Math.round(clamp(num(p.maxHp, DUMMY_DEFAULTS.maxHp), DUMMY_HP_RANGE.min, DUMMY_HP_RANGE.max))
  } else if (kind === 'loose') {
    params.item = PLACED_ITEM_IDS.includes(p.item as ItemId) ? (p.item as ItemId) : WEAPON_IDS[0]
    if (isPiks(params.item)) params.piks = Math.max(1, cleanPiks(p.piks, PIKS_REWARD.loose))
    if (isCage(params.item) && typeof p.cageSouls === 'number' && Number.isFinite(p.cageSouls)) params.cageSouls = Math.round(clamp(p.cageSouls, 1, CAGE_SOULS_MAX))
  } else if (kind === 'rack') {
    params.item = PLACED_ITEM_IDS.includes(p.item as ItemId) ? (p.item as ItemId) : WEAPON_IDS[0]
    if (isPiks(params.item)) params.piks = Math.max(1, cleanPiks(p.piks, PIKS_REWARD.loose))
    params.respawnDelay = rackRespawnDelay(params.item, typeof p.respawnDelay === 'number' ? p.respawnDelay : undefined)
    const refill = rackRefillLimit(p.refillLimit)
    if (refill !== undefined) params.refillLimit = refill
    if (p.showTable === true) params.showTable = true
    if (p.hideName === true) params.hideName = true
    if (isCage(params.item) && typeof p.cageSouls === 'number' && Number.isFinite(p.cageSouls)) params.cageSouls = Math.round(clamp(p.cageSouls, 1, CAGE_SOULS_MAX))
  } else if (kind === 'button') {
    params.action = HORDE_BUTTONS.includes(p.action as HordeButton) ? (p.action as HordeButton) : 'aliens'
    const limit = pressLimitParam(p.pressLimit), every = pressWindowParam(p.pressWindow), gap = pressGapParam(p.pressGap)
    if (limit !== undefined) params.pressLimit = limit
    if (every !== undefined) params.pressWindow = every
    if (gap !== undefined) params.pressGap = gap
    if (p.hordeSwitch === true && isSpawnButton(params.action)) params.hordeSwitch = true
    const count = switchCountParam(p.autoCount), autoEvery = switchEveryParam(p.autoEvery), max = switchMaxParam(p.autoMax)
    if (count !== undefined) params.autoCount = count
    if (autoEvery !== undefined) params.autoEvery = autoEvery
    if (max !== undefined) params.autoMax = max
    Object.assign(params, needParams(p))
    if (params.action === 'aliens') {
      const ah = cleanAlienHorde(p.alienHorde)
      if (ah) params.alienHorde = ah
    }
  } else if (kind === 'dome') {
    params.dome = normalizeDome(p.dome)
  } else if (kind === 'court') {
    params.court = normalizeCourt(p.court)
  } else if (kind === 'coop') {
    params.coop = normalizeCoop(p.coop)
  } else if (kind === 'farmprop') {
    params.farmProp = normalizeFarmProp(p.farmProp)
  } else if (kind === 'house') {
    params.house = normalizeHouse(p.house)
  } else if (kind === 'building') {
    params.building = normalizeBuilding(p.building)
  } else if (kind === 'factory') {
    params.factory = normalizeFactory(p.factory)
  } else if (kind === 'fretboard') {
    params.fretboard = normalizeFretboard(p.fretboard)
  } else if (kind === 'lesson') {
    params.lesson = normalizeLesson(p.lesson)
  } else if (kind === 'opera') {
    params.opera = normalizeOpera(p.opera)
  } else if (kind === 'windmill') {
    params.windmill = normalizeWindmill(p.windmill)
  } else if (kind === 'windvane') {
    params.windvane = normalizeWindVane(p.windvane)
  } else if (kind === 'lighthouse') {
    params.lighthouse = normalizeLighthouse(p.lighthouse)
  } else if (kind === 'streetlamp') {
    params.streetlamp = normalizeStreetLamp(p.streetlamp)
  } else if (kind === 'balustrade') {
    params.balustrade = normalizeBalustrade(p.balustrade)
  } else if (kind === 'tree') {
    params.tree = normalizeTree(p.tree)
  } else if (kind === 'trampoline') {
    params.trampoline = normalizeTrampoline(p.trampoline)
  } else if (kind === 'portal') {
    params.portalPairId = typeof p.portalPairId === 'string' ? p.portalPairId.slice(0, 64) : ''
    params.portalLabel = String(p.portalLabel ?? msg('Entrar no portal?')).slice(0, 100)
    params.portalInstruction = p.portalInstruction === 'always' ? 'always' : 'hover'
    const look = storedPortalLook(p.portalLook)
    if (look) params.portalLook = look
    const target = normalizePortalTarget(p.portalTarget)
    if (target !== undefined) {
      params.portalTarget = target
      if (target && typeof p.portalTargetName === 'string' && p.portalTargetName.trim()) params.portalTargetName = p.portalTargetName.slice(0, 60)
    }
  } else if (kind === 'entry' || kind === 'spawn') {
    if (typeof p.spawnChance === 'number' && Number.isFinite(p.spawnChance)) params.spawnChance = Math.round(clamp(p.spawnChance, 0, 100))
    if (typeof p.freeBlock === 'boolean') params.freeBlock = p.freeBlock
    const look = storedPortalLook(p.portalLook)
    if (look) params.portalLook = look
    if (kind === 'spawn' && isMatchTeam(p.team)) params.team = p.team
  } else if (kind === 'pine' || kind === 'blossom') {
    params.seed = Math.floor(clamp(num(p.seed, 1), 0, 2 ** 31))
    params.flip = !!p.flip
  } else if (kind === 'zone') {
    params.zone = normalizeSoundZone(p.zone)
  } else if (kind === 'lanes') {
    params.lanes = normalizeLanes(p.lanes)
  } else if (isSurfaceElement(kind)) {
    params.surface = normalizeSurface(kind, p.surface)
  } else if (isPowerElement(kind)) {
    params.power = normalizePower(kind, p.power)
  } else if (kind === 'gong') {
    params.gong = normalizeGong(p.gong)
  } else if (kind === 'jukebox' || kind === 'vitrola') {
    params.player = normalizePlayer(p.player)
  } else if (kind === 'chalkboard') {
    params.chalkboard = normalizeChalkboard(p.chalkboard, !bareText)
  } else if (kind === 'chest') {
    params.chest = normalizeChest(p.chest)
    Object.assign(params, needParams(p))
  } else if (kind === 'mineactivator') {
    params.mineActivator = normalizeMineActivator(p.mineActivator)
  } else if (kind === 'chesstable') {
    params.chessTable = normalizeChessTable(p.chessTable)
  } else if (kind === 'goldbird') {
    params.goldBird = normalizeGoldBird(p.goldBird)
  } else if (kind === 'matrixpill') {
    params.matrixPill = normalizeMatrixPill(p.matrixPill)
  } else if (kind === 'npc') {
    params.npc = normalizeNpc(p.npc)
  } else if (kind === 'tractor') {
    params.tractor = normalizeTractor(p.tractor)
  } else if (kind === 'swing') {
    params.swing = normalizeSwing(p.swing)
  } else if (kind === 'seesaw') {
    params.seesaw = normalizeSeesaw(p.seesaw)
  } else if (kind === 'slide') {
    params.slide = normalizeSlide(p.slide)
  } else if (kind === 'monkeybars') {
    params.monkeybars = normalizeMonkeyBars(p.monkeybars)
  } else if (kind === 'starflyer') {
    params.starflyer = normalizeStarFlyer(p.starflyer)
  } else if (kind === 'ferriswheel') {
    params.ferriswheel = normalizeFerris(p.ferriswheel)
  } else if (kind === 'rollercoaster') {
    params.rollercoaster = normalizeCoaster(p.rollercoaster)
  } else if (kind === 'firework') {
    params.firework = normalizeFireworkLauncher(p.firework)
  } else if (kind === 'matchmanager') {
    params.match = normalizeMatchRules(p.match)
  } else if (kind === 'matchbutton') {
    params.matchAction = normalizeMatchAction(p.matchAction)
  } else if (kind === 'teamsign') {
    params.team = isMatchTeam(p.team) ? p.team : 0
  } else if (kind === 'soulnest') {
    params.team = normalizeElementTeam(p.team, 0)
  } else if (kind === 'miracao') {
    params.piks = cleanPiks(p.piks, PIKS_REWARD.entity)
    params.weather = p.weather === 'none' || isWeatherEvent(p.weather) ? p.weather : BOSS_WEATHER
    params.fireworks = normalizeFireworkConfig(p.fireworks, FIREWORK_PRESETS.boss())
  } else if (isFixedKind(kind)) {
    params.flip = !!p.flip
  }
  const music = isMusicElement(kind)
  // in a depth of its own it is only scenery: no collisions of any kind
  const backdrop = canHaveDepth(kind) && isBackdropLayer(e.backdrop) ? e.backdrop : undefined
  const depth = backdrop ? BACKDROP_DEPTH[backdrop] : canHaveDepth(kind) ? normalizeDepth(e.depth) : 0
  const flat = d.entity || music || depth > 0 || inPlane(kind)
  const rebate = flat ? undefined : normalizeSurfaceRebate(e.rebate)
  const region = depth === 0 && (e.region === 'temple' || e.region === 'village') ? e.region : undefined
  const x = region
    ? clamp(r1(num(e.x, 0)), -w / 2, SCENE_W - w / 2 - 0.1)
    : r1(clamp(num(e.x, 0), ELEMENT_X_MIN, ELEMENT_X_MAX))
  return {
    id, kind, ...(region ? { region } : {}),
    x, y: r1(clamp(num(e.y, 0), PATIO_LOWEST_TOP, ELEMENT_Y_MAX)),
    w, h, rot, layer, locked: !!e.locked,
    solid: depth > 0 ? false : kind === 'house' || kind === 'trampoline' ? true : kind === 'tree' || inPlane(kind) || d.entity || music ? false : typeof e.solid === 'boolean' ? e.solid : d.solid,
    shots: flat ? false : typeof e.shots === 'boolean' ? e.shots : d.shots,
    notes: flat ? false : !!e.notes,
    ...(rebate ? { rebate } : {}),
    ...(!inPlane(kind) && !d.entity && !music && typeof e.occludesColliders === 'boolean' ? { occludesColliders: e.occludesColliders } : {}),
    // kept when on, and always on grounds and walls (where it starts on)
    ...(depth > 0 ? { depth } : {}),
    ...(backdrop ? { backdrop } : {}),
    ...(HARD_KINDS.includes(kind) && (isSurfaceElement(kind) || e.hard === true) ? { hard: typeof e.hard === 'boolean' ? e.hard : isSurfaceElement(kind) } : {}),
    hidden: kind === 'zone' ? true : d.entity ? false : !!e.hidden,
    opacity: r1(clamp(num(e.opacity, 1), 0.1, 1) * 100) / 100,
    ...(e.gravity === true && depth === 0 ? { gravity: true } : {}),
    params,
  }
}

/** The layout as a Pátio keeps it: Camadas and Grade de blocos only with what differs from the game's default
 *  (compactPatioSettings), so the rest follows the default the next time it is read. */
export function compactLayout(layout: PatioLayout): PatioLayout {
  const settings = compactPatioSettings(layout.settings)
  return settings === layout.settings ? layout : { ...layout, ...(settings ? { settings } : {}) }
}

export function normalizeLayout(raw: unknown, isDefault = false): PatioLayout | null {
  if (!raw || typeof raw !== 'object') return null
  const list = (raw as { elements?: unknown }).elements
  if (!Array.isArray(list)) return null
  const v = (raw as { v?: unknown }).v
  const hasStoredShortcuts = typeof v === 'number' && v >= 4
  const seen = new Set<string>()
  const elements: LayoutElement[] = []
  for (const item of list.slice(0, hasStoredShortcuts ? LAYOUT_MAX_ELEMENTS : LEGACY_MAX_ELEMENTS)) {
    const el = normalizeElement(item)
    if (!el) continue
    // one entry portal per Pátio: the first one stands
    if (el.kind === 'entry' && elements.some(e => e.kind === 'entry')) continue
    if (seen.has(el.id)) el.id = newElementId(el.kind)
    seen.add(el.id)
    elements.push(el)
  }
  // saved before the consumables existed (v1): their racks join it once, unless one already holds that item
  if (!(typeof v === 'number' && v >= 2)) {
    consumableRacks().forEach(r => {
      if (elements.length >= LEGACY_MAX_ELEMENTS || elements.some(e => e.kind === 'rack' && e.params.item === r.params.item)) return
      if (seen.has(r.id)) r.id = newElementId('rack')
      seen.add(r.id); elements.push(r)
    })
  }
  if (isDefault && !(typeof v === 'number' && v >= 3)) {
    for (const house of villageHouses()) {
      if (elements.length >= LEGACY_MAX_ELEMENTS) break
      if (!seen.has(house.id)) elements.push(house)
    }
  }
  if (!hasStoredShortcuts) elements.push(...shortcutPortals(elements))
  // Move only untouched default entrances from their old ground positions. Custom default-layout edits and
  // every personal Patio keep their saved portal locations.
  if (isDefault && typeof v === 'number' && v < 6) {
    const portalSize = ELEMENT_DEFS.portal
    const destinations = new Map([
      ['shortcut-temple', { oldX: 395 - portalSize.w / 2, newX: TEMPLE_START_PLATFORM.x + (TEMPLE_START_PLATFORM.w - portalSize.w) / 2, y: WORLD_GROUND_Y - TEMPLE_START_PLATFORM.bottom - TEMPLE_START_PLATFORM.h - portalSize.h + 6 }],
      ['shortcut-village', { oldX: 620 - portalSize.w / 2, newX: VILLAGE_START_PLATFORM.x + (VILLAGE_START_PLATFORM.w - portalSize.w) / 2, y: WORLD_GROUND_Y - VILLAGE_START_PLATFORM.bottom - VILLAGE_START_PLATFORM.h - portalSize.h + 6 }],
    ])
    for (const el of elements) {
      const target = destinations.get(el.id)
      if (el.kind === 'portal' && target && el.x === target.oldX && el.y === WORLD_GROUND_Y - portalSize.h + 6 && !el.region) {
        el.x = target.newX
        el.y = target.y
      }
    }
  }
  // the default Pátio saved before the Hangdrum (v7): its rack joins once, unless one already holds it
  if (isDefault && !(typeof v === 'number' && v >= 7) && !elements.some(e => e.kind === 'rack' && e.params.item === 'hangdrum') && elements.length < LAYOUT_MAX_ELEMENTS) {
    const rack = hangdrumRack()
    if (seen.has(rack.id)) rack.id = newElementId('rack')
    seen.add(rack.id); elements.push(rack)
  }
  // the default Pátio saved before the Gaiolas (v8): the Gaiola básica's rack joins once, unless a rack already holds one
  if (isDefault && !(typeof v === 'number' && v >= 8) && !elements.some(e => e.kind === 'rack' && e.params.item === 'cage') && elements.length < LAYOUT_MAX_ELEMENTS) {
    const rack = cageRack()
    if (seen.has(rack.id)) rack.id = newElementId('rack')
    seen.add(rack.id); elements.push(rack)
  }
  // the default Pátio saved before the Harpa (v9): its island and the Harpa on it join once, unless it already has one
  if (isDefault && !(typeof v === 'number' && v >= 9) && !elements.some(e => e.kind === 'pedalharp') && elements.length + 2 <= LAYOUT_MAX_ELEMENTS) {
    for (const el of harpIsland()) {
      if (seen.has(el.id)) el.id = newElementId(el.kind)
      seen.add(el.id); elements.push(el)
    }
  }
  // the default Pátio saved with the island where v9 had it: untouched, the island and its Harpa come down
  if (isDefault && v === 9) {
    const [was, wasHarp] = harpIsland(HARP_ISLAND_V9), [now, nowHarp] = harpIsland()
    const same = (a: LayoutElement | undefined, b: LayoutElement) => !!a && a.kind === b.kind && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h
    const island = elements.find(e => e.id === was.id), harp = elements.find(e => e.id === wasHarp.id)
    if (same(island, was) && same(harp, wasHarp)) {
      elements[elements.indexOf(island!)] = now
      elements[elements.indexOf(harp!)] = { ...harp!, y: nowHarp.y }
    }
  }
  // saved before v5: the Vila's fixed ground (with its edited ridge, `terrain`) becomes the first element, so it is
  // drawn and collides behind everything else in its layer, as before
  if (!(typeof v === 'number' && v >= 5)) {
    const ground = villageGroundElement(normalizeVillageRidge((raw as { terrain?: unknown }).terrain))
    if (seen.has(ground.id)) ground.id = newElementId('ground')
    elements.unshift(ground)
  }
  // saved before the entry portal was an element (or without it): it joins where it always stood
  if (!elements.some(e => e.kind === 'entry')) {
    const entry = entryPortalElement()
    if (seen.has(entry.id)) entry.id = newElementId('entry')
    elements.push(entry)
  }
  let settings = normalizePatioSettings((raw as { settings?: unknown }).settings)
  // saved before v11 (or anything still scene-local): every element gets the world x it had at the width it was shown
  if (!(typeof v === 'number' && v >= 11) || elements.some(e => e.region)) {
    const screens = settings?.screens ?? legacyScreens()
    if (detachRegions(elements, screens, !(typeof v === 'number' && v >= 11)) && settings?.screens === undefined) settings = { ...settings, screens }
  }
  // saved before v12 with the Templo do Gongo on: its elements join where its fixed drawing stood (the Templo's scene
  // at the width it was shown), behind everything else, so the Pátio looks and plays as before
  if (!(typeof v === 'number' && v >= 12) && settings?.temple !== false && elements.length + TEMPLE_ELEMENTS <= LAYOUT_MAX_ELEMENTS) {
    const screens = settings?.screens ?? legacyScreens()
    const temple = templeElements(templeScene(screens) * SCENE_W)
    for (const el of temple) { if (seen.has(el.id)) el.id = newElementId(el.kind); seen.add(el.id) }
    elements.splice(elements[0]?.id === VILLAGE_GROUND_ID ? 1 : 0, 0, ...temple)
    if (settings?.screens === undefined) settings = { ...settings, screens }
  }
  const ghosts = normalizeGhostCatalog((raw as { ghosts?: unknown }).ghosts)
  for (const el of elements) {
    const board = el.params.chalkboard
    if (board?.demo && !resolveGhost(ghosts, board.demo)) board.demo = ''
  }
  return { v: LAYOUT_VERSION, elements, ...(settings ? { settings } : {}), ...(ghosts ? { ghosts } : {}) }
}

// ---------- geometry: the turned box, its bounds and the floor of a sloped one ----------

export function elementCorners(el: Pick<LayoutElement, 'x' | 'y' | 'w' | 'h' | 'rot'>): [number, number][] {
  const cx = el.x + el.w / 2, cy = el.y + el.h / 2
  const a = (el.rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
  return ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([sx, sy]) => {
    const dx = (sx * el.w) / 2, dy = (sy * el.h) / 2
    return [cx + dx * c - dy * s, cy + dx * s + dy * c]
  })
}

// a point of the element's own box (world units from its top-left, before turning) where the turned element has it
export function turnedWorldPoint(el: Pick<LayoutElement, 'x' | 'y' | 'w' | 'h' | 'rot'>, px: number, py: number): [number, number] {
  if (!el.rot) return [el.x + px, el.y + py]
  const a = (el.rot * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), dx = px - el.w / 2, dy = py - el.h / 2
  return [el.x + el.w / 2 + dx * c - dy * s, el.y + el.h / 2 + dx * s + dy * c]
}

// floor lines in the element's own box turned with it, as the engine reads them: relative to the top-left of the
// box around the turned element (`elementBounds`)
export function turnedLines(el: Pick<LayoutElement, 'x' | 'y' | 'w' | 'h' | 'rot'>, lines: readonly (readonly (readonly [number, number])[])[]): string {
  const b = elementBounds(el)
  return lines.map(line => line.map(([x, y]) => {
    const [wx, wy] = turnedWorldPoint(el, x, y)
    return `${(wx - b.x).toFixed(2)},${(wy - b.y).toFixed(2)}`
  }).join(' ')).join('|')
}

// the box around the turned element (world units)
export function elementBounds(el: Pick<LayoutElement, 'x' | 'y' | 'w' | 'h' | 'rot'>) {
  if (el.rot % 180 === 0) return { x: el.x, y: el.y, w: el.w, h: el.h }
  if (el.rot % 180 === 90) return { x: el.x + el.w / 2 - el.h / 2, y: el.y + el.h / 2 - el.w / 2, w: el.h, h: el.w }
  const pts = elementCorners(el)
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1])
  const x = Math.min(...xs), y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}

export const layoutCollisionDepth = (el: LayoutElement, index: number) =>
  1 + LAYERS.indexOf(el.layer) * (LAYOUT_MAX_ELEMENTS + 1) + index
export const occludesColliders = (el: LayoutElement) =>
  !ELEMENT_DEFS[el.kind].entity && !isMusicElement(el.kind) && (el.occludesColliders ?? (el.kind === 'house'))

// a shaped element's outline (Chão, Parede) in world units, else null
export const elementOutline = (el: LayoutElement) => isSurfaceElement(el.kind) && el.params.surface ? surfacePolygon(el, el.params.surface) : null

export function layoutCollisionMasks(elements: LayoutElement[]): CollisionMask[] {
  const masks: CollisionMask[] = []
  elements.forEach((el, index) => {
    if (!occludesColliders(el) || el.hidden || el.opacity < 1 || el.layer === 'frontGhost' || el.depth) return
    const polygon = el.params.house
      ? houseWallPolygon(el.params.house).map(([x, y]) => turnedWorldPoint(el, x * el.w / 100, y * el.h / 100))
      : elementOutline(el) ?? elementCorners(el)
    masks.push({ depth: layoutCollisionDepth(el, index), polygon })
  })
  return masks
}

// a sloped element (turned 45°, 135°…) is a ramp: its upper edges are one-way floors. The points are relative
// to its bounds' top-left, in the format the chicken's engine reads (`data-chicken-line`). Straight ones: null.
export function elementFloorLine(el: Pick<LayoutElement, 'x' | 'y' | 'w' | 'h' | 'rot'>): string | null {
  if (el.rot % 90 === 0) return null
  const b = elementBounds(el)
  const pts = elementCorners(el)
  // the upper chain: from the leftmost corner over the highest one to the rightmost
  const left = pts.reduce((a, p) => (p[0] < a[0] ? p : a)), right = pts.reduce((a, p) => (p[0] > a[0] ? p : a)), top = pts.reduce((a, p) => (p[1] < a[1] ? p : a))
  return [left, top, right].map(p => `${r1(p[0] - b.x)},${r1(p[1] - b.y)}`).join(' ')
}

// Every element has its own world x: none follows the Templo or the Vila when the Pátio's width changes. A narrower
// world hides (but keeps) what is past its end, the Templo's and the Vila's scenes included, and shows it again where it
// was when the world is made wider.
export const worldEnd = (screens: number) => worldScenes(screens) * SCENE_W
export function elementsInWorld(layout: PatioLayout, screens: number) {
  const end = worldEnd(screens)
  return layout.elements.filter(el => el.depth || el.x + el.w / 2 < end)
}

// where an element moved or put in the editor is kept: its world x, its centre inside the world
const rightmostElementX = (el: LayoutElement, screens: number) => worldEnd(screens) - 0.1 - el.w / 2
export function storeElementPosition(el: LayoutElement, screens: number): LayoutElement {
  const { region: _r, ...rest } = el
  if (el.depth) return rest
  return { ...rest, x: Math.min(el.x, rightmostElementX(el, screens)) }
}

export function moveLayoutElements(elements: LayoutElement[], origins: ReadonlyMap<string, Pick<LayoutElement, 'x' | 'y'>>, offset: { x: number; y: number }, screens: number): LayoutElement[] {
  let minX = -Infinity, maxX = Infinity, minY = -Infinity, maxY = Infinity
  for (const el of elements) {
    const origin = origins.get(el.id)
    if (!origin || el.locked) continue
    const right = el.depth ? ELEMENT_X_MAX : Math.min(ELEMENT_X_MAX, rightmostElementX(el, screens))
    minX = Math.max(minX, ELEMENT_X_MIN - origin.x)
    maxX = Math.min(maxX, r1(right) - origin.x)
    minY = Math.max(minY, PATIO_LOWEST_TOP - origin.y)
    maxY = Math.min(maxY, ELEMENT_Y_MAX - origin.y)
  }
  // Stop the whole selection at the first limit so nothing slides closer to its neighbours.
  const dx = r1(clamp(offset.x, minX, maxX)), dy = r1(clamp(offset.y, minY, maxY))
  return elements.map(el => {
    const origin = origins.get(el.id)
    if (!origin || el.locked) return el
    const { region: _region, ...rest } = el
    return { ...rest, x: r1(origin.x + dx), y: r1(origin.y + dy) }
  })
}

// ---------- v11: the Templo's and the Vila's elements leave their scenes ----------
// Before v11 an element put in the Templo or the Vila kept an x local to that scene (`region`) and followed it when the
// Pátio's width changed, and the rest showed only up to the Parquinho's end (the Templo's scene). Now everything shows
// up to the world's end, the Templo and the Vila included. `screens`: the width the layout was shown at.
// - each scene-local element gets the world x it had at that width;
// - (legacy: true) the Parquinho's elements past its end, which a narrower width hid, move by the Templo's and the
//   Vila's two scenes, so they stay hidden (instead of turning up on the Templo and the Vila) and keep their order.
// Changes `elements` in place; true when anything moved.
function legacyOrigin(region: LayoutElement['region'], screens: number) {
  return region === 'village' ? villageScene(screens) * SCENE_W : region === 'temple' ? templeScene(screens) * SCENE_W : 0
}
export function detachRegions(elements: LayoutElement[], screens: number, legacy = true): boolean {
  const end = screens * SCENE_W
  let moved = false
  elements.forEach((el, i) => {
    if (el.region) {
      const { region, ...rest } = el
      elements[i] = el.depth ? rest : { ...rest, x: r1(el.x + legacyOrigin(region, screens)) }
      moved = true
    } else if (legacy && !el.depth && el.x + el.w / 2 >= end) {
      elements[i] = { ...el, x: r1(el.x + LEGACY_REGION_SCENES * SCENE_W) }
      moved = true
    }
  })
  return moved
}

// the width a layout saved without its own was shown at: this browser's old "Largura do mundo" (the game's default
// on the server or in the tests)
function legacyScreens(): number {
  try {
    const raw = typeof window === 'undefined' ? null : window.localStorage.getItem('pigchicken-parquinho-v1')
    const saved = raw ? (JSON.parse(raw) as { screens?: unknown }).screens : undefined
    if (typeof saved === 'number' && Number.isFinite(saved)) return Math.round(clamp(saved, PATIO_SCREENS.min, PATIO_SCREENS.max))
  } catch { /* storage unavailable */ }
  return DEFAULT_PATIO_SETTINGS.screens ?? LEGACY_DEFAULT_SCREENS
}
// the Parquinho's own default width (lib/pigchicken/settings.ts, CODE_PARQUINHO.screens)
const LEGACY_DEFAULT_SCREENS = 4

export function treeWorldSurfaces(el: Pick<LayoutElement, 'x' | 'y' | 'w' | 'h' | 'rot'>, tree: TreeParams) {
  const angle = el.rot * Math.PI / 180
  const cos = Math.cos(angle), sin = Math.sin(angle)
  const cx = el.x + el.w / 2, cy = el.y + el.h / 2
  const transform = ([x, y]: TreePoint): TreePoint => {
    const dx = ((tree.flip ? 50 - x : x - 50) / 100) * el.w, dy = ((y - 50) / 100) * el.h
    return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos]
  }
  const { floors, walls } = treeSurfaces(tree)
  return { floors: floors.map(line => line.map(transform)), walls: walls.map(line => line.map(transform)) }
}

function operaBoxes({ x, y, h }: LayoutElement): Box[] {
  const rest = { solid: true, shots: false, notes: false }
  return [
    { l: x + OPERA_STAGE.l, t: y + h - OPERA_STAGE.h, r: x + OPERA_LANDING.r, b: Math.min(y + h, WORLD_GROUND_Y), ...rest },
    ...operaShelves().map(b => ({ l: x + b.x, t: y + b.y, r: x + b.x + b.w, b: y + b.y + b.h, ...rest })),
    ...operaPieces().map((piece): Box => {
      const outline = piece.map(([px, py]): [number, number] => [x + px, y + py]), xs = outline.map(p => p[0]), ys = outline.map(p => p[1])
      return {
        l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys), solid: true, hard: true, shots: true, notes: true,
        occludedAt: (px, py) => !polygonContains(outline, px, py), topsAt: px => outlineTops(outline, px),
      }
    }),
  ]
}

// what the shots, notes and items lying around meet (combat's boxes)
// inside: the dome whose own platforms and walls these are, for what is fired in there; null: everything outside
export function layoutBoxes(elements: LayoutElement[], inside: string | null = null): Box[] {
  const G = WORLD_GROUND_Y
  const out: Box[] = []
  const occlusion = createCollisionOcclusion(layoutCollisionMasks(elements))
  // (the houses' rooms: a Suporte inside one is only of whoever is in there)
  let rooms: ReturnType<typeof houseRooms> | null = null
  const roomOf = (e: LayoutElement) => elementRoom(rooms ??= houseRooms(elements), e)
  elements.forEach((e, index) => {
    if (DOME_SOLIDS.includes(e.kind) ? roomOf(e) !== inside : inside !== null) return
    // a Mesa de chickenchess: what falls lands on its top (only the top: shots and notes pass)
    if (e.kind === 'chesstable') {
      const t = chessTop(e)
      out.push({ l: t.l, t: t.top, r: t.r, b: Math.min(t.bottom, G), solid: true, shots: false, notes: false })
      return
    }
    // a Quadra: what falls lands on the net over it
    if (e.kind === 'court') { out.push({ l: e.x, t: e.y, r: e.x + e.w, b: e.y + 12, solid: true, shots: false, notes: false }); return }
    // a Casa de ópera: its walls stop everything; what falls stays on its stage, its gold line and its boxes
    if (e.kind === 'opera') {
      if (!e.depth) out.push(...operaBoxes(e))
      return
    }
    // a Fábrica de mostarda: what falls stays on its belts
    if (e.kind === 'factory') {
      if (!e.depth) for (const [[l, high], [r]] of factoryFloors()) out.push({ l: e.x + l, t: e.y + e.h - high, r: e.x + r, b: e.y + e.h - high + BELT_THICK, solid: true, shots: false, notes: false })
      return
    }
    // a Suporte de item's table: what falls lands on its board (only when the table is enabled; only the board, so it is no wall)
    if (e.kind === 'rack') {
      if (!e.params.showTable || e.depth || roomOf(e)) return
      const t = rackTable(e)
      out.push({ l: t.x, t: t.y, r: t.x + t.w, b: Math.min(t.y + RACK_TABLE.board, G), solid: true, shots: false, notes: false })
      return
    }
    const solid = e.solid && e.kind !== 'house' && e.kind !== 'building' && e.kind !== 'trampoline'
    if (ELEMENT_DEFS[e.kind].entity || (!solid && !e.shots && !e.notes && !e.rebate)) return
    const b = elementBounds(e)
    // the Mureta com cerca: what falls lands on its floor (the top of the wall), not on the balustrade
    const top = e.kind === 'balustrade' ? b.y + BALUSTRADE_FLOOR : b.y
    const box: Box = { l: b.x, t: top, r: b.x + b.w, b: Math.min(b.y + b.h, G), solid, shots: e.shots, notes: e.notes }
    if (e.rebate) box.rebate = e.rebate
    if (isHard(e)) box.hard = true
    const occluded = inside !== null ? undefined : occlusion?.forBox(layoutCollisionDepth(e, index), box)
    // a shaped one (Chão, Parede) only meets what is inside its outline
    const outline = elementOutline(e)
    const occludedAt = outline ? (x: number, y: number) => !polygonContains(outline, x, y) || !!occluded?.(x, y) : occluded
    if (occludedAt) box.occludedAt = occludedAt
    // and what falls on it lands on the lines of the outline that face up, not on the top of the box around it
    if (outline) box.topsAt = x => outlineTops(outline, x).filter(t => t <= box.b && !occluded?.(x, t))
    out.push(box)
  })
  return out
}

// the Zonas sonoras and the Faixas fixas in the world (their bounds), for what a point of the map plays
export function layoutMusic(elements: LayoutElement[]): { zones: ZoneBox[]; lanes: LanesBox[] } {
  const zones: ZoneBox[] = [], lanes: LanesBox[] = []
  for (const e of elements) {
    if (e.kind === 'zone' && e.params.zone) zones.push({ ...elementBounds(e), id: e.id, zone: e.params.zone })
    else if (e.kind === 'lanes' && e.params.lanes) lanes.push({ ...elementBounds(e), id: e.id, lanes: e.params.lanes })
  }
  return { zones, lanes }
}

export const sameLayout = (a: PatioLayout | null, b: PatioLayout | null) => JSON.stringify(a) === JSON.stringify(b)

// the top of a solid element over the span [l, r]: its highest point there (a ramp's sloped edge, else its top)
// what holds up another element (gravity, a drop from the palette): the solid ones, and a Suporte de item with its table enabled
const holdsUp = (el: LayoutElement) => (el.solid && !ELEMENT_DEFS[el.kind].entity) || (el.kind === 'rack' && !!el.params.showTable)

function surfaceTop(el: LayoutElement, l: number, r: number): number {
  if (el.kind === 'rack') return rackTable(el).y
  const b = elementBounds(el)
  if (el.kind === 'balustrade') return b.y + BALUSTRADE_FLOOR
  const line = elementFloorLine(el)
  const outline = elementOutline(el)
  const roofs = el.kind === 'house' && el.params.house ? [houseRoof(el.params.house).map(([x, y]) => [x * el.w / 100, y * el.h / 100])]
    : el.kind === 'building' && el.params.building ? buildingSurfaces(el.params.building, el.w, el.h)
    : outline ? [[...outline, outline[0]].map(([x, y]) => [x - b.x, y - b.y])] : null
  if (!line && !roofs?.length) return b.y
  let best = Infinity
  for (const roof of roofs ?? [line!.split(' ').map(p => p.split(',').map(Number))]) {
    const pts = roof.map(([x, y]) => [b.x + x, b.y + y] as const)
    const xs = [l, r, ...pts.map(p => p[0]).filter(x => x > l && x < r)]
    for (const x of xs) {
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i]
        if (x < Math.min(ax, bx) || x > Math.max(ax, bx) || ax === bx) continue
        best = Math.min(best, ay + ((x - ax) / (bx - ax)) * (by - ay))
      }
    }
  }
  return Number.isFinite(best) ? best : b.y
}

export function settleLayoutInWorld(layout: PatioLayout, screens: number, skip?: ReadonlySet<string> | string | null): PatioLayout {
  if (!layout.elements.some(el => el.gravity)) return layout
  const visible = elementsInWorld(layout, screens)
  const settled = settleLayout(visible, skip)
  if (visible === settled) return layout
  const heights = new Map(settled.map(el => [el.id, el.y]))
  return { ...layout, elements: layout.elements.map(el => {
    const y = heights.get(el.id)
    return y === undefined || y === el.y ? el : { ...el, y }
  }) }
}

export function layoutFloorBelow(elements: LayoutElement[], x: number, y: number) {
  let floor = WORLD_GROUND_Y
  for (const el of elements) {
    if ((el.kind === 'opera' || el.kind === 'factory') && !el.depth) for (const high of (el.kind === 'opera' ? operaTops : factoryTops)(x - el.x)) {
      const top = el.y + el.h - high
      if (top >= y && top < floor) floor = top
    }
    if (!holdsUp(el)) continue
    const b = elementBounds(el)
    if (x < b.x || x > b.x + b.w) continue
    const top = el.kind === 'rack' || el.kind === 'house' || el.kind === 'building' || el.kind === 'balustrade' || isSurfaceElement(el.kind) ? surfaceTop(el, x, x) : b.y
    if (top >= y && top < floor) floor = top
  }
  return floor
}

// gravity: each element with `gravity` falls straight down until its bounds rest on a solid element (or a Suporte de
// item's table) below it or on the ground. The lowest ones fall first, so a stack settles in one pass; one already resting (or `skip`, the one
// being dragged) stays. Only falls: an element is never pushed up.
export function settleLayout(elements: LayoutElement[], skip?: ReadonlySet<string> | string | null): LayoutElement[] {
  const skips = typeof skip === 'string' ? (id: string) => id === skip : (id: string) => skip?.has(id) ?? false
  const falling = elements.filter(e => e.gravity && !skips(e.id))
  if (!falling.length) return elements
  const supports = elements.filter(e => holdsUp(e) && (!e.gravity || skips(e.id)))
  const moved = new Map<string, LayoutElement>()
  const order = [...falling].sort((a, b) => { const ba = elementBounds(a), bb = elementBounds(b); return bb.y + bb.h - (ba.y + ba.h) })
  for (const el of order) {
    const b = elementBounds(el)
    const bottom = b.y + b.h, l = b.x + 1, r = b.x + b.w - 1
    let floor = WORLD_GROUND_Y
    for (const s of supports) {
      const sb = elementBounds(s)
      if (sb.x >= r || sb.x + sb.w <= l) continue
      const top = surfaceTop(s, Math.max(l, sb.x), Math.min(r, sb.x + sb.w))
      if (top >= bottom - 2 && top < floor) floor = top
    }
    const dy = r1(floor - bottom)
    const next = Math.abs(dy) < 0.05 ? el : { ...el, y: r1(el.y + dy) }
    if (next !== el) moved.set(el.id, next)
    if (holdsUp(next)) supports.push(next)
  }
  return moved.size ? elements.map(e => moved.get(e.id) ?? e) : elements
}
