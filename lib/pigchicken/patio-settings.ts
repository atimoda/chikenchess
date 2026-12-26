// The Pátio's own settings (the Sun button's panel): its limits, saved with the layout of each Pátio.
// Width: how many scenes of the Parquinho come before the Templo and the Vila (the world's right wall follows).
// Height: from the ground up to the world's ceiling, in world units (no upper cap; she climbs the ceiling).
// Ground: how much ground shows below the floor at the foot of the screen, in px (room for the inventory bar).
// Inventory: how many items each player may carry here (1 to 50).
// New empty Pátios start from data/pigchicken/default-patio.json (its `settings`, written by "Salvar no game").
import { WORLD_GROUND_Y, WORLD_TOP } from './world'
import { INVENTORY_MAX, INVENTORY_MIN } from './inventory'
import { ENEMY_PIKS_MAX, PIKS_REWARD, cleanEnemyPiks, type EnemyPiks } from './piks'
import { NOTE_FORCE, type NoteForces } from './note-force'
import { NOTE_LOAD } from './note-fuse'
import { normalizeSceneEdges, normalizeSceneZones, type SceneEdges, type SceneZones } from './sound-zones'
import { LAYERS_DEFAULT, normalizePatioLayers, type PatioLayers } from './patio-layers'
import { normalizeSky, type SkyParams } from './sky'
import { normalizePalette, type PaletteParams } from './palette'
import { MOUNTAINS_DEFAULT, normalizeMountains, type MountainParams } from './mountains'
import { normalizeClouds, type CloudParams } from './clouds'
import { normalizeForest, type ForestParams } from './forest'
import { normalizeSkyline, type SkylineParams } from './skyline'
import { normalizeSnowfall, type SnowfallParams } from './snowfall'
import { normalizeSeagulls, type SeagullParams } from './seagulls'
import { normalizeWeather, type WeatherParams } from './weather'
import { FIREFLIES_DEFAULT, normalizeFireflies, type FirefliesParams } from './fireflies'
import { normalizeAurora, type AuroraParams } from './aurora'
import { defaultMineGrid, normalizeMineGrid, type MineGridParams } from './mine-grid'
import { ITEM_GLOW_OFF, normalizeItemGlow, type ItemGlow } from './item-glow'
import DEFAULTS_FILE from '../../data/pigchicken/default-patio.json'
import { liveDefault } from '../game-defaults'
import { deepDiff, normalizePatioTuning, type PatioTuning } from './patio-tuning'

// sceneZones: the scenes' own music changed in this Pátio (the "Zonas sonoras" layer), by scene number
// sceneEdges: the limits between the scenes' zones moved in this Pátio (world x, by scene number)
// layers: the Camadas panel this Pátio starts with ("Salvar no pátio")
// sky: its sky and light (lib/pigchicken/sky.ts); without it, the classic dusk
// mountains: the far ranges' shape (lib/pigchicken/mountains.ts); without it, the three usual ranges
// forest: the tree lines' shape, Mata ao longe and Mata perto (lib/pigchicken/forest.ts); without it, the usual two
// skyline: the rows of buildings far behind (lib/pigchicken/skyline.ts); without it, none
// clouds: the clouds' shape (lib/pigchicken/clouds.ts); temple: false leaves out the Templo do Gongo (gong, stones,
// jukebox, its weapon racks, its music) and the Vila dos Telhados' mountain: their two scenes are empty space
// snowfall: the snow falling over the far scenery (lib/pigchicken/snowfall.ts); without it, none
// seagulls: flocks of seagulls flying across the sky (lib/pigchicken/seagulls.ts); without it, none
// fireflies: glowing fireflies drifting across the Pátio and illuminating around them (lib/pigchicken/fireflies.ts); without it, none
// weather: the day that runs and the natural events, rain, wind, hurricane, lightning (lib/pigchicken/weather.ts); without it, neither
// aurora: the curtains of light in the sky (lib/pigchicken/aurora.ts); without it, none
// palette: the colour filter over the whole scene (lib/pigchicken/palette.ts); without it, none (Sem filtro)
// sceneMusic: false turns off the scenes' own zones (only the map's Zonas sonoras play); missing or true: on
// mineGrid: the Grade de blocos (lib/pigchicken/mine-grid.ts); without it, or with it off, the Pátio has no grid
// zoom: how far the camera may zoom here (Configurações do Pátio → Zoom): min, the farthest out (0: the whole Pátio
// fits the screen); max, the closest in. Without it, PATIO_ZOOM's min and max
// itemGlow: the light over the items on the floor (lib/pigchicken/item-glow.ts); without it, off
// tuning: what this Pátio personalized of Câmera de Mira, Volume, Itens, Escalas and Personagem ("Salvar no Pátio",
// lib/pigchicken/patio-tuning.ts), only the values that differ from the game's default
// locked: Lock, whoever may not edit the Pátio changes none of its panels (characters, items, scales, camera, layers, volumes)
// piks: what the enemies and the Campo minado give in Piks here (Configurações do Pátio → Piks); without it, PATIO_PIKS's defaults
// noteAttack, noteDefense: what each nota de ataque and each nota de defesa does to a barra de música, of 100
// (lib/pigchicken/note-force.ts); without them, NOTE_FORCE's default
// noteLoad: how many notes an alien's note holds inside (lib/pigchicken/note-fuse.ts); without it, NOTE_LOAD's default
// pvp: Dano entre jogadores, the players' shots, blows and throws hurt the other players (lib/pigchicken/combat.ts); without it, off
export type PatioSettings = { pvp?: true; noteLoad?: number; noteAttack?: number; noteDefense?: number; screens?: number; height?: number; ground?: number; inventory?: number; sceneZones?: SceneZones; sceneEdges?: SceneEdges; layers?: PatioLayers; sky?: SkyParams; palette?: PaletteParams; mountains?: MountainParams; forest?: ForestParams; skyline?: SkylineParams; clouds?: CloudParams; snowfall?: SnowfallParams; seagulls?: SeagullParams; fireflies?: FirefliesParams; weather?: WeatherParams; aurora?: AuroraParams; temple?: boolean; sceneMusic?: boolean; mineGrid?: MineGridParams; zoom?: PatioZoom; itemGlow?: ItemGlow; tuning?: PatioTuning; locked?: boolean; piks?: PatioPiks }

// how wide a Pátio may be, in scenes: the slider reaches sliderMax and a wider one is typed. The far end is only a
// guard (the online positions, lib/pigchicken/net-world.ts LIMIT and server/src/protocol.mjs WORLD, reach a little past it)
export const PATIO_SCREENS = { min: 1, sliderMax: 20, max: 100, step: 1 } as const
export const PATIO_HEIGHT = { min: 400, sliderMax: 20000, step: 10, default: WORLD_GROUND_Y - WORLD_TOP } as const
// the ground below the floor on desktop and tablet (a phone held upright keeps the touch controls' room instead).
// phone: what the default is worth on a phone lying down (a screen lower than phoneH), short of height as it is
export const PATIO_GROUND = { min: 30, max: 400, step: 10, default: 130, phone: 100, phoneH: 500 } as const
// the camera's zoom (1 = 100%): floor and ceil bound the slider; min and max are a Pátio's range by default
export type PatioZoom = { min: number; max: number }
export const PATIO_ZOOM = { floor: 0.1, ceil: 8, min: 0.5, max: 2.5 } as const
export const PATIO_INVENTORY = { min: INVENTORY_MIN, max: INVENTORY_MAX, step: 1, default: INVENTORY_MAX } as const
// lowest world y an element may be placed at (heights are uncapped; this only guards against runaway coordinates)
export const PATIO_LOWEST_TOP = -1_000_000

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

// the Piks (lib/pigchicken/piks.ts) the Pátio itself gives. Zombies and aliens share one rule: `chance` in 100 of
// them leave Piks, a whole amount drawn from `min` to `max`, when brought down by damage; `converted` also takes
// the ones turned into musical souls by full harmony. And `mineTitle` for each title of a Campo minado round
export type PatioPiks = EnemyPiks & { mineTitle: number }
export const PATIO_PIKS = {
  chance: { min: 0, max: 100, step: 1, default: PIKS_REWARD.enemy.chance },
  amount: { min: 1, max: ENEMY_PIKS_MAX, step: 1 },
  mineTitle: { min: 0, max: 1000, step: 10, default: PIKS_REWARD.mineTitle },
} as const
const PIKS_DEFAULT: PatioPiks = { ...PIKS_REWARD.enemy, mineTitle: PATIO_PIKS.mineTitle.default }
/** what was saved, cleaned; undefined when it is all at the default (nothing to keep) */
export function normalizePatioPiks(raw: unknown): PatioPiks | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as Record<string, unknown>
  const mineTitle = typeof r.mineTitle === 'number' && Number.isFinite(r.mineTitle) ? Math.round(clamp(r.mineTitle, PATIO_PIKS.mineTitle.min, PATIO_PIKS.mineTitle.max)) : PIKS_DEFAULT.mineTitle
  const enemy = cleanEnemyPiks(r)
  const out: PatioPiks = { ...enemy, chance: Math.round(enemy.chance), mineTitle }
  return (Object.keys(PIKS_DEFAULT) as (keyof PatioPiks)[]).every(k => out[k] === PIKS_DEFAULT[k]) ? undefined : out
}
// what this Pátio gives in Piks (Configurações do Pátio → Piks)
export const patioPiks = (settings: PatioSettings | undefined): PatioPiks => settings?.piks ?? PIKS_DEFAULT

export function normalizePatioSettings(raw: unknown): PatioSettings | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const r = raw as { pvp?: unknown; noteLoad?: unknown; noteAttack?: unknown; noteDefense?: unknown; screens?: unknown; height?: unknown; ground?: unknown; inventory?: unknown; sceneZones?: unknown; sceneEdges?: unknown; layers?: unknown; sky?: unknown; palette?: unknown; mountains?: unknown; forest?: unknown; skyline?: unknown; clouds?: unknown; snowfall?: unknown; seagulls?: unknown; fireflies?: unknown; weather?: unknown; aurora?: unknown; temple?: unknown; sceneMusic?: unknown; mineGrid?: unknown; zoom?: unknown; itemGlow?: unknown; tuning?: unknown; locked?: unknown }
  const out: PatioSettings = {}
  if (typeof r.screens === 'number' && Number.isFinite(r.screens)) out.screens = Math.round(clamp(r.screens, PATIO_SCREENS.min, PATIO_SCREENS.max))
  if (typeof r.height === 'number' && Number.isFinite(r.height)) out.height = Math.max(PATIO_HEIGHT.min, Math.round(r.height))
  if (typeof r.ground === 'number' && Number.isFinite(r.ground)) out.ground = Math.round(clamp(r.ground, PATIO_GROUND.min, PATIO_GROUND.max))
  if (typeof r.inventory === 'number' && Number.isFinite(r.inventory)) out.inventory = Math.round(clamp(r.inventory, PATIO_INVENTORY.min, PATIO_INVENTORY.max))
  for (const k of ['noteAttack', 'noteDefense'] as const) { const v = r[k]; if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.round(clamp(v, NOTE_FORCE.min, NOTE_FORCE.max)) }
  if (typeof r.noteLoad === 'number' && Number.isFinite(r.noteLoad)) out.noteLoad = Math.round(clamp(r.noteLoad, NOTE_LOAD.min, NOTE_LOAD.max))
  // the Parquinho's scenes and the Vila after the Templo
  const sceneZones = normalizeSceneZones(r.sceneZones, PATIO_SCREENS.max + 1)
  if (sceneZones) out.sceneZones = sceneZones
  const sceneEdges = normalizeSceneEdges(r.sceneEdges, (out.screens ?? PATIO_SCREENS.max) - 1)
  if (sceneEdges) out.sceneEdges = sceneEdges
  const layers = normalizePatioLayers(r.layers)
  if (layers) out.layers = layers
  const sky = normalizeSky(r.sky)
  if (sky) out.sky = sky
  const palette = normalizePalette(r.palette)
  if (palette) out.palette = palette
  const mountains = normalizeMountains(r.mountains)
    // the sky used to carry an on/off for them (10/11)
    ?? ((r.sky as { mountains?: unknown } | undefined)?.mountains === false ? { ...MOUNTAINS_DEFAULT, show: false } : undefined)
  if (mountains) out.mountains = mountains
  const forest = normalizeForest(r.forest)
  if (forest) out.forest = forest
  const skyline = normalizeSkyline(r.skyline)
  if (skyline) out.skyline = skyline
  const clouds = normalizeClouds(r.clouds)
  if (clouds) out.clouds = clouds
  const snowfall = normalizeSnowfall(r.snowfall)
  if (snowfall) out.snowfall = snowfall
  const seagulls = normalizeSeagulls(r.seagulls)
  if (seagulls) out.seagulls = seagulls
  const fireflies = normalizeFireflies(r.fireflies)
  if (fireflies) out.fireflies = fireflies
  const weather = normalizeWeather(r.weather)
  if (weather) out.weather = weather
  const aurora = normalizeAurora(r.aurora)
  if (aurora) out.aurora = aurora
  if (r.temple === false) out.temple = false
  if (r.sceneMusic === false) out.sceneMusic = false
  const mineGrid = normalizeMineGrid(r.mineGrid)
  if (mineGrid) out.mineGrid = mineGrid
  const zoom = normalizePatioZoom(r.zoom)
  if (zoom) out.zoom = zoom
  const itemGlow = normalizeItemGlow(r.itemGlow)
  if (itemGlow) out.itemGlow = itemGlow
  const tuning = normalizePatioTuning(r.tuning)
  if (tuning) out.tuning = tuning
  if (r.locked === true) out.locked = true
  if (r.pvp === true) out.pvp = true
  const piks = normalizePatioPiks((r as { piks?: unknown }).piks)
  if (piks) out.piks = piks
  return Object.keys(out).length ? out : undefined
}

/** The settings as a Pátio keeps them (database, this browser's copy): Camadas and Grade de blocos only with the
 *  values that differ from the game's default, so the others follow it the next time the Pátio is read (reading
 *  fills them in with the default of then). The grid keeps Ligar. */
export function compactPatioSettings(settings: PatioSettings | undefined): PatioSettings | undefined {
  if (!settings || (!settings.layers && !settings.mineGrid)) return settings
  const out = { ...settings }
  if (settings.layers) {
    const layers = deepDiff(LAYERS_DEFAULT, settings.layers) as PatioLayers | undefined
    if (layers) out.layers = layers
    else delete out.layers
  }
  if (settings.mineGrid) {
    const { on, ...rest } = settings.mineGrid
    out.mineGrid = { ...(deepDiff(defaultMineGrid(), { ...rest, on: false }) as object | undefined), on } as MineGridParams
  }
  return out
}

// a zoom range: min 0 (or below the floor) is the whole Pátio; min never passes max
export function normalizePatioZoom(raw: unknown): PatioZoom | undefined {
  const z = raw as { min?: unknown; max?: unknown } | null
  if (!z || typeof z !== 'object' || typeof z.min !== 'number' || typeof z.max !== 'number' || !Number.isFinite(z.min) || !Number.isFinite(z.max)) return undefined
  const max = Math.round(clamp(z.max, PATIO_ZOOM.floor, PATIO_ZOOM.ceil) * 1000) / 1000
  const min = z.min < PATIO_ZOOM.floor ? 0 : Math.min(max, Math.round(clamp(z.min, PATIO_ZOOM.floor, PATIO_ZOOM.ceil) * 1000) / 1000)
  return { min, max }
}
// the zoom range of this Pátio (Configurações do Pátio → Zoom)
export const patioZoom = (settings: PatioSettings | undefined): PatioZoom => settings?.zoom ?? { min: PATIO_ZOOM.min, max: PATIO_ZOOM.max }

// the width in scenes: the Pátio's own, or (saved before it had one) the browser's old "Largura do mundo"
export const patioScreens = (settings: PatioSettings | undefined, fallback: number) =>
  settings?.screens ?? Math.round(clamp(fallback, PATIO_SCREENS.min, PATIO_SCREENS.max))
export const patioHeight = (settings: PatioSettings | undefined) => settings?.height ?? PATIO_HEIGHT.default
// px of ground below the floor at the foot of the screen (Configurações do Pátio → Espaço abaixo do chão)
export const patioGround = (settings: PatioSettings | undefined) => settings?.ground ?? PATIO_GROUND.default
// the same as this screen shows it: a phone lying down keeps PATIO_GROUND.phone while the Pátio is at the default
export const patioGroundOnScreen = (settings: PatioSettings | undefined, low: boolean) => {
  const ground = patioGround(settings)
  return low && ground === PATIO_GROUND.default ? PATIO_GROUND.phone : ground
}
// world y of the ceiling (negative is above y = 0)
export const patioWorldTop = (settings: PatioSettings | undefined) => WORLD_GROUND_Y - patioHeight(settings)
// how many items each player may carry in this Pátio (a Pátio saved before it had the setting: all of them)
// whether the scenes play their own zones here (Configurações do Pátio → Zonas das cenas)
export const patioSceneMusic = (settings: PatioSettings | undefined) => settings?.sceneMusic !== false
// what a note does to a barra de música in this Pátio (Configurações do Pátio → Força da nota de ataque / de defesa)
export const patioNoteForces = (settings: PatioSettings | undefined): NoteForces => ({ attack: settings?.noteAttack ?? NOTE_FORCE.default, defense: settings?.noteDefense ?? NOTE_FORCE.default })
// how many notes an alien's note holds in this Pátio (Configurações do Pátio → Notas dentro da nota de defesa)
export const patioNoteLoad = (settings: PatioSettings | undefined) => settings?.noteLoad ?? NOTE_LOAD.default
export const patioInventoryLimit = (settings: PatioSettings | undefined) => settings?.inventory ?? PATIO_INVENTORY.default
// the Grade de blocos of this Pátio while it is on (Configurações do Pátio → Grade de blocos)
export const patioMineGrid = (settings: PatioSettings | undefined) => (settings?.mineGrid?.on ? settings.mineGrid : null)
// whether the Vila dos Telhados' fixed backdrop is drawn (Configurações do Pátio → Fundo da Vila); a Pátio saved
// before v12 with it off gets no Templo do Gongo elements
export const patioTemple = (settings: PatioSettings | undefined) => settings?.temple !== false
// the glow of the items on the floor (Configurações do Pátio → Brilho dos itens); without it, off
export const patioItemGlow = (settings: PatioSettings | undefined): ItemGlow => settings?.itemGlow ?? ITEM_GLOW_OFF
// whether the players hurt each other here (Configurações do Pátio → Dano entre jogadores); without it, off
export const patioPvp = (settings: PatioSettings | undefined) => settings?.pvp === true
// fireflies drifting across the Pátio and their light radius (Configurações do Pátio → Vagalumes); without it, off
export const patioFireflies = (settings: PatioSettings | undefined): FirefliesParams => settings?.fireflies ?? FIREFLIES_DEFAULT

// ---------- the game's defaults for a new empty Pátio (data/pigchicken/default-patio.json → settings) ----------
// what Configurações do Pátio edits, and so what the file keeps (not the scenes' zones nor the layers)
export const PATIO_DEFAULT_KEYS = ['screens', 'height', 'ground', 'inventory', 'noteAttack', 'noteDefense', 'noteLoad', 'sceneMusic', 'temple', 'sky', 'palette', 'mountains', 'forest', 'skyline', 'clouds', 'snowfall', 'seagulls', 'fireflies', 'weather', 'aurora', 'zoom', 'itemGlow', 'pvp', 'piks'] as const

/** The defaults file's `settings` for a Pátio (what "Salvar no game" writes): `screens` is its width as shown. */
export function patioSettingsDefaultsFile(settings: PatioSettings | undefined, screens: number): PatioSettings {
  const s = normalizePatioSettings(settings) ?? {}
  const out: PatioSettings = { screens: patioScreens(undefined, screens), height: patioHeight(s), ground: patioGround(s), inventory: patioInventoryLimit(s) }
  if (patioNoteForces(s).attack !== NOTE_FORCE.default) out.noteAttack = s.noteAttack
  if (patioNoteForces(s).defense !== NOTE_FORCE.default) out.noteDefense = s.noteDefense
  if (patioNoteLoad(s) !== NOTE_LOAD.default) out.noteLoad = s.noteLoad
  if (s.sceneMusic === false) out.sceneMusic = false
  if (s.temple === false) out.temple = false
  if (s.sky) out.sky = s.sky
  if (s.palette) out.palette = s.palette
  if (s.mountains) out.mountains = s.mountains
  if (s.forest) out.forest = s.forest
  if (s.skyline) out.skyline = s.skyline
  if (s.clouds) out.clouds = s.clouds
  if (s.snowfall) out.snowfall = s.snowfall
  if (s.seagulls) out.seagulls = s.seagulls
  if (s.fireflies) out.fireflies = s.fireflies
  if (s.weather) out.weather = s.weather
  if (s.aurora) out.aurora = s.aurora
  if (s.zoom) out.zoom = s.zoom
  if (s.itemGlow) out.itemGlow = s.itemGlow
  if (s.pvp) out.pvp = true
  if (s.piks) out.piks = s.piks
  return out
}
/** What a defaults file's `settings` gives a new Pátio: only the keys above, as the game reads them. */
export function patioSettingsOver(raw: unknown): PatioSettings {
  const s = (normalizePatioSettings(raw) ?? {}) as Record<string, unknown>
  return Object.fromEntries(PATIO_DEFAULT_KEYS.filter(k => s[k] !== undefined).map(k => [k, s[k]])) as PatioSettings
}
export const DEFAULT_PATIO_SETTINGS: PatioSettings = liveDefault('settings', DEFAULTS_FILE.settings, patioSettingsOver)
/** Reverter para o padrão (Configurações do Pátio): every field the panel edits (PATIO_DEFAULT_KEYS) as a new empty
 *  Pátio gets it, the width `screens`; the rest of the Pátio's settings (zones, layers, Grade de blocos) stay. */
export function patioSettingsAtDefault(settings: PatioSettings | undefined, screens: number): PatioSettings {
  const out = { ...settings } as Record<string, unknown>
  for (const k of PATIO_DEFAULT_KEYS) delete out[k]
  return { ...out, ...structuredClone(DEFAULT_PATIO_SETTINGS), screens } as PatioSettings
}
