// How the scenery in a parallax depth of its own (LayoutElement.depth) reads as far behind: it stays solid, with less
// contrast and a dimmer light the deeper it is, and the deeper is drawn behind the nearer one of the same layer. Only its
// own Opacidade lets what is behind it show through. Pure: no DOM.
import { drawnApart, elementDepth, ELEMENT_DEFS, isPowerElement, type LayoutElement, type LayoutLayer } from './layout'
import { poleLamp } from './street-lamp'
import { shiningHouse } from './town-front'

// contrast and light: how much of each is left at the full depth (0 to 1; Contraste ao longe and Luz ao longe, in Céu e
// luz). grey: the lightness that what loses contrast goes to (0 black to 1 white), the haze's own, before the hour's light.
export type DepthFade = { contrast: number; light: number; grey: number }
/** The fade as CSS variables, for the page's root (they change with the hour, the scenery is not drawn again). */
export const depthVars = ({ contrast, light, grey }: DepthFade): Record<string, string> => ({
  '--patio-depth-contrast': (1 - contrast).toFixed(3), '--patio-depth-light': (1 - light).toFixed(3), '--patio-depth-grey': grey.toFixed(3),
})
// the first steps back count more than the last ones, as in the air: a row of houses right behind the street already
// gives way to what is on it
const reach = (depth: number) => depth <= 0 ? 0 : Math.min(1, depth) ** 0.7

/** What a depth leaves of a colour (0 to 1 by channel): `(c - .5) × contrast + .5`, then × brightness. */
export function depthLook(depth: number, fade: DepthFade): { contrast: number; brightness: number } {
  const lost = (1 - fade.contrast) * reach(depth), lit = 1 - lost + 2 * lost * fade.grey
  return { contrast: (1 - lost) / lit, brightness: lit * (1 - (1 - fade.light) * reach(depth)) }
}
/** The same as a CSS filter that follows the variables. */
export function depthFilter(depth: number): string | undefined {
  if (depth <= 0) return undefined
  const r = reach(depth).toFixed(3), kept = `1 - ${r} * var(--patio-depth-contrast, 0.5)`, lit = `(${kept} + ${r} * var(--patio-depth-contrast, 0.5) * 2 * var(--patio-depth-grey, 0.4))`
  return `contrast(calc((${kept}) / ${lit})) brightness(calc(${lit} * (1 - ${r} * var(--patio-depth-light, 0.4))))`
}
/** How strong a light of its own shines from a depth (a CSS opacity). */
export const depthGlow = (depth: number, opacity: number): number | string => depth > 0 ? `calc(${opacity} * (1 - ${reach(depth).toFixed(3)} * var(--patio-depth-light, 0.4)))` : opacity

/** Back to front: the deeper, the further behind; at the same depth, as they were placed. */
export const byDepth = (elements: LayoutElement[]): LayoutElement[] =>
  elements.some(e => e.depth) ? [...elements].sort((a, b) => elementDepth(b) - elementDepth(a)) : elements

/** Neighbours in the drawing order that share a depth: they slide and fade as one. `plain`: Postes and Torres, whose
 * colour already goes into the horizon with their depth. */
export type DepthRun = { depth: number; pinned: boolean; plain: boolean; elements: LayoutElement[] }
export function depthRuns(elements: LayoutElement[]): DepthRun[] {
  const runs: DepthRun[] = []
  for (const el of byDepth(elements)) {
    const depth = elementDepth(el), pinned = !!depth && !!el.backdrop, plain = !!depth && isPowerElement(el.kind), last = runs.at(-1)
    if (last && last.depth === depth && last.pinned === pinned && last.plain === plain) last.elements.push(el)
    else runs.push({ depth, pinned, plain, elements: [el] })
  }
  return runs
}

const mayShine = (el: LayoutElement) => el.kind === 'factory' || el.kind === 'lighthouse' || el.kind === 'streetlamp' || !!poleLamp(el) || shiningHouse(el)
/** What a layer of the world draws, back to front. Its Postes and Torres (drawnApart), with the wires, and its lights stay
 * out of the light that the hour puts on the rest, so a depth that has any of them closes the scenery behind it. */
export type DrawPass = { what: 'scenery' | 'power' | 'light'; elements: LayoutElement[] }
export function layerPasses(elements: LayoutElement[], layer: LayoutLayer): DrawPass[] {
  const passes: DrawPass[] = []
  const add = (what: DrawPass['what'], els: LayoutElement[]) => {
    if (!els.length) return
    const last = passes.at(-1)
    if (last?.what === what) last.elements.push(...els); else passes.push({ what, elements: els })
  }
  const own = byDepth(elements.filter(el => el.layer === layer && !ELEMENT_DEFS[el.kind].entity))
  for (let i = 0, j = 0; i < own.length; i = j) {
    while (j < own.length && elementDepth(own[j]) === elementDepth(own[i])) j++
    const level = own.slice(i, j)
    add('scenery', level.filter(el => !drawnApart(el))); add('power', level.filter(el => isPowerElement(el.kind))); add('light', level.filter(mayShine))
  }
  return passes
}
