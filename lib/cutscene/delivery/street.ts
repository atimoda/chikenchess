// The street where the phase begins, as the game itself draws it: the houses and the lamps of the playground of Dortmund
// (lib/pigchicken/playground-dortmund.ts) in their places, with its hills and its sky behind. The last shot of "A entrega"
// happens here and ends in the very frame the player starts from. Units: the playground's own, the ground at 0.
import { createElement, type ReactElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { HouseArt } from '@/components/pigchicken/house-art'
import { StreetLampPost } from '@/components/pigchicken/street-lamp-art'
import { houseOpenings, openingGeometry } from '@/lib/pigchicken/houses'
import { DORTMUND_SKY, dortmundLayout } from '@/lib/pigchicken/playground-dortmund'
import { depthLook } from '@/lib/pigchicken/depth-look'
import { skyLook, type SkyLook } from '@/lib/pigchicken/sky'
import { GLOBE, STREET_LAMP_SIZE, lampGlow, streetLampBeam } from '@/lib/pigchicken/street-lamp'
import { WORLD_GROUND_Y } from '@/lib/pigchicken/world'
import { chanceAt, lerp, type Ctx } from '../timeline'
import type { Point } from '../drawing'
import { down, rect, sheet, type Box, type Sheet } from '../stagecraft'

/** A window that has light in it: where, and how far its house is (0: on the street itself). */
export type Pane = { x: number; y: number; w: number; h: number; depth: number }
export type Street = {
  hills: readonly { sheet: Sheet; depth: number }[]; fronts: Sheet; near: readonly Sheet[]; panes: readonly Pane[]
  post: Sheet; shine: Sheet; lamps: readonly number[]
}
/** How far the plain fronts stand behind the street (the layout's own depth). */
export const FRONTS = .22
/** The globe of a lamp, over the ground. */
export const GLOBE_Y = GLOBE.y - STREET_LAMP_SIZE.h
/** The sky by height over the ground. */
export const SKY: readonly (readonly [high: number, color: string])[] = [[0, '#c98a72'], [160, '#8f6474'], [300, '#6b5472'], [370, '#5a4a6f'], [420, '#46406a'], [470, '#3c3b67'], [545, '#363763'], [620, '#2d2f59'], [700, '#262b54'], [795, '#1f264c'], [945, '#162042'], [1145, '#0e1632']]

/** One of the game's own drawings as a picture, in the light its sky gives the scenery and faded by its depth. `pad`: how
 * much of it, in parts of its size, goes over its box. */
async function picture(node: ReactElement, w: number, h: number, pad: number, { scenery, depth: fade }: SkyLook, depth = 0): Promise<{ image: HTMLImageElement; box: Box }> {
  await null // (outside whatever React is doing now)
  const host = document.createElement('div'), root = createRoot(host)
  flushSync(() => root.render(node))
  const svg = host.querySelector('svg')!.cloneNode(true) as SVGSVGElement, [x, y, vw, vh] = svg.getAttribute('viewBox')!.split(' ').map(Number)
  root.unmount()
  const [bright = 1, sat = 1] = [/brightness\(([\d.]+)\)/, /saturate\(([\d.]+)\)/].map(r => Number(r.exec(scenery)?.[1] ?? 1))
  const { contrast, brightness } = depthLook(depth, fade), gain = bright * brightness * contrast, lift = (bright * brightness * (1 - contrast) / 2).toFixed(4)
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

const RANGES: readonly { depth: number; colors: readonly [string, string]; high: number; line: readonly Point[] }[] = [
  { depth: .82, colors: ['#735b64', '#806069'], high: 700, line: [[-700, 560], [-420, 500], [-160, 590], [0, 612], [80, 590], [160, 535], [240, 475], [330, 443], [420, 468], [520, 530], [610, 567], [700, 578], [780, 592], [850, 625], [910, 660], [1040, 700], [1140, 680], [1220, 612], [1290, 558], [1370, 535], [1450, 545], [1560, 569], [1660, 545], [1740, 512], [1810, 502], [1890, 525], [2000, 570], [2300, 520], [2700, 600]] },
  { depth: .66, colors: ['#5e4f56', '#6b565c'], high: 500, line: [[-700, 700], [-420, 640], [-160, 760], [0, 790], [130, 675], [200, 710], [280, 768], [340, 779], [420, 760], [520, 690], [620, 631], [700, 648], [790, 688], [900, 658], [1020, 672], [1110, 630], [1185, 604], [1250, 640], [1330, 700], [1390, 718], [1500, 697], [1650, 700], [1740, 725], [1810, 765], [1860, 774], [2000, 745], [2300, 690], [2700, 760]] },
  { depth: .48, colors: ['#4b4341', '#544845'], high: 310, line: [[-700, 860], [-420, 900], [0, 905], [160, 893], [380, 912], [580, 895], [780, 888], [900, 850], [1030, 825], [1150, 842], [1280, 860], [1440, 838], [1560, 855], [1730, 904], [1860, 870], [2000, 853], [2300, 900], [2700, 850]] },
]
/** The window that the ranges were traced in: how tall it was, where it had its left edge and its ground. */
export const PLATE = 1250
const EDGE = 233, FLOOR = PLATE - 100
const woods = (g: Ctx, base: number, color: string, trees: readonly (readonly [x: number, high: number, pine?: 1])[], dx: number) => {
  g.fillStyle = color; g.beginPath()
  for (const [px, h, pine] of trees) {
    const x = px + dx
    g.moveTo(x - h * .05, base); g.lineTo(x + h * .05, base); g.lineTo(x + h * .05, base - h * .5); g.lineTo(x - h * .05, base - h * .5)
    if (pine) for (const [y, w, top] of [[.14, .38, .6], [.36, .29, .8], [.58, .2, 1]] as const) { g.moveTo(x - h * w, base - h * y); g.lineTo(x + h * w, base - h * y); g.lineTo(x, base - h * top) }
    else for (const [cx, cy, r] of [[0, .66, .34], [-.25, .52, .23], [.25, .52, .23]] as const) { g.moveTo(x + h * (cx + r), base - h * cy); g.arc(x + h * cx, base - h * cy, h * r, 0, 7) }
  }
  g.fill()
}
const FAR_TREES = [[17, 63], [148, 60], [205, 62, 1], [236, 68, 1], [262, 55], [293, 60], [338, 45, 1], [372, 40], [405, 62], [448, 45], [515, 38], [555, 52], [613, 58, 1], [660, 38], [720, 55], [748, 75, 1], [775, 45, 1], [835, 38], [880, 60], [917, 57, 1], [955, 43], [996, 48, 1], [1040, 72, 1], [1088, 57], [1118, 77, 1], [1174, 55, 1], [1212, 46], [1242, 80, 1], [1266, 85, 1], [1302, 42], [1351, 70, 1], [1414, 69, 1], [1458, 52, 1], [1527, 60, 1], [1553, 33], [1600, 55], [1666, 44], [1725, 54], [1773, 46, 1], [1828, 76, 1], [1860, 36], [1908, 62], [1945, 34], [1972, 60, 1], [2060, 58], [2140, 66, 1], [-60, 58], [-140, 64, 1]] as const
const NEAR_TREES = [[-150, 108], [65, 104], [175, 113], [327, 88, 1], [462, 86, 1], [692, 102, 1], [915, 105], [1043, 108, 1], [1336, 86], [1500, 84], [1613, 104], [1777, 96], [2080, 110, 1]] as const

export async function buildStreet(k: number): Promise<Street> {
  const fine = Math.min(1.6, k), look = skyLook(DORTMUND_SKY), { elements } = dortmundLayout()
  const houses = elements.filter(e => e.kind === 'house' && e.x < 2700), lamp = elements.find(e => e.kind === 'streetlamp')!, { w: LW, h: LH } = STREET_LAMP_SIZE
  const drawn = await Promise.all(houses.map(async e => ({ e, art: await picture(createElement(HouseArt, { house: e.params.house! }), e.w, e.h, .09, look, e.depth) })))
  const post = await picture(createElement(StreetLampPost, { lamp: lamp.params.streetlamp!, w: LW, h: LH }), LW, LH, 0, look)
  const put = (g: Ctx, only: (depth: number) => boolean) => { for (const { e, art: { image, box: [x, y, w, h] } } of drawn) if (only(e.depth ?? 0)) g.drawImage(image, e.x + x, e.y - WORLD_GROUND_Y + y, w, h) }
  // ---------- far away ----------
  const hills = RANGES.map(({ depth, colors, high, line }, i) => ({
    depth, sheet: sheet([-700, -high, 3500, high + 6], k * .5, g => {
      const dx = EDGE * (1 - depth), at = (p: Point): Point => [p[0] + dx, p[1] - FLOOR]
      if (i === 1) for (const [x, y, w, lit] of [[-90, 726, 60, 2], [0, 714, 48, 9], [53, 712, 60, 3], [150, 708, 125, 13], [283, 739, 190, 2], [1803, 748, 137, 14], [2050, 735, 160, 5]] as const) {
        const cx = x + EDGE * .26; rect(g, '#554d61', cx, y - FLOOR, w, 120); rect(g, '#554d61', cx + w * .1, y - FLOOR - 9, Math.min(34, w * .3), 12)
        for (let r = 0; r < 6; r++) for (let c = 0; c * 13 + 12 < w; c++) rect(g, chanceAt(x + r * 17 + c * 5.3) < lit / 60 ? '#f4c587' : '#6c6577', cx + 8 + c * 13, y - FLOOR + 7 + r * 14, 7, 8)
      }
      g.fillStyle = down(g, -high, 0, ...colors); g.beginPath(); g.moveTo(-700, 6); const p = line.map(at); g.lineTo(p[0][0], p[0][1])
      for (let n = 1; n < p.length - 1; n++) g.quadraticCurveTo(p[n][0], p[n][1], (p[n][0] + p[n + 1][0]) / 2, (p[n][1] + p[n + 1][1]) / 2)
      g.lineTo(2800, p.at(-1)![1]); g.lineTo(2800, 6); g.fill()
    }),
  }))
  hills.push({ depth: .34, sheet: sheet([-700, -210, 3500, 216], k * .5, g => { rect(g, '#383732', -700, 1033 - FLOOR, 3500, 130); woods(g, 1034 - FLOOR, '#383732', FAR_TREES, EDGE * .66) }) })
  hills.push({ depth: .2, sheet: sheet([-700, -170, 3500, 176], k * .5, g => woods(g, 1100 - FLOOR, '#272a25', NEAR_TREES, EDGE * .8)) })
  // ---------- the houses, the lamps ----------
  const panes = houses.flatMap(e => houseOpenings(e.params.house!).filter(o => o.kind === 'window').map(o => openingGeometry(e.params.house!, o)).map(o => ({ x: e.x + o.left * e.w / 100, y: e.y - WORLD_GROUND_Y + o.y * e.h / 100, w: o.w * e.w / 100, h: o.h * e.h / 100, depth: e.depth ?? 0 })))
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
    fronts: sheet([-80, -690, 2700, 700], fine, g => put(g, d => d > 0)),
    near: [sheet([1230, -520, 500, 530], fine, g => put(g, d => d === 0)), sheet([1870, -580, 540, 590], fine, g => put(g, d => d === 0))],
    post: sheet([-LW / 2, -LH, LW, LH + 2], Math.max(1.5, fine * 1.5), g => g.drawImage(post.image, -LW / 2, -LH, LW, LH)),
  }
}
