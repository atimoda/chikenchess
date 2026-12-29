// The Baquetas (docs/mechanics/patio/sticks.md): a pair of drumsticks, one in each hand. Atirar knocks one on the other,
// as a drummer counts the band in: a sound and a few white strokes, no wait between two knocks and no harm to anyone.
// Golpe is a staff's. Pure: how the two look and where they meet; combat.ts knocks them (tapSticks).
import type { ItemDef } from './items'

/** s a knock is seen: the sticks come together at once and open again. */
export const TAP_TIME = 0.16
/** s its white strokes last. */
export const TAP_MARK_TIME = 0.24
export type StickTap = { x: number; y: number; t: number; k: number; seed: number }

/** 1 when they touch, 0 at rest; tap: s since the knock (null: none). */
export const tapShare = (tap: number | null | undefined) => tap === null || tap === undefined || tap >= TAP_TIME ? 0 : tap < 0.035 ? 1 : 1 - (tap - 0.035) / (TAP_TIME - 0.035)

// ---------- the drawing: both sticks, each from its own hand, pointing to +x ----------
/** From one hand to the other, across the way they point (the first hand is at 0, 0). */
export const STICKS_APART = 40
// degrees each one leans to the other: carried they stand side by side, and a knock crosses them
const OPEN = 8, CROSSED = 34
const STEPS = 5, DRAWN = new Map<number, string>()
// hickory, thinner to the shoulder, with a small acorn at the end
const STICK = `<path d="M-8 -3.4 C-10 -2 -10 2 -8 3.4 L40 3.1 L61 1.5 L61 -1.5 L40 -3.1 Z" fill="#e0ae6e" stroke="#7d4f24" stroke-width="1.3" stroke-linejoin="round"/><ellipse cx="64" cy="0" rx="5" ry="3.4" fill="#f0cb95" stroke="#7d4f24" stroke-width="1.2"/><path d="M-5 -1.3 L40 -1.2 L59 -0.4" fill="none" stroke="#fbe6bf" stroke-width="1.1" stroke-linecap="round"/>`
/** share: tapShare's (in steps, so that the drawing in her hand changes only when they move). */
export function sticksSvg(share = 0) {
  const k = Math.round(share * STEPS), was = DRAWN.get(k)
  if (was) return was
  const a = OPEN + (CROSSED - OPEN) * k / STEPS
  const svg = `<g transform="translate(0 ${STICKS_APART}) rotate(${-a})">${STICK}</g><g transform="rotate(${a})">${STICK}</g>`
  DRAWN.set(k, svg)
  return svg
}
/** Where they meet, in the world: from her shoulder, the side she faces and her size (carried, they point up). */
export function sticksMeet(d: Pick<ItemDef, 'staffX' | 'staffY'>, shoulder: { x: number; y: number }, face: number, scale: number) {
  const half = STICKS_APART / 2
  return { x: shoulder.x + (d.staffX + half) * (face < 0 ? -1 : 1) * scale, y: shoulder.y + (d.staffY - half / Math.tan(CROSSED * Math.PI / 180)) * scale }
}
