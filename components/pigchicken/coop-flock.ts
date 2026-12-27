// The birds of the layout's Galinheiros (lib/pigchicken/farm.ts) in the Parquinho: each one a chicken with the real
// movement engine, drawn as a Brazilian breed (lib/chicken/farm-hens.ts) and driven by the chicks' follow brain in its
// shy ways (chick-follow.ts, flockWays). They start in the coop's run when the Pátio opens and follow the first player of
// this screen from a distance; while that player is in a house, a Domo or a Quadra they wait by its door. In the Modo
// editor they stand in the coop. Like the NPCs, each browser runs its own.
import { createFollowBrain, flockWays, followStep, type FollowActions, type FollowBrain, type FollowWays } from "@/lib/chicken/chick-follow"
import { createChickenEngine, type ChickenEngine } from "@/lib/chicken/engine"
import { FARM_ROOSTER, farmBird, farmHen } from "@/lib/chicken/farm-hens"
import { coopSpot, defaultCoop } from "@/lib/pigchicken/farm"
import type { LayoutElement } from "@/lib/pigchicken/layout"
import { WORLD_GROUND_Y } from "@/lib/pigchicken/world"
import { stageHeight } from "@/lib/stage-size"

type Walls = { lo: number; hi: number; top?: number }
export type FlockFrame = {
  elements: readonly LayoutElement[]
  camX: number; camY: number; zoom: number; dt: number
  walls: Walls
  editing: boolean
  // whom they follow (world feet), or the door they wait at while she is inside
  leader: { x: number; y: number; vx: number; grounded: boolean; scale: number }
  // what the screen shows of the world
  view: { l: number; r: number }
}
type Bird = { eng: ChickenEngine; div: HTMLDivElement; breed: string; spot: string; brain: FollowBrain; actions: FollowActions }

export function createCoopFlock(host: HTMLElement) {
  const birds = new Map<string, Bird>()
  let editing = false
  const drop = (id: string) => { const b = birds.get(id); if (b) { b.eng.destroy(); b.div.remove(); birds.delete(id) } }
  const create = (id: string, breed: string, f: FlockFrame): Bird => {
    const div = document.createElement("div")
    div.dataset.patioHen = breed
    div.style.cssText = "position:absolute;inset:0;pointer-events:none"
    host.appendChild(div)
    const eng = createChickenEngine(div, { art: farmBird(breed), groundHeight: stageHeight() - WORLD_GROUND_Y - f.camY, fixedScale: true })
    eng.setGame({ gameMode: true })
    eng.setDevices([])
    const b: Bird = { eng, div, breed, spot: "", brain: createFollowBrain(), actions: {} }
    eng.setBot(() => b.actions)
    return b
  }
  const stand = (b: Bird, f: FlockFrame, x: number, y: number, ways: FollowWays) => {
    b.eng.placeAt(x - f.camX, y + f.camY - 1, f.leader.x < x ? -1 : 1)
    b.actions = {}; b.brain = createFollowBrain(Math.random, ways)
  }
  return {
    engines: () => [...birds.values()].map(b => b.eng),
    frame(f: FlockFrame) {
      const opened = f.editing && !editing
      editing = f.editing
      const live = new Set<string>()
      for (const el of f.elements) {
        if (el.kind !== "coop" || el.hidden) continue
        const coop = el.params.coop ?? defaultCoop(), of = coop.hens + coop.roosters, ways = flockWays(coop.keep)
        for (let n = 0; n < of; n++) {
          const id = `${el.id}:${n}`, breed = n < coop.hens ? farmHen(n) : FARM_ROOSTER
          live.add(id)
          let b = birds.get(id)
          if (b && b.breed !== breed) { drop(id); b = undefined }
          if (!b) { b = create(id, breed, f); birds.set(id, b) }
          const spot = `${el.x}:${el.y}:${el.w}:${el.h}:${coop.flip}:${of}`
          if (b.spot !== spot || opened) { b.spot = spot; const s = coopSpot(el, coop.flip, n, of); stand(b, f, s.x, s.y, ways) }
          b.eng.setBounds(f.walls)
          b.eng.setCameraZoom(f.zoom)
          const st = b.eng.getMotionState()
          if (f.editing || st.held || st.state.startsWith("portal")) { b.actions = {}; continue }
          const me = { x: st.x + f.camX, y: st.y - f.camY, vx: st.vx, grounded: st.grounded, scale: st.scale }
          const r = followStep(b.brain, me, f.leader, f.dt, Math.random, ways)
          b.actions = r.actions
          // left far behind: it comes back walking from past the side of the screen it was on
          if (r.lost) {
            const side = me.x < f.leader.x ? f.view.l - 120 - 70 * n : f.view.r + 120 + 70 * n
            stand(b, f, Math.max(f.walls.lo + f.camX + 60, Math.min(f.walls.hi + f.camX - 60, side)), WORLD_GROUND_Y, ways)
          }
        }
      }
      for (const id of [...birds.keys()]) if (!live.has(id)) drop(id)
    },
    dispose() { for (const id of [...birds.keys()]) drop(id) },
  }
}
