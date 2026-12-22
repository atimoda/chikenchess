// The example Pátio "Subida das Ilhas": the first stage, a tower of floating islands climbed from the ground up, all
// inside one scene (the hordes keep to the scene she is in). Each island has a horde button locked until the one
// below was pressed or, from the fourth on, until its aliens were beaten (lib/pigchicken/button-chain.ts). The hordes
// teach one thing at a time: a single alien and a slow note to rebate, two, then ten at once, and after that the ways
// to fight (a weapon, an instrument) against each way of moving. Small platforms lead from an island to the next.
import { DEFAULT_PATIO_TARGET, ELEMENT_DEFS, LAYOUT_VERSION, createElement, entryPortalElement, normalizeElement, storeElementPosition, type ElementKind, type LayoutElement, type PatioLayout } from './layout'
import type { AlienHordeConfig } from './horde-aliens'
import type { ItemId } from './items'
import { defaultChalkboard } from './chalkboard'
import type { NeedBy } from './button-chain'
import { defaultChest } from './chests'
import { POWER_MODELS, defaultPower } from './power-lines'
import { defaultSoundZone, type SoundZoneParams } from './sound-zones'
import { fitSurface, type SurfacePoint } from './surfaces'
import { treeDraftSize, treePreset, type TreeStyle } from './trees'
import { SCENE_W, WORLD_GROUND_Y, worldScenes } from './world'
import { SKY_DEFAULT, hourStops, type SkyParams } from './sky'
import { MOUNTAINS_DEFAULT } from './mountains'
import { CLOUDS_DEFAULT } from './clouds'
import { MENU_NAME, patioPortal } from './example-menu'
import { msg } from '../i18n'

export const CLIMB_NAME = 'Subida das Ilhas'
export const CLIMB_SCREENS = 1
const G = WORLD_GROUND_Y
// the middle of the world, which is the middle of its second scene
const CX = worldScenes(CLIMB_SCREENS) * SCENE_W / 2
// from an island's floor to the next one's, and the small platforms between them (each within a plain jump)
export const CLIMB_RISE = 460
const STEPS = 4

export type ClimbStage = {
  // where its island is, from the middle, and how wide
  x: number; w: number
  horde: AlienHordeConfig
  // what opens its button once the one below was pressed: its horde beaten, or so many notes rebated or cancelled
  open?: { by: NeedBy; n?: number }
  // s until its button can be pressed again
  again?: number
  // the way up to it is the wires between two poles or towers of this model, not platforms
  wires?: 'madeira' | 'gato' | 'duplo'
  items?: ItemId[]
  tree?: TreeStyle
}
// from the ground up; the first one is on the ground
export const CLIMB_STAGES: ClimbStage[] = [
  { x: -120, w: 0, again: 5, items: ['bat'], horde: { count: 1, pattern: 'row', shape: 'grid', move: 'still', height: 380, notes: 2 } },
  { x: 400, w: 560, open: { by: 'rebate', n: 3 }, again: 5, tree: 'oak', horde: { count: 2, pattern: 'row', shape: 'grid', move: 'still', height: 380, notes: 3 } },
  { x: -400, w: 600, open: { by: 'cancel', n: 5 }, tree: 'pine', horde: { count: 10, pattern: 'stage-0', shape: 'grid', move: 'march', height: 360, notes: 2 } },
  { x: 400, w: 600, open: { by: 'win' }, wires: 'madeira', tree: 'ipe', items: ['pistol'], horde: { count: 8, pattern: 'stage-1', shape: 'v', move: 'wave', height: 360, notes: 2 } },
  { x: -400, w: 600, open: { by: 'win' }, tree: 'plum', items: ['flute'], horde: { count: 6, pattern: 'stage-2', shape: 'diamond', move: 'orbit', height: 380, notes: 3 } },
  { x: 400, w: 620, open: { by: 'win' }, wires: 'gato', tree: 'pine', items: ['bow'], horde: { count: 8, pattern: 'stage-3', shape: 'circle', move: 'swoop', height: 380, notes: 3 } },
  { x: -380, w: 640, open: { by: 'win' }, wires: 'duplo', tree: 'oak', items: ['guitar'], horde: { count: 12, pattern: 'swarm', shape: 'scatter', move: 'chase', height: 420, notes: 4 } },
  { x: 0, w: 1100, open: { by: 'win' }, tree: 'plum', items: ['rifle', 'sax'], horde: { count: 20, pattern: 'all-species', shape: 'grid', move: 'march', height: 420, notes: 6 } },
]
export const CLIMB_HEIGHT = CLIMB_RISE * (CLIMB_STAGES.length - 1) + 1300
export const CLIMB_SKY: SkyParams = { ...SKY_DEFAULT, hour: 16.6, follow: false, stops: hourStops(16.6), clouds: 40, haze: 30, silhouette: 15, light: 85 }
export const climbButtonId = (i: number) => `button-subida-${i + 1}`
/** the floor of the island of a stage (world y) */
export const climbFloor = (i: number) => G - CLIMB_RISE * i

// the music rises with her: a zone every few islands, the last one under the Moon's gravity
const ZONES: { from: number; to: number; zone: Partial<SoundZoneParams> }[] = [
  { from: 0, to: 2, zone: { name: msg('Pé da subida'), root: 60, scale: 'majorPenta', chordScale: 'major', bpm: 92, feel: 'straight', progression: [0, 4, 5, 3], color: '#7fd68a', ambience: { beat: 'pulse', bass: 'pad' } } },
  { from: 2, to: 5, zone: { name: msg('Ilhas do meio'), root: 62, scale: 'dorian', chordScale: 'dorian', bpm: 104, feel: 'straight', progression: [0, 3, 6, 3], color: '#58d6c9', ambience: { beat: 'afro', bass: 'pulse' } } },
  { from: 5, to: CLIMB_STAGES.length + 2, zone: { name: msg('Topo do mundo'), root: 64, scale: 'lydian', chordScale: 'lydian', bpm: 112, feel: 'straight', progression: [0, 1, 0, 4], color: '#c77dff', gravity: 'moon', ambience: { beat: 'half', bass: 'arp' } } },
]

export function climbLayout(): PatioLayout {
  let n = 0
  const out: LayoutElement[] = []
  const add = (kind: ElementKind, raw: Partial<LayoutElement>): LayoutElement => {
    const e = normalizeElement({ ...createElement(kind, 0, 0), id: `${kind}-subida${++n}`, ...raw })!
    out.push(e)
    return e
  }
  // something standing on a floor, by its middle
  const stand = (kind: ElementKind, cx: number, floor: number, params: LayoutElement['params'], id?: string) => {
    const d = ELEMENT_DEFS[kind]
    return add(kind, { ...(id ? { id } : {}), x: cx - d.w / 2, y: floor - d.h, params })
  }
  // a pole or a tower on an island; its wires are floors
  const power = (model: string, cx: number, floor: number) => {
    const m = POWER_MODELS[model], k = 0.4
    return add(m.kind, { x: cx - m.w * k / 2, y: floor + 6 - m.h * k, w: m.w * k, h: m.h * k, layer: 'back', params: { power: { ...defaultPower(m.kind), model, sag: 0, wire: 2.5, links: [] } } })
  }
  const island = (cx: number, y: number, w: number) => {
    const l = cx - w / 2, r = cx + w / 2, t = w * 0.32
    const world: SurfacePoint[] = [
      [l, y + 16], [l + w * 0.06, y], [r - w * 0.06, y], [r, y + 16],
      [r - w * 0.07, y + t * 0.4], [cx + w * 0.2, y + t * 0.72], [cx + w * 0.04, y + t], [cx - w * 0.2, y + t * 0.78], [l + w * 0.09, y + t * 0.42],
    ]
    const { points, ...box } = fitSurface(world, 40, 24)
    add('ground', { ...box, hard: true, params: { surface: { style: 'island', points } } })
  }

  const top = G - CLIMB_HEIGHT, width = worldScenes(CLIMB_SCREENS) * SCENE_W
  for (const { from, to, zone } of ZONES) {
    const y0 = Math.max(top, climbFloor(to) + 160), y1 = from ? climbFloor(from) + 160 : G + 10
    add('zone', { x: 0, y: y0, w: width, h: y1 - y0, params: { zone: { ...defaultSoundZone(), ...zone } } })
  }

  const entry = entryPortalElement()
  out.push(normalizeElement({ ...entry, x: CX - 760, y: G - entry.h + 6 })!)
  out.push(patioPortal('portal-subida-back', CX - 900, G, DEFAULT_PATIO_TARGET, MENU_NAME))
  add('chalkboard', { x: CX - 560, y: G - 420, w: 380, h: 220, params: { chalkboard: { ...defaultChalkboard(), text: msg('SUBIDA DAS ILHAS\nacerte o botão: [C]\nrebata as notas: [C]\nanule as notas (mãos vazias): [V]\n[pad]  [pad:Y] [pad:RT]') } } })

  CLIMB_STAGES.forEach((s, i) => {
    const floor = climbFloor(i), cx = CX + s.x, out2 = s.x < 0 ? -1 : 1
    if (i) {
      island(cx, floor, s.w)
      // the way up: from the inner side of the island below, across the middle, to this one's inner side
      const below = CLIMB_STAGES[i - 1], toX = cx - out2 * (s.w / 2 + 70)
      // (the summit is over the middle: its steps go up outside, past its rocky belly)
      const summit = i === CLIMB_STAGES.length - 1
      const fromX = CX + (i === 1 ? 60 : below.x + (below.x < 0 !== summit ? 1 : -1) * (below.w / 2 + 70))
      const end = summit ? CX - s.w / 2 - 80 : toX
      if (s.wires) {
        // from the far end of the island below to the near end of this one, with a step or two up to the wires
        const low = power(s.wires, below.x + CX - out2 * (below.w / 2 - 70), floor + CLIMB_RISE), high = power(s.wires, cx - out2 * (s.w / 2 - 50), floor)
        low.params.power!.links!.push(high.id)
        const m = POWER_MODELS[s.wires], reach = low.h * (1 - m.attach[0][1] / 100)
        for (let up = 100, k = 0; up < reach - 60; up += 100, k++) add('platform', { x: low.x + low.w / 2 + out2 * (110 + k * 40) - 50, y: floor + CLIMB_RISE - up, w: 100, h: 22 })
      } else for (let k = 1; k <= STEPS; k++) {
        const u = (k - 1) / (STEPS - 1)
        add('platform', { x: fromX + (end - fromX) * u - 65, y: floor + CLIMB_RISE - (CLIMB_RISE * k) / (STEPS + 0.4), w: 130, h: 22 })
      }
    }
    if (s.tree) {
      const seed = 11 + i * 7, size = treeDraftSize({ style: s.tree, seed }), k = Math.min(0.6, 260 / size.h)
      add('tree', { x: cx + out2 * s.w * 0.3 - size.w * k / 2, y: floor + 8 - size.h * k, w: size.w * k, h: size.h * k, layer: 'back', params: { tree: { ...treePreset(s.tree, seed), flip: i % 2 === 1 } } })
    }
    s.items?.forEach((item, k) => stand('rack', cx + out2 * (40 + k * 90), floor, { item }))
    const b = stand('button', cx - out2 * (i ? 90 : -160), floor - 46, {
      action: 'aliens', alienHorde: s.horde, pressLimit: 1, pressWindow: s.again ?? 15,
      ...(i ? { needs: climbButtonId(i - 1), needsBy: s.open?.by, needsCount: s.open?.n } : {}),
    }, climbButtonId(i))
    b.y = floor - 46 - b.h
  })
  // the reward of the climb: it opens once the last horde is beaten
  const last = CLIMB_STAGES.length - 1
  add('chest', { x: CX + 330, y: climbFloor(last) - 70, params: { needs: climbButtonId(last), needsBy: 'win', chest: { ...defaultChest('legendary'), lock: 'free', loot: [{ pick: 'magic', chance: 100 }, { pick: 'any', chance: 100 }] } } })

  const elements = out.map(e => normalizeElement(storeElementPosition(e, CLIMB_SCREENS))!)
  return { v: LAYOUT_VERSION, elements, settings: { screens: CLIMB_SCREENS, height: CLIMB_HEIGHT, sky: CLIMB_SKY, mountains: { ...MOUNTAINS_DEFAULT, ranges: 3, height: 80 }, clouds: { ...CLOUDS_DEFAULT, kind: 'cumulus', amount: 50, size: 140, spread: 90 }, temple: false, sceneMusic: false } }
}
