// The game's own world drawing (components/pigchicken/draw/world.ts) over the lab's situations: a Combat with only what
// they have in it.
import { drawWorld } from "@/components/pigchicken/draw/world"
import type { DirectView } from "@/components/pigchicken/draw/gl/layer"
import type { Combat } from "@/lib/pigchicken/combat"
import { EnemyEffects } from "@/lib/pigchicken/enemy-effects"
import type { Sim } from "./scenes"

const music = { beatPhase: 0, beat: 0, time: 0 }, none = { pieces: [] }, clear = {}
const view = { x: -20000, y: -5000, w: 40000, h: 10000 }
export function drawGameWorld(ctx: CanvasRenderingContext2D, sim: Sim, direct: DirectView) {
  // (each fight of the scene has its own blood; the game keeps it all in one place)
  const fx = new EnemyEffects(), all = sim.effects
  if (all.length) fx.settings = all[0].settings
  for (const k of ["drops", "stains", "feathers", "bodies", "pieces"] as const) (fx[k] as unknown[]) = all.flatMap(e => e[k] as unknown[])
  const has: Record<string, unknown> = { targets: [...sim.aliens, ...sim.fighters.map(f => f.t)], critters: sim.people, enemyEffects: fx, music, headgear: none, zoneEffectsAt: () => clear }
  const combat = new Proxy(has, { get: (o, k) => o[k as string] ?? [] }) as unknown as Combat
  drawWorld(ctx, combat, 0, view, undefined, undefined, undefined, undefined, direct)
}
