// The area a song's owner must stay in. A custom one follows the sequencer when it moves.
// The map zone still identifies the stage (busy, gongs, resets and online).
import { SCENE_W, WORLD_GROUND_Y } from './world'
import type { ZoneBox } from './sound-zones'

export type Bounds = { left: number; right: number; top: number; bottom: number }
export type StageArea = { bounds: Bounds; hex?: boolean; holes: ZoneBox[] }
export type StageAreaSetup = {
  key: string; device: string; name: string; map: StageArea; world: Bounds
  x: number; y: number; player: { x: number; y: number }
}
export const LEAVE_SECONDS = 2.5
export type StageBounds = Bounds | 'infinite'
export const areaContains = (b: StageBounds, x: number, y: number) =>
  b === 'infinite' || (x >= b.left && x <= b.right && y >= b.top && y <= b.bottom)

// The visible shape follows zoneAt(..., true), including the last-in tie break and hexagonal blocks.
export function mapStageArea(zones: ZoneBox[], id: string, world: Bounds): StageArea {
  const index = zones.findIndex(z => z.id === id && z.zone.music)
  const base = zones[index]
  const scene = Number(id.slice(4)) || 0
  const bounds = base ? {
    left: Math.max(world.left, base.x), right: Math.min(world.right, base.x + base.w),
    top: Math.max(world.top, base.y), bottom: Math.min(world.bottom, base.y + base.h),
  } : { ...world, left: scene * SCENE_W, right: (scene + 1) * SCENE_W }
  const holes = zones.filter((z, i) => z.zone.music && z.x < bounds.right && z.x + z.w > bounds.left &&
    z.y < bounds.bottom && z.y + z.h > bounds.top &&
    (!base || z.zone.priority > base.zone.priority || (z.zone.priority === base.zone.priority && i > index)))
  return { bounds, hex: base?.hex, holes }
}

export const areaKey = (patio: string | null, device: string) => 'pigchicken-stage-area-v1:' + JSON.stringify([patio, device])
export const areaWorld = (width: number, top: number): Bounds => ({ left: 0, right: width, top, bottom: WORLD_GROUND_Y })
export function areaReach(b: Bounds, x: number, y: number): Bounds {
  return { left: x - b.left, right: b.right - x, top: y - b.top, bottom: b.bottom - y }
}
export function customBounds(world: Bounds, x: number, y: number, reach: Bounds): Bounds {
  return {
    left: Math.max(world.left, x - reach.left), right: Math.min(world.right, x + reach.right),
    top: Math.max(world.top, y - reach.top), bottom: Math.min(world.bottom, y + reach.bottom),
  }
}

// Scale the original margins, never a previous result clipped by the edge of the map.
export const MAX_SCALE = 410 // final detent, after 400%
export type AreaSettings = { reach: Bounds | null; scale: number }
export const MAP_AREA: AreaSettings = { reach: null, scale: 100 }
export function stageBounds(map: StageArea, world: Bounds, x: number, y: number, { reach, scale }: AreaSettings): StageBounds | undefined {
  if (scale === MAX_SCALE) return 'infinite'
  if (!reach && scale === 100) return undefined // retain exact map shape and priorities
  const b = reach ?? areaReach(map.bounds, x, y)
  const f = scale / 100
  return customBounds(world, x, y, { left: b.left * f, right: b.right * f, top: b.top * f, bottom: b.bottom * f })
}

const memory = new Map<string, AreaSettings>()
export function saveArea(key: string, settings: AreaSettings) {
  memory.set(key, settings)
  try {
    if (settings.reach || settings.scale !== 100) window.localStorage.setItem(key, JSON.stringify(settings))
    else window.localStorage.removeItem(key)
  } catch { /* still available for this session */ }
}
export function loadArea(key: string): AreaSettings {
  const cached = memory.get(key)
  if (cached) return cached
  try {
    const data = JSON.parse(window.localStorage.getItem(key) || 'null')
    const b = data?.reach === undefined ? data : data.reach
    const reach = b && [b.left, b.right, b.top, b.bottom].every(n => Number.isFinite(n) && n >= 0) &&
      b.left + b.right > 0 && b.top + b.bottom > 0 ? b : null
    const s = data?.scale
    return { reach, scale: Number.isInteger(s) && s >= 10 && s <= MAX_SCALE ? s : 100 }
  } catch { return MAP_AREA }
}

// Only while the area editor is expanded. The game draws its live preview behind the panel.
export const areaPreview: { current: StageArea | null } = { current: null }
