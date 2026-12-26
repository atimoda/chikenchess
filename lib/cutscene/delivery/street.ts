// The street where the phase begins, as the game itself draws it: the houses and the lamps of the playground of Dortmund
// (lib/pigchicken/playground-dortmund.ts) in their places, with its city and its sky behind. The last shot of "A entrega"
// happens here and ends in the very frame the player starts from. Units: the playground's own, the ground at 0.
import { createElement, type ReactElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { HouseArt } from '@/components/pigchicken/house-art'
import { StreetLampPost } from '@/components/pigchicken/street-lamp-art'
import { CityscapeArt } from '@/components/pigchicken/cityscape-art'
import { TownHouseGlow } from '@/components/pigchicken/street/town-house'
import { townPixels } from '@/components/pigchicken/street/town-parts'
import { SurfaceArt } from '@/components/pigchicken/surface-art'
import { BACKDROP_PAD_L } from '@/lib/pigchicken/backdrop-layers'
import { CITY_LAYERS } from '@/lib/pigchicken/cityscape'
import { DORTMUND_SKY, dortmundLayout } from '@/lib/pigchicken/playground-dortmund'
import { depthLook } from '@/lib/pigchicken/depth-look'
import { skyLook, type SkyLook } from '@/lib/pigchicken/sky'
import { GLOBE, STREET_LAMP_SIZE, lampGlow, streetLampBeam } from '@/lib/pigchicken/street-lamp'
import { WORLD_GROUND_Y } from '@/lib/pigchicken/world'
import { lerp, type Ctx } from '../timeline'
import { sheet, type Box, type Sheet } from '../stagecraft'

/** A window that has light in it: where, and how far its house is (0: on the street itself). */
export type Pane = { x: number; y: number; w: number; h: number; depth: number }
export type Street = {
  /** the city behind, the road, the houses' fronts and the light that comes out of them */
  hills: readonly { sheet: Sheet; depth: number }[]; road: Sheet; fronts: Sheet; frontsLit: Sheet; near: readonly Sheet[]; nearLit: Sheet; panes: readonly Pane[]
  post: Sheet; shine: Sheet; lamps: readonly number[]
}
/** How far the plain fronts stand behind the street (the layout's own depth). */
export const FRONTS = .22
/** The globe of a lamp, over the ground. */
export const GLOBE_Y = GLOBE.y - STREET_LAMP_SIZE.h
/** The sky by height over the ground. */
export const SKY: readonly (readonly [high: number, color: string])[] = [[0, '#c98a72'], [160, '#8f6474'], [300, '#6b5472'], [370, '#5a4a6f'], [420, '#46406a'], [470, '#3c3b67'], [545, '#363763'], [620, '#2d2f59'], [700, '#262b54'], [795, '#1f264c'], [945, '#162042'], [1145, '#0e1632']]

/** One of the game's own drawings as a picture, in the light its sky gives the scenery and faded by its depth (no look: as it is). `pad`: how
 * much of it, in parts of its size, goes over its box. */
async function picture(node: ReactElement, w: number, h: number, pad: number, look: SkyLook | null, depth = 0): Promise<{ image: HTMLImageElement; box: Box }> {
  await null // (outside whatever React is doing now)
  const host = document.createElement('div'), root = createRoot(host)
  flushSync(() => root.render(node))
  const svg = host.querySelector('svg')!.cloneNode(true) as SVGSVGElement, [x, y, vw, vh] = svg.getAttribute('viewBox')!.split(' ').map(Number)
  root.unmount()
  const [bright = 1, sat = 1] = [/brightness\(([\d.]+)\)/, /saturate\(([\d.]+)\)/].map(r => Number(r.exec(look?.scenery ?? '')?.[1] ?? 1))
  const { contrast, brightness } = look ? depthLook(depth, look.depth) : { contrast: 1, brightness: 1 }, gain = bright * brightness * contrast, lift = (bright * brightness * (1 - contrast) / 2).toFixed(4)
  const gray = [.213, .715, .072], rows = [0, 1, 2].map(i => `${gray.map((l, k) => (gain * (l * (1 - sat) + (i === k ? sat : 0))).toFixed(4)).join(' ')} 0 ${lift}`).join(' ')
  const box: Box = [-w * pad, -h * pad, w * (1 + pad * 2), h * (1 + pad * 2)]
  svg.removeAttribute('class'); svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); svg.setAttribute('width', String(box[2])); svg.setAttribute('height', String(box[3]))
  svg.setAttribute('viewBox', [x - vw * pad, y - vh * pad, vw * (1 + pad * 2), vh * (1 + pad * 2)].join(' '))
  const markup = new XMLSerializer().serializeToString(svg), open = markup.indexOf('>') + 1
  const image = new Image()
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`${markup.slice(0, open)}<filter id="scenery" filterUnits="userSpaceOnUse" x="${x - vw}" y="${y - vh}" width="${vw * 3}" height="${vh * 3}" color-interpolation-filters="sRGB"><feColorMatrix values="${rows} 0 0 0 1 0"/></filter><g filter="url(#scenery)">${markup.slice(open, markup.lastIndexOf('</svg>'))}</g></svg>`)}`
  await image.decode()
  return { image, box }
}

/** The window that the far things were measured in: how tall it was. */
export const PLATE = 1250

export async function buildStreet(k: number): Promise<Street> {
  const fine = Math.min(1.6, k), look = skyLook(DORTMUND_SKY), { elements } = dortmundLayout()
  const houses = elements.filter(e => e.kind === 'house' && e.x < 2700), way = elements.find(e => e.kind === 'ground' && e.params.surface?.style === 'cobbles')!, lamp = elements.find(e => e.kind === 'streetlamp')!, { w: LW, h: LH } = STREET_LAMP_SIZE
  const drawn = await Promise.all(houses.map(async e => ({ e, art: await picture(createElement(HouseArt, { house: e.params.house!, w: e.w, h: e.h }), e.w, e.h, .09, look, e.depth) })))
  const glows = await Promise.all(houses.map(async e => ({ e, art: await picture(createElement(TownHouseGlow, { house: e.params.house!, w: e.w, h: e.h }), e.w, e.h, .15, null) })))
  const paved = await picture(createElement(SurfaceArt, { surface: way.params.surface!, w: way.w, h: way.h }), way.w, way.h, 0, look)
  const post = await picture(createElement(StreetLampPost, { lamp: lamp.params.streetlamp!, w: LW, h: LH }), LW, LH, 0, look)
  const put = (g: Ctx, list: typeof drawn, only: (depth: number) => boolean) => { for (const { e, art: { image, box: [x, y, w, h] } } of list) if (only(e.depth ?? 0)) g.drawImage(image, e.x + x, e.y - WORLD_GROUND_Y + y, w, h) }
  // ---------- far away: the city ----------
  const FAR = 760, hills = await Promise.all(CITY_LAYERS.map(async ({ id, p: depth }) => {
    const { image } = await picture(createElement('svg', { viewBox: `${BACKDROP_PAD_L - 700} ${WORLD_GROUND_Y - FAR} 3500 ${FAR + 6}` }, createElement(CityscapeArt, { layer: id, w: 6200, look, id: `far-${id}` })), 3500, FAR + 6, 0, null)
    return { depth, sheet: sheet([-700, -FAR, 3500, FAR + 6], fine * (1 - depth * .4), g => g.drawImage(image, -700, -FAR, 3500, FAR + 6)) }
  }))
  // ---------- the houses, the lamps ----------
  const panes = houses.flatMap(e => { const f = townPixels(e.params.house!, e.w, e.h); return f.windows.filter(o => o.lit).map(o => ({ x: e.x + o.l, y: e.y - WORLD_GROUND_Y + o.t, w: o.r - o.l, h: o.b - o.t, depth: e.depth ?? 0 })) })
  const { left, top, width, height, ox, oy, radius, rays } = streetLampBeam(lamp.params.streetlamp!, LW, LH)!, { light, bulb } = lampGlow(lamp.params.streetlamp!.intensity)
  const shine = sheet([left - LW / 2, top - LH, width, height], k, g => {
    g.translate(left - LW / 2 + ox, top - LH + oy)
    const fall = g.createRadialGradient(0, 0, 0, 0, 0, radius); for (const [at, a] of [[0, 1], [.12, .75], [.32, .38], [.62, .14], [1, 0]]) fall.addColorStop(at, `rgba(255,213,154,${a * light})`)
    const strength = (deg: number) => { const n = Math.max(1, rays!.findIndex(([a]) => a >= deg)), [a, u] = rays![n - 1], [b, v] = rays![n]; return lerp(u, v, (deg - a) / (b - a)) }
    g.fillStyle = fall
    for (let a = 0; a < 360; a += 1) { const from = (a - 90) * Math.PI / 180; g.globalAlpha = strength(a + .5); g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, radius, from, from + Math.PI / 180 + .0006); g.fill() }
    // the globe, under its lid
    const { r } = GLOBE, white = g.createRadialGradient(0, 2, 0, 0, 2, r * 1.15); white.addColorStop(0, '#ffffff'); white.addColorStop(.45, 'rgba(255,255,255,.96)'); white.addColorStop(1, '#ffd59a')
    g.globalAlpha = bulb; g.fillStyle = white; g.beginPath(); g.moveTo(-r * .87, -r * .5); g.arc(0, 0, r, Math.PI + .524, Math.PI * 2 - .524, true); g.quadraticCurveTo(0, -r * .32, -r * .87, -r * .5); g.fill()
  })
  return {
    hills, panes, shine, lamps: elements.filter(e => e.kind === 'streetlamp').map(e => e.x + e.w / 2),
    road: sheet([way.x, 0, way.w, way.h], fine, g => g.drawImage(paved.image, way.x, 0, way.w, way.h)),
    fronts: sheet([-360, -780, 3500, 790], fine * .8, g => put(g, drawn, d => d > 0)), frontsLit: sheet([-360, -780, 3500, 860], fine * .5, g => put(g, glows, d => d > 0)),
    near: [sheet([1200, -720, 960, 730], fine, g => put(g, drawn, d => d === 0)), sheet([2160, -720, 960, 730], fine, g => put(g, drawn, d => d === 0))], nearLit: sheet([1160, -760, 2000, 840], fine * .6, g => put(g, glows, d => d === 0)),
    post: sheet([-LW / 2, -LH, LW, LH + 2], Math.max(1.5, fine * 1.5), g => g.drawImage(post.image, -LW / 2, -LH, LW, LH)),
  }
}
