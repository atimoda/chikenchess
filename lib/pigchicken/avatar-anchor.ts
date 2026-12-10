// Where a local player's avatar is on the screen (pure). There is one avatar per player: at its place in the top right
// corner while any part of the player's character shows on the screen and, once the whole character is off it, at the
// screen's edge on the character's side, with an arrow towards it. It glides from one place to the other. The avatars
// in the corner stay together: the ones that left give their place to the next ones (stackSlots).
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
  /** how far off the screen the whole character has to be for the avatar to leave (it does not flicker at the edge) */
  away: 10,
  /** the glide's speed, 1/s (about a quarter of a second from one place to the other) */
  rate: 12,
}

/** The character (its body's box on the screen) is off the screen, whole. Any part of it showing counts as on the
 * screen; once on it, it is off only `away` px past the edge. */
export function avatarAway(prev: Pick<AvatarAt, "out"> | undefined, body: ScreenBox, screen: ScreenBox) {
  const by = prev && !prev.out ? AVATAR_FOLLOW.away : 0
  return !(body.r > screen.l - by && body.l < screen.r + by && body.b > screen.t - by && body.t < screen.b + by)
}

/** Each player's place in the corner's stack (0 the top one), in the players' order: the ones whose avatar is in the
 * corner first, with no hole between them, then the ones whose avatar left (their inventory row goes on showing, under
 * the others). `keepFirst`: the first player's inventory row is in the stack too (a phone held upright), and stays at
 * the top. */
export function stackSlots(away: readonly boolean[], keepFirst = false): number[] {
  const first = (i: number) => !away[i] || (keepFirst && i === 0)
  let n = 0
  const slots = away.map((_, i) => (first(i) ? n++ : -1))
  return slots.map(v => (v < 0 ? n++ : v))
}

/** A place in the stack gliding to another one (in rows). */
export function easeSlot(prev: number | undefined, to: number, dt: number) {
  if (prev === undefined) return to
  const v = prev + (to - prev) * (1 - Math.exp(-AVATAR_FOLLOW.rate * Math.max(0, dt)))
  return Math.abs(to - v) < 0.01 ? to : v
}

/** The place at the screen's edge nearest to a character at `p`, for an avatar of radius `r`. */
export function edgeSpot(p: Spot, box: ScreenBox, r: number): Spot {
  const m = r + AVATAR_FOLLOW.margin
  // (a screen narrower than the avatar: its middle)
  const within = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)))
  return { x: within(p.x, box.l + m, box.r - m), y: within(p.y, box.t + m, box.b - m) }
}

/** One frame of a player's avatar: `home` is its place in the corner, `body` the character's box on the `screen`,
 * `box` where the avatar may be at the edge (the screen under the header). Without a previous frame it starts where
 * it belongs, with no glide. */
export function stepAvatar(prev: AvatarAt | undefined, home: Spot, body: ScreenBox, screen: ScreenBox, box: ScreenBox, r: number, dt: number): AvatarAt {
  const out = avatarAway(prev, body, screen), p = { x: (body.l + body.r) / 2, y: (body.t + body.b) / 2 }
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
