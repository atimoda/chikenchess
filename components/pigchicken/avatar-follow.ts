// Moves a local player's avatar on the page: the wrapper the page registers for that player, whose first child is the
// arrow. The place comes from lib/pigchicken/avatar-anchor.ts, stepped by the Parquinho's frame.
import type { AvatarAt, Spot } from "@/lib/pigchicken/avatar-anchor"

const px = (n: number) => Math.round(n * 10) / 10

/** Puts the avatar at `at`: its layout place is `home` (in the corner), so at rest nothing is written. */
export function placeAvatar(el: HTMLElement, at: AvatarAt, home: Spot) {
  const arrow = el.firstElementChild as HTMLElement | null
  if (at.rest) { releaseAvatar(el); return }
  el.style.transform = `translate(${px(at.x - home.x)}px,${px(at.y - home.y)}px)`
  if (arrow) { arrow.style.opacity = at.arrow.toFixed(2); arrow.style.transform = `rotate(${at.angle.toFixed(3)}rad)` }
}

/** Back to its place in the corner, with no arrow. */
export function releaseAvatar(el: HTMLElement) {
  if (!el.style.transform) return
  el.style.transform = ""
  const arrow = el.firstElementChild as HTMLElement | null
  if (arrow) arrow.style.opacity = "0"
}
