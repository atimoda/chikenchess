// Habilidades (Healer, Crowd Control, Tank, Fragger): the character selection's third diagram. Each ability bends the
// numbers of the character's class (Chi base × the class's factor, species.ts) by a percentage of its own, in
// proportion to the level it got: at Virtuoso its whole profile, at Avançado half of it, at Desastre nothing. The
// profiles roughly cancel out when the levels are split evenly, so an even split is close to the class as it is.
// Pure rules, no DOM.
import type { ChickenParams } from './params'
import { DEX_MAX, normalizeLevels } from './dexterity'

export const ROLE_IDS = ['healer', 'control', 'tank', 'fragger'] as const
export type RoleId = (typeof ROLE_IDS)[number]
// (the abilities keep their names in every language)
export const ROLE_LABEL: Record<RoleId, string> = { healer: 'Healer', control: 'Crowd Control', tank: 'Tank', fragger: 'Fragger' }

type NumKey = { [K in keyof ChickenParams]: ChickenParams[K] extends number ? K : never }[keyof ChickenParams]

// percent over the class's value at Virtuoso: +50 is 1.5×, -20 is 0.8×
export const ROLE_INFLUENCE: Record<RoleId, Partial<Record<NumKey, number>>> = {
  // sustains the team: little health of its own, but it comes back fast and soon; light and quick in the air
  healer: { maxHp: -20, regenRate: 60, regenDelay: -40, scale: -5, weight: -15, knockbackTaken: 10, walkSpeed: 5, airControl: 10 },
  // holds the field: hard to push around, controls the air, its charges (Brood + Jump) go further
  control: { knockbackTaken: -15, weight: 5, airControl: 20, jumpHeight: 10, superJump: 15, broodJumpBoost: 20, runBroodJumpBoost: 20, acceleration: 5 },
  // takes the hits: bigger, much more health, heavy, barely pushed, a stronger Guarda; slow to start, short jumps
  tank: { maxHp: 50, scale: 15, weight: 40, knockbackTaken: -40, guardBlock: 40, walkSpeed: -15, acceleration: -15, runMultiplier: -8, jumpHeight: -10, airControl: -10, regenRate: -10 },
  // goes for the kills: fast, quick to start and to stop, runs harder; smaller, lighter, fragile, pushed further
  fragger: { walkSpeed: 12, runMultiplier: 8, acceleration: 20, deceleration: 20, runBoost: 20, jumpHeight: 8, maxHp: -20, scale: -8, weight: -20, knockbackTaken: 20, regenRate: -30, regenDelay: 20 },
}

export type RoleLevels = Record<RoleId, number>

/** Levels (0..DEX_MAX each, dexterity.ts) in ROLE_IDS order, as an object. */
export const rolesOf = (levels: number[]): RoleLevels => Object.fromEntries(ROLE_IDS.map((id, i) => [id, levels[i] ?? 0])) as RoleLevels

/** The factor each number gets from the abilities (1: unchanged; never under 0.1). */
export function roleFactors(roles: RoleLevels | null): Partial<Record<NumKey, number>> {
  if (!roles) return {}
  const sum: Partial<Record<NumKey, number>> = {}
  for (const id of ROLE_IDS) {
    const w = Math.max(0, Math.min(DEX_MAX, roles[id] ?? 0)) / DEX_MAX
    if (!w) continue
    for (const [k, pct] of Object.entries(ROLE_INFLUENCE[id]) as [NumKey, number][]) sum[k] = (sum[k] ?? 0) + w * pct
  }
  const out: Partial<Record<NumKey, number>> = {}
  for (const [k, pct] of Object.entries(sum) as [NumKey, number][]) out[k] = Math.max(0.1, 1 + pct / 100)
  return out
}

/** A class's numbers (speciesParams' result) bent by the abilities; null leaves them as they are. */
export function roleParams(params: ChickenParams, roles: RoleLevels | null): ChickenParams {
  const f = roleFactors(roles)
  const keys = Object.keys(f) as NumKey[]
  if (!keys.length) return params
  const out = { ...params } as ChickenParams
  for (const k of keys) (out as Record<string, unknown>)[k] = (params[k] as number) * f[k]!
  // whole health points; a Guarda never blocks everything
  out.maxHp = Math.max(1, Math.round(out.maxHp))
  out.guardBlock = Math.min(95, out.guardBlock)
  return out
}

// ---------- online: Player 1's look carries the abilities to the others (the game server keeps short word keys) ----------
const NET_KEY = 'netRoles'
/** her look as it goes online, with the abilities' levels (healer-control-tank-fragger) when she has chosen them */
export function withNetRoles<T extends Record<string, string>>(look: T, roles: RoleLevels | null): T | (T & Record<string, string>) {
  if (!roles) return look
  return { ...look, [NET_KEY]: ROLE_IDS.map(id => Math.round(roles[id] ?? 0)).join('-') }
}
/** a look that came from another browser: the look without the key and the abilities it carried (null: none; the
 *  percentages of a browser not updated yet are read as levels) */
export function readNetRoles(look: Record<string, string> | null): { look: Record<string, string> | null; roles: RoleLevels | null } {
  if (!look || !(NET_KEY in look)) return { look, roles: null }
  const { [NET_KEY]: raw, ...rest } = look
  const parts = String(raw).split('-').map(Number)
  return { look: rest, roles: parts.length === ROLE_IDS.length && parts.every(Number.isFinite) ? rolesOf(normalizeLevels(parts, ROLE_IDS.length)) : null }
}
