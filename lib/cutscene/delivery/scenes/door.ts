// 5. The doorbell. No face is seen: the tractor's lamp throws the owner's shadow on the wall, the bell rings, the hall
// throws another one, and then there is only one. At ground level, a hat, a hen that gets away, and a pistol.
import { chanceAt, clamp01, keys, lerp, linear, ramp, smooth, type Ctx } from '../../timeline'
import { shape, under } from '../../drawing'
import { acting, back, drop, snap } from '../../cast/rig'
import type { ChiPose } from '../../cast/chi'
import { OWNER, BAREHEAD, crowdOf, jointAt, person, posing, shambling, strawHat, upright, walking, type Act } from '../../cast/people'
import { bars, beam, camera, drips, feathers, glow, held, lay, line, mirror, poly, puff, rain, rect, shade, shadowPlay, shots, splashes, veil, vignette } from '../../stagecraft'
import { FLOOR, HALL, PORCH, TRIM_COLOR, type Doorway } from '../doorway'
import { DOOR as D } from '../beats'
import { gun, hen, inLight, tractor } from './common'

const BLACK = shape('#000000'), GUEST = crowdOf(6)
// ---------- the wall ----------
const STAND = 640, S = 2.12
const carry = (t: number, more: Parameters<typeof upright>[1] = {}) => upright(t, { armF: { a: 52, b: 56 }, armB: { a: 40, b: 62 }, ...more })
const owner = (t: number): Act => {
  const at = { y: FLOOR + 4, s: S }
  if (t < D.stands) { const k = clamp01((t - D.enters) / (D.stands - D.enters)); return { ...at, x: lerp(-260, STAND, k), s: lerp(3.1, S, smooth(k)), y: lerp(FLOOR + 120, FLOOR + 4, smooth(k)), pose: walking((t - D.enters) * 1.3, { armF: { a: 52, b: 56 }, armB: { a: 40, b: 62 } }) } }
  const pose = posing(t, [
    [D.stands, carry(t)], [D.hat, carry(t, { armB: { a: 40, b: 62 }, armF: { a: 152, b: 30 }, head: -6 }), .28], [D.hat + .2, carry(t, { armF: { a: 146, b: 36 }, head: 5 }), .12], [D.hat + .4, carry(t, { armF: { a: 152, b: 28 }, head: -3 }), .12], [4.4, carry(t, { armF: { a: 74, b: 70 }, head: 0 }), .22],
    [D.comb, carry(t, { armF: { a: 96, b: 48 }, head: 10, lean: 3 }), .3], [D.comb + .5, carry(t, { armF: { a: 100, b: 40 }, head: 12, lean: 4 })], [5.5, carry(t, { armF: { a: 90, b: 6 }, lean: 9, head: 2 }), .3], [D.back, carry(t, { lean: 1 }), .2], [7.3, carry(t, { lean: -2, head: -4 }), .4], [D.opens + .2, carry(t, { lean: -5, head: -9, hipDx: -4 }), .3],
    [D.offers, upright(t, { lean: 11, head: 6, armF: { a: 82, b: 6 }, armB: { a: 74, b: 12 } }), .4], [D.bite - .12, upright(t, { lean: 9, head: -10, armF: { a: 80, b: 6 }, armB: { a: 72, b: 12 } }), .5], [D.bite + .12, upright(t, { lean: -20, head: -26, hipDx: -14, hipDrop: 6, armF: { a: 142, b: 30 }, armB: { a: -60, b: -30 } }), .1],
    [D.draws, upright(t, { lean: -13, head: -8, hipDx: -10, armF: { a: 96, b: -4 }, armB: { a: -40, b: -30 } }), .16], [10.62, upright(t, { lean: -15, head: -12, hipDx: -10, armF: { a: 98, b: -4 }, armB: { a: -40, b: -30 } })], [10.74, upright(t, { lean: -26, head: -30, hipDx: -14, hipDrop: 14, armF: { a: 160, b: 50 }, armB: { a: -70, b: -40 } }), .1],
  ])
  return { ...at, x: STAND - 34 * ramp(t, D.bite, D.bite + .2) - 40 * ramp(t, 10.62, 10.9), pose }
}
/** The hen under his arm, held out, and gone. */
const held2 = (t: number): ChiPose => {
  const o = owner(t), s = 1.62 * (o.s ?? S) / S, [hx, hy] = jointAt(o, 'wristF'), [bx, by] = jointAt(o, 'wristB'), up = t > D.hat - .28 && t < 4.4 ? 1 : t > 5.2 && t < D.back ? 1 : 0
  const x = lerp((hx + bx) / 2, bx + 14, up) + 8, y = lerp((hy + by) / 2, by, up) + 96 * s
  const pose = acting<ChiPose>(t, [[2, { x, y, s, neck: [4, 2], head: 4 }], [D.hat, { x, y, s, neck: [-8, -6], head: -16 }, .3], [D.comb, { x, y, s, neck: [2, 4], head: 10 }, .3], [D.back, { x, y, s, neck: [6, 0], head: -4 }, .4], [D.opens + .3, { x, y, s, neck: [-10, 6], head: -10 }, .3], [D.leans + .3, { x, y, s, neck: [-26, 10], head: -14, puff: 1 }, .5], [D.bite - .05, { x, y, s, neck: [-34, 16], head: -8, puff: 1, beak: 1 }, .5]])
  if (t < D.bite) return { ...pose, x, y, s, feet: [[4, 8, 24], [2, 10, 28]], squat: -.05, neck: [(pose.neck?.[0] ?? 0) + Math.sin(t * 2.6) * 3, pose.neck?.[1] ?? 0], wing: 4 + (t > D.leans ? 6 + Math.sin(t * 34) * 6 : 0) }
  const k = (t - D.bite) / .85; return { x: lerp(x, x - 420, k), y: y - Math.sin(Math.min(1, k * .7) * Math.PI) * 330, s, r: -18 - k * 20, flip: k > .2, wing: 60 + Math.sin(t * 46) * 46, far: 50 + Math.sin(t * 46 + .8) * 46, beak: 1, neck: [6, -12], feet: [[10, 6, 40], [-10, 10, 30]] }
}
const guest = (t: number): Act => {
  const s = 2.28, x = keys(t, [[D.host, 1480], [D.host + .62, 1010], [D.bite - .1, 985], [D.bite + .06, 846], [10.55, 850], [10.9, 760]])
  const still = upright(t, { lean: 0, head: 2, armF: { a: 5, b: 4 }, armB: { a: -3, b: 4 } })
  return { x, y: FLOOR + 6, s, flip: true, pose: posing(t, [[D.host, still], [D.leans, still], [D.bite - .14, shambling(t, { lean: 33, head: 12, armF: { a: 64, b: 26 }, armB: { a: 40, b: 34 } }), D.bite - .14 - D.leans], [D.bite + .05, shambling(t, { lean: 46, head: -4, hipDx: 14, armF: { a: 116, b: -12 }, armB: { a: 96, b: -8 } }), .13], [10.5, shambling(t, { lean: 38, head: 4, armF: { a: 104, b: 0 }, armB: { a: 90, b: 4 } }), .2], [10.63, shambling(t, { lean: 30, head: 0, armF: { a: 150, b: 10 }, armB: { a: 90, b: 4 } }), .1], [10.76, shambling(t, { lean: 42, head: 6, armF: { a: 60, b: -10 }, armB: { a: 100, b: 4 } }), .1]]) }
}
function shadows(g: Ctx, t: number) {
  g.lineCap = g.lineJoin = 'round'
  if (t > D.enters - .2) {
    hen(g, 0, t, held2, BLACK)
    const armed = t > D.draws - .1 && t < 10.68
    person(g, t < D.bite + .16 ? OWNER : BAREHEAD, t, owner, BLACK, { belt: t < D.draws - .12, hand: armed ? (g, J) => { g.save(); g.translate(J.wristF[0] + 14, J.wristF[1] - 6); g.scale(.62, .62); gun(g, BLACK); g.restore() } : undefined })
    // the hat jumps off his head, the pistol out of his hand
    const o = owner(D.bite + .16), [hx, hy] = jointAt(o, 'head'), k = t - D.bite - .16
    if (k > 0) { g.save(); g.translate(hx - k * 160, hy - 60 - k * 520 + k * k * 1300); g.rotate(-k * 7); g.scale(S, S); strawHat(g, BLACK); g.restore() }
    const d = t - 10.68; if (d > 0) { const [wx, wy] = jointAt(owner(10.66), 'wristF'); g.save(); g.translate(wx + d * 520, wy - d * 900 + d * d * 2300); g.rotate(d * 17); g.scale(1.4, 1.4); gun(g, BLACK); g.restore() }
  }
  if (t > D.host) person(g, GUEST, t, guest, BLACK, { hat: 2 })
}
const front = { x: -1500, y: 948, s: 2.2 }
function onTheWall(g: Ctx, t: number, art: Doorway) {
  const arrive = snap(t / D.stops), open = t < D.opens ? 0 : clamp01(back((t - D.opens) / .9)), v = held(shots(t, [[0, { x: 770, y: 450, zoom: 1.03 }], [D.stands, { x: 800, y: 450, zoom: 1.03 }, 1.6], [D.bell, { x: 770, y: 440, zoom: 1.13 }, 2.2], [D.back + .01, { x: 820, y: 446, zoom: 1.07 }, .01], [D.bite, { x: 800, y: 420, zoom: 1.24 }, 2.4], [D.ground, { x: 770, y: 420, zoom: 1.26 }]]), t, 1, t > D.bite ? 7 * Math.exp(-(t - D.bite) * 4) : 0)
  // the tractor's lamp, cold, and then the hall, warm, each with its own part of the wall
  const lamp = 1 - .62 * open, cx = lerp(-500, 640, arrive)
  camera(g, v, g => {
    lay(g, art.wall)
    shadowPlay(g, g => { lay(g, art.wallLit); veil(g, '#dfe6ff', .16) }, g => { const f = g.createRadialGradient(cx, 420, 80, cx, 440, 760); f.addColorStop(0, 'rgba(0,0,0,.95)'); f.addColorStop(.55, 'rgba(0,0,0,.72)'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(-100, -100, 1800, 900) }, g => {
      shadows(g, t)
      // the pipe's shadow and a bare branch, that slide as the light comes
      g.fillStyle = '#000'; g.fillRect(64 + (1 - arrive) * 500, -100, 22, 900); g.strokeStyle = '#000'; g.save(); g.translate((1 - arrive) * 700 - 40, Math.sin(t * 1.3) * 5); g.globalAlpha = .55; for (const [d, w] of [['M940 -120C1010 -20 1000 90 1090 160', 17], ['M1010 20C1080 20 1130 70 1210 66', 10], ['M1030 100C1010 150 1040 200 1026 250', 8], ['M1090 40C1120 0 1150 -10 1190 -40', 6], ['M1090 160C1130 170 1150 210 1190 214', 6]] as const) { g.lineWidth = w; g.stroke(new Path2D(d)) } g.restore()
    }, { alpha: .8 * lamp * (t < .2 ? t * 5 : 1), soft: 7, dark: .86 })
    if (open > 0) shadowPlay(g, g => { lay(g, art.wallLit); veil(g, '#ffae4a', .2) }, g => { const f = g.createLinearGradient(PORCH - 70, 0, 20, 0); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(.5, 'rgba(0,0,0,.85)'); f.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = f; g.beginPath(); g.moveTo(PORCH - 80, 146); g.lineTo(lerp(PORCH - 80, -200, open), lerp(300, -260, open)); g.lineTo(lerp(PORCH - 80, -200, open), lerp(700, 1000, open)); g.lineTo(PORCH - 80, FLOOR); g.fill() }, g => shadows(g, t), { alpha: open, soft: 5, dark: .95 })
    lay(g, art.porch)
    if (open > 0) { g.save(); g.globalAlpha = open; g.fillStyle = HALL(g, 150, FLOOR); g.fillRect(PORCH + 92, 150, 18, FLOOR - 196); g.restore(); glow(g, PORCH + 96, 450, 420, '#ffb84a', .7 * open, 1.2); beam(g, PORCH + 96, 470, 180, 1100, 420, 900, '#ffc466', .3 * open) }
    // the ground at the foot of the wall
    const f = g.createLinearGradient(0, FLOOR, 0, 1000); f.addColorStop(0, '#28324e'); f.addColorStop(1, '#0c1226'); g.fillStyle = f; g.fillRect(-100, FLOOR, 1800, 320)
    glow(g, cx, FLOOR + 40, 700, '#ffe2a8', .32 * lamp, .16); if (open > 0) glow(g, PORCH - 150, FLOOR + 40, 760, '#ffb84a', .55 * open, .18)
  })
  mirror(g, t, 450 + (FLOOR + 2 - v.y) * v.zoom, 200, { alpha: .42, wave: 8, squeeze: 1.6 })
  camera(g, v, g => {
    splashes(g, t, [-60, FLOOR + 6, 1700, 150], 54, { size: 1.2, strength: .8 }); drips(g, t, [[PORCH - 118, 146], [PORCH - 60, 146], [PORCH + 40, 146], [PORCH + 180, 146]], 590, { every: .7 })
    // the tractor that lights it all, near and dark
    const x = front.x - (1 - arrive) * 1500 + 26 * Math.exp(-Math.max(0, t - D.stops) * 5) * Math.sin(Math.max(0, t - D.stops) * 16)
    shade(g, x + 1500, front.y - 10, 420, 26, .8); tractor(g, t, x, front.y, front.s, { on: t < 2.2, vx: arrive < 1 ? 200 : 0, turned: arrive * 900, light: { veil: ['#070b1a', .72], key: ['#ffc070', .3 * open, 0], rim: ['#ffd9a0', .5, 4] } })
    const lx = x + 764 * front.s, ly = front.y - 130 * front.s; beam(g, lx, ly, -9, 900, 26, 620, '#ffeec2', .34 * lamp); glow(g, lx, ly, 260, '#fff2cc', .95 * lamp)
    if (t < 3) for (let i = 0; i < 5; i++) { const a = t - D.stops - i * .12; if (a > 0) puff(g, x + 1300 + i * 40, front.y - 60 - a * 60, 40 + a * 60, '#8f9ab8', .3 * Math.max(0, 1 - a / 1.4), i) }
    feathers(g, t, D.bite + .04, 860, 330, 12, { spread: 330, up: 240, size: 1.7, colors: ['#1a0f0c', '#2a1812', '#120a08'] })
  })
  rain(g, t, 0, { strength: .8 }); rain(g, t, 1, { strength: .8, color: open > .5 ? '#ffe3b4' : undefined }); rain(g, t, 2); vignette(g, .72)
}

// ---------- the bell ----------
function bell(g: Ctx, t: number, art: Doorway) {
  const press = smooth((t - D.ding + .09) / .09) * (1 - smooth((t - D.dong + .02) / .08)), come = snap((t - D.bell) / .24), ring = Math.max(t > D.ding ? Math.exp(-(t - D.ding) * 5) : 0, t > D.dong ? Math.exp(-(t - D.dong) * 1.4) : 0)
  camera(g, held({ x: 800 - (t - D.bell) * 12, y: 430, zoom: 1.08 + (t - D.bell) * .03 }, t, 1.6, ring * 1.6), g => {
    lay(g, art.bell)
    const bx = 730, by = 370 + press * 5, r = 66 - press * 3
    g.fillStyle = 'rgba(30,18,10,.5)'; g.beginPath(); g.arc(bx + 8 * (1 - press), by + 12 * (1 - press), r + 2, 0, 7); g.fill(); const f = g.createRadialGradient(bx - 22, by - 26, 6, bx, by, r * 1.1); f.addColorStop(0, '#fffaf0'); f.addColorStop(.6, '#e8dcc6'); f.addColorStop(1, '#a8957c'); g.fillStyle = f; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill()
    // the finger
    const skin = under('#e8d2c8', '#2a1420', .06), fx = lerp(1150, bx + 24, come) - press * 12 + (t > D.dong ? smooth((t - D.dong - .1) / .5) * 90 : 0), fy = lerp(700, by + 18, come) + (t > D.dong ? smooth((t - D.dong - .1) / .5) * 60 : 0)
    g.save(); g.translate(fx + 26, fy + 34); g.globalAlpha = .35; line(g, '#1a0c08', 62, [0, 0], [250, 158]); g.restore()
    line(g, skin('#3f7a52'), 236, [fx + 560, fy + 352], [fx + 900, fy + 566]); line(g, skin('#2c5a3c'), 240, [fx + 540, fy + 340], [fx + 566, fy + 356]); g.fillStyle = skin('#f0bd92'); g.beginPath(); g.ellipse(fx + 372, fy + 236, 176, 116, .56, 0, 7); g.fill()
    for (const [dx, dy, l, w] of [[262, 262, 132, 66], [226, 214, 126, 68]]) { line(g, skin('#d99c70'), w, [fx + dx + 90, fy + dy + 50], [fx + dx + 90 - l * .5, fy + dy + 50 + 26]); line(g, skin('#e6ae82'), w - 8, [fx + dx + 92, fy + dy + 44], [fx + dx + 96 - l * .5, fy + dy + 68]) }
    line(g, skin('#f0bd92'), 66, [fx, fy], [fx + 150, fy + 82], [fx + 310, fy + 190]); line(g, skin('#f8d2ae'), 14, [fx + 20, fy - 12], [fx + 140, fy + 54]); line(g, skin('#d99c70'), 4, [fx + 138, fy + 46], [fx + 118, fy + 92]); g.fillStyle = skin('#fbe3cd'); g.save(); g.translate(fx - 6, fy - 8); g.rotate(.5); g.beginPath(); g.ellipse(0, 0, 22, 15, 0, 0, 7); g.fill(); g.restore()
    if (ring > .02) { g.save(); g.strokeStyle = '#fff3c4'; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const k = ((t - (t > D.dong ? D.dong : D.ding)) * (t > D.dong ? .9 : 1.9) + i * .33) % 1; g.globalAlpha = (1 - k) * ring * .8; g.lineWidth = 9 * (1 - k); g.beginPath(); g.arc(730, 374, 130 + k * 250, 0, 7); g.stroke() } g.restore() }
  })
  drips(g, t, [[210, 60], [480, 60], [1010, 60], [1290, 60]], 900, { every: 1, strength: 1.4 }); vignette(g, .7)
}

// ---------- on the ground ----------
/** The light that leaves the open door and lies on the stones. */
export const wedge = (g: Ctx, dark = 0) => { const f = g.createLinearGradient(1220, 384, 640, 940); f.addColorStop(0, `rgba(0,0,0,${1 - dark})`); f.addColorStop(.6, `rgba(0,0,0,${.72 * (1 - dark)})`); f.addColorStop(1, `rgba(0,0,0,${.35 * (1 - dark)})`); g.fillStyle = f; g.beginPath(); g.moveTo(1060, 380); g.lineTo(1392, 380); g.lineTo(1330, 1000); g.lineTo(120, 1000); g.fill() }
/** The doorway seen from the ground. `inside`: who stands in it, as a shape against the light. */
export function doorstep(g: Ctx, t: number, art: Doorway, shadow: (g: Ctx) => void, inside?: (g: Ctx) => void) {
  lay(g, art.step); lay(g, art.low)
  rect(g, TRIM_COLOR, 1034, -200, 384, 500); rect(g, '#7a5f38', 1052, -200, 348, 500); g.fillStyle = HALL(g, -120, 300); g.fillRect(1060, -200, 332, 500); poly(g, '#c98438', [1060, 300], [1120, 238], [1332, 238], [1392, 300]); g.save(); g.beginPath(); g.rect(1060, -200, 332, 500); g.clip(); inside?.(g); g.restore()
  for (const [x, y, w, h] of [[1010, 296, 432, 40], [972, 336, 508, 50]] as const) { rect(g, '#6d6a72', x, y, w, h, 5); rect(g, '#ffd99a', x, y, w, 9, 4); rect(g, '#393a48', x, y + h - 6, w, 8, 3) }
  shadowPlay(g, g => lay(g, art.lowLit), g => wedge(g), shadow, { soft: 6, dark: .94 })
  glow(g, 1226, 150, 640, '#ffb84a', .4)
}
/** The hat falls, comes down the step on its brim and lies there. */
const hatAt = (t: number) => {
  const d = t - D.falls
  if (d < .34) return { x: 1150 - d * 60, y: lerp(-120, 300, drop(d / .34)), r: d * 260 }
  const k = clamp01((d - .34) / (D.settles - D.falls - .34)), hop = Math.abs(Math.sin(k * Math.PI * 3.2)) * (1 - k) ** 1.6 * 78, w = Math.exp(-k * 3.4) * Math.sin(k * 34) * (k > .55 ? 20 : 6)
  return { x: lerp(1130, 986, 1 - (1 - k) ** 2.2), y: lerp(300, 424, clamp01(k * 2.2)) - hop, r: lerp(88, 360, clamp01(k * 1.7)) + w }
}
export const GUN = { x: 560, y: 748, s: 4.1, r: -168 } as const
/** The pistol comes out of the light, over the steps, turning, and stops near the trailer. */
const gunAt = (t: number) => { const k = clamp01((t - D.slides) / (D.rests - D.slides)), e = 1 - (1 - k) ** 2.6; return { x: lerp(1216, GUN.x, e), y: lerp(306, GUN.y, e ** 1.25) - Math.abs(Math.sin(k * 9)) * (1 - k) ** 2 * 60, s: lerp(1.15, GUN.s, e), r: GUN.r + (1 - e) * 900, k } }
export const pistolOnGround = (g: Ctx, x: number, y: number, s: number, r: number, gleam = 0) => {
  shade(g, x, y + 7 * s, 34 * s, 5.4 * s, .75); g.save(); g.translate(x, y); g.scale(1, .8); g.rotate(r * Math.PI / 180); g.scale(s, s); gun(g); g.restore()
  if (gleam > 0) { g.save(); g.globalAlpha = gleam; g.translate(x + 14 * s, y - 6 * s); g.fillStyle = '#fff8dc'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, l = i % 2 ? 3 : 10 * s; g.lineTo(Math.cos(a) * l, Math.sin(a) * l) } g.fill(); g.restore() }
}
/** The trailer's rear corner and wheel, near the lens. */
export function trailerNear(g: Ctx, t: number, x: number) { tractor(g, t, x, 1016, 3.4, { light: { veil: ['#060a18', .7], key: ['#ffb45a', .5, -20], rim: ['#ffd9a0', .8, 5] } }) }
const running = (t: number): ChiPose => { const k = (t - D.flees) / 1.05; return { x: lerp(1190, 60, k), y: lerp(330, 960, k ** 1.3) - Math.abs(Math.sin(k * 11)) * 60, s: lerp(1, 3.2, k), flip: true, wing: 56 + Math.sin(t * 44) * 44, far: 46 + Math.sin(t * 44 + .8) * 44, neck: [20, 8], head: -8, beak: .9, wide: 1.2, look: [.8, 0], lean: 10, feet: [[Math.sin(t * 30) * 34, -Math.max(0, Math.cos(t * 30)) * 22, 10], [-Math.sin(t * 30) * 34, -Math.max(0, -Math.cos(t * 30)) * 22, 10]] } }
export const giant = (t: number, k: number): Act => ({ x: 0, y: 0, s: 1, flip: true, pose: shambling(t, { lean: 6 + k * 6, armF: { a: 30 + 40 * k, b: 14 }, armB: { a: 14 + 30 * k, b: 20 } }) })
function onTheGround(g: Ctx, t: number, art: Doorway) {
  const v = held(shots(t, [[D.ground, { x: 850, y: 468, zoom: 1.1 }], [D.settles, { x: 800, y: 500, zoom: 1.14 }, 2], [14, { x: 760, y: 520, zoom: 1.2 }, 1]]), t, 1.4, 4 * Math.exp(-(t - D.ground) * 3)), out = gunAt(t), hat = hatAt(t), grows = ramp(t, D.rests, 14.2)
  camera(g, v, g => {
    doorstep(g, t, art, g => { if (t > D.rests - .4) { g.save(); g.translate(1236, 372); g.transform(1.5, 0, -1.05, -1.7 - grows * .5, 0, 0); person(g, GUEST, t, t => giant(t, grows), BLACK, { hat: 3 }); g.restore() } }, g => { const a = (t: number): Act => ({ ...giant(t, grows), x: 1244 - (t - D.ground) * 6, y: 330, s: 1.72 }); if (t > D.falls) person(g, GUEST, t, a, shape('#3a1a10'), { hat: 3 }) })
    mirrorLow(g, t, v)
    g.save(); g.translate(hat.x, hat.y); if (t > D.falls) { shade(g, 0, 20, 92, 11, .55); g.rotate(hat.r * Math.PI / 180); g.scale(1.75, 1.75); strawHat(g, under('#ffe2b4', '#4a2008', .08)) } g.restore()
    if (t > D.slides) { if (out.k < 1) for (let i = 0; i < 7; i++) { const a = chanceAt(i + Math.floor(t * 30)) * 6.28, l = 10 + chanceAt(i * 3 + Math.floor(t * 30)) * 34; line(g, '#ffe08a', 2.4, [out.x + Math.cos(a) * 12, out.y + 18 + Math.sin(a) * 5], [out.x + Math.cos(a) * l * out.s * .5, out.y + 18 + Math.sin(a) * l * .3 * out.s]) } pistolOnGround(g, out.x, out.y, out.s, out.r, Math.max(0, 1 - Math.abs(t - D.rests - .3) / .22)) }
    trailerNear(g, t, -1320 + 0)
    if (t > D.flees && t < D.flees + 1.1) { const p = running(t); shade(g, p.x, lerp(340, 980, ((t - D.flees) / 1.05) ** 1.3), 70 * (p.s ?? 1), 12 * (p.s ?? 1), .5); inLight(g, p, { veil: ['#2a1208', .18], rim: ['#ffdca0', .8, 4] }, g => hen(g, 0, t, running)) }
    feathers(g, t, D.flees + .1, 900, 420, 14, { spread: 420, up: 160, size: 2, colors: ['#f1ebdf', '#d3cab8', '#ffffff'], floor: 800, life: 2.9 })
    splashes(g, t, [0, 420, 1600, 440], 60, { size: 1.7, strength: .7 })
  })
  rain(g, t, 0, { strength: .7, color: '#ffe3b4' }); rain(g, t, 1, { strength: .9 }); rain(g, t, 2, { strength: 1.2 }); vignette(g, .74)
}
/** The wet stones give back the doorway. */
export function mirrorLow(g: Ctx, t: number, v: { y: number; zoom: number }) { g.save(); const m = g.getTransform(), unit = g.canvas.height / 900; g.setTransform(unit, 0, 0, unit, 0, 0); mirror(g, t, 450 + (386 - v.y) * v.zoom, 420, { alpha: .3, wave: 12, squeeze: .8 }); g.setTransform(m); g.restore() }

export function doorbell(g: Ctx, t: number, { door: art }: { door: Doorway }) {
  if (t >= D.bell && t < D.back) bell(g, t, art); else if (t < D.ground) onTheWall(g, t, art); else onTheGround(g, t, art)
  bars(g); void linear
}
