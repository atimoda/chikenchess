// The example Pátio "Avenida das Almas": a match of Caça às Almas in the manner of the lane games (Deadlock), made of
// what the Modo editor offers and of the Pátio's match (soul-match.ts). Two teams, a base at each end, three avenues
// from base to base one above the other, a jungle between them and a contested centre; everyone waits in a closed
// lobby up in the sky. A world of 4 scenes plus the two last ones (11 520 units), mirrored around its centre:
// - the lobby (a "Lobby: Caça às Almas" of match-kits.ts): who arrives is born at its Portal de nascimento, picks
//   a team at a Placa and starts the match at the button; the match takes each one to her base and, after the
//   result, back to the lobby (the Portal de entrada, the way back to the globe, is down in the square);
// - two bases, the Galinheiro (west, the blue team) and the Chiqueiro (east, the red one), each with three Portais
//   de nascimento of its team (the ground, the roofs and the wires), the Ninho de almas where the team banks (what
//   the Patron is there), the Gaiolas and the Passaguá, the first weapons, a "loja" of Baús opened by merit (the
//   souls in the Gaiolas are the money) and a pair of portals from the ground to the highest avenue;
// - three avenues: the Rua (the ground, along street poles), the Telhados (islands joined by the wires of lattice
//   towers) and the Fios (higher islands, cat-head towers). Wires are floors to walk on and to hang from: they are
//   the zip lines. On each avenue of each side, a straw Guardião by the base and, further on, a button of Aliens:
//   the aliens are the troops, shot down they turn into the birds a Passaguá catches;
// - between the avenues, the jungle: small islands with trampolines from an avenue to the next, a free Baú and a
//   better Gaiola;
// - in the centre: the Praça do Relógio (the ground: the Mesa de chickenchess, whose Chave de ouro opens the Baú
//   beside it), the Jardim do Dourado (the middle: the flower of the Beija-flor-dourado, worth many souls, what the
//   boss of the middle is there) and the Coreto (the top: a Jukebox whose won song gives a key, and a Baú lendário).
import { LAYOUT_VERSION, entryPortalElement, layoutFloorBelow, normalizeElement, storeElementPosition, type ElementKind, type HordeButton, type LayoutElement, type PatioLayout } from './layout'
import { POWER_MODELS, defaultPower } from './power-lines'
import { treeDraftSize, treePreset, type TreeStyle } from './trees'
import { housePreset, type HouseParams, type HouseStyle } from './houses'
import { fitSurface, type GroundBiome, type SurfacePoint } from './surfaces'
import { defaultSoundZone, type SoundZoneParams } from './sound-zones'
import { defaultChest, type ChestParams, type LootEntry } from './chests'
import { defaultPlayer, type PlayerParams } from './gong'
import { shareOut } from './spawn-portals'
import { SCENE_W, WORLD_GROUND_Y } from './world'
import { SKY_DEFAULT, hourStops, type SkyParams } from './sky'
import { MOUNTAINS_DEFAULT, type MountainParams } from './mountains'
import { CLOUDS_DEFAULT, type CloudParams } from './clouds'
import type { ItemId } from './items'
import { msg } from '../i18n'
import { CHESS_TABLE_BOX, defaultChessTable } from './chess-table'
import { GOLD_BIRD_BOX } from './gold-bird'
import { SOUL_NEST_BOX, type MatchRules, type MatchTeam } from './soul-match'
import { LOBBY_ROOM, lobbyRules, matchKit, matchKitBox } from './match-kits'

const G = WORLD_GROUND_Y
export const AVENUES_SCREENS = 4
// from the ground to the ceiling: the three avenues and the lobby above the centre
export const AVENUES_HEIGHT = 2760
const WORLD_W = (AVENUES_SCREENS + 2) * SCENE_W
const CX = WORLD_W / 2
// the islands' tops of each avenue (the Rua is the ground) and of the jungle between two of them
const MID_Y = G - 640
const HIGH_Y = G - 1280
const LOW_JUNGLE_Y = G - 330
const UP_JUNGLE_Y = MID_Y - 320
// the bottom of the lobby's own floor, over the Coreto
const LOBBY_Y = G - 2060

// dusk over the city: the first lights, a low sun
export const AVENUES_SKY: SkyParams = { ...SKY_DEFAULT, hour: 18.6, follow: false, stops: hourStops(18.6), sunSize: 34, glow: 70, clouds: 30, texture: 18, haze: 55, silhouette: 45, light: 50 }
export const AVENUES_MOUNTAINS: MountainParams = { ...MOUNTAINS_DEFAULT, ranges: 2, peak: 'geo', height: 55, lift: 0, shade: 60, snow: 0, gradient: 45 }
export const AVENUES_CLOUDS: CloudParams = { ...CLOUDS_DEFAULT, kind: 'cumulus', amount: 30, size: 130, height: 62, spread: 85, puffs: 50 }

/** the match of the Avenida: the "Caça às Almas" lobby's rules, with 10 minutes, and one player is enough to start
 * (who opens the Pátio alone can play it) */
export const avenuesRules = (): MatchRules => ({ ...lobbyRules('hunt'), need: 1, duration: 600 })

type Island = { l: number; r: number; y: number; cx: number }
type Side = -1 | 1 // -1: the west (the Galinheiro, blue), 1: the east (the Chiqueiro, red)
const TEAM: Record<Side, MatchTeam> = { [-1]: 0, [1]: 1 }

// each side's themes: the houses, trees, music and items of its base and of each avenue
type Theme = { name: string; biome: GroundBiome; house: HouseStyle; trees: TreeStyle[]; items: ItemId[]; zone: Partial<SoundZoneParams> }
const THEMES: Record<'base' | 'low' | 'mid' | 'high', Record<Side, Theme>> = {
  base: {
    [-1]: { name: msg('Galinheiro Azul'), biome: 'village', house: 'garden', trees: ['oak', 'ipe'], items: ['pistol', 'bat', 'flute'],
      zone: { root: 60, scale: 'majorPenta', chordScale: 'major', bpm: 100, feel: 'straight', progression: [0, 4, 5, 3], color: '#4d9bff', birds: ['canario'], ambience: { beat: 'breeze', bass: 'pad' } } },
    [1]: { name: msg('Chiqueiro Vermelho'), biome: 'village', house: 'storybook', trees: ['willow', 'maple'], items: ['pistol', 'bat', 'flute'],
      zone: { root: 62, scale: 'dorian', chordScale: 'dorian', bpm: 104, feel: 'swing', progression: [0, 3, 0, 4], color: '#ff5a5a', birds: ['sabia'], ambience: { beat: 'fair', bass: 'walking' } } },
  },
  low: {
    [-1]: { name: msg('Rua do Mercado'), biome: 'village', house: 'stacked', trees: ['palm', 'shrub'], items: ['rifle', 'smg', 'guitar', 'grenade'],
      zone: { root: 62, scale: 'mixolydian', chordScale: 'mixolydian', bpm: 104, feel: 'straight', progression: [0, 6, 3, 0], color: '#ffd34a', birds: ['pardal'], ambience: { beat: 'baiao', bass: 'baiao' } } },
    [1]: { name: msg('Rua da Forja'), biome: 'volcanic', house: 'geometric', trees: ['cypress', 'shrub'], items: ['pump', 'launcher', 'keys', 'grenade'],
      zone: { root: 55, scale: 'blues', chordScale: 'mixolydian', bpm: 92, feel: 'swing', progression: [0, 0, 3, 0, 4, 3, 0, 4], color: '#ffb347', birds: ['pardal'], ambience: { beat: 'boombap', bass: 'droneDark' } } },
  },
  mid: {
    [-1]: { name: msg('Telhados do Oeste'), biome: 'meadow', house: 'nordic', trees: ['araucaria', 'birch'], items: ['bow', 'violin', 'hook', 'boomerang'],
      zone: { root: 57, scale: 'minorPenta', chordScale: 'minor', bpm: 84, feel: 'half', progression: [0, 5, 2, 6], color: '#4d9bff', birds: ['sabia', 'coruja'], ambience: { beat: 'half', bass: 'droneDark' } } },
    [1]: { name: msg('Telhados do Leste'), biome: 'snow', house: 'nordic', trees: ['pine', 'birch'], items: ['sniper', 'hangdrum', 'hook', 'boomerang'],
      zone: { root: 65, scale: 'lydian', chordScale: 'lydian', bpm: 76, feel: 'straight', progression: [0, 1, 0, 1], color: '#bfe9ff', birds: ['coruja'], ambience: { beat: 'breeze', bass: 'pad' } } },
  },
  high: {
    [-1]: { name: msg('Fios do Oeste'), biome: 'meadow', house: 'painted', trees: ['plum', 'cypress'], items: ['harp', 'sax', 'cok', 'maryjane'],
      zone: { root: 67, scale: 'majorPenta', chordScale: 'lydian', bpm: 88, feel: 'straight', progression: [0, 1, 4, 0], color: '#5ad66f', birds: ['canario', 'bemtevi'], ambience: { beat: 'pulse', bass: 'arp' } } },
    [1]: { name: msg('Fios do Leste'), biome: 'village', house: 'folk', trees: ['maple', 'willow'], items: ['trumpet', 'guitar', 'cok', 'maryjane'],
      zone: { root: 62, scale: 'dorian', chordScale: 'dorian', bpm: 112, feel: 'swing', progression: [0, 3, 0, 4], color: '#7bdff2', birds: ['bemtevi', 'canario'], ambience: { beat: 'fair', bass: 'walking' } } },
  },
}
// what each side's portals and straw guardians say (each text whole, so each one is translated whole)
const SIDE_TEXTS: Record<Side, { up: string; down: string; guards: [string, string, string] }> = {
  [-1]: { up: msg('Galinheiro Azul: subir para os Fios'), down: msg('Galinheiro Azul: descer para a base'),
    guards: [msg('Guardião da Rua do time Azul.'), msg('Guardião dos Telhados do time Azul.'), msg('Guardião dos Fios do time Azul.')] },
  [1]: { up: msg('Chiqueiro Vermelho: subir para os Fios'), down: msg('Chiqueiro Vermelho: descer para a base'),
    guards: [msg('Guardião da Rua do time Vermelho.'), msg('Guardião dos Telhados do time Vermelho.'), msg('Guardião dos Fios do time Vermelho.')] },
}

// the loja of each base: Baús opened by merit (souls in the Gaiolas), which close again after a while
const SHOP: { souls: number; rarity: ChestParams['rarity']; loot: LootEntry[] }[] = [
  { souls: 3, rarity: 'simple', loot: [{ pick: 'consumables', chance: 100 }, { pick: 'keys', chance: 25 }] },
  { souls: 8, rarity: 'simple', loot: [{ pick: 'weapons', chance: 100 }, { pick: 'instruments', chance: 50 }] },
  { souls: 20, rarity: 'legendary', loot: [{ pick: 'magic', chance: 100 }, { pick: 'key', chance: 100 }] },
]

export function avenuesLayout(): PatioLayout {
  let n = 0
  const out: LayoutElement[] = []
  const add = (kind: ElementKind, raw: Partial<LayoutElement>): LayoutElement => {
    const e = normalizeElement({ id: `${kind}-ave${++n}`, kind, ...raw })!
    out.push(e)
    return e
  }
  // the floor under x: the ground's, or (looking down from `from`) whatever comes first: an island, a step…
  const ground: LayoutElement[] = []
  const floor = (x: number, from?: number) => (from === undefined ? layoutFloorBelow(ground, x, -9999) : layoutFloorBelow(out, x, from))

  // ---------- land ----------
  const land = (style: GroundBiome, world: SurfacePoint[]) => {
    const { points, ...box } = fitSurface(world, 40, 24)
    return add('ground', { ...box, hard: true, params: { surface: { style, points } } })
  }
  // a stretch of the ground: its top as [x, height above the floor], closed a little under the floor
  const terrain = (style: GroundBiome, top: [number, number][]) =>
    ground.push(land(style, [...top.map(([x, h]) => [x, G - h] as SurfacePoint), [top[top.length - 1][0], G + 10], [top[0][0], G + 10]]))
  // a floating island: a flat top with lower rims and a rocky belly
  const isle = (style: GroundBiome, cx: number, y: number, w: number, t = 130): Island => {
    const l = cx - w / 2, r = cx + w / 2
    land(style, [
      [l, y + 16], [l + w * 0.07, y], [r - w * 0.07, y], [r, y + 16],
      [r - w * 0.06, y + t * 0.45], [cx + w * 0.22, y + t * 0.8], [cx + w * 0.05, y + t], [cx - w * 0.2, y + t * 0.85], [l + w * 0.1, y + t * 0.5],
    ])
    return { l, r, y, cx }
  }
  const on = (i: Island) => i.y - 40
  const step = (cx: number, y: number, w = 140) => add('platform', { x: cx - w / 2, y, w, h: 24 })
  // small platforms from (x0, y0) up to just under y1, each within a jump of the one before
  const ladder = (cx: number, y0: number, y1: number, zig: number) => {
    const rise = y0 - y1 - 40
    const count = Math.max(1, Math.ceil(rise / 105))
    for (let i = 1; i <= count; i++) step(cx + ((count - i) % 2 ? -zig : zig), y0 - (rise * i) / count)
  }

  // ---------- things ----------
  const house = (style: HouseStyle, seed: number, cx: number, w: number, h: number, from?: number, over: Partial<HouseParams> = {}) =>
    add('house', { x: cx - w / 2, y: floor(cx, from) - h, w, h, params: { house: { ...housePreset(style, seed), ...over } } })
  const tree = (style: TreeStyle, seed: number, cx: number, scale = 1, from?: number) => {
    const size = treeDraftSize({ style, seed })
    const w = size.w * scale, h = size.h * scale
    return add('tree', { x: cx - w / 2, y: floor(cx, from) + 8 - h, w, h, layer: 'back', params: { tree: { ...treePreset(style, seed), flip: seed % 2 === 1 } } })
  }
  const rack = (item: ItemId, cx: number, from?: number, respawnDelay?: number) =>
    add('rack', { x: cx - 38, y: floor(cx, from) - 62, params: { item, ...(respawnDelay ? { respawnDelay } : {}) } })
  const button = (action: HordeButton, cx: number, from?: number) => add('button', { x: cx - 20, y: floor(cx, from) - 86, params: { action } })
  const dummy = (cx: number, message: string, from?: number) => add('dummy', { x: cx - 23, y: floor(cx, from) - 112, params: { message, maxHp: 400 } })
  const trampoline = (cx: number, strength: number, angle = 0, from?: number, w = 170) =>
    add('trampoline', { x: cx - w / 2, y: floor(cx, from) - 50, w, h: 50, params: { trampoline: { strength, angle } } })
  const chest = (cx: number, from: number | undefined, params: Partial<ChestParams>) =>
    add('chest', { x: cx - 46, y: floor(cx, from) - 70, params: { chest: { ...defaultChest(params.rarity ?? 'simple'), ...params } } })
  const jukebox = (cx: number, from: number | undefined, player: Partial<PlayerParams>) =>
    add('jukebox', { x: cx - 56, y: floor(cx, from) - 214, params: { player: { ...defaultPlayer(), ...player } } })
  const teamPortals: LayoutElement[] = []
  const spawn = (cx: number, team: MatchTeam, from?: number) => { const e = add('spawn', { x: cx - 75, y: floor(cx, from) - 144, params: { team } }); teamPortals.push(e); return e }
  const nest = (cx: number, team: MatchTeam, from?: number) => add('soulnest', { x: cx - SOUL_NEST_BOX.w / 2, y: floor(cx, from) - SOUL_NEST_BOX.h, params: { team } })
  const portals = (ax: number, afrom: number | undefined, alabel: string, bx: number, bfrom: number | undefined, blabel: string) => {
    const a = add('portal', { x: ax - 75, y: floor(ax, afrom) - 144, params: { portalLabel: alabel, portalInstruction: 'hover' } })
    a.params.portalPairId = a.id
    add('portal', { x: bx - 75, y: floor(bx, bfrom) - 144, params: { portalPairId: a.id, portalLabel: blabel, portalInstruction: 'hover' } })
  }
  // poles and towers: every wire is a link made by hand (none joins its neighbour by itself)
  const power = (model: string, cx: number, scale = 1, from?: number, sag = 30, wire = 2) => {
    const m = POWER_MODELS[model]
    const w = m.w * scale, h = m.h * scale
    return add(m.kind, { x: cx - w / 2, y: floor(cx, from) + 6 - h, w, h, layer: 'back', params: { power: { ...defaultPower(m.kind), model, sag, wire, links: [] } } })
  }
  const link = (...line: LayoutElement[]) => line.forEach((e, i) => { if (i) line[i - 1].params.power!.links!.push(e.id) })
  const zone = (name: string, x0: number, y0: number, x1: number, y1: number, z: Partial<SoundZoneParams>) =>
    add('zone', { x: Math.min(x0, x1), y: y0, w: Math.abs(x1 - x0), h: y1 - y0, params: { zone: { ...defaultSoundZone(), ...z, name } } })
  // an avenue's tower on an island, near its edge; the wires to the next island and across this one are floors
  const laneTower = (model: 'trelica' | 'gato', scale: number, i: Island, edge: Side) => power(model, edge < 0 ? i.l + 95 : i.r - 95, scale, on(i), 22, 2.5)
  // a step under the wires that cross an island, so a jump reaches them
  const wireStep = (x: number, i: Island) => step(x, i.y - 165, 120)

  // ---------- the ground: both bases, both streets and the square in the centre ----------
  // the west half; the east is its mirror (another biome on the street)
  const baseTop: [number, number][] = [[0, 120], [1500, 120], [1750, 40]]
  const lowTop: [number, number][] = [[1750, 40], [2600, 40], [2850, 110], [3100, 40], [4200, 40], [4450, 110], [4700, 40], [5000, 30]]
  const mirror = (top: [number, number][]) => top.map(([x, h]) => [WORLD_W - x, h] as [number, number]).reverse()
  terrain('village', baseTop)
  terrain(THEMES.low[-1].biome, lowTop)
  terrain('moon', [[5000, 30], [5350, 30], [5550, 80], [CX, 20], [WORLD_W - 5550, 80], [WORLD_W - 5350, 30], [WORLD_W - 5000, 30]])
  terrain(THEMES.low[1].biome, mirror(lowTop))
  terrain('village', mirror(baseTop))
  const baseFloorY = G - 120

  // ---------- the islands ----------
  type Half = { base: { mid: Island; high: Island }; mid: Island[]; high: Island[]; lowJungle: Island; upJungle: Island }
  const halves = {} as Record<Side, Half>
  const X = (side: Side, x: number) => (side < 0 ? x : WORLD_W - x)
  for (const side of [-1, 1] as Side[]) {
    const T = (k: keyof typeof THEMES) => THEMES[k][side]
    halves[side] = {
      base: { mid: isle(T('base').biome, X(side, 900), MID_Y, 1200, 160), high: isle(T('base').biome, X(side, 800), HIGH_Y, 1000, 160) },
      mid: [2500, 4000].map(x => isle(T('mid').biome, X(side, x), MID_Y, 800, 140)),
      high: [2300, 3800].map(x => isle(T('high').biome, X(side, x), HIGH_Y, 700, 140)),
      lowJungle: isle(T('low').biome, X(side, 3250), LOW_JUNGLE_Y, 520, 110),
      upJungle: isle(T('mid').biome, X(side, 3150), UP_JUNGLE_Y, 500, 110),
    }
  }
  // the centre: the square on the ground, the garden (middle) and the bandstand (top)
  const garden = isle('moon', CX, MID_Y - 120, 1300, 180)
  const bandstand = isle('mars', CX, HIGH_Y - 120, 1000, 170)

  // ---------- the lobby, over everything: who arrives is born in it ----------
  const lobbyBox = matchKitBox('hunt')
  for (const el of matchKit('hunt', CX, LOBBY_Y)) {
    // (the Gerenciador holds this Pátio's rules)
    const { id: _id, ...rest } = el
    add(el.kind, { ...rest, ...(el.kind === 'matchmanager' ? { params: { match: avenuesRules() } } : {}) })
  }
  const lobbyPortal = out.find(e => e.kind === 'spawn')!

  // ---------- music: a Zona sonora for each place ----------
  const TOP = G - AVENUES_HEIGHT
  const bandLow = [LOW_JUNGLE_Y - 200, G + 10] as const, bandMid = [UP_JUNGLE_Y - 200, LOW_JUNGLE_Y - 200] as const, bandHigh = [TOP, UP_JUNGLE_Y - 200] as const
  for (const side of [-1, 1] as Side[]) {
    const T = (k: keyof typeof THEMES) => THEMES[k][side]
    zone(T('base').name, X(side, 0), TOP, X(side, 1700), G + 10, T('base').zone)
    zone(T('low').name, X(side, 1700), bandLow[0], X(side, 5000), bandLow[1], T('low').zone)
    zone(T('mid').name, X(side, 1700), bandMid[0], X(side, 5000), bandMid[1], T('mid').zone)
    zone(T('high').name, X(side, 1700), bandHigh[0], X(side, 5000), bandHigh[1], T('high').zone)
  }
  zone(msg('Praça do Relógio'), 5000, bandLow[0], WORLD_W - 5000, bandLow[1], { root: 57, scale: 'harmonicMinor', chordScale: 'harmonicMinor', bpm: 96, feel: 'straight', progression: [0, 5, 3, 4], color: '#c77dff', ambience: { beat: 'afro', bass: 'pulse' } })
  zone(msg('Jardim do Dourado'), 5000, bandMid[0], WORLD_W - 5000, bandMid[1], { root: 60, scale: 'dorian', chordScale: 'dorian', bpm: 90, feel: 'half', progression: [0, 3, 6, 4], color: '#ffd34a', ambience: { beat: 'half', bass: 'arp' } })
  zone(msg('Coreto'), 5000, LOBBY_Y + 60, WORLD_W - 5000, bandHigh[1], { root: 62, scale: 'harmonicMinor', chordScale: 'harmonicMinor', bpm: 72, feel: 'half', progression: [0, 5, 3, 4], color: '#e07bff', ambience: { beat: 'half', bass: 'pad' } })
  // the lobby: quiet, and its own (it wins over the avenues' zones it floats in)
  zone(msg('Lobby da Avenida'), CX - lobbyBox.w / 2 - 60, LOBBY_Y - lobbyBox.h - 60, CX + lobbyBox.w / 2 + 60, LOBBY_Y + 60, { root: 64, scale: 'lydian', chordScale: 'lydian', bpm: 70, feel: 'straight', progression: [0, 1, 0, 1], color: '#f2f7ff', priority: 2, ambience: { beat: 'none', bass: 'pad' } })

  // ---------- each half: the base, the three avenues and the jungle ----------
  const lowLines: LayoutElement[][] = []
  for (const side of [-1, 1] as Side[]) {
    const T = (k: keyof typeof THEMES) => THEMES[k][side], h = halves[side], team = TEAM[side], texts = SIDE_TEXTS[side]
    const x = (v: number) => X(side, v)
    const seed = side < 0 ? 0 : 500
    const toCentre: Side = side < 0 ? 1 : -1, toBase = (-toCentre) as Side

    // --- the base on the ground: the team's portal, its Ninho, the Gaiolas, the first weapons and the loja ---
    spawn(x(260), team)
    nest(x(520), team)
    rack('cage', x(690), undefined, 5)
    rack('passagua', x(770), undefined, 5)
    T('base').items.forEach((item, k) => rack(item, x(850 + k * 80), undefined, 5))
    SHOP.forEach((s, k) => chest(x(1110 + k * 105), undefined, { rarity: s.rarity, lock: 'souls', souls: s.souls, reopen: 60, loot: s.loot }))
    tree(T('base').trees[0], 21 + seed, x(200), 0.8)
    tree(T('base').trees[1], 22 + seed, x(610), 0.7)
    // the way up: a pair of portals from the ground to the Fios, and ladders to the Telhados and from them on
    portals(x(1440), baseFloorY - 40, texts.up, x(520), on(h.base.high), texts.down)
    ladder(x(1650), floor(x(1650)), h.base.mid.y, -70 * toCentre)
    // the base's roofs: another portal of the team, a better Gaiola, and the start of the middle avenue
    spawn(x(560), team, on(h.base.mid))
    house(T('base').house, 13 + seed, x(900), 250, 300, on(h.base.mid))
    rack('cageWire', x(1100), on(h.base.mid), 5)
    rack('passagua', x(1185), on(h.base.mid), 5)
    ladder(x(1450), h.base.mid.y, h.base.high.y, -70 * toCentre)
    wireStep(x(1320), h.base.mid)
    // the base's top: the third portal and a lookout with the sniper's rifle
    spawn(x(720), team, on(h.base.high))
    house(T('base').house, 14 + seed, x(930), 200, 340, on(h.base.high), { floors: 2, roof: 'tower' })
    rack('sniper', x(360), on(h.base.high))
    wireStep(x(1110), h.base.high)

    // --- the Rua: the ground, along a line of street poles whose wires run over it ---
    const lowPoles = [1900, 2450, 3000, 3550, 4100, 4650, 5200].map((v, k) => power(k % 3 === 2 ? 'duplo' : 'rua', x(v), 0.8, undefined, 25, 2.5))
    lowLines.push(lowPoles)
    link(...(side < 0 ? lowPoles : lowPoles.slice().reverse()))
    ;[2150, 3275, 4375].forEach(v => step(x(v), floor(x(v)) - 160, 120))
    dummy(x(2050), texts.guards[0])
    house(T('low').house, 31 + seed, x(2330), 200, 320, undefined, { floors: 2 })
    house(T('low').house, 32 + seed, x(3800), 210, 300)
    tree(T('low').trees[0], 41 + seed, x(2720), 0.8)
    tree(T('low').trees[1], 42 + seed, x(4950), 0.7)
    ;[2540, 3180, 4000, 4860].forEach((v, k) => rack(T('low').items[k], x(v)))
    button('aliens', x(3420))
    button('pattern', x(3490))
    button('zombies', x(4780))
    // the low jungle: a trampoline up to it from the street and another from it to the Telhados
    {
      const i = h.lowJungle
      trampoline(i.cx + toBase * (i.r - i.l) * 0.7, 3, toCentre * 8)
      trampoline(i.cx + toCentre * 130, 4, toCentre * 12, on(i), 140)
      rack('cageWood', i.cx + toBase * 60, on(i))
      chest(i.cx + toBase * 190, on(i), { lock: 'free', reopen: 90, loot: [{ pick: 'any', chance: 100 }, { pick: 'keys', chance: 35 }] })
    }

    // --- the Telhados: islands joined by the wires of lattice towers ---
    const midChain: LayoutElement[] = [laneTower('trelica', 0.42, h.base.mid, toCentre)]
    h.mid.forEach((i, k) => {
      midChain.push(laneTower('trelica', 0.42, i, toBase), laneTower('trelica', 0.42, i, toCentre))
      tree(T('mid').trees[k % T('mid').trees.length], 71 + k + seed, i.cx + toBase * 150, 0.55, on(i))
      rack(T('mid').items[k * 2], i.cx + toBase * 40, on(i))
      rack(T('mid').items[k * 2 + 1], i.cx + toCentre * 50, on(i))
      wireStep(i.cx + toCentre * 120, i)
      if (k === 0) dummy(i.cx + toBase * 230, texts.guards[1], on(i))
      else { button('aliens', i.cx + toCentre * 200, on(i)); button('pattern', i.cx + toCentre * 260, on(i)) }
    })
    midChain.push(laneTower('trelica', 0.42, garden, toBase))
    link(...midChain)
    // the high jungle: from the Telhados up to it, and from it up to the Fios
    {
      const i = h.upJungle
      trampoline(h.mid[0].cx + toCentre * 300, 4, toCentre * 14, on(h.mid[0]), 140)
      trampoline(i.cx + toCentre * 160, 4, toCentre * 12, on(i), 130)
      rack('cageConcorde', i.cx + toBase * 20, on(i))
      chest(i.cx + toBase * 150, on(i), { lock: 'free', reopen: 120, loot: [{ pick: 'any', chance: 100 }, { pick: 'keys', chance: 40 }] })
    }

    // --- the Fios: higher islands joined by the wires of cat-head towers ---
    const highChain: LayoutElement[] = [laneTower('gato', 0.4, h.base.high, toCentre)]
    h.high.forEach((i, k) => {
      highChain.push(laneTower('gato', 0.4, i, toBase), laneTower('gato', 0.4, i, toCentre))
      tree(T('high').trees[k % T('high').trees.length], 91 + k + seed, i.cx + toBase * 130, 0.5, on(i))
      rack(T('high').items[k * 2], i.cx + toBase * 30, on(i))
      rack(T('high').items[k * 2 + 1], i.cx + toCentre * 60, on(i))
      wireStep(i.cx + toCentre * 110, i)
      if (k === 0) dummy(i.cx + toBase * 210, texts.guards[2], on(i))
      else button('aliens', i.cx + toCentre * 190, on(i))
    })
    highChain.push(laneTower('gato', 0.4, bandstand, toBase))
    link(...highChain)
  }
  // the street's wires go on over the square: the last poles of both sides are wired together
  link(lowLines[0][lowLines[0].length - 1], lowLines[1][lowLines[1].length - 1])

  // ---------- the centre ----------
  // the Praça do Relógio (the ground): the Mesa de chickenchess gives a Chave de ouro, which opens the Baú beside it
  add('chesstable', { x: CX - CHESS_TABLE_BOX.w / 2, y: floor(CX) - CHESS_TABLE_BOX.h, params: { chessTable: defaultChessTable() } })
  chest(CX + 330, undefined, { rarity: 'legendary', lock: 'chesskey', reopen: 180, loot: [{ pick: 'magic', chance: 100 }, { pick: 'weapons', chance: 100 }, { pick: 'key', chance: 100 }] })
  rack('cardsBlue', CX - 520)
  rack('cardsRed', CX + 520)
  ladder(garden.l - 150, floor(garden.l - 150), garden.y, 70)
  ladder(garden.r + 150, floor(garden.r + 150), garden.y, -70)
  // the Jardim do Dourado (the middle): the flower of the Beija-flor-dourado, which is worth many souls in the Ninho
  add('goldbird', { x: CX - GOLD_BIRD_BOX.w / 2, y: on(garden) + 40 - GOLD_BIRD_BOX.h })
  tree('tule', 301, CX - 400, 0.3, on(garden))
  tree('tule', 302, CX + 400, 0.3, on(garden))
  rack('passagua', CX - 180, on(garden))
  rack('cageArch', CX + 180, on(garden))
  wireStep(CX - 330, garden)
  wireStep(CX + 330, garden)
  ladder(bandstand.l - 130, garden.y, bandstand.y, 70)
  ladder(bandstand.r + 130, garden.y, bandstand.y, -70)
  // the Coreto (the top): a Jukebox whose won song gives a key, and the Baú lendário that key opens
  jukebox(CX - 200, on(bandstand), { minAccuracy: 50, hearts: 3, prize: [{ pick: 'key', chance: 100 }] })
  chest(CX + 200, on(bandstand), { rarity: 'legendary', lock: 'key', reopen: 180, loot: [{ pick: 'magic', chance: 100 }, { pick: 'instruments', chance: 100 }] })
  wireStep(CX - 300, bandstand)
  wireStep(CX + 300, bandstand)

  // ---------- where one is born: the lobby, always (its Portal de nascimento holds the whole chance of the portals
  // without a team; the Portal de entrada, the way back to the globe down in the square, none); the teams' portals
  // share the rest ----------
  const entry = entryPortalElement()
  out.push({ ...entry, x: CX - 330 - entry.w / 2, y: floor(CX - 330) - entry.h + 6, params: { ...entry.params, spawnChance: 0 } })
  lobbyPortal.params.spawnChance = 40
  shareOut(teamPortals.map(() => 1), 60).forEach((c, k) => { teamPortals[k].params.spawnChance = c })

  const elements = out.map(e => normalizeElement(storeElementPosition(e, AVENUES_SCREENS))!)
  return {
    v: LAYOUT_VERSION, elements,
    settings: { screens: AVENUES_SCREENS, height: AVENUES_HEIGHT, sky: AVENUES_SKY, mountains: AVENUES_MOUNTAINS, clouds: AVENUES_CLOUDS, temple: false },
  }
}
