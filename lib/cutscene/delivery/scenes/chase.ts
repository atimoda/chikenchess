// 8. Ken drives. First in the cab, where the wheel and the pedal are too far from each other for a fox; then along the
// street, over everything the waltz puts in front of him: something big on every first beat, a lamp on the other two.
import { STAGE, chanceAt, clamp01, keys, lerp, ramp, smooth, type Ctx } from '../../timeline'
import type { Light } from '../../drawing'
import { acting, back, drop, shaken, snap } from '../../cast/rig'
import { chi, type ChiPose } from '../../cast/chi'
import { ken, kenHold, type KenPose } from '../../cast/ken'
import { airborne, crowdOf, person, shambling, topHatAlone, type Act } from '../../cast/people'
import { bars, beam, camera, glow, held, lay, line, poly, puff, rain, rect, shade, shots, smear, smoke, splashes, veil, vignette } from '../../stagecraft'
import { SIGHTS, type Cabin } from '../cab'
import type { City } from '../city'
import { CHASE as C, LONG } from '../beats'
import type { Street } from '../street'
import { arrival } from './arrival'
import { NOTES, TAU, burst, hen, inLight, note, tractor } from './common'
import { LAMPS, street } from './road'
import { spin } from './spin'
import type { Square } from '../square'

// ---------- at the wheel ----------
const PEDAL = { x: 1092, up: 738, down: 792 } as const, SEAT = 604, KEY = { x: 1212, y: 604 } as const
const HANDS = [[1010, 352], [1040, 470]] as const
const driving = (t: number): KenPose => {
  const s = 2.3, sit = { s, y: SEAT } as const, low = { s, x: 1072, y: PEDAL.down - 8 } as const, floor = { s, x: 1106, y: 812 } as const, tremble = Math.sin(t * 70)
  const p = acting<KenPose>(t, [
    [0, { ...sit, x: 900, y: SEAT - 60, lean: 16, look: [.7, .8], smile: .3, feet: [[10, -10, 20], [-8, -8, 20]] }], [.2, { ...floor, lean: 8, squat: .5, look: [.8, 0], smile: .4 }, .2, drop], [C.key, { ...floor, lean: 10, squat: .06, head: 2, look: [.9, .1], smile: .5 }, .12], [C.catches, { ...floor, lean: 10, squat: .06, head: 2, look: [.9, .1], smile: .5 }], [C.catches + .06, { ...floor, squat: .5, lean: 6, wide: .4, look: [.4, -.8] }, .05], [C.grabs, { ...sit, x: 862, lean: -7, head: -8, lid: .46, brow: .3, smile: 1, look: [.7, 0] }, .18, back],
    [C.looks, { ...sit, x: 862, lean: -7, head: -8, lid: .46, brow: .3, smile: 1, look: [.7, 0] }], [C.looks + .1, { ...sit, x: 862, lean: 4, head: 14, wide: .5, look: [.6, 1], smile: 0, lift: .4 }, .1], [C.leg + .16, { ...sit, x: 878, lean: -30, head: 20, wide: .5, look: [.9, .9], smile: 0, brow: .7, lid: .1, feet: [[92, 38, -26], [0, 0, 0]] }, .26, back], [C.slaps[1] - .06, { ...sit, x: 884, lean: -34, head: 22, wide: .4, look: [.9, .9], smile: 0, brow: 1, lid: .3, feet: [[99, 43, -30], [0, 0, 0]] }],
    [C.slaps[1] + .05, { ...sit, x: 872, lean: -16, head: 0, wide: 1, look: [-.9, -.5], ears: .7, brow: -.6, lift: .6, feet: [[70, 20, -20], [0, 0, 0]] }, .07], [C.slaps[2], { ...sit, x: 868, lean: -10, wide: 1, look: [-.9, -.5], ears: .7, brow: -.6, lift: .6 }, .1], [C.slaps[2] + .08, { ...sit, x: 866, lean: -6, wide: 1.1, look: [.15, .1], ears: 1, brow: -1, lift: .8 }, .07],
    [C.jumps - .1, { ...sit, x: 868, squat: 1, lean: 16, head: 4, lid: .3, brow: 1, look: [.6, .8], ears: .3 }, .1], [C.jumps, { ...sit, x: 868, squat: 1, lean: 16, head: 4, lid: .3, brow: 1, look: [.6, .8], ears: .3 }], [C.jumps + .14, { s, x: 960, y: SEAT - 86, squat: .1, lean: 8, head: 16, wide: .9, look: [.6, 1], ears: 1, feet: [[16, -26, 20], [-10, -20, 20]] }, .14, snap], [C.lands, { ...low, squat: 1, head: 12, lid: 1, brow: 1, ears: .8, sy: .9, sx: 1.08 }, .15, drop], [C.lands + .1, { ...low, squat: .9, head: 4, wide: 1, look: [.4, -.9], ears: .4 }, .1],
    [C.pops - .1, { ...low, squat: .95, head: 0, wide: .8, look: [.5, -.9], ears: .3 }], [C.pops, { ...low, y: low.y - 100, squat: 0, head: -10, wide: 1.1, look: [.9, .1], ears: 0, feet: [[0, 6, 30], [6, 6, 30]] }, .1, snap], [C.downs - .1, { ...low, y: low.y - 100, squat: 0, head: -8, wide: 1.2, look: [.9, .1], ears: .9 }], [C.downs, { ...low, squat: 1, head: 8, lid: 1, brow: 1, ears: .9 }, .1, drop], [C.again - .08, { ...low, squat: .95, wide: .8, look: [.5, -.9] }], [C.again, { ...low, y: low.y - 104, squat: 0, head: -12, wide: 1.3, look: [.9, 0], ears: 1, brow: -.6 }, .1, snap],
  ])
  const at = ([x, y]: readonly [number, number]) => [(x - p.x) / s, (y - p.y) / s] as [number, number], wheel = ramp(t, C.grabs - .16, C.grabs), turnKey = t < C.catches + .1 ? ramp(t, .2, C.key) : 1 - ramp(t, C.catches + .1, C.grabs)
  const near = kenHold(p, at(t < C.grabs - .1 ? [KEY.x, KEY.y] : [HANDS[1][0], HANDS[1][1] + (p.y - SEAT) * .3])), far = kenHold(p, at([HANDS[0][0], HANDS[0][1] + (p.y - SEAT) * .3]), 'far'), k = t < C.grabs - .1 ? turnKey : wheel, reach = t > C.leg && t < C.slaps[1] ? tremble * 1.2 : 0
  return { ...p, near: [near[0] * k, near[1] * k], far: [far[0] * wheel, far[1] * wheel], feet: p.feet && [[(p.feet[0][0] ?? 0) + reach, (p.feet[0][1] ?? 0) + reach, p.feet[0][2]], p.feet[1]], tail: t > C.lands ? 24 + Math.sin(t * 20) * 10 : 6, wag: 4 }
}
/** A hand on the glass. */
function palm(g: Ctx, x: number, y: number, s: number, r: number, color: string) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.fillStyle = g.strokeStyle = color; g.beginPath(); g.ellipse(0, 0, 22, 25, 0, 0, 7); g.fill(); g.lineWidth = 11; for (const [dx, dy, ex, ey] of [[-15, -14, -27, -44], [-5, -20, -9, -58], [6, -20, 9, -56], [16, -14, 26, -42], [18, 6, 40, -6]]) { g.beginPath(); g.moveTo(dx, dy); g.lineTo(ex, ey); g.stroke(); g.beginPath(); g.arc(ex, ey, 7, 0, 7); g.fill() } g.restore() }
const KNOCKS = [{ at: C.slaps[0], x: 612, y: 330, r: -.2, look: 9 }, { at: C.slaps[1], x: 916, y: 300, r: .25, look: 6 }, { at: C.slaps[2], x: 742, y: 366, r: .05, look: 14 }] as const
function cab(g: Ctx, t: number, art: { cab: Cabin; city: City }) {
  const on = t > C.catches, go = Math.max(0, t - C.lands), pressed = (y: number) => clamp01((y - PEDAL.up) / (PEDAL.down - PEDAL.up)), p = driving(t), pedal = t > C.lands - .03 ? .25 + .75 * pressed(p.y + 8) : 0
  const lurch = go > 0 ? Math.exp(-go * 3.4) * Math.sin(go * 9 + .6) : 0, run = go > 0 ? 190 * go * go + 260 * go : 0, quake = (t > C.key && t < C.key + .24 ? 6 : 0) + (on ? 1.6 + 5 * Math.exp(-(t - C.catches) * 5) : 0) + (go > 0 ? 5 : 0) + C.slaps.reduce((s, at) => s + (t > at ? 5 * Math.exp(-(t - at) * 14) : 0), 0)
  const v = held(shots(t, [[0, { x: 800, y: 440, zoom: 1.05 }], [C.leg + .3, { x: 870, y: 470, zoom: 1.16 }, .7], [C.jumps - .1, { x: 860, y: 440, zoom: 1.1 }, .2], [C.lands + .1, { x: 880, y: 500, zoom: 1.14 }, .24], [C.pops, { x: 880, y: 470, zoom: 1.12 }, .3], [C.street, { x: 890, y: 470, zoom: 1.16 }, .5]]), t, 1, quake); v.x -= lurch * 60; v.roll = (v.roll ?? 0) - lurch * 2.6
  camera(g, v, g => {
    // outside: the street, and who wants to come in
    g.save(); g.clip(SIGHTS()); street(g, t, { x: 1500 + run * 2.2, y: -330, zoom: 1.7 }, art.city, { pillars: [], dark: n => chanceAt(n * 7) > .6 ? 1 : 0 }); smear(g, go * 26)
    for (const { at, x, y, look } of KNOCKS) { const d = t - at + .22, k = clamp01(d / .2), act = (t: number): Act => ({ x: x - 46 - run * 1.1, y: 760 + (1 - k) * 160, s: 2.3, pose: shambling(t, { lean: 10, head: 6, armF: { a: 118 + 16 * Math.sin(t * 9), b: -16 }, armB: { a: 100, b: -8 } }) }); if (k > 0) inLight(g, act(t), { veil: ['#0a1130', .7], rim: ['#ffd9a0', .8, 4] }, g => person(g, crowdOf(look), t, act, undefined, { hat: look === 9 ? undefined : 4 })); void y }
    veil(g, '#0a1230', .22); g.restore()
    // their hands on the glass; when it goes they stay behind, and leave a trail
    g.save(); const pane = new Path2D(); pane.roundRect(470, 84, 590, 378, 30); g.clip(pane); for (const { at, x, y, r } of KNOCKS) { const d = t - at; if (d < 0) continue; const slip = run * 1.25, hit = 1 + .35 * Math.max(0, 1 - d / .09); if (slip > 0) { g.globalAlpha = .3; line(g, '#cfe6d2', 30, [x, y + 8], [x - slip, y + 14 + slip * .05]); g.globalAlpha = 1 } palm(g, x - slip, y + slip * .05, 1.5 * hit, r - slip * .001, '#58805f'); palm(g, x - slip, y + slip * .05 - 2, 1.32 * hit, r - slip * .001, '#8db892') } g.globalAlpha = .1; poly(g, '#ffffff', [820, 84], [930, 84], [720, 462], [610, 462]); g.restore()
    lay(g, art.cab.wheelhouse)
    // the lamp of the board, the key and what hangs from it
    const lit = on ? '#58d46a' : t > C.key ? '#ff4a34' : '#7a2018'; g.fillStyle = lit; g.beginPath(); g.arc(1400, 622, 11, 0, 7); g.fill(); if (t > C.key) glow(g, 1400, 622, 170, lit, .8)
    g.save(); g.translate(KEY.x + 18, KEY.y + 16); rect(g, '#8b8f95', -14, -14, 28, 28, 14); g.rotate(on ? .9 : t > C.key ? .7 : 0); rect(g, '#d9b34a', -5, -30, 10, 34, 4); g.restore(); g.save(); g.translate(KEY.x + 16, KEY.y + 18); g.rotate(Math.sin(t * 8) * .12 + (on ? Math.sin(t * 46) * .06 : 0) + lurch * .9); line(g, '#8f8a7a', 3, [0, 0], [0, 44]); g.fillStyle = '#c79a2a'; g.beginPath(); g.arc(0, 62, 19, 0, 7); g.fill(); g.fillStyle = '#7a1f16'; g.beginPath(); g.ellipse(-1, 65, 9, 7, 0, 0, 7); g.arc(6, 56, 5, 0, 7); g.fill(); g.restore()
    // the pedals
    const y = lerp(PEDAL.up, PEDAL.down, pedal); line(g, '#2b2b2e', 15, [1236, 640], [PEDAL.x + 34, y + 6]); g.save(); g.translate(PEDAL.x, y); g.rotate(.2 + pedal * .16); rect(g, '#15161a', -58, -11, 116, 25, 8); rect(g, '#55585e', -54, -11, 108, 7, 4); for (let i = 0; i < 6; i++) rect(g, '#34363c', -44 + i * 16, -2, 8, 13, 2); g.restore()
    line(g, '#232428', 15, [1216, 640], [990, 748]); g.save(); g.translate(970, 750); g.rotate(.2); rect(g, '#101114', -46, -10, 92, 22, 7); rect(g, '#43464c', -42, -10, 84, 6, 3); g.restore()
    // the wheel, and the fox
    const steer = t > C.lands ? Math.sin(t * 9) * .7 : 0; line(g, '#1b1c1e', 22, [1330, 640], [1040, 430]); line(g, '#3a3c42', 6, [1326, 634], [1040, 426])
    g.save(); g.translate(1026, 412); g.rotate(-.5); g.strokeStyle = '#101113'; g.lineWidth = 21; g.beginPath(); g.ellipse(0, 0, 40, 132, 0, 0, 7); g.stroke(); g.strokeStyle = '#4a4d55'; g.lineWidth = 6; g.beginPath(); g.ellipse(-4, -2, 40, 132, 0, 2.2, 4.4); g.stroke(); g.strokeStyle = '#2b2c30'; g.lineWidth = 11; for (let i = 0; i < 3; i++) { const a = steer + i * TAU / 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 36, Math.sin(a) * 126); g.stroke() } g.restore()
    const light: Light = { veil: ['#141a3a', .24], key: [on ? '#9cf0ae' : '#ffb08a', .2, 20], rim: ['#ffdca4', .8, 4] }; inLight(g, p, light, g => ken(g, t, driving, undefined, { close: true }), 260, 280)
  })
  if (go > 0) for (let i = 0; i < 26; i++) { const k = (t * 3.2 + chanceAt(i)) % 1; g.globalAlpha = .16 * clamp01(go * 2); line(g, '#ffe9c0', 2 + chanceAt(i * 3) * 3, [lerp(1700, -300, k), 70 + chanceAt(i * 7) * 380], [lerp(1700, -300, k) + 220, 70 + chanceAt(i * 7) * 380]) } g.globalAlpha = 1
  rain(g, t, 1, { strength: .3 }); vignette(g, .7)
}

// ---------- along the street ----------
const V = LAMPS / C.beat, S = 1.5, NOSE = 792 * S, GROUND = 164, N0 = 3
/** The tractor's left end, so that its nose is at a lamp on every beat. */
const place = (t: number) => N0 * LAMPS + 240 - NOSE + (t - C.first) * V
const postX = (beat: number) => (N0 + beat) * LAMPS + 240, hitAt = (beat: number) => C.first + beat * C.beat, BIG = [0, 3, 6, 9]
const jolt = (t: number) => { let most = 0; for (let b = 0; b <= C.beats; b++) { const d = t - hitAt(b); if (d > 0) most = Math.max(most, Math.exp(-d * (b % 3 ? 11 : 6)) * (b % 3 ? .45 : 1)) } return most }
/** People, up and over, spinning. */
function thrown(g: Ctx, t: number, at: number, x: number, y: number, look: number, { up = 1300, along = 2100, spin = 540, s = 1.26, hat = true } = {}) {
  const d = t - at; if (d < 0 || d > 1.2) return
  const act = (t: number): Act => { const d = t - at; return { x: x + along * d, y: y - up * d + 700 * d * d, s, flip: true, r: 0, pose: airborne({ armF: { a: 150 + Math.sin(d * 14) * 40, b: 20 }, armB: { a: -110 + Math.sin(d * 12) * 40, b: -20 } }) } }, p = act(t), cy = p.y - 130 * s
  g.save(); g.translate(p.x, cy); g.rotate(d * spin * Math.PI / 180); g.translate(-p.x, -cy); inLight(g, p, { veil: ['#101a40', .3], rim: ['#ffdca4', .8, 3], key: ['#ffcf86', .3, -90] }, g => person(g, crowdOf(look), t, act), 330, 420, 200); g.restore()
  if (hat) { g.save(); g.translate(x + along * .9 * d, y - 330 - up * 1.1 * d + 640 * d * d); g.rotate(-d * 9); g.scale(s, s); topHatAlone(g); g.restore() }
}
/** Petals, everywhere. */
function petals(g: Ctx, t: number, at: number, x: number, y: number, many: number, drift: number) {
  const d = t - at; if (d < 0 || d > 2.4) return
  for (let i = 0; i < many; i++) { const a = chanceAt(i * 2.3) * 2 - 1, b = chanceAt(i * 4.7), slow = 1 - Math.exp(-d * 2.6), px = x + (a * 520 + drift * (.5 + b)) * slow + Math.sin(d * 5 + i) * 16, py = y - (.2 + b) * 520 * slow + d * d * 120; g.save(); g.globalAlpha = Math.min(1, (2.4 - d) * 2); g.translate(px, py); g.rotate(d * (3 + b * 6) + i); g.scale(1, .5 + .5 * Math.sin(d * 9 + i)); g.fillStyle = ['#ff4d6a', '#ff8aa0', '#d92a4a', '#ffd3dc'][i % 4]; g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(-3, -10, 9, -3); g.quadraticCurveTo(7, 7, -9, 0); g.fill(); g.restore() }
}
/** A sheet of the opera's poster, its middle at 0, 0. */
export function poster(g: Ctx, s = 1) { g.save(); g.scale(s, s); rect(g, '#5a1522', -44, -62, 88, 126, 2); rect(g, '#a02a3e', -42, -63, 84, 124, 2); g.fillStyle = '#f6e8c6'; g.textAlign = 'center'; g.font = '700 13px Georgia, serif'; g.fillText('DER', 0, -42); g.font = '700 15px Georgia, serif'; g.fillText('ROSEN-', 0, -25); g.fillText('KAVALIER', 0, -9, 78); g.fillStyle = '#eef2f8'; g.beginPath(); g.arc(0, 16, 13, 0, 7); g.fill(); g.strokeStyle = '#8f9ab0'; g.lineWidth = 2; g.beginPath(); g.arc(0, 16, 7, .4, 5); g.stroke(); g.strokeStyle = '#d9dfe8'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 28); g.quadraticCurveTo(-6, 40, 0, 50); g.stroke(); g.restore() }
function stall(g: Ctx, x: number, y: number) { g.save(); g.translate(x, y); shade(g, 0, 2, 130, 12, .7); for (let i = 0; i < 6; i++) poly(g, i % 2 ? '#b8ae9a' : '#4f6b38', [-120 + i * 40, -214], [-80 + i * 40, -214], [-84 + i * 42, -172], [-126 + i * 42, -172]); for (const px of [-108, 104]) rect(g, '#4a3a34', px, -200, 9, 200); rect(g, '#6b5040', -118, -92, 236, 58, 4); rect(g, '#8a6a52', -118, -92, 236, 8, 3); for (let i = 0; i < 6; i++) { const bx = -96 + i * 38; rect(g, '#59606b', bx - 14, -124, 28, 36, 4); for (let k = 0; k < 7; k++) { g.fillStyle = ['#ff4d6a', '#d92a4a', '#ff9aae'][(i + k) % 3]; g.beginPath(); g.arc(bx + chanceAt(i * 9 + k) * 34 - 17, -134 - chanceAt(i * 5 + k) * 26, 8.5, 0, 7); g.fill() } } g.restore() }

const rider = (t: number, i: number, x: number): ChiPose => { const j = jolt(t - i * .02), b = Math.sin(t * 27 + i * 2); return { x, y: 186 - j * 26 - Math.abs(b) * 3, s: 1 / 1.62, wing: 20 + j * 60 + b * 14, far: 16 + j * 50, neck: [b * 3 - 6, -j * 12], head: b * 5 - 6, beak: i % 2 ? .5 + j * .5 : .2 + j * .6, wide: .7 + j * .5, look: [.7, -.1], lean: -4 - j * 8, tail: b * 9, feet: [[2, j * 14, j * 30], [4, j * 16, j * 34]] } }
const pilot = (t: number): KenPose => { const up = Math.sin((t - C.first) / C.beat * Math.PI / 1.5) > 0 ? 1 : 0, k = smooth(up ? 1 : 0); return { x: 562, y: 250 - k * 24 + Math.sin(t * 40), s: .56, wide: 1.1, look: [.9, .1], ears: up ? .2 : .9, brow: -.4, head: up ? -8 : 6, open: up ? .5 : 0, smile: 0 } }
/** One of them gets on, and is shown out. */
const BOARDS = hitAt(3.7), OUT = hitAt(6)
const stranger = (t: number): Act => { const x = 250, y = 186, s = .76; if (t < BOARDS) { const d = BOARDS - t; return { x: x + d * 700, y: y - 330 * d + 0 - 60 * Math.sin(clamp01(d * 2) * Math.PI), s, flip: true, r: d * 400, pose: airborne() } } if (t < OUT) return { x, y: y - jolt(t) * 12, s, flip: true, pose: shambling(t, { lean: 4, head: -4, armF: { a: 60 + Math.sin(t * 12) * 20, b: 30 }, armB: { a: 40, b: 40 } }) }; const d = t - OUT; return { x: x - 900 * d, y: y - 520 * d + 900 * d * d, s, flip: true, r: -d * 600, pose: airborne() } }

function along(g: Ctx, t: number, art: { city: City }) {
  const u = t - C.first, x = place(t), slew = smooth((t - C.swerves) / (C.plaza - C.swerves)), sway = shaken(t, C.poster, 1.7, .4) * 7 * slew
  const v = held({ x: x + keys(t, [[C.first, 1010], [C.first + .5, 660], [BOARDS + .02, 650], [BOARDS + .26, 330], [OUT - .1, 330], [OUT + .2, 700], [C.plaza, 520]]), y: keys(t, [[C.first, -190], [BOARDS + .02, -196], [BOARDS + .26, -120], [OUT - .1, -120], [OUT + .2, -196], [C.plaza, -150]]), zoom: keys(t, [[C.first, .94], [C.first + .9, .84], [BOARDS + .02, .86], [BOARDS + .26, 1.62], [OUT - .1, 1.68], [OUT + .2, .84], [C.poster + .16, .98], [C.plaza, .88]]), roll: -sway * .6 }, t, 1, 3 + jolt(t) * 9)
  const down = (n: number) => { const b = n - N0; return b < 0 || (b <= C.beats && t > hitAt(b)) }
  street(g, t, v, art.city, { pillars: [], posts: n => !down(n) && !BIG.includes(n - N0), dark: n => chanceAt(n * 3.3) > .8 ? 1 : 0 })
  smear(g, 74)
  camera(g, v, g => {
    // who is on the pavement, turning to see it go by
    for (let i = 0; i < 14; i++) { const px = postX(0) + 180 + i * 455, near = (px - x) / 1200; if (Math.abs(px - v.x) > 1150) continue; const jump = near < 1.5 ? smooth((1.5 - near) / .5) : 0, act = (t: number): Act => ({ x: px, y: 28 - jump * 14, s: 1.2, flip: i % 3 > 0, pose: jump > .1 ? airborne({ lean: -8, armF: { a: 150, b: 10 }, armB: { a: -120, b: 10 } }) : shambling(t + i, { armF: { a: 80, b: 10 }, armB: { a: 66, b: 14 } }) }); inLight(g, act(t), { veil: ['#0d1534', .44], rim: ['#ffdca6', .6, 2.8] }, g => person(g, crowdOf(i * 3 + 1), t, act, undefined, { hat: i % 3 ? undefined : 4 })) }
    for (const b of BIG) { const bx = postX(b), h = hitAt(b); if (t > h || Math.abs(bx - v.x) > 1200) continue; if (b === 3) stall(g, bx + 60, 60); if (b === 6) lay(g, art.city.pillar, bx + 60, 62); if (b === 9 || b === 0) for (const [i, look] of [24, 5, 31].entries()) { const act = (t: number): Act => ({ x: bx + i * 84, y: 60 + (i % 2) * 40, s: 1.26, flip: true, pose: shambling(t + i) }); inLight(g, act(t), { veil: ['#101a40', .34], rim: ['#ffdca4', .8, 3] }, g => person(g, crowdOf(look), t, act, undefined, { hat: 3 })) } }
    // the lamps that have fallen, with their light
    for (let b = 1; b <= C.beats; b++) { if (BIG.includes(b)) continue; const d = t - hitAt(b), px = postX(b); if (d < 0 || d > 1) continue; const a = 96 * drop(d / .34) + 6 * Math.exp(-Math.max(0, d - .34) * 6) * Math.sin(d * 40), on = d < .34 && Math.sin(d * 120) > -.3; g.save(); g.translate(px + d * 260, 56 - 60 * Math.sin(clamp01(d / .4) * Math.PI)); g.rotate(a * Math.PI / 180); lay(g, on ? art.city.lamp : art.city.lampOff); if (on) glow(g, 77, -462, 230, '#ffe2a0', .8); g.restore(); for (let i = 0; i < 12; i++) { const c = chanceAt(i + b * 9), e = chanceAt(i * 3 + b); if (d < .4) line(g, i % 2 ? '#fff3c4' : '#ffc04a', 4 * (1 - d / .4), [px + c * 700 * d, 20 - e * 620 * d + 900 * d * d], [px + c * 700 * d + 26 * c, 20 - e * 620 * d + 900 * d * d - 22 * e]) } }
  })
  camera(g, v, g => {
    const y = GROUND + Math.sin(t * 2.4) * 14 + slew * 40, r = sway + Math.sin(t * 31) * .4 - 5 * Math.exp(-u * 4) + jolt(t) * 1.4, j = jolt(t), turned = x / 1.5
    shade(g, x + 400 * S, y + 6, 460 * S, 22, .8); beam(g, x + 764 * S, y - 130 * S, 3, 900, 14, 330, '#ffe9ae', .55); glow(g, x + 764 * S, y - 130 * S, 170, '#fff0c0', .95)
    const light: Light = { veil: ['#101a40', .3], key: ['#ffb84a', .2, -92], rim: ['#ffd9a0', .65, 3] }
    tractor(g, t, x, y - j * 16, S, { on: true, vx: 900, turned, r, light }, g => {
      const box: Light = { veil: ['#141d44', .2], key: ['#ffcf8a', .3, -90], rim: ['#ffe2b0', .6, 2.4] }
      inLight(g, pilot(t), box, g => ken(g, t, pilot, undefined, { close: true, only: 'head' }))
      if (t > BOARDS - .5 && t < OUT + .9) inLight(g, { ...stranger(t), s: 1 }, box, g => person(g, crowdOf(17), t, stranger, undefined, { hat: 6 }))
      for (const [i, [kind, px]] of ([[1, 330], [2, 386], [1, 168]] as const).entries()) { const act = (t: number): ChiPose => { const p = rider(t, i, px); return t > OUT - .24 && t < OUT + .2 && i < 3 ? { ...p, flip: i < 2, neck: [22, 4], head: 6, beak: 0, wing: 60 } : { ...p, flip: t > BOARDS && t < OUT && i < 2 } }; inLight(g, act(t), box, g => hen(g, kind, t, act)) }
      const me = (t: number): ChiPose => ({ ...rider(t, 5, 82), hold: 'pistol', beak: 0, wide: 1.1 }); inLight(g, me(t), box, g => chi(g, t, me))
    })
    // the poster over the glass
    const d = t - C.poster, stuck = clamp01((d + .3) / .3); if (d > -.3) { g.save(); g.translate(lerp(postX(6) + 160, x + 566 * S, stuck ** 2), lerp(-420, y - 206 * S, stuck)); g.rotate((1 - stuck) * 7 - .14 + (d > 0 ? Math.sin(t * 34) * .03 : 0)); poster(g, lerp(1.2, 1.95, stuck)); g.restore() }
    smoke(g, t, x + 668 * S, y - 230 * S, { from: C.first, every: .05, life: .8, rise: 90, wind: -V * .5, size: 12, grow: 70, color: '#7d849a', alpha: .6 })
    // the exhaust plays, wrong and fast
    for (let i = Math.ceil((t - .9) / .096); i * .096 < t; i++) { const at = i * .096, k = t - at; if (at < C.first) continue; note(g, place(at) + 668 * S + 700 * k, y - 236 * S - 260 * k - 40 * Math.sin(k * 9 + i), 1.1 + k * .9, NOTES[i % 7], Math.sin(k * 8 + i) * .4, i % 4 === 2) }
    for (const wx of [190, 290, 560, 730]) for (let i = 0; i < 3; i++) { const k = (t * 5 + i / 3 + wx) % 1; puff(g, x + wx * S - k * 260, y - 8 - k * 46, 16 + k * 46, '#b9c6e6', .34 * (1 - k)) }
    // the big ones
    for (const [i, look] of [24, 5, 31].entries()) { thrown(g, t, hitAt(0) + i * .03 - .06, postX(0) + 60 + i * 80, 60, look, { up: 1150 + i * 240, along: 1980 + i * 260, spin: 420 + i * 160 }); thrown(g, t, hitAt(9) + i * .03, postX(9) + i * 80, 60, look + 1, { up: 1200 + i * 220, along: 2020 + i * 240 }) }
    burst(g, t, hitAt(0), postX(0) + 100, -160, 12, { drift: 1200, s: 1.7 }); burst(g, t, hitAt(3), postX(3), -120, 8, { drift: 1200, s: 1.6 }); burst(g, t, hitAt(6), postX(6), -160, 12, { drift: 1200, s: 1.8 }); burst(g, t, hitAt(9), postX(9), -160, 10, { drift: 1200, s: 1.7 })
    petals(g, t, hitAt(3), postX(3) + 80, -80, 90, 1500); for (const [i, a] of [.4, -.7, 1.3].entries()) { const d = t - hitAt(3); if (d > 0 && d < 1.2) { g.save(); g.translate(postX(3) + 60 + (900 + i * 260) * d, -60 - (620 + i * 160) * d + 1000 * d * d); g.rotate(a + d * 8); rect(g, '#6b5040', -70, -9, 140, 18, 4); g.restore() } }
    const p6 = t - hitAt(6); if (p6 > 0 && p6 < 1.4) { g.save(); g.translate(postX(6) + 60 + 1250 * p6, 20 - 700 * p6 + 1150 * p6 * p6); g.rotate(p6 * 6.4); g.translate(0, 130); lay(g, art.city.pillar); g.restore(); for (let i = 0; i < 7; i++) { g.save(); g.translate(postX(6) + 60 + (500 + i * 210) * p6, -140 - (300 + chanceAt(i) * 420) * p6 + 420 * p6 * p6); g.rotate(p6 * (3 + i) + i); g.scale(1, Math.sin(p6 * 11 + i)); poster(g, .95); g.restore() } }
    splashes(g, t, [v.x - 1000, 70, 2000, 250], 50, { size: 1.1 })
  })
  for (let i = 0; i < 30; i++) { const k = (t * 3.6 + chanceAt(i)) % 1, y = 80 + chanceAt(i * 7) * 720; g.globalAlpha = .14; line(g, '#e8f0ff', 2 + chanceAt(i * 3) * 3, [lerp(1800, -500, k), y], [lerp(1800, -500, k) + 320, y]) } g.globalAlpha = 1
  rain(g, t, 1, { slant: -1.2, pan: t * 1200, strength: 1.2 }); rain(g, t, 2, { slant: -1.6, pan: t * 1600, strength: 1.4 }); vignette(g, .62); void STAGE
}
export function wheel(g: Ctx, t: number, art: { cab: Cabin; city: City; square: Square; street: Street }) {
  if (t >= C.crash) { arrival(g, t - C.crash, art); return }
  if (t < C.street) cab(g, t, art); else if (t < C.plaza) along(g, t, art); else spin(g, t - C.plaza, art)
  bars(g)
}
/** 9. The same shot goes on, until the game begins. */
export const opening = (g: Ctx, t: number, art: { street: Street }) => arrival(g, LONG.drive - C.crash + t, art)
