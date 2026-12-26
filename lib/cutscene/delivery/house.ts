// The hen rental (its name is in `names.ts`, by language): the half-timbered farmhouse where hens are rented by the hour. Its front has three openings that
// the camera goes along (the stable, the coop behind its mesh, the warm room), the neon with its name over them, and the
// yard before it. Units: Chi is 222 tall; the ground is y = 0 at the foot of the wall.
import { chanceAt, lerp, type Ctx } from '../timeline'
import { drawing, paint, under, type Point, type Tone } from '../drawing'
import { across, down, glow, lay, line, pick, poly, rect, shade, sheet, type Box, type Sheet } from '../stagecraft'
import { henBadge } from '../cast/people'
import { getLocale } from '@/lib/i18n'
import { clockInNeon, henInNeon, nameInNeon, neonName } from './lettering'

export const STABLE: Box = [110, -440, 450, 396], COOP: Box = [690, -440, 400, 380], ROOM: Box = [1240, -430, 320, 270]
/** The sign over the openings; the bell of the telephone, outside so that it is heard in the yard. */
export const SIGN: Box = [330, -676, 1140, 184], BELL: Point = [1702, -424]
const NIGHT: Tone = under('#8b9ad6', '#0d1636', .3), WARM: Tone = under('#ffdca6', '#4a2208', .1), DIM: Tone = under('#c79a6a', '#1c1020', .34)

// ---------- small things that are used in several places ----------
const badge = (g: Ctx, x: number, y: number, r: number, tone: Tone, ground?: string, hen?: string) => { g.save(); g.translate(x, y); paint(g, drawing(henBadge(r, ground, hen)), tone); g.restore() }
export function crate(g: Ctx, x: number, y: number, w: number, h: number, tone: Tone, mark = true) {
  rect(g, tone('#5b3f28'), x, y - h, w, h, 3)
  for (let i = 0; i < 4; i++) { rect(g, tone(pick(['#a87a4a', '#b5854f', '#9b6f43'], x + i * 3)), x + 3, y - h + 3 + i * (h - 4) / 4, w - 6, (h - 4) / 4 - 3, 2); rect(g, tone('#caa06a'), x + 3, y - h + 3 + i * (h - 4) / 4, w - 6, 2, 1) }
  rect(g, tone('#8a6038'), x + 5, y - h + 2, 10, h - 4, 2); rect(g, tone('#8a6038'), x + w - 15, y - h + 2, 10, h - 4, 2)
  if (mark) badge(g, x + w / 2, y - h / 2, Math.min(w, h) * .3, tone)
}
export function churn(g: Ctx, x: number, y: number, s: number, tone: Tone) {
  g.save(); g.translate(x, y); g.scale(s, s)
  g.fillStyle = across(g, -26, 26, tone('#59616e'), tone('#c3ccd6'), tone('#8d97a5'), tone('#434a56')); g.beginPath(); g.moveTo(-26, 0); g.lineTo(-26, -62); g.quadraticCurveTo(-25, -76, -13, -84); g.lineTo(-13, -96); g.lineTo(13, -96); g.lineTo(13, -84); g.quadraticCurveTo(25, -76, 26, -62); g.lineTo(26, 0); g.quadraticCurveTo(0, 6, -26, 0); g.fill()
  rect(g, tone('#aeb7c3'), -17, -104, 34, 9, 4); line(g, tone('#4b5360'), 2.4, [-26, -56], [26, -56]); line(g, tone('#4b5360'), 2.4, [-26, -8], [26, -8])
  g.strokeStyle = tone('#7d8794'); g.lineWidth = 4; g.beginPath(); g.moveTo(-20, -76); g.quadraticCurveTo(-34, -74, -30, -62); g.moveTo(20, -76); g.quadraticCurveTo(34, -74, 30, -62); g.stroke(); g.restore()
}
const straw = (g: Ctx, x: number, y: number, w: number, h: number, many: number, tone: Tone, seed = 0) => { for (let i = 0; i < many; i++) { const a = chanceAt(seed + i * 1.7) * 3.1, sx = x + chanceAt(seed + i * 3.1) * w, sy = y + chanceAt(seed + i * 5.3) * h, l = 9 + chanceAt(seed + i) * 14; line(g, tone(pick(['#e0b255', '#c79638', '#f0cc7a', '#a87a2a'], seed + i)), 1.8, [sx, sy], [sx + Math.cos(a) * l, sy - Math.abs(Math.sin(a)) * l * .4]) } }
export function bale(g: Ctx, x: number, y: number, w: number, h: number, tone: Tone) {
  rect(g, tone('#b98a35'), x, y - h, w, h, 9); g.save(); g.beginPath(); g.roundRect(x, y - h, w, h, 9); g.clip(); straw(g, x, y - h, w, h, Math.round(w * h / 60), tone, x); g.restore()
  for (const k of [.27, .73]) line(g, tone('#7a4f1e'), 3, [x + w * k, y - h + 1], [x + w * k, y - 1])
  straw(g, x - 6, y - 2, w + 12, 6, 12, tone, x + 9)
}
function boards(g: Ctx, [x, y, w, h]: Box, wide: number, colors: readonly string[], dark: string, seed: number, flat = false) {
  for (let at = 0, i = 0; at < (flat ? h : w); at += wide, i++) {
    const c = pick(colors, seed + i * 1.9), size = Math.min(wide, (flat ? h : w) - at)
    if (flat) rect(g, c, x, y + at, w, size); else rect(g, c, x + at, y, size, h)
    g.strokeStyle = dark; g.lineWidth = 1.2; g.globalAlpha = .4
    for (let n = 0; n < 3; n++) { const o = at + size * (.2 + chanceAt(seed + i + n * .31) * .6), a = chanceAt(seed + i * 2 + n) * .5, b = a + .25 + chanceAt(seed + n) * .25; g.beginPath(); if (flat) { g.moveTo(x + w * a, y + o); g.bezierCurveTo(x + w * (a + .1), y + o + 3, x + w * (b - .1), y + o - 3, x + w * b, y + o) } else { g.moveTo(x + o, y + h * a); g.bezierCurveTo(x + o + 3, y + h * (a + .1), x + o - 3, y + h * (b - .1), x + o, y + h * b) } g.stroke() }
    if (chanceAt(seed + i * 4.7) < .4) { const kx = flat ? x + w * chanceAt(seed + i) : x + at + size * .5, ky = flat ? y + at + size * .5 : y + h * chanceAt(seed + i); g.beginPath(); g.ellipse(kx, ky, flat ? 7 : 4, flat ? 3.4 : 7, 0, 0, 7); g.stroke() }
    g.globalAlpha = 1
    if (flat) rect(g, dark, x, y + at + size - 2.6, w, 2.6); else rect(g, dark, x + at + size - 2.6, y, 2.6, h)
  }
}
/** A timber of the frame, with its grain, a lit edge and its pegs. */
function timber(g: Ctx, a: Point, b: Point, wide: number, tone: Tone, seed = 0) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1])
  g.save(); g.translate(a[0], a[1]); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0]))
  rect(g, tone('#4b3325'), 0, -wide / 2, len, wide); rect(g, tone('#6d4c36'), 0, -wide / 2, len, 3); rect(g, tone('#2c1c15'), 0, wide / 2 - 3.4, len, 3.4)
  g.strokeStyle = tone('#35231a'); g.lineWidth = 1.2; for (let i = 0; i < 3; i++) { const y = -wide * .28 + i * wide * .26; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= len; x += 40) g.lineTo(x, y + (chanceAt(seed + i + x) - .5) * 4); g.stroke() }
  for (const x of [wide * .5, len - wide * .5]) { g.fillStyle = tone('#2c1c15'); g.beginPath(); g.arc(x, 0, 2.6, 0, 7); g.fill() }
  g.restore()
}
function bricks(g: Ctx, [x, y, w, h]: Box, tone: Tone, seed = 0) {
  rect(g, tone('#b7a38c'), x, y, w, h)
  for (let r = 0; r * 13 < h; r++) for (let c = -1; c * 30 < w; c++) {
    const bx = x + c * 30 + (r % 2 ? 15 : 0), l = Math.max(x, bx), e = Math.min(x + w, bx + 27.6), hh = Math.min(10.6, h - r * 13)
    if (e - l > 2) { rect(g, tone(pick(['#a3503a', '#93432f', '#b05a40', '#8a3d2c', '#a85238', '#7d392c'], seed + r * 31 + c)), l, y + r * 13, e - l, hh, 1.5); rect(g, tone('#c57456'), l, y + r * 13, e - l, 1.6) }
  }
}

// ---------- the front ----------
function front(g: Ctx) {
  const N = NIGHT
  // roof: rows of tiles, the ridge, a chimney
  rect(g, N('#7d4a3c'), 1262, -1080, 74, 190); for (let r = 0; r < 15; r++) for (let c = 0; c < 3; c++) rect(g, N(pick(['#a3503a', '#93432f', '#8a3d2c'], r * 7 + c)), 1263 + c * 25 + (r % 2) * 4, -1078 + r * 12.6, 22, 10.6, 1); rect(g, N('#5e5a58'), 1252, -1092, 94, 14, 2)
  poly(g, N('#6a2f28'), [-60, -690], [40, -1000], [1760, -1000], [1860, -690])
  for (let r = 0; r < 12; r++) { const y = -996 + r * 26.6, k = (y + 1000) / 310, l = lerp(40, -60, k), e = lerp(1760, 1860, k); for (let x = l + (r % 2) * 13; x < e - 13; x += 26) { g.fillStyle = N(pick(['#8f4335', '#7e382d', '#9c4d3c', '#733229', '#86402f'], r * 101 + x)); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 25, y); g.lineTo(x + 25, y + 21); g.quadraticCurveTo(x + 12.5, y + 31, x, y + 21); g.fill(); g.strokeStyle = N('#4c211d'); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x + 25, y + 20); g.quadraticCurveTo(x + 12.5, y + 31, x, y + 20); g.stroke() } }
  for (let x = 34; x < 1766; x += 34) { rect(g, N('#a3543f'), x, -1008, 33, 15, 7); rect(g, N('#c0705a'), x + 3, -1007, 26, 3, 2) }
  // the wall: white plaster above, brick between the openings
  rect(g, N('#e6d9c0'), 0, -690, 1800, 690)
  for (let i = 0; i < 70; i++) { g.globalAlpha = .1; g.fillStyle = N(i % 2 ? '#a89572' : '#fff6e4'); g.beginPath(); g.ellipse(chanceAt(i) * 1800, -690 + chanceAt(i * 3) * 230, 30 + chanceAt(i * 7) * 70, 8 + chanceAt(i * 5) * 22, chanceAt(i * 2), 0, 7); g.fill() } g.globalAlpha = 1
  for (const [i, x] of [26, 586, 1116, 1586].entries()) bricks(g, [x, -454, [58, 78, 98, 188][i], 420], N, i * 50)
  // the stone foot of the house
  for (let x = -14, i = 0; x < 1814; i++) { const w = 58 + chanceAt(i) * 50; rect(g, N(pick(['#8f8a82', '#7f7a74', '#9b958b'], i)), x, -36, w - 3, 38, 6); rect(g, N('#b3ada2'), x + 3, -35, w - 9, 3, 2); x += w }
  // the frame
  const post = (x: number, y0 = -690, y1 = -34) => timber(g, [x, y1], [x, y0], 26, N, x)
  for (const x of [13, 97, 573, 677, 1103, 1227, 1573, 1787]) post(x)
  for (const x of [335, 890, 1400]) post(x, -690, -468)
  for (const [i, [a, b]] of ([[[26, -476], [84, -676]], [[322, -476], [196, -676]], [[348, -476], [474, -676]], [[760, -476], [688, -676]], [[1020, -476], [1090, -676]], [[1774, -476], [1700, -676]], [[1586, -676], [1650, -476]]] as [Point, Point][]).entries()) timber(g, a, b, 20, N, i * 9)
  timber(g, [-12, -686], [1812, -686], 26, N, 3); timber(g, [-6, -467], [1806, -467], 28, N, 5); timber(g, [26, -240], [84, -240], 20, N, 7); timber(g, [586, -196], [664, -196], 20, N, 8); timber(g, [1116, -196], [1214, -196], 20, N, 8)
  // under the eave it is always darker
  g.fillStyle = down(g, -700, -560, 'rgba(6,8,24,.6)', 'rgba(6,8,24,0)'); g.fillRect(-10, -700, 1820, 150)
  // rafters' ends, the gutter and its two pipes
  for (let x = 30; x < 1800; x += 86) rect(g, N('#3a271c'), x, -706, 18, 20, 2)
  rect(g, N('#4c5566'), -70, -712, 1940, 15, 7); rect(g, N('#8b97ab'), -68, -711, 1936, 3, 2)
  for (const x of [624, 1166]) { rect(g, N('#4c5566'), x - 8, -700, 16, x < 1000 ? 664 : 520, 5); rect(g, N('#8b97ab'), x - 5, -700, 3, x < 1000 ? 660 : 516, 1); for (const y of [-600, -400, -250]) rect(g, N('#363d4b'), x - 11, y, 22, 7, 2) }
  // the holes
  g.save(); g.globalCompositeOperation = 'destination-out'; for (const [x, y, w, h] of [STABLE, COOP, ROOM]) g.fillRect(x, y, w, h); g.restore()
  // the thickness of the wall, lit from inside
  for (const [[x, y, w, h], c] of [[STABLE, '#b0703a'], [COOP, '#6d5138'], [ROOM, '#c07a38']] as const) {
    poly(g, c, [x, y], [x + 15, y + 9], [x + 15, y + h - 6], [x, y + h]); poly(g, '#3a2114', [x + w, y], [x + w - 15, y + 9], [x + w - 15, y + h - 6], [x + w, y + h]); poly(g, '#5a351c', [x, y], [x + w, y], [x + w - 15, y + 9], [x + 15, y + 9])
  }
  // the sill of the room, the stable's two half doors folded back, the coop's threshold
  rect(g, N('#7a5a3c'), 1222, -162, 356, 17, 3); rect(g, N('#a98056'), 1222, -162, 356, 4, 2); rect(g, N('#6b4a31'), 676, -62, 428, 16, 3); rect(g, N('#916a47'), 676, -62, 428, 4, 2); rect(g, N('#6b4a31'), 96, -46, 478, 14, 3); rect(g, N('#a07448'), 96, -46, 478, 4, 2)
  // the shutters of the room, with a heart cut in each
  for (const [x, w] of [[1164, 60], [1576, 60]]) { rect(g, N('#2f5a4a'), x, -430, w, 272, 3); for (let i = 0; i < 9; i++) rect(g, N('#22453a'), x + 7, -350 + i * 20, w - 14, 4, 1); rect(g, N('#4a7d69'), x + 2, -429, w - 4, 3); g.fillStyle = N('#12241e'); const cx = x + w / 2; g.beginPath(); g.moveTo(cx, -382); g.bezierCurveTo(cx - 18, -396, cx - 10, -412, cx, -402); g.bezierCurveTo(cx + 10, -412, cx + 18, -396, cx, -382); g.fill() }
  // the price of a hen, by the hour
  g.save(); g.translate(624, -300); rect(g, N('#6b4a31'), -46, -76, 92, 150, 4); rect(g, N('#26302c'), -39, -69, 78, 136, 2); g.restore()
  // ivy up the left corner
  for (let i = 0; i < 190; i++) { const k = chanceAt(i * 3.3), y = -20 - k * 620, x = -14 + chanceAt(i * 1.9) * (64 - k * 40) * (chanceAt(i) < .2 ? 1.7 : 1), s = 6 + chanceAt(i * 6.1) * 6; g.fillStyle = N(pick(['#2f5b34', '#3d7040', '#264a2c', '#4d8248'], i)); g.beginPath(); g.moveTo(x, y + s); g.bezierCurveTo(x - s * 1.3, y + s * .2, x - s, y - s, x, y - s * .5); g.bezierCurveTo(x + s, y - s, x + s * 1.3, y + s * .2, x, y + s); g.fill() }
  // the door of the house and its step
  rect(g, N('#3a271c'), 1642, -372, 120, 340, 4); boards(g, [1652, -362, 100, 326], 25, ['#7a3a2a', '#86402e', '#70331f'].map(N), N('#4a1f16'), 4); rect(g, N('#2b1a12'), 1652, -210, 100, 7); g.fillStyle = N('#e0b255'); g.beginPath(); g.arc(1742, -190, 5, 0, 7); g.fill(); rect(g, N('#8f8a82'), 1628, -22, 148, 24, 4); rect(g, N('#b3ada2'), 1630, -22, 144, 4, 2)
  badge(g, 1702, -290, 25, N)
}
/** What is written on the board: one hour, a day, and what each costs. */
function prices(g: Ctx) {
  g.save(); g.translate(624, -300); g.strokeStyle = g.fillStyle = 'rgba(236,240,232,.86)'; g.lineWidth = 2.2; g.textBaseline = 'middle'
  g.save(); g.translate(-1, -45); g.scale(.36, .36); g.lineWidth = 6; g.stroke(new Path2D('M-46 6C-52 -22 -34 -34 -18 -25C-4 -17 6 -24 10 -44C14 -62 34 -64 40 -48C44 -36 38 -20 36 -8C32 18 8 28 -16 25C-34 23 -44 18 -46 6ZM14 -58C10 -72 22 -74 24 -63C27 -76 38 -72 36 -60M41 -47L55 -41L40 -35M-8 25L-10 44M8 24L8 44')); g.restore()
  for (const [i, [turn, price]] of ([[.5, '3 DM'], [1.6, '12 DM'], [6.28, '20 DM']] as const).entries()) {
    const y = -12 + i * 27; g.beginPath(); g.arc(-24, y, 9.5, 0, 7); g.stroke(); g.globalAlpha = .7; g.beginPath(); g.moveTo(-24, y); g.arc(-24, y, 9.5, -Math.PI / 2, -Math.PI / 2 + turn); g.fill(); g.globalAlpha = 1; g.font = '600 17px "Comic Sans MS", "Chalkboard SE", "Segoe Print", cursive'; g.fillText(price, -9, y + 1, 45)
  }
  g.restore()
}
// ---------- the sign ----------
function signBoard(g: Ctx) {
  const [x, y, w, h] = SIGN
  shade(g, x + w / 2, y + h / 2 + 16, w * .56, h * .74, .6)
  rect(g, '#15131d', x, y, w, h, 14); boards(g, [x + 8, y + 8, w - 16, h - 16], 42, ['#2a1c2b', '#2e2030', '#251827'], '#170f1b', 7, true)
  g.strokeStyle = '#a8872f'; g.lineWidth = 5; g.beginPath(); g.roundRect(x + 6, y + 6, w - 12, h - 12, 10); g.stroke(); g.strokeStyle = 'rgba(255,240,190,.35)'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(x + 11, y + 11, w - 22, h - 22, 7); g.stroke()
  for (const bx of [x + 60, x + w / 2, x + w - 60]) { rect(g, '#39404f', bx - 6, y - 16, 12, 22, 3); g.fillStyle = '#c9a04a'; for (const by of [y + 14, y + h - 14]) { g.beginPath(); g.arc(bx, by, 3.4, 0, 7); g.fill() } }
}
/** Where each thing sits on the sign: the name goes between the hen and the clock. */
const HEN_AT: Point = [422, -576], CLOCK_AT: Point = [1396, -584], NAME = { left: 506, right: 1328, y: -584 }
/** How much of each tube is on at `t` when the neon is lit at `at`: a couple of tries, then steady, with a nervous one. */
export const flicker = (t: number, at: number, seed = 0) => {
  const d = t - at
  if (d < 0) return 0
  if (d < .5) return [1, 0, .5, 0, 0, 1, .2, 1, 0, 1][Math.floor(d * 20 + seed) % 10]
  return chanceAt(Math.floor(t * 17) + seed * 31) < .012 ? .35 : .93 + .07 * Math.sin(t * 40 + seed)
}
export type House = ReturnType<typeof buildHouse>
export function neonSign(g: Ctx, art: House, t: number, lit: { first: number; second: number; hen: number; clock: number }) {
  lay(g, art.board)
  lay(g, art.dull)
  if (lit.first > 0) { g.save(); g.globalAlpha *= lit.first; lay(g, art.first); g.restore() }
  if (lit.second > 0) { g.save(); g.globalAlpha *= lit.second; lay(g, art.second); g.restore() }
  g.save(); g.translate(HEN_AT[0], HEN_AT[1]); g.scale(1.06, 1.06); henInNeon(g, t, lit.hen); g.restore()
  g.save(); g.translate(CLOCK_AT[0], CLOCK_AT[1]); clockInNeon(g, t, lit.clock); g.restore()
  // what it throws on the wall
  glow(g, art.name.middles[0], -585, 620, '#ffb43a', .3 * lit.first, .52); glow(g, art.name.middles[1], -585, 480, '#ff4a34', .3 * lit.second, .6); glow(g, HEN_AT[0], HEN_AT[1], 260, '#ffd890', .2 * lit.hen); glow(g, CLOCK_AT[0], CLOCK_AT[1], 260, '#3fd0c8', .26 * lit.clock)
}
/** The two gongs of the telephone's bell; `ring`: how hard they shake (0 to 1). */
export function phoneBell(g: Ctx, t: number, ring: number) {
  const [x, y] = BELL, shake = Math.sin(t * 150) * 2.2 * ring
  g.save(); g.translate(x + shake, y); rect(g, NIGHT('#22262f'), -26, -4, 52, 34, 5)
  for (const side of [-1, 1]) { g.fillStyle = NIGHT('#d8b45a'); g.beginPath(); g.arc(side * 13, 2, 13, 0, 7); g.fill(); g.fillStyle = NIGHT('#fff0c0'); g.beginPath(); g.arc(side * 13 - 4, -3, 3.4, 0, 7); g.fill() }
  g.strokeStyle = NIGHT('#e8e2d2'); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 22); g.lineTo(Math.sin(t * 150) * 6 * ring, 4); g.stroke(); g.restore()
  if (ring > .02) { g.save(); g.strokeStyle = '#ffe9a8'; g.lineCap = 'round'; for (const side of [-1, 1]) for (let i = 0; i < 2; i++) { const k = (t * 3.4 + i * .5) % 1; g.globalAlpha = (1 - k) * ring; g.lineWidth = 4; g.beginPath(); g.arc(x, y + 6, 40 + k * 34, side > 0 ? -.75 : Math.PI - .55, side > 0 ? .55 : Math.PI + .75); g.stroke() } g.restore() }
}

// ---------- inside ----------
function stable(g: Ctx) {
  const [x, y, w, h] = STABLE, W = WARM
  boards(g, [x - 60, y - 30, w + 120, h - 40], 37, ['#9a6a3c', '#8e6034', '#a57343', '#865a30'].map(W), W('#5c3a1c'), 11)
  rect(g, W('#6a4524'), x - 60, y + 96, w + 120, 15); rect(g, W('#a8784a'), x - 60, y + 96, w + 120, 3)
  // on the wall: a fork, a collar, ropes, the radio on its shelf
  line(g, W('#7a5530'), 6, [x + 36, y + 292], [x + 60, y + 120]); g.strokeStyle = W('#59606b'); g.lineWidth = 4; g.beginPath(); g.moveTo(x + 48, y + 74); g.lineTo(x + 53, y + 104); g.quadraticCurveTo(x + 64, y + 124, x + 76, y + 107); g.lineTo(x + 80, y + 78); g.moveTo(x + 64, y + 76); g.lineTo(x + 62, y + 118); g.stroke()
  g.strokeStyle = W('#c9a56a'); g.lineWidth = 5; g.beginPath(); g.ellipse(x + 132, y + 152, 17, 32, .1, 0, 7); g.ellipse(x + 137, y + 154, 12, 26, .1, 0, 7); g.stroke()
  // the way to the coop, dark
  rect(g, W('#4a2f18'), x + w - 74, y + 122, 96, 240, 3); rect(g, '#1b120e', x + w - 66, y + 130, 90, 232, 2)
  // the floor, deep in straw
  g.fillStyle = down(g, y + h - 78, y + h + 10, W('#7a5628'), W('#a77c3a')); g.fillRect(x - 60, y + h - 76, w + 120, 90)
  g.fillStyle = 'rgba(40,18,6,.35)'; g.fillRect(x - 60, y + h - 78, w + 120, 10)
  straw(g, x - 50, y + h - 66, w + 100, 66, 260, W, 5)
  bale(g, x + 4, y + h - 58, 96, 54, W); bale(g, x + 16, y + h - 110, 84, 50, W)
  // sacks of corn with the mark of the house
  for (const [sx, s] of [[x + 188, 1], [x + 236, .86]]) { g.save(); g.translate(sx, y + h - 62); g.scale(s, s); g.fillStyle = W('#c8a878'); g.beginPath(); g.moveTo(-28, 0); g.quadraticCurveTo(-36, -44, -20, -72); g.quadraticCurveTo(0, -84, 18, -72); g.quadraticCurveTo(36, -44, 28, 0); g.fill(); g.strokeStyle = W('#8a6a40'); g.lineWidth = 2.6; g.beginPath(); g.moveTo(-18, -70); g.quadraticCurveTo(0, -60, 18, -71); g.stroke(); badge(g, 0, -32, 14, W, '#d9bf94', '#8a3020'); g.restore() }
}
/** Over each nest hangs a round plate: a hen on green for who is in, a clock on red for who is out, by the hour. */
export const PLATES: readonly Point[] = [[760, -398], [846, -398], [932, -398], [1018, -398]]
export function plate(g: Ctx, [x, y]: Point, r: number, turn: number, tone: Tone) {
  const inside = Math.cos(turn * Math.PI) > 0, wide = Math.max(.06, Math.abs(Math.cos(turn * Math.PI)))
  line(g, tone('#2a1b12'), r * .09, [x, y - r * 1.5], [x - r * .5, y - r * .8]); line(g, tone('#2a1b12'), r * .09, [x, y - r * 1.5], [x + r * .5, y - r * .8]); g.fillStyle = tone('#c9a04a'); g.beginPath(); g.arc(x, y - r * 1.5, r * .12, 0, 7); g.fill()
  g.save(); g.translate(x, y); g.scale(wide, 1); g.fillStyle = tone('#2a1b12'); g.beginPath(); g.arc(r * .05, r * .08, r * 1.02, 0, 7); g.fill(); g.fillStyle = tone(inside ? '#3f8a52' : '#b8352a'); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.strokeStyle = tone('#f3e4c0'); g.lineWidth = r * .1; g.beginPath(); g.arc(0, 0, r * .84, 0, 7); g.stroke()
  if (inside) badge(g, 0, r * .03, r * .74, tone, '#3f8a52', '#fff3d2')
  else { g.beginPath(); g.arc(0, 0, r * .5, 0, 7); g.moveTo(0, -r * .34); g.lineTo(0, 0); g.lineTo(r * .24, r * .14); g.stroke() }
  g.restore()
}
/** Chi's own plate, in the coop, once Chi is out. */
export const rented = (g: Ctx) => plate(g, PLATES[3], 15, 1, DIM)
function coop(g: Ctx) {
  const [x, y, w, h] = COOP, C = DIM
  boards(g, [x - 60, y - 30, w + 120, h + 40], 44, ['#7a5a40', '#6f5038', '#84624a'].map(C), C('#3e2a1c'), 23)
  // the nests, numbered: all of them empty but one
  rect(g, C('#4c3523'), x + 24, y + 62, 352, 110, 3)
  for (let i = 0; i < 4; i++) {
    const nx = x + 32 + i * 86; rect(g, '#120d12', nx, y + 70, 76, 94, 2); g.fillStyle = C('#d0a04a'); g.beginPath(); g.ellipse(nx + 38, y + 158, 36, 15, 0, Math.PI, 0); g.fill(); straw(g, nx + 6, y + 146, 60, 14, 16, C, i * 40)
    rect(g, C('#a57a4e'), nx - 2, y + 158, 80, 12, 2)
  }
  rect(g, C('#8a6444'), x + 18, y + 170, 364, 8, 2)
  for (const [i, at] of PLATES.entries()) plate(g, at, 15, i === 3 ? 0 : 1, C)
  // a perch and a drinker
  rect(g, C('#9a7550'), x - 50, y + 268, w + 100, 10, 4); rect(g, C('#c29a70'), x - 50, y + 268, w + 100, 3, 1)
  g.fillStyle = down(g, y + h - 60, y + h, C('#5c4426'), C('#7a5c34')); g.fillRect(x - 60, y + h - 58, w + 120, 70); straw(g, x - 50, y + h - 50, w + 100, 46, 150, C, 77)
  // little light of its own, more from the stable's side
  g.fillStyle = across(g, x - 40, x + w, 'rgba(255,170,80,.24)', 'rgba(255,170,80,0)', 'rgba(20,30,70,.25)'); g.fillRect(x - 60, y - 30, w + 120, h + 50)
}
/** The mesh over the coop, its little door and its bolt. */
function mesh(g: Ctx) {
  const [x, y, w, h] = COOP; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.strokeStyle = '#8f98ad'; g.lineWidth = 1.5; g.globalAlpha = .62; g.beginPath()
  for (let r = -1; r * 27 < h + 30; r++) for (let c = -1; c * 32 < w + 40; c++) { const mx = x + c * 32 + (r % 2 ? 16 : 0), my = y + r * 27; g.moveTo(mx, my); g.lineTo(mx + 16, my + 9); g.lineTo(mx + 32, my); g.moveTo(mx + 16, my + 9); g.lineTo(mx + 16, my + 27) }
  g.stroke(); g.globalAlpha = .5; g.strokeStyle = '#dfe6f5'; g.lineWidth = .8; g.stroke(); g.restore()
  for (const px of [x + 4, x + w - 4]) line(g, NIGHT('#7a5a3c'), 9, [px, y + 4], [px, y + h]); line(g, NIGHT('#7a5a3c'), 9, [x, y + 5], [x + w, y + 5])
}
function room(g: Ctx) {
  const [x, y, w, h] = ROOM, W = WARM
  rect(g, W('#b5793f'), x - 60, y - 30, w + 120, h + 60)
  for (let i = 0; i < 16; i++) { rect(g, W(i % 2 ? '#bd8148' : '#ab7038'), x - 60 + i * 28, y - 30, 28, 200); for (let r = 0; r < 6; r++) { g.fillStyle = W('#d49a5c'); g.beginPath(); g.ellipse(x - 46 + i * 28, y - 8 + r * 34 + (i % 2) * 17, 4, 6, 0, 0, 7); g.fill() } }
  rect(g, W('#74461f'), x - 60, y + 166, w + 120, 8)
  // a picture of the family: the owner, a hen, and a pig half out of it
  rect(g, W('#5a3417'), x + 128, y + 26, 84, 66, 3); rect(g, W('#e8d3a8'), x + 135, y + 33, 70, 52); g.fillStyle = W('#3f7a52'); g.beginPath(); g.arc(x + 158, y + 85, 15, Math.PI, 0); g.fill(); g.fillStyle = W('#e0ad84'); g.beginPath(); g.arc(x + 158, y + 62, 8, 0, 7); g.fill(); rect(g, W('#d8b55e'), x + 146, y + 54, 24, 3.4, 2); rect(g, W('#d8b55e'), x + 152, y + 47, 12, 8, 3); badge(g, x + 182, y + 72, 11, W, '#e8d3a8', '#e08a1c'); g.fillStyle = W('#f4917f'); g.beginPath(); g.arc(x + 206, y + 78, 8, Math.PI * .5, Math.PI * 1.5); g.fill()
  // the bed
  rect(g, W('#6a4020'), x - 60, y + 236, 330, 60, 4); g.fillStyle = W('#e6d5b2'); g.beginPath(); g.roundRect(x - 60, y + 218, 322, 26, 12); g.fill(); g.fillStyle = W('#cdb88e'); g.fillRect(x - 60, y + 236, 318, 6)
}
/** The stove, its door a mouth of fire. */
const STOVE: Point = [1530, -166]
export function stove(g: Ctx, t: number) {
  const [x, y] = STOVE, f = .8 + Math.sin(t * 9) * .08 + Math.sin(t * 23) * .06
  rect(g, '#26201f', x - 9, y - 300, 17, 170, 3); rect(g, '#3a3130', x - 6, y - 300, 4, 170)
  g.fillStyle = across(g, x - 46, x + 46, '#3d3231', '#574746', '#1f1918'); g.beginPath(); g.roundRect(x - 42, y - 136, 84, 140, 12); g.fill(); rect(g, '#1b1514', x - 48, y - 140, 96, 10, 4)
  g.fillStyle = `rgb(255,${Math.round(96 + 40 * f)},34)`; g.beginPath(); g.roundRect(x - 25, y - 92, 50, 42, 9); g.fill(); g.fillStyle = '#ffc64a'; g.beginPath(); for (let i = 0; i < 4; i++) { const fx = x - 17 + i * 12, up = 12 + 13 * Math.abs(Math.sin(t * (6 + i) + i * 2)); g.moveTo(fx - 6, y - 52); g.quadraticCurveTo(fx, y - 52 - up * 1.5, fx + 6, y - 52) } g.fill()
  for (let i = 0; i < 4; i++) rect(g, '#1b1514', x - 22 + i * 13, y - 93, 4, 44, 1)
  // a kettle
  g.fillStyle = '#8b4a34'; g.beginPath(); g.ellipse(x - 4, y - 156, 24, 18, 0, 0, 7); g.fill(); g.strokeStyle = '#8b4a34'; g.lineWidth = 5; g.beginPath(); g.arc(x - 4, y - 170, 17, Math.PI, 0); g.moveTo(x - 25, y - 156); g.lineTo(x - 38, y - 170); g.stroke()
  glow(g, x, y - 70, 330, '#ff8a2c', .26 * f)
}
/** Glass and wood of the room's window. */
function panes(g: Ctx) {
  const [x, y, w, h] = ROOM
  g.fillStyle = 'rgba(190,215,255,.07)'; g.fillRect(x, y, w, h); g.fillStyle = 'rgba(255,255,255,.09)'; poly(g, 'rgba(255,255,255,.08)', [x + 30, y + h], [x + 150, y], [x + 196, y], [x + 76, y + h])
  const bar = (a: Point, b: Point, wide: number) => { line(g, '#3a2417', wide, a, b); line(g, '#8a5a34', wide * .3, [a[0] - wide * .2, a[1] - wide * .2], [b[0] - wide * .2, b[1] - wide * .2]) }
  bar([x + w / 2, y], [x + w / 2, y + h], 12); bar([x, y + h * .36], [x + w, y + h * .36], 9); for (const [a, b] of [[[x + 5, y], [x + 5, y + h]], [[x + w - 5, y], [x + w - 5, y + h]], [[x, y + 5], [x + w, y + 5]], [[x, y + h - 4], [x + w, y + h - 4]]] as [Point, Point][]) bar(a, b, 12)
}

// ---------- around ----------
function sky(g: Ctx) {
  g.fillStyle = down(g, -1500, -250, '#070d22', '#0f1a3a', '#1f3158', '#33486c'); g.fillRect(-1400, -1500, 5200, 1800)
  for (let i = 0; i < 26; i++) { g.globalAlpha = .1 + chanceAt(i) * .12; g.fillStyle = i % 2 ? '#0b1330' : '#3c4f78'; g.beginPath(); g.ellipse(-1300 + chanceAt(i * 2.3) * 5000, -1450 + chanceAt(i * 4.1) * 900, 240 + chanceAt(i * 3) * 420, 34 + chanceAt(i * 5) * 60, 0, 0, 7); g.fill() } g.globalAlpha = 1
}
function woods(g: Ctx) {
  for (let row = 0; row < 3; row++) for (let i = 0; i < 30; i++) {
    const x = -1200 + i * 160 + chanceAt(i * 3 + row * 50) * 120, s = .75 + chanceAt(i + row * 20) * .6, y = -30 + row * 24, c = ['#13223f', '#0e1a34', '#0a1329'][row]
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.fillRect(-8, -90, 16, 100)
    for (let k = 0; k < 5; k++) { const w = 118 - k * 20, ty = -70 - k * 76; g.beginPath(); g.moveTo(-w, ty); g.quadraticCurveTo(-w * .4, ty - 40, 0, ty - 134); g.quadraticCurveTo(w * .4, ty - 40, w, ty); g.quadraticCurveTo(w * .5, ty + 12, 0, ty - 8); g.quadraticCurveTo(-w * .5, ty + 12, -w, ty); g.fill() }
    g.restore()
  }
}
/** The yard: stones by the wall, then mud with cart tracks, all of it wet. */
function yard(g: Ctx) {
  g.fillStyle = down(g, -4, 330, '#232c49', '#182039', '#0c1226'); g.fillRect(-1400, -4, 5200, 420)
  for (let r = 0; r < 7; r++) { const y = 4 + r * (9 + r * 1.6), hh = 9 + r * 1.9, w = 26 + r * 6; for (let c = 0; c * w < 3000; c++) { const x = -500 + c * w + (r % 2) * w * .5 + chanceAt(c + r * 9) * 6; g.fillStyle = pick(['#38425f', '#303a57', '#3f4968', '#2a3350'], r * 60 + c); g.beginPath(); g.ellipse(x, y, w * .47, hh * .48, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(150,170,220,.16)'; g.beginPath(); g.ellipse(x - w * .06, y - hh * .16, w * .32, hh * .16, 0, 0, 7); g.fill() } }
  g.fillStyle = down(g, 84, 130, 'rgba(24,31,54,0)', '#151c33'); g.fillRect(-1400, 84, 5200, 60); g.fillStyle = down(g, 128, 400, '#151c33', '#0a0f20'); g.fillRect(-1400, 128, 5200, 300)
  for (let i = 0; i < 90; i++) { const y = 120 + chanceAt(i * 3.7) ** 1.4 * 280, x = -1300 + chanceAt(i * 1.3) * 5000, w = 50 + chanceAt(i * 5) * 170; g.fillStyle = i % 2 ? 'rgba(66,82,126,.2)' : 'rgba(4,7,18,.4)'; g.beginPath(); g.ellipse(x, y, w, 3 + (y - 100) * .03, 0, 0, 7); g.fill() }
  for (const y of [152, 236]) { g.strokeStyle = 'rgba(3,6,16,.5)'; g.lineWidth = 12 + (y - 150) * .1; g.beginPath(); g.moveTo(-1400, y + 6); g.bezierCurveTo(-200, y - 6, 900, y + 10, 3800, y - 2); g.stroke(); g.strokeStyle = 'rgba(110,132,190,.18)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-1400, y - 1); g.bezierCurveTo(-200, y - 13, 900, y + 3, 3800, y - 9); g.stroke() }
}
/** Things left by the wall, in front of it. */
function clutter(g: Ctx) {
  const N = NIGHT
  for (const [x, y, rx] of [[1168, 14, 60], [604, 10, 62], [48, 8, 70], [1610, 12, 60]]) shade(g, x, y, rx, 9, .65)
  // the barrel under the gutter, brimming
  g.fillStyle = across(g, 1130, 1206, N('#3a2619'), N('#7a5638'), N('#5a3e28'), N('#271910')); g.beginPath(); g.moveTo(1134, -136); g.quadraticCurveTo(1118, -64, 1134, 12); g.lineTo(1202, 12); g.quadraticCurveTo(1218, -64, 1202, -136); g.fill(); g.strokeStyle = N('#59606b'); g.lineWidth = 6; for (const [y, w] of [[-116, 39], [-62, 44], [-10, 39]]) { g.beginPath(); g.moveTo(1168 - w, y); g.quadraticCurveTo(1168, y + 8, 1168 + w, y); g.stroke() }
  g.fillStyle = '#22335c'; g.beginPath(); g.ellipse(1168, -136, 35, 8, 0, 0, 7); g.fill(); g.strokeStyle = N('#8a6a48'); g.lineWidth = 4; g.stroke()
  // crates ready to go, each with the mark of the house
  crate(g, 586, 10, 66, 58, N); crate(g, 592, -48, 56, 46, N, false)
  // the one somebody climbs on, under the window
  shade(g, 1238, 20, 52, 7, .6); crate(g, 1200, 20, 74, 56, N)
  churn(g, 1604, 12, .98, N); churn(g, 1650, 18, .8, N)
}
/** The house, painted once. `k`: canvas pixels per stage unit. */
export function buildHouse(k: number) {
  const fine = Math.min(1.7, 1.45 * k), neon: Box = [SIGN[0] - 90, SIGN[1] - 90, SIGN[2] + 180, SIGN[3] + 180], name = neonName(getLocale(), NAME.left, NAME.right, NAME.y)
  const sheets = {
    sky: sheet([-1400, -1500, 5200, 1800], .2 * k, sky), woods: sheet([-1300, -640, 4900, 700], .5 * k, woods, 2.4),
    farFront: sheet([300, -760, 1500, 1000], .5 * k, g => { front(g); for (const [[x, y, w, h], top, low] of [[COOP, '#5a3a24', '#3a2416'], [ROOM, '#d08a48', '#8a4a22']] as const) { g.fillStyle = down(g, y, y + h, top, low); g.fillRect(x, y, w, h) } signBoard(g); nameInNeon(g, name, [1, 1]); yard(g) }, 9),
    front: sheet([-80, -1100, 1960, 1106], fine, g => { front(g); prices(g) }), stable: sheet([STABLE[0] - 60, STABLE[1] - 30, STABLE[2] + 120, STABLE[3] + 44], 1.7 * k, stable), coop: sheet([COOP[0] - 60, COOP[1] - 30, COOP[2] + 120, COOP[3] + 44], 1.7 * k, coop), room: sheet([ROOM[0] - 60, ROOM[1] - 30, ROOM[2] + 120, ROOM[3] + 60], 1.7 * k, room),
    mesh: sheet(COOP, 2 * k, mesh), panes: sheet([ROOM[0] - 8, ROOM[1] - 8, ROOM[2] + 16, ROOM[3] + 16], 1.7 * k, panes), yard: sheet([-1400, -4, 5200, 420], .55 * k, yard), clutter: sheet([-40, -210, 1760, 240], fine, clutter),
    board: sheet([SIGN[0] - 130, SIGN[1] - 40, SIGN[2] + 260, SIGN[3] + 110], fine, signBoard), dull: sheet(neon, fine, g => nameInNeon(g, name, [0, 0])), first: sheet(neon, fine, g => nameInNeon(g, name, [1])), second: sheet(neon, fine, g => nameInNeon(g, name, [undefined, 1])),
  } satisfies Record<string, Sheet>
  return { ...sheets, name }
}
