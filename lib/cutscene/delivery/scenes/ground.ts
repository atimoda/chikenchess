// 5 and 6, from the ground: a single shot that leaves the doorstep with the pistol and stays with Chi until it is safe.
// `t` is the second since the camera came down (beats.ts, GROUND); the scenes "doorbell" and "pistol" share it.
import { chanceAt, clamp01, keys, lerp, ramp, smooth, type Ctx } from '../../timeline'
import { shape, under, type Light } from '../../drawing'
import { acting, back, drop, shaken, snap } from '../../cast/rig'
import { chiReach, type ChiPose } from '../../cast/chi'
import { crowdOf, dragging, person, posing, shambling, strawHat, type Act } from '../../cast/people'
import { beam, camera, drips, feathers, glow, held, lay, line, mirror, rain, seen, shade, shadowPlay, shots, splashes, vignette, type View } from '../../stagecraft'
import { LOW, layGround, type Doorway } from '../doorway'
import { GROUND as G } from '../beats'
import { aboard, gunDown, hen, inLight, tractor } from './common'
import { chi } from '../../cast/chi'
import { lit } from '../../drawing'

const BLACK = shape('#000000'), GUEST = crowdOf(6), WARM: Light = { veil: ['#0a1026', .5], key: ['#ffb45a', .5, -28], rim: ['#ffdca4', .85, 4] }
/** The tractor, stopped along the wall. */
const T = { x: 300, y: 700, s: 2.9 } as const
/** The pistol at rest, in the world; everything Chi does is in the tractor's own units. */
const REST = { x: 150, y: 796 } as const, S = .6
const [GX, GY] = [(REST.x - T.x) / T.s, 300 + (REST.y - T.y) / T.s]

// ---------- the pistol and the hat ----------
const gunAt = (t: number) => { const k = clamp01((t - G.slides) / (G.rests - G.slides)), e = 1 - (1 - k) ** 2.3; return { k, x: lerp(LOW.door - 20, REST.x, e), y: k < .05 ? lerp(330, 500, drop(k / .05)) : lerp(520, REST.y, smooth(e * 1.25)) - Math.abs(Math.sin(k * 27)) * Math.exp(-k * 9) * 90, r: (1 - e) * 1440 } }
const hatAt = (t: number) => {
  const d = t - G.falls; if (d < .26) return { x: LOW.door - 40 - d * 160, y: lerp(-60, 486, drop(d / .26)), r: d * 300 }
  const k = clamp01((d - .26) / 1.1), hop = Math.abs(Math.sin(k * Math.PI * 3.4)) * (1 - k) ** 1.6 * 110, w = Math.exp(-k * 3) * Math.sin(k * 34) * (k > .55 ? 18 : 5)
  return { x: lerp(LOW.door - 82, 2790, 1 - (1 - k) ** 2), y: lerp(486, 652, clamp01(k * 1.9)) - hop, r: lerp(78, 360, clamp01(k * 1.6)) + w }
}
// ---------- who came to the door ----------
const wallMan = (t: number): Act => {
  const eats = shambling(t, { lean: 58 + Math.sin(t * 5) * 4, head: 26 + Math.sin(t * 10) * 7, hipDrop: 26, armF: { a: 74 + Math.sin(t * 7) * 8, b: 20 }, armB: { a: 60, b: 30 } }), up = shambling(t, { lean: 3, head: 0, armF: { a: 24, b: 12 }, armB: { a: -4, b: 10 } })
  const goes = clamp01((t - G.leaves) / 1.5), turn = ramp(t, G.turns + .3, G.turns + .5)
  return { x: -150 - goes * 640, y: 566, s: 1.62, flip: true, sx: lerp(1, -1, turn) * (t > G.leaves ? -1 : 1) || .02, pose: t > G.leaves ? dragging((t - G.leaves) * 1.1, { head: 4 }) : posing(t, [[0, eats], [G.turns, eats], [G.turns + .22, shambling(t, { lean: 10, head: -12, armF: { a: 40, b: 30 }, armB: { a: 20, b: 26 } }), .16], [G.turns + .6, up, .3]]) }
}
const visitor = (t: number): Act => { const p = clamp01((t - G.comes) / (G.stops - G.comes)), x = lerp(262, 92, p); return { x, y: 293, s: .73, flip: true, pose: p < 1 ? dragging((262 - x) / 58, { head: 8 }) : posing(t, [[G.stops, dragging(170 / 58, { head: 8 })], [G.stops + .5, shambling(t, { lean: 8, head: 6, armF: { a: 20, b: 14 }, armB: { a: 4, b: 10 } }), .5], [12.3, shambling(t, { lean: 26, head: 26, armF: { a: 24, b: 14 }, armB: { a: 4, b: 10 } }), .5]]) } }
const more = [{ look: 9, from: 300, to: 196 }, { look: 14, from: 340, to: 262 }].map(({ look, from, to }, i) => ({ look: crowdOf(look), act: (t: number): Act => { const k = clamp01((t - G.more[i] + .6) / 1.1), x = lerp(from, to, k); return { x, y: 291 - i, s: .72, flip: true, pose: k < 1 ? dragging((from - x) / 58 + .3 * i, { head: 8 }) : shambling(t + i, { lean: 10, head: 8 }) } } }))

// ---------- Chi ----------
const X = 92, SLIT = 154
/** A point of the tractor's box in Chi's own space (looking left). */
const own = (x: number, y: number): [number, number] => [(X - x) / S, (y - 186) / S]
const FROM = own(64, SLIT)
/** Behind the slats: an eye at the gap. */
const hidden = (t: number): ChiPose => chiReach({ x: X + shaken(t, G.clank, 13, 5) * 2, y: 186, s: S, flip: true, squat: .82, lean: 0, tail: Math.sin(t * 2.2) * 6 + (t > G.breath && t < G.bites ? Math.sin(t * 44) * 12 : 0), wing: 2, wide: t > G.clank ? 1 : .5, look: [keys(t, [[G.looks, .1], [G.looks + .2, .7], [3.1, .7], [3.3, -.2], [9.9, -.2], [10.1, -.85], [G.stops, .1], [11.8, .2], [12, .85], [12.3, .9]]), keys(t, [[G.looks, 0], [G.looks + .2, .75], [3.1, .75], [3.3, -.1], [11.8, 0], [12, .5]])], lid: t > 2.86 && t < 3 || t > 10.9 && t < 11.04 ? 1 : t < G.looks - .12 ? 1 : 0 }, own(62, SLIT + 1), [51, -192])
type Reach = { x: number; y: number; head: number; look?: [number, number]; lid?: number; low?: number; brow?: number; wide?: number; beak?: number; tilt?: number; thin?: number }
/** Out of the gap: where the beak is, second by second. */
const outside = (t: number): Reach => acting<Reach>(t, [
  [0, { x: 44, y: 156, head: 0 }], [G.peeks + .2, { x: 18, y: 158, head: -4, wide: .6, look: [.3, 0] }, .24, back], [4.35, { x: 14, y: 166, head: 8, wide: .3, look: [.6, .5] }, .2], [4.5, { x: 14, y: 160, head: -10, look: [.4, -.4] }, .14],
  [G.short, { x: -30, y: 291, head: 62, look: [.8, .4], brow: .4, beak: .9 }, .46], [G.short + .09, { x: -33, y: 295, head: 64, look: [.8, .4], brow: .6 }, .08], [G.short + .2, { x: -31, y: 291, head: 60, look: [.9, .4], beak: .9 }, .1], [G.short + .29, { x: -34, y: 296, head: 64, look: [.9, .4], brow: .6 }, .08],
  [G.checks + .15, { x: -16, y: 246, head: 4, look: [.85, -.6], wide: .5 }, .3], [G.breath, { x: -14, y: 240, head: -8, look: [.8, -.5], wide: .3 }], [G.breath + .28, { x: 10, y: 196, head: -26, lid: 1, brow: -.4 }, .28], [G.breath + .4, { x: 8, y: 192, head: -28, lid: 1, brow: -.4 }],
  [G.bites - .3, { x: GX + 5, y: GY - 13, head: 74, look: [.9, .2], lid: .3, brow: 1, beak: .5, thin: 1 }, .34], [G.bites - .04, { x: GX + 1, y: GY - 6, head: 78, look: [.9, .2], lid: .35, brow: 1, beak: 1, thin: 1 }, .26], [G.bites + .04, { x: GX, y: GY - 2, head: 80, lid: .5, brow: 1, thin: 1 }, .07], [G.bites + .2, { x: GX + 1, y: GY - 4, head: 78, lid: .4, brow: 1, thin: 1 }],
  [G.clank, { x: 33, y: 154, head: 0, lid: .2, brow: .4 }, .4, k => k * k * (3 - 2 * k)], [G.clank + .08, { x: 22, y: 157, head: 6, wide: 1 }, .08], [G.turns, { x: 26, y: 154, head: 0, wide: 1, look: [.2, 0] }, .1], [G.turns + .2, { x: 26, y: 154, head: 0, wide: 1, look: [.9, -.35] }, .08], [G.leaves, { x: 26, y: 154, head: 0, wide: 1, look: [.9, -.35] }],
  [G.tries[0] - .12, { x: 18, y: 155, head: 2, look: [.3, .2], brow: .6 }, .14], [G.tries[0], { x: 34, y: 154, head: -3, brow: 1 }, .1, drop], [G.tries[1] - .12, { x: 16, y: 156, head: 3, look: [.3, .2], brow: .8 }, .16], [G.tries[1], { x: 35, y: 154, head: -4, brow: 1, lid: .3 }, .1, drop],
  [G.squints, { x: 20, y: 158, head: -6, look: [.95, .55], lid: .3 }, .14], [G.squints + .2, { x: 20, y: 158, head: -6, look: [.95, .55], lid: .3 }], [G.tilts + .16, { x: 30, y: 172, head: 92, look: [-.3, -.6], wide: .2 }, .26, back], [G.inside - .2, { x: 34, y: 168, head: 92, look: [-.5, -.7] }, .1], [G.inside, { x: 66, y: 160, head: 92, lid: .4 }, .18, drop],
])
const reaching = (t: number): ChiPose => {
  const { x, y, thin = 0, ...face } = outside(t), strain = t > G.breath + .4 && t < G.bites ? Math.sin(t * 74) * 1.6 * ramp(t, G.breath + .4, G.bites) : 0
  return chiReach({ x: X, y: 186, s: S, flip: true, squat: .82, hold: t > G.bites ? 'across' : '', ...face }, own(x + strain, y + Math.sin(t * 61) * strain * .5), [71, -187])
}
const isOut = (t: number) => t > G.peeks && t < G.inside
/** The head goes flat through the gap, both ways. */
const flat = (t: number) => t < G.peeks + .3 ? lerp(.22, 1, back((t - G.peeks) / .28)) : t > G.inside - .16 ? lerp(1, .16, drop((t - G.inside + .16) / .16)) : 1
const scared = (kind: 1 | 2, x: number, look: number) => (t: number): ChiPose => chiReach({ x: x + Math.sin(t * 43 + kind) * .5, y: 186 + shaken(t, G.clank, 11, 6) * 3, s: S, flip: kind === 1, squat: .8, tail: Math.sin(t * 38 + kind) * 4, wide: t > G.clank || t < 1 ? 1 : .5, lid: t > 3.4 + kind * .3 && t < 3.55 + kind * .3 || t > G.stops + .2 * kind && t < G.stops + .2 * kind + .14 ? 1 : 0, look: [keys(t, [[G.clank, look], [G.clank + .1, look * .4], [G.comes + .8, look * .4], [G.comes + 1.1, kind === 1 ? -.9 : .9], [G.stops, kind === 1 ? .5 : -.5]]), .1] }, [(x - (x - (kind === 1 ? 31 : -31))) / S * (kind === 1 ? 1 : -1), (SLIT - 186) / S], [51, -192])
const flock = [[2, 204, -.3], [1, 176, .4]] as const

// ---------- an egg, out of fright ----------
const eggAt = (t: number) => { const d = t - 11.42; if (d < .22) return { x: 6, y: lerp(204, 296, drop(d / .22)), r: 0 }; const k = clamp01((d - .22) / .72), e = 1 - (1 - k) ** 1.7; return { x: lerp(6, 68, e), y: 300 - 5 * Math.abs(Math.sin(k * 8)) * (1 - k) ** 3, r: e * 520 + Math.sin(k * 20) * 10 * (1 - k) } }

export const groundView = (t: number): View => {
  const gx = gunAt(t).x, follow = ramp(t, G.slides + .05, G.slides + .5)
  if (t < G.rests) return { x: lerp(2700, gx + 130, follow), y: lerp(474, 506, follow), zoom: 1.07 }
  return shots(t, [[G.rests, { x: REST.x + 130, y: 506, zoom: 1.07 }], [4.1, { x: 330, y: 420, zoom: 1.36 }, 1.8], [4.45, { x: 330, y: 420, zoom: 1.36 }], [G.short + .1, { x: 246, y: 540, zoom: 1.2 }, .8], [G.breath, { x: 232, y: 500, zoom: 1.14 }, .5], [G.bites - .08, { x: 206, y: 664, zoom: 1.9 }, .85], [G.bites + .16, { x: 206, y: 660, zoom: 1.94 }], [G.clank + .02, { x: 330, y: 400, zoom: 1.36 }, .42], [G.turns + .1, { x: 330, y: 400, zoom: 1.36 }], [G.turns + .7, { x: 200, y: 420, zoom: 1.1 }, .6], [G.leaves + .1, { x: 200, y: 420, zoom: 1.1 }], [G.squints, { x: 380, y: 380, zoom: 1.6 }, .7], [G.inside, { x: 420, y: 380, zoom: 1.6 }], [G.stops - .1, { x: 430, y: 404, zoom: 1.12 }, 1.5], [12.7, { x: 450, y: 430, zoom: 1.2 }, 1.1]])
}
export function onTheGround(g: Ctx, t: number, art: Doorway) {
  const blow = 9 * Math.exp(-Math.max(0, t - G.clank) * 9) * (t > G.clank ? 1 : 0), v = held(groundView(t), t, 1.2, blow + 5 * Math.exp(-t * 4)), hat = hatAt(t), out = gunAt(t)
  // someone goes by in front of the hall's lamp
  const lamp = (.95 + Math.sin(t * 13) * .012 + Math.sin(t * 5.3) * .02) * (1 - .55 * Math.max(0, 1 - Math.abs(t - G.leaves - .35) / .4))
  camera(g, v, g => {
    lay(g, art.low); layGround(g, art.stones, v.x)
    shadowPlay(g, g => { lay(g, art.lowLit); layGround(g, art.stonesLit, v.x) }, g => {
      const f = g.createLinearGradient(LOW.door, 0, -700, 0); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(.35, 'rgba(0,0,0,.94)'); f.addColorStop(1, 'rgba(0,0,0,.84)'); g.fillStyle = f
      g.beginPath(); g.moveTo(LOW.door - 14, -240); g.lineTo(-900, -240); g.lineTo(-900, 1000); g.lineTo(1500, 1000); g.lineTo(LOW.door - 236, 640); g.lineTo(LOW.door - 14, 500); g.fill()
    }, g => {
      g.lineCap = g.lineJoin = 'round'; if (t < 1.4) person(g, GUEST, t, t => ({ ...wallMan(t), x: 2360, s: 2 }), BLACK, { hat: 3 }); if (t > 1.2 && t < G.leaves + 1.6) person(g, GUEST, t, wallMan, BLACK, { hat: 3 })
      // what the tractor keeps in the dark
      g.globalAlpha = .7; g.fillStyle = '#000'; for (const [a, b, y, h] of [[T.x + 10 * T.s, T.x + 470 * T.s, 712, 30], [T.x + 470 * T.s, T.x + 800 * T.s, 716, 34]]) { g.beginPath(); g.ellipse((a + b) / 2 - 60, y, (b - a) / 2 + 60, h, 0, 0, 7); g.fill() } g.globalAlpha = 1
    }, { alpha: lamp, soft: 5, dark: .93 })
    if (v.x > 1500) { lay(g, art.side); glow(g, LOW.door - 20, 250, 560, '#ff5a14', .55, 1.3); beam(g, LOW.door - 14, 320, 176, 1700, 600, 1100, '#ff7a20', .2) }
  })
  const flash = (y: number) => 450 + (y - v.y) * v.zoom
  mirror(g, t, flash(LOW.line + 3), 260 * v.zoom, { alpha: .3, wave: 7, squeeze: 1.2 })
  camera(g, v, g => {
    if (v.x < 1200) {
      const dark: Light = { veil: ['#05081a', .74], rim: ['#ffc98a', .8, 3.4], key: ['#ffb45a', .2, 0] }
      if (t > G.comes - .1) aboard(g, T.x, T.y, T.s, g => { for (const [i, m] of more.entries()) if (t > G.more[i] - .7) inLight(g, m.act(t), dark, g => person(g, m.look, t, m.act, undefined, { hat: 5 - i * 9 })); inLight(g, visitor(t), dark, g => person(g, GUEST, t, visitor, undefined, { hat: 3 })) })
    }
    shade(g, T.x + 230 * T.s, T.y + 6, 270 * T.s, 26, .8)
    tractor(g, t, T.x, T.y, T.s, { light: { veil: ['#0a1026', .52], key: ['#ffb45a', .46, -24], rim: ['#ffdca4', .9, 4] } }, g => {
      if (v.x > 1500) return
      const inside: Light = { veil: ['#0b1230', .34], key: ['#ffb45a', .3, -30] }
      for (const [kind, x, look] of flock) inLight(g, scared(kind, x, look)(t), inside, g => hen(g, kind, t, scared(kind, x, look), undefined, true))
      inLight(g, hidden(t), inside, g => chi(g, t, hidden, undefined, { close: true, only: isOut(t) ? 'body' : undefined }))
      if (t < G.looks) { g.save(); g.globalAlpha = 1 - ramp(t, G.looks - .25, G.looks); g.fillStyle = '#0c1a16'; g.fillRect(22, 118, 200, 66); g.restore() }
    })
  })
  mirror(g, t, flash(T.y - 2), 200 * v.zoom, { alpha: .26, wave: 6, squeeze: 1.3 })
  camera(g, v, g => {
    drips(g, t, [[T.x + 40, 612], [T.x + 170, 612], [T.x + 330, 612], [T.x + 540, 612], [T.x + 900, 612]], 90, { every: .8, strength: 1.3 }); splashes(g, t, [v.x - 800, 575, 1600, 300], 60, { size: 1.35, strength: .75, color: '#ffe0b0' })
    if (t > G.falls && t < 2) { g.save(); shade(g, hat.x, Math.max(hat.y + 16, 500), 120, 12, .5); g.translate(hat.x, hat.y); g.rotate(hat.r * Math.PI / 180); g.scale(2.1, 2.1); strawHat(g, under('#ffe2b4', '#4a2008', .08)); g.restore() }
    if (isOut(t)) aboard(g, T.x, T.y, T.s, g => shade(g, GX + 6, GY + 1, 20, 3, .5 * ramp(outside(t).y, 200, 320)))
    if (t > G.slides && t < G.bites) {
      const speed = (gunAt(t).x - gunAt(t - .03).x) / .03; shade(g, out.x, out.y + 14, 84, 11, .7)
      if (out.k < 1) for (let i = 0; i < 11; i++) { const n = Math.floor(t * 34) + i * 5, a = chanceAt(n), b = chanceAt(n * 3.1); line(g, i % 3 ? '#ffc95a' : '#fff3c4', 2.6 * (1 - a * .5), [out.x + 40 + a * 120, out.y + 14 - b * 26 * a], [out.x + 40 + a * 120 - speed * .012 * (.3 + b), out.y + 14 - b * 44 * a - 6]) }
      glow(g, out.x, out.y + 10, 330, '#ffa04a', .3 * ramp(t, G.rests - .5, G.rests), .3)
      lit(g, [out.x - 100, out.y - 100, 200, 200], { key: ['#ffd49a', .35, -40], rim: ['#fff0c8', .9, 3] }, g => gunDown(g, out.x, out.y, 2.35, out.r))
      const gleam = Math.max(0, 1 - Math.abs(t - G.rests - .2) / .2) + .9 * Math.max(0, 1 - Math.abs(t - 3.3) / .22); if (gleam > 0) { g.save(); g.translate(out.x + 34, out.y - 8); g.rotate(t); glow(g, 0, 0, 90, '#fff0c0', gleam * .8); g.globalAlpha = Math.min(1, gleam); g.fillStyle = '#fffbe6'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2, l = i % 2 ? 4 : 40 * gleam; g.lineTo(Math.cos(a) * l, Math.sin(a) * l) } g.fill(); g.restore() }
    }
    if (isOut(t)) aboard(g, T.x, T.y, T.s, g => {
      const p = reaching(t), k = flat(t)
      g.translate(0, SLIT); g.scale(1, k); g.translate(0, -SLIT); lit(g, [-150, 60, 330, 300], { veil: ['#141a38', .16], key: ['#ffb45a', .4, -20], rim: ['#ffe0ae', .9, 3.4] }, g => chi(g, t, () => p, undefined, { close: true, only: 'neck', from: FROM }))
    })
    if (t > 11.42) aboard(g, T.x, T.y, T.s, g => { const e = eggAt(t); shade(g, e.x, 301, 6, 1.4, .6); g.save(); g.translate(e.x, e.y - 4); g.rotate(e.r * Math.PI / 180); const f = g.createRadialGradient(-1, -1.4, .4, 0, 0, 6); f.addColorStop(0, '#fffaf0'); f.addColorStop(.7, '#f0dcc0'); f.addColorStop(1, '#b08a68'); g.fillStyle = f; g.beginPath(); g.ellipse(0, 0, 5.2, 4, 0, 0, 7); g.fill(); g.restore() })
    for (const [at, k] of [[G.clank, 1], [G.tries[0], .7], [G.tries[1], .8]] as const) { const d = t - at; if (d > 0 && d < .16) aboard(g, T.x, T.y, T.s, g => { for (let i = 0; i < 7; i++) { const a = (i / 7 + .04) * Math.PI * 2, r = 12 + d * 130; line(g, '#fff3c4', 1.6 * (1 - d / .16) * k, [22 + Math.cos(a) * r, SLIT + Math.sin(a) * r * .9], [22 + Math.cos(a) * (r + 9), SLIT + Math.sin(a) * (r + 9) * .9]) } }) }
    // the hen that got away, right past the camera
    if (t > G.flees && t < G.flees + 1.05) { const run = (t: number): ChiPose => { const k = (t - G.flees) / 1.05; return { x: lerp(LOW.door - 30, 1780, k), y: lerp(520, 1010, k ** 1.2) - Math.abs(Math.sin(k * 11)) * 80 * (1 - k * .4), s: lerp(1.6, 3.5, k), flip: true, wing: 56 + Math.sin(t * 44) * 44, far: 46 + Math.sin(t * 44 + .8) * 44, neck: [16, 6], head: -8, beak: .9, wide: 1.2, look: [.8, 0], lean: 10, feet: [[Math.sin(t * 30) * 34, -Math.max(0, Math.cos(t * 30)) * 22, 10], [-Math.sin(t * 30) * 34, -Math.max(0, -Math.cos(t * 30)) * 22, 10]] } }; inLight(g, run(t), { veil: ['#2a1208', .2], rim: ['#ffdca0', .8, 5] }, g => hen(g, 0, t, run)) }
    feathers(g, t, G.flees + .06, 2900, 420, 16, { spread: 460, up: 200, size: 2.1, colors: ['#f1ebdf', '#d3cab8', '#ffffff'], floor: 800, life: 2.9 })
  })
  rain(g, t, 0, { strength: .7, color: '#ffe3b4', pan: v.x }); rain(g, t, 1, { strength: .9, pan: v.x }); rain(g, t, 2, { strength: 1.2, pan: v.x }); vignette(g, .74); void seen; void snap
}
