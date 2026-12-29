// Destreza: the levels a character splits among the categories of one diagram of the character selection
// (instruments, weapons, abilities). Pure rules, no DOM: each category stands on a whole level, from Desastre (0) to
// Virtuoso (6), and a diagram's levels always add up to DEX_TOTAL, one Virtuoso and two Iniciantes' worth. So each
// level one category goes up, another goes one down, and the other way round.
import { msg } from '../i18n'

// the levels, from the least to the most
export const DEX_LEVELS = [
  msg('Desastre'), msg('Iniciante'), msg('Intermediário'), msg('Avançado'), msg('Especialista'), msg('Mestre'), msg('Virtuoso'),
] as const
// the most one category can hold: Virtuoso, at the centre of the diagram
export const DEX_MAX = DEX_LEVELS.length - 1
// what a diagram's levels add up to: one Virtuoso and two Iniciantes
export const DEX_TOTAL = DEX_MAX + 2

/**
 * Whole numbers proportional to `weights` that add up to `total`, none over its `cap` (one for all, or one each;
 * largest remainder). Weights that are all zero split evenly.
 */
export function apportion(weights: number[], total: number = DEX_TOTAL, cap: number | number[] = DEX_MAX): number[] {
  const n = weights.length
  if (!n) return []
  const caps = Array.isArray(cap) ? cap : new Array<number>(n).fill(cap)
  total = Math.max(0, Math.min(total, caps.reduce((s, x) => s + x, 0)))
  const exact = new Array<number>(n).fill(0)
  // water filling: whoever would go over the cap is held at it and the rest is split again among the others
  const fill = (free: number[], w: (i: number) => number, left: number) => {
    for (let guard = 0; guard < n + 1 && free.length && left > 1e-9; guard++) {
      const sum = free.reduce((s, i) => s + w(i), 0)
      const over = free.filter(i => exact[i] + (left * w(i)) / sum > caps[i])
      if (!over.length) { free.forEach(i => { exact[i] += (left * w(i)) / sum }); return 0 }
      over.forEach(i => { left -= caps[i] - exact[i]; exact[i] = caps[i] })
      free = free.filter(i => !over.includes(i))
    }
    return left
  }
  const positive = weights.map((x, i) => (Number.isFinite(x) && x > 0 ? i : -1)).filter(i => i >= 0)
  const left = fill(positive, i => weights[i], total)
  // nobody with a weight can take the rest (all at the cap, or no weights at all): it goes evenly to the others
  if (left > 1e-9) fill(exact.map((x, i) => (x < caps[i] ? i : -1)).filter(i => i >= 0), () => 1, left)
  // whole numbers: the floors, then the units left over to the largest remainders (below the cap)
  const out = exact.map(x => Math.floor(x + 1e-9))
  let rest = total - out.reduce((s, x) => s + x, 0)
  const order = exact.map((x, i) => ({ i, r: x - out[i] })).sort((a, b) => b.r - a.r || a.i - b.i)
  for (let k = 0; rest > 0 && k < order.length * 2; k++) {
    const i = order[k % order.length].i
    if (out[i] < caps[i]) { out[i]++; rest-- }
  }
  return out
}

/** The levels split evenly among n categories. */
export const evenLevels = (n: number) => apportion(new Array(n).fill(1))

/**
 * Category k set to the level `value`. Each level it gains takes one from another category, each level it loses gives
 * one to another, chosen one at a time so the others keep the proportion they had in `levels` (Sainte-Laguë): the
 * further a drag goes the more it takes, and going back gives every one its own again. The Virtuosos are spared until
 * nobody else has anything left; a Desastre gets something only when all the others are full.
 */
export function setLevel(levels: number[], k: number, value: number): number[] {
  const n = levels.length
  if (k < 0 || k >= n) return levels.slice()
  const out = levels.slice(), others = levels.map((_, i) => i).filter(i => i !== k)
  // (the others hold DEX_MAX each at most)
  const v = Math.round(Math.max(0, DEX_TOTAL - DEX_MAX * (n - 1), Math.min(DEX_MAX, value)))
  // the one with the most (sign 1) or the least (-1) of `score`; a tie: the last one gives, the first one gets
  const pick = (list: number[], sign: 1 | -1, score: (i: number) => number) =>
    list.reduce((best, i) => { const d = sign * (score(i) - score(best)); return d > 1e-9 || (sign === 1 && d > -1e-9) ? i : best }, list[0])
  while (out[k] < v) {
    const some = others.filter(i => out[i] > 0), spare = some.filter(i => levels[i] < DEX_MAX)
    out[pick(spare.length ? spare : some, 1, i => (out[i] - 0.5) / levels[i])]--
    out[k]++
  }
  while (out[k] > v) {
    const room = others.filter(i => out[i] < DEX_MAX), had = room.filter(i => levels[i] > 0)
    out[had.length ? pick(had, -1, i => (out[i] + 0.5) / levels[i]) : pick(room, -1, i => out[i])]++
    out[k]--
  }
  return out
}

// ---------- the percentages from before 29/12/2026 ----------
// The diagrams used to hold 100% (at most 50 each), which let a character be, say, a Virtuoso and twice Avançado.
// What was saved then (the game's classes and races, each browser's pick, a look from a browser not updated yet) is
// read as levels by raising the differences: 50/25/25, a Virtuoso and two Avançados, is a Virtuoso and two
// Iniciantes. Whoever was the strongest still is, and nobody ends above the level the percentage gave.
const OLD_TOTAL = 100, OLD_MAX = 50
const OLD_MIN = [3, 12, 22, 31, 41, 50] // the least percentage of each level from Iniciante up
const OLD_POWER = Math.log2(DEX_MAX)
/** The old percentages made safe: n whole numbers, at most 50 each, adding up to 100. */
export const oldShares = (raw: number[]) => apportion(raw, OLD_TOTAL, OLD_MAX)
/** A diagram of the old percentages as levels. */
export function levelsOfShares(raw: number[]): number[] {
  const shares = oldShares(raw)
  return apportion(shares.map(x => x ** OLD_POWER), DEX_TOTAL, shares.map(x => OLD_MIN.filter(min => x >= min).length))
}

const isAmounts = (raw: unknown, n: number): raw is number[] =>
  Array.isArray(raw) && raw.length === n && raw.every(x => typeof x === 'number' && Number.isFinite(x) && x >= 0) && raw.some(x => x > 0)
/** Whether a saved diagram is already in levels. */
export const isLevels = (raw: unknown, n: number): raw is number[] =>
  isAmounts(raw, n) && raw.every(x => Number.isInteger(x) && x <= DEX_MAX) && raw.reduce((s, x) => s + x, 0) === DEX_TOTAL
/** A saved diagram made safe: n levels adding up to DEX_TOTAL (percentages are converted; broken: an even split). */
export const normalizeLevels = (raw: unknown, n: number): number[] =>
  isLevels(raw, n) ? raw.slice() : isAmounts(raw, n) ? levelsOfShares(raw) : evenLevels(n)

// ---------- the diagram: a category's distance from the centre is its level ----------
// r0: the distance of a Virtuoso (a little out of the centre); R: of a Desastre. The levels are evenly spaced steps
/** The step (level) nearest a distance. */
export const levelAtDistance = (d: number, r0: number, R: number) =>
  Math.round(((R - Math.max(r0, Math.min(R, d))) / Math.max(1, R - r0)) * DEX_MAX)
export const distanceOfLevel = (level: number, r0: number, R: number) => r0 + (R - r0) * (1 - Math.max(0, Math.min(DEX_MAX, level)) / DEX_MAX)
