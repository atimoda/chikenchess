// A demonstration gets its own loadout and effects. It never steps the lobby's combat or registers its actors.
import type { ChickenEngine } from "@/lib/chicken/engine"
import { createCombat, type Box, type FrameInput, type MusicOut, type ShotRoom } from "@/lib/pigchicken/combat"
import type { GhostHeld } from "@/lib/pigchicken/ghosts"
import { heldItemPose } from "@/lib/pigchicken/held-pose"
import { bowArm, loadItems, VIOLIN_BOW_X, type ItemId } from "@/lib/pigchicken/items"
import type { Zone } from "@/lib/pigchicken/music"
import { playWeaponSound } from "@/lib/pigchicken/sfx"
import { liveZoneEffectsAt } from "@/lib/pigchicken/zone-physics"
import { WORLD_GROUND_Y } from "@/lib/pigchicken/world"
import { rigSwing } from "./draw/effects"

type ItemFrame = { camX: number; camY: number; boxes: Box[]; dt: number; zone: (x: number, y: number) => Zone }
const IDLE: FrameInput = { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }

export function createGhostItem(eng: ChickenEngine, item: ItemId, out: MusicOut, room: ShotRoom | null) {
  const combat = createCombat()
  combat.setItems(loadItems())
  combat.give(item)
  combat.sounds.length = 0
  combat.setMusicOut(out)
  combat.setPlayerRoom("p1", room)
  combat.setZoneEffects(liveZoneEffectsAt)
  let previous: GhostHeld = {}
  let time = 0
  let last: { frame: ItemFrame; angle: number } | undefined
  const drive = (f: ItemFrame, angle: number, input: FrameInput) => {
    const st = eng.getMotionState()
    const world = (p: { x: number; y: number }) => ({ x: p.x + f.camX, y: p.y - f.camY })
    const body = { ...st, ...world(st), state: st.state === "cling" && st.networkAnimation === "brood" ? "brood" : st.state }
    combat.music.setZone(f.zone(body.x, body.y - 90 * body.scale))
    if (!last) combat.music.step(0)
    const d = combat.def()
    combat.step(f.dt, body, world(eng.getState().shoulder), world(eng.heldPoint(angle, d.muzzleX, d.muzzleY)), angle, input, f.boxes,
      WORLD_GROUND_Y, (vx, vy) => eng.impulse(vx, vy), { lunge: (vx, vy) => eng.lunge(vx, vy), hand: world(eng.rigPoint("hand")), throwOrigin: world(eng.heldPoint(angle, 0, 0)) })
    combat.music.events.length = 0
  }
  return {
    combat,
    step(f: ItemFrame, actions: GhostHeld, aim?: number) {
      const angle = aim === undefined ? (eng.getMotionState().face < 0 ? Math.PI : 0) : aim * Math.PI / 180
      const moves = { walk: !!(actions.left || actions.right), brood: !!actions.down, crouch: !!actions.crouch, jump: !!actions.jump, run: !!actions.run }
      const input: FrameInput = {
        ...IDLE, moves, fire: !!actions.fire, firePressed: !!actions.fire && !previous.fire, melee: !!actions.melee && !previous.melee, meleeHeld: actions.melee ? 'press' : null,
        throwHeld: !!actions.throw, throwReleased: !actions.throw && !!previous.throw, reload: !!actions.reload && !previous.reload,
      }
      time += f.dt
      drive(f, angle, input)
      last = { frame: f, angle }
      const bow = combat.beam && bowArm(combat.def()) ? { x: VIOLIN_BOW_X, stroke: 0.5 - 0.5 * Math.cos(time * Math.PI / combat.music.secondsPerBeat()) } : null
      eng.setSwing(rigSwing(combat.swing))
      eng.setHeld(heldItemPose(combat, time * 1000, bow, eng.getMotionState().face))
      eng.setGame({ aimFace: aim === undefined ? null : Math.cos(angle) < 0 ? -1 : 1, throwHeld: input.throwHeld, throwCharging: combat.throwCharge > 0 })
      for (const event of combat.sounds.splice(0)) playWeaponSound(event.kind, event.item)
      previous = actions
    },
    stop() {
      if (last) drive({ ...last.frame, dt: 0 }, last.angle, { ...IDLE, cancelFire: true, deselect: true })
      eng.setSwing(null)
      eng.setHeld(null)
      eng.setGame({ aimFace: null, throwHeld: false, throwCharging: false })
    },
  }
}
