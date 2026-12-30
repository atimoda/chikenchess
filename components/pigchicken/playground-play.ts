// The Parquinho toys in the world (lib/pigchicken/playground.ts + playground-store.ts):
// - Updates moving DOM colliders each frame for swing seats and seesaw planks (`data-chicken-line`)
// - Feeds local players, bots, chicks and online players (with their body weights) into the physics step
// - Handles Usar (E) on swings (sit/dismount), left/right pumping with inertia + 360° loops, and jump launch
// - Applies seesaw catapult launches and slide chute acceleration
// - Triggers subtle jolt feedback when landing on or grabbing Trepa-trepa bars
import type { ChickenEngine } from "@/lib/chicken/engine"
import { CHICKEN_PARAMS } from "@/lib/chicken/params"
import { speciesParams, type BirdSpecies } from "@/lib/chicken/species"
import type { FrameInput } from "@/lib/pigchicken/combat"
import { liveCamera } from "@/lib/pigchicken/live-camera"
import {
  formatColliderLines, nearSwingSeat, seesawGeometry, seesawPlank, seesawSurfaceY, slideChuteSlopeAt,
  standingOnSwingSeat, swingGeometry, swingJumpVelocity, swingSeatPose,
} from "@/lib/pigchicken/playground"
import {
  STARFLYER_BOARD_R, starFlyerCameraTarget, starFlyerChairPose, starFlyerDismountVelocity,
  starFlyerGeometry, starFlyerJumpVelocity,
} from "@/lib/pigchicken/starflyer"
import {
  FERRIS_BOARD_R, ferrisCabinPose, ferrisCameraTarget, ferrisDismountVelocity, ferrisGeometry, ferrisJumpVelocity,
} from "@/lib/pigchicken/ferriswheel"
import {
  COASTER_BOARD_R, coasterCameraTarget, coasterCarPoses, coasterDismountVelocity, coasterHitVelocity, coasterJumpVelocity,
} from "@/lib/pigchicken/rollercoaster"
import {
  coasterRiddenBy, coastersSeen, ferrisRiddenBy, ferrisWheelsSeen, getOffCoaster, getOffFerris, getOffStarFlyer,
  getOffSwing, getOnCoaster, getOnFerris, getOnStarFlyer, getOnSwing, inputCoaster, inputFerris, inputStarFlyer,
  joltMonkeyBars, monkeysSeen, pumpSwing, seesawsSeen, slidesSeen, starFlyerRiddenBy, starFlyersSeen, stepPlayground,
  swingRiddenBy, swingsSeen,
} from "@/lib/pigchicken/playground-store"

// Minimalist Usar hint shown above an interactive swing or Star Flyer seat (`key` = bound Use key, `leave` = seated)
export const swingHints = new Map<string, { x: number; y: number; key: string; leave: boolean; by: string }>()

export type ToyRide = { kind: 'swing' | 'flyer' | 'ferris'; id: string }

type WorldActor = {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  weight: number
  grounded: boolean
  diving: boolean
  state: string
}

const actorOf = (id: string, e: ChickenEngine): WorldActor => {
  const st = e.getMotionState()
  return {
    id,
    x: st.x + liveCamera.x,
    y: st.y - liveCamera.y,
    vx: st.vx,
    vy: st.vy,
    weight: st.weight || CHICKEN_PARAMS.weight,
    grounded: st.grounded,
    diving: e.diving() || st.state === 'fastFall',
    state: st.state,
  }
}

export function bindPlaygroundPlay(o: {
  engines: () => [string, ChickenEngine][]
  /** Chicks (local flock) — they also have weight on seesaws and stand on swings/slides */
  chicks?: () => readonly ChickenEngine[]
  /** Remote online chickens (world coords, vx/vy, species) */
  others: () => readonly { x: number; y: number; vx?: number; vy?: number; species?: BirdSpecies; state?: string }[]
  present?: (pid: number) => boolean
}) {
  const jumped = new Map<string, boolean>()
  const prevAir = new Map<string, { grounded: boolean; vy: number; cling: boolean; peakY: number; diveT: number }>()
  const boardFace = new Map<string, 1 | -1>()
  const coasterHitCd = new Map<string, number>()
  const swingNodes = new Map<string, HTMLElement | null>()
  const seesawNodes = new Map<string, HTMLElement | null>()
  const said = new Map<HTMLElement, string>()
  const setLine = (el: HTMLElement | null, val: string) => {
    if (!el || said.get(el) === val) return
    if (val) el.dataset.chickenLine = val
    else delete el.dataset.chickenLine
    said.set(el, val)
  }

  return {
    /** Once per frame, before player input: step swings & seesaws, apply catapults, slide slopes & update colliders. */
    step(dt: number) {
      swingHints.clear()
      const engines = o.engines()
      const chicks = o.chicks?.() ?? []

      const actors: WorldActor[] = []
      const engMap = new Map<string, ChickenEngine>()
      for (const [id, e] of engines) {
        engMap.set(id, e)
        actors.push(actorOf(id, e))
      }
      chicks.forEach((e, idx) => {
        const id = `chick:${idx}`
        engMap.set(id, e)
        actors.push(actorOf(id, e))
      })
      o.others().forEach((r, idx) => {
        const w = speciesParams(r.species, CHICKEN_PARAMS).weight
        const st = r.state ?? 'idle'
        const grounded = !['jump', 'fly', 'fastFall', 'held', 'cling'].includes(st)
        actors.push({
          id: `net:${idx}`,
          x: r.x,
          y: r.y,
          vx: r.vx ?? 0,
          vy: r.vy ?? 0,
          weight: w,
          grounded,
          diving: st === 'fastFall',
          state: st,
        })
      })

      // Detect newly landed impacts (including Chocar super-fall peak height) for seesaw slam/catapult, swing dive & monkeybars jolt
      const landImpact = new Map<string, number>()
      const divePeakY = new Map<string, number>()
      const newContact = new Set<string>()
      for (const a of actors) {
        const prev = prevAir.get(a.id)
        const cling = a.state === 'cling'
        let peakY = a.y
        let diveT = 0
        if (prev) {
          if (!a.grounded) {
            peakY = prev.grounded ? a.y : Math.min(prev.peakY, a.y)
            diveT = a.diving ? 0.12 : Math.max(0, prev.diveT - dt)
          } else {
            if (!prev.grounded && (prev.vy > 80 || prev.diveT > 0)) {
              landImpact.set(a.id, Math.max(prev.vy, prev.diveT > 0 ? 420 : 0))
              if (prev.diveT > 0 || a.state === 'brood') {
                if (prev.diveT > 0) divePeakY.set(a.id, prev.peakY)
              }
              newContact.add(a.id)
            } else if (!prev.cling && cling) {
              newContact.add(a.id)
            }
          }
        }
        prevAir.set(a.id, { grounded: a.grounded, vy: a.vy, cling, peakY, diveT })
      }

      // Subtle jolt when anyone lands on or grabs a Trepa-trepa
      if (newContact.size) {
        for (const m of monkeysSeen()) {
          for (const a of actors) {
            if (!newContact.has(a.id)) continue
            if (a.x >= m.box.x - 16 && a.x <= m.box.x + m.box.w + 16 && a.y >= m.box.y - 20 && a.y <= m.box.y + m.box.h + 10) {
              joltMonkeyBars(m.box.id, Math.min(1, 0.35 + (landImpact.get(a.id) ?? 160) / 700))
            }
          }
        }
      }

      const catapults = stepPlayground(dt, {
        present: o.present,
        riderWeight: who => {
          const colon = who.indexOf(':')
          const local = colon >= 0 ? who.slice(colon + 1) : who
          return engMap.get(local)?.getMotionState().weight ?? CHICKEN_PARAMS.weight
        },
        swingWalkers: (box, idx, seat) => {
          const g = swingGeometry(box, box.params.count)
          const pose = swingSeatPose(g.pivots[idx], g.barY, g.rope, g.seatHalf, seat.angle, seat.omega)
          if (!pose.upright) return []
          return actors
            .filter(a => a.state !== 'seat' && standingOnSwingSeat(pose.cx, pose.cy, g.seatHalf, a))
            .map(a => {
              const pk = divePeakY.get(a.id)
              const diveDropH = pk !== undefined ? Math.max(20, pose.cy - pk) : 0
              return { vx: a.vx, weight: a.weight, diveDropH, dx: a.x - pose.cx }
            })
        },
        seesawRiders: seen => {
          const g = seesawGeometry(seen.box)
          const out = []
          for (const a of actors) {
            if (!a.grounded || a.state === 'seat') continue
            const sy = seesawSurfaceY(g, seen.angle, a.x, 14)
            if (sy === null || Math.abs(a.y - sy) > 22) continue
            const pk = divePeakY.get(a.id)
            // Height of the super-fall relative to the seesaw center (and at least the actual fall distance)
            const diveDropH = pk !== undefined ? Math.max(20, g.py - pk, a.y - pk) : 0
            out.push({ id: a.id, dx: a.x - g.px, weight: a.weight, landVy: landImpact.get(a.id), diveDropH })
          }
          return out
        },
      })

      // Apply seesaw catapult launches to local engines & chicks
      if (catapults.length) {
        for (const c of catapults) {
          const eng = engMap.get(c.id)
          if (eng) eng.launch(c.vx, c.vy)
        }
      }

      // Roller coaster train ramming knockback: moving front-track cars shove non-seated characters hard
      for (const [k, rem] of coasterHitCd) {
        if (rem <= dt) coasterHitCd.delete(k)
        else coasterHitCd.set(k, rem - dt)
      }
      for (const rc of coastersSeen()) {
        if (Math.abs(rc.run.v) < 95) continue
        const cars = coasterCarPoses(rc.track, rc.box.params, rc.run.s, rc.run.v)
        for (const [id, eng] of engMap) {
          const a = actors.find(x => x.id === id)
          if (!a || a.state === 'seat' || a.state === 'portal' || a.state === 'portalArrival') continue
          const cdKey = `${rc.box.id}:${id}`
          if (coasterHitCd.has(cdKey)) continue
          const bodyY = a.y - 24
          for (const car of cars) {
            if (car.inBack) continue
            if (Math.hypot(a.x - car.x, bodyY - car.y) < 38) {
              const hit = coasterHitVelocity(car, a.x, a.y)
              eng.impulse(hit.vx, hit.vy, true)
              coasterHitCd.set(cdKey, 0.48)
              break
            }
          }
        }
      }

      // Apply slide chute slope acceleration to local players and chicks
      const slideList = slidesSeen()
      for (const [id, eng] of engMap) {
        if (!slideList.length) { eng.setGame({ slideSlope: null }); continue }
        const a = actors.find(x => x.id === id)
        let slope: { dir: 1 | -1; accel: number; maxSpeed?: number; slope?: number } | null = null
        if (a && a.grounded && a.state !== 'seat') {
          for (const sl of slideList) {
            const hit = slideChuteSlopeAt(sl, sl.params.flip, a)
            if (hit) { slope = hit; break }
          }
        }
        eng.setGame({ slideSlope: slope })
      }

      // Update moving DOM colliders for each swing seat
      for (const sw of swingsSeen()) {
        const g = swingGeometry(sw.box, sw.box.params.count)
        sw.seats.forEach((seat, idx) => {
          const k = `${sw.box.id}:${idx}`
          let node = swingNodes.get(k) ?? null
          if (!node || !node.isConnected) {
            node = document.querySelector<HTMLElement>(`[data-playground-swing="${CSS.escape(sw.box.id)}"][data-playground-seat="${idx}"]`)
            swingNodes.set(k, node)
          }
          const pose = swingSeatPose(g.pivots[idx], g.barY, g.rope, g.seatHalf, seat.angle, seat.omega)
          // While upright and unoccupied, the seat is a walkable one-way moving platform;
          // while occupied or swung past ~70°, hide its platform segment so nobody snags upside down
          if (!seat.rider && pose.upright) {
            const ax = pose.ax - sw.box.x, ay = pose.ay - sw.box.y
            const bx = pose.bx - sw.box.x, by = pose.by - sw.box.y
            const line: [number, number][] = ax <= bx ? [[ax, ay], [bx, by]] : [[bx, by], [ax, ay]]
            setLine(node, formatColliderLines([line]))
          } else {
            setLine(node, '')
          }
        })
      }

      // Update moving DOM colliders for each seesaw plank
      for (const ss of seesawsSeen()) {
        let node = seesawNodes.get(ss.box.id) ?? null
        if (!node || !node.isConnected) {
          node = document.querySelector<HTMLElement>(`[data-playground-seesaw="${CSS.escape(ss.box.id)}"]`)
          seesawNodes.set(ss.box.id, node)
        }
        const g = seesawGeometry(ss.box)
        const p = seesawPlank(g, ss.angle)
        const line: [number, number][] = [[p.ax - ss.box.x, p.ay - ss.box.y], [p.bx - ss.box.x, p.by - ss.box.y]]
        setLine(node, formatColliderLines([line]))
      }
    },

    /** Per local player: handle Usar on swing seats, pumping while seated, and jump launch / dismount. */
    player(local: string, eng: ChickenEngine, input: FrameInput & { grabHeld?: boolean }, key: string) {
      const take = () => { input.grab = false; input.grabReleased = false; if (input.grabHeld !== undefined) input.grabHeld = false }
      const a = eng.peekActions(), was = jumped.get(local) ?? false
      jumped.set(local, a.jump)

      const riding = swingRiddenBy(local)
      if (riding) {
        const g = swingGeometry(riding.box, riding.box.params.count)
        const pose = swingSeatPose(g.pivots[riding.index], g.barY, g.rope, g.seatHalf, riding.seat.angle, riding.seat.omega)
        const st = eng.getMotionState()
        const steer = (a.right ? 1 : 0) - (a.left ? 1 : 0)
        pumpSwing(local, steer, st.weight || CHICKEN_PARAMS.weight)
        swingHints.set(`${riding.box.id}:${riding.index}`, { x: pose.cx, y: pose.cy - 54, key, leave: true, by: local })

        if (a.jump && !was) {
          const left = getOffSwing(local)
          if (left) {
            const p = swingSeatPose(g.pivots[left.index], g.barY, g.rope, g.seatHalf, left.angle, left.omega)
            const v = swingJumpVelocity(g.rope, left.angle, left.omega)
            eng.launch(v.vx, v.vy, { x: p.footX - liveCamera.x, y: p.footY + liveCamera.y })
          }
          take()
          return
        }
        if (input.grab) {
          const left = getOffSwing(local)
          if (left) {
            const p = swingSeatPose(g.pivots[left.index], g.barY, g.rope, g.seatHalf, left.angle, left.omega)
            eng.launch(p.vx * 0.65, Math.min(-150, p.vy * 0.65 - 70), { x: p.footX - liveCamera.x, y: p.footY + liveCamera.y })
          }
          take()
          return
        }
        take()
        return
      }

      // Riding an Around the World Star Flyer double chair
      const flying = starFlyerRiddenBy(local)
      if (flying) {
        const g = starFlyerGeometry(flying.box, flying.box.params.chainLength)
        const steer = (a.right ? 1 : 0) - (a.left ? 1 : 0)
        const climb = (a.up ? 1 : 0) - (a.crouch ? 1 : 0)
        inputStarFlyer(local, { steer, climb, boost: a.run })

        if (a.jump && !was) {
          const left = getOffStarFlyer(local)
          if (left) {
            const crownVy = -g.travelPx * left.heightVel
            const pose = starFlyerChairPose(g, left.box.params.pairs, left.pairIndex, left.height, left.spin, left.omega, left.flare, crownVy)
            const slot = pose.slots[left.slot]
            const v = starFlyerJumpVelocity(pose, left.omega)
            eng.launch(v.vx, v.vy, { x: slot.x - liveCamera.x, y: slot.y + liveCamera.y })
          }
          take()
          return
        }
        if (input.grab) {
          const left = getOffStarFlyer(local)
          if (left) {
            const crownVy = -g.travelPx * left.heightVel
            const pose = starFlyerChairPose(g, left.box.params.pairs, left.pairIndex, left.height, left.spin, left.omega, left.flare, crownVy)
            const slot = pose.slots[left.slot]
            const v = starFlyerDismountVelocity(pose, left.omega)
            eng.launch(v.vx, v.vy, { x: slot.x - liveCamera.x, y: slot.y + liveCamera.y })
          }
          take()
          return
        }
        take()
        return
      }

      // Riding a Ferris wheel gondola
      const wheeling = ferrisRiddenBy(local)
      if (wheeling) {
        const g = ferrisGeometry(wheeling.box)
        const steer = (a.right ? 1 : 0) - (a.left ? 1 : 0)
        const climb = (a.up ? 1 : 0) - (a.crouch ? 1 : 0)
        inputFerris(local, { steer, climb, boost: a.run })

        if (a.jump && !was) {
          const left = getOffFerris(local)
          if (left) {
            const pose = ferrisCabinPose(g, left.box.params.cabins, left.cabinIndex, left.spin, left.omega, left.rock, left.rockVel)
            const slot = pose.slots[left.slot]
            const v = ferrisJumpVelocity(pose)
            eng.launch(v.vx, v.vy, { x: slot.x - liveCamera.x, y: slot.y + liveCamera.y })
          }
          take()
          return
        }
        if (input.grab) {
          const left = getOffFerris(local)
          if (left) {
            const pose = ferrisCabinPose(g, left.box.params.cabins, left.cabinIndex, left.spin, left.omega, left.rock, left.rockVel)
            const slot = pose.slots[left.slot]
            const v = ferrisDismountVelocity(pose)
            eng.launch(v.vx, v.vy, { x: slot.x - liveCamera.x, y: slot.y + liveCamera.y })
          }
          take()
          return
        }
        take()
        return
      }

      // Riding a Roller Coaster car
      const coasting = coasterRiddenBy(local)
      if (coasting) {
        const steer = (a.right ? 1 : 0) - (a.left ? 1 : 0)
        inputCoaster(local, { steer, boost: a.run })

        if (a.jump && !was) {
          const left = getOffCoaster(local)
          if (left) {
            const cars = coasterCarPoses(left.track, left.box.params, left.s, left.v)
            const car = cars[left.carIndex]
            if (car) {
              const v = coasterJumpVelocity(car)
              eng.launch(v.vx, v.vy, { x: car.seatX - liveCamera.x, y: car.seatY + liveCamera.y })
            }
          }
          take()
          return
        }
        if (input.grab) {
          const left = getOffCoaster(local)
          if (left) {
            const cars = coasterCarPoses(left.track, left.box.params, left.s, left.v)
            const car = cars[left.carIndex]
            if (car) {
              const v = coasterDismountVelocity(car)
              eng.launch(v.vx, v.vy, { x: car.seatX - liveCamera.x, y: car.seatY + liveCamera.y })
            }
          }
          take()
          return
        }
        take()
        return
      }

      const b = actorOf(local, eng)
      if (b.state === 'seat') return

      // Find nearest free swing seat, Star Flyer chair, Ferris wheel cabin, or Roller Coaster car within reach
      let best: { kind: 'swing' | 'flyer' | 'ferris' | 'coaster'; id: string; index: number; dist: number; cx: number; cy: number } | null = null
      for (const sw of swingsSeen()) {
        const g = swingGeometry(sw.box, sw.box.params.count)
        sw.seats.forEach((seat, idx) => {
          if (seat.rider) return
          const pose = swingSeatPose(g.pivots[idx], g.barY, g.rope, g.seatHalf, seat.angle, seat.omega)
          if (!pose.upright || !nearSwingSeat(pose.cx, pose.cy, g.seatHalf, b)) return
          const d = Math.hypot(b.x - pose.cx, b.y - pose.cy)
          if (!best || d < best.dist) best = { kind: 'swing', id: sw.box.id, index: idx, dist: d, cx: pose.cx, cy: pose.cy }
        })
      }
      for (const sf of starFlyersSeen()) {
        const g = starFlyerGeometry(sf.box, sf.box.params.chainLength)
        const pairs = sf.box.params.pairs
        for (let pairIdx = 0; pairIdx < pairs; pairIdx++) {
          const s0 = pairIdx * 2, s1 = s0 + 1
          const freeSlot = !sf.run.riders[s0] ? s0 : !sf.run.riders[s1] ? s1 : -1
          if (freeSlot < 0) continue
          const pose = starFlyerChairPose(g, pairs, pairIdx, sf.run.height, sf.run.spin, sf.run.omega, sf.run.flare)
          const d = Math.hypot(b.x - pose.chairX, b.y - pose.chairY)
          if (d > STARFLYER_BOARD_R) continue
          // Slight preference for front-facing chairs when several overlap near the boarding deck
          const score = d - (pose.inFront ? 8 : 0)
          if (!best || score < best.dist) {
            best = { kind: 'flyer', id: sf.box.id, index: freeSlot, dist: score, cx: pose.chairX, cy: pose.chairY }
          }
        }
      }
      for (const fw of ferrisWheelsSeen()) {
        const g = ferrisGeometry(fw.box)
        const cabins = fw.box.params.cabins
        for (let cabinIdx = 0; cabinIdx < cabins; cabinIdx++) {
          const s0 = cabinIdx * 2, s1 = s0 + 1
          const freeSlot = !fw.run.riders[s0] ? s0 : !fw.run.riders[s1] ? s1 : -1
          if (freeSlot < 0) continue
          const pose = ferrisCabinPose(g, cabins, cabinIdx, fw.run.spin, fw.run.omega, fw.run.rock[cabinIdx] ?? 0, fw.run.rockVel[cabinIdx] ?? 0)
          const d = Math.hypot(b.x - pose.cabinX, b.y - pose.cabinY)
          if (d > FERRIS_BOARD_R) continue
          if (!best || d < best.dist) {
            best = { kind: 'ferris', id: fw.box.id, index: freeSlot, dist: d, cx: pose.cabinX, cy: pose.cabinY }
          }
        }
      }
      for (const rc of coastersSeen()) {
        const cars = coasterCarPoses(rc.track, rc.box.params, rc.run.s, rc.run.v)
        for (let carIdx = 0; carIdx < cars.length; carIdx++) {
          if (rc.run.riders[carIdx]) continue
          const car = cars[carIdx]
          if (car.inBack) continue
          const d = Math.hypot(b.x - car.x, b.y - car.y)
          if (d > COASTER_BOARD_R) continue
          if (!best || d < best.dist) {
            best = { kind: 'coaster', id: rc.box.id, index: carIdx, dist: d, cx: car.x, cy: car.y }
          }
        }
      }
      if (!best) return
      const pick = best as { kind: 'swing' | 'flyer' | 'ferris' | 'coaster'; id: string; index: number; dist: number; cx: number; cy: number }
      const hk = `${pick.kind}:${pick.id}:${pick.index}`
      if (!swingHints.has(hk)) swingHints.set(hk, { x: pick.cx, y: pick.cy - 44, key, leave: false, by: local })
      if (input.grab) {
        const face: 1 | -1 = eng.getMotionState().face < 0 ? -1 : 1
        if (pick.kind === 'swing') getOnSwing(pick.id, pick.index, local, face)
        else if (pick.kind === 'flyer') { boardFace.set(local, face); getOnStarFlyer(pick.id, pick.index, local) }
        else if (pick.kind === 'ferris') { boardFace.set(local, face); getOnFerris(pick.id, pick.index, local) }
        else getOnCoaster(pick.id, pick.index, local)
        take()
      }
    },

    /** The toy a local player rides now (a swing, a Star Flyer, a Ferris wheel), or null: the bots of that screen
     *  follow their owner onto it (lib/chicken/bot-brain.ts, Entra no brinquedo). */
    ride(local: string): ToyRide | null {
      const sw = swingRiddenBy(local)
      if (sw) return { kind: 'swing', id: sw.box.id }
      const f = starFlyerRiddenBy(local)
      if (f) return { kind: 'flyer', id: f.box.id }
      const fw = ferrisRiddenBy(local)
      if (fw) return { kind: 'ferris', id: fw.box.id }
      return null
    },

    /** Where a bot goes to get on this toy: its free seat nearest to the bot (world feet), and whether Usar takes a
     *  seat there now. null: no seat free (or the toy is gone). */
    boardSpot(ride: ToyRide, eng: ChickenEngine): { x: number; y: number; near: boolean } | null {
      const b = actorOf('', eng)
      let best: { x: number; y: number; near: boolean; d: number } | null = null
      const take = (x: number, y: number, near: boolean) => { const d = Math.hypot(b.x - x, b.y - y); if (!best || d < best.d) best = { x, y, near, d } }
      if (ride.kind === 'swing') {
        const sw = swingsSeen().find(v => v.box.id === ride.id)
        if (sw) {
          const g = swingGeometry(sw.box, sw.box.params.count)
          sw.seats.forEach((seat, idx) => {
            if (seat.rider) return
            const pose = swingSeatPose(g.pivots[idx], g.barY, g.rope, g.seatHalf, seat.angle, seat.omega)
            if (pose.upright) take(pose.cx, pose.cy, nearSwingSeat(pose.cx, pose.cy, g.seatHalf, b))
          })
        }
      } else if (ride.kind === 'flyer') {
        const sf = starFlyersSeen().find(v => v.box.id === ride.id)
        if (sf) {
          const g = starFlyerGeometry(sf.box, sf.box.params.chainLength), pairs = sf.box.params.pairs
          for (let i = 0; i < pairs; i++) {
            if (sf.run.riders[i * 2] && sf.run.riders[i * 2 + 1]) continue
            const pose = starFlyerChairPose(g, pairs, i, sf.run.height, sf.run.spin, sf.run.omega, sf.run.flare)
            take(pose.chairX, pose.chairY, Math.hypot(b.x - pose.chairX, b.y - pose.chairY) <= STARFLYER_BOARD_R)
          }
        }
      } else {
        const fw = ferrisWheelsSeen().find(v => v.box.id === ride.id)
        if (fw) {
          const g = ferrisGeometry(fw.box), cabins = fw.box.params.cabins
          for (let i = 0; i < cabins; i++) {
            if (fw.run.riders[i * 2] && fw.run.riders[i * 2 + 1]) continue
            const pose = ferrisCabinPose(g, cabins, i, fw.run.spin, fw.run.omega, fw.run.rock[i] ?? 0, fw.run.rockVel[i] ?? 0)
            take(pose.cabinX, pose.cabinY, Math.hypot(b.x - pose.cabinX, b.y - pose.cabinY) <= FERRIS_BOARD_R)
          }
        }
      }
      const out = best as { x: number; y: number; near: boolean } | null
      return out ? { x: out.x, y: out.y, near: out.near } : null
    },

    /** Seat pose for a local player sitting on a swing, Star Flyer, Ferris wheel, or Roller Coaster. */
    seat(local: string): { x: number; y: number; face: number; rot: number; keepJump: boolean } | null {
      const r = swingRiddenBy(local)
      if (r) {
        const g = swingGeometry(r.box, r.box.params.count)
        const pose = swingSeatPose(g.pivots[r.index], g.barY, g.rope, g.seatHalf, r.seat.angle, r.seat.omega)
        return { x: pose.footX, y: pose.footY, face: r.seat.face, rot: pose.rot, keepJump: true }
      }
      const f = starFlyerRiddenBy(local)
      if (f) {
        const g = starFlyerGeometry(f.box, f.box.params.chainLength)
        const crownVy = -g.travelPx * f.run.heightVel
        const pose = starFlyerChairPose(
          g, f.box.params.pairs, f.pairIndex, f.run.height, f.run.spin, f.run.omega, f.run.flare, crownVy,
          f.box.params.flipOnTurn, boardFace.get(local) ?? 1,
        )
        const slot = pose.slots[f.slot]
        return { x: slot.x, y: slot.y, face: slot.face, rot: pose.rot, keepJump: true }
      }
      const fw = ferrisRiddenBy(local)
      if (fw) {
        const g = ferrisGeometry(fw.box)
        const pose = ferrisCabinPose(
          g, fw.box.params.cabins, fw.cabinIndex, fw.run.spin, fw.run.omega, fw.run.rock[fw.cabinIndex] ?? 0, fw.run.rockVel[fw.cabinIndex] ?? 0,
          fw.box.params.flipOnTurn, boardFace.get(local) ?? 1,
        )
        const slot = pose.slots[fw.slot]
        return { x: slot.x, y: slot.y, face: slot.face, rot: pose.rock, keepJump: true }
      }
      const rc = coasterRiddenBy(local)
      if (rc) {
        const cars = coasterCarPoses(rc.track, rc.box.params, rc.run.s, rc.run.v)
        const car = cars[rc.carIndex]
        if (car) return { x: car.seatX, y: car.seatY, face: car.face, rot: car.rot, keepJump: true }
      }
      return null
    },

    /** Scenic camera effect targets while riding a Star Flyer, Ferris wheel, or Roller Coaster. */
    camera(local: string): { zoomMult: number; focusX: number; lookDown: number; smooth: number } | null {
      const f = starFlyerRiddenBy(local)
      if (f) {
        const g = starFlyerGeometry(f.box, f.box.params.chainLength)
        const pose = starFlyerChairPose(g, f.box.params.pairs, f.pairIndex, f.run.height, f.run.spin, f.run.omega, f.run.flare)
        return starFlyerCameraTarget(f.box.params, g, f.run.height, f.run.omega, pose.chairX)
      }
      const fw = ferrisRiddenBy(local)
      if (fw) {
        const g = ferrisGeometry(fw.box)
        const pose = ferrisCabinPose(g, fw.box.params.cabins, fw.cabinIndex, fw.run.spin, fw.run.omega, fw.run.rock[fw.cabinIndex] ?? 0, fw.run.rockVel[fw.cabinIndex] ?? 0)
        return ferrisCameraTarget(fw.box.params, g, pose)
      }
      const rc = coasterRiddenBy(local)
      if (rc) {
        const cars = coasterCarPoses(rc.track, rc.box.params, rc.run.s, rc.run.v)
        const car = cars[rc.carIndex]
        if (car) return coasterCameraTarget(rc.box.params, rc.box, rc.track, car)
      }
      return null
    },
  }
}
