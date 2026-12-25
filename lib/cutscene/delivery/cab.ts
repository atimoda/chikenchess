// What is seen from the trailer: the street behind it, in perspective, with its lamps out; and, through the glass of the
// cab, the inside of it and, beyond the driver's open door, a road with nobody on it.
import { STAGE, chanceAt, type Ctx } from '../timeline'
import { drawing, paint, under, type Point } from '../drawing'
import { henBadge } from '../cast/people'
import { across, down, glow, line, pick, poly, rect, sheet, type Sheet } from '../stagecraft'
import { opera } from './city'

// ---------- the street, in meters ----------
const F = 900, EYE = 2.1, HORIZON = 420
/** Where something `x` meters to the right, `y` up and `z` away falls on the stage. */
export const spot = (x: number, y: number, z: number): Point => [STAGE.w / 2 + F * x / z, HORIZON - F * (y - EYE) / z]
/** How big a person (239 units, 1.78 m) is there. */
export const tall = (z: number) => F * .00745 / z
/** The lamps, farther to nearer. */
export const POSTS = [{ x: -4.5, z: 42 }, { x: 4.5, z: 27 }, { x: -4.5, z: 17 }, { x: 4.5, z: 10 }] as const
function vista(g: Ctx) {
  g.fillStyle = down(g, 0, HORIZON, '#070c1e', '#16214a', '#3a4574', '#6b5a82'); g.fillRect(-60, -60, 1720, HORIZON + 80)
  g.save(); g.translate(800, HORIZON + 16); g.scale(.36, .36); opera(g); g.restore(); glow(g, 800, HORIZON - 30, 320, '#8fd0ff', .28, .7)
  const road = g.createLinearGradient(0, HORIZON, 0, 900); road.addColorStop(0, '#39426a'); road.addColorStop(.2, '#1f2848'); road.addColorStop(1, '#0c1226'); g.fillStyle = road; g.fillRect(-60, HORIZON + 14, 1720, 560)
  // the stones, the rails, the pavements
  g.globalAlpha = .55; for (let z = 3; z < 60; z *= 1.055) line(g, '#0a1024', 5 / z + .5, spot(-4, 0, z), spot(4, 0, z)); g.globalAlpha = .3; for (let x = -4; x <= 4; x += .5) line(g, '#0a1024', 1.4, spot(x, 0, 60), spot(x, 0, 2.6)); g.globalAlpha = 1
  for (const x of [-1.5, -.1, .1, 1.5]) if (Math.abs(x) > 1) { poly(g, '#7c86ac', spot(x - .05, 0, 60), spot(x + .05, 0, 60), spot(x + .05, 0, 2.6), spot(x - .05, 0, 2.6)) }
  for (const s of [-1, 1]) { poly(g, '#27304e', spot(s * 4, .14, 70), spot(s * 7, .14, 70), spot(s * 7, .14, 2.4), spot(s * 4, .14, 2.4)); poly(g, '#4d587e', spot(s * 4, 0, 70), spot(s * 4, .14, 70), spot(s * 4, .14, 2.4), spot(s * 4, 0, 2.4)) }
  // the houses, both sides, from the end of the street to here
  for (const s of [-1, 1]) for (let i = 7; i >= 0; i--) {
    const z0 = 3 + i * 8 + (s > 0 ? 3 : 0), z1 = z0 + 8, h = 8.6 + chanceAt(i * 3 + s) * 4.4, N = under('#8f9ad6', '#111a3a', .42 + i * .035), color = pick(['#8a6f6a', '#7d7f8e', '#93805f', '#6f7f7a', '#8b6a78'], i * 7 + s), x = s * 6.8
    poly(g, N(color), spot(x, 0, z0), spot(x, h, z0), spot(x, h, z1), spot(x, 0, z1)); poly(g, N('#4a3a48'), spot(x, h, z0), spot(x + s * 1.6, h + 2.4, z0 + 2), spot(x + s * 1.6, h + 2.4, z1 - 2), spot(x, h, z1)); poly(g, N('#cbb890'), spot(x, h, z0), spot(x, h + .3, z0), spot(x, h + .3, z1), spot(x, h, z1)); poly(g, N('#cbb890'), spot(x, 3.5, z0), spot(x, 3.75, z0), spot(x, 3.75, z1), spot(x, 3.5, z1))
    for (let c = 0; c < 3; c++) for (let f = 0; f < 3; f++) {
      const a = z0 + .9 + c * 2.35, b = a + 1.35, y = f ? 1.8 + f * 2.7 : .5, top = y + (f ? 1.65 : 2.4), on = chanceAt(i * 31 + c * 7 + f * 3 + s) > .78
      if (top > h - .4) continue
      poly(g, N('#d8c9a4'), spot(x, y - .14, a - .14), spot(x, top + .14, a - .14), spot(x, top + .14, b + .14), spot(x, y - .14, b + .14)); poly(g, on ? '#ffc76a' : '#0f1734', spot(x, y, a), spot(x, top, a), spot(x, top, b), spot(x, y, b)); line(g, N('#d8c9a4'), 30 / a / 6, spot(x, y, (a + b) / 2), spot(x, top, (a + b) / 2))
    }
  }
  for (const { x, z } of POSTS) { const w = 7 / z, s = Math.sign(x); poly(g, '#10152a', spot(x - .07, 0, z), spot(x + .07, 0, z), spot(x + .05, 4.7, z), spot(x - .05, 4.7, z)); line(g, '#10152a', w * 9, spot(x, 4.5, z), spot(x - s * .5, 4.9, z), spot(x - s * 1.1, 4.7, z)); const [lx, ly] = spot(x - s * 1.1, 4.6, z), r = 26 * 10 / z; poly(g, '#1a2038', [lx - r, ly + r * .3], [lx - r * .4, ly - r * .5], [lx + r * .4, ly - r * .5], [lx + r, ly + r * .3]) }
}

// ---------- through the glass ----------
/** The driver's door, on the far side of the cab: its hole. */
export const EXIT = { l: 1150, r: 1548, top: 96 } as const
/** Nobody, a road, the woods where he comes from, and a moon that found a gap. */
function free(g: Ctx) {
  g.fillStyle = down(g, 60, 560, '#0c1c40', '#1f4478', '#4c86ae', '#8fc0c8'); g.fillRect(1080, 60, 520, 520)
  glow(g, 1322, 246, 300, '#dff2ff', .55); g.fillStyle = '#f2fbff'; g.beginPath(); g.arc(1322, 246, 40, 0, 7); g.fill(); g.fillStyle = '#d3e8f2'; for (const [x, y, r] of [[1310, 238, 9], [1334, 256, 7], [1330, 232, 4]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
  g.fillStyle = 'rgba(18,40,80,.75)'; for (const [x, y, rx, ry] of [[1190, 190, 130, 26], [1470, 300, 150, 30], [1270, 330, 90, 14]]) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill() }
  g.fillStyle = '#2f5a7a'; g.beginPath(); g.moveTo(1080, 520); g.quadraticCurveTo(1200, 430, 1330, 486); g.quadraticCurveTo(1470, 440, 1600, 500); g.lineTo(1600, 620); g.lineTo(1080, 620); g.fill()
  g.fillStyle = '#17364f'; for (let i = 0; i < 44; i++) { const x = 1080 + i * 12.4 + chanceAt(i) * 6, h = 40 + chanceAt(i * 3) * 62; g.beginPath(); g.moveTo(x - 15, 566); g.lineTo(x, 566 - h); g.lineTo(x + 15, 566); g.fill() } g.fillRect(1080, 556, 520, 40)
  g.fillStyle = down(g, 580, 900, '#1f4a5e', '#16334a', '#0d1f34'); g.fillRect(1080, 580, 520, 320)
  g.fillStyle = down(g, 580, 900, '#9cc4d2', '#5c86a4', '#38587c'); g.beginPath(); g.moveTo(1318, 580); g.bezierCurveTo(1350, 610, 1290, 640, 1250, 700); g.bezierCurveTo(1200, 770, 1190, 830, 1130, 910); g.lineTo(1500, 910); g.bezierCurveTo(1460, 800, 1400, 740, 1370, 690); g.bezierCurveTo(1350, 650, 1370, 610, 1330, 580); g.fill()
  g.fillStyle = 'rgba(226,246,255,.5)'; for (const [x, y, rx] of [[1310, 700, 26], [1290, 770, 46], [1330, 640, 12]]) { g.beginPath(); g.ellipse(x, y, rx, rx * .2, 0, 0, 7); g.fill() }
  g.strokeStyle = '#2c6474'; g.lineWidth = 3; for (let i = 0; i < 60; i++) { const x = 1080 + chanceAt(i * 3) * 520, y = 620 + chanceAt(i * 5) * 280, h = 10 + chanceAt(i) * (y - 560) * .12; if (x > 1200 && x < 1440 && y < 800) continue; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 2, y - h * .6, x + 7, y - h); g.stroke() }
}
function cabin(g: Ctx) {
  const hole = new Path2D(); hole.rect(-60, -60, 1720, 1020); hole.roundRect(EXIT.l, EXIT.top, EXIT.r - EXIT.l, 900, 26)
  g.save(); g.clip(hole, 'evenodd'); g.fillStyle = across(g, 0, 1600, '#1a1c26', '#2b2a30', '#38322e'); g.fillRect(-60, -60, 1720, 1020)
  g.fillStyle = down(g, -20, 90, '#1a1820', '#312b2a'); g.fillRect(-60, -60, 1720, 150); for (let x = -40; x < 1660; x += 74) rect(g, 'rgba(0,0,0,.28)', x, -60, 5, 148)
  rect(g, '#4a4034', -60, 84, 1720, 12); rect(g, '#6b5a3c', -60, 84, 1720, 3)
  // what the owner has in there: a calendar of the house, a rag, a bottle of schnapps
  g.save(); g.translate(610, 232); g.rotate(-.03); rect(g, '#cfc3a4', -74, -86, 148, 206, 5); rect(g, '#8f2f2a', -74, -86, 148, 40, 5); paint(g, drawing(henBadge(34, '#cfc3a4'))); g.fillStyle = '#4a4034'; g.font = '600 26px Georgia, serif'; g.textAlign = 'center'; g.fillText('3. März', 0, 64); g.font = '600 22px Georgia, serif'; g.fillText('1966', 0, 94); g.fillStyle = '#5a5348'; g.beginPath(); g.arc(0, -80, 5, 0, 7); g.fill(); g.restore()
  rect(g, '#25262c', 760, 640, 330, 330, 40); rect(g, '#34353d', 772, 650, 306, 26, 14); for (let i = 0; i < 5; i++) rect(g, '#1d1e23', 800 + i * 58, 690, 6, 260, 3)
  g.restore()
  // the door's frame
  g.strokeStyle = '#8a6a12'; g.lineWidth = 26; g.beginPath(); g.roundRect(EXIT.l - 6, EXIT.top - 6, EXIT.r - EXIT.l + 12, 940, 30); g.stroke(); g.strokeStyle = '#d2a01c'; g.lineWidth = 9; g.beginPath(); g.roundRect(EXIT.l - 13, EXIT.top - 13, EXIT.r - EXIT.l + 26, 960, 34); g.stroke(); g.strokeStyle = '#15161a'; g.lineWidth = 8; g.beginPath(); g.roundRect(EXIT.l + 6, EXIT.top + 6, EXIT.r - EXIT.l - 12, 920, 22); g.stroke()
}
/** The door itself, `k` closed: hinged on the right, its window up, the handle on its free side. */
export function door(g: Ctx, k: number) {
  const x = EXIT.r - 14 - (EXIT.r - EXIT.l - 20) * (.09 + .91 * k), r = EXIT.r - 6, up = (1 - k) * 60, w = r - x, at = (u: number, y: number): Point => [x + w * u, y + up * (1 - u) * (y < 500 ? 1 : -1) * .9]
  g.fillStyle = '#a87e10'; g.beginPath(); for (const p of [at(0, 104), at(1, 104), at(1, 960), at(0, 960)]) g.lineTo(...p); g.closePath(); const pane = [at(.13, 158), at(.87, 158), at(.87, 548), at(.13, 548)]; g.moveTo(...pane[0]); for (const p of pane.slice(1).reverse()) g.lineTo(...p); g.closePath(); g.fill('evenodd')
  g.fillStyle = 'rgba(14,24,48,.62)'; g.beginPath(); for (const p of pane) g.lineTo(...p); g.fill(); g.strokeStyle = '#14151a'; g.lineWidth = 9; g.closePath(); g.stroke()
  line(g, '#d8a826', 7, at(.02, 110), at(.02, 950)); poly(g, '#7d5d0c', at(.13, 620), at(.87, 620), at(.87, 900), at(.13, 900)); line(g, '#c9ced8', 15, at(.12, 590), at(.12 + .3 * k + .04, 590))
}
export type Cabin = ReturnType<typeof buildCab>
export function buildCab(k: number) {
  const s = Math.min(1.2, k), all = [-60, -60, 1720, 1020] as const
  return { vista: sheet(all, s, vista), free: sheet([1080, 60, 520, 840], s, free), cabin: sheet(all, Math.min(1, k), cabin, 1.6) } satisfies Record<string, Sheet>
}
