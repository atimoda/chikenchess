// 4. The city through the slats of the trailer: lit and empty at first, then the backs of people in evening dress who do
// not mind the rain, and one who conducts nobody. The owner whistles and sees nothing.
import { chanceAt, clamp01, lerp, ramp, smooth, type Ctx } from '../../timeline'
import { shape, type Light } from '../../drawing'
import { acting, blinks } from '../../cast/rig'
import { chi, type ChiPose } from '../../cast/chi'
import { between, crowdOf, eyesOf, maestro, person, posing, shambling, sitting, upright, type Act } from '../../cast/people'
import { bars, beam, camera, down, drips, glow, held, lay, mirror, rain, rect, seen, shade, sheet, splashes, veil, vignette, type Sheet, type View } from '../../stagecraft'
import { STRIP, type City } from '../city'
import { ROAD as R } from '../beats'
import { hen, inCab, inLight } from './common'

export const LAMPS = 620
/** The street as it goes by, `x` being what is in the middle of the camera; `people` is painted on the pavement. */
export function street(g: Ctx, t: number, v: View, art: City, { tramAt, pillars = [430, 2480, 3900], operaAt, dark = 0, posts, people }: { tramAt?: number; pillars?: readonly number[]; operaAt?: number; dark?: number | ((n: number) => number); /** which lamps are standing */ posts?: (n: number) => boolean; people?: (g: Ctx) => void } = {}) {
  camera(g, v, g => { g.fillStyle = down(g, -1100, 40, '#070d20', '#15224a', '#33406e', '#5a4c72'); g.fillRect(v.x - 1600, -1200, 3200, 1400) }, 1)
  const half = 820 / v.zoom, seenFrom = v.x - half, seenTo = v.x + half
  if (operaAt !== undefined) camera(g, { ...v, x: 0 }, g => { g.translate(operaAt - v.x * .12, 0); g.scale(.62, .62); lay(g, art.opera) })
  camera(g, { ...v, x: 0 }, g => { const off = -((v.x * .45) % 3380); for (const k of [0, 1]) lay(g, art.far, off - 1400 + k * 3380, 12) })
  camera(g, v, g => {
    for (let n = Math.floor(seenFrom / STRIP); n * STRIP < seenTo; n++) lay(g, art.strip, n * STRIP)
    for (let n = Math.floor(seenFrom / 1199); n * 1199 < seenTo; n++) lay(g, art.ground, n * 1199)
  })
  mirror(g, t, seen(v, 0, 74)[1], 260 * v.zoom, { alpha: .5, wave: 8, squeeze: 1.7 })
  camera(g, v, g => {
    for (const x of pillars) if (x > seenFrom - 100 && x < seenTo + 100) lay(g, art.pillar, x, 42)
    for (let n = Math.floor(seenFrom / LAMPS) - 1; n * LAMPS < seenTo + 200; n++) { if (posts && !posts(n)) continue; const x = n * LAMPS + 240, on = 1 - (typeof dark === 'number' ? dark : dark(n)); lay(g, on > .02 ? art.lamp : art.lampOff, x, 56); beam(g, x + 77, -404, 90, 480, 60, 430, '#ffd890', .4 * on); glow(g, x + 77, -406, 200, '#ffd890', .62 * on); glow(g, x + 77, 60, 270, '#ffd890', .3 * on, .2) }
    people?.(g)
    if (tramAt !== undefined && tramAt < seenTo && tramAt + 960 > seenFrom) { shade(g, tramAt + 470, 150, 500, 18, .8); lay(g, art.tram, tramAt, 150); glow(g, tramAt + 470, 170, 520, '#ffd890', .3, .16) }
    splashes(g, t, [seenFrom, 8, seenTo - seenFrom, 260], 60, { size: .9, strength: .8 })
  })
}

// ---------- between the slats ----------
const railing = (g: Ctx, lit: boolean) => {
  const board = (y: number, h: number) => { g.fillStyle = down(g, y, y + h, lit ? '#3f8f4c' : '#123019', lit ? '#1d5a29' : '#0b2110', '#06130a'); g.fillRect(-60, y, 1720, h); rect(g, lit ? '#ffd9a0' : '#1f4a29', -60, y, 1720, lit ? 5 : 4); for (let i = 0; i < 9; i++) rect(g, 'rgba(0,0,0,.25)', chanceAt(i + y) * 1500, y + h * (.2 + chanceAt(i * 3 + y) * .6), 60 + chanceAt(i * 5) * 220, 3, 2) }
  board(-30, 126); board(436, 68); board(752, 200)
  for (const x of [66, 1424]) { rect(g, lit ? '#2a6a35' : '#0e2814', x, -30, 86, 1000); rect(g, lit ? '#ffd9a0' : '#1c4425', lit ? x + 80 : x, -30, 6, 1000) }
}
export type Slats = { dark: Sheet; lit: Sheet }
export const buildSlats = (k: number): Slats => ({ dark: sheet([-60, -30, 1720, 990], .7 * k, g => railing(g, false), 3.4), lit: sheet([-60, -30, 1720, 990], .7 * k, g => railing(g, true), 3.4) })
/** 0 to 1: how much of the street's lamps falls on the trailer when the camera is at `x`. */
const lampOn = (x: number) => { const k = (((x - 317) % LAMPS) + LAMPS) % LAMPS, d = Math.min(k, LAMPS - k); return Math.exp(-((d / 95) ** 2)) }

const FROM = { empty: 60, people: 2090, all: 3560 } as const, SPEED = 330
const pov = (x: number, t: number): View => ({ x, y: -150 + Math.sin(t * 9.4) * 2 + Math.sin(t * 23) * 1.2, zoom: 1.36, roll: Math.sin(t * 4.1) * .16 })
/** Chi in front of the camera, against the light: the comb, the neck, the beak that follows what goes by. */
function watching(g: Ctx, t: number, act: (t: number) => ChiPose, light: number) {
  g.save(); g.globalAlpha = 1; const at = act(t); inLight(g, at, { rim: ['#ffdca0', .25 + .75 * light, 5], key: ['#ffb860', .1 + .3 * light, 200] }, g => chi(g, t, act, shape('#0d1226'), { close: true })); g.restore()
}
function throughSlats(g: Ctx, t: number, x: number, art: { city: City; slats: Slats }, options: Parameters<typeof street>[4], me?: (t: number) => ChiPose) {
  const v = pov(x, t), bump = Math.sin(t * 9.4) * 5 + Math.sin(t * 23) * 2 + (Math.sin(t * 2.3) > .95 ? 6 : 0), light = lampOn(x) * (1 - (options?.dark as number | undefined ?? 0))
  street(g, t, v, art.city, options); rain(g, t, 0, { pan: x * 1.2, slant: -.34 }); rain(g, t, 1, { pan: x * 1.36, slant: -.42, strength: .9 })
  g.save(); g.translate(0, bump); lay(g, art.slats.dark); g.globalAlpha = .16 + .84 * light; lay(g, art.slats.lit); g.restore()
  drips(g, t, [200, 470, 700, 980, 1290].map(dx => [dx, 96 + bump] as const), 260, { every: .7, strength: .9 })
  if (me) watching(g, t, me, light)
}
/** Somebody of the city: with their `back` to the street they stand (1), and turning to it they are what they are (0). */
const standing = (seed: number, x: number, y: number, s: number, back: number, flip = false) => (t: number): Act => ({ x, y, s, flip, pose: between(upright(t + seed, { lean: 1 + chanceAt(seed) * 3, head: 4 + chanceAt(seed * 3) * 6 }), shambling(t + seed), smooth(1 - back)) })
const bystander = (g: Ctx, t: number, seed: number, x: number, y: number, back: number, { hat, s = 1.2, flip, light }: { hat?: number; s?: number; flip?: boolean; light?: Light } = {}) => {
  const act = standing(seed, x, y, s, back, flip)
  shade(g, x, y + 3, 62, 9, .6); inLight(g, act(t), light ?? { veil: ['#111a3c', .36], key: ['#ffcf86', .3, -90], rim: ['#ffdca6', .7, 2.8] }, g => person(g, crowdOf(seed), t, act, undefined, { back, hat: crowdOf(seed).legs.type === 'bare' ? undefined : hat }))
}

// ---------- what she sees ----------
function empty(g: Ctx, t: number, art: { city: City; slats: Slats }) {
  const x = FROM.empty + t * SPEED
  throughSlats(g, t, x, art, {
    tramAt: 760, operaAt: 300, people: g => {
      // an umbrella that somebody let go, turning on the pavement
      const ux = 640 - t * 46, spin = t * 1.6; g.save(); g.translate(ux, 44); g.rotate(Math.sin(spin) * .5 + .4); g.fillStyle = '#5a1f2c'; g.beginPath(); g.arc(0, -4, 60, Math.PI, 0); g.fill(); g.fillStyle = '#7c2e3e'; g.beginPath(); g.moveTo(-20, -4); g.quadraticCurveTo(-14, -50, 0, -64); g.quadraticCurveTo(14, -50, 20, -4); g.fill(); g.strokeStyle = '#1a1420'; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, 34); g.quadraticCurveTo(0, 46, 12, 42); g.stroke(); g.restore()
    },
  }, t => acting<ChiPose>(t, [[0, { x: 1510, y: 1165, s: 3.3, flip: true, neck: [0, 6], head: 4 }], [1.2, { x: 1510, y: 1165, s: 3.3, flip: true, neck: [6, 0], head: -2 }, .5], [2.3, { x: 1500, y: 1165, s: 3.3, flip: true, neck: [16, 8], head: 9, tilt: 10 }, .5]]))
}
function people(g: Ctx, t: number, art: { city: City; slats: Slats }) {
  const u = t - R.cuts[2], x = FROM.people + u * SPEED, turn = smooth((t - R.turns) / .55), beat = t * 5.44
  throughSlats(g, t, x, art, {
    pillars: [2420, 3900], people: g => {
      bystander(g, t, 5, 2205, 30, 1, { hat: 3 }); bystander(g, t, 1, 2292, 34, 1)
      bystander(g, t, 11, 2560, 28, 1); bystander(g, t, 12, 2640, 38, 1, { hat: -2, flip: true }); bystander(g, t, 2, 2722, 30, 1, { flip: true })
      // the one who conducts: nearer, in the road, his back to us until he feels the tractor
      const conducting = (t: number): Act => ({ x: 2985, y: 66, s: 1.34, flip: false, pose: posing(t, [[R.turns - .1, upright(t, { lean: -3, head: -8 + Math.sin(beat) * 4, armF: { a: 122 + Math.sin(beat) * 26, b: -18 + Math.cos(beat) * 26 }, armB: { a: 104 - Math.sin(beat) * 16, b: -44 } })], [R.turns + .5, shambling(t, { lean: 5, head: 8 + Math.sin(t * 3) * 3, armF: { a: 96 + Math.sin(beat) * 8, b: 10 }, armB: { a: 70, b: 14 } }), .55]]) })
      shade(g, 2985, 70, 80, 12, .7); inLight(g, conducting(t), { veil: ['#111a3c', .3 - .16 * turn], key: ['#ffcf86', .3, -90], rim: ['#ffe2b0', .9, 3.2] }, g => person(g, maestro(), t, conducting, undefined, { back: 1 - turn, baton: 14 }))
      if (turn > .8) for (const [ex, ey] of eyesOf(maestro(), conducting(t))) glow(g, ex, ey, 34, '#ffe98a', .5 * turn)
    },
  }, t => acting<ChiPose>(t, [[R.cuts[2], { x: 1536, y: 1172, s: 3.3, flip: true, neck: [2, 0], head: -2 }], [5.6, { x: 1528, y: 1168, s: 3.3, flip: true, neck: [10, 2], head: 4 }, .5], [R.turns + .1, { x: 1520, y: 1166, s: 3.3, flip: true, neck: [16, 6], head: 12, tilt: 14 }, .5], [R.turns + .62, { x: 1560, y: 1172, s: 3.3, flip: true, neck: [-16, -8], head: -10, puff: 1 }, .12]]))
}
function all(g: Ctx, t: number, art: { city: City; slats: Slats }) {
  const u = t - R.cuts[5], x = FROM.all + u * 210, dark = [0, .07, .13].filter(d => t > R.out + d).length ** .7 / 3 ** .7, row = [[21, 3330, 28], [6, 3412, 40], [13, 3500, 30], [9, 3586, 44], [3, 3668, 30], [26, 3752, 42], [0, 3838, 28], [19, 3922, 40], [4, 4010, 30]] as const
  throughSlats(g, t, x, art, {
    pillars: [], dark, people: g => {
      for (const [i, [seed, px, py]] of row.entries()) { const at = R.all + i * .035, turn = smooth((t - at) / .22); bystander(g, t, seed, px, py, 1 - turn, { hat: i % 2 ? undefined : 3, s: 1.22, light: { veil: ['#0d1534', .42 + .24 * dark], key: ['#9fd08a', .16 * turn, -90], rim: ['#ffdca6', .7 * (1 - dark), 2.8] } }); if (turn > .6) for (const [ex, ey] of eyesOf(crowdOf(seed), standing(seed, px, py, 1.22, 1 - turn)(t))) glow(g, ex, ey, 26, '#fff08a', .5 * turn + .4 * dark) }
    },
  })
}
// ---------- who sees it ----------
/** Chi's face between the slats, from the street: the lamps and the signs go over it. */
function face(g: Ctx, t: number, scared: boolean) {
  const from = scared ? R.cuts[3] : R.cuts[1], u = t - from, bump = Math.sin(t * 9.4) * 4 + Math.sin(t * 23) * 2, pass = (k: number) => Math.exp(-((((u * 1.55 + k) % 1 - .5) / .16) ** 2))
  g.fillStyle = '#070b18'; g.fillRect(0, 0, 1600, 900)
  camera(g, held({ x: 800, y: 450, zoom: 1 + u * .045 }, t, 1.4), g => {
    const amber = pass(.1), cool = pass(.55), light: Light = { veil: ['#0f1838', .5 - .4 * amber], key: [cool > amber ? (scared ? '#58e0d4' : '#ff7aa0') : '#ffd08a', .55 * Math.max(amber, cool * .7), lerp(-150, -30, (u * 1.55 + .1) % 1)], rim: ['#ffe2b0', .35 + .5 * amber, 4] }
    // two of the others, in the dark behind
    const other = (x: number, s: number, i: number) => (t: number): ChiPose => ({ x, y: 1230 + Math.sin(t * 9.4 + i) * 5, s, flip: i > 0, head: Math.sin(t * 1.6 + i) * 6, neck: [0, scared ? 40 : 0], lid: scared ? 1 : blinks(t, [from + .5]), look: [.5, 0] })
    inLight(g, other(330, 4, 0)(t), { veil: ['#0a1026', .78] }, g => hen(g, 0, t, other(330, 4, 0))); inLight(g, other(1430, 3.8, 1)(t), { veil: ['#0a1026', .8] }, g => hen(g, 1, t, other(1430, 3.8, 1)))
    const me = (t: number): ChiPose => { const at = { x: 610, y: 1690 + bump, s: 6.2 }, u = t - from; return scared ? acting<ChiPose>(u, [[0, { ...at, neck: [4, 0], head: 2, look: [.8, 0], tilt: 8 }], [.16, { ...at, neck: [-7, -4], head: -5, look: [.62, .05], wide: 1.25, puff: 1, brow: -.6 }, .1], [.7, { ...at, neck: [-5, 0], head: -2, look: [.5, .1], wide: 1.3, puff: 1, brow: -.8 }, .3], [1.15, { ...at, neck: [-8, 17], head: 4, look: [.4, -.2], wide: 1.2, puff: 1, brow: -1 }, .3]]) : acting<ChiPose>(u, [[0, { ...at, neck: [0, 0], head: 0, look: [.2, .1] }], [.4, { ...at, neck: [2, 1], head: 3, look: [.85, .05] }, .2], [1.1, { ...at, neck: [5, 3], head: 10, look: [.7, .15], tilt: 16, lid: .06 }, .4]]) }
    const p = (t: number): ChiPose => { const q = me(t); return { ...q, lid: Math.max(q.lid ?? 0, scared ? 0 : blinks(t, [from + .28])), beak: scared ? clamp01((t - from - .12) * 6) * .32 : 0 } }
    inLight(g, p(t), light, g => chi(g, t, p, undefined, { close: true }), 200, 290)
    // the boards, near and wet
    const board = (y: number, h: number) => { g.fillStyle = down(g, y, y + h, '#2f7a3c', '#1f5a2b', '#0f3317'); g.fillRect(-60, y, 1720, h); rect(g, '#7fd08c', -60, y, 1720, 5); rect(g, '#081c0d', -60, y + h - 8, 1720, 8); for (let i = 0; i < 14; i++) rect(g, 'rgba(4,20,8,.28)', chanceAt(i + y) * 1560 - 40, y + h * (.15 + chanceAt(i * 3 + y) * .7), 40 + chanceAt(i * 5) * 240, 2.4, 1); for (let i = 0; i < 46; i++) { const dx = chanceAt(i * 7 + y) * 1640 - 20, dy = y + 12 + chanceAt(i * 9 + y) * (h - 26), r = 2 + chanceAt(i) * 4; g.fillStyle = 'rgba(214,240,226,.5)'; g.beginPath(); g.ellipse(dx, dy, r, r * 1.25, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(dx - r * .3, dy - r * .4, r * .3, 0, 7); g.fill() } }
    board(-40 + bump, 214); board(690 + bump, 260); for (const x of [-20, 1500]) { g.fillStyle = '#1a4f26'; g.fillRect(x, -60, 118, 1000); rect(g, '#4f9f5c', x + 4, -60, 6, 1000); g.fillStyle = '#9aa6b8'; for (const y of [60, 800]) { g.beginPath(); g.arc(x + 60, y + bump, 15, 0, 7); g.fill() } }
    drips(g, t, [130, 340, 520, 905, 1180, 1390].map(dx => [dx, 174 + bump] as const), 520, { every: .8, strength: 1.4 })
    // the light that sweeps the paint
    for (const [k, c, s] of [[.1, '#ffd08a', .42], [.55, scared ? '#58e0d4' : '#ff6a96', .26]] as const) { const at = (u * 1.55 + k) % 1; glow(g, lerp(1900, -300, at), 420, 620, c, s * pass(k) ** .3, 1.6) }
  })
  veil(g, '#0a1230', .16); rain(g, t, 1, { slant: -.34, strength: 1.1 }); rain(g, t, 2, { slant: -.4, strength: 1.4 }); vignette(g, .78)
}
/** The owner whistles with his eyes closed; behind him the heads go round, one after another. */
function whistling(g: Ctx, t: number, art: { city: City }) {
  const u = t - R.cuts[4], x = 3380 + u * 300, v = held({ x: 566 + u * 6, y: 120, zoom: 4.3 }, t, 1.3, 1.4)
  street(g, t, { x, y: -196, zoom: 1.9 }, art.city, { pillars: [], people: g => { for (const [i, [seed, px]] of ([[7, 3150], [16, 3270], [28, 3395], [5, 3520], [24, 3640], [10, 3770], [35, 3890], [18, 4010]] as const).entries()) bystander(g, t, seed, px, 34 + (i % 2) * 8, 1 - smooth((x - px + 210) / 90), { hat: i % 3 === 1 ? 4 : undefined, s: 1.18, light: { veil: ['#0d1534', .46], rim: ['#ffdca6', .6, 2.6] } }) } })
  veil(g, '#0a1230', .3)
  const driver = (t: number): Act => ({ x: 562 + Math.sin(t * 5.44) * 1, y: 197 + Math.sin(t * 40) * .4, s: .62, pose: sitting(t, { lean: Math.sin(t * 5.44) * 2.4, head: -7 + Math.sin(t * 5.44) * 5, armF: { a: 60, b: 28 }, armB: { a: 56, b: 34 } }), face: { mood: 'happy', talk: .45 + .2 * Math.sin(t * 11) } })
  inCab(g, t, v, { on: true, dial: false, lamp: true, started: 0, driver })
  // the tune
  for (let i = 0; i < 4; i++) { const k = (t * .62 + i / 4) % 1, nx = lerp(1010, 1250, k) + Math.sin(k * 9 + i) * 20, ny = lerp(330, 70, k); g.save(); g.globalAlpha = Math.sin(k * Math.PI) * .85; g.translate(nx, ny); g.rotate(Math.sin(k * 7 + i) * .25); g.fillStyle = g.strokeStyle = '#ffe9a8'; g.beginPath(); g.ellipse(0, 0, 13, 9.5, -.35, 0, 7); g.fill(); g.lineWidth = 4.6; g.beginPath(); g.moveTo(11, -4); g.lineTo(11, -48); g.quadraticCurveTo(28, -40, 25, -22); g.stroke(); g.restore() }
  rain(g, t, 1, { slant: -.4, strength: .9 }); vignette(g, .7)
}

export function road(g: Ctx, t: number, art: { city: City; slats: Slats }) {
  const shot = R.cuts.findIndex((at, i) => t < (R.cuts[i + 1] ?? Infinity) && t >= at)
  if (shot <= 0) empty(g, t, art); else if (shot === 1) face(g, t, false); else if (shot === 2) people(g, t, art); else if (shot === 3) face(g, t, true); else if (shot === 4) whistling(g, t, art); else all(g, t, art)
  if (shot === 0 || shot === 2 || shot >= 5) vignette(g, .74)
  veil(g, '#02040c', ramp(t, 11.3, 11.54) * .7); bars(g)
}
