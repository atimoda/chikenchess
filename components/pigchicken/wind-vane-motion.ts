// The Galos dos ventos on the page, moved by the Pátio's wind: one loop for all of them. In WebGL the scenery reads the
// same states (moverOf in draw/gl/scenery-motion.ts) and the page's drawing, hidden, is left alone.
import { cancelGameFrame, requestGameFrame } from "@/lib/game-frame"
import { weatherNow, windAt } from "@/lib/pigchicken/weather-live"
import { vaneAtRest, vaneStep, vaneWidth, type VaneState } from "@/lib/pigchicken/wind-vane"
import type { Wind } from "@/lib/pigchicken/weather"

type Vane = { state: VaneState; rooster: SVGGElement; wheel: SVGGElement | null; wind: () => Wind; shown: string }
const vanes = new Set<Vane>()
const states = new WeakMap<Element, VaneState>()
let frame: number | null = null, last = 0

/** The state that moves a part (the rooster or the pinwheel) of a Galo dos ventos. */
export const vaneOf = (part: Element) => states.get(part)

function tick(now: number) {
  const dt = last ? (now - last) / 1000 : 0, still = matchMedia("(prefers-reduced-motion: reduce)").matches
  last = now
  for (const v of vanes) {
    vaneStep(v.state, v.wind(), dt, still)
    if (v.rooster.hasAttribute("data-gl") && (!v.wheel || v.wheel.hasAttribute("data-gl"))) continue
    const width = vaneWidth(v.state.yaw).toFixed(3), angle = v.state.angle.toFixed(1), shown = `${width}|${angle}`
    if (shown === v.shown) continue
    v.shown = shown
    v.rooster.style.transform = `scaleX(${width})`
    if (v.wheel) v.wheel.style.transform = `rotate(${angle}deg)`
  }
  frame = requestGameFrame(tick)
}

function follow(rooster: SVGGElement, wheel: SVGGElement | null, wind: () => Wind) {
  const vane: Vane = { state: vaneAtRest(), rooster, wheel, wind, shown: "" }
  vanes.add(vane); states.set(rooster, vane.state); if (wheel) states.set(wheel, vane.state)
  if (frame === null) { last = 0; frame = requestGameFrame(tick) }
  return () => {
    vanes.delete(vane)
    if (!vanes.size && frame !== null) { cancelGameFrame(frame); frame = null }
  }
}
/** Moves it by the wind at a point of the world. */
export const followWind = (rooster: SVGGElement, wheel: SVGGElement | null, x: number, y: number) => follow(rooster, wheel, () => windAt(weatherNow(), x, y))
/** Moves it by a wind made up for a preview: a gust to each side, with a lull between them. */
export function followSampleWind(rooster: SVGGElement, wheel: SVGGElement | null) {
  const from = performance.now()
  return follow(rooster, wheel, () => { const k = Math.sin((performance.now() - from) / 1500); return { x: Math.sign(k) * Math.max(0, Math.abs(k) - 0.3) * 600, y: 0 } })
}
