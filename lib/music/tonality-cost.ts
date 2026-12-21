// Price, in golden eggs, of one player moving their kit to another key/scale during a match (21/12/2026). The
// two kits keep playing together, so the price grows with how far the new collection sits outside the other side's:
// 1 egg per note outside it, plus 1 when the new tonic itself is outside it, from 1 (a fifth away, a relative mode)
// to MAX_TONALITY_COST (a semitone or a tritone away). Pure: the online match command charges with it too.
// Rules: docs/mechanics/widgets/match-layout-and-kit.md.
import { ROOTS, SCALE_INTERVALS, type RootName, type ScaleName } from './scales'

export type Tonality = { root: RootName; scale: ScaleName }
export const MAX_TONALITY_COST = 6

const pitchClasses = ({ root, scale }: Tonality) => new Set(SCALE_INTERVALS[scale].map(interval => (ROOTS.indexOf(root) + interval) % 12))

/** 0 for the reference itself; otherwise 1–6 eggs. */
export function tonalityCost(target: Tonality, reference: Tonality): number {
  const next = pitchClasses(target), other = pitchClasses(reference)
  const tonic = ROOTS.indexOf(target.root)
  if (target.root === reference.root && next.size === other.size && [...next].every(note => other.has(note))) return 0
  const outside = [...next].filter(note => !other.has(note)).length + (other.has(tonic) ? 0 : 1)
  return Math.max(1, Math.min(MAX_TONALITY_COST, outside))
}
