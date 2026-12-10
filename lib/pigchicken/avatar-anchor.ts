// Where a local player's avatar is on the screen (pure). There is one avatar per player: at its place in the top right
// corner while the player's character is on the screen and, once the character leaves it, at the screen's edge on the
// character's side, with an arrow towards it. It glides from one place to the other.
// The page owns the avatar (a button); the Parquinho's frame steps this and moves it (components/pigchicken/parquinho.tsx).
// Rules: docs/mechanics/patio/cages.md (Avatares dos players).

export type ScreenBox = { l: number; r: number; t: number; b: number }
export type Spot = { x: number; y: number }
export type AvatarAt = {
  /** the avatar's centre on the stage */
  x: number; y: number
  /** the character is off the screen: the avatar belongs at the edge */
  out: boolean
  /** how much of the arrow shows, 0 (at its place) to 1 (at the edge) */
  arrow: number
  /** the arrow's direction: from the avatar to the character, in radians */
  angle: number
  /** standing at its place in the corner: nothing to move */
  rest: boolean
}

export const AVATAR_FOLLOW = {
  /** from the avatar's rim to the screen's edge (the arrow fits in it) */
  margin: 11,
  /** how far inside the screen the character has to be for the avatar to go back (it does not flicker at the edge) */
  back: 14,
  /** the glide's speed, 1/s (about a quarter of a second from one place to the other) */
  rate: 12,
}

const inside = (p: Spot, box: ScreenBox, by: number) => p.x >= box.l + by && p.x <= box.r - by && p.y >= box.t + by && p.y <= box.b - by

/** The place at the screen's edge nearest to a character at `p`, for an avatar of radius `r`. */
export function edgeSpot(p: Spot, box: ScreenBox, r: number): Spot {
  const m = r + AVATAR_FOLLOW.margin
  // (a screen narrower than the avatar: its middle)
  const within = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)))
  return { x: within(p.x, box.l + m, box.r - m), y: within(p.y, box.t + m, box.b - m) }
}

/** One frame of a player's avatar: `home` is its place in the corner, `p` where the character is on the screen.
 * Without a previous frame it starts where it belongs, with no glide. */
export function stepAvatar(prev: AvatarAt | undefined, home: Spot, p: Spot, box: ScreenBox, r: number, dt: number): AvatarAt {
  const out = !inside(p, box, prev?.out ? AVATAR_FOLLOW.back : 0)
  const to = out ? edgeSpot(p, box, r) : home
  let x = to.x, y = to.y, arrow = out ? 1 : 0
  // (at rest it stays on its place, wherever a resize or a moved inventory row takes it)
  if (prev && !(prev.rest && !out)) {
    const f = 1 - Math.exp(-AVATAR_FOLLOW.rate * Math.max(0, dt))
    x = prev.x + (to.x - prev.x) * f; y = prev.y + (to.y - prev.y) * f
    arrow = prev.arrow + (arrow - prev.arrow) * f
    if (Math.abs(to.x - x) < 0.5 && Math.abs(to.y - y) < 0.5) { x = to.x; y = to.y; arrow = out ? 1 : 0 }
  }
  const rest = !out && x === home.x && y === home.y
  return { x, y, out, arrow: rest ? 0 : arrow, angle: Math.atan2(p.y - y, p.x - x), rest }
}
