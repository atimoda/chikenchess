// 5. The doorbell. No face is seen: the tractor's lamp throws the owner's shadow on the wall, the bell rings, the hall
// throws another one, and then there is only one. At ground level, a hat, a hen that gets away, and a pistol.
import { clamp01, keys, lerp, ramp, smooth, type Ctx } from '../../timeline'
import { shape, under } from '../../drawing'
import { acting, back, shaken, snap } from '../../cast/rig'
import type { ChiPose } from '../../cast/chi'
import { OWNER, BAREHEAD, crowdOf, jointAt, person, posing, shambling, strawHat, upright, walking, type Act } from '../../cast/people'
import { bars, beam, camera, drips, feathers, glow, held, lay, mirror, puff, rain, shade, shadowPlay, shots, splashes, veil, vignette } from '../../stagecraft'
import { FLOOR, HALL, PORCH, type Doorway } from '../doorway'
import { DOOR as D, GROUND } from '../beats'
import { onTheGround } from './ground'
import { gun, hen, inLight, tractor } from './common'

const BLACK = shape('#000000'), GUEST = crowdOf(6)
// ---------- the wall ----------
const STAND = 640, S = 2.12
/** The guest's arm meets the pistol. */
const KNOCK = D.draws + .24
const carry = (t: number, more: Parameters<typeof upright>[1] = {}) => upright(t, { armF: { a: 52, b: 56 }, armB: { a: 40, b: 62 }, ...more })
const owner = (t: number): Act => {
  const at = { y: FLOOR + 4, s: S }
  if (t < D.stands) { const k = clamp01((t - D.enters) / (D.stands - D.enters)); return { ...at, x: lerp(-260, STAND, k), s: lerp(3.1, S, smooth(k)), y: lerp(FLOOR + 120, FLOOR + 4, smooth(k)), pose: walking((t - D.enters) * 1.3, { armF: { a: 52, b: 56 }, armB: { a: 40, b: 62 } }) } }
  const pose = posing(t, [
    [D.stands, carry(t)], [D.hat, carry(t, { armB: { a: 40, b: 62 }, armF: { a: 152, b: 30 }, head: -6 }), .28], [D.hat + .2, carry(t, { armF: { a: 146, b: 36 }, head: 5 }), .12], [D.hat + .4, carry(t, { armF: { a: 152, b: 28 }, head: -3 }), .12], [4.4, carry(t, { armF: { a: 74, b: 70 }, head: 0 }), .22],
    [D.comb, carry(t, { armF: { a: 96, b: 48 }, head: 10, lean: 3 }), .3], [D.comb + .5, carry(t, { armF: { a: 100, b: 40 }, head: 12, lean: 4 })], [D.bell - .1, carry(t, { armF: { a: 90, b: 6 }, lean: 9, head: 2 }), .3], [D.back, carry(t, { lean: 1 }), .2], [D.creaks, carry(t, { lean: -2, head: -4 }), .4], [D.opens + .2, carry(t, { lean: -5, head: -9, hipDx: -4 }), .3],
    [D.offers, upright(t, { lean: 11, head: 6, armF: { a: 82, b: 6 }, armB: { a: 74, b: 12 } }), .4], [D.bite - .12, upright(t, { lean: 9, head: -10, armF: { a: 80, b: 6 }, armB: { a: 72, b: 12 } }), .5], [D.bite + .12, upright(t, { lean: -20, head: -26, hipDx: -14, hipDrop: 6, armF: { a: 142, b: 30 }, armB: { a: -60, b: -30 } }), .1],
    [D.draws, upright(t, { lean: -13, head: -8, hipDx: -10, armF: { a: 96, b: -4 }, armB: { a: -40, b: -30 } }), .16], [KNOCK - .06, upright(t, { lean: -15, head: -12, hipDx: -10, armF: { a: 98, b: -4 }, armB: { a: -40, b: -30 } })], [KNOCK + .06, upright(t, { lean: -26, head: -30, hipDx: -14, hipDrop: 14, armF: { a: 160, b: 50 }, armB: { a: -70, b: -40 } }), .1],
  ])
  return { ...at, x: STAND - 34 * ramp(t, D.bite, D.bite + .2) - 40 * ramp(t, KNOCK - .06, KNOCK + .22), pose }
}
/** The hen under his arm, held out, and gone. */
const held2 = (t: number): ChiPose => {
  const o = owner(t), s = 1.62 * (o.s ?? S) / S, [hx, hy] = jointAt(o, 'wristF'), [bx, by] = jointAt(o, 'wristB'), up = t > D.hat - .28 && t < 4.4 ? 1 : t > D.bell - .4 && t < D.back ? 1 : 0
  const x = lerp((hx + bx) / 2, bx + 14, up) + 8, y = lerp((hy + by) / 2, by, up) + 96 * s
  const pose = acting<ChiPose>(t, [[2, { x, y, s, neck: [4, 2], head: 4 }], [D.hat, { x, y, s, neck: [-8, -6], head: -16 }, .3], [D.comb, { x, y, s, neck: [2, 4], head: 10 }, .3], [D.back, { x, y, s, neck: [6, 0], head: -4 }, .4], [D.opens + .3, { x, y, s, neck: [-10, 6], head: -10 }, .3], [D.leans + .3, { x, y, s, neck: [-26, 10], head: -14, puff: 1 }, .5], [D.bite - .05, { x, y, s, neck: [-34, 16], head: -8, puff: 1, beak: 1 }, .5]])
  if (t < D.bite) return { ...pose, x, y, s, feet: [[4, 8, 24], [2, 10, 28]], squat: -.05, neck: [(pose.neck?.[0] ?? 0) + Math.sin(t * 2.6) * 3, pose.neck?.[1] ?? 0], wing: 4 + (t > D.leans ? 6 + Math.sin(t * 34) * 6 : 0) }
  const k = (t - D.bite) / .85; return { x: lerp(x, x - 420, k), y: y - Math.sin(Math.min(1, k * .7) * Math.PI) * 330, s, r: -18 - k * 20, flip: k > .2, wing: 60 + Math.sin(t * 46) * 46, far: 50 + Math.sin(t * 46 + .8) * 46, beak: 1, neck: [6, -12], feet: [[10, 6, 40], [-10, 10, 30]] }
}
const guest = (t: number): Act => {
  const s = 2.28, x = keys(t, [[D.host, 1480], [D.host + .62, 1010], [D.bite - .1, 985], [D.bite + .06, 846], [KNOCK - .13, 850], [KNOCK + .22, 760]])
  const still = upright(t, { lean: 0, head: 2, armF: { a: 5, b: 4 }, armB: { a: -3, b: 4 } })
  return { x, y: FLOOR + 6, s, flip: true, pose: posing(t, [[D.host, still], [D.leans, still], [D.bite - .14, shambling(t, { lean: 33, head: 12, armF: { a: 64, b: 26 }, armB: { a: 40, b: 34 } }), D.bite - .14 - D.leans], [D.bite + .05, shambling(t, { lean: 46, head: -4, hipDx: 14, armF: { a: 116, b: -12 }, armB: { a: 96, b: -8 } }), .13], [KNOCK - .18, shambling(t, { lean: 38, head: 4, armF: { a: 104, b: 0 }, armB: { a: 90, b: 4 } }), .2], [KNOCK - .05, shambling(t, { lean: 30, head: 0, armF: { a: 150, b: 10 }, armB: { a: 90, b: 4 } }), .1], [KNOCK + .08, shambling(t, { lean: 42, head: 6, armF: { a: 60, b: -10 }, armB: { a: 100, b: 4 } }), .1]]) }
}
function shadows(g: Ctx, t: number) {
  g.lineCap = g.lineJoin = 'round'
  if (t > D.enters - .2) {
    hen(g, 0, t, held2, BLACK)
    const armed = t > D.draws - .1 && t < KNOCK
    person(g, t < D.bite + .16 ? OWNER : BAREHEAD, t, owner, BLACK, { belt: t < D.draws - .12, hand: armed ? (g, J) => { g.save(); g.translate(J.wristF[0] + 14, J.wristF[1] - 6); g.scale(.62, .62); gun(g, BLACK); g.restore() } : undefined })
    // the hat jumps off his head, the pistol out of his hand
    const o = owner(D.bite + .16), [hx, hy] = jointAt(o, 'head'), k = t - D.bite - .16
    if (k > 0) { g.save(); g.translate(hx - k * 160, hy - 60 - k * 520 + k * k * 1300); g.rotate(-k * 7); g.scale(S, S); strawHat(g, BLACK); g.restore() }
    const d = t - KNOCK; if (d > 0) { const [wx, wy] = jointAt(owner(KNOCK - .02), 'wristF'); g.save(); g.translate(wx + d * 520, wy - d * 900 + d * d * 2300); g.rotate(d * 17); g.scale(1.4, 1.4); gun(g, BLACK); g.restore() }
  }
  if (t > D.host) person(g, GUEST, t, guest, BLACK, { hat: 2 })
  feathers(g, t, D.bite + .02, 640, 300, 16, { spread: 330, up: 260, size: 2, colors: ['#000000'] })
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
    if (open > 0) { g.save(); g.globalAlpha = open; g.fillStyle = HALL(g, 150, FLOOR); g.fillRect(PORCH + 92, 150, 18, FLOOR - 196); g.restore(); glow(g, PORCH + 96, 450, 420, '#ff6a1a', .5 * open, 1.2); beam(g, PORCH + 96, 470, 180, 1100, 420, 900, '#ff8a2a', .2 * open) }
    // the ground at the foot of the wall
    const f = g.createLinearGradient(0, FLOOR, 0, 1000); f.addColorStop(0, '#28324e'); f.addColorStop(1, '#0c1226'); g.fillStyle = f; g.fillRect(-100, FLOOR, 1800, 320)
    glow(g, cx, FLOOR + 40, 700, '#ffe2a8', .32 * lamp, .16); if (open > 0) glow(g, PORCH - 150, FLOOR + 40, 760, '#ff9a3a', .5 * open, .18)
  })
  mirror(g, t, 450 + (FLOOR + 2 - v.y) * v.zoom, 200, { alpha: .42, wave: 8, squeeze: 1.6 })
  camera(g, v, g => {
    splashes(g, t, [-60, FLOOR + 6, 1700, 150], 54, { size: 1.2, strength: .8 }); drips(g, t, [[PORCH - 118, 146], [PORCH - 60, 146], [PORCH + 40, 146], [PORCH + 180, 146]], 590, { every: .7 })
    // the tractor that lights it all, near and dark
    const x = front.x - (1 - arrive) * 1500 + 26 * Math.exp(-Math.max(0, t - D.stops) * 5) * Math.sin(Math.max(0, t - D.stops) * 16)
    shade(g, x + 1500, front.y - 10, 420, 26, .8); tractor(g, t, x, front.y, front.s, { on: t < 2.2, vx: arrive < 1 ? 200 : 0, turned: arrive * 900, light: { veil: ['#070b1a', .72], key: ['#ffc070', .3 * open, 0], rim: ['#ffd9a0', .5, 4] } })
    const lx = x + 764 * front.s, ly = front.y - 130 * front.s; beam(g, lx, ly, -9, 900, 26, 620, '#ffeec2', .34 * lamp); glow(g, lx, ly, 260, '#fff2cc', .95 * lamp)
    if (t < 3) for (let i = 0; i < 5; i++) { const a = t - D.stops - i * .12; if (a > 0) puff(g, x + 1300 + i * 40, front.y - 60 - a * 60, 40 + a * 60, '#8f9ab8', .3 * Math.max(0, 1 - a / 1.4), i) }
  })
  rain(g, t, 0, { strength: .8 }); rain(g, t, 1, { strength: .8, color: open > .5 ? '#ffe3b4' : undefined }); rain(g, t, 2); vignette(g, .72)
}

// ---------- the bell ----------
/** The owner's hand and sleeve, a finger out to the left with its tip at 0, 0. */
function pointing(g: Ctx, N: (color: string) => string) {
  const skin = N('#f0bd92'), low = N('#dba077'), crease = N('#b3744c'), curve = (color: string, width: number, d: string) => { g.strokeStyle = color; g.lineWidth = width; g.stroke(new Path2D(d)) }, fill = (color: string, d: string) => { g.fillStyle = color; g.fill(new Path2D(d)) }
  fill(N('#2f6340'), 'M348 -112L1000 -156L1000 262L348 154Z'); fill(N('#3f7a52'), 'M348 -112L1000 -156L1000 128Q640 96 348 84Z'); curve(N('#2a5638'), 5, 'M470 -96Q500 -20 470 70M640 -100Q684 0 650 104')
  // the fingers that are folded, the back of the hand, the one that points
  fill(low, 'M150 26C108 26 96 60 108 88C118 114 150 118 176 110L236 96L220 20Z'); fill(N('#cf9369'), 'M178 84C146 90 140 122 160 140C182 156 222 150 246 136L262 76Z')
  curve(crease, 4, 'M112 62Q136 74 160 66M150 116Q176 122 196 112')
  fill(skin, 'M150 -36C196 -66 270 -80 344 -72L350 112C300 134 236 126 204 100C172 76 134 12 150 -36Z')
  curve(skin, 54, 'M4 0Q70 -10 116 -8T214 -8'); curve(N('#f8d3b0'), 12, 'M12 -14Q70 -26 116 -23T230 -34'); curve(crease, 4, 'M104 -30Q94 -20 98 -8M196 -46Q184 -36 188 -22')
  fill(N('#fbe6d4'), 'M-20 -12C-12 -27 14 -30 24 -24C20 -14 -2 -8 -20 -12Z')
  // the thumb lies over them
  curve(crease, 52, 'M286 56Q220 54 168 44'); curve(skin, 45, 'M288 54Q222 52 170 42'); curve(N('#f8d3b0'), 8, 'M272 40Q222 38 176 28'); fill(N('#fbe6d4'), 'M146 34C152 22 176 20 186 28C180 40 160 44 146 34Z')
  // the cuff, with its button
  g.fillStyle = N('#4c8f63'); g.beginPath(); g.roundRect(326, -118, 74, 282, 26); g.fill(); g.fillStyle = N('#6cb184'); g.beginPath(); g.roundRect(332, -110, 13, 262, 6); g.fill(); g.fillStyle = N('#f1e6c8'); g.beginPath(); g.arc(368, 24, 11, 0, 7); g.fill(); g.fillStyle = N('#8a7a55'); for (const y of [20, 28]) { g.beginPath(); g.arc(368, y, 2, 0, 7); g.fill() }
}
function bell(g: Ctx, t: number, art: Doorway) {
  const press = smooth((t - D.ding + .09) / .09) * (1 - smooth((t - D.dong + .02) / .08)), come = snap((t - D.bell) / .24), ring = Math.max(t > D.ding ? Math.exp(-(t - D.ding) * 5) : 0, t > D.dong ? Math.exp(-(t - D.dong) * 1.4) : 0)
  camera(g, held({ x: 800 - (t - D.bell) * 12, y: 430, zoom: 1.08 + (t - D.bell) * .03 }, t, 1.6, ring * 1.6), g => {
    lay(g, art.bell)
    const bx = 730, by = 370 + press * 5, r = 66 - press * 3
    g.fillStyle = 'rgba(30,18,10,.5)'; g.beginPath(); g.arc(bx + 8 * (1 - press), by + 12 * (1 - press), r + 2, 0, 7); g.fill(); const f = g.createRadialGradient(bx - 22, by - 26, 6, bx, by, r * 1.1); f.addColorStop(0, '#fffaf0'); f.addColorStop(.6, '#e8dcc6'); f.addColorStop(1, '#a8957c'); g.fillStyle = f; g.beginPath(); g.arc(bx, by, r, 0, 7); g.fill()
    // the hen, held under the other arm, wants to see what that is
    const rises = ramp(t, D.ding - .1, D.ding + .22), curious = (t: number): ChiPose => ({ x: 150, y: lerp(1560, 1226, ramp(t, D.ding - .1, D.ding + .22)) + shaken(t, D.dong, 5, 7) * 20, s: 2.8, neck: [keys(t, [[D.dong, 0], [D.dong + .12, -12], [D.dong + .45, -4]]), 0], head: keys(t, [[D.ding, -18], [D.dong, -14], [D.dong + .14, -34], [D.dong + .5, -28]]), tilt: keys(t, [[D.dong + .1, 0], [D.dong + .4, 42]]), look: [.85, -.5], wide: t > D.dong ? .8 : .2, lid: t > 6.45 && t < 6.6 || t > 7.12 && t < 7.26 ? 1 : 0 })
    if (rises > 0) inLight(g, curious(t), { veil: ['#141430', .2], key: ['#ffe0a8', .3, -40], rim: ['#ffe9c4', .8, 5] }, g => hen(g, 0, t, curious, undefined, true))
    // the finger, that comes and rests, and takes its time to let go
    const away = smooth((t - D.dong - .2) / .5), fx = lerp(1150, bx + 26, come) - press * 12 + away * 120, fy = lerp(740, by + 16, come) + away * 84
    const cast = g.createLinearGradient(fx, fy, fx + 300, fy + 190); cast.addColorStop(0, 'rgba(26,12,8,.42)'); cast.addColorStop(1, 'rgba(26,12,8,.3)'); g.save(); g.translate(fx + 22 + 20 * (1 - press), fy + 34 + 20 * (1 - press)); g.rotate(.53); g.strokeStyle = cast; g.lineWidth = 56; g.beginPath(); g.moveTo(8, 0); g.lineTo(190, 0); g.stroke(); g.lineWidth = 150; g.beginPath(); g.moveTo(250, 20); g.lineTo(700, 20); g.stroke(); g.restore()
    g.save(); g.translate(fx, fy); g.rotate(.53); pointing(g, under('#ecd6cc', '#2a1420', .05)); g.restore()
    if (ring > .02) { g.save(); g.strokeStyle = '#fff3c4'; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { const k = ((t - (t > D.dong ? D.dong : D.ding)) * (t > D.dong ? .9 : 1.9) + i * .33) % 1; g.globalAlpha = (1 - k) * ring * .8; g.lineWidth = 9 * (1 - k); g.beginPath(); g.arc(730, 374, 130 + k * 250, 0, 7); g.stroke() } g.restore() }
  })
  drips(g, t, [[210, 60], [480, 60], [1010, 60], [1290, 60]], 900, { every: 1, strength: 1.4 }); vignette(g, .7)
}

export function doorbell(g: Ctx, t: number, { door: art }: { door: Doorway }) {
  if (t >= D.bell && t < D.back) bell(g, t, art); else if (t < D.ground) onTheWall(g, t, art); else onTheGround(g, t - D.ground, art)
  bars(g)
}
/** 6. The same shot, that goes on. */
export function pistol(g: Ctx, t: number, { door: art }: { door: Doorway }) { onTheGround(g, t + GROUND.cut, art); bars(g) }
