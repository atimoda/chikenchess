// 8 and 9, the end: tail first, the tractor comes into the street where the phase begins, and stops at its lamp. From
// there to the frame the player starts from it is all one shot, in the playground's own street and at its own size
// (../street.ts): the flight, the dark, the trailer's gate that falls and makes a ramp, everybody getting off over Chi,
// four eggs that nobody expected. The night dries and clears until it is the game's.
import { WORLD_GROUND_Y } from '@/lib/pigchicken/world'
import { fitAt } from '../../picture'
import { STAGE, chanceAt, clamp01, keys, lerp, ramp, smooth, type Ctx, type Lens, type Newborn } from '../../timeline'
import { lit, type Light, type Point } from '../../drawing'
import { chi, chiHead, chiWalk, type ChiPose } from '../../cast/chi'
import { chick, egg, shell, type ChickPose } from '../../cast/chick'
import { ken, kenRun, type KenPose } from '../../cast/ken'
import { topHatAlone } from '../../cast/people'
import { acting, back, blinks, drop, shaken, snap, stepOf } from '../../cast/rig'
import { bars, beam, camera, feathers, glow, held, lay, line, mirror, puff, rain, rect, shade, shots, splashes, through, veil, vignette, type View } from '../../stagecraft'
import { CRASH as K } from '../beats'
import { FRONTS, GLOBE_Y, PLATE, SKY, type Street } from '../street'
import { TAU, gunDown, hen, inLight, note, tractor, type Kind } from './common'

const S = .51, FLAT = 'pistol'
/** The tractor's left end when it is all over, its tail, and the lamp it found. */
const T = 130, TAIL = 922, LAMP = 1010, HINGE = -106, HALF = 92
const CHI = 1171, GUN = { x: 1229, y: -9 }
const STYLES = ['creme', 'prata', 'amarelo', 'ardosia'] as const
/** Where each chick is when the game takes over, from Chi: the flock begins there (lib/cutscene/curtain.ts). */
export const BROOD: readonly Newborn[] = [{ style: STYLES[0], x: 42, flip: false }, { style: STYLES[1], x: 86, flip: true }, { style: STYLES[2], x: -48, flip: false }, { style: STYLES[3], x: -82, flip: false }]

// ---------- time ----------
/** The time of things that fly: it nearly stops while Chi is in the air. */
const flow = (t: number) => t < K.slow ? t : t < K.real ? K.slow + (t - K.slow) * .17 : K.slow + (K.real - K.slow) * .17 + t - K.real
/** How far the night has turned into the game's (0 the storm, 1 the game). */
const calm = (t: number) => ramp(t, 9.9, K.settles - .1)
const storm = (t: number) => 1 - ramp(t, K.dry[0], K.dry[1])

// ---------- the view the game starts with ----------
type Home = View & { half: number; tall: number; deep: number }
let home: Home = { x: 1233, y: -350, zoom: 1, half: 800, tall: 900, deep: 90 }
/** What the playground's camera shows in a window of this size, on a stage of `fit` pixels a unit. */
const framed = (w: number, h: number, { x, y, zoom }: Omit<Lens, 'k'>, fit: number): Home => ({ x: x + w / 2, y: h / 2 - y - WORLD_GROUND_Y, zoom: zoom / fit, half: w / 2, tall: y + WORLD_GROUND_Y + 100, deep: Math.max(90, h - y - WORLD_GROUND_Y - 10) })
/** Where that camera starts, as far as the window tells: one pixel a unit, the ground 100 from the bottom, or over the
 * touch controls of a phone held upright. The picture ends there and, with the playground open, goes to its real one. */
function homeAt(t: number, lens: Lens | null): Home {
  const w = window.innerWidth, h = window.innerHeight, fit = fitAt(w, h, (t - K.opens) / (K.settles - K.opens)), ground = h > w && matchMedia('(pointer: coarse)').matches ? 268 : 100
  const from = framed(w, h, { x: 1233 - w / 2, y: h - ground - WORLD_GROUND_Y, zoom: 1 }, fit)
  if (!lens) return from
  const to = framed(w, h, lens, fit), at = (key: keyof Home) => lerp(from[key] ?? 0, to[key] ?? 0, lens.k)
  return { x: at('x'), y: at('y'), zoom: at('zoom'), half: at('half'), tall: at('tall'), deep: at('deep') }
}

// ---------- the street ----------
/** Something `depth` behind the street, slid and sized as the game's camera would, its feet on the same ground. */
function layer(g: Ctx, v: View, depth: number, draw: (g: Ctx) => void) {
  const zoom = home.zoom * (v.zoom / home.zoom) ** lerp(1, .6, depth)
  g.save(); g.translate(STAGE.w / 2, STAGE.h / 2); if (v.roll) g.rotate(v.roll * Math.PI / 180); g.translate(0, -v.y * v.zoom); g.scale(zoom, zoom); g.translate(depth * (v.x - home.half) - v.x, 0); draw(g); g.restore()
}
/** The lamp at the crash: out with the blow, back later, not at once. */
const lampAt = (t: number) => t < K.hits ? 1 : t < K.real + .1 ? (1.2 + .3 * Math.sin(flow(t) * 210)) * (1 - ramp(t, K.real - .02, K.real + .05)) : keys(t, [[K.lamp, 0], [K.lamp + .03, .6], [K.lamp + .09, 0], [K.lamp + .17, 0], [K.lamp + .2, .9], [K.lamp + .26, .15], [K.lamp + .36, .1], [K.lamp + .4, 1.25], [K.lamp + .7, 1]])
const others = (t: number, i: number) => { const on = K.lights + [0, 0, .24, .4, .55][i]; return t < .2 + i * .03 ? 1 : keys(t, [[on, 0], [on + .04, .8], [on + .09, .1], [on + .15, 1.2], [on + .5, 1]]) }
const lean = (t: number) => { const d = flow(t) - K.hits; return d < 0 ? 0 : 21 * Math.sin(d * 10.7) * Math.exp(-d * 2.7) }
/** How dark what stands there is, over the game's own colors. */
const night = (t: number) => keys(t, [[K.hits, .52], [K.slow, .64], [K.real, .68], [K.real + .12, .84], [K.lamp + .3, .84], [K.lamp + .5, .74], [K.lights, .7], [K.lights + .5, .62]]) * (1 - calm(t))

function sky(g: Ctx, t: number, v: View) {
  const zoom = home.zoom * (v.zoom / home.zoom) ** .55, floor = STAGE.h / 2 - v.y * v.zoom, high = 1145, f = g.createLinearGradient(0, floor - high * zoom, 0, floor)
  for (const [h, c] of SKY) f.addColorStop(1 - h / high, c)
  g.fillStyle = f; g.fillRect(-20, -20, STAGE.w + 40, STAGE.h + 40)
  const clear = ramp(t, 9.6, 12.2)
  if (clear > 0) for (let i = 0; i < 90; i++) { const x = chanceAt(i * 3.7) * 2100 - 250, h = 330 + chanceAt(i * 7.9) * 720, r = .8 + chanceAt(i * 5.3) ** 3 * 1.4; g.globalAlpha = clear * (.35 + chanceAt(i * 2.3) * .4); g.fillStyle = '#c9cbe6'; g.beginPath(); g.arc(STAGE.w / 2 + (x - 800) * zoom, floor - h * zoom, r * Math.sqrt(zoom), 0, 7); g.fill() }
  g.globalAlpha = 1
}
function clouds(g: Ctx, t: number, v: View) {
  const k = 1 - ramp(t, 8, 12.2), floor = STAGE.h / 2 - v.y * v.zoom
  if (k > 0) for (let i = 0; i < 16; i++) puff(g, 60 + i * 108 + (chanceAt(i) - .5) * 120 + t * (6 + chanceAt(i * 3) * 9) - (1 - k) * 260, floor - (560 + chanceAt(i * 7) * 260) * Math.sqrt(v.zoom), 240 + chanceAt(i * 5) * 150, i % 3 ? '#0d1433' : '#1a2350', .75 * k, i)
}
function post(g: Ctx, art: Street, x: number, deg: number, light: number) {
  g.save(); g.translate(x, 0)
  if (Math.abs(deg) < .05) lay(g, art.post)
  else { // bent: slice over slice, each one turned a little more
    const { image, box: [bx, by, bw, bh] } = art.post, N = 18, each = bh / N
    for (let i = 0; i < N; i++) { g.drawImage(image, 0, image.height * (1 - (i + 1) / N), image.width, image.height / N, bx, by + bh - each - .6, bw, each + 1.2); g.translate(0, -each); g.rotate(deg / N * 1.7 * Math.PI / 180) }
    g.translate(0, bh)
  }
  if (light > 0) { g.globalAlpha = Math.min(1, light); lay(g, art.shine); if (light > 1) { g.globalAlpha = light - 1; lay(g, art.shine) } }
  g.restore()
}
/** Where the bent lamp has its globe. */
const globe = (deg: number): Point => { let x = LAMP, y = 0, a = 0; const each = -GLOBE_Y / 17; for (let i = 0; i < 17; i++) { x += Math.sin(a) * each; y -= Math.cos(a) * each; a += deg / 18 * 1.7 * Math.PI / 180 } return [x, y] }
function ground(g: Ctx, v: View) {
  const x0 = v.x - 1000 / v.zoom, w = 2000 / v.zoom, f = g.createLinearGradient(0, 0, 0, 90)
  for (const [at, c] of [[0, '#5f7137'], [.055, '#48522a'], [.078, '#443522'], [.084, '#68322d'], [.106, '#68322d'], [.112, '#3b2c1d'], [.22, '#352719'], [.36, '#302419'], [1, '#2f2318']] as const) f.addColorStop(at, c)
  g.fillStyle = f; g.fillRect(x0, 0, w, home.deep); g.fillStyle = '#000'; g.fillRect(x0, home.deep, w, 400)
}
/** The windows: they go out one after another with the lamp, and come back the same way. */
function lights(g: Ctx, t: number, v: View, art: Street, behind: boolean) {
  // what the windows, the shops and their signs throw around: all of it goes and comes back at once
  const all = t < K.slow ? 1 : keys(t, [[K.slow, 1], [K.slow + .5, 0], [K.lights + .3, 0], [K.lights + .34, .7], [K.lights + .4, .1], [K.lights + .6, 1]])
  if (all > 0) layer(g, v, behind ? FRONTS : 0, g => { g.save(); g.globalAlpha = all; lay(g, behind ? art.frontsLit : art.nearLit); g.restore() })
  const bright = 1 - calm(t); if (bright <= 0) return
  for (const [i, p] of art.panes.entries()) {
    if (p.depth > 0 !== behind) continue
    const off = K.slow + chanceAt(i * 5.7) * 1.2, on = K.lights + .1 + chanceAt(i * 3.1) * 2.2, k = (t < off ? 1 : t < on ? 0 : ramp(t, on, on + .1)) * bright * (chanceAt(i * 9.7) > .3 ? 1 : .3)
    if (k > .01) layer(g, v, p.depth, g => {
      const { x, y, w, h } = p
      const f = g.createRadialGradient(x + w / 2, y + h * .7, 4, x + w / 2, y + h * .6, h * .9); f.addColorStop(0, '#ffd98e'); f.addColorStop(.5, '#ffb155'); f.addColorStop(1, '#d9782c')
      g.globalAlpha = k * .8; g.fillStyle = f; g.fillRect(x, y, w, h); g.strokeStyle = '#4a2f2a'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(x + w / 2, y); g.lineTo(x + w / 2, y + h); g.moveTo(x, y + h * .49); g.lineTo(x + w, y + h * .49); g.stroke(); g.globalAlpha = 1
      glow(g, x + w / 2, y + h / 2, 120, '#ff9d3a', .2 * k)
    })
  }
}
/** All that stands still, and its lights. */
function scenery(g: Ctx, t: number, v: View, art: Street) {
  const dark = night(t), deg = lean(t), bright = 1 - calm(t)
  sky(g, t, v); veil(g, '#050a20', Math.min(.86, dark * 1.12)); clouds(g, t, v)
  for (const { sheet, depth } of art.hills) layer(g, v, depth, g => lay(g, sheet, 0, (PLATE - home.tall) * depth)) // (far things follow the window's height too)
  veil(g, '#060b22', dark * .55)
  camera(g, v, g => { ground(g, v); lay(g, art.road) }); layer(g, v, FRONTS, g => lay(g, art.fronts)); veil(g, '#060b22', dark * .96); lights(g, t, v, art, true)
  layer(g, v, 0, g => { for (const s of art.near) if (dark > .01) lit(g, s.box, { veil: ['#070d28', dark * .84] }, g => lay(g, s)); else lay(g, s) }); lights(g, t, v, art, false)
  layer(g, v, 0, g => {
    for (const [i, x] of art.lamps.entries()) {
      const first = i === 0, k = first ? lampAt(t) : others(t, i), [gx, gy] = first ? globe(deg) : [x, GLOBE_Y]
      post(g, art, x, first ? deg : 0, k)
      if (k > 0) { glow(g, gx, gy, 420, '#ffb45a', .3 * Math.min(1, k) * bright); glow(g, gx, gy, 62, '#fff2cf', .9 * Math.min(1, k) * bright); beam(g, gx, gy + 4, 90, -gy, 34, 520, '#ffcb86', .62 * Math.min(1, k) * bright); glow(g, gx, 2, 250, '#ffc06a', .42 * k * bright, .12) }
    }
  })
}

// ---------- the tractor and its gate ----------
const tail = (t: number) => { const q = flow(t); return q < K.hits ? lerp(TAIL - 170, 1000, (q / K.hits) ** .92) : TAIL + 78 * Math.exp(-(q - K.hits) * 8) * Math.cos((q - K.hits) * 7) }
const pitch = (t: number) => { const d = flow(t) - K.hits; return d < 0 ? 0 : 4.6 * Math.exp(-d * 5) * Math.abs(Math.sin(d * 9)) + .5 * shaken(t, K.ramp, 6, 5) }
/** The gate, in two halves: the angle of each from straight up (90: level, to the right). */
const DOWN = Math.PI / 2 + Math.asin(-HINGE / (HALF * 2)), FOOT = TAIL + Math.sqrt((HALF * 2) ** 2 - HINGE ** 2)
function gate(t: number): [Point, Point, Point] {
  const open = t < K.falls ? .035 * drop(ramp(t, K.latch, K.latch + .06)) + .02 * shaken(t, K.latch, 9, 6) : 0, k = clamp01((t - K.falls) / (K.ramp - K.falls))
  const one = t < K.falls ? open : lerp(.04, DOWN, drop(clamp01(k / .72))) - .24 * Math.sin(clamp01((k - .72) / .28) * Math.PI), two = t < K.falls ? open : k < .5 ? one - .1 : lerp(one - .1, DOWN, drop((k - .5) / .5)), settle = t > K.ramp ? .05 * Math.abs(shaken(t, K.ramp, 7, 9)) : 0
  const a: Point = [TAIL, HINGE], b: Point = [a[0] + Math.sin(one - settle) * HALF, a[1] - Math.cos(one - settle) * HALF]
  // closed, the second half is folded back on the first
  const fold = k < .5 ? lerp(Math.PI, Math.PI * .92, k * 2) : lerp(Math.PI * .92, 0, drop((k - .5) / .5)), way = two - settle - fold
  return [a, b, t >= K.ramp ? [b[0] + Math.sin(DOWN + settle) * HALF, Math.min(0, b[1] - Math.cos(DOWN + settle) * HALF)] : [b[0] + Math.sin(way) * HALF, b[1] - Math.cos(way) * HALF]]
}
function drawGate(g: Ctx, t: number, wood: (c: string) => string) {
  const [a, b, c] = gate(t)
  for (const [p, q, tint] of [[b, c, '#7d5230'], [a, b, '#8f6038']] as const) {
    const long = Math.hypot(q[0] - p[0], q[1] - p[1]), r = Math.atan2(q[1] - p[1], q[0] - p[0])
    g.save(); g.translate(p[0], p[1]); g.rotate(r); rect(g, wood('#3b2413'), -2, -1, long + 4, 9, 2); rect(g, wood(tint), -2, -2, long + 4, 7, 2); rect(g, wood('#b98450'), -1, -2, long + 2, 1.8, 1)
    for (let i = 1; i < 6; i++) rect(g, wood('#5b3a20'), long * i / 6 - 2, -4.4, 4, 3.4, 1); rect(g, wood('#454b57'), long - 5, -3, 9, 8, 3); g.restore()
  }
}
/** The floor under whoever gets off. */
const floorAt = (x: number) => x < TAIL ? HINGE - 2 : x < FOOT ? lerp(HINGE, 0, (x - TAIL) / (FOOT - TAIL)) - 3 : 0

// ---------- Chi ----------
/** She blinks while the playground opens. */
const WAITS = [13, 15.7, 15.95, 18.6, 21.3, 24.2, 27]
const LYING: Partial<ChiPose> = { squat: 1, lean: 9, wing: -8, far: 24, tail: 14, feet: [[-46, -3, 62], [-62, -2, 60]], neck: [84, 104], head: 6 }
/** The middle of her body in the air. */
const flight = (q: number): Point => { const d = q - K.hits; return [848 + 425 * d, -165 - 752 * d + 1500 * d * d] }
/** Everybody who steps on her. */
const trodden = (t: number) => K.steps.reduce((most, s) => Math.max(most, t > s && t < s + .3 ? (t < s + .08 ? (t - s) / .08 : 1 - (t - s - .08) / .22) : 0), 0)
function chiAt(t: number): ChiPose {
  if (t < K.lands) {
    const q = flow(t), [cx, cy] = q < K.hits ? [tail(t) - 74, -165] : flight(q), turn = keys(t, [[K.hits, 0], [K.slow, -24], [1, -8], [K.real, 22], [K.lands, 14]]), a = turn * Math.PI / 180, flap = t < 1.28 ? 60 + Math.sin(q * 60) * 16 : 40 + Math.sin(t * 38) * 52
    return {
      x: cx - 100 * S * Math.sin(a), y: cy + 100 * S * Math.cos(a), s: S, r: turn, hold: FLAT, squat: .1, lean: 14, puff: 1.1, wing: q < K.hits ? 30 : flap * .3 - 6, far: q < K.hits ? 20 : flap + 22, tail: 16 + Math.sin(q * 40) * 8, feet: [[-52 + Math.sin(q * 34) * 10, -30, 62], [-30 - Math.sin(q * 34) * 12, -40, 44]],
      ...acting<Partial<ChiPose>>(t, [[K.slow, { neck: [2, 6], head: -12, lid: 1, brow: .6 }], [.72, { neck: [2, 6], head: -12, lid: 1, brow: .6 }], [.86, { neck: [4, 2], head: -4, wide: 1.5, look: [.1, 0] }, .06], [.94, { neck: [4, 2], head: -4, wide: 1.4, look: [.1, 0] }], [.99, { neck: [4, 0], head: -4, wide: 1.2, look: [.95, .35] }, .05], [1.12, { neck: [4, 0], head: -4, wide: 1.1, look: [.95, .4] }], [1.18, { neck: [0, -4], head: -10, wide: .9, lid: .4, low: .12, look: [.5, .1] }, .06], [1.32, { neck: [0, -4], head: -10, wide: .9, lid: .42, low: .14, look: [.4, .2] }], [1.38, { neck: [12, 2], head: 14, wide: 2, look: [.35, .72] }, .06], [K.real, { neck: [12, 2], head: 14, wide: 1.6, look: [.55, 1] }], [K.lands, { neck: [26, 30], head: -10, lid: 1 }, .16]]),
    }
  }
  if (t < K.gets) {
    const k = snap((t - K.lands) / (K.rests - K.lands)), step = trodden(t), up = 9 * Math.max(0, Math.sin(clamp01((t - K.ramp) / .2) * Math.PI)), push = (t > K.steps[2] - .04 ? 5 * smooth((t - K.steps[2] + .04) / .1) : 0) * (1 - ramp(t, 8.4, 9.8)), tok = K.eggs.reduce((n, s) => n + (t > s ? Math.exp(-(t - s) * 14) : 0), 0)
    const head = acting<Partial<ChiPose>>(t, [
      [K.lands, { lid: 1, head: 6, neck: [84, 104] }], [2.5, { lid: 1, head: 6, neck: [84, 104] }], [2.62, { lid: .45, look: [.8, 0], head: 6, neck: [84, 104] }, .1], [K.note, { lid: .3, look: [.2, -1], head: 4, neck: [84, 103] }], [K.note + .05, { lid: 1, head: 14, neck: [82, 111] }, .05], [K.note + .3, { lid: .6, look: [.9, .2], head: 6, neck: [84, 104] }, .2],
      [K.lamp + .4, { lid: .75, look: [.9, .2], head: 6, neck: [84, 104] }], [K.ramp, { lid: .5, look: [-.6, -.2], head: 6, neck: [84, 104] }], [K.ramp + .08, { wide: 1.3, look: [-.9, -.2], head: -2, neck: [84, 92] }, .08], [4.34, { wide: .8, look: [-.9, -.4], head: -2, neck: [84, 98] }], [K.steps[0] - .05, { lid: .9, look: [-.6, -.5], head: 6, neck: [84, 104] }, .2],
      [K.steps[1] + .02, { lid: 1, head: 12, neck: [84, 112] }, .06], [K.steps[1] + .4, { lid: .55, look: [.9, -.1], head: 6, neck: [84, 104] }, .2], [K.steps[3] + .02, { lid: 1, head: 14, neck: [84, 112] }, .06], [K.steps[3] + .3, { lid: .8, look: [.9, 0], head: 6, neck: [84, 104] }, .2], [K.ken + .06, { lid: 1, head: 6, neck: [84, 104] }, .06], [K.lights, { lid: .7, look: [.8, -.4], head: 6, neck: [84, 104] }],
      [K.asks + .05, { lid: .3, look: [.8, -.8], head: 2, neck: [84, 100] }], [K.goes + .1, { lid: .4, look: [1, -.3], head: 2, neck: [84, 100] }], [8.8, { lid: .9, look: [1, 0], head: 8, neck: [84, 105] }], [K.eggs[0], { lid: .9, look: [1, 0], head: 8, neck: [84, 105] }], [K.eggs[0] + .09, { wide: 1.4, look: [-.4, 0], head: -8, neck: [80, 84], beak: .5 }, .08], [K.eggs[1], { wide: 1.1, look: [-.8, .2], head: -8, neck: [76, 78], beak: .2 }], [K.eggs[1] + .08, { wide: 1.5, look: [-.9, .2], head: -12, neck: [70, 60], beak: .5 }, .08], [K.gets, { wide: 1.3, look: [-1, .3], head: -8, neck: [60, 48], beak: .15 }],
    ])
    return { ...LYING, x: lerp(1112, CHI, k) + push + tok * 3 + Math.sin(t * 60) * tok, y: -up, s: S, hold: t < K.eggs[0] + .05 ? FLAT : '', sy: (1 - .34 * Math.exp(-(t - K.lands) * 9) * Math.cos((t - K.lands) * 16)) * (1 - step * .24), sx: 1 + .22 * Math.exp(-(t - K.lands) * 9) + step * .12, r: lerp(5, 0, k), puff: .3 + tok * .5, ...head, wing: -8 + step * 26 + up * 3, far: 24 + step * 20 }
  }
  // on her feet, round to see what it was; and, at last, where to
  const turned = t > K.turns && t < K.faces, hop = Math.sin(clamp01((t - K.turns + .12) / .24) * Math.PI) * 12 + Math.sin(clamp01((t - K.faces + .1) / .2) * Math.PI) * 7, look: Partial<ChiPose>[] = [{ neck: [30, 34], head: 30, wide: 1.2, look: [.7, .8], tilt: 0 }, { neck: [36, 44], head: 34, wide: .9, look: [.5, .9], tilt: 40 }]
  return {
    x: CHI, y: -hop, s: S, flip: turned,
    ...acting<Partial<ChiPose>>(t, [
      [K.gets, { ...LYING, squat: 1, neck: [60, 48], head: -8, wide: 1.3, look: [-1, .3] }], [K.turns - .08, { squat: .3, lean: 2, neck: [6, 10], head: 4, wide: 1.2, look: [-.8, .5], wing: 24, far: 24, feet: [[-4, 0], [4, 0]] }, .15], [K.turns + .2, { ...look[0], squat: .2, lean: 10 }, .2], [K.cracks[0] - .04, { ...look[1], squat: .24, lean: 12 }, .14], [K.cracks[0] + .06, { neck: [16, 16], head: 20, wide: 1.6, look: [.7, .9], squat: .16, lean: 4, puff: 1, wing: 16, far: 16 }, .07],
      [K.pops[0], { neck: [22, 26], head: 26, wide: 1.4, look: [.6, .9], squat: .2, lean: 8 }], [K.pops[0] + .08, { neck: [2, -10], head: 14, wide: 1.8, look: [.7, 1], squat: 0, lean: -6, puff: 1.4, wing: 34, far: 34, beak: .5 }, .07], [K.pops[3] + .25, { neck: [10, 8], head: 26, wide: 1, look: [.5, .9], squat: .08, lean: 4 }, .3], [K.faces - .16, { neck: [12, 12], head: 26, lid: .35, low: .25, look: [.4, .8], squat: .1, lean: 5 }], [K.faces + .22, { look: [.35, 0], neck: [2, -3] }, .3], [K.settles - .1, { look: [.25, 0] }, .4],
    ]),
    ...(t > K.settles - .1 ? { lid: blinks(t, WAITS), sy: 1 + .006 * Math.sin((t - K.settles) * 2.6) } : {}),
  }
}

// ---------- who gets off ----------
/** On the ground, from `at` at `x`, `speed` units a second to the right. */
const trot = (t: number, at: number, x: number, speed: number, long = 46): ChiPose => { const d = Math.max(0, t - at), go = x + speed * d; return { x: go, y: floorAt(go), s: S, ...chiWalk(go / (long * .91), long) } }
const steady = (x: number, y = floorAt(x)): ChiPose => ({ x, y, s: S })
/** The white one: a lady. She looks, walks down, and over Chi as over a doormat. */
function white(t: number): ChiPose {
  const [a, b] = K.steps, out = K.hens[0]
  if (t < out + .36) return { ...steady(lerp(846, 896, snap((t - out + .2) / .3))), ...acting<Partial<ChiPose>>(t, [[0, {}], [out - .2, { wide: 1 }], [out + .05, { neck: [16, 4], head: 6, look: [.8, .8] }, .16], [out + .16, { neck: [16, 6], head: 22, look: [.5, 1] }, .08], [out + .3, { neck: [4, -6], head: -6, lid: .4, look: [.6, 0] }, .12]]) }
  if (t < a) { const p = trot(t, out + .36, 896, (1108 - 896) / (a - out - .36), 40); return { ...p, lid: .4, head: (p.head ?? 0) - 8, tail: 12 + (p.tail ?? 0) } }
  if (t < b + .24) { const one = t < b, k = clamp01(one ? (t - a) / (b - a) : (t - b) / .24), x = one ? lerp(1108, 1182, back(k * 1.4)) : lerp(1182, 1262, k); return { ...steady(x, one ? lerp(0, -36, snap(k * 2.2)) : lerp(-36, 0, drop(k)) - Math.sin(k * Math.PI) * 16), lid: .5, head: -8, neck: [2, -4], tail: 14, squat: .2 * Math.sin(k * Math.PI), wing: one ? 4 : 34, far: one ? 4 : 34, feet: [stepOf(k * .5 + (one ? 0 : .5), 40, 24), stepOf(k * .5 + (one ? .5 : 0), 40, 24)] } }
  return { ...trot(t, b + .24, 1262, 330), lid: .3 }
}
/** The brown one: she flies, more or less. */
function brown(t: number): ChiPose {
  const out = K.hens[1], land = K.hens[1] + .64, scared = { wide: 1.4, beak: .5 + Math.sin(t * 40) * .3 }
  if (t < out) return { ...steady(792), wide: 1.1, look: [Math.sin(t * 5) * .8, 0], y: floorAt(792) - 3 * Math.abs(Math.sin(t * 13)) * ramp(t, 3.8, 4.1) }
  if (t < land) { const k = (t - out) / (land - out), flap = 40 + Math.sin(t * 46) * 56; return { ...steady(lerp(792, 1300, k), lerp(floorAt(792), 0, k) - Math.sin(k * Math.PI) * 118), ...scared, r: lerp(-16, 12, k), wing: flap, far: flap + 10, neck: [20, -4], lean: 8, feet: [[-20 + Math.sin(t * 40) * 20, -14, 30], [-10 - Math.sin(t * 40) * 20, -18, 30]], look: [.8, .5] } }
  const p = trot(t, land, 1300, 560, 62); return { ...p, ...scared, neck: [22, 2], lean: 14, wing: 24 + Math.sin(t * 40) * 24, far: 20 + Math.sin(t * 40) * 24 }
}
/** The black one gets a hat, and with it on she finds everything: the ramp, Chi, the way. */
const HATTED = K.hat, BUMP = K.steps[2], DROPS = K.hat - .8
function black(t: number): ChiPose {
  const out = K.hens[2], [, , c, d] = K.steps
  if (t < HATTED) return { ...steady(lerp(738, 893, snap((t - out + .34) / .4))), ...acting<Partial<ChiPose>>(t, [[0, { wide: .6 }], [out + .02, { wide: 1.2, neck: [10, 6], head: 24, look: [.4, 1] }, .2], [out + .2, { wide: 1.4, neck: [-8, -4], head: 4, look: [.7, .8], lean: -6 }, .1], [HATTED - .04, { wide: 1.2, neck: [6, 0], head: 14, look: [.6, .9] }]]) }
  if (t < BUMP) { // down the ramp sitting
    const k = clamp01((t - HATTED - .18) / (BUMP - HATTED - .22)), x = lerp(893, 1108, drop(k) * .5 + k * .5), on = x > TAIL + 8 && x < FOOT - 10
    return { ...steady(x), y: floorAt(x) + 4 * Math.min(1, k * 8), r: on ? lerp(0, 30, clamp01(k * 5)) : lerp(30, 0, clamp01((x - FOOT + 10) / 30)), squat: k > 0 ? .8 : .5 * Math.exp(-(t - HATTED) * 5), neck: [0, 16 * Math.exp(-(t - HATTED) * 8)], wing: k > 0 ? 40 + Math.sin(t * 50) * 26 : 8, far: k > 0 ? 40 + Math.sin(t * 50) * 26 : 8, feet: k > 0 ? [[34, -16, -40], [26, -12, -40]] : undefined }
  }
  if (t < d + .22) { const one = t < d, k = clamp01(one ? (t - c) / (d - c) : (t - d) / .22), x = one ? lerp(1108, 1184, k) : lerp(1184, 1250, k); return { ...steady(x, one ? lerp(0, -36, snap(k * 2)) : lerp(-36, 0, drop(k))), r: Math.sin(t * 24) * 5, squat: .2, feet: [stepOf(k * .5 + (one ? 0 : .5), 36, 26), stepOf(k * .5 + (one ? .5 : 0), 36, 26)], wing: 14, far: 14 } }
  const p = trot(t, d + .22, 1250, 235, 34); return { ...p, r: Math.sin(t * 9) * 3.5, neck: [0, 0], head: 0 }
}
const HENS = [[0, white], [1, brown], [2, black]] as const satisfies readonly (readonly [Kind, (t: number) => ChiPose])[]
/** The hat over her eyes, in her own space. */
const hatOn = (g: Ctx, t: number) => { const p = black(t), wob = Math.sin(t * 11) * 3; g.save(); g.translate(p.x, p.y); g.rotate((p.r ?? 0) * Math.PI / 180); g.scale(S, S); g.translate(46 + (p.neck?.[0] ?? 0), -190 + (p.squat ?? 0) * 40 + (p.neck?.[1] ?? 0)); g.rotate((6 + wob) * Math.PI / 180); g.scale(1.25, 1.25); topHatAlone(g); g.restore() }
const falling = (t: number) => { const k = clamp01((t - DROPS) / (HATTED - DROPS)); return { x: lerp(820, 893 + 22, k) + Math.sin(k * 9) * 46 * (1 - k), y: lerp(-520, floorAt(893) - 96, k), r: Math.sin(k * 9 + 1.3) * 26 * (1 - k) } }

// ---------- Ken ----------
const RAIL = -188, LANDING = 1322
function kenAt(t: number): KenPose {
  if (t < K.leaps) { const x = lerp(596, 902, smooth((t - K.rail) / (K.leaps - K.rail)) * .4 + clamp01((t - K.rail) / (K.leaps - K.rail)) * .6); return { x, y: RAIL, s: S, ...kenRun(x / 46), look: [.7, .1] } }
  if (t < K.ken) { const k = (t - K.leaps) / (K.ken - K.leaps); return { x: lerp(902, LANDING, k), y: lerp(RAIL, 0, k) - Math.sin(k * Math.PI) * 92, s: S, r: lerp(-10, 14, k), lean: 18, head: -14, ears: .5, near: [30, -26], far: [38, -20], tail: 40, wag: 8, feet: k < .55 ? [[-44, 4, 50], [-28, 2, 44]] : [[14, -4, -20], [26, -8, -20]], look: [.6, .5] } }
  if (t < K.goes) {
    const shake = ramp(t, K.shakes, K.shakes + .06) * (1 - ramp(t, K.shakes + .34, K.shakes + .44)), w = Math.sin(t * 66), to = t > K.asks - .06, turn = Math.sin(clamp01((t - K.asks + .14) / .18) * Math.PI) * 9, passer = clamp01((black(t).x - LANDING + 60) / 200)
    return {
      x: LANDING + w * 3 * shake, y: -turn, s: S, flip: to, sx: 1 - .1 * shake * Math.abs(w), r: w * 5 * shake,
      ...acting<Partial<KenPose>>(t, [[K.ken, { squat: .75, lean: 26, head: 8, ears: .9, near: [16, 26], far: [22, 20], tail: 30, feet: [[-6, 0], [14, 0]] }], [K.ken + .2, { squat: 0, lean: 0, ears: .2 }, .18], [K.shakes, { squat: .2, lean: 14, head: 10, lid: 1, ears: .6 }, .08], [K.shakes + .4, { squat: .14, lean: 10, head: 8, lid: 1, ears: .6 }], [K.shakes + .5, { ears: 0, look: [.5, .1], smile: .3 }, .08], [K.asks - .1, { ears: 0, look: [.9, .3], smile: .1, wide: .5, lift: .6, head: 4 }], [K.asks + .06, { look: [.7, .9], head: 16, lean: 8, smile: .7, lid: .25, near: [14, -4], far: [10, -4] }, .1], [K.asks + .24, { look: [.7, .8], head: 8, lean: 2, smile: .8, lid: .4, lift: .7, near: [26, -22], far: [22, -20], neck: [0, 3] }, .1], [K.goes, { look: [.6, .4], head: 0, smile: .5, lid: .3 }, .16]]),
      ...(!to && t > K.shakes + .5 ? { look: [lerp(-.4, 1, passer), .5] as Point } : {}),
    }
  }
  const d = t - K.goes, x = LANDING + 470 * d + 260 * Math.min(.5, d) ** 2; return { x, y: 0, s: S, ...kenRun(x / 46), look: [.7, .1] }
}

// ---------- the eggs ----------
const ROW = [1106, 1083, 1060, 1037] as const, HATCH = [1100, 1074, 1046, 1018] as const
function eggAt(t: number, i: number) {
  const hit = K.eggs[i], from = hit - .5, x0 = 902, end: number = ROW[i], up = 8.4
  if (t < from) return { x: x0 - 26 * (1 - ramp(t, from - .5, from)), y: HINGE - up, r: -ramp(t, from - .5, from) * -60, on: t > from - .5 }
  const k = clamp01((t - from) / .5), after = t - hit, x = after < 0 ? lerp(x0, end, k * k * .55 + k * .45) : end - 7 * Math.exp(-after * 7) * Math.abs(Math.sin(after * 15)) + K.eggs.slice(i + 1).reduce((n, s) => n + (t > s ? 2.4 * Math.exp(-(t - s) * 16) : 0), 0)
  const hop = after < 0 && x > FOOT - 8 ? 7 * Math.abs(Math.sin(clamp01((x - FOOT + 8) / Math.max(6, end - FOOT + 8)) * Math.PI)) : 0, rock = t > K.cracks[i] - .3 && t < K.pops[i] ? Math.sin(t * 62 + i) * 9 : 0
  return { x, y: floorAt(x) - (x > FOOT ? up : up - 1) - hop, r: (x - x0) * 6.4 + (after > 0 ? 9 * shaken(t, hit, 5, 5) : 0) + rock, on: true }
}
/** What they do while nothing happens: a peck, a look up, now one, now another. */
function idle(t: number, i: number): Partial<ChickPose> {
  const long = 2.1 + i * .43, n = Math.floor((t - 12.9) / long), d = t - 12.9 - n * long, k = Math.sin(clamp01(d / .5) * Math.PI)
  return t < 12.9 || k <= 0 ? {} : chanceAt(n * 5.3 + i * 2.7) > .45 ? { head: 34 * k, neck: [8 * k, 20 * k], squat: .3 * k } : { head: -20 * k, neck: [0, -6 * k] }
}
function chickAt(t: number, i: number): ChickPose {
  const at = K.pops[i], d = t - at, x0 = HATCH[i], go = K.pops[3] + .28 + i * .07, there = CHI + BROOD[i].x, far = Math.abs(there - x0), long = .22 + far / 260, k = clamp01((t - go) / long), x = lerp(x0, there, smooth(k)), run = k > 0 && k < 1
  return {
    x, y: floorAt(x) + (d < .3 ? -Math.sin(clamp01(d / .3) * Math.PI) * 17 : run ? -Math.abs(Math.sin(t * 30 + i)) * 2.4 : -Math.max(0, Math.sin((t - at) * 21)) * 3 * (d < .85 && i % 2 ? 1 : 0)), s: S * .42 * lerp(.55, 1, snap(d / .16)), flip: run ? there < x0 : false,
    ...acting<Partial<ChickPose>>(t, [[at, { squat: .8, wing: 60, neck: [0, 12] }], [at + .16, { squat: 0, wing: 70, neck: [0, -14], beak: 1 }, .1], [at + .34, { squat: .7, wing: 10, neck: [2, 6] }, .1], [at + .5, { neck: [0, -12], head: -26, beak: i % 2 ? .9 : .2 }, .12], [go - .1, { neck: [0, -12], head: -26 }], [go, { head: 0 }, .1], [go + long, { head: 0 }], [go + long + .2, i ? { head: -14, neck: [0, -6] } : { head: 20, neck: [6, 14] }, .14], [12.6, i ? {} : { head: 8 }, .3]]),
    lid: blinks(t, [at + .55 + i * .13, 11.8 + i * .17]), ...(run ? { lean: 12, wing: 20 + Math.sin(t * 50) * 20, feet: [stepOf(x / 11, 30, 18), stepOf(x / 11 + .5, 30, 18)] as const } : {}), cap: i === 2 ? ramp(t, 12, 12.3) : undefined, ...idle(t, i),
  }
}

// ---------- the camera ----------
/** Where her eye is while she flies. */
function eyeOf(t: number): Point { const p = chiAt(t), [x, y] = chiHead(p, [54, -191]), a = (p.r ?? 0) * Math.PI / 180; return [p.x + S * (x * Math.cos(a) - y * Math.sin(a)), p.y + S * (x * Math.sin(a) + y * Math.cos(a))] }
function viewAt(t: number): View {
  if (t < K.slow) return { x: lerp(956, 1000, t / K.slow), y: -230, zoom: lerp(1.3, 1.38, t / K.slow) }
  const [cx, cy] = flight(Math.min(flow(t), .75)), near = snap((t - K.slow) / .3), into = smooth((t - .74) / .13) * (1 - smooth((t - 1.33) / .15))
  if (t < K.real) { const [ex, ey] = eyeOf(t); return { x: lerp(1000, lerp(cx + 26, ex + 12, into), near), y: lerp(-230, lerp(cy - 10, ey + 4, into), near), zoom: Math.exp(lerp(Math.log(1.38), Math.log(3.3), near) + into * .84) + (t - K.slow) * .2, roll: -3.4 * near + (t - K.slow) * 3 } }
  const [rx, ry] = flight(flow(K.real)), from = 3.3 + (K.real - K.slow) * .2, fall = smooth((t - K.real) / (K.lands - K.real))
  if (t < K.lands) return { x: lerp(rx + 26, 1158, fall), y: lerp(ry - 10, -74, drop(fall)), zoom: lerp(from, 2.9, fall), roll: lerp(.44, 0, fall) }
  return shots(t, [
    [K.lands, { x: 1158, y: -74, zoom: 2.9 }], [2.4, { x: 1196, y: -66, zoom: 3.05 }, .5], [K.note + .1, { x: 1200, y: -64, zoom: 3.15 }], [K.falls + .1, { x: 1086, y: -114, zoom: 2.28 }, .85], [K.ramp + .1, { x: 1086, y: -114, zoom: 2.28 }], [4.7, { x: 1098, y: -124, zoom: 2.2 }, .7],
    [K.rail - .1, { x: 1128, y: -120, zoom: 2.24 }, 1], [K.leaps, { x: 1048, y: -196, zoom: 2.06 }, .5], [K.ken + .06, { x: 1232, y: -112, zoom: 2.3 }, .5], [K.goes, { x: 1262, y: -96, zoom: 2.6 }, 1.3], [K.goes + .2, { x: 1262, y: -96, zoom: 2.6 }], [K.eggs[1] - .02, { x: 1118, y: -64, zoom: 3.3 }, .8], [K.pops[3], { x: 1112, y: -62, zoom: 3.6 }, 1.3], [K.settles, home, 1.6],
  ])
}

// ---------- the shot ----------
const mix = (a: string, b: string, k: number) => `#${[1, 3, 5].map(i => Math.round(lerp(parseInt(a.slice(i, i + 2), 16), parseInt(b.slice(i, i + 2), 16), k)).toString(16).padStart(2, '0')).join('')}`
/** The colored notes that followed the tractor: they stop, turn gray and fall like stones. */
const STONES = [{ x: 1246, y: -430, at: K.note - .26, rest: 1290, color: '#ffe14a' }, { x: 1092, y: -350, at: 2.9, rest: 1086, color: '#4ec9ff' }, { x: 992, y: -392, at: 3.02, rest: 984, color: '#ff7ad1' }, { x: 1350, y: -372, at: 3.1, rest: 1356, color: '#7be07b' }] as const
function stones(g: Ctx, t: number) {
  if (t > 4.9) return
  for (const [i, n] of STONES.entries()) {
    const q = flow(t), sway = (q - K.hits) * 90 * Math.exp(-(q - K.hits) * 3), color = mix(n.color, '#6c7180', ramp(t, .5, 1.7)), d = t - n.at, top = i === 0 ? -34 : -4, long = Math.sqrt((top - n.y) / 1900)
    if (d < 0) { note(g, n.x + sway - 20, n.y + Math.sin(t * 2 + i) * 5 * (1 - ramp(t, .5, 1.5)), .62, color, Math.sin(i * 3) * .3, i === 1); continue }
    const e = d - long, k = clamp01(e / .3), x = e < 0 ? n.x : lerp(n.x, n.rest, k), y = e < 0 ? n.y + 1900 * d * d : lerp(top, -4, k * k) - Math.sin(k * Math.PI) * (i === 0 ? 34 : 13), r = e < 0 ? .1 : lerp(.1, i % 2 ? -1.45 : 1.5, back(k))
    g.save(); g.globalAlpha = 1 - ramp(t, 4, 4.8); note(g, x, y, .62, color, r, i === 1); g.restore()
  }
}
/** Water thrown up from the ground at the second `at`. */
function spray(g: Ctx, t: number, at: number, x: number, many: number, { along = 0, up = 300, wide = 200, size = 1, from = 0 } = {}) {
  const d = t - at; if (d < 0 || d > .9) return
  for (let i = 0; i < many; i++) { const a = chanceAt(i * 3.1 + at) * 2 - 1, b = .3 + chanceAt(i * 7.7 + at) * .8, px = x + a * from + (a * wide + along) * d, py = -b * up * d + 620 * d * d; if (py > 2) continue; g.globalAlpha = clamp01(1.1 - d * 1.5) * .8; line(g, i % 3 ? '#cfdcff' : '#ffffff', (1 + chanceAt(i * 5) * 1.8) * size, [px, py], [px - (a * wide + along) * .018, py + (b * up - 1240 * d) * .02]) } g.globalAlpha = 1
}

export function arrival(g: Ctx, t: number, { street: art }: { street: Street }, lens: Lens | null = null) {
  home = homeAt(t, lens)
  const q = flow(t), hush = calm(t), wet = storm(t), slowed = smooth((t - K.slow) / .16) * smooth((K.real - t) / .1)
  const shake = 15 * Math.exp(-Math.max(0, t - K.hits) * 7) * (t > K.hits && t < .6 ? 1 : 0) + 9 * Math.exp(-Math.max(0, t - K.lands) * 8) * (t > K.lands ? 1 : 0) + 10 * Math.exp(-Math.max(0, t - K.ramp) * 8) * (t > K.ramp ? 1 : 0)
  const v = t >= K.settles ? home : held(viewAt(t), t, .8 * (1 - hush), shake), lamp = lampAt(t), bright = 1 - hush, [lx, ly] = globe(lean(t))
  if (slowed > .02) { scenery(g, t, v, art); through(g, lerp(1, .11, slowed), g => scenery(g, t, v, art)) } else scenery(g, t, v, art)
  // the light on whoever is there
  const lightAt = (x: number, y: number): Light | undefined => {
    if (bright < .01) return undefined
    const near = Math.exp(-(((x - lx) / 330) ** 2)) * lamp, from = Math.atan2(ly - y, lx - x) * 180 / Math.PI, second = Math.exp(-(((x - 1790) / 420) ** 2)) * others(t, 1)
    return { veil: ['#0a1130', (t < K.hits ? .4 : lerp(.62, .3, Math.min(1, near + second))) * bright], key: [near >= second ? '#ffbf6e' : '#ffc67c', (.1 + .42 * Math.max(near, second)) * bright, near >= second ? from : -20], rim: [near + second > .16 ? '#ffe3b0' : '#8ea6f0', (near + second > .16 ? Math.min(1, .5 + .4 * Math.max(near, second)) : .8) * bright, 2.6] }
  }
  const cast = (at: { x: number; y: number }, draw: (g: Ctx, tone?: (c: string) => string) => void, box?: readonly [number, number, number]) => {
    if (slowed > .5) { inLight(g, { x: at.x, y: at.y, s: S }, against, g => draw(g, black), ...(box ?? [230, 330, 60])); return }
    const light = lightAt(at.x, at.y - 40); if (light) inLight(g, { x: at.x, y: at.y, s: S }, light, g => draw(g), ...(box ?? [230, 330, 60])); else draw(g)
  }
  /** Against the lamp, while time stands still: a black shape, and an eye in it. */
  const against: Light = { rim: ['#ffe2a6', .95, 3], key: ['#ffb45c', .34, -78] }, black = (c: string) => c === '#fff8e1' || c === '#ffffff' ? c : '#17111f'
  const wood = (c: string) => { const k = Math.min(.7, night(t) * .95) * (1 - .3 * Math.min(1, lamp)); return mix(c, '#0a1026', k) }
  camera(g, v, g => {
    // what the crash throws up behind them
    if (t > K.hits && t < 1.9) { const [gx, gy] = globe(lean(t)); glow(g, gx, gy, 460, '#ffc47a', .42 * Math.min(1, lamp)); for (let i = 0; i < 46; i++) { const d = q - K.hits, a = chanceAt(i * 3.3) * TAU, l = (180 + chanceAt(i * 5.9) * 620), x = gx + Math.cos(a) * l * d, y = gy + Math.sin(a) * l * d + 520 * d * d, k = clamp01(1 - d / (.4 + chanceAt(i) * .4)); g.globalAlpha = Math.min(1, k * 1.8); line(g, i % 3 ? '#ffcf6a' : '#fff6d8', 1.2 + 2 * k, [x, y], [x - Math.cos(a) * l * .03, y - Math.sin(a) * l * .03 - 520 * d * .03]) } g.globalAlpha = 1 }
    stones(g, t)
    shade(g, T + 400 + tail(t) - TAIL, 3, 470, 9, .55)
    const x = tail(t) - TAIL + T, r = pitch(t)
    const inside = (g: Ctx) => {
      // out of the tractor's own space, back to the street's: who rides it walks out of it
      g.save(); g.translate(400, 300); g.scale(-1, 1); g.translate(-400 - x, 0)
      const box = tail(t) - TAIL
      g.save(); g.translate(box, 0); drawGate(g, t, wood); g.restore()
      for (const [i, [kind, act]] of HENS.entries()) {
        const jolt = q < K.hits ? 0 : 46 * Math.exp(-(q - K.hits) * 4), place = (t: number): ChiPose => { const p = act(t); return p.x < TAIL && t < K.hens[i] - .3 ? { ...p, x: p.x + box + jolt * (1 - i * .2), r: jolt * .5, wide: t < 1.8 ? 1.4 : p.wide, beak: t < 1.8 ? .7 : p.beak, wing: jolt * 1.3, far: jolt * 1.3 } : p }, p = place(t)
        if (p.x > 1900) continue
        if (p.x > FOOT - 20) shade(g, p.x, 1.5, 44, 4, .5 * clamp01(1 + p.y / 120)); cast(p, (g, tone) => { hen(g, kind, t, place, tone, v.zoom > 1.6); if (kind === 2 && t > HATTED) hatOn(g, t) })
      }
      if (t < K.hits + .1) cast(chiAt(t), g => chi(g, t, chiAt))
      for (let i = 3; i >= 0; i--) { const e = eggAt(t, i); if (e.on && t < K.pops[i] && e.x < TAIL + 4) cast({ x: e.x, y: e.y + 10 }, g => egg(g, e.x, e.y, .52, e.r)) }
      g.restore()
    }
    const body: Light | undefined = bright < .01 ? undefined : { veil: [slowed > .5 ? '#17111f' : '#0a1130', slowed > .5 ? .9 : (t < K.hits ? .3 : lerp(.7, .42, Math.min(1, lamp))) * bright], key: ['#ffbf6e', (slowed > .5 ? .1 : .2) * Math.min(1, lamp) * bright, -60], rim: [lamp > .2 ? '#ffe3b0' : '#7f98e6', .65 * bright, 3] }
    tractor(g, t, x, -Math.sin(r * Math.PI / 180) * 330, 1, { on: true, flip: true, r, turned: q < K.hits ? -t * 26 : 0, light: body }, inside)
    if (t > DROPS && t < HATTED) { const h = falling(t); g.save(); g.translate(h.x, h.y); g.rotate(h.r * Math.PI / 180); g.scale(S * 1.25, S * 1.25); topHatAlone(g, wood); g.restore() }
    // the wheels lock: water
    for (const [i, wx] of [810, 710, 440, 270].entries()) { spray(g, q, .02 + i * .01, x + wx, 34, { along: 620, up: 330, wide: 160, size: 1.3, from: 30 }); spray(g, q, K.hits, x + wx, 22, { along: 240, up: 260, wide: 300, from: 30 }) }
    const d = t - K.ramp; if (d > 0 && d < .7) for (let i = 0; i < 9; i++) puff(g, FOOT + (i - 3) * 22 + (i - 3) * 60 * d, -8 - 34 * d * chanceAt(i), 14 + 60 * Math.sqrt(d), '#8b97b8', .34 * (1 - d / .7) * bright, i); spray(g, t, K.ramp, FOOT, 34, { up: 260, wide: 420, from: 20 })
  })
  camera(g, v, g => {
    // Ken, along the rail and over everybody
    if (t > K.rail && kenAt(t).x < 2000) { const p = kenAt(t); if (t > K.leaps) shade(g, p.x, 1.5, 60, 5, .55 * clamp01(1 + p.y / 160)); cast(p, g => ken(g, t, kenAt, undefined, { close: v.zoom > 1.6 }), [280, 330, 60]); const s = t - K.shakes; if (s > 0 && s < .7) for (let i = 0; i < 40; i++) { const a = chanceAt(i * 3.7) * TAU, b = s - chanceAt(i * 1.9) * .36, l = 170 + chanceAt(i * 5.1) * 260; if (b < 0) continue; g.globalAlpha = clamp01(1 - b * 3) * .8; line(g, '#d9e5ff', 1.6, [LANDING + Math.cos(a) * (24 + l * b), -62 + Math.sin(a) * (34 + l * b * .7) + 420 * b * b], [LANDING + Math.cos(a) * (18 + l * b), -62 + Math.sin(a) * (30 + l * b * .7) + 420 * b * b]) } g.globalAlpha = 1 }
    spray(g, t, K.ken, LANDING, 26, { up: 200, wide: 380, from: 14 })
    // what is left on the ground
    const gun = t > K.eggs[0] + .05, slip = clamp01((t - K.eggs[0] - .05) / .16)
    if (gun) { shade(g, GUN.x, 1, 34, 3.4, .5); cast({ x: GUN.x, y: 0 }, g => gunDown(g, lerp(1240, GUN.x, slip), lerp(-20, GUN.y, drop(slip)) - 5 * Math.sin(clamp01((slip - .6) / .4) * Math.PI), .62, lerp(10, 0, slip)), [120, 160, 40]) }
    for (let i = 3; i >= 0; i--) { const e = eggAt(t, i); if (e.on && t < K.pops[i] && e.x >= TAIL + 4) { shade(g, e.x, floorAt(e.x) + 1, 11, 2, .45); cast({ x: e.x, y: e.y + 10 }, g => egg(g, e.x, e.y, .52, e.r, clamp01((t - K.cracks[i]) / .14)), [60, 90, 50]) } }
    feathers(g, q, K.hits + .02, 900, -190, 22, { spread: 260, up: 210, life: 2.6, size: .62, floor: -2 });
    if (t > K.hits + .1) { const p = chiAt(t), low = t > K.lands; if (low) shade(g, p.x + (t < K.gets ? 26 : 0), 1.5, t < K.gets ? 74 : 44, 5, .6); cast(p, (g, tone) => chi(g, t, chiAt, tone, { close: v.zoom > 1.5 }), [300, 330, 90]) }
    for (const [i, x] of HATCH.entries()) {
      const d = t - K.pops[i]; if (d < 0) continue
      const p = chickAt(t, i); shade(g, p.x, 1, 13, 2.2, .45 * clamp01(1 + p.y / 30))
      // the two halves: one stays, one flies
      const gone = 1 - ramp(t, 12, 12.6); g.save(); g.globalAlpha = gone; g.translate(x - 3, floorAt(x) - 14); shell(g, false, wood, .3); g.restore()
      if (i !== 2) { const k = clamp01(d / .5), px = x + (i % 2 ? -34 : 30) * k, py = floorAt(x) - 20 - 46 * Math.sin(k * Math.PI) + 18 * k; g.save(); g.globalAlpha = gone; g.translate(px, Math.min(-1, py)); g.rotate((i % 2 ? -1 : 1) * k * 3); shell(g, true, wood, .28); g.restore() }
      cast(p, g => chick(g, t, t => chickAt(t, i), STYLES[i]), [60, 110, 30])
      if (d < .3) for (let n = 0; n < 7; n++) { const a = -Math.PI * (n + .5) / 7; line(g, '#fff3d6', 1.5 * (1 - d / .3), [x + Math.cos(a) * (14 + 70 * d), -16 + Math.sin(a) * (14 + 70 * d)], [x + Math.cos(a) * (19 + 84 * d), -16 + Math.sin(a) * (19 + 84 * d)]) }
    }
    // where it hurts: little marks when an egg knocks, when a foot comes down
    for (const s of K.eggs) { const d = t - s; if (d > 0 && d < .2) for (const a of [-2.3, -1.6, -.9]) line(g, '#fff3d6', 1.8 * (1 - d / .2), [1118 + Math.cos(a) * (12 + 80 * d), -18 + Math.sin(a) * (12 + 80 * d)], [1118 + Math.cos(a) * (18 + 100 * d), -18 + Math.sin(a) * (18 + 100 * d)]) }
    feathers(g, t, K.lands, 1130, -16, 16, { spread: 130, up: 120, life: 3, size: .6, floor: -2 }); feathers(g, t, K.hens[1] + .1, 930, -150, 12, { spread: 170, up: 90, life: 2.6, size: .55, colors: ['#a65c2e', '#d79a62', '#7d4220'], floor: -2 })
    for (const s of K.steps) feathers(g, t, s, 1160, -36, 4, { spread: 60, up: 60, life: 1.5, size: .5, floor: -2 })
    spray(g, t, K.lands, 1130, 60, { along: 240, up: 330, wide: 420, size: 1.2, from: 24 }); if (t > K.lands && t < K.rests + .3) for (let i = 0; i < 6; i++) spray(g, t, K.lands + .05 * i + .03, lerp(1150, 1236, snap(i / 6)), 9, { along: 260, up: 150, wide: 120, from: 8 })
    if (wet > .02) splashes(g, t, [v.x - 900 / v.zoom, -1, 1800 / v.zoom, 8], Math.round(60 * wet), { size: .5, strength: wet * .9 * (1 - slowed) })
  })
  const floor = STAGE.h / 2 + (5 - v.y) * v.zoom
  mirror(g, t, floor, 210, { alpha: .42 * (1 - ramp(t, 9, 12.2)), wave: 4 * wet + 1.4, squeeze: 1.5 })
  // the drops that hang in the air
  if (slowed > .02) for (let i = 0; i < 120; i++) { const near = chanceAt(i * 9.1) ** 2, k = .5 + near * 2.4, x = ((chanceAt(i * 3.1) * 2100 - (v.x - 900) * v.zoom * k * .5 - q * 200 * k) % 2100 + 2100) % 2100 - 250, y = ((chanceAt(i * 5.7) * 1100 + q * 1500 * k) % 1100) - 100, r = 1.5 + near * 9; g.globalAlpha = slowed * lerp(.75, .3, near); g.fillStyle = '#bcd0ff'; g.beginPath(); g.ellipse(x, y, r * .8, r * 1.15, .14, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(x - r * .25, y - r * .35, r * .26, r * .34, 0, 0, 7); g.fill() }
  g.globalAlpha = 1
  const falls = wet * (1 - slowed)
  if (falls > .01) { rain(g, t, 0, { pan: v.x * v.zoom, strength: falls }); rain(g, t, 1, { pan: v.x * v.zoom, strength: falls }); rain(g, t, 2, { pan: v.x * v.zoom, strength: falls * wet }) }
  // the blow itself
  const hit = t - K.hits; if (hit >= 0 && hit < .3) veil(g, '#eef3ff', hit < .045 ? .96 : .7 * Math.exp(-(hit - .045) * 22))
  vignette(g, .66 * bright + .2 * slowed); bars(g, 1 - ramp(t, K.opens, K.opens + .6))
}
