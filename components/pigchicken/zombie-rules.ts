// Who decides about each zombie of the Pátio: the Casas de ópera and the Fábricas de mostarda have zombies of their
// own, and combat asks one place only. The first one that knows the zombie answers.
import type { Combat, Target, ZombieRules } from "@/lib/pigchicken/combat"

export type OwnedRules = ZombieRules & { mine: (t: Target) => boolean }
export function shareZombieRules(combat: Combat) {
  const all = new Map<string, OwnedRules>()
  const of = (t: Target) => { for (const r of all.values()) if (r.mine(t)) return r; return null }
  const rules: ZombieRules = {
    prey: t => of(t)?.prey(t) ?? null, bite: (t, at) => of(t)?.bite(t, at) ?? false, cured: t => of(t)?.cured(t) ?? false, beside: t => of(t)?.beside(t) ?? null,
  }
  return (who: string, r: OwnedRules | null) => {
    if (r) all.set(who, r); else all.delete(who)
    combat.setZombieRules(all.size ? rules : null)
  }
}
export type SetZombieRules = ReturnType<typeof shareZombieRules>
