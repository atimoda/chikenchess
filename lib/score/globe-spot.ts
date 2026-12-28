// Where the performer of the globe's ground stands: right after the Cofre, and smaller when the portal leaves less room.
const GAP = 42, MARGIN = 12

/** `width`: the set at full size; `after`: the Cofre's right edge; `before`: the portal's left edge. k: its size. */
export function performerSpot(width: number, after: number, before: number): { left: number; k: number } {
  const room = before - after, gap = room >= width + GAP + MARGIN ? GAP : MARGIN
  return { left: after + gap, k: Math.max(0.3, Math.min(1, (room - gap - MARGIN) / width)) }
}
