// The globe's Cofre (docs/mechanics/patio/piks.md, "Carteira e Cofre"): the numbers of the bills that fly from the
// character into it when she comes home from a Pátio. Pure: components/chicken/piks-safe.tsx draws and times them.
import { splitPiks } from '../pigchicken/piks'

export const SAFE_BILLS_MAX = 40 // the bills that fly home, at most (each worth its share of the total)
export const SAFE_EGGS_MAX = 20 // the ovos de ouro that fly home, at most
export const SAFE_FLIGHT = {
  settle: 380, // ms she stands on the ground before the money leaves her
  waitMax: 6000, // ms to wait for her to land; then the money leaves from wherever she is
  open: 240, // ms of the door swinging open (it opens as the first bill leaves)
  gap: [35, 90] as const, // ms between two bills leaving: the whole stream lasts about `stream` ms
  stream: 1100,
  fly: [720, 960] as const, // ms each bill flies
  rise: [110, 230] as const, // px the arc rises above the higher of its two ends
  side: 140, // px the arc's top strays to either side
  shut: 320, // ms after the last bill before the door shuts
}

/** what each bill that flies home is worth: one bill for each Pik, up to SAFE_BILLS_MAX bills */
export const homeBills = (total: number) => splitPiks(total, SAFE_BILLS_MAX)
export type HomeFlight = { egg: boolean; value: number }
/** what flies home, in the order it leaves her: the bills, with the eggs spread evenly among them */
export function homeFlights(piks: number, eggs: number): HomeFlight[] {
  const bills = homeBills(piks).map(value => ({ egg: false, value })), shells = splitPiks(eggs, SAFE_EGGS_MAX).map(value => ({ egg: true, value }))
  if (!bills.length || !shells.length) return [...bills, ...shells]
  const out: HomeFlight[] = [], total = bills.length + shells.length
  let b = 0, e = 0
  for (let i = 0; i < total; i++) {
    // an egg whenever the eggs are behind their share of the stream so far
    if (e < shells.length && (b >= bills.length || (e + 0.5) / shells.length <= (i + 0.5) / total)) out.push(shells[e++])
    else out.push(bills[b++])
  }
  return out
}
/** ms between two bills leaving, for `count` bills */
export const billGap = (count: number) => Math.max(SAFE_FLIGHT.gap[0], Math.min(SAFE_FLIGHT.gap[1], SAFE_FLIGHT.stream / Math.max(1, count)))

export type Pt = { x: number; y: number }
export type BillPath = { from: Pt; via: Pt; ms: number; spin: number; seed: number }
/** a bill's arc from her (`from`) to the Cofre's mouth (`to`); rng: 0..1 */
export function billPath(from: Pt, to: Pt, rng: () => number = Math.random): BillPath {
  const [r0, r1] = SAFE_FLIGHT.rise, [f0, f1] = SAFE_FLIGHT.fly
  const via = { x: (from.x + to.x) / 2 + (rng() * 2 - 1) * SAFE_FLIGHT.side, y: Math.min(from.y, to.y) - (r0 + rng() * (r1 - r0)) }
  return { from: { x: from.x + (rng() * 2 - 1) * 12, y: from.y + (rng() * 2 - 1) * 10 }, via, ms: f0 + rng() * (f1 - f0), spin: (rng() < 0.5 ? -1 : 1) * (300 + rng() * 420), seed: rng() * Math.PI * 2 }
}
/** where a bill is at `k` (0 leaving her .. 1 in the Cofre), how it turns (deg), how big it is and how it flutters
 *  (-1..1); `to` is read again each frame, so it follows the Cofre */
export function billAt(p: BillPath, to: Pt, k: number) {
  const t = Math.max(0, Math.min(1, k))
  // it pops out quickly, hangs at the top of the arc and is pulled in faster and faster
  const u = t + 0.1 * Math.sin(2 * Math.PI * t)
  const a = (1 - u) * (1 - u), b = 2 * (1 - u) * u, c = u * u
  return {
    x: a * p.from.x + b * p.via.x + c * to.x,
    y: a * p.from.y + b * p.via.y + c * to.y,
    angle: p.spin * u,
    scale: t < 0.25 ? 0.55 + 1.8 * t : t > 0.8 ? 1 - (t - 0.8) * 2.4 : 1,
    flutter: Math.sin(t * Math.PI * 5 + p.seed),
  }
}
