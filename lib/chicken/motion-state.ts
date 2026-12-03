// What her body is doing, named in one place. Pure: the engine (engine.ts) steps with it and publishes the answer as
// her state (getMotionState). The animation, the Hit-area's pose (body-frame.ts), the online state (net-protocol.ts),
// the aim's spread and the instruments' dynamics (lib/pigchicken/star-play.ts) all go by that same state.
// (Grabbed on a wall or a ceiling, held by the pointer, sitting and the shocking jump's preparation are the engine's
// own states, over these.)

// above this horizontal speed (px/s) she is moving; at it or under it she is standing
export const MOVING_SPEED = 5
// with Correr held she is running from this share of the walking speed up; under it she is walking
export const RUN_SPEED_SHARE = 1.1

export type AirMode = 'fly' | 'fastFall'
export type MotionState = 'jump' | AirMode | 'brood' | 'slide' | 'crouch' | 'run' | 'walk' | 'lookUp' | 'idle'

/**
 * Correr held with her standing still on the ground crouches her instead of running: there is nowhere to run to yet.
 * A direction gets her up into the run (dir: the way she is asked to go, hers or the walk to a clicked spot's), and
 * so does being moved (speed over MOVING_SPEED: still braking from a run, pushed). Brooding and sliding keep their
 * own pose. Agachar held is a crouch of its own, with or without this one.
 */
export function runCrouches(o: { run: boolean; dir: number; speed: number; grounded: boolean; brooding: boolean; sliding: boolean }) {
  return o.run && o.grounded && o.dir === 0 && Math.abs(o.speed) <= MOVING_SPEED && !o.brooding && !o.sliding
}

/**
 * Her state this frame, in the order that decides it: in the air (flying, falling fast or just a jump), brooding
 * (unless Agachar is held over it: `crouchKey`), sliding, crouched (Agachar, a narrow passage or Correr standing
 * still: `crouching`), then by her speed (running with Correr from RUN_SPEED_SHARE of the walk, walking), looking up,
 * standing.
 */
export function motionState(o: { grounded: boolean; air: AirMode | null; brooding: boolean; crouchKey: boolean; sliding: boolean; crouching: boolean; run: boolean; up: boolean; speed: number; walkSpeed: number }): MotionState {
  if (!o.grounded) return o.air ?? 'jump'
  if (o.brooding && !o.crouchKey) return 'brood'
  if (o.sliding) return 'slide'
  if (o.crouching) return 'crouch'
  if (o.speed > MOVING_SPEED) return o.run && o.speed > o.walkSpeed * RUN_SPEED_SHARE ? 'run' : 'walk'
  return o.up ? 'lookUp' : 'idle'
}
