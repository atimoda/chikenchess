// Piks: the Pátio's money (docs/mechanics/patio/piks.md). Green bills with the Pig's snout on them: one loose bill
// is 1 Pik, a pile on the floor is as thick as what it is worth. Picked up, they are not carried in the inventory:
// they go into the player's money bag, which hangs under her Gaiolas. When she dies (becomes a Filhote) the bag
// tears and everything she had flies out as bills that float down, for the others to catch in the air or to pick
// from the floor. Pure rules and numbers: lib/pigchicken/combat.ts applies them, components/pigchicken/draw/piks.ts
// draws them (art in lib/pigchicken/piks-art.ts).

export const PIKS_MAX = 999999 // what a bag holds
export const PIKS_PILE_MAX = 9999 // what one pile on the floor (a reward, a loose item of the layout) can be worth
export const PIKS_BAG_FULL = 1000 // from here on the bag looks full: only its number grows
export const PIKS_BURST_MAX = 60 // the bills that fly out of a torn bag, at most

// what each thing gives when nothing else was set for it (each one is edited where the thing is)
export const PIKS_REWARD = {
  loose: 10, // a Suporte de item or an Item solto with Piks
  chest: { simple: 25, legendary: 150 },
  song: 100, // a won song of a Jukebox or a Vitrola
  entity: 500, // an Entidade tuned
  chessTable: 200, // a match won at a Mesa de chickenchess
  // a zombie or an alien: `chance` in 100 of them leave Piks, from `min` to `max`; `converted`: also the ones
  // turned into musical souls by full harmony (off: only the ones brought down by damage)
  enemy: { chance: 3, min: 1, max: 10, converted: false },
  mineTitle: 50, // each title of a Campo minado round
  matchWin: 300, // each player of the team that won a Partida
} as const

const num = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
/** an amount of Piks that came from storage, the database or another browser: whole, from 0 to `max` */
export const cleanPiks = (v: unknown, fallback: number, max = PIKS_PILE_MAX) => Math.round(Math.max(0, Math.min(max, num(v, fallback))))

export type EnemyPiks = { chance: number; min: number; max: number; converted: boolean }
export const ENEMY_PIKS_MAX = 100 // the most one zombie or alien can leave
/** the enemies' rule, cleaned: a chance from 0 to 100, whole amounts from 1 to ENEMY_PIKS_MAX with min ≤ max */
export function cleanEnemyPiks(v: Partial<Record<keyof EnemyPiks, unknown>> | undefined): EnemyPiks {
  const d = PIKS_REWARD.enemy
  const amount = (x: unknown, f: number) => Math.max(1, cleanPiks(x, f, ENEMY_PIKS_MAX))
  const min = amount(v?.min, d.min)
  return { chance: Math.max(0, Math.min(100, num(v?.chance, d.chance))), min, max: Math.max(min, amount(v?.max, d.max)), converted: typeof v?.converted === 'boolean' ? v.converted : d.converted }
}
/** the Piks one enemy leaves: 0 for most of them (the chance), and for the converted ones unless the rule takes them too */
export function enemyDrop(rule: EnemyPiks, how: 'killed' | 'converted', rng: () => number = Math.random): number {
  if (how === 'converted' && !rule.converted) return 0
  if (rng() * 100 >= rule.chance) return 0
  return rule.min + Math.min(rule.max - rule.min, Math.floor(rng() * (rule.max - rule.min + 1)))
}

/** how many bills show under the top one of a pile worth `value`: none for a loose bill, then it thickens slowly */
export const pileLayers = (value: number) => (value <= 1 ? 0 : Math.max(1, Math.round(4.4 * Math.log10(value))))
/** how full a bag with `amount` looks, 0 to 1 */
export const bagFill = (amount: number) => (amount <= 0 ? 0 : Math.min(1, Math.sqrt(amount / PIKS_BAG_FULL)))
export const BAG_BILLS_MAX = 52
/** how many bills are drawn inside a bag with `amount`: one for each of the first few, then by how full it is */
export const bagBills = (amount: number) => (amount <= 6 ? Math.max(0, Math.floor(amount)) : Math.min(BAG_BILLS_MAX, Math.round(6 + bagFill(amount) * (BAG_BILLS_MAX - 6))))

/** `total` in `parts` whole amounts that differ by 1 at most (the bigger ones first); fewer parts than asked when there is not 1 for each */
export function splitPiks(total: number, parts: number): number[] {
  const t = Math.max(0, Math.floor(total)), n = Math.max(0, Math.min(Math.floor(parts), t))
  if (!n) return []
  const base = Math.floor(t / n), extra = t - base * n
  return Array.from({ length: n }, (_, i) => base + (i < extra ? 1 : 0))
}
/** what each bill that flies out of a torn bag with `total` is worth: one bill for each Pik, up to PIKS_BURST_MAX bills */
export const burstBills = (total: number) => splitPiks(total, PIKS_BURST_MAX)
/** a reward of `total` as the piles that jump out: a few loose bills for a small one, up to `max` piles for a big one */
export function rewardPiles(total: number, max = 5): number[] {
  const t = Math.max(0, Math.floor(total))
  return t ? splitPiks(t, Math.min(max, 1 + Math.ceil(Math.log10(t) * 1.5))) : []
}

// ---------- a bill in the air ----------
// vx: its sideways speed (px/s), which the air takes; t: s since it left; seed: its own flutter
export type BillFly = { vx: number; t: number; seed: number }
// up: how fast it leaves (px/s); side: how far to each side its speed goes; gravity brakes the way up; fall: how
// fast it comes down, floating; drag: what the air takes of its sideways speed each second; sway: the flutter's
// sideways speed and how many times it turns
export const BILL_FLY = { up: [520, 1040] as const, side: 460, gravity: 1150, fall: 78, drag: 1.1, sway: 95, swayFreq: 2.3, noPick: 0.35 }
/** a new bill leaving upwards, from behind the character; rng: 0..1 */
export function launchBill(rng: () => number = Math.random): { vy: number; fly: BillFly } {
  const [lo, hi] = BILL_FLY.up
  return { vy: -(lo + rng() * (hi - lo)), fly: { vx: (rng() * 2 - 1) * BILL_FLY.side, t: 0, seed: rng() * Math.PI * 2 } }
}
/** one step of a bill in the air: it rises against gravity, then floats down slowly, swaying to both sides */
export function stepBillFly(p: { x: number; y: number; vy: number; fly?: BillFly }, dt: number, gravity = 1) {
  const f = p.fly
  if (!f || dt <= 0) return
  f.t += dt
  p.vy += BILL_FLY.gravity * gravity * dt
  // coming down it floats: never faster than its own slow fall, which breathes with the flutter
  const falling = p.vy > 0, top = BILL_FLY.fall * Math.max(0.2, gravity) * (1 + 0.35 * Math.sin(f.t * BILL_FLY.swayFreq * 2 + f.seed))
  if (p.vy > top) p.vy = top
  f.vx *= Math.exp(-BILL_FLY.drag * dt)
  p.x += (f.vx + (falling ? Math.sin(f.t * BILL_FLY.swayFreq + f.seed) * BILL_FLY.sway : 0)) * dt
  p.y += p.vy * dt
}
/** how a bill in the air is drawn: its tilt (rad) and how much it bends, -1 to 1 */
export const billPose = (f: BillFly) => ({ angle: Math.sin(f.t * BILL_FLY.swayFreq + f.seed + 1.2) * 0.75 + f.vx * 0.0012, bend: Math.sin(f.t * BILL_FLY.swayFreq * 1.7 + f.seed * 2) })

// ---------- the money bag of a player ----------
// enterT: s since she got it (it comes in swinging, like a Gaiola); torn: s since it tore (-1: whole)
export type PikBag = { enterT: number; torn: number }
export const BAG_ENTER = 1.1
export const BAG_TORN_TIME = 2.8 // s the torn bag still hangs before it falls away
export const PIKS_LOST_GUARD = 8 // s after her bag tore in which she catches no bill in the air (the others do)
// piks: what she has; bag: null until her first Piks, and again after a torn one fell away; guard: s left of
// PIKS_LOST_GUARD; flash: s left of the glow of an amount that just came in. eggs: her ovos de ouro, in the cesto de
// ovos (basket: null until her first one; it comes in swinging like the bag; eggFlash: its glow)
export type Purse = { piks: number; bag: PikBag | null; guard: number; flash: number; eggs: number; basket: { enterT: number } | null; eggFlash: number }
export const newPurse = (): Purse => ({ piks: 0, bag: null, guard: 0, flash: 0, eggs: 0, basket: null, eggFlash: 0 })
export const EGGS_MAX = 99999 // what a cesto holds
export const PIKS_FLASH = 0.45
/** `amount` goes into the purse (the bag comes with her first Piks); returns what went in */
export function addPiks(p: Purse, amount: number): number {
  const add = Math.max(0, Math.min(PIKS_MAX - p.piks, Math.floor(amount)))
  if (!add) return 0
  p.piks += add
  if (!p.bag || p.bag.torn >= 0) p.bag = { enterT: 0, torn: -1 }
  p.flash = PIKS_FLASH
  return add
}
/** `amount` ovos de ouro go into her cesto (it comes with her first one); returns what went in */
export function addEggs(p: Purse, amount: number): number {
  const add = Math.max(0, Math.min(EGGS_MAX - p.eggs, Math.floor(amount)))
  if (!add) return 0
  p.eggs += add
  if (!p.basket) p.basket = { enterT: 0 }
  p.eggFlash = PIKS_FLASH
  return add
}
/** she died: the bag tears and what it had leaves it (the amount to turn into flying bills); 0: there was nothing in it */
export function tearBag(p: Purse): number {
  const lost = p.piks
  if (lost <= 0) return 0
  p.piks = 0; p.guard = PIKS_LOST_GUARD; p.flash = 0
  if (p.bag) p.bag.torn = 0
  return lost
}
export function stepPurse(p: Purse, dt: number) {
  p.guard = Math.max(0, p.guard - dt); p.flash = Math.max(0, p.flash - dt); p.eggFlash = Math.max(0, p.eggFlash - dt)
  if (p.basket) p.basket.enterT += dt
  if (!p.bag) return
  p.bag.enterT += dt
  if (p.bag.torn >= 0 && (p.bag.torn += dt) >= BAG_TORN_TIME) p.bag = null
}
/** how far in a bag just got is (0 outside the screen, 1 in its place) and the swing it comes in with (rad) */
export function bagEnter(enterT: number): { k: number; swing: number } {
  if (!(enterT < BAG_ENTER)) return { k: 1, swing: 0 }
  const u = Math.max(0, enterT / BAG_ENTER), k = 1 - Math.pow(1 - Math.min(1, u * 1.6), 3)
  return { k, swing: Math.sin(u * Math.PI * 3.5) * 0.28 * (1 - u) }
}

// the swing of the hanging bag: a long pendulum (slower and smaller than a Gaiola's), pushed by the camera
export type BagSway = { a: number; v: number }
export const BAG_SWAY = { freq: 3.3, damp: 0.95, gain: 0.00016, max: 0.2, kick: 0.5 }
export function bagSwayStep(s: BagSway, accel: number, dt: number) {
  const steps = Math.max(1, Math.ceil(dt / 0.008)), h = dt / steps
  for (let i = 0; i < steps; i++) {
    s.v += (-BAG_SWAY.freq * BAG_SWAY.freq * s.a - 2 * BAG_SWAY.damp * s.v + BAG_SWAY.gain * accel * BAG_SWAY.freq * BAG_SWAY.freq) * h
    s.a += s.v * h
  }
  if (Math.abs(s.a) > BAG_SWAY.max) { s.a = Math.sign(s.a) * BAG_SWAY.max; s.v *= -0.3 }
}

// ---------- Piks on their way from where they were picked to the bag (only what is seen: they already count) ----------
// (egg: ovos de ouro on their way to the cesto, not bills to the bag)
export type PikFlight = { owner: string; x: number; y: number; t: number; value: number; seed: number; egg?: boolean }
export const PIK_FLIGHT = 0.55
/** how many bills are seen flying to the bag for `value` Piks picked at once */
export const flightBills = (value: number) => Math.max(1, Math.min(6, 1 + Math.floor(Math.log2(Math.max(1, value)))))
export function stepPikFlights(list: PikFlight[], dt: number): PikFlight[] {
  const done: PikFlight[] = []
  for (let i = 0; i < list.length; i++) { const f = list[i]; f.t += dt; if (f.t >= PIK_FLIGHT) { done.push(f); list.splice(i--, 1) } }
  return done
}
/** where a flying bill is between `from` and `to` (screen px) at k 0..1: an arc that rises first; scale: it shrinks into the bag */
export function pikFlightPoint(from: { x: number; y: number }, to: { x: number; y: number }, k: number): { x: number; y: number; scale: number } {
  const u = Math.max(0, Math.min(1, k)), e = u * u * (3 - 2 * u), lift = Math.sin(u * Math.PI) * Math.min(90, 30 + Math.hypot(to.x - from.x, to.y - from.y) * 0.12)
  return { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e - lift, scale: 1 - 0.45 * e }
}
