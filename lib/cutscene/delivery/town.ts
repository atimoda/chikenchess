// The road into Dortmund at night, and the city as it was in March 1966: the television tower on the horizon, the church
// of St. Reinold, the winding towers and the steelworks that never sleep. Units: the stage's own.
import { chanceAt, clamp01, lerp, type Ctx } from '../timeline'
import { across, down, glow, line, pick, poly, rect, sheet, type Sheet } from '../stagecraft'

/** The road goes to this point of the stage; what is `z` far away is 1 / z as big. */
export const FAR = { x: 700, y: 452, high: 400 } as const
export const onRoad = (x: number, z: number) => [FAR.x + x / z, FAR.y + FAR.high / z] as const

export function skyline(g: Ctx, color: string, lights: number) {
  // (its ground is y = 0, its middle x = 0)
  g.fillStyle = color
  const box = (x: number, w: number, h: number) => g.fillRect(x, -h, w, h + 40)
  for (let i = 0; i < 74; i++) { const x = -1000 + i * 27 + chanceAt(i) * 10, w = 24 + chanceAt(i * 3) * 26, h = 14 + chanceAt(i * 5) * 34 * (1 - Math.abs(x) / 1500); box(x, w, h); if (i % 3) poly(g, color, [x - 2, -h], [x + w / 2, -h - 9 - chanceAt(i * 7) * 9], [x + w + 2, -h]) }
  // St. Reinold's: the tower and its curved copper cap
  box(-206, 34, 96); poly(g, color, [-210, -96], [-168, -96], [-172, -104], [-206, -104]); g.beginPath(); g.moveTo(-206, -103); g.bezierCurveTo(-206, -122, -193, -120, -193, -132); g.lineTo(-195, -138); g.bezierCurveTo(-199, -146, -191, -150, -189, -178); g.bezierCurveTo(-187, -150, -179, -146, -183, -138); g.lineTo(-185, -132); g.bezierCurveTo(-185, -120, -172, -122, -172, -103); g.fill(); poly(g, color, [-172, -52], [-96, -52], [-104, -70], [-166, -70]); box(-172, 72, 52)
  // St. Mary's and St. Peter's, their needles
  poly(g, color, [-60, -40], [-49, -132], [-38, -40]); box(-60, 22, 44); poly(g, color, [-300, -40], [-288, -150], [-276, -40]); box(-300, 24, 44)
  // the television tower, seven years old
  poly(g, color, [214, 0], [219, -238], [225, -238], [230, 0]); g.beginPath(); g.moveTo(206, -214); g.lineTo(238, -214); g.lineTo(243, -226); g.lineTo(240, -238); g.lineTo(204, -238); g.lineTo(201, -226); g.closePath(); g.fill(); g.fillRect(213, -248, 18, 12); g.fillRect(220, -312, 4, 70); g.fillRect(218, -276, 8, 8)
  // winding towers
  for (const [x, s] of [[-470, 1], [470, 1.12], [392, .8]]) { g.save(); g.translate(x, 0); g.scale(s, s); g.strokeStyle = color; g.lineWidth = 4.6; g.beginPath(); g.moveTo(-10, 0); g.lineTo(-5, -104); g.moveTo(12, 0); g.lineTo(6, -104); g.moveTo(-9, -34); g.lineTo(11, -34); g.moveTo(-7, -68); g.lineTo(8, -68); g.moveTo(-9, -34); g.lineTo(8, -68); g.moveTo(6, -104); g.lineTo(54, 0); g.stroke(); g.lineWidth = 3.4; for (const wx of [-5, 9]) { g.beginPath(); g.arc(wx, -112, 11, 0, 7); g.stroke() } g.fillRect(-30, -26, 26, 26); g.restore() }
  // the steelworks: chimneys in a row, a blast furnace, a gasometer
  for (const [i, x] of [620, 652, 684, 716, 838, 866].entries()) poly(g, color, [x - 6, 0], [x - 3.6, -118 - (i % 3) * 16], [x + 3.6, -118 - (i % 3) * 16], [x + 6, 0])
  g.beginPath(); g.moveTo(752, 0); g.lineTo(757, -70); g.lineTo(768, -96); g.lineTo(784, -96); g.lineTo(796, -70); g.lineTo(802, 0); g.fill(); box(730, 90, 30); g.fillRect(906, -72, 62, 80); g.beginPath(); g.ellipse(937, -72, 31, 8, 0, 0, 7); g.fill()
  for (const [i, x] of [-620, -648].entries()) poly(g, color, [x - 6, 0], [x - 3.4, -104 - i * 14], [x + 3.4, -104 - i * 14], [x + 6, 0])
  if (!lights) return
  for (let i = 0; i < 150; i++) { const x = -980 + chanceAt(i * 1.7) * 1960, h = 4 + chanceAt(i * 2.9) * 30; g.fillStyle = pick(['#ffcf7a', '#ffb958', '#ffe2a6', '#cfe0ff'], i); g.globalAlpha = lights * (.35 + chanceAt(i * 6) * .65); g.fillRect(x, -h, 2.6, 3.4) } g.globalAlpha = 1
  g.fillStyle = '#ffe2a6'; g.fillRect(206, -231, 32, 3)
}
function sky(g: Ctx) {
  g.fillStyle = down(g, -40, 480, '#060b1d', '#0d1734', '#1c2b52', '#453f5e', '#8a5a52'); g.fillRect(-100, -60, 1800, 560)
  for (let i = 0; i < 34; i++) { const y = -20 + chanceAt(i * 4.1) * 380; g.globalAlpha = .1 + chanceAt(i) * .14; g.fillStyle = y > 220 ? pick(['#6b4a5a', '#2b2f52', '#a5705a'], i) : pick(['#0a1129', '#26355e'], i); g.beginPath(); g.ellipse(-100 + chanceAt(i * 2.3) * 1800, y, 160 + chanceAt(i * 3) * 300, 14 + chanceAt(i * 5) * 34, 0, 0, 7); g.fill() } g.globalAlpha = 1
}
function city(g: Ctx) {
  glow(g, 760, 452, 760, '#ffae62', .42, .34); glow(g, 1420, 446, 260, '#ff6a34', .5, .6); g.save(); g.translate(740, 456); skyline(g, '#141a35', 1); g.restore()
  g.fillStyle = down(g, 400, 462, 'rgba(200,130,100,0)', 'rgba(226,150,104,.34)'); g.fillRect(-100, 390, 1800, 72)
}
function fields(g: Ctx) {
  const { x: vx, y: vy, high } = FAR
  g.fillStyle = down(g, vy - 4, 900, '#2a2f4a', '#161d33', '#0b1020'); g.fillRect(-100, vy, 1800, 500)
  // furrows that all go to the same point
  for (let i = -26; i < 40; i++) { if (i > -6 && i < 7) continue; const x = i * 130; g.strokeStyle = i % 2 ? 'rgba(70,86,120,.2)' : 'rgba(2,5,14,.4)'; g.lineWidth = 5; g.beginPath(); g.moveTo(vx + x * .02, vy + 6); g.lineTo(vx + x * 1.6, 1010); g.stroke() }
  // grass on both sides, then the wet asphalt
  const side = (a: number, b: number, c: string) => poly(g, c, [vx + a * .012, vy + 2], [vx + b * .012, vy + 2], [vx + b * 1.3, vy + high * 1.3], [vx + a * 1.3, vy + high * 1.3])
  side(-560, 560, '#101a1c'); side(-420, 420, '#1a2233'); side(-392, 392, '#232d45'); side(-392, -376, '#8a94ad'); side(376, 392, '#8a94ad')
  g.fillStyle = across(g, vx - 420, vx + 420, 'rgba(0,0,0,.25)', 'rgba(120,140,190,.16)', 'rgba(0,0,0,.25)'); poly(g, g.fillStyle as unknown as string, [vx - 4, vy + 2], [vx + 4, vy + 2], [vx + 500, vy + high * 1.3], [vx - 500, vy + high * 1.3])
  for (let i = 0; i < 420; i++) { const z = 1 / (.05 + chanceAt(i) * 1.2), right = i % 2 ? 1 : -1, x = right * (400 + chanceAt(i * 3) * 150), [px, py] = onRoad(x, z), h = 26 / z; g.strokeStyle = pick(['#1c2c2c', '#24383a', '#142022', '#33494a'], i); g.lineWidth = Math.max(.6, 3 / z); g.beginPath(); g.moveTo(px, py + 2); g.quadraticCurveTo(px + h * .2, py - h * .6, px + (chanceAt(i * 7) - .5) * h * 1.3, py - h); g.stroke() }
}
/** A poplar without leaves, `h` tall, its foot at 0, 0. */
function poplar(g: Ctx, h: number, color: string, seed: number) {
  g.strokeStyle = color; g.lineWidth = h * .022; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -h); g.stroke()
  for (let i = 0; i < 44; i++) { const y = -h * (.16 + .8 * i / 44), l = h * .17 * Math.sin((.12 + .86 * i / 44) * Math.PI) * (.7 + chanceAt(seed + i) * .6), side = i % 2 ? 1 : -1; g.lineWidth = h * .006 * (1.6 - i / 44); g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(side * l * .7, y - l * .4, side * l, y - l * 1.7); g.moveTo(side * l * .5, y - l * .5); g.lineTo(side * l * .5, y - l * 1.5); g.stroke() }
}
function wayside(g: Ctx) {
  for (const z of [9, 6.6, 5, 3.9, 3.1, 2.5, 2.05, 1.7, 1.38]) { const [x, y] = onRoad(-690, z); g.save(); g.translate(x, y); poplar(g, 1050 / z, z > 4 ? '#1a2140' : '#0c1226', z * 9); g.restore() }
  for (const z of [7, 4.4, 2.9, 2]) { const [x, y] = onRoad(640, z), h = 640 / z; line(g, '#0d1428', 16 / z, [x, y], [x, y - h]); line(g, '#0d1428', 9 / z, [x - 60 / z, y - h * .93], [x + 60 / z, y - h * .93]) }
  g.strokeStyle = 'rgba(10,16,34,.9)'; g.lineWidth = 1.4; for (const dx of [-56, 56]) { g.beginPath(); let first = true; for (const z of [7, 4.4, 2.9, 2, 1.05]) { const [x, y] = onRoad(640 + dx, z), h = 640 / z * .93; if (first) g.moveTo(x, y - h); else { const [px, py] = onRoad(640 + dx, z * 1.36); g.quadraticCurveTo(px, py - 640 / (z * 1.36) * .93 + 26 / z, x, y - h) } first = false } g.stroke() }
  for (const s of [-1, 1]) for (const z of [6.4, 3.7, 2.35, 1.5]) { const [x, y] = onRoad(s * 452, z), k = 1 / z; rect(g, '#aab4cc', x - 7 * k, y - 92 * k, 14 * k, 92 * k, 3 * k); rect(g, '#141a2c', x - 7 * k, y - 76 * k, 14 * k, 20 * k); rect(g, '#ffb03a', x - 3 * k, y - 72 * k, 6 * k, 12 * k, 2 * k) }
}
export type Town = ReturnType<typeof buildTown>
export function buildTown(k: number) {
  const s = Math.min(1.3, k)
  return { sky: sheet([-100, -60, 1800, 560], .4 * k, sky), city: sheet([-100, 100, 1800, 380], s, city, 1.2), fields: sheet([-100, 440, 1800, 520], s, fields), wayside: sheet([-100, -260, 1800, 1160], s, wayside) } satisfies Record<string, Sheet>
}

/** The tractor and its trailer from behind, the ground at y = 0 between its wheels; `back` paints who rides, over the far
 * rail and under the gate. `lamps`: how bright the tail lights are. */
export function fromBehind(g: Ctx, t: number, lamps: number, riders: (g: Ctx) => void, plateArt: (g: Ctx) => void) {
  const jolt = Math.sin(t * 27) * 1.4 + Math.sin(t * 11) * 1.8, wheel = (x: number, w: number, h: number) => { rect(g, '#0c0d13', x - w / 2, -h, w, h, w * .3); for (let i = 0; i < 7; i++) { const y = ((i / 7 + t * 2.4) % 1) * h; g.globalAlpha = Math.sin(y / h * Math.PI); rect(g, '#242734', x - w * .42, -y - 3, w * .84, 5, 2) } g.globalAlpha = 1 }
  // the tractor, ahead
  wheel(-150, 58, 212); wheel(150, 58, 212); g.save(); g.translate(0, jolt * .6)
  rect(g, '#7f641a', -188, -232, 76, 20, 9); rect(g, '#7f641a', 112, -232, 76, 20, 9); rect(g, '#574716', -92, -286, 184, 130, 10)
  rect(g, '#2b2320', -84, -470, 168, 200, 8); g.fillStyle = down(g, -466, -280, '#ffcf86', '#c98a44'); g.beginPath(); g.roundRect(-72, -458, 144, 172, 6); g.fill()
  // the owner's hat and shoulders against the light, the back of the seat
  g.fillStyle = '#2a1c18'; g.beginPath(); g.moveTo(-46, -286); g.bezierCurveTo(-46, -330, -28, -342, 0, -342); g.bezierCurveTo(28, -342, 46, -330, 46, -286); g.fill(); g.beginPath(); g.arc(0, -362, 25, 0, 7); g.fill(); g.beginPath(); g.ellipse(Math.sin(t * 5.4) * 2, -376, 56, 9, Math.sin(t * 5.4) * .05, 0, 7); g.fill(); g.beginPath(); g.moveTo(-28, -378); g.quadraticCurveTo(-28, -408, 0, -408); g.quadraticCurveTo(28, -408, 28, -378); g.fill()
  rect(g, '#9c7a1c', -98, -482, 196, 22, 8); rect(g, '#d6a92c', -96, -481, 192, 5, 3); rect(g, '#7f641a', -88, -466, 13, 186); rect(g, '#7f641a', 75, -466, 13, 186); rect(g, '#23252c', 104, -520, 13, 180, 3); g.restore()
  // the trailer
  wheel(-118, 44, 92); wheel(118, 44, 92); rect(g, '#14161f', -140, -84, 280, 16, 4); g.save(); g.translate(0, jolt)
  rect(g, '#0c2412', -168, -262, 336, 160, 4); riders(g)
  const plank = (y: number, h: number) => { rect(g, '#1f6a2d', -172, y, 344, h, 3); rect(g, '#3b9a4b', -172, y, 344, 4, 2); rect(g, '#0f3a18', -172, y + h - 4, 344, 4, 2) }
  plank(-262, 24); plank(-222, 22); plank(-184, 92)
  for (const x of [-172, 150]) { rect(g, '#17501f', x, -272, 22, 184, 3); rect(g, '#2f8a3e', x + 3, -270, 7, 180, 2) } rect(g, '#8a94a6', -128, -196, 12, 30, 3); rect(g, '#8a94a6', 116, -196, 12, 30, 3)
  plateArt(g)
  for (const x of [-150, 150]) { rect(g, '#3a0f0d', x - 15, -120, 30, 20, 5); rect(g, `rgb(${Math.round(lerp(120, 255, lamps))},${Math.round(lerp(20, 70, lamps))},40)`, x - 12, -117, 24, 14, 4) }
  g.restore()
}
/** A crow: `fly` 0 on the sign, over 0 in the air. */
export function crow(g: Ctx, t: number, x: number, y: number, s: number, fly: number, look: number) {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = '#07090f'; const beat = Math.sin(t * 21) * clamp01(fly * 4)
  if (fly > 0) { g.rotate(-.35); for (const side of [-1, 1]) { g.save(); g.translate(side * 3, -17); g.rotate(side * beat * .55); g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-26, -34 - beat * 26, -58 * (side < 0 ? 1 : .7), -26 - beat * 38); g.quadraticCurveTo(-36, -12, 8, 6); g.fill(); g.restore() } }
  g.beginPath(); g.moveTo(-34, -4); g.quadraticCurveTo(-20, -14, -10, -24); g.quadraticCurveTo(2, -36, 14, -30); g.quadraticCurveTo(20, -16, 6, -4); g.quadraticCurveTo(-8, 4, -34, -4); g.fill()
  g.save(); g.translate(12, -32); g.scale(look, 1); g.beginPath(); g.arc(0, -3, 9.5, 0, 7); g.fill(); g.beginPath(); g.moveTo(6, -8); g.quadraticCurveTo(20, -6, 24, 1); g.lineTo(6, 1); g.fill(); g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(3, -5, 1.7, 0, 7); g.fill(); g.restore()
  if (!fly) { g.strokeStyle = '#07090f'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-1, -4); g.lineTo(-2, 5); g.moveTo(5, -4); g.lineTo(6, 5); g.stroke() }
  g.restore()
}
