// Positive angle looks up. The pivot offsets are in rig units, right and up from each
// character's neck, so the same setting follows the head on a smaller skeleton.
import { FRAME_CLASSES, type FrameClass } from './body-frame'

export type LookUp = { angle: number; x: number; y: number }
export type LookUps = Record<FrameClass, LookUp>
export const LOOK_UP_LIMIT = 90
export const HUMAN_LOOK_UP = { angle: 24, x: 0, y: 0 }
export const defaultLookUps = (): LookUps => ({
  hum: { ...HUMAN_LOOK_UP },
  pig: { angle: 28, x: 0, y: 0 },
  chi: { angle: 52, x: 0, y: 0 },
  ken: { angle: 32, x: 0, y: 0 },
  baby: { angle: 40, x: 0, y: 0 },
})
export function normalizeLookUps(raw: unknown): LookUps {
  const out = defaultLookUps()
  if (!raw || typeof raw !== 'object') return out
  for (const cls of FRAME_CLASSES) {
    const source = (raw as Partial<LookUps>)[cls]
    if (!source) continue
    for (const key of ['angle', 'x', 'y'] as const) {
      const n = source[key]
      if (Number.isFinite(n)) out[cls][key] = Math.round(Math.max(key === 'angle' ? 0 : -LOOK_UP_LIMIT, Math.min(LOOK_UP_LIMIT, n)))
    }
  }
  return out
}

type Point = [number, number]
// The pig and fox artwork has no articulated neck. Their heads meet the torso much further
// back than the hen's. A human's neck is supplied by the skeleton after solving the pose.
const ANCHOR: Record<FrameClass, Point> = {
  pig: [-20, -149], ken: [-3, -151], chi: [31, -163], baby: [19, -149], hum: [0, -170],
}
export function lookUpPivot(cls: FrameClass, value: LookUp, neck: Point = ANCHOR[cls]): Point {
  return [neck[0] + value.x, neck[1] - value.y]
}

export function turnUp([x, y]: Point, [px, py]: Point, degrees: number): Point {
  const a = degrees * Math.PI / 180, c = Math.cos(a), s = Math.sin(a)
  return [px + (x - px) * c + (y - py) * s, py + (y - py) * c - (x - px) * s]
}
