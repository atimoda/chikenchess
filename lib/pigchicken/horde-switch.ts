// A horde button (Aliens or Zumbis) in "Modo switch" (Modo editor → Editar do botão): a melee hit turns it on
// (sunk into its base, bright blue) or off (raised, white). While it is on, it calls `count` creatures of its kind every
// `every` seconds, the first ones right when it is turned on, and none while the creatures alive in the world (aliens
// and zombies) are `max` or more (0: no limit); when there is room for fewer than `count`, it calls only those.
// The clock is the button's own (each step's dt, so a slow-motion zone slows it down too); each browser has its own
// (drawn in components/pigchicken/draw/creatures.ts, docs/mechanics/patio/enemies.md).

export const SWITCH_DEFAULTS = { count: 6, every: 10, max: 24 }
// the most called at once (the same cap as a horde asked of the lobby's owner, lib/pigchicken/net-world.ts cleanSpawn)
export const SWITCH_COUNT_MAX = 24
export const SWITCH_MAX_LIMIT = 60
// the steps of the "A cada" slider (seconds)
export const SWITCH_EVERY_STEPS = [1, 2, 3, 5, 8, 10, 15, 20, 30, 45, 60, 90, 120, 180, 300]

export type SwitchRules = { count: number; every: number; max: number }
// on: turned on; wait: s until it calls the next ones
export type HordeSwitch = SwitchRules & { on: boolean; wait: number }

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
// The saved values, cleaned (none: the default)
export const switchCountParam = (v: unknown) => num(v) ? Math.max(1, Math.min(SWITCH_COUNT_MAX, Math.round(v))) : undefined
export const switchEveryParam = (v: unknown) => num(v) ? Math.max(SWITCH_EVERY_STEPS[0], Math.min(SWITCH_EVERY_STEPS[SWITCH_EVERY_STEPS.length - 1], v)) : undefined
export const switchMaxParam = (v: unknown) => num(v) ? Math.max(0, Math.min(SWITCH_MAX_LIMIT, Math.round(v))) : undefined

export function switchRules(p: { autoCount?: number; autoEvery?: number; autoMax?: number }): SwitchRules {
  return {
    count: switchCountParam(p.autoCount) ?? SWITCH_DEFAULTS.count,
    every: switchEveryParam(p.autoEvery) ?? SWITCH_DEFAULTS.every,
    max: switchMaxParam(p.autoMax) ?? SWITCH_DEFAULTS.max,
  }
}

// New rules keep it on or off (a shorter wait cuts the time left to the new one); a new switch starts off
export function withSwitchRules(s: HordeSwitch | undefined, rules: SwitchRules): HordeSwitch {
  if (!s) return { ...rules, on: false, wait: 0 }
  Object.assign(s, rules)
  s.wait = Math.min(s.wait, s.every)
  return s
}

// a melee hit: on calls the first ones at once
export function toggleSwitch(s: HordeSwitch) {
  s.on = !s.on
  s.wait = 0
}

// How many it calls now (0: none), given how many creatures are alive in the world. A call with the world full is
// skipped (it waits for the next one).
export function stepSwitch(s: HordeSwitch, dt: number, alive: number): number {
  if (!s.on) return 0
  s.wait -= dt
  if (s.wait > 0) return 0
  s.wait = Math.max(0, s.wait + s.every)
  const room = s.max > 0 ? s.max - alive : s.count
  return Math.max(0, Math.min(s.count, room))
}
