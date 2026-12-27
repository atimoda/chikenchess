// What sways, turns and falls in the Pátio's scenery (the trees' trunks and crowns, their petals, an island's rocks and
// banners, a windmill's sails, the temple's lanterns), for its WebGL drawing
// (scenery.ts): each thing is an image of it at rest, laid where the page's own animation has it now. The numbers of
// the movements are the ones of the page's styles (tree-art.tsx, patio-trees.tsx, scenery-wind-bend.tsx, surface-art.tsx, windmill-art.tsx, building-art.tsx).

import { vaneWidth } from "@/lib/pigchicken/wind-vane"
import { vaneOf } from "../../wind-vane-motion"

/** x' = a x + c y + e, y' = b x + d y + f */
export type Affine = [a: number, b: number, c: number, d: number, e: number, f: number]
export const STILL: Affine = [1, 0, 0, 1, 0, 0]
/** First n, then m. */
export const after = (m: Affine, n: Affine): Affine => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]
export const undo = ([a, b, c, d, e, f]: Affine): Affine => { const k = 1 / (a * d - b * c); return [d * k, -b * k, -c * k, a * k, (c * f - d * e) * k, (b * e - a * f) * k] }
export const moved = (m: Affine, x: number, y: number) => ({ x: m[0] * x + m[2] * y + m[4], y: m[1] * x + m[3] * y + m[5] })

/** The browser's `ease-in-out`. */
export function ease(x: number) {
  let u = x
  for (let i = 0; i < 6; i++) { const v = 1 - u, at = 3 * u * v * v * .42 + 3 * u * u * v * .58 + u ** 3 - x, by = 3 * v * v * .42 + 6 * u * v * .16 + 3 * u * u * .42; if (by) u -= at / by }
  return 3 * u * u - 2 * u ** 3
}
/** Where a thing that goes to and fro is (-1 to 1), each way taking so many seconds: `ease-in-out infinite alternate`. */
export function driftAt(ms: number, seconds: number) {
  const turn = ms / (seconds * 1000), t = turn - Math.floor(turn)
  return ease(Math.floor(turn) % 2 !== 0 ? 1 - t : t) * 2 - 1
}
const between = (t: number, at: number[], to: number[]) => { for (let i = 1; i < at.length; i++) if (t <= at[i]) return to[i - 1] + (to[i] - to[i - 1]) * (t - at[i - 1]) / (at[i] - at[i - 1]); return to[to.length - 1] }

/** How something that falls or rises from a tree is, `t` of the way (0 to 1). */
const FALLS = {
  fall: { x: -10, y: 25, turn: 0, at: [0, .18, .57, 1], seen: [0, .75, .75, 0] },
  rise: { x: 12, y: -11, turn: 0, at: [0, .2, .62, 1], seen: [0, .7, .7, 0] },
  petal: { x: -90, y: 170, turn: 240, at: [0, .1, 1], seen: [0, .8, 0] },
}
export function fallAt(kind: keyof typeof FALLS, t: number): { m: Affine; alpha: number } {
  const f = FALLS[kind], r = f.turn * t * Math.PI / 180, c = Math.cos(r), s = Math.sin(r)
  return { m: [c, s, -s, c, f.x * t, f.y * t], alpha: between(t, f.at, f.seen) }
}
/** A lean of so many degrees about the height `y`. */
export const lean = (degrees: number, y: number): Affine => { const k = Math.tan(degrees * Math.PI / 180); return [1, 0, k, 1, -k * y, 0] }

export const turned = (degrees: number, x: number, y: number): Affine => { const r = degrees * Math.PI / 180, c = Math.cos(r), s = Math.sin(r); return [c, s, -s, c, x - c * x + s * y, y - s * x - c * y] }

/** The turning parts of a Galo dos ventos, which wind-vane-motion.ts moves by their style. */
export const VANE = ".wind-vane-rooster, .wind-vane-wheel"
const BOB = "[class*=patio-island-bob]", BANNER = "[class*=patio-island-banner]", SPIN = "[class*=patio-windmill-spin]"
export const MOVERS = `.custom-tree-sway, .pt-tree, .scenery-wind-bend, .custom-tree-particles > path, .pt-petal, .tp-lantern, ${VANE}, ${BOB}, ${BANNER}, ${SPIN}`
/** What moves in a way no image of it can: it stays the page's. */
export const RESTLESS_PARTS = ".patio-island-fall, .patio-lighthouse-sweep, .patio-lighthouse-flash, .tp-glow"
const GUST_MS = 450

export type Mover = { now: (ms: number) => { m: Affine; alpha: number } }
/** What moves an element of a tree; `home`: from its own coordinates to the world's, at rest. */
export function moverOf(el: SVGGraphicsElement, home: Affine, box: { width: number; height: number; y: number }): Mover {
  const back = undo(home), show = (m: Affine, alpha = 1) => ({ m: after(home, after(m, back)), alpha })
  const style = getComputedStyle(el), own = style.transformBox === "fill-box" ? el.getBBox() : null
  const y = own ? own.y + own.height : box.y + parseFloat(style.transformOrigin.split(" ")[1])
  if (el.matches(".scenery-wind-bend")) {
    let from = 0, to = 0, since = -Infinity
    const at = (ms: number) => from + (to - from) * ease(Math.min(1, Math.max(0, (ms - since) / GUST_MS)))
    return { now: ms => { const said = parseFloat(el.style.getPropertyValue("--scenery-gust")) || 0; if (said !== to) { from = since === -Infinity ? said : at(ms); to = said; since = ms } return show(lean(at(ms), y)) } }
  }
  if (el.matches(VANE)) {
    const rooster = el.matches(".wind-vane-rooster")
    return { now: () => { const s = vaneOf(el); return show(!s ? STILL : rooster ? [vaneWidth(s.yaw), 0, 0, 1, 0, 0] : turned(s.angle, 0, 0)) } }
  }
  let animation = el.getAnimations().find(a => a instanceof CSSAnimation) ?? null
  const timing = animation?.effect?.getComputedTiming(), delay = timing?.delay ?? 0, lasts = Number(timing?.duration) || 7000
  const time = () => { if (animation?.playState === "idle") animation = el.getAnimations().find(a => a instanceof CSSAnimation) ?? null; return animation ? Math.max(0, Number(animation.currentTime ?? 0) - Number(delay)) : null }
  if (el.matches(".pt-petal, .custom-tree-particles > path")) {
    const kind = el.matches(".pt-petal") ? "petal" : el.matches(".custom-tree-pollen") ? "rise" : "fall"
    return { now: () => { const t = time(); if (t === null) return show(STILL, 0); const f = fallAt(kind, (t / lasts) % 1); return show(f.m, f.alpha) } }
  }
  if (el.matches(SPIN)) { const way = el.matches(".patio-windmill-spin-ccw") ? -360 : 360; return { now: () => show(turned((time() ?? 0) / lasts * way % 360, 0, 0)) } }
  const wave = () => { const t = time(); return t === null ? null : driftAt(t, lasts / 2000) }
  if (el.matches(BOB)) return { now: () => show([1, 0, 0, 1, 0, -4.5 * ((wave() ?? -1) + 1)]) }
  if (el.matches(BANNER)) return { now: () => { const k = ((wave() ?? -1) + 1) / 2; return show(after(lean(3.5 * k, 0), turned(-2.2 * k, 0, 0))) } }
  if (el.matches(".tp-lantern")) { const [ox, oy] = style.transformOrigin.split(" ").map(parseFloat); return { now: () => show(turned(3 * (wave() ?? 0), ox, oy)) } }
  const sway = el.matches(".pt-tree") ? null : parseFloat(style.getPropertyValue("--tree-sway")) || 0
  return { now: () => { const d = wave(); if (d === null) return show(STILL); return show(lean(sway === null ? -(d + 1) / 2 : d * sway, y)) } }
}
