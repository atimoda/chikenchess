// 1. Three envies in one go along the front of Chicken's Delivery: Pig watches the corn go to Chi, Chi watches Ken run
// free in the rain, Ken watches Pig sleep in the warm. Then the whole house, and the telephone rings.
import { chanceAt, clamp01, keys, lerp, linear, ramp, smooth, type Ctx } from '../../timeline'
import { acting, blinks } from '../../cast/rig'
import { chi, chiWalk, type ChiPose } from '../../cast/chi'
import { bowl, bowlAt, pig, pigAsleep, type PigPose } from '../../cast/pig'
import { ken, kenRun, type KenPose } from '../../cast/ken'
import { jointAt, OWNER, person, posing, upright, walking, type Act } from '../../cast/people'
import { bars, camera, drips, glow, held, lay, lightning, mirror, rain, rect, seen, shade, shots, splashes, veil, vignette, type View } from '../../stagecraft'
import { COOP, ROOM, flicker, neonSign, phoneBell, stove, type House } from '../house'
import { WINDOWS as W } from '../beats'
import { inLight } from './common'

const FLOOR = -58, TROUGH = 462
const view = (t: number): View => shots(t, [
  [0, { x: 905, y: -575, zoom: 1.34 }], [2.3, { x: 890, y: -566, zoom: 1.42 }], [3.7, { x: 338, y: -240, zoom: 1.98 }, 1.5], [6.5, { x: 346, y: -236, zoom: 2.06 }, 2.8],
  [8.3, { x: 905, y: -178, zoom: 1.66 }, 1.5], [11.2, { x: 912, y: -178, zoom: 1.7 }, 2.8], [12.9, { x: 1368, y: -226, zoom: 1.92 }, 1.6], [15.5, { x: 1374, y: -230, zoom: 2.02 }, 2.5], [17.1, { x: 900, y: -338, zoom: .935 }, 1.7], [18.5, { x: 900, y: -342, zoom: .92 }, 1.4],
])

// ---------- the stable ----------
const owner = (t: number): Act => {
  const pour = upright(t, { lean: 16, head: 15, armF: { a: 38, b: 6 }, armB: { a: -14, b: 66 } }), lift = upright(t, { lean: 4, head: 6, armF: { a: 40, b: 26 }, armB: { a: 24, b: 22 } }), turned = t > 5
  const away = Math.max(0, t - 5.15), x = 392 - away * 96
  if (t < 5.15) return { x: 392, y: FLOOR, s: 1.12, flip: turned, pose: posing(t, [[0, lift], [W.pours, pour, .5], [W.full, pour], [4.9, lift, .35]]), face: { mood: 'happy', blink: blinks(t, [3.3, 4.4]) } }
  if (t < 9) return { x, y: FLOOR - 6, s: 1.12, flip: true, pose: walking(away * .98, { armF: { a: 16, b: 12 } }), face: { mood: 'happy', talk: .3 } }
  // later: he hangs his hat of the day up, that is, the lamp down; the bell makes him turn
  return { x: 330, y: FLOOR, s: 1.12, flip: t < W.rings + .25, pose: posing(t, [[9, upright(t, { armF: { a: 118, b: 24 }, head: -8 })], [W.rings + .3, upright(t, { head: -10, armF: { a: 20, b: 16 } }), .25]]), face: { mood: t > W.rings + .2 ? 'shocked' : undefined } }
}
/** How the pail is turned: hanging, tipped over the trough, back again. */
const tip = (t: number) => t < 5 ? keys(t, [[0, 6], [W.pours - .3, 6], [W.pours + .25, 106], [W.full, 126], [4.85, 0]]) : Math.sin(t * 6) * 10
/** The hand that has the handle, and the lip of the pail the corn runs over, on the stage. */
const lip = (t: number) => { const o = owner(t), [x, y] = jointAt(o, 'wristF'), a = tip(t) * Math.PI / 180, s = o.s ?? 1; return [x + s * (16 * Math.cos(a) - 8 * Math.sin(a)), y + s * (16 * Math.sin(a) + 8 * Math.cos(a))] as const }
/** A pail hanging from the hand at 0, 0. `corn`: how much of its mouth is full; tipped, what is left lies on the lower side. */
function pail(g: Ctx, deg: number, corn: number) {
  g.save(); g.rotate(deg * Math.PI / 180); g.strokeStyle = '#5c6068'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-17, 8); g.quadraticCurveTo(0, -20, 17, 8); g.stroke()
  g.fillStyle = '#9aa3ae'; g.beginPath(); g.moveTo(-18, 8); g.lineTo(-13, 42); g.quadraticCurveTo(0, 47, 13, 42); g.lineTo(18, 8); g.fill(); g.fillStyle = '#c3cad2'; g.fillRect(-12, 16, 4, 24)
  const mouth = new Path2D(); mouth.ellipse(0, 8, 18, 6.5, 0, 0, 7); g.fillStyle = '#565d68'; g.fill(mouth)
  if (corn > 0) { g.save(); g.clip(mouth); g.fillStyle = '#ffd23c'; g.beginPath(); g.ellipse(36 * (1 - corn), 8, 17, 7, 0, 0, 7); g.fill(); g.restore() }
  g.strokeStyle = '#c3cad2'; g.lineWidth = 1.8; g.stroke(mouth); g.restore()
}
/** The kernel that falls in Pig's bowl: the only one. */
const kernelAt = (t: number) => { const k = linear(t, W.kernel - .42, W.kernel); return k <= 0 || t > 7 ? null : (() => { const [x, y] = bowlAt(begging(W.kernel)); return { x: lerp(352, x, k), y: lerp(FLOOR - 160, y, k * k) - Math.sin(k * Math.PI) * 26, k } })() }
const begging = (t: number): PigPose => {
  const at = { x: 226, y: FLOOR + 6, s: 1, hold: 'bowl' as const }, hungry = { ...at, near: [2, -8] as const, far: [14, 0] as const, ears: -.4, look: [.9, .1] as const, smile: .5, brow: -.3 }
  const hope = { ...hungry, near: [20, -34] as const, far: [36, -28] as const, ears: -1, look: [.95, -.35] as const, smile: 1, open: .5, lift: .7, lean: 5, head: -6 }
  const p = acting<PigPose>(t, [
    [0, hungry], [2.9, { ...hungry, look: [.95, .35], sniff: .4 }, .4], [3.7, { ...hope, open: 0, sniff: .8, squat: .06 }, .5], [4.6, hope, .3], [5.1, { ...hope, look: [.6, -.75], head: -10 }, .2],
    [W.kernel + .12, { ...hungry, near: [4, -12], far: [16, -6], look: [.75, .9], head: 14, brow: -.5, smile: .1, ears: 0, lift: .2 }, .22], [5.75, { ...hungry, near: [0, -6], far: [10, 0], look: [.7, .95], head: 16, brow: -.7, smile: -.1, ears: .2 }, .2],
    [6.25, { ...hungry, near: [0, 4], far: [8, 8], look: [-.1, .1], head: 5, brow: -1, smile: -.8, ears: 1, lid: .2, lift: .3, squat: .04 }, .45], [7.6, { ...hungry, near: [0, 6], far: [8, 10], look: [.8, .1], head: 3, brow: -1, smile: -.9, ears: 1, lid: .25 }, .5],
  ])
  const growl = t > W.growls ? Math.exp(-(t - W.growls) * 2.4) * Math.sin((t - W.growls) * 34) : 0
  return { ...p, grain: t >= W.kernel, lid: Math.max(p.lid ?? 0, blinks(t, [3.2, 5.72, 6.7])), belly: Math.sin(t * 2.2) * .5 + growl * 3.4, bowl: Math.sin(t * 2.2) * 1.5, tail: Math.sin(t * (t > 3.4 && t < 5.2 ? 17 : 2.4)) * (t > 3.4 && t < 5.2 ? 16 : 5) }
}
const eating = (t: number): ChiPose => {
  // she eats, drinks the last of it with her head up, and goes to bed through the dark door
  const at = { x: 522, y: FLOOR + 2, s: .96, flip: true }, down = { ...at, neck: [34, 116] as const, head: 74, lean: 13, squat: .1, tail: 12, look: [.4, .3] as const }, jab = (t: number) => Math.max(0, Math.sin(t * 13)) ** 2
  const out = Math.max(0, t - 6.35)
  if (out > 0) return { ...at, flip: false, x: 522 + out * 118, ...chiWalk(out * 1.75, 60), look: [.3, 0] }
  const p = acting<ChiPose>(t, [[0, { ...at, look: [.8, .2] }], [W.pours + .3, { ...at, neck: [-30, 20], head: 26, look: [.8, .5], tail: 10, wide: .4 }, .3], [3.55, down, .3], [4.75, down], [5, { ...at, neck: [4, -12], head: -24, lid: .4, wing: 4 }, .2], [5.35, down, .24], [6, down], [6.3, { ...at, neck: [2, -8], head: -4, look: [-.8, 0] }, .22]])
  const busy = (t > 3.5 && t < 4.8) || (t > 5.3 && t < 6.02) ? 1 : 0
  return { ...p, neck: [(p.neck?.[0] ?? 0) + jab(t) * 6 * busy, (p.neck?.[1] ?? 0) - 22 * jab(t) * busy], head: (p.head ?? 0) - 8 * jab(t) * busy, beak: busy * Math.max(0, Math.sin(t * 13 + 1.6)) * .5 + (t > 4.8 && t < 5.2 ? Math.max(0, Math.sin(t * 30)) * .3 : 0), lid: Math.max(p.lid ?? 0, blinks(t, [3.1, 6.2])) }
}
function trough(g: Ctx, t: number) {
  const full = clamp01((t - W.pours) / (W.full - W.pours)) * (1 - .6 * ramp(t, 4.6, 6.2)), y = FLOOR + 14
  shade(g, TROUGH, y + 1, 66, 9, .5, '#1c0c04')
  g.fillStyle = '#4c5460'; g.beginPath(); g.ellipse(TROUGH, y - 34, 52, 9, 0, 0, 7); g.fill()
  if (full > 0) { g.fillStyle = '#f0b429'; g.beginPath(); g.ellipse(TROUGH, y - 33 - full * 3, 45, 5 + full * 11, 0, Math.PI, 0); g.ellipse(TROUGH, y - 33 - full * 3, 45, 7, 0, 0, Math.PI); g.fill(); for (let i = 0; i < 34 * full; i++) { const a = chanceAt(i * 3) * 2 - 1; g.fillStyle = i % 3 ? '#ffd84a' : '#e09a1c'; g.beginPath(); g.ellipse(TROUGH + a * 40, y - 34 - (1 - a * a) * 11 * full * chanceAt(i * 7), 3.4, 2.5, a, 0, 7); g.fill() } }
  g.fillStyle = '#8b95a3'; g.beginPath(); g.moveTo(TROUGH - 52, y - 34); g.ellipse(TROUGH, y - 34, 52, 9, 0, Math.PI, 0, true); g.lineTo(TROUGH + 38, y); g.quadraticCurveTo(TROUGH, y + 7, TROUGH - 38, y); g.fill(); g.strokeStyle = '#c4ccd6'; g.lineWidth = 2.4; g.beginPath(); g.ellipse(TROUGH, y - 34, 52, 9, 0, Math.PI, 0, true); g.stroke()
}
/** Corn running over the lip of the pail and down into the trough, where some of it jumps. */
function pouring(g: Ctx, t: number) {
  const from = W.pours + .2, to = W.full - .12, many = 330, heap = FLOOR - 24, G = 1250
  for (let i = 0; i < many; i++) {
    const born = from + (to - from) * i / many, age = t - born; if (age < 0 || age > .75) continue
    const a = chanceAt(i * 1.9), b = chanceAt(i * 4.1), [x0, y0] = lip(born), vx = 14 + a * 34, vy = 20 + b * 40
    const falls = (Math.sqrt(vy * vy + 2 * G * Math.max(1, heap - y0)) - vy) / G, after = age - falls
    let x = x0 + (b - .5) * 9 + vx * Math.min(age, falls), y = y0 + (a - .5) * 6 + vy * age + G / 2 * age * age
    if (after > 0) { if (i % 5 || after > .22) continue; x += (b - .5) * 190 * after; y = heap - 150 * a * after + G / 2 * after * after; if (y > heap + 3) continue }
    g.fillStyle = i % 3 ? '#ffd84a' : i % 2 ? '#f3b42c' : '#e09a1c'; g.beginPath(); g.ellipse(x, y, 3.7, 2.7, a * 6 + age * 16, 0, 7); g.fill()
  }
}
function lampIn(g: Ctx, x: number, y: number, t: number, swing: number, r: number, strength: number) {
  const a = Math.sin(t * 1.7) * swing, lx = x + Math.sin(a) * 74, ly = y + Math.cos(a) * 74
  g.strokeStyle = '#1c1210'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.lineTo(lx, ly); g.stroke()
  g.save(); g.translate(lx, ly); g.rotate(-a); g.fillStyle = '#2f5a4a'; g.beginPath(); g.moveTo(-31, 14); g.quadraticCurveTo(-24, -10, -7, -14); g.lineTo(7, -14); g.quadraticCurveTo(24, -10, 31, 14); g.fill(); g.fillStyle = '#5f9480'; g.fillRect(-7, -15, 14, 3); g.fillStyle = '#fff3c8'; g.beginPath(); g.arc(0, 15, 9, 0, 7); g.fill(); g.restore()
  glow(g, lx, ly + 16, r, '#ffbf66', strength)
}

// ---------- outside ----------
const YARD = 44, ON_CRATE = -34
const outside = (t: number): KenPose => {
  const dry = { y: YARD, s: 1.12, wet: 1 }
  // he trots in with the camera, jumps into the puddle with both feet, shakes himself and drinks the rain
  if (t < 8.75) { const go = t - 7, x = 560 + go * 268, r = kenRun(go * 1.62, 96); return { ...dry, x, ...r, look: [.5, 0], smile: 1 } }
  if (t < 11.35) {
    const x = 1029, leap = linear(t, 9.12, W.puddle), up = Math.sin(leap * Math.PI) * 88, shaking = smooth((t - W.shakes) / .12) * smooth((10.72 - t) / .12), turn = Math.sin((t - W.shakes) * 46)
    const p = acting<KenPose>(t, [
      [8.75, { ...dry, x, lean: 6, smile: 1, look: [.5, .3] }], [9.1, { ...dry, x, squat: .85, lean: 14, head: 6, near: [-22, 8], far: [-30, 8], ears: .3, smile: 1, look: [.4, .8] }, .26], [9.28, { ...dry, x, lean: -6, near: [16, -62], far: [30, -60], feet: [[4, -16, 20], [-8, -20, 24]], ears: .5, wide: .5, smile: 1, open: .7 }, .12],
      [W.puddle, { ...dry, x, lean: 2, near: [10, -40], far: [22, -40], feet: [[6, -4], [-6, -4]], wide: .4, smile: 1, open: .7 }, .2], [W.puddle + .1, { ...dry, x, squat: .9, near: [-10, 6], far: [14, 4], smile: 1, open: .3, lid: .5 }, .08], [9.95, { ...dry, x, smile: 1, lid: .2, near: [-4, -4] }, .24],
      [W.shakes, { ...dry, x, squat: .25, lean: 8, lid: 1, smile: .2 }, .14], [10.7, { ...dry, x, squat: .2, lean: 6, lid: 1, smile: .4 }], [10.95, { ...dry, x, lean: -9, head: -30, tongue: 1, open: .5, smile: 1, lid: .55, ears: .4, near: [-6, 2] }, .2], [11.35, { ...dry, x, lean: -9, head: -28, tongue: 1, open: .5, smile: 1, lid: .7, ears: .4 }],
    ])
    return { ...p, y: YARD - up, head: (p.head ?? 0) + turn * 20 * shaking, ears: (p.ears ?? 0) + Math.abs(turn) * .5 * shaking, tail: turn * 22 * shaking + Math.sin(t * 3) * 6, wag: 8 * shaking }
  }
  const go = clamp01((t - 11.95) / .72), climb = linear(t, 12.72, 13), x = lerp(lerp(1029, 1160, go), 1236, smooth(climb)), stop = { ...dry, x: 1236, y: ON_CRATE, lean: 12, near: [20, -50] as const, far: [33, -53] as const }
  if (t < 11.95) return acting<KenPose>(t, [[11.35, { ...dry, x, lean: -9, head: -28, tongue: 1, open: .5, smile: 1, lid: .7, ears: .4 }], [11.6, { ...dry, x, head: -4, lean: 4, smile: .2, ear: 12, look: [1, -.1], wide: .5, sniff: .6 }, .2], [11.95, { ...dry, x, head: -2, lean: 8, smile: .1, ears: .1, look: [1, -.1], wide: .3 }, .25]])
  if (go < 1) return { ...dry, x, ...kenRun(go * 1.05, 64), lean: 10, head: -8, look: [1, -.1], smile: .05, wide: .25, ears: .15 }
  if (climb < 1) return { ...dry, x, y: lerp(YARD, ON_CRATE, smooth(climb)) - Math.sin(climb * Math.PI) * 34, lean: 12, head: -10, look: [1, .1], wide: .35, smile: 0, ears: .3, near: [24, -40], far: [36, -40], feet: [[6, -10, 20], [-6, -4, 14]] }
  const p = acting<KenPose>(t, [[13, { ...stop, wide: .45, look: [.9, .1], smile: 0, ears: .2 }], [13.7, { ...stop, lean: 12, wide: .35, look: [.95, .25], smile: -.2, ears: .5, brow: -.6, lift: .4 }, .5], [14.7, { ...stop, lean: 13, head: 7, neck: [3, 3], wide: .2, lid: .35, look: [.95, .3], smile: -.35, ears: 1, brow: -1, lift: .5 }, .8], [W.rings + .1, { ...stop, lean: 13, head: 8, neck: [3, 3], wide: .2, lid: .4, look: [.95, .3], smile: -.3, ears: 1, brow: -1, lift: .5 }], [W.rings + .4, { ...stop, lean: 6, head: -16, wide: 1, look: [.7, -.9], ears: 0, smile: -.1, lift: .8 }, .2]])
  return { ...p, lid: Math.max(p.lid ?? 0, blinks(t, [13.35, 15.1, 16.2], .24)), tail: Math.sin(t * 1.4) * 4, near: [20, -50 + Math.sin(t * 2.4)] }
}
const behindMesh = (t: number): ChiPose => {
  const at = { x: 838, y: -86, s: 1.04 }
  if (t < 8.45) { const go = t - 7; return { ...at, x: 700 + go * 95, ...chiWalk(go * 1.5, 56) } }
  const p = acting<ChiPose>(t, [[8.45, { ...at, look: [.7, .3] }], [8.8, { ...at, neck: [10, 2], head: 4, look: [.95, .5] }, .3], [9.3, { ...at, neck: [9, -10], head: -10, look: [.95, -.1], wide: .5 }, .18], [W.puddle + .12, { ...at, neck: [-8, 6], head: 6, look: [.9, .6], wide: .8, wing: 12, puff: .5 }, .1], [10, { ...at, neck: [14, 2], head: 0, look: [.95, .3], wide: .3 }, .3], [10.9, { ...at, neck: [18, 6], head: 4, look: [.95, .1], brow: -.8, low: .1 }, .4], [11.7, { ...at, neck: [20, 14], head: 12, look: [.95, .2], brow: -1, lid: .25, squat: .15 }, .6], [12.6, { ...at, neck: [16, 24], head: 20, look: [.8, .5], brow: -1, lid: .4, squat: .28 }, .7], [W.rings + .1, { ...at, neck: [10, 14], head: 12, look: [.6, .3], brow: -1, lid: .35, squat: .25 }], [W.rings + .35, { ...at, neck: [2, -10], head: -12, look: [.8, -.7], wide: .7 }, .16]])
  return { ...p, lid: Math.max(p.lid ?? 0, blinks(t, [9.05, 10.4, 11.3, 14])), tail: (p.tail ?? 0) + Math.sin(t * 2.3) * 2 }
}
/** Water thrown up by the jump, and by the shake. */
function sprays(g: Ctx, t: number) {
  const land = t - W.puddle, x = 1022
  g.save(); g.fillStyle = '#d5e4ff'; g.strokeStyle = '#d5e4ff'
  if (land > 0 && land < .8) {
    for (let i = 0; i < 34; i++) { const a = (chanceAt(i * 2.7) - .5) * 2.5, v = 210 + chanceAt(i * 5.9) * 260, px = x + Math.sin(a) * v * land * 1.1, py = YARD - Math.cos(a) * v * land + 780 * land * land; if (py < YARD + 6) { g.globalAlpha = .85 * (1 - land / .8); g.beginPath(); g.ellipse(px, py, 2 + chanceAt(i) * 3, 3.4 + chanceAt(i) * 4, a, 0, 7); g.fill() } }
    for (const k of [land, land - .1, land - .2]) if (k > 0) { g.globalAlpha = .7 * (1 - land / .8); g.lineWidth = 3; g.beginPath(); g.ellipse(x, YARD + 4, 26 + k * 230, 5 + k * 34, 0, 0, 7); g.stroke() }
  }
  const s = t - W.shakes
  if (s > 0 && s < .95) for (let i = 0; i < 90; i++) { const born = i / 90 * .55, d = s - born; if (d < 0 || d > .4) continue; const a = chanceAt(i * 3.3) * Math.PI * 2, v = 230 + chanceAt(i * 7.1) * 200; g.globalAlpha = .8 * (1 - d / .4); g.beginPath(); g.arc(x + 8 + Math.cos(a) * v * d + Math.cos(a) * 40, YARD - 150 + Math.sin(a) * v * d * .8 + 500 * d * d, 1.6 + chanceAt(i) * 2, 0, 7); g.fill() }
  g.restore()
}

// ---------- the room ----------
function warmRoom(g: Ctx, t: number, art: House) {
  lay(g, art.room)
  // the radio that plays the waltz, its dial alight
  g.save(); g.translate(1290, -340); rect(g, '#6a3d1c', -46, 0, 92, 9, 2); rect(g, '#7c4822', -34, -44, 68, 44, 7); rect(g, '#d8b06a', -27, -37, 32, 30, 3); g.fillStyle = '#ffe9a0'; g.fillRect(9, -35, 20, 9); g.fillStyle = '#3a1f0e'; for (let i = 0; i < 5; i++) g.fillRect(-24, -33 + i * 5, 26, 2); g.beginPath(); g.arc(19, -15, 6, 0, 7); g.fill(); g.restore(); glow(g, 1310, -371, 70, '#ffd070', .5)
  const pop = t > W.bursts, breath = Math.sin(t * 1.5), swell = pop ? 0 : .34 + .66 * (.5 + .5 * Math.sin(t * 1.5 - .6))
  const p: PigPose = { x: 1374, y: -194, s: .84, lid: t > W.bursts + .15 ? 0 : 1, smile: pop ? -.2 : .7, brow: pop ? -.7 : -.35, lift: pop ? .9 : 0, look: pop ? [.1, -.8] : undefined, ears: pop ? -.6 : .35, sniff: pop ? 0 : Math.max(0, breath) * .4, head: pop ? -6 * Math.exp(-(t - W.bursts) * 6) : 0 }
  stove(g, t)
  inLight(g, p, { veil: ['#5a2408', .16], key: ['#ffb45a', .42, 0], rim: ['#ffd08a', .75, 3] }, g => pigAsleep(g, t, p, .5 + .5 * breath, swell), 190, 170)
  if (pop && t < W.bursts + .3) { const k = (t - W.bursts) / .3; g.save(); g.strokeStyle = '#eaf6ff'; g.globalAlpha = 1 - k; g.lineWidth = 2.6; for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, bx = 1488, by = -216; g.beginPath(); g.moveTo(bx + Math.cos(a) * (12 + k * 14), by + Math.sin(a) * (12 + k * 14)); g.lineTo(bx + Math.cos(a) * (18 + k * 26), by + Math.sin(a) * (18 + k * 26)); g.stroke() } g.restore() }
}
/** What the glass keeps: drops that run down it and the fog of a breath. */
function onGlass(g: Ctx, t: number) {
  const [x, y, w, h] = ROOM
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip()
  if (t > 13) { const puffed = .35 + .65 * Math.max(0, Math.sin((t - 13.2) * 2.4)); const f = g.createRadialGradient(1342, -272, 0, 1342, -272, 58); f.addColorStop(0, `rgba(236,242,255,${.62 * puffed})`); f.addColorStop(.5, `rgba(236,242,255,${.3 * puffed})`); f.addColorStop(1, 'rgba(236,242,255,0)'); g.fillStyle = f; g.fillRect(x, y, w, h) }
  g.strokeStyle = 'rgba(214,230,255,.26)'; g.fillStyle = 'rgba(236,244,255,.62)'; g.lineCap = 'round'
  for (let i = 0; i < 18; i++) { const sx = x + 8 + chanceAt(i * 2.1) * (w - 16), v = .06 + chanceAt(i * 3.7) * .2, k = (t * v + chanceAt(i * 5.3)) % 1, wait = smooth(k * 1.15), sy = y + wait * h * 1.02, long = 10 + v * 130; g.lineWidth = 1.4; g.beginPath(); g.moveTo(sx + Math.sin(sy * .06 + i) * 2, sy); g.lineTo(sx + Math.sin((sy - long) * .06 + i) * 2, sy - long); g.stroke(); g.beginPath(); g.arc(sx + Math.sin(sy * .06 + i) * 2, sy, 1.6, 0, 7); g.fill() }
  g.restore()
}

const EAVE = Array.from({ length: 34 }, (_, i) => [-40 + i * 56, -696] as const), SILL = [1236, 1300, 1372, 1450, 1540].map(x => [x, -144] as const), SIGN_DRIPS = [380, 560, 760, 980, 1180, 1400].map(x => [x, -490] as const)
/** The house and whoever is around it, for this scene and the next one's start. */
export function windows(g: Ctx, t: number, art: { house: House }) {
  const house = art.house, v = held(view(t), t, 1), sky = lightning(t, [W.flash]), ring = t > W.rings ? 1 - ramp(t, W.rings + 1.05, W.rings + 1.15) : 0
  const lit = { hen: flicker(t, W.hen, 1), first: flicker(t, W.first, 2), second: flicker(t, W.second, 5), clock: flicker(t, W.clock, 9) }
  camera(g, v, g => { lay(g, house.sky); if (sky) { g.save(); g.globalAlpha = sky * .8; g.fillStyle = '#9db6f0'; g.fillRect(-1400, -1500, 5200, 1500); g.restore() } }, .35, [900, -420])
  camera(g, v, g => lay(g, house.woods), .7, [900, -240])
  camera(g, v, g => {
    const near = (x: number) => (v.x - x) * -.045 // the back of each room moves a little less than the wall: it has depth
    // the stable
    lay(g, house.stable, near(335)); if (t < 9.4 || t > 14.6) {
      lampIn(g, 330 + near(335) * .6, -436, t, .1, 400, .62)
      const o = owner(t), warm = { veil: ['#4a2008', .1] as const, key: ['#ffcf86', .3, -80] as const, rim: ['#ffe3ae', .6, 2.6] as const }
      if (t < 8) { const e = eating(t); shade(g, e.x, e.y + 2, 70, 9, .5, '#1c0c04'); if (e.x > 528) { g.save(); g.beginPath(); g.rect(400, -460, 162, 440); g.clip(); inLight(g, e, warm, g => chi(g, t, eating, undefined, { close: true })); g.restore() } else inLight(g, e, warm, g => chi(g, t, eating, undefined, { close: true })) }
      if (o.x > 60) { shade(g, o.x, o.y + 3, 62, 9, .5, '#1c0c04'); inLight(g, o, warm, g => person(g, OWNER, t, owner, undefined, t < 9 ? { hand: (g, J) => { g.save(); g.translate(J.wristF[0], J.wristF[1]); pail(g, tip(t), keys(t, [[W.pours + .1, 1], [W.full - .25, .32], [W.full - .05, 0]])); g.restore() } } : {})) }
      if (t < 8) { trough(g, t); pouring(g, t); const b = begging(t); shade(g, b.x - 10, b.y + 2, 96, 11, .5, '#1c0c04'); inLight(g, b, warm, g => pig(g, t, begging)); const k = kernelAt(t); if (k && k.k < 1) { g.fillStyle = '#ffd84a'; g.beginPath(); g.ellipse(k.x, k.y, 4.4, 3.2, t * 14, 0, 7); g.fill() } }
      else { trough(g, 6.2); g.save(); g.translate(214, FLOOR + 4); g.scale(1.1, 1.1); bowl(g, 0); g.restore() }
    }
    // the coop
    lay(g, house.coop, near(890)); if (t > 6.9) { const c = behindMesh(t); g.save(); g.beginPath(); g.rect(COOP[0], COOP[1], COOP[2], COOP[3]); g.clip(); shade(g, c.x, c.y + 2, 70, 9, .5); inLight(g, c, { veil: ['#1c1830', .3], key: ['#ffb05a', .4, 180], rim: ['#a9c4ff', .5, 2.4] }, g => chi(g, t, behindMesh, undefined, { close: true })); g.restore() }
    warmRoom(g, t, house)
    lay(g, house.front); lay(g, house.mesh)
    onGlass(g, t); lay(g, house.panes)
    neonSign(g, house, t, lit); phoneBell(g, t, ring)
    // the light that comes out of the openings
    glow(g, 335, -250, 430, '#ffb45a', .2); glow(g, 1400, -290, 420, '#ffa24a', .24)
    if (sky) { g.save(); g.globalAlpha = sky * .3; g.globalCompositeOperation = 'lighter'; g.fillStyle = '#7f98e0'; g.fillRect(-80, -1100, 1960, 1106); g.restore() }
    lay(g, house.yard)
  })
  const [, foot] = seen(v, 0, 2)
  mirror(g, t, foot, 300 * v.zoom, { alpha: .42, wave: 4 + v.zoom * 2, squeeze: 1.5 })
  camera(g, v, g => {
    // what falls on the wet stones from each opening
    glow(g, 335, 16, 330, '#ffb45a', .28, .2); glow(g, 1400, 16, 330, '#ffa24a', .26, .2); glow(g, 760, 60, 560, '#ffb43a', .16 * lit.first, .16); glow(g, 1190, 60, 460, '#ff4a34', .18 * lit.second, .16)
    lay(g, house.clutter)
    splashes(g, t, [-200, 8, 2300, 170], 90, { size: .8, strength: .8 }); drips(g, t, EAVE, 700, { every: 1.5, strength: .7 }); drips(g, t, SILL, 150, { every: .9 }); drips(g, t, SIGN_DRIPS, 500, { every: 1.6, strength: .7 })
    if (t > 7) {
      const k = outside(t), air = YARD - k.y; shade(g, k.x, (k.x > 1190 ? ON_CRATE : YARD) + 4, 74 - air * .3, 9, .6 - air * .003)
      inLight(g, k, { veil: ['#14204a', .34 - sky * .3], key: k.x > 1100 ? ['#ffac54', .42, -12] : ['#ffb45a', .2, -100], rim: k.x > 1100 ? ['#ffd39a', .95, 3.2] : ['#ffc68a', .75, 3] }, g => ken(g, t, outside, undefined, { close: true }))
      sprays(g, t)
      if (t > 13) drips(g, t, [[k.x + 24, k.y - 236], [k.x + 62, k.y - 214], [k.x - 60, k.y - 108], [k.x + 74, k.y - 172]], 170, { every: .75 })
    }
  })
  rain(g, t, 0, { pan: v.x * v.zoom * .3, strength: .9 }); rain(g, t, 1, { pan: v.x * v.zoom, strength: .85 }); rain(g, t, 2, { pan: v.x * v.zoom * 1.5 })
  veil(g, '#c4d4ff', sky * .2, 'lighter'); vignette(g, .62); bars(g)
}
