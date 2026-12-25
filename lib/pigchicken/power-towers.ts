// The lattice of the Torres de transmissão, shared by their drawing (components/pigchicken/power-art.tsx) and their
// colliders ("Torre como plataforma", PowerParams.climb). Everything is in % of the element's box. Pure: no DOM.

import { POWER_MODELS } from './power-lines'

type Point = [number, number]
export type TowerProfile = Point[] // [y, half width] from the base up
export type TowerArm = { y: number; tip: number; attach: number } // tip: x of the left tip (mirrored right), attach: y where the wire hangs
// bars: the heights of the bars, when they are not evenly stepped (the iron tower's three decks)
// step: the gap between two bars at the base (they close in toward the top); peak: the lines over the top bar
export type TowerLattice = { profile: TowerProfile; arms: TowerArm[]; step: number; peak?: Point[]; bars?: number[] }

export const TOWER_LATTICES: Record<string, TowerLattice> = {
  trelica: { profile: [[100, 40], [30, 12], [3, 8]], arms: [{ y: 10.5, tip: 4, attach: 13 }, { y: 24.5, tip: 16, attach: 27 }], step: 7, peak: [[42, 3], [50, 0.5], [58, 3]] },
  gato: { profile: [[100, 32], [42, 9], [22, 18], [9, 14]], arms: [{ y: 9.5, tip: 6, attach: 12 }], step: 6.5, peak: [[44, 9.5], [50, 3], [56, 9.5]] },
  alta: { profile: [[100, 28], [6, 9], [2, 7]], arms: [{ y: 9, tip: 24, attach: 11 }, { y: 20, tip: 6, attach: 22 }, { y: 31, tip: 18, attach: 33 }], step: 6, peak: [[43, 2], [50, 0], [57, 2]] },
  ferro: { profile: [[100, 48], [91, 36.5], [82, 27.5], [73, 20.5], [64.5, 15.5], [52, 9.5], [38, 6], [24, 4], [13, 3]], arms: [], step: 6, peak: [[48, 13], [50, 0], [52, 13]], bars: [82, 64.5, 13] },
}
export const towerLattice = (model: string) => TOWER_LATTICES[model] ?? TOWER_LATTICES.trelica
export const ARM_HALF = 1.6 // half the height of an arm where it leaves the leg

export function halfAt(profile: TowerProfile, y: number) {
  for (let i = 1; i < profile.length; i++) {
    const [ya, ha] = profile[i - 1], [yb, hb] = profile[i]
    if (y <= ya && y >= yb) return ha + (hb - ha) * ((ya - y) / (ya - yb))
  }
  return profile[profile.length - 1][1]
}

// the heights of the horizontal bars, from the base to the top
export function towerBars({ profile, step, bars: fixed }: TowerLattice) {
  if (fixed) return fixed
  const top = profile[profile.length - 1][0], bars: number[] = []
  for (let y = 100; y > top + 0.01; y -= step * (0.55 + 0.45 * (y / 100))) bars.push(y)
  bars.push(top)
  return bars
}

// "Torre como plataforma", in the box's own pixels. rungs: the horizontal bars and both edges of every arm, each one
// a line with two sides like a wire; legs: the two uprights, climbed like a wall. The X braces between the bars are
// only drawn: as floors they would cut every step of the ladder.
export function towerColliders(model: string, w: number, h: number): { rungs: Point[][]; legs: Point[][] } {
  const lattice = towerLattice(POWER_MODELS[model]?.kind === 'tower' ? model : 'trelica')
  const { profile, arms, peak } = lattice
  const px = (points: Point[]) => points.map(([x, y]): Point => [(x / 100) * w, (y / 100) * h])
  const mirror = (points: Point[]) => points.map(([x, y]): Point => [100 - x, y])
  const rungs = towerBars(lattice).map((y): Point[] => { const half = halfAt(profile, y); return [[50 - half, y], [50 + half, y]] })
  arms.forEach(a => {
    const x = 50 - halfAt(profile, a.y)
    for (const side of [-ARM_HALF, ARM_HALF]) {
      const edge: Point[] = [[a.tip, a.y], [x, a.y + side]]
      rungs.push(edge, mirror(edge))
    }
  })
  const leg = profile.map(([y, half]): Point => [50 - half, y])
  const legs = [leg, mirror(leg)]
  // a pointed top is climbed, a low one is walked over
  if (peak) {
    const line = px(peak), steep = Math.abs(line[1][1] - line[0][1]) > Math.abs(line[1][0] - line[0][0])
    ;(steep ? legs : rungs).push(peak)
  }
  return { rungs: rungs.map(px), legs: legs.map(px) }
}
