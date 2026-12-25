// 7. The eyes. The street wakes up lamp by lamp. Then one shot, without a cut, at the glass of the cab: on it, the
// people who come; behind it, a fox who wakes up with his supper knocking, and an open door on the other side.
import { STAGE, chanceAt, clamp01, keys, lerp, ramp, smooth, type Ctx } from '../../timeline'
import { grown, stamp, unitOf } from '../../apart'
import type { Light } from '../../drawing'
import { acting, back, blinks, drop, shaken } from '../../cast/rig'
import { chi, type ChiPose } from '../../cast/chi'
import { ken, type KenPose } from '../../cast/ken'
import { crowdOf, dragging, eyesOf, person, shambling, type Act } from '../../cast/people'
import { bars, beam, camera, drips, glow, held, lay, rain, rect, shade, shots, through, vignette } from '../../stagecraft'
import { EXIT, POSTS, door, spot, tall, type Cabin } from '../cab'
import { EYES as E, LONG } from '../beats'
import { TAU, around, gun, inLight } from './common'

// ---------- who comes ----------
const WHO = [[4, -2.6, 40, 0], [15, -.9, 43, 0], [8, .8, 41, 0], [31, 2.4, 44, 0], [22, 3.4, 40, 0], [12, -3.1, 26, 1], [3, -1.1, 28, 1], [17, 1.1, 25, 1], [26, 3, 27, 1], [5, -3, 16.4, 2], [9, -.5, 17.4, 2], [20, 1.9, 15.8, 2], [6, -2.1, 8.6, 3], [14, .35, 9.4, 3], [2, 2.5, 8.2, 3]] as const
const POSES = 15
/** A lamp that comes back: it hesitates, then stays. */
const lampAt = (t: number, i: number) => { const d = t - E.lamps[i]; return d < 0 ? 0 : d < .06 ? 1 : d < .12 ? .15 : d < .18 ? .9 : d < .22 ? .4 : 1 }
/** The street behind the trailer; `nearer`: how many meters they have walked. */
function behind(g: Ctx, t: number, art: Cabin, nearer: (z: number) => number) {
  lay(g, art.vista); const on = POSTS.map((_, i) => lampAt(t, i))
  for (const [i, { x, z }] of POSTS.entries()) {
    if (!on[i]) continue
    const [lx, ly] = spot(x - Math.sign(x) * 1.1, 4.6, z), [gx, gy] = spot(x - Math.sign(x) * 1.1, 0, z), r = 5200 / z
    beam(g, lx, ly, 90, gy - ly + 10, r * .14, r * .9, '#ffd890', .5 * on[i]); glow(g, gx, gy, r * .95, '#ffc870', .5 * on[i], .2); glow(g, lx, ly, r * .5, '#fff0c0', .95 * on[i])
    g.save(); g.translate(gx, gy); g.scale(.1, 1); glow(g, 0, r * .4, r * .9, '#ffd890', .4 * on[i]); g.restore()
  }
  for (const [i, [look, x, z0, lamp]] of WHO.entries()) {
    if (!on[lamp]) continue
    // (far away and dragging their feet, each of them takes a new pose `POSES` times a second, one after another)
    const step = Math.floor(t * POSES + i / WHO.length), then = Math.max(0, (step - i / WHO.length) / POSES), who = crowdOf(look), walks = nearer(z0) > 0
    const z = Math.max(4.1, z0 - nearer(z0)), [px, py] = spot(x + Math.sin(t * 1.1 + i) * .08, 0, z), s = tall(z), pose = walks ? dragging(then * .8 + i * .37) : shambling(then + i), act = (): Act => ({ x: 0, y: 0, flip: i % 2 > 0, pose })
    g.save(); g.globalAlpha = on[lamp]; shade(g, px, py, 60 * s, 9 * s, .7); g.translate(px, py); g.scale(s, s)
    stamp(g, `street ${i}`, step * 2 + Number(walks), around(act()), g => inLight(g, act(), { veil: ['#0a1130', .72 - .1 * (z < 12 ? 1 : 0)], key: ['#ffcf86', .34, -90], rim: ['#ffe0a8', .95, Math.max(1, 4.4 * s)] }, g => person(g, who, t, act, undefined, { hat: who.legs.type !== 'bare' && (lamp === 3 || i % 2 === 0) ? 3 - i % 5 : undefined })))
    for (const [ex, ey] of eyesOf(who, act())) glow(g, ex, ey, 24, '#fff29a', .8); g.restore()
  }
}

// ---------- the gate ----------
function gate(g: Ctx, t: number, art: Cabin) {
  const hit = shaken(t, E.gate[0], 14, 9) + shaken(t, E.gate[1], 14, 9), v = held(shots(t, [[0, { x: 800, y: 450, zoom: 1.04 }], [2.6, { x: 800, y: 440, zoom: 1.14 }, 2.6]]), t, 1.6, E.lamps.reduce((s, at) => s + (t > at ? 3 * Math.exp(-(t - at) * 12) : 0), 0) + Math.abs(hit) * 3)
  camera(g, v, g => behind(g, t, art, () => 0))
  rain(g, t, 0); rain(g, t, 1)
  const lamp = E.lamps.reduce((s, _, i) => s + lampAt(t, i) * [.12, .16, .24, .48][i], 0)
  camera(g, { ...v, zoom: v.zoom * 1.05 }, g => {
    // the gate's boards and its bolt, that is on the outside
    const y = 676 + hit * 9; for (const [dy, h] of [[0, 92], [168, 150]]) { const f = g.createLinearGradient(0, y + dy, 0, y + dy + h); f.addColorStop(0, '#2c6a38'); f.addColorStop(1, '#0d2a14'); g.fillStyle = f; g.fillRect(-80, y + dy, 1760, h); rect(g, '#ffdca0', -80, y + dy, 1760, 5 * lamp + 1) }
    for (const x of [150, 760, 1370]) { rect(g, '#1a4a26', x, y - 14, 84, 400, 5); g.globalAlpha = lamp; rect(g, '#ffdca0', x, y - 14, 5, 400); g.globalAlpha = 1 }
    rect(g, '#4a5162', 690, y + 22, 250, 34, 8); rect(g, '#aeb8cc', 694, y + 24, 242, 7, 4); rect(g, '#2a3040', 722, y + 10, 34, 58, 6); rect(g, '#2a3040', 862, y + 10, 34, 58, 6); rect(g, '#79839a', 806 + hit * 14, y - 6, 20, 44, 8)
    drips(g, t, [[90, y + 94], [410, y + 94], [640, y + 94], [1010, y + 94], [1280, y + 94]], 70, { every: .7 })
    const me = (t: number): ChiPose => { const s = 3.1, at = { y: 1190, s, flip: true, hold: 'pistol' as const }; return acting<ChiPose>(t, [
      [0, { ...at, x: 1390, neck: [0, 0], lean: 6 }], [E.gate[0], { ...at, x: 1210, neck: [-14, 20], head: -8, lean: 16, brow: .8, lid: .2 }, .3, drop], [.44, { ...at, x: 1250, neck: [4, 0], lean: 2, brow: .6 }, .12], [E.gate[1], { ...at, x: 1206, neck: [-14, 22], head: -8, lean: 18, brow: 1, lid: .3 }, .1, drop], [.74, { ...at, x: 1250, neck: [6, 4], lean: 0, head: 4 }, .16], [.92, { ...at, x: 1250, neck: [10, 20], head: 20, look: [.6, .8] }, .16],
      [E.lamps[1] + .16, { ...at, x: 1254, neck: [6, -8], head: -6, wide: .7 }, .14], [E.lamps[2] + .02, { ...at, x: 1254, neck: [6, -8], head: -6, wide: .7 }], [E.lamps[2] + .16, { ...at, x: 1276, neck: [-6, -12], head: -4, wide: 1, puff: .6 }, .12], [E.lamps[3] + .02, { ...at, x: 1276, neck: [-6, -12], head: -4, wide: 1, puff: .6 }], [E.lamps[3] + .14, { ...at, x: 1310, neck: [-22, 2], head: -10, wide: 1.3, puff: 1.2, wing: 30, far: 24 }, .1], [2.36, { ...at, x: 1316, neck: [-20, 4], head: -8, wide: 1.3, puff: 1.2, wing: 18, far: 14 }], [2.8, { ...at, x: 1900, neck: [-20, 4], lean: -8, wide: 1.2, wing: 40, far: 30 }, .42, drop]]) }
    const light: Light = { veil: ['#0a1130', .62 - .26 * lamp], key: ['#ffcf86', .45 * lamp, 205], rim: ['#ffe2ae', .25 + .75 * lamp, 5] }; inLight(g, me(t), light, g => chi(g, t, me, undefined, { close: true }))
  })
  rain(g, t, 2, { strength: 1.3 }); vignette(g, .8)
}

// ---------- the glass ----------
const PANE = { l: 40, r: 1560, t: 40, b: 850 }
let mist: Ctx | null = null
type Breath = readonly [at: number, x: number, y: number, r: number]
const BREATHS: Breath[] = [...Array.from({ length: 11 }, (_, i): Breath => [5.5 + i * .4, 650 - (i % 3) * 7 - Math.max(0, 40 - i * 14), 520 + (i % 2) * 10, 84 + (i % 4) * 9]), ...[5.6, 6.3, 6.95].map((at, i): Breath => [at, 872 - i * 6, 524 + i * 8, 150 + i * 22]), ...[7.95, 8.4, 9.5, 9.9, 10.3].map((at): Breath => [at, 652, 520, 80]), ...[11.05, 11.6].map((at): Breath => [at, 872, 516, 110])]
/** The paw's way over the glass, twice. */
const wipe = (t: number) => { const one = clamp01((t - E.wipes[0]) / .28), two = clamp01((t - E.wipes[1]) / .26); return two > 0 ? { x: lerp(1010, 800, smooth(two)), y: lerp(560, 600, two) - Math.sin(two * Math.PI) * 20 } : { x: lerp(800, 1010, smooth(one)), y: lerp(440, 500, one) - Math.sin(one * Math.PI) * 40 } }
/** A breath on the glass: seven soft rounds, painted once (`CLOUD`: how far they go, in breaths' radii). */
const clouds = new Map<Breath, HTMLCanvasElement>(), CLOUD = 1.46
function cloud(breath: Breath, strength: number) {
  let c = clouds.get(breath)
  if (c) return c
  const [at] = breath, size = 192, k = size / 2 / CLOUD; clouds.set(breath, c = document.createElement('canvas')); c.width = c.height = size
  const g = c.getContext('2d')!; g.translate(size / 2, size / 2)
  for (let j = 0; j < 7; j++) {
    const u = j ? (j / 6 + chanceAt(at * 7 + j) * .12) * TAU : 0, far = j ? .42 + chanceAt(at * 3 + j) * .24 : 0, r = k * (j ? .44 + chanceAt(at + j * 5) * .34 : .84), x = Math.cos(u) * far * k, y = Math.sin(u) * far * .9 * k, f = g.createRadialGradient(x, y, 0, x, y, r)
    f.addColorStop(0, `rgba(218,232,248,${strength})`); f.addColorStop(.5, `rgba(214,230,246,${strength * .8})`); f.addColorStop(1, 'rgba(214,230,246,0)'); g.fillStyle = f; g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  return c
}
/** Everyone's breath on the glass, and what the paw took off. */
function fog(g: Ctx, t: number) {
  if (t < BREATHS[0][0]) return
  if (!mist) { mist = document.createElement('canvas').getContext('2d')!; mist.canvas.width = 800; mist.canvas.height = 450; mist.lineCap = mist.lineJoin = 'round' }
  const m = mist, put = (from: number, to: number) => {
    for (const breath of BREATHS) {
      const [at, x, y, r] = breath, d = t - at, hers = x < 760, size = r * (.62 + .5 * (1 - Math.exp(-d * 5))) * CLOUD
      if (d < 0 || at < from || at >= to) continue
      m.globalAlpha = (Math.min(1, d / .22) * Math.exp(-d / (hers ? 1.1 : 2.8))) ** .85; m.drawImage(cloud(breath, hers ? .13 : .17), x - size, y - size, size * 2, size * 2)
    }
    m.globalAlpha = 1
  }
  m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, 800, 450); m.setTransform(.5, 0, 0, .5, 0, 0); put(0, E.wipes[0] + .1)
  if (t > E.wipes[0]) {
    // (the wool of the paw leaves no clean edge)
    m.globalCompositeOperation = 'destination-out'; m.beginPath(); for (let u = E.wipes[0]; u <= Math.min(t, E.wipes[1] + .26); u += .02) { const p = wipe(u); m.lineTo(p.x, p.y) }
    for (const [wide, much] of [[100, .22], [94, .3], [88, .36], [82, .44], [76, .5]] as const) { m.globalAlpha = much; m.lineWidth = wide; m.stroke() }
    m.globalAlpha = 1; m.globalCompositeOperation = 'source-over'
  }
  put(E.wipes[0] + .1, 99); grown(g, m.canvas, 800, 450, STAGE.w * unitOf(g), (big, w, h) => g.drawImage(big, 0, 0, w, h, 0, 0, STAGE.w, STAGE.h))
}
/** Rain on the glass: drops that stay, and some that run. */
function drops(g: Ctx, t: number, light: number) {
  for (let i = 0; i < 90; i++) { const x = PANE.l + chanceAt(i * 3.1) * 1520, y = PANE.t + chanceAt(i * 7.7) * 800, r = 1.6 + chanceAt(i * 1.3) * 3.6; g.globalAlpha = .34; g.fillStyle = '#060a18'; g.beginPath(); g.ellipse(x, y + .8, r, r * 1.2, 0, 0, 7); g.fill(); g.globalAlpha = .4 + .4 * light; g.fillStyle = '#ffe6b8'; g.beginPath(); g.arc(x - r * .3, y - r * .4, r * .38, 0, 7); g.fill() }
  for (let i = 0; i < 15; i++) { const long = 1.6 + chanceAt(i * 4) * 2.4, k = (t / long + chanceAt(i * 9)) % 1, x = PANE.l + chanceAt(i * 5.9 + Math.floor(t / long + chanceAt(i * 9))) * 1520, y = PANE.t + (k * k * .7 + k * .3) * 860, w = Math.sin(y * .03 + i) * 7; g.globalAlpha = .22; g.strokeStyle = '#dbe8ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + Math.sin((y - 120) * .03 + i) * 7, y - 120); g.quadraticCurveTo(x + Math.sin((y - 60) * .03 + i) * 7, y - 60, x + w, y); g.stroke(); g.globalAlpha = .7; g.fillStyle = '#e8f1ff'; g.beginPath(); g.ellipse(x + w, y, 4, 6, 0, 0, 7); g.fill() }
  g.globalAlpha = 1
}
/** Where the hand rests, in Ken's own units (lib/chicken/look-art.ts). */
const PAW = [25.9, -93.4] as const
const FOX = { x: 1010, y: 1100, s: 3.9 } as const, HEN = { x: 262, y: 1290, s: 4.2 } as const
const fox = (t: number): KenPose => {
  const s = FOX.s, L = { s, flip: true } as const, R = { s, flip: false } as const, turning = (at: number) => { const k = (t - at) / .2; return k > 0 && k < 1 ? Math.max(.12, Math.abs(1 - 2 * k)) : 1 }
  const seesRoad = t > E.road + .1 && t < E.back + .1, leaves = t > E.goes + .1, side = seesRoad || leaves ? R : L, up = FOX.y
  const list: [number, Omit<KenPose, 's' | 'flip'>, number?, ((k: number) => number)?][] = [
    [0, { x: 1040, y: 1640, lid: 1, ears: .1, smile: .3 }], [E.rises, { x: 1040, y: 1640, lid: 1, smile: .3 }], [E.yawns - .05, { x: 1024, y: up + 6, lid: 1, head: 6, smile: .2, ears: .3 }, .42, back],
    [E.yawns + .2, { x: 1010, y: up - 6, lid: 1, head: -16, open: 1, smile: .1, ears: .55, brow: -.5 }, .22], [E.yawns + .5, { x: 1006, y: up - 6, lid: 1, head: -18, open: 1, smile: .1, ears: .6, brow: -.5 }], [E.sees - .12, { x: 1010, y: up, lid: 1, head: 2, smile: .6, ears: 0 }, .18],
    [E.sees + .05, { x: 1010, y: up, lid: .3, head: 0, smile: .5, look: [.6, 0], wide: .2 }, .12], [E.sees + .3, { x: 1010, y: up, lid: .3, look: [.6, 0], wide: .2 }], [E.sees + .42, { x: 998, y: up - 4, lid: .1, hunt: 1, wide: .5, look: [.72, 0], brow: .5, smile: .4, head: 3 }, .1], [5.72, { x: 998, y: up - 4, lid: .2, hunt: 1, wide: .4, look: [.78, .1], brow: .6, smile: .6, head: 3 }], [5.9, { x: 994, y: up, lid: .3, hunt: 1, wide: .3, look: [.8, .85], brow: .4, smile: .7, head: 8 }, .16],
    [6.3, { x: 994, y: up, lid: .34, hunt: 1, wide: .3, look: [.8, .85], brow: .4, smile: .9, head: 8 }], [6.5, { x: 984, y: up - 2, lid: .24, hunt: 1, wide: .35, look: [.72, 0], brow: .8, smile: .8, head: 4 }, .16], [E.wipes[0] - .1, { x: 976, y: up, lid: .3, hunt: 1, wide: .35, look: [.72, 0], brow: .8, smile: .8, head: 6 }, .6], [E.wipes[1] + .2, { x: 992, y: up - 6, lid: .1, hunt: .7, wide: .4, look: [.7, -.2], smile: .4 }, .2],
    [E.crowd + .1, { x: 1024, y: up - 26, lid: 0, wide: 1, hunt: 0, look: [.95, -.28], ears: 1, brow: -.7, lift: .7, smile: 0, head: -5 }, .12, back], [8.35, { x: 1024, y: up - 22, wide: 1, look: [.95, -.2], ears: .9, brow: -.8, lift: .7, smile: 0, head: -4 }], [8.5, { x: 1026, y: up - 20, wide: .8, look: [-.7, 0], ears: .5, brow: -.4, lift: .4, smile: 0 }, .12],
    [8.95, { x: 1160, y: up - 10, wide: .3, look: [.6, -.2], ears: 0, smile: .4, head: -4, lean: 6 }, .36], [9.35, { x: 1186, y: up - 14, lid: .12, wide: .2, look: [.6, -.3], ears: 0, smile: .8, head: -8, lean: 8, sniff: 1 }, .3], [9.8, { x: 1194, y: up - 12, lid: .5, wide: 0, look: [.5, -.2], smile: .8, head: -8, lean: 8, ears: .1 }, .3], [E.back - .02, { x: 1190, y: up - 8, lid: .1, wide: .3, look: [.2, 0], smile: .3, head: 0, lean: 4, ears: .3, ear: -34 }, .16],
    [E.back + .2, { x: 1168, y: up - 4, lid: .1, wide: .35, look: [.8, .4], brow: -.9, lift: .3, ears: .75, smile: .1, head: 2 }, .18], [10.36, { x: 1164, y: up + 12, lid: 1, brow: -.9, ears: .9, smile: .2, head: 10, squat: .1 }, .14], [E.slam - .06, { x: 1160, y: up + 10, lid: .3, brow: .4, ears: .4, smile: .3, head: 4, lean: 6 }, .12], [E.slam + .06, { x: 1120, y: up - 8, lid: .1, brow: .5, ears: 0, smile: .4, lean: 12, look: [.7, 0] }, .1],
    [E.paw, { x: 950, y: up, lid: .2, brow: -.3, ears: .1, smile: .5, look: [.75, .3], head: 3 }, .28], [E.nods - .16, { x: 946, y: up, lid: .24, brow: -.2, smile: .6, look: [.75, -.05], head: 0 }, .3], [E.nods, { x: 946, y: up + 8, lid: .5, smile: 1, head: 13, look: [.75, 0] }, .14], [E.nods + .2, { x: 946, y: up, lid: .3, smile: 1, head: -3, look: [.75, -.1], brow: .3 }, .18], [E.goes, { x: 960, y: up, lid: .3, smile: 1, look: [-.8, .3], brow: .4 }, .1], [E.goes + .5, { x: 1420, y: up + 330, lean: 18, brow: .6, smile: .6 }, .4, drop],
  ]
  const p = acting(t, list), twitch = (at: number) => shaken(t, at, 12, 9) * 26
  // the hand on the glass: wiping, and then where her wing is
  const onGlass = t > E.wipes[0] - .16 && t < E.wipes[1] + .46 ? wipe(Math.max(E.wipes[0], t)) : t > E.paw - .2 && t < E.goes ? { x: 716, y: 628 } : null, k = onGlass ? (t < E.wipes[1] + .46 ? smooth((t - E.wipes[0] + .16) / .14) * smooth((E.wipes[1] + .46 - t) / .16) : smooth((t - E.paw + .2) / .18) * smooth((E.goes - t) / .1)) : 0
  const hand = onGlass ? [(p.x - onGlass.x) / s - PAW[0], (onGlass.y - p.y) / s - PAW[1]] as const : [0, 0] as const
  return { ...p, ...side, sx: turning(E.road) * turning(E.back) * turning(E.goes), lid: Math.max(p.lid ?? 0, blinks(t, [5.0, 9.0, 10.95])), tongue: t > E.licks && t < E.licks + .5 ? Math.sin((t - E.licks) / .5 * Math.PI) : 0, ear: (p.ear ?? 0) + twitch(E.steel[0]) + twitch(E.steel[1]) + twitch(E.taps[0]) + twitch(E.taps[2]), near: [hand[0] * k, hand[1] * k], tail: t > 10.4 && t < E.slam + .3 ? keys(t, [[10.4, 0], [10.52, 46], [E.slam, -30], [E.slam + .3, 0]]) : 0 }
}
const chick = (t: number): ChiPose => {
  const { x, y, s } = HEN, at = { x, y, s }, tap = (k: number): ChiPose => ({ ...at, x: x + 16, neck: [k, 1], head: 2, look: [.6, 0] })
  const p = acting<ChiPose>(t, [
    [E.glass, { ...at, x: -420, neck: [-10, 0], lean: 6 }], [E.steel[0] - .1, { ...at, neck: [-6, 0], look: [.7, .1] }, .24, back], [E.steel[0], { ...at, neck: [6, 0], look: [.7, .1] }, .07, drop], [E.steel[0] + .1, { ...at, neck: [-6, -1], look: [.7, .1] }, .1], [E.steel[1], { ...at, neck: [6, 0], look: [.7, .1] }, .07, drop], [E.steel[1] + .1, { ...at, neck: [-4, -2], look: [.9, .5], lid: .1 }, .1], [E.lets, { ...at, neck: [-4, -2], look: [.9, .6], lid: .15, tilt: 14 }, .1], [E.lets + .12, { ...at, neck: [-3, -4], head: -6, look: [.7, 0] }, .1],
    [E.taps[0] - .06, tap(2), .14], [E.taps[0], tap(17), .05, drop], [E.taps[0] + .07, tap(4), .06], [E.taps[1], tap(17), .05, drop], [E.taps[1] + .07, tap(4), .06], [E.taps[2], tap(18), .05, drop], [E.taps[2] + .1, tap(-2), .1],
    [E.yawns + .06, { ...at, neck: [-2, -4], look: [.8, -.1], wide: .3 }, .2], [E.yawns + .2, { ...at, x: x - 40, neck: [-24, 0], head: -10, look: [.7, 0], wide: 1.3, puff: 1 }, .1], [E.sees + .2, { ...at, x: x - 34, neck: [-20, 4], head: -4, look: [.7, 0], wide: 1.1, puff: .8 }], [E.sees + .5, { ...at, x: x - 40, neck: [-26, 6], head: -4, look: [.75, 0], wide: 1.4, puff: 1.2 }, .1],
    [6.02, { ...at, x: x - 40, neck: [-26, 6], head: -4, look: [.8, .3], wide: 1.3, puff: 1.2 }], [6.12, { ...at, x: x - 40, neck: [-26, 14], head: 2, look: [.8, .2], wide: 1.2, puff: 1 }, .1], [6.3, { ...at, x: x - 40, neck: [-26, 3], head: -4, look: [.75, 0], wide: 1.2, puff: 1 }, .16], [6.9, { ...at, x: x + 12, neck: [-2, 3], head: 2, look: [.7, 0], wide: .9, puff: .4 }, .6],
    [E.crowd + .24, { ...at, x: x + 10, neck: [-4, 2], look: [.7, -.1], wide: .8 }], [E.crowd + .36, { ...at, x: x + 4, neck: [-12, -2], head: -3, look: [-.9, -.1], wide: 1.1 }, .08], [8.45, { ...at, x: x + 4, neck: [-12, -2], head: -3, look: [-.9, -.1], wide: 1.1 }], [8.7, { ...at, x: x + 10, neck: [-4, -2], look: [.8, 0], wide: .8, brow: -.6 }, .16],
    [E.wing, { ...at, x: x + 24, neck: [2, 2], look: [.85, 0], wide: .6, brow: -1, far: 152 }, .32, back], [9.9, { ...at, x: x + 24, neck: [0, 10], head: 8, look: [.7, .4], lid: .34, brow: -1, far: 150 }, .4], [E.slam, { ...at, x: x + 24, neck: [0, 10], head: 8, look: [.7, .4], lid: .34, brow: -1, far: 150 }], [E.slam + .1, { ...at, x: x + 18, neck: [-8, -4], head: -4, look: [.8, 0], wide: 1.1, puff: .7, far: 148 }, .08], [E.paw + .1, { ...at, x: x + 26, neck: [2, 4], head: 6, look: [.85, .4], wide: .4, brow: -.5, far: 154 }, .24],
    [E.nods + .1, { ...at, x: x + 28, neck: [4, 0], look: [.85, 0], brow: -.2, wide: .4, far: 154 }, .3], [E.nods + .26, { ...at, x: x + 28, neck: [4, 10], head: 14, look: [.85, 0], lid: .3, far: 154 }, .12], [E.nods + .44, { ...at, x: x + 26, neck: [2, -2], head: -4, look: [.85, 0], brow: .5, far: 150 }, .16], [E.goes + .2, { ...at, x: x + 20, neck: [0, 0], look: [.6, 0], brow: .4, far: 16 }, .24], [12.3, { ...at, x: x + 10, neck: [-4, -4], look: [-.9, -.1], wide: 1.1, puff: .8 }, .1],
  ])
  const hush = t > 5.4 && t < 9 ? Math.sin(t * 15) * .5 : 0
  return { ...p, neck: [(p.neck?.[0] ?? 0) + hush, (p.neck?.[1] ?? 0) + hush * .4], hold: t < E.lets ? 'pistol' : '', beak: Math.max(p.beak ?? 0, t > E.yawns + .1 && t < 7.2 ? .3 + .08 * Math.sin(t * 15) : 0), lid: Math.max(p.lid ?? 0, blinks(t, [3.78, 8.62, E.slam, 11.3])) }
}
function glass(g: Ctx, t: number, art: Cabin) {
  const v = held(shots(t, [[E.glass, { x: 800, y: 450, zoom: 1.03 }], [E.crowd - .3, { x: 806, y: 462, zoom: 1.24 }, 4.4], [E.crowd + .3, { x: 806, y: 462, zoom: 1.24 }], [9.2, { x: 860, y: 456, zoom: 1.16 }, .9], [E.slam, { x: 860, y: 456, zoom: 1.16 }], [LONG.eyes, { x: 800, y: 470, zoom: 1.34 }, 2]]), t, 1.2, 8 * Math.exp(-Math.max(0, t - E.slam) * 10) * (t > E.slam ? 1 : 0))
  // what is in focus: the people on the glass, the two, the people again, the free road, the two
  const people = keys(t, [[E.glass, 1], [3.9, 1], [4.7, .16], [E.wipes[1] + .1, .16], [E.crowd + .1, .9], [8.5, .7], [8.9, .1], [E.goes, .12], [E.goes + .35, 1]]), beyond = keys(t, [[8.4, .12], [8.95, 1], [9.7, 1], [E.back + .2, .2]])
  const shut = t < 10.44 ? .04 + Math.sin(t * 1.4) * .03 : clamp01(drop((t - 10.44) / (E.slam - 10.44))) - Math.abs(shaken(t, E.slam, 6, 9)) * .05, wake = ramp(t, E.rises - .2, E.sees), moon = 1 - .8 * clamp01(shut * 1.1)
  const near = (z: number) => (t - 2.05) * (z < 12 ? .52 : z < 20 ? .9 : 1.3)
  camera(g, v, g => {
    // inside
    lay(g, art.free); if (beyond < .97) through(g, .06 + .5 * beyond ** 2, g => lay(g, art.free), 1 - smooth((beyond - .55) / .42), undefined, art.free.box)
    door(g, shut); lay(g, art.cabin); g.save(); g.globalAlpha = .55 * (1 - .4 * wake); rect(g, '#05070f', -60, -60, EXIT.l + 40, 1020); g.restore()
    glow(g, EXIT.l + 190, 420, 620, '#9fd4ff', .3 * moon); glow(g, 1110, 850, 380, '#ff5a3a', .32)
    // the hen that hangs from the roof
    const swing = Math.sin(t * 2.1) * 5 + shaken(t, E.slam, 1.6, 1.4) * 34 + shaken(t, E.taps[0], 2, 3) * 5; g.save(); g.translate(1092, 90); g.rotate(swing * Math.PI / 180); g.strokeStyle = '#8f8a7a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 104); g.stroke(); g.fillStyle = '#c79a2a'; g.beginPath(); g.arc(0, 130, 28, 0, 7); g.fill(); g.fillStyle = '#7a1f16'; g.beginPath(); g.ellipse(-2, 134, 14, 11, 0, 0, 7); g.arc(9, 120, 7, 0, 7); g.fill(); g.restore()
    const cold = t > E.slam ? 0 : 1; inLight(g, fox(t), { veil: ['#0c1226', .54 - .26 * wake], key: t > E.slam ? ['#ffcf9a', .3, 180] : ['#9fd0ff', .3 * moon, -10], rim: [cold ? '#bfe2ff' : '#ffd9a8', .8, 5] }, g => ken(g, t, fox, undefined, { close: true }), 165, 300)
    if (t > E.sees + .3 && t < E.crowd) { const p = fox(t); glow(g, p.x - 22, p.y - 168 * FOX.s, 150, '#ffb840', .22) }
  })
  // on the glass: the street behind her back
  camera(g, v, g => {
    const strong = lerp(.2, .62, people ** 1.4) * keys(t, [[E.glass, 1.15], [4.4, 1], [7, .8], [E.goes, .8], [E.goes + .4, 1.3]])
    through(g, Math.max(.05, people * .5), g => { g.save(); g.translate(1600, 0); g.scale(-1, 1); behind(g, t, art, near); g.restore() }, strong, 'screen')
    fog(g, t); drops(g, t, .5 + .5 * people)
    g.save(); g.globalAlpha = .06; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(980, -60); g.lineTo(1180, -60); g.lineTo(700, 960); g.lineTo(500, 960); g.fill(); g.beginPath(); g.moveTo(1240, -60); g.lineTo(1280, -60); g.lineTo(800, 960); g.lineTo(760, 960); g.fill(); g.restore()
    // the marks of the beak
    for (const at of [...E.steel, ...E.taps]) { const d = t - at, steel = at < E.lets; if (d > 0 && d < .3) { g.save(); g.globalAlpha = (1 - d / .3) * .8; g.strokeStyle = steel ? '#ffffff' : '#ffe9c0'; g.lineWidth = 3; g.beginPath(); g.arc(steel ? 846 : 664, steel ? 520 : 498, 10 + d * 130, 0, 7); g.stroke(); g.restore() } }
    if (t > E.lets) { const d = t - E.lets; if (d < .6) { g.save(); g.translate(610 + d * 40, 510 + d * d * 2400); g.rotate(.1 + d * 5); g.scale(5.1, 5.1); gun(g); g.restore() } }
    const far = .3 + .3 * people; inLight(g, chick(t), { veil: ['#0a1232', .34], key: ['#ffcf8a', .34 * far + .16, 190], rim: ['#ffe2ae', .9, 6] }, g => chi(g, t, chick, undefined, { close: true }), 135, 290)
  })
  rain(g, t, 1, { strength: .7 }); rain(g, t, 2, { strength: 1.4 }); vignette(g, .78)
}
export function eyes(g: Ctx, t: number, { cab }: { cab: Cabin }) { if (t < E.glass) gate(g, t, cab); else glass(g, t, cab); bars(g) }
