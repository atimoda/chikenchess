// 2. An order: the last plate turns, Chi goes up into the trailer, and somebody else gets into the cab. In front of the
// house, under its name in neon. Pig sees the lights go.
import { chanceAt, clamp01, lerp, linear, ramp, smooth, type Ctx } from '../../timeline'
import { under } from '../../drawing'
import { acting, blinks, drop, snap } from '../../cast/rig'
import { chi, type ChiPose } from '../../cast/chi'
import { pig, type PigPose } from '../../cast/pig'
import { ken, kenRun, type KenPose } from '../../cast/ken'
import { OWNER, jointAt, person, posing, sitting, upright, walking, type Act, type Wearing } from '../../cast/people'
import { bars, beam, camera, drips, feathers, glow, held, lay, mirror, puff, rain, rect, seen, shade, shots, smoke, splashes, veil, vignette, type View } from '../../stagecraft'
import { PLATES, churn, crate, neonSign, phoneBell, plate, rented, type House } from '../house'
import { LONG, RIDE as R } from '../beats'
import { hen, inCab, inLight, onTractor, tractor, type Kind } from './common'

/** The tractor before the house: the trailer's left end, the ground, how big. */
const AT = { x: 250, y: 128, s: 1.62 }
const NIGHT = { veil: ['#16224c', .3] as const, key: ['#ffb35a', .3, -95] as const, rim: ['#ffcf8a', .7, 2.8] as const }
/** The tractor's paint at night, under the neon. */
const BODY = { veil: ['#101a40', .42] as const, key: ['#ffb84a', .16, -92] as const, rim: ['#ffc070', .5, 2.6] as const }
const steady = { first: 1, second: 1, hen: 1, clock: 1 }

// ---------- the order ----------
const DARK = under('#8b9ad6', '#0d1636', .3)
const PLATE_TONE = under('#ffd9a4', '#2a160c', .12)
function order(g: Ctx, t: number, art: House) {
  const [px, py] = PLATES[3], turn = smooth((t - R.flips) / .26), swing = t > R.flips + .2 ? Math.exp(-(t - R.flips - .2) * 5) * Math.sin((t - R.flips) * 24) * 12 : 0
  camera(g, held({ x: px - 40 + t * 6, y: py + 8, zoom: 5.1 }, t, 1.2), g => {
    lay(g, art.coop); g.fillStyle = 'rgba(255,180,90,.12)'; g.fillRect(600, -480, 600, 300)
    for (const [i, [x, y]] of PLATES.entries()) { shade(g, x + 4, y + 6, 22, 20, .5); g.save(); g.translate(x, y - 24); g.rotate((i === 3 ? swing : 0) * Math.PI / 180); g.translate(-x, 24 - y); plate(g, [x, y], 17, i === 3 ? turn : 1, PLATE_TONE); g.restore() }
    // the hand that turns it over
    const come = snap((t - .08) / .32) * (1 - smooth((t - R.flips - .3) / .3)), hx = lerp(px + 92, px + 17, come), hy = lerp(py + 74, py + 9 - turn * 7, come)
    g.save(); g.strokeStyle = PLATE_TONE('#3f7a52'); g.lineWidth = 21; g.beginPath(); g.moveTo(hx + 90, hy + 64); g.lineTo(hx + 25, hy + 17); g.stroke(); g.strokeStyle = PLATE_TONE('#2f6040'); g.lineWidth = 22; g.lineCap = 'butt'; g.beginPath(); g.moveTo(hx + 30, hy + 21); g.lineTo(hx + 25, hy + 17); g.stroke(); g.lineCap = 'round'
    g.fillStyle = PLATE_TONE('#f0bd92'); g.beginPath(); g.ellipse(hx + 12, hy + 8, 13, 9.5, .6, 0, 7); g.fill(); g.strokeStyle = PLATE_TONE('#f0bd92'); g.lineWidth = 6; for (const [dx, dy, ex, ey] of [[5, 4, -6, -1], [7, 0, -3, -7], [4, 9, -5, 6]]) { g.beginPath(); g.moveTo(hx + dx, hy + dy); g.lineTo(hx + ex, hy + ey); g.stroke() } g.strokeStyle = PLATE_TONE('#c98f66'); g.lineWidth = 1; g.beginPath(); g.moveTo(hx + 4, hy + 6); g.lineTo(hx - 2, hy + 3); g.stroke(); g.restore()
    glow(g, px - 130, py - 60, 260, '#ffb45a', .3)
  }); vignette(g, .75)
}

// ---------- the yard ----------
const LOAD = 332 // where he stands to load
const owner = (t: number): Act => {
  const at = { y: AT.y + 26, s: 1.2 }, u = t - 1
  if (t < 1.6) return { ...at, x: LOAD - (1.6 - t) * 150, pose: walking(u * .85, { armF: { a: 74, b: 26 }, armB: { a: 60, b: 40 } }), face: { mood: 'happy' } }
  if (t < R.belt + .3) return { ...at, x: LOAD, pose: posing(t, [[1.6, upright(t, { armF: { a: 74, b: 26 }, armB: { a: 60, b: 40 } })], [R.lifts, upright(t, { hipDrop: 12, lean: 5, armF: { a: 62, b: 30 }, armB: { a: 52, b: 38 } }), .15], [2.2, upright(t, { lean: -4, head: -14, armF: { a: 156, b: 6 }, armB: { a: 148, b: 8 } }), .3], [2.6, upright(t, { lean: -2, head: -12, armF: { a: 150, b: 4 }, armB: { a: 142, b: 8 } })], [R.latch - .06, upright(t, { head: 0, armF: { a: 98, b: 14 }, armB: { a: 10, b: 8 } }), .3], [R.latch + .1, upright(t, { lean: 5, armF: { a: 84, b: 10 }, armB: { a: 10, b: 8 } }), .08], [R.belt, upright(t, { head: 10, armF: { a: 8, b: 46 }, armB: { a: 6, b: 50 } }), .3]]), face: { mood: 'happy', blink: blinks(t, [2.9]) } }
  const go = t - R.belt - .3, x = LOAD + go * 312
  return { ...at, x: Math.min(x, 1100), pose: walking(go * 1.42), face: { mood: 'happy', talk: .35 } }
}
const lifted = (t: number): ChiPose => {
  const o = owner(t), [hx, hy] = jointAt(o, 'wristF'), fly = linear(t, 2.5, R.lands), [lx, ly] = onTractor(AT.x, AT.y, AT.s, 118, 186)
  if (t < 2.5) return { x: hx - 4, y: hy + 66, s: 1, lean: -8, feet: [[8, 10, 30], [4, 12, 34]], squat: -.1, wing: t > 2.1 ? 20 + Math.sin(t * 40) * 18 : 3, look: [.6, t > 2 ? -.4 : .2], wide: t > 1.95 ? .7 : .1, neck: [0, t > 2 ? -6 : 4], beak: t > 2.2 ? .4 : 0, tail: 8 }
  return { x: lerp(hx - 4, lx, fly), y: lerp(hy + 66, ly, drop(fly)) - Math.sin(fly * Math.PI) * 46, s: 1, wing: 70 + Math.sin(t * 52) * 34, far: 60 + Math.sin(t * 52 + .6) * 34, feet: [[6, 14, 30], [2, 16, 34]], wide: 1, beak: .6, look: [.6, .6], neck: [0, -8] }
}
const inTrailer = (t: number, i: number): ChiPose => {
  // the hens jump when the last one lands among them, and lurch when the tractor starts
  const jolt = Math.max(0, 1 - Math.abs(t - R.lands - .08) / .16) + (t > R.catches ? .3 * Math.max(0, Math.sin(t * 31 + i)) : 0), start = Math.exp(-Math.max(0, t - R.leaves) * 3) * (t > R.leaves ? 1 : 0)
  return { x: 0, y: -jolt * 10, s: 1 / AT.s, look: [Math.sin(t * .9 + i * 2) > .3 ? -.7 : .6, .1], head: Math.sin(t * 1.3 + i * 2.1) * 6 - start * 10, neck: [Math.sin(t * .8 + i) * 4 - start * 16, Math.abs(Math.sin(t * 1.1 + i)) * 4], wing: jolt * 24, lid: blinks(t + i * .7, [1.7, 3.2, 5, 9.4, 10.6]), puff: .4 + jolt * .5, tail: Math.sin(t * 2 + i) * 3 }
}
const sneaking = (t: number): KenPose => {
  const s = 1.06, hide = { x: 214, y: AT.y - 34, s, squat: .75, lean: 18, head: -14, look: [.9, 0] as const, wide: .5, ears: .1, smile: .3 }
  if (t < R.dashes) return acting<KenPose>(t, [[0, { ...hide, x: 150 }], [R.peeks, { ...hide, x: 176, look: [1, -.4] }, .3], [2.4, { ...hide, x: 180, wide: .9, lift: .6, look: [1, -.7], ears: -.3 }, .2], [3.2, { ...hide, x: 178, look: [.9, -.2], ear: 10 }, .3], [R.dashes, { ...hide, x: 170, squat: .95, lean: 26, ears: .5, smile: .8 }, .2]])
  const go = clamp01((t - R.dashes) / (R.hops - R.dashes)), hop = linear(t, R.hops, R.hops + .42), [cx, cy] = onTractor(AT.x, AT.y, AT.s, 552, 186)
  if (hop <= 0) return { ...hide, x: lerp(170, cx - 148, go), y: AT.y - 30, ...kenRun((t - R.dashes) * 2.7, 96), ears: .8, look: [1, 0], smile: .8 }
  return { x: lerp(cx - 148, cx, hop), y: lerp(AT.y - 30, cy, hop) - Math.sin(hop * Math.PI) * 92, s: lerp(1.06, 1, hop), lean: lerp(34, 8, hop), head: -16, near: [28, -40], far: [36, -46], feet: [[-22, -14, 40], [-30, -20, 44]], ears: .8, smile: .8, tail: 20, look: [1, .3] }
}
const pigStays = (t: number): PigPose => {
  // he comes out of the stable with the blanket on, bowl in hand, and stops where the rain begins
  const at = { s: 1.04, cape: 1, hold: 'bowl' as const, near: [4, 0] as const, far: [14, 4] as const, ears: .5, brow: -.8, smile: -.5, look: [.95, -.1] as const }, go = clamp01((t - R.steps) / (R.stops - R.steps)), step = go * R.trots / 2
  const x = lerp(278, 470, go), rests = go >= 1
  return acting<PigPose>(t, [[0, { ...at, x, y: 74 }], [R.stops, { ...at, x, y: 74, feet: go > 0 && !rests ? [[Math.sin(step * 6.28) * 22, -Math.max(0, Math.cos(step * 6.28)) * 12, 0], [-Math.sin(step * 6.28) * 22, -Math.max(0, -Math.cos(step * 6.28)) * 12, 0]] : undefined, lean: rests ? 0 : 3, look: [1, -.1], lift: .5 }], [R.stops + .65, { ...at, x, y: 74, lean: -2, head: 5, look: [.95, .1], lid: .28, brow: -1, smile: -.9, ears: 1, near: [2, 12], far: [10, 14] }, .6]])
}
const view = (t: number): View => t < R.cab ? shots(t, [[1, { x: 800, y: -262, zoom: .915 }], [R.latch, { x: 780, y: -262, zoom: .93 }, 2], [R.cab, { x: 930, y: -262, zoom: .92 }, 1.5]]) : shots(t, [[R.cab, { x: 900, y: -262, zoom: .9 }], [9.6, { x: 880, y: -262, zoom: .915 }, 1], [LONG.ride - .1, { x: 530, y: -132, zoom: 1.62 }, 1.75]])
const HENS: readonly (readonly [x: number, kind: Kind, flip: boolean])[] = [[208, 0, true], [296, 1, false], [386, 2, true]]
const BADGE: Wearing = { belt: true, badge: true }

function riders(g: Ctx, t: number, chiIn: boolean) {
  for (const [i, [x, kind, flip]] of HENS.entries()) { const act = (t: number): ChiPose => { const p = inTrailer(t, i); return { ...p, x: x + p.x, y: 188 + p.y, flip } }; inLight(g, act(t), NIGHT, g => hen(g, kind, t, act)) }
  if (chiIn) { const act = (t: number): ChiPose => { const p = inTrailer(t, 5), left = t > R.leaves ? ramp(t, R.leaves, R.leaves + 1) : 0; return { ...p, x: 112, y: 188 + p.y, look: left ? [-.9, 0] : p.look, flip: t > R.leaves + .5, neck: [(p.neck?.[0] ?? 0) + 6, -6 * left] } }; inLight(g, act(t), NIGHT, g => chi(g, t, act)) }
}
function yard(g: Ctx, t: number, house: House) {
  const go = Math.max(0, t - R.leaves), away = 60 * go + 235 * go * go, on = t >= R.catches, lamp = t >= R.lamp || (on && Math.sin(t * 90) > .2), v = held(view(t), t, 1, on && go < .3 ? 1.4 : 0), sag = R.tries.some(at => t > at && t < at + .4)
  camera(g, v, g => lay(g, house.sky), .35, [900, -420]); camera(g, v, g => lay(g, house.woods), .7, [900, -240])
  camera(g, v, g => {
    lay(g, house.stable); glow(g, 335, -330, 400, '#ffbf66', .5); lay(g, house.coop); rented(g); lay(g, house.room); glow(g, 1500, -260, 320, '#ff8a2c', .3)
    lay(g, house.front); lay(g, house.mesh); lay(g, house.panes); neonSign(g, house, t + 19, steady); phoneBell(g, t, 0); glow(g, 335, -250, 430, '#ffb45a', .2); glow(g, 1400, -290, 420, '#ffa24a', .24); lay(g, house.yard)
  })
  mirror(g, t, seen(v, 0, 2)[1], 330 * v.zoom, { alpha: .42, wave: 6, squeeze: 1.5 })
  camera(g, v, g => {
    glow(g, 335, 16, 330, '#ffb45a', .28, .2); glow(g, 1400, 16, 330, '#ffa24a', .26, .2); glow(g, 760, 70, 620, '#ffb43a', .2, .16); glow(g, 1190, 70, 500, '#ff4a34', .22, .16)
    lay(g, house.clutter); splashes(g, t, [-200, 8, 2300, 250], 110, { size: .9, strength: .85 }); drips(g, t, Array.from({ length: 30 }, (_, i) => [-40 + i * 62, -696] as const), 700, { every: 1.5, strength: .7 })
    if (t > R.steps - .3) { const p = pigStays(t); shade(g, p.x - 6, p.y + 2, 88, 10, .6); inLight(g, p, { veil: ['#16224c', .26], key: ['#ffb45a', .36, -160], rim: ['#ffcf8a', .8, 3] }, g => pig(g, t, pigStays)) }
    // the tractor, whoever is behind it and whoever rides it
    const x = AT.x + away, kick = sag ? Math.sin(t * 74) * 2.2 : 0, [ex, ey] = onTractor(x, AT.y, AT.s, 668, 72)
    if (t >= 1 && t < R.hops) { const k = sneaking(t); shade(g, k.x, AT.y - 26, 70, 8, .5); inLight(g, k, NIGHT, g => ken(g, t, sneaking)) }
    // what he hides behind
    shade(g, 150, 116, 110, 10, .7); crate(g, 78, 116, 100, 82, DARK); churn(g, 204, 118, 1.02, DARK)
    shade(g, x + 400 * AT.s, AT.y + 6, 470 * AT.s, 20, .8)
    tractor(g, t, x, AT.y + kick, AT.s, { on, vx: go > 0 ? 200 : 0, turned: away / AT.s, r: go > 0 ? -1.1 * Math.exp(-go * 2.2) : 0, light: BODY }, g => {
      g.fillStyle = 'rgba(10,16,40,.42)'; g.fillRect(10, 100, 440, 100)
      riders(g, t, t >= R.lands)
      if (t >= R.hops && t < R.cab) { const s = 1 / AT.s; g.save(); g.scale(s, s); g.translate(-AT.x, 300 * AT.s - AT.y); inLight(g, sneaking(t), NIGHT, g => ken(g, t, sneaking)); g.restore() }
      if (t >= R.cab) { glow(g, 560, 60, 110, '#ffd08a', .35); const o = (t: number): Act => ({ x: 548, y: 196, s: 1.2 / AT.s, pose: sitting(t, { armF: { a: 58, b: 30 }, armB: { a: 54, b: 34 }, head: go > 0 ? -4 : 0 }), face: { mood: 'happy', talk: .35 } }); person(g, OWNER, t, o) }
    })
    if (lamp) { const [lx, ly] = onTractor(x, AT.y, AT.s, 764, 170); beam(g, lx, ly, 5, 900, 14, 330, '#ffe9ae', .62); glow(g, lx, ly, 150, '#fff0c0', .9) }
    if (go > 0) { const [bx, by] = onTractor(x, AT.y, AT.s, 8, 176); rect(g, '#ff3b2a', bx - 3, by - 8, 7, 18, 2); glow(g, bx, by, 170, '#ff3420', .55) }
    if (sag || (on && t < R.catches + .6)) for (let i = 0; i < 7; i++) { const at = (sag ? R.tries.filter(a => a <= t).slice(-1)[0] : R.catches) + i * .05, d = t - at; if (d > 0 && d < 1.3) puff(g, ex - d * 40 + chanceAt(i) * 18, ey - d * 120, 14 + d * 56, '#5e6376', .75 * (1 - d / 1.3), i) }
    if (on) smoke(g, t, ex, ey, { from: R.catches, every: .1, life: 1.5, rise: 110, wind: -60 - go * 160, size: 9, grow: 44, color: '#8d94a8', alpha: .55 })
    if (t > 1 && t < R.boards) { const o = owner(t); shade(g, o.x, o.y + 3, 66, 9, .6); inLight(g, o, NIGHT, g => person(g, OWNER, t, owner, undefined, BADGE)) }
    if (t > 1 && t < R.lands) inLight(g, lifted(t), NIGHT, g => chi(g, t, lifted))
    feathers(g, t, 2.62, 470, -300, 7, { spread: 150, up: 90, life: 2 })
  })
  rain(g, t, 0, { pan: v.x * v.zoom * .3, strength: .95 }); rain(g, t, 1, { pan: v.x * v.zoom, strength: .95 }); rain(g, t, 2, { pan: v.x * v.zoom * 1.5 })
  veil(g, '#040812', .34 * ramp(t, R.leaves + 1, LONG.ride)); vignette(g, .66)
}

// ---------- the cab ----------
const driver = (t: number): Act => {
  const tries = R.tries.some(at => t > at - .06 && t < at + .42), on = t > R.catches, shake = (tries || on ? Math.sin(t * 74) : 0) * (on ? .8 : 1.4)
  const hold = sitting(t, { armF: { a: 60, b: 28 }, armB: { a: 56, b: 34 } }), key = sitting(t, { lean: 9, head: 12, armF: { a: 42, b: 20 }, armB: { a: 56, b: 34 } }), look = sitting(t, { lean: -4, head: -10, armF: { a: 60, b: 28 }, armB: { a: 30, b: 60 } }), pat = sitting(t, { lean: 6, head: 6, armF: { a: 78, b: 4 }, armB: { a: 56, b: 34 } })
  return { x: 562, y: 197 + shake * .5, s: .62, pose: posing(t, [[5, hold], [R.tries[0] - .08, key, .25], [R.tries[0] + .4, key], [6.42, look, .2], [6.6, look], [R.tries[1] - .05, key, .14], [R.tries[1] + .42, key], [7.42, pat, .16], [7.55, pat], [R.tries[2] - .05, key, .12], [R.catches, key], [R.catches + .2, hold, .18]]), face: { mood: on ? 'happy' : t > R.tries[1] + .2 ? 'determined' : undefined, blink: blinks(t, [6.55, 7.5]), talk: t > R.catches + .3 ? .5 : 0 } }
}
/** Ken behind the seat: first only his tail shows, and it is pulled in just in time. */
const stowaway = (t: number): KenPose => ({ x: 494, y: 292 - 58 * ramp(t, 8.02, 8.3) + 60 * ramp(t, 8.62, 8.85), s: .52, lean: 6, head: -6, look: t < R.tucks ? [1, -.4] : [.9, -.9], wide: t > R.tries[0] && t < 7.9 ? .8 : .3, ears: t > 6.3 && t < 6.7 ? 1 : .35, smile: t > 8 ? .7 : 0, lid: Math.max(blinks(t, [8.42]), .1), lift: .4 })
function cab(g: Ctx, t: number, house: House) {
  const on = t >= R.catches, last = R.tries.filter(at => at <= t).slice(-1)[0], tries = last !== undefined && t < last + .4, quake = tries ? 5 : on ? 5 * Math.exp(-(t - R.catches) * 3) + 1.3 : 0, v = held(shots(t, [[R.cab, { x: 575, y: 122, zoom: 4.25 }], [8.7, { x: 582, y: 120, zoom: 4.6 }, 3.4]]), t, 1.2, quake)
  camera(g, { x: 1010 + (v.x - 575) * .6, y: -250, zoom: 1.75 }, g => lay(g, house.farFront)); veil(g, '#0a1230', .4)
  inCab(g, t, v, {
    on, dial: tries || (!on && Math.sin(t * 9) > 0), lamp: t >= R.lamp || (on && Math.sin(t * 90) > .2), coughs: tries ? last : undefined, started: R.catches, driver, stowaway: t > R.tucks + .35 ? stowaway : undefined,
    // the tail sticks out behind the seat until he remembers it
    tail: { out: 1 - linear(t, R.tucks, R.tucks + .22), shake: tries ? 1 : 0 },
  })
  rain(g, t, 1, { strength: .8 }); rain(g, t, 2, { strength: 1.2 }); vignette(g, .66)
}

export function ride(g: Ctx, t: number, art: { house: House }) {
  if (t < 1.1538) order(g, t, art.house); else if (t < R.cab || t >= 7.5 * 1.153846) yard(g, t, art.house); else cab(g, t, art.house)
  bars(g)
}
