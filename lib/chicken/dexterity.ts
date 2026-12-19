// Destreza: the 100% a character splits among the categories of one diagram of the character selection
// (instruments, weapons, abilities). Pure rules, no DOM: shares are whole percentages that always add up to 100,
// a category never holds more than half (Virtuoso), and moving one category takes from (or gives back to) the
// others in proportion to what each one already had.
import { msg } from '../i18n'

export const DEX_TOTAL = 100
// the most one category can hold: Virtuoso, at the centre of the diagram
export const DEX_MAX = 50

// the levels, from the least share each one needs: under 3% is Desastre; Iniciante to Virtuoso split the rest evenly
export const DEX_LEVELS = [
  { min: 0, label: msg('Desastre') },
  { min: 3, label: msg('Iniciante') },
  { min: 12, label: msg('Intermediário') },
  { min: 22, label: msg('Avançado') },
  { min: 31, label: msg('Especialista') },
  { min: 41, label: msg('Mestre') },
  { min: 50, label: msg('Virtuoso') },
] as const

/** The level a share (0..50) reaches: its index in DEX_LEVELS. */
export function dexLevel(share: number): number {
  let out = 0
  DEX_LEVELS.forEach((l, i) => { if (share >= l.min) out = i })
  return out
}

/**
 * Whole numbers proportional to `weights` that add up to `total`, none over its `cap` (largest remainder). Weights
 * that are all zero split evenly.
 */
export function apportion(weights: number[], total: number, cap: number = DEX_MAX): number[] {
  const n = weights.length
  if (!n) return []
  total = Math.max(0, Math.min(total, cap * n))
  const out = new Array<number>(n).fill(0)
  const exact = new Array<number>(n).fill(0)
  // water filling: whoever would go over the cap is held at it and the rest is split again among the others
  const fill = (free: number[], w: (i: number) => number, left: number) => {
    for (let guard = 0; guard < n + 1 && free.length && left > 1e-9; guard++) {
      const sum = free.reduce((s, i) => s + w(i), 0)
      const over = free.filter(i => exact[i] + (left * w(i)) / sum > cap)
      if (!over.length) { free.forEach(i => { exact[i] += (left * w(i)) / sum }); return 0 }
      over.forEach(i => { left -= cap - exact[i]; exact[i] = cap })
      free = free.filter(i => !over.includes(i))
    }
    return left
  }
  const positive = weights.map((x, i) => (Number.isFinite(x) && x > 0 ? i : -1)).filter(i => i >= 0)
  const left = fill(positive, i => weights[i], total)
  // nobody with a weight can take the rest (all at the cap, or no weights at all): it goes evenly to the others
  if (left > 1e-9) fill(exact.map((x, i) => (x < cap ? i : -1)).filter(i => i >= 0), () => 1, left)
  // whole numbers: the floors, then the units left over to the largest remainders (below the cap)
  exact.forEach((x, i) => { out[i] = Math.floor(x + 1e-9) })
  let rest = total - out.reduce((s, x) => s + x, 0)
  const order = exact.map((x, i) => ({ i, r: x - out[i] })).sort((a, b) => b.r - a.r || a.i - b.i)
  for (let k = 0; rest > 0 && k < order.length * 2; k++) {
    const i = order[k % order.length].i
    if (out[i] < cap) { out[i]++; rest-- }
  }
  return out
}

/** The 100% split evenly among n categories. */
export const evenShares = (n: number) => apportion(new Array(n).fill(1), DEX_TOTAL)

/** The least share category k can have: the others together hold at most DEX_MAX each. */
export const dexFloor = (n: number) => Math.max(0, DEX_TOTAL - DEX_MAX * (n - 1))

/**
 * Category k set to `value` (kept between dexFloor and DEX_MAX). What it gains is taken from the others in proportion
 * to what each one held, sparing the Virtuosos (at DEX_MAX) until nobody else has anything left: so a second category
 * brought to the centre leaves two Virtuosos and the rest as Desastre. What it loses goes back to the others in
 * proportion (none over DEX_MAX).
 */
export function setShare(shares: number[], k: number, value: number): number[] {
  const n = shares.length
  if (k < 0 || k >= n) return shares.slice()
  const v = Math.round(Math.max(dexFloor(n), Math.min(DEX_MAX, value)))
  const idx = shares.map((_, i) => i).filter(i => i !== k)
  const out = shares.map(s => Math.max(0, s))
  out[k] = v
  const gain = v - Math.max(0, shares[k])
  if (gain <= 0) {
    const back = apportion(idx.map(i => out[i]), DEX_TOTAL - v)
    idx.forEach((i, j) => { out[i] = back[j] })
    return out
  }
  const full = idx.filter(i => out[i] >= DEX_MAX), rest = idx.filter(i => out[i] < DEX_MAX)
  const has = (list: number[]) => list.reduce((s, i) => s + out[i], 0)
  const fromRest = Math.min(gain, has(rest))
  const taken = (list: number[], amount: number) => {
    const left = apportion(list.map(i => out[i]), has(list) - amount)
    list.forEach((i, j) => { out[i] = left[j] })
  }
  taken(rest, fromRest)
  taken(full, gain - fromRest)
  return out
}

/** Saved shares made safe: n whole numbers from 0 to DEX_MAX adding up to 100 (else an even split). */
export function normalizeShares(raw: unknown, n: number): number[] {
  if (!Array.isArray(raw) || raw.length !== n || !raw.every(x => typeof x === 'number' && Number.isFinite(x) && x >= 0)) return evenShares(n)
  const sum = (raw as number[]).reduce((s, x) => s + x, 0)
  if (!(sum > 0)) return evenShares(n)
  return apportion(raw as number[], DEX_TOTAL)
}

// ---------- the diagram: a category's distance from the centre is its share ----------
// r0: the distance of a Virtuoso (a little out of the centre, so two of them do not hide each other); R: of 0%
export function shareAtDistance(d: number, r0: number, R: number): number {
  const k = (R - Math.max(r0, Math.min(R, d))) / Math.max(1, R - r0)
  const share = Math.round(k * DEX_MAX)
  // (the last steps snap into the centre: Virtuoso)
  return share >= DEX_MAX - 2 ? DEX_MAX : share
}
export const distanceOfShare = (share: number, r0: number, R: number) => r0 + (R - r0) * (1 - Math.max(0, Math.min(DEX_MAX, share)) / DEX_MAX)
