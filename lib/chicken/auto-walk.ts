import type { ChickenAction } from './controls'

// Point-and-click (andar automático): the walk to a clicked spot, or to a portal's button.
// Only steering controls of her own call it off: a direction, Up or Jump. Crouch (Agachar), Run (Correr) and Brood
// (Chocar) change how she walks there (crouched, running, brooding) without cancelling it.
export const AUTO_WALK_CANCEL: readonly ChickenAction[] = ['left', 'right', 'up', 'jump']
export const cancelsAutoWalk = (action: ChickenAction) => AUTO_WALK_CANCEL.includes(action)

// She arrives when she is under the spot (tol), or, on the ground and moving toward it, when what she needs to brake
// (v² / 2·decel) covers what is left: letting go there stops her on the spot instead of sliding past it, which
// running would make long.
export function autoWalkArrived(dx: number, vx: number, decel: number, tol: number, grounded: boolean) {
  if (Math.abs(dx) < tol) return true
  if (!grounded || decel <= 0 || vx * dx <= 0) return false
  return (vx * vx) / (2 * decel) >= Math.abs(dx)
}

// In the air, going toward the spot, she stops pushing once the air's braking (v² / 2·decel) covers what is left: she
// comes down on the spot instead of flying over it (03/12). The walk goes on: pushing again if she falls short.
export function autoWalkAirCoast(dx: number, vx: number, decel: number) {
  return decel > 0 && vx * dx > 0 && (vx * vx) / (2 * decel) >= Math.abs(dx)
}

// The stuck check (barely moved in 0.3 s) waits while what she holds keeps her still on purpose: brooding with a
// brooding walk of 0, or crouched with a crouched speed of 0. Letting go, she goes on walking.
export function autoWalkHeldStill(grounded: boolean, brood: boolean, broodWalk: number, crouch: boolean, crouchSpeed: number) {
  return grounded && ((brood && broodWalk <= 0) || (!brood && crouch && crouchSpeed <= 0))
}

// The click against the line of her feet (02/12): above it she walks there holding Up, so she climbs whatever she can
// on the way; at it or below, holding Crouch (Agachar), so she walks crouched and climbs down the walls she can.
export type AutoWalkHold = 'up' | 'down'
export const autoWalkHold = (clickY: number, feetY: number): AutoWalkHold => clickY < feetY ? 'up' : 'down'

// Holding Up on the way, the walls she grabs: only one ahead of her (the way she walks), not past the spot, never the
// limits' walls (the screen's or the world's sides), never a box's side from inside the box (she walks on through
// it) and never one she was already on in this walk (round a room she would go up and down it forever).
export function autoWalkGrabs(o: { dir: number; toward: number; wallX: number; goalX: number; limit: boolean; seen: boolean; inside?: boolean }) {
  return !o.limit && !o.seen && !o.inside && o.dir !== 0 && o.toward === o.dir && (o.wallX - o.goalX) * o.dir <= 0
}

// A click made while she is grabbed on a wall (03/12). dx: from where she is on the wall to the click; out: the
// side of the wall she is on (the sign of its normal's x; 0 on a surface too flat to tell). The click near the wall
// (within `body`, her length, on her side of it, or `near` beyond it): she goes up or down it to the click's height
// and stays there, grabbed ('along'). Above her on her own side, further from the wall: climbing would take her the
// wrong way, so she lets go and walks there holding Up ('drop'). Anything else (beyond the wall, or below her): she
// goes on along the wall like on one grabbed on the way ('walk').
export type AutoWalkFromWall = 'along' | 'drop' | 'walk'
export function autoWalkFromWall(o: { dx: number; out: number; hold: AutoWalkHold; body: number; near: number }): AutoWalkFromWall {
  if (o.out === 0) return 'walk'
  const side = o.dx * o.out
  if (side >= 0 ? side < o.body : -side < o.near) return 'along'
  return o.hold === 'up' && side > 0 ? 'drop' : 'walk'
}
// Going along the wall to the click's height: there when she reaches or passes it, or when what she needs to brake
// (v² / 2·accel, the wall's braking) covers what is left, so she stops at the height instead of past it.
export function autoWalkAtHeight(y: number, goalY: number, hold: AutoWalkHold, v = 0, accel = 0) {
  const brake = accel > 0 ? (v * v) / (2 * accel) : 0
  return hold === 'up' ? y - brake <= goalY : y + brake >= goalY
}
