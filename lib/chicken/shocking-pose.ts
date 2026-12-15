// Only the drawing uses these times. Even a tap or a mid-air super jump gets a short fold,
// but a character already bent on the ground starts extending on the very first release frame.
export const JUMP_FOLD = .055
export const JUMP_STRETCH = .14
export const jumpKickDuration = (prepared: number) => JUMP_STRETCH + Math.max(0, JUMP_FOLD - prepared)
export type JumpKick = 'fold' | 'stretch' | null
export const jumpKick = (remaining: number): JumpKick => remaining > JUMP_STRETCH ? 'fold' : remaining > 0 ? 'stretch' : null

/** Joint angles relative to each parent. Push down with straight legs, toes following the shins. */
export const JUMP_LEGS = {
  fold: { front: { leg: -76, tib: 154, shin: -125 }, back: { leg: -68, tib: 150, shin: -112 } },
  stretch: { front: { leg: -8, tib: 0, shin: 0 }, back: { leg: 18, tib: 0, shin: 0 } },
}

export function shockingAirLegPose(elapsed: number, duration: number, maximumBend: number) {
  const progress = Math.max(0, Math.min(1, elapsed / Math.max(.1, duration)))
  const bend = Math.max(0, maximumBend) * (.5 + .5 * progress)
  const spread = bend * .5
  // Tuck the ankles quickly, while knee angle and spread still follow the adjustable charge.
  const tuck = Math.min(145, maximumBend * 1.4)
  return { front: { leg: -spread, tib: bend, shin: -tuck }, back: { leg: spread, tib: -bend, shin: tuck } }
}
