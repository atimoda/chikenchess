// The house of the delivery, in the colors it has in the playground (lib/pigchicken/playground-dortmund.ts): a wall to
// throw shadows on, the porch at its right, the bell with the name on it, and the same place seen from the ground.
import { chanceAt, lerp, type Ctx } from '../timeline'
import { under, type Tone } from '../drawing'
import { across, down, glow, line, pick, poly, rect, sheet, type Sheet } from '../stagecraft'

const WALL = '#94704f', TRIM = '#d9c08f', DOOR = '#6e2430'
/** The ground before the wall, and the door's side of the porch. */
export const FLOOR = 742, PORCH = 1290
function wall(g: Ctx, tone: Tone) {
  g.fillStyle = tone(WALL); g.fillRect(-100, -100, 1800, FLOOR + 100)
  // plaster that has seen some winters, with the bricks showing where it fell
  for (let i = 0; i < 260; i++) { g.globalAlpha = .1 + chanceAt(i) * .12; g.fillStyle = tone(pick(['#7d5c40', '#a98560', '#866345', '#b8946c'], i)); g.beginPath(); g.ellipse(-80 + chanceAt(i * 1.7) * 1760, -60 + chanceAt(i * 3.1) * 780, 16 + chanceAt(i * 5) * 90, 5 + chanceAt(i * 7) * 22, chanceAt(i * 9) - .5, 0, 7); g.fill() } g.globalAlpha = 1
  for (const [bx, by, w, h] of [[120, 190, 150, 92], [985, 560, 190, 84], [520, 36, 130, 60]] as const) { g.save(); g.beginPath(); g.moveTo(bx, by + h * .2); for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2, r = .8 + chanceAt(i + bx) * .3; g.lineTo(bx + w / 2 + Math.cos(a) * w * .5 * r, by + h / 2 + Math.sin(a) * h * .5 * r) } g.closePath(); g.clip(); rect(g, tone('#b09a80'), bx - 20, by - 20, w + 40, h + 40); for (let r = 0; r < 9; r++) for (let c = -1; c < 7; c++) rect(g, tone(pick(['#a3503a', '#93432f', '#b05a40', '#8a3d2c'], r * 9 + c)), bx + c * 34 + (r % 2) * 17, by - 6 + r * 14, 31, 11.4, 1.5); g.restore() }
  g.strokeStyle = tone('#6f5138'); g.lineWidth = 1.8; for (const d of ['M310 -20l22 60l-14 44l30 52l-8 40', 'M1130 90l-26 48l18 40l-34 62', 'M700 640l40 -46l-10 -40l36 -38']) g.stroke(new Path2D(d))
  // the foot of the wall
  for (let x = -90, i = 0; x < 1700; i++) { const w = 100 + chanceAt(i * 3) * 80; rect(g, tone(pick(['#8b8378', '#7b746b', '#969085'], i)), x, FLOOR - 74, w - 4, 78, 6); rect(g, tone('#b4ada0'), x + 4, FLOOR - 73, w - 12, 4, 2); x += w }
  rect(g, tone(TRIM), -100, FLOOR - 88, 1800, 13, 2); rect(g, tone('#a78d5e'), -100, FLOOR - 78, 1800, 4)
  // a rain pipe
  rect(g, tone('#6b7182'), 36, -100, 26, FLOOR + 40, 9); rect(g, tone('#a4adc2'), 41, -100, 5, FLOOR + 40, 2); for (const y of [120, 420]) rect(g, tone('#4b505f'), 31, y, 36, 13, 3)
}
/** The porch from the side: two steps, a post, the small roof, the frame of the door. */
function porch(g: Ctx) {
  const N = under('#8f9ad0', '#0d1430', .3)
  g.fillStyle = N('#6b5040'); g.fillRect(PORCH + 108, -100, 320, FLOOR + 100); rect(g, N('#4a372c'), PORCH + 108, -100, 12, FLOOR + 100)
  poly(g, N('#4a2f33'), [PORCH - 118, 130], [PORCH + 116, 24], [PORCH + 420, 24], [PORCH + 420, 130]); for (let r = 0; r < 4; r++) line(g, N('#33191f'), 3, [PORCH - 90 + r * 54, 118 - r * 25], [PORCH + 420, 118 - r * 25]); rect(g, N(TRIM), PORCH - 122, 126, 560, 17, 3); rect(g, N('#a78d5e'), PORCH - 122, 139, 560, 5)
  rect(g, N(TRIM), PORCH - 92, 142, 22, FLOOR - 188, 3); rect(g, N('#f0dcae'), PORCH - 89, 142, 5, FLOOR - 188, 2); rect(g, N('#a78d5e'), PORCH - 100, 142, 38, 14, 3); rect(g, N('#a78d5e'), PORCH - 100, FLOOR - 62, 38, 16, 3); poly(g, N(TRIM), [PORCH - 70, 156], [PORCH - 30, 156], [PORCH - 70, 204])
  rect(g, N('#a39c90'), PORCH - 130, FLOOR - 46, 560, 24, 4); rect(g, N('#c9c2b4'), PORCH - 130, FLOOR - 46, 560, 5, 2); rect(g, N('#8d877c'), PORCH - 176, FLOOR - 23, 600, 27, 4); rect(g, N('#b8b1a3'), PORCH - 176, FLOOR - 23, 600, 5, 2)
  // the lamp under the roof
  rect(g, N('#2a2a34'), PORCH - 6, 144, 5, 30); g.fillStyle = N('#2a2a34'); g.beginPath(); g.moveTo(PORCH - 24, 190); g.lineTo(PORCH - 12, 170); g.lineTo(PORCH + 6, 170); g.lineTo(PORCH + 18, 190); g.fill(); rect(g, '#ffe8b0', PORCH - 14, 190, 23, 24, 5); glow(g, PORCH - 3, 202, 190, '#ffc46a', .6)
}
/** The bell from near: a brass plate, a white button, the name of the house. */
function bellPlate(g: Ctx) {
  const N = under('#c3b6c8', '#14122a', .16)
  g.fillStyle = N(TRIM); g.fillRect(0, 0, 1600, 900); for (let i = 0; i < 46; i++) { g.strokeStyle = N(pick(['#c4a873', '#e6d0a2', '#b89b66'], i)); g.globalAlpha = .5; g.lineWidth = 2 + chanceAt(i) * 5; const y = chanceAt(i * 3) * 900; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(500, y + 20 - chanceAt(i) * 40, 1000, y - 14, 1600, y + 10); g.stroke() } g.globalAlpha = 1
  rect(g, N('#8f7443'), 0, 0, 180, 900); rect(g, N('#f2dfb2'), 176, 0, 10, 900); rect(g, N(DOOR), 1330, 0, 300, 900); rect(g, N('#3f1219'), 1322, 0, 16, 900); rect(g, N('#8e3a48'), 1400, 120, 14, 700)
  g.fillStyle = 'rgba(30,14,10,.4)'; g.beginPath(); g.roundRect(538, 168, 420, 590, 44); g.fill()
  g.fillStyle = across(g, 520, 950, N('#8a6a26'), N('#f0d078'), N('#d3aa4c'), N('#fbe7a4'), N('#a07c30')); g.beginPath(); g.roundRect(520, 150, 420, 590, 40); g.fill(); g.strokeStyle = N('#6f521a'); g.lineWidth = 5; g.stroke(); g.strokeStyle = N('#fff3c4'); g.lineWidth = 3; g.beginPath(); g.roundRect(538, 168, 384, 554, 28); g.stroke()
  for (const [x, y] of [[566, 196], [894, 196], [566, 694], [894, 694]]) { g.fillStyle = N('#8a6a26'); g.beginPath(); g.arc(x, y, 13, 0, 7); g.fill(); line(g, N('#4b370f'), 4, [x - 8, y - 5], [x + 8, y + 5]) }
  rect(g, N('#f4ecd4'), 590, 560, 280, 84, 6); g.strokeStyle = N('#8a6a26'); g.lineWidth = 4; g.strokeRect(590, 560, 280, 84); g.fillStyle = N('#2a2018'); g.font = 'italic 600 46px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.fillText('v. Faninal', 730, 617, 250)
  g.fillStyle = N('#6f521a'); g.beginPath(); g.arc(730, 374, 116, 0, 7); g.fill(); g.fillStyle = across(g, 620, 840, N('#fbe7a4'), N('#a07c30'), N('#f0d078')); g.beginPath(); g.arc(730, 368, 108, 0, 7); g.fill(); g.fillStyle = N('#54401a'); g.beginPath(); g.arc(730, 370, 78, 0, 7); g.fill()
}
// ---------- the same place from the ground ----------
/** From very low, along the wall: where the wall meets the ground, where the door's light comes from, and the stones, in
 * rows that repeat every `ROUND` units. */
export const LOW = { line: 560, door: 3100 } as const
const ROUND = 1600, ROWS = 11
const rowAt = (r: number) => LOW.line + 390 * (r / ROWS) ** 1.6
function lowGround(g: Ctx, tone: Tone) {
  g.fillStyle = tone('#454e69'); g.fillRect(0, LOW.line, ROUND, 400)
  for (let r = 0; r < ROWS; r++) {
    const y = rowAt(r), h = rowAt(r + 1) - y, many = Math.round(ROUND / (h * 3.1)), w = ROUND / many
    for (let c = -1; c <= many; c++) { const seed = (c + many) % many + r * 57, x = c * w + (r % 2) * w * .5 + (chanceAt(seed) - .5) * w * .07; g.fillStyle = tone(pick(['#5d6885', '#525d7a', '#66718f', '#4b5571'], seed)); g.beginPath(); g.roundRect(x, y + h * .04, w * .95, h * .9, h * .3); g.fill(); g.fillStyle = tone('#9aa6c6'); g.globalAlpha = .4; g.beginPath(); g.roundRect(x + w * .07, y + h * .09, w * .74, h * .13, h * .06); g.fill(); g.globalAlpha = 1 }
  }
}
/** The stones under a camera at `x`: the nearer the row, the faster it goes by. */
export function layGround(g: Ctx, { image }: Sheet, x: number) {
  const k = image.width / ROUND
  for (let r = 0; r < ROWS; r++) {
    const y = rowAt(r), h = rowAt(r + 1) - y, off = -x * lerp(-.06, .34, r / ROWS), from = Math.floor((x - 900 - off) / ROUND) * ROUND + off
    for (let at = from; at < x + 900; at += ROUND) g.drawImage(image, 0, (y - LOW.line) * k, image.width, h * k, at, y, ROUND + .8, h + .8)
  }
}
function lowWall(g: Ctx, tone: Tone) { g.save(); g.translate(-900, LOW.line - FLOOR * 1.45); g.scale(1.45, 1.45); for (let i = 0; i < 2; i++) { wall(g, tone); g.translate(1700, 0) } g.restore() }
/** The side of the house where the door is, seen on edge: the steps, the post of the porch, and nothing of who is inside. */
function doorSide(g: Ctx) {
  const N = under('#8f9ad0', '#0d1430', .34), W = under('#ffdca0', '#5a2a10', .1), x = LOW.door
  rect(g, N('#6b5040'), x, -260, 620, 900); rect(g, N('#4a372c'), x, -260, 26, 900); rect(g, N(TRIM), x - 14, -260, 30, 770, 4); rect(g, W('#fff0c4'), x - 14, -260, 8, 770, 3)
  for (const [dx, y, w, h] of [[-128, 508, 740, 40], [-236, 548, 850, 48]] as const) { rect(g, N('#a39c90'), x + dx, y, w, h, 6); rect(g, W('#e6dcc6'), x + dx, y, w, 11, 5); rect(g, N('#6d675e'), x + dx, y + h - 9, w, 9, 4) }
  rect(g, N(TRIM), x - 214, -260, 38, 780, 5); rect(g, W('#fff0c4'), x - 184, -260, 9, 780, 3); rect(g, N('#a78d5e'), x - 224, 486, 60, 26, 5); rect(g, W('#fff0c4'), x - 176, 488, 12, 22, 3)
}
export type Doorway = ReturnType<typeof buildDoorway>
export function buildDoorway(k: number) {
  const s = Math.min(1.2, k), all = [-100, -100, 1800, 1000] as const, long = [-900, -160, 4600, 724] as const, low = [0, LOW.line, ROUND, 400] as const, rough = Math.min(.8, k)
  return {
    wall: sheet([-100, -100, 1800, 860], s, g => wall(g, under('#7f8cc8', '#0a1028', .5))), wallLit: sheet([-100, -100, 1800, 860], s, g => wall(g, under('#ffe6b4', '#7a3c10', .06))), porch: sheet(all, s, porch), bell: sheet([0, 0, 1600, 900], s, bellPlate),
    low: sheet(long, rough, g => lowWall(g, under('#7584c0', '#080d20', .5)), 1.4), lowLit: sheet(long, rough, g => lowWall(g, under('#ffd898', '#6a300a', .08)), 1.4), side: sheet([LOW.door - 260, -260, 900, 900], rough, doorSide),
    stones: sheet(low, s, g => lowGround(g, under('#7584c0', '#080d20', .5))), stonesLit: sheet(low, s, g => lowGround(g, under('#ffd898', '#5a2a08', .08))),
  } satisfies Record<string, Sheet>
}
export const HALL = (g: Ctx, y0: number, y1: number) => down(g, y0, y1, '#ffefc8', '#ffd68a', '#f7ac52')
