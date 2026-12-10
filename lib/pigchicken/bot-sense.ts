// What a bot (lib/chicken/bot-brain.ts) knows of the Pátio's items and enemies: which items each mode goes for,
// which enemies it shoots and whether a shot reaches them. Pure; the Parquinho gathers the world with it each frame.
import type { BotMode } from '../chicken/lobby'
import { itemGroup } from './inventory'
import type { ItemDef, ItemId } from './items'

export type BotItemKind = 'instrument' | 'firearm'

// An instrument it can carry and play, or a firearm (Pistola, Submetralhadora, Rifle, Escopeta, Sniper,
// Lança-foguetes): a weapon with a magazine that shoots on a press. Not the staffs, the thrown ones, the charged
// ones (Arco, Granada), the Gaiolas nor the utilities.
export function botItemKind(id: ItemId, d: Pick<ItemDef, 'instrument' | 'meleeOnly' | 'mag' | 'fireMode'>): BotItemKind | null {
  if (d.meleeOnly || d.mag <= 0) return null
  if (d.instrument) return 'instrument'
  return itemGroup(id, false) === 1 && d.fireMode !== 'charge' ? 'firearm' : null
}

export const botWants = (mode: BotMode): BotItemKind | null => (mode === 'musical' ? 'instrument' : mode === 'damage' ? 'firearm' : null)

// The enemies a bot shoots: aliens, zombies and the undead that got up, alive and not converted nor shielded whole.
export function botFoe(t: { kind: string; deadT: number; state: string; hp: number; shield?: number; data?: unknown }): boolean {
  if (t.deadT > 0 || t.hp <= 0 || t.state === 'dead' || t.state === 'converted' || (t.shield ?? 0) >= 1) return false
  if (t.kind === 'alien' || t.kind === 'zombie') return true
  if (t.kind !== 'undead') return false
  const phase = (t.data as { phase?: string } | undefined)?.phase
  return phase === 'rise' || phase === 'walk'
}

type ShotBox = { l: number; t: number; r: number; b: number; shots?: boolean; notes?: boolean }
// Whether something stops a shot between two points: a note only stops at what stops notes, a bullet at everything
// that does not let shots through (as the combat's own shots do).
export function shotBlocked(boxes: readonly ShotBox[], x1: number, y1: number, x2: number, y2: number, note: boolean): boolean {
  const dx = x2 - x1, dy = y2 - y1
  for (const b of boxes) {
    if (note ? b.notes !== true : b.shots === false) continue
    // the segment against the box (slabs)
    let t0 = 0, t1 = 1, hit = true
    for (const [p, d, lo, hi] of [[x1, dx, b.l, b.r], [y1, dy, b.t, b.b]] as const) {
      if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) { hit = false; break } }
      else {
        const a = (lo - p) / d, c = (hi - p) / d
        t0 = Math.max(t0, Math.min(a, c)); t1 = Math.min(t1, Math.max(a, c))
        if (t0 > t1) { hit = false; break }
      }
    }
    if (hit) return true
  }
  return false
}

// (hard: an Objeto duro, which no character passes through; the other floors let her up through them and, with
// Agachar + Pular, down)
type SolidBox = { l: number; t: number; r: number; b: number; hard?: boolean }
// the whole stretch of hard boxes side by side with this one (a floor made of several pieces is one floor)
function solidSpan(boxes: readonly SolidBox[], seed: SolidBox): { l: number; r: number } {
  let l = seed.l, r = seed.r
  for (let grew = true, n = 0; grew && n < 40; n++) {
    grew = false
    for (const b of boxes) {
      if (!b.hard || b.b < seed.t || b.t > seed.b) continue
      if (b.l < l && b.r >= l - 4) { l = b.l; grew = true }
      if (b.r > r && b.l <= r + 4) { r = b.r; grew = true }
    }
  }
  return { l, r }
}
// The hard thing over a bot at x, between its head (from) and the height it is going up to (to; y grows down): it
// can not jump through it, so it goes round one of its ends. null: nothing in the way (floating floors let her through).
export function roofOver(boxes: readonly SolidBox[], x: number, from: number, to: number): { l: number; r: number } | null {
  let best: SolidBox | null = null
  for (const b of boxes) if (b.hard && b.l <= x && b.r >= x && b.b <= from && b.b >= to - 4 && (!best || b.b > best.b)) best = b
  return best ? solidSpan(boxes, best) : null
}
// The hard floor a bot stands on at (x, y): it can not drop through it, so it walks off one of its ends.
export function floorUnder(boxes: readonly SolidBox[], x: number, y: number): { l: number; r: number } | null {
  const hit = boxes.find(b => !!b.hard && b.l <= x && b.r >= x && Math.abs(b.t - y) < 8)
  return hit ? solidSpan(boxes, hit) : null
}
