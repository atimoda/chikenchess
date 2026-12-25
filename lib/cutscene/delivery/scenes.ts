// "A entrega", the cutscene that opens Dortmund 1966, shot by shot. No narrator and no word: the envy, the loss and the
// rescue are told by where each one looks. Every scene only reads its own time.
import { drawTractorBack, drawTractorFront } from '@/components/pigchicken/draw/tractor'
import { TRACTOR_BOX, defaultTractor } from '@/lib/pigchicken/tractor'
import type { TractorSeen } from '@/lib/pigchicken/tractor-store'
import { put, type Sprite } from '../sprites'
import { STAGE, blinkAt, chanceAt, clamp01, keys, lerp, linear, ramp, type Ctx, type Scene } from '../timeline'
import type { DeliveryArt } from './art'

const TAU = Math.PI * 2, { w: W, h: H } = STAGE
const frameOf = <T,>(list: readonly T[], phase: number) => list[((Math.floor(phase * list.length) % list.length) + list.length) % list.length]
const breath = (t: number, seconds = 3) => Math.sin(t / seconds * TAU)

/** The camera: what is at `x, y` of the scene goes to the middle of the stage, `zoom` times bigger. */
function camera(g: Ctx, x: number, y: number, zoom: number, draw: () => void, turn = 0) {
  g.save()
  g.translate(W / 2, H / 2); if (turn) g.rotate(turn * Math.PI / 180); g.scale(zoom, zoom); g.translate(-x, -y)
  draw()
  g.restore()
}
/** Rain over the box `x, y, w, h`: always the same drops for the same instant. */
function rain(g: Ctx, t: number, count: number, alpha: number, [x, y, w, h]: readonly number[] = [0, 0, W, H], length = 50, seed = 0) {
  g.save()
  g.beginPath(); g.rect(x, y, w, h); g.clip()
  g.strokeStyle = '#cfe0ff'; g.lineWidth = 1.8; g.lineCap = 'round'; g.globalAlpha *= alpha
  g.beginPath()
  for (let i = 0; i < count; i++) {
    const a = chanceAt(seed + i), b = chanceAt(seed + i + .37), long = length * (.5 + b), speed = 900 + b * 500, span = h + 160
    const py = y - 80 + (a * span + t * speed) % span, px = x + chanceAt(seed + i + .71 + Math.floor((a * span + t * speed) / span)) * (w + 100)
    g.moveTo(px, py); g.lineTo(px - long * .22, py + long)
  }
  g.stroke()
  g.restore()
}
/** Rings where the drops land. */
function ripples(g: Ctx, t: number, count: number, y: number, h: number) {
  g.save(); g.strokeStyle = '#a9c0ec'; g.lineWidth = 2
  for (let i = 0; i < count; i++) {
    const cycle = t * 1.4 + chanceAt(i + 40), n = Math.floor(cycle), k = cycle - n
    g.globalAlpha = .35 * (1 - k)
    g.beginPath(); g.ellipse(chanceAt(i + n * 7.3) * W, y + chanceAt(i + n * 3.1 + .5) * h, 6 + k * 30, 1.5 + k * 5, 0, 0, TAU); g.stroke()
  }
  g.restore()
}
const cover = (g: Ctx, color: string, alpha: number) => { if (alpha <= 0) return; g.save(); g.globalAlpha = Math.min(1, alpha); g.fillStyle = color; g.fillRect(-W, -H, W * 3, H * 3); g.restore() }
const vignette = (g: Ctx, art: DeliveryArt) => put(g, art.city.vignette, 0, 0)

type Tractor = { on?: boolean; moving?: boolean; turned?: number; flip?: boolean; r?: number; turnX?: number; night?: boolean }
/** The game's own tractor, its wheels on the ground at `y` and its left end at `x`; `inside` draws the riders in its box. */
function tractor(g: Ctx, t: number, x: number, y: number, s: number, { on = false, moving = false, turned = 0, flip = false, r = 0, turnX = 1 }: Tractor, inside: () => void = () => {}) {
  const seen: TractorSeen = { box: { id: 'cutscene', x: 0, y: 0, w: TRACTOR_BOX.w, h: TRACTOR_BOX.h, params: defaultTractor() }, off: 0, vx: moving ? 200 : 0, mode: on ? 'idle' : 'off', driver: null, wait: -1 }
  g.save()
  g.translate(x + TRACTOR_BOX.w * s / 2, y); g.rotate(r * Math.PI / 180); g.scale((flip ? -s : s) * turnX, s); g.translate(-TRACTOR_BOX.w / 2, -TRACTOR_BOX.h)
  drawTractorBack(g, seen, 0, t); inside(); drawTractorFront(g, seen, 0, t, turned)
  g.restore()
}
/** The other hens of the trailer, and Chi when she is in it. */
function hens(g: Ctx, art: DeliveryArt, t: number, { chi = true, scared = false } = {}) {
  const rest = scared ? art.chi.nightCrouch : art.chi.night
  put(g, rest, 215, 190 + breath(t + .4, 1.7) * 1.2, .44, { flip: true }); put(g, art.chi.nightCrouch, 300, 192, .46); put(g, rest, 385, 190 + breath(t + 1.1, 1.9) * 1.2, .44, { flip: scared })
  if (chi) put(g, art.chi.idle, 118, 190 + breath(t, 2) * 1.5, .52)
}
const plume = (g: Ctx, art: DeliveryArt, x: number, y: number, t: number, from: number, size: number, count = 7) => {
  for (let i = 0; i < count; i++) {
    const age = t - from - i * .05
    if (age < 0 || age > 3) continue
    put(g, art.city.smoke, x + (chanceAt(i) - .5) * size * (1 + age), y - age * 60 - chanceAt(i + 9) * size * .5, size / 130 * (.6 + age * .5), { alpha: .5 * (1 - age / 3) * Math.min(1, age * 6) })
  }
}
const feathers = (g: Ctx, t: number, from: number, x: number, y: number, count = 7) => {
  g.save(); g.fillStyle = '#ffd34a'
  for (let i = 0; i < count; i++) {
    const age = t - from; if (age < 0 || age > 3) break
    const a = chanceAt(i + 60) * TAU
    g.save(); g.translate(x + Math.cos(a) * (40 + age * 60) + Math.sin(age * 4 + i) * 14, y + Math.sin(a) * 40 + age * 55); g.rotate(a + Math.sin(age * 3 + i)); g.globalAlpha = clamp01(3 - age)
    g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(14, -16, 34, -8); g.quadraticCurveTo(18, 6, 0, 0); g.fill(); g.restore()
  }
  g.restore()
}

// ---------- 1. three windows ----------
const inside = (g: Ctx, x: number, draw: () => void) => { g.save(); g.beginPath(); g.rect(x, 110, 450, 660); g.clip(); draw(); g.restore() }
function windows(g: Ctx, t: number, art: DeliveryArt) {
  // The camera stops at each look and only then goes back to show the three together.
  const x = keys(t, [[0, 300], [5.4, 300], [6.8, 800], [10.6, 800], [12, 1300], [15.6, 1300], [18, 800]])
  const zoom = keys(t, [[0, 1.42], [5.4, 1.32], [6.8, 1.36], [10.6, 1.28], [12, 1.36], [15.6, 1.3], [18, 1]])
  camera(g, x, keys(t, [[0, 470], [15.6, 455], [18, 450]]), zoom, () => {
    for (const x of [0, -W, W]) put(g, art.city.wall, x, 0)
    inside(g, 70, () => {
      put(g, art.city.barn, 0, 0)
      const pouring = t < 2.9, leaving = linear(t, 3.3, 6), farmerX = lerp(330, -160, leaving)
      if (pouring) {
        g.save(); g.strokeStyle = '#ffd23c'; g.lineWidth = 9; g.setLineDash([7, 5]); g.lineDashOffset = -t * 160
        g.beginPath(); g.moveTo(421, 604); g.quadraticCurveTo(440, 640, 452, 708); g.stroke(); g.restore()
      }
      put(g, art.city.trough, 457, 750)
      g.save(); g.fillStyle = '#ffd23c'
      const corn = Math.round(6 + 24 * clamp01(t / 2.9))
      for (let i = 0; i < corn; i++) { g.beginPath(); g.arc(417 + chanceAt(i) * 80, 717 - chanceAt(i + .5) * corn * .4, 4, 0, TAU); g.fill() }
      g.restore()
      // Chi pecks as soon as there is corn
      const peck = t > 1.2 ? Math.max(0, Math.sin(t * 7)) * (Math.sin(t * 1.7) > -.2 ? 1 : 0) : 0
      put(g, art.chi.idle, 494, 752, .66, { flip: true, r: -peck * 13 })
      if (leaving <= 0) put(g, pouring ? frameOf(art.farm.pour, t * .8) : art.farm.walk[0], 330, 742, 1.42)
      // Pig looks at the corn; the farmer goes right past
      put(g, art.pig.sad, 158, 760 + breath(t, 3.4), 1, { sy: 1 + breath(t, 3.4) * .006, r: keys(t, [[3.6, 0], [4.6, -3], [7, 2]]) })
      if (leaving > 0) put(g, frameOf(art.farm.walk, (t - 3.3) * 1.15), farmerX, 752, 1.42, { flip: true })
    })
    inside(g, 575, () => {
      put(g, art.city.woods, 0, 0)
      // Ken runs free in the rain, stops and looks around
      const run = linear(t, 6.2, 8.4), back = linear(t, 10.4, 12.4)
      if (run < 1) put(g, frameOf(art.ken.run, t * 2.2), lerp(1140, 962, run), 668 - Math.abs(Math.sin(t * 9)) * 7, .8, { flip: true })
      else if (back > 0) put(g, frameOf(art.ken.run, t * 2.2), lerp(962, 480, back), 668 - Math.abs(Math.sin(t * 9)) * 7, .8, { flip: true })
      else put(g, art.ken.idle, 962, 668 + breath(t, 2.4) * 1.5, .8, { flip: true })
      rain(g, t, 80, .42, [575, 110, 450, 670], 46, 100)
      put(g, art.chi.idle, 735, 905 + breath(t, 3) * 3, 2, { r: keys(t, [[7.6, 0], [8.8, 5], [11, 4], [12, -2]]) })
      put(g, art.city.mesh, 0, 0)
    })
    inside(g, 1080, () => {
      put(g, art.city.yard, 0, 0)
      g.save(); g.beginPath(); g.rect(1250, 190, 260, 280); g.clip()
      const sleep = breath(t, 4)
      put(g, art.pig.asleep, 1330, 556 + sleep * 2, 1); put(g, art.pig.blanket, 1420, 462, .95, { sy: 1 + sleep * .035 })
      g.restore()
      put(g, art.city.pane, 0, 0)
      // Ken, soaked, looks in; the drops fall from his ears
      put(g, blinkAt(t, [12.4, 15.1]) ? art.ken.longingBlink : art.ken.longing, 1190, 846 + breath(t, 2.8) * 2, 1.62, { r: keys(t, [[12.6, 0], [14, 2.5], [16, 2.5]]) })
      rain(g, t, 110, .5, [1080, 110, 450, 670], 54, 300)
      g.save(); g.strokeStyle = '#cfe0ff'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath()
      for (const [i, dx] of [1140, 1236, 1160].entries()) { const k = (t * .9 + i * .33) % 1; g.globalAlpha = .8 * (1 - k); g.moveTo(dx, 610 + k * 150); g.lineTo(dx - 2, 624 + k * 150) }
      g.stroke(); g.restore()
    })
    put(g, art.city.frames, 0, 0)
  })
  rain(g, t, 80, .16, undefined, 70, 500); vignette(g, art)
}

// ---------- 2. the ride ----------
export const RIDE = { tries: [4.1, 5.1, 6.1], catches: 6.1, leaves: 7.2 } as const
function ride(g: Ctx, t: number, art: DeliveryArt) {
  const go = Math.max(0, t - RIDE.leaves), away = 34 * go * go + 26 * go, on = t >= RIDE.catches
  const kick = RIDE.tries.some(at => t >= at && t < at + .35) && !on ? Math.sin(t * 70) * 2.5 : 0
  camera(g, keys(t, [[6.5, 800], [11.5, 700]]), 450, keys(t, [[0, 1.06], [6.5, 1.06], [11.5, 1]]), () => {
    put(g, art.city.sky, 0, 0); put(g, art.city.farm, 0, 0)
    ripples(g, t, 16, 800, 80)
    put(g, art.city.gate, 0, 0)
    const x = 480 + away
    // the last hen is thrown in, and nobody sees who else gets in
    const hop = linear(t, 1.5, 2.2), sneak = linear(t, 2.3, 3.7), farmerX = keys(t, [[0, 330], [1.4, 545], [2.2, 545], [3.6, 1080]])
    if (sneak > 0 && sneak < 1) put(g, frameOf(art.ken.run, t * 2), lerp(-60, 1090, sneak), 790 - Math.sin(clamp01((sneak - .82) / .18) * Math.PI / 2) * 210, .52)
    tractor(g, t, x, 806 + kick, 1.2, { on, moving: go > 0, turned: away / 1.2 }, () => {
      hens(g, art, t, { chi: hop >= 1 })
      if (sneak >= 1) put(g, art.ken.night, 516, 188 + breath(t, 2.6), .46)
      if (t >= 3.6) put(g, art.farm.drive, 556, 192 + kick * .4, .62)
    })
    if (t < 3.6) {
      const walking = t < 1.4 || t > 2.2
      put(g, walking ? frameOf(art.farm.free, t * 1.35) : art.farm.free[0], farmerX, 818, .92, { alpha: 1 - linear(t, 3.45, 3.6) })
      if (hop < 1) put(g, hop > 0 ? art.chi.jump : art.chi.idle, hop > 0 ? lerp(farmerX + 40, 622, hop) : farmerX + 36, hop > 0 ? 745 - Math.sin(hop * Math.PI) * 190 - hop * 73 : 745, .5)
    }
    if (on) put(g, art.city.beam, x + 910, 655, 1, { alpha: go > 0 || t > RIDE.catches + .15 ? 1 : .4 })
    put(g, art.pig.sad, 292, 806 + breath(t, 3.4), 1.02, { sy: 1 + breath(t, 3.4) * .006, r: keys(t, [[7.5, 0], [9, 2]]) })
  })
  rain(g, t, 200, .36, undefined, 60, 700)
  // the lights go with the tractor, and Pig stays in the dark
  cover(g, '#050914', .5 * ramp(t, 8.6, 11.6)); vignette(g, art)
}

// ---------- 3. the road ----------
function road(g: Ctx, t: number, art: DeliveryArt) {
  const near = t * 150, bump = Math.sin(t * 13) * 2.2 + (Math.sin(t * 2.3) > .93 ? 7 : 0)
  put(g, art.city.sky, 0, 0)
  const line = (list: readonly (readonly [number, number, number])[], speed: number, y: number) => list.forEach(([at, i, s]) => { const x = at - near * speed; if (x > -500 && x < W + 100) put(g, art.city.houses[i], x, y, s) })
  line([[-20, 0, 1], [240, 1, 1], [470, 3, 1], [780, 2, 1.05], [1010, 4, 1], [1900, 1, 1.1], [2130, 3, 1], [2350, 2, 1], [2580, 0, 1.1]], .5, 640)
  put(g, art.city.opera, 1510 - near * .5, 606, 1.25)
  g.fillStyle = '#26375c'; g.fillRect(0, 620, W, 280); g.fillStyle = '#3a5080'; g.fillRect(0, 697, W, 5)
  for (let i = 0; i < 6; i++) put(g, art.city.lamp, 420 + i * 640 - near, 690, 1.25)
  // everybody in evening dress, all the same way, none in a hurry
  const crowd = [[160, 0], [420, 1], [700, 2], [1010, 3], [1290, 4], [1540, 5], [2170, 1], [2440, 0], [2720, 3], [3000, 2], [3280, 4]] as const
  for (const [i, [at, kind]] of crowd.entries()) put(g, frameOf(art.crowd.walkers[kind].steps, t * .62 + i * .17), at - near * .74, 700 + (i % 2) * 10, 1.38)
  // one of them conducts nobody
  put(g, frameOf(art.crowd.maestro, t * .72), 1860 - near * .74, 706, 1.5)
  g.save(); g.translate(0, bump * .7); put(g, art.city.slats, 0, 0); g.restore()
  // Chi leans to follow him
  const tilt = keys(t, [[0, 2], [6, 4], [8.6, 16], [12.6, 12], [15, 5]])
  put(g, art.chi.nightBig, 1290, 1200 + bump, 2.9, { flip: true, r: tilt })
  // the lamps go by over her
  const pass = ((420 - near + 6400) % 640) / 640
  cover(g, '#ffdf9a', .05 * Math.max(0, 1 - Math.abs(pass - .5) * 5)); vignette(g, art)
}

// ---------- 4. the doorbell ----------
export const DOOR = { ding: 5.2, dong: 5.9, opens: 7.4, bite: 9.7, flees: 10.3, slides: 11.9, stops: 12.9 } as const
function doorbell(g: Ctx, t: number, art: DeliveryArt) {
  const open = ramp(t, DOOR.opens, DOOR.opens + 1.1), arrive = 1 - Math.pow(1 - clamp01(t / 1.7), 2)
  camera(g, keys(t, [[0, 800], [8.5, 800], [10, 860], [15, 830]]), keys(t, [[8.5, 450], [10, 430], [12.4, 480]]), keys(t, [[0, 1], [8.5, 1.02], [10, 1.14], [12.4, 1.1]]), () => {
    g.fillStyle = '#0d1530'; g.fillRect(-300, -300, 2300, 1500)
    g.save(); g.beginPath(); g.rect(330, 0, 1400, 720); g.clip(); put(g, art.city.brick, 330, 0); put(g, art.city.brick, 330, -720); g.restore()
    // the tractor's lamp throws the first shadows; the hall throws the last ones
    put(g, art.city.light, 0, 0, 1, { alpha: .45 * arrive * (1 - open) + open })
    const shade = .55 * arrive + .38 * open, at = keys(t, [[1.8, 640], [4, 985], [DOOR.opens + .4, 985], [DOOR.opens + 1, 880]])
    const walking = t > 1.8 && t < 4, taken = ramp(t, DOOR.bite, DOOR.bite + .7)
    const pose: Sprite = walking ? frameOf(art.shadows.walk, t * 1.1) : t < 5 ? (t > 4.1 ? art.shadows.groom : art.shadows.stand) : t < 6.3 ? art.shadows.ring : t < DOOR.opens + .5 ? art.shadows.stand : art.shadows.back
    if (t > 1.8 && t < DOOR.flees) put(g, art.shadows.hen, at - 62, 560, 1.05, { alpha: shade })
    const guest = keys(t, [[DOOR.opens + .5, 1330], [DOOR.bite - .5, 1205], [DOOR.bite, 1105]])
    if (t > 1.8 && taken < 1) put(g, pose, lerp(at, at + 80, taken), 745 + taken * 40, 2.3, { alpha: shade * (1 - taken), r: taken * -14 })
    if (open > .4) put(g, t < DOOR.bite - .45 ? art.shadows.wait : taken < 1 || t < 11 ? art.shadows.lunge : art.shadows.wait, keys(t, [[11, guest], [12, 1080]]), 748, 2.35, { alpha: shade * open, flip: true })
    // the door
    g.fillStyle = '#2a1710'; g.fillRect(1272, 152, 246, 578)
    if (open > 0) { g.save(); g.globalAlpha = open; put(g, art.city.hall, 0, 0); g.restore() }
    put(g, art.city.doorFrame, 0, 0)
    const wide = Math.cos(open * 1.9) * 246
    g.fillStyle = open > .5 ? '#5a2f1a' : '#6b3a20'
    g.beginPath(); g.moveTo(1518, 152); g.lineTo(1518 - wide, 152 - open * 34); g.lineTo(1518 - wide, 730 + open * 34); g.lineTo(1518, 730); g.fill()
    g.fillStyle = '#e8c05a'; g.beginPath(); g.arc(1518 - wide * .88, 450, 9, 0, TAU); g.fill()
    for (const at of [DOOR.ding, DOOR.dong]) {
      const k = linear(t, at, at + (at === DOOR.dong ? 1.6 : .6)); if (k <= 0 || k >= 1) continue
      g.save(); g.strokeStyle = '#ffe9a8'; g.lineWidth = 5; g.lineCap = 'round'; g.globalAlpha = 1 - k
      for (const r of [28, 52]) { g.beginPath(); g.arc(1211, 423, r + k * 34, Math.PI * .72, Math.PI * 1.28); g.stroke() }
      g.restore()
    }
    g.fillStyle = '#1a2540'; g.fillRect(-300, 720, 2300, 700)
    if (open > 0) { g.save(); g.globalAlpha = .32 * open; g.fillStyle = '#ffcf7a'; g.beginPath(); g.moveTo(1240, 738); g.lineTo(1560, 738); g.lineTo(1500, 960); g.lineTo(540, 960); g.fill(); g.restore() }
    // the hen gets away
    const flee = linear(t, DOOR.flees, DOOR.flees + 1.9)
    if (flee > 0 && flee < 1) put(g, art.chi.jump, lerp(1010, -180, flee), 640 - Math.abs(Math.sin(flee * Math.PI * 3)) * 120 + flee * 60, .78, { flip: true, r: Math.sin(t * 22) * 9 })
    feathers(g, t, DOOR.flees, 960, 560)
    g.save(); g.globalAlpha = 1
    tractor(g, t, lerp(-2700, -860, arrive), 980, 2.05, { on: true, moving: arrive < 1, turned: arrive * 900 })
    g.restore()
    // and the pistol slides out, into the light
    const slide = 1 - Math.pow(1 - linear(t, DOOR.slides, DOOR.stops), 2.4)
    if (t > DOOR.slides) {
      const x = lerp(1390, 985, slide), y = lerp(752, 826, slide)
      g.save(); g.fillStyle = '#070b18'; g.globalAlpha = .5; g.beginPath(); g.ellipse(x, y + 26, 115, 11, 0, 0, TAU); g.fill(); g.restore()
      put(g, art.chi.pistol, x, y, lerp(1.9, 2.7, slide), { flip: true, r: -5 + (1 - slide) * 200 })
    }
  }); vignette(g, art)
}

// ---------- 5. the pistol ----------
export const GRAB = { reach: 2, takes: 4.1, pulls: 4.7, back: 6 } as const
function pistol(g: Ctx, t: number, art: DeliveryArt) {
  camera(g, keys(t, [[0, 860], [4, 840]]), keys(t, [[0, 520], [4, 480], [6.4, 450]]), keys(t, [[0, 1.16], [4, 1.08], [6.4, 1.02]]), () => {
    g.fillStyle = '#0d1530'; g.fillRect(-300, -300, 2300, 1500)
    put(g, art.city.brick, 0, -80)
    put(g, art.city.light, 300, -60, 1.1)
    // on the wall, whoever has the hat turns to the tractor
    const turns = t > 3.2
    put(g, turns ? frameOf(art.shadows.step, (t - 3.2) * .5) : art.shadows.wait, keys(t, [[3.2, 1330], [8, 1090]]), 650, 2.1, { alpha: .88, flip: turns })
    g.fillStyle = '#1a2540'; g.fillRect(-300, 640, 2300, 700)
    g.save(); g.globalAlpha = .34; g.fillStyle = '#ffcf7a'; g.beginPath(); g.moveTo(1700, 648); g.lineTo(560, 760); g.lineTo(480, 960); g.lineTo(1700, 960); g.fill(); g.restore()
    // how far out her neck is, and whether she has it
    const out = keys(t, [[.9, 0], [1.6, .18], [GRAB.reach, .18], [3.4, .94], [GRAB.takes, 1], [GRAB.pulls, 1], [GRAB.back, 0]]), has = t >= GRAB.takes + .25
    const shake = has && t < GRAB.pulls ? Math.sin(t * 40) * 3 : 0
    tractor(g, t, -356, 880, 3.2, { on: true }, () => {
      put(g, art.chi.night, 110, 190 + breath(t, 1.2), .5); put(g, art.chi.nightCrouch, 212, 192, .44, { flip: true })
      // she ducks behind the boards before her head comes out, and comes back up armed
      const up = t < GRAB.back ? 1 - ramp(t, .6, .9) : ramp(t, GRAB.back, GRAB.back + .35)
      g.save(); g.beginPath(); g.rect(200, 20, 260, 180); g.clip()
      put(g, t < GRAB.back ? art.chi.crouch : art.chi.armed, 318, 196 + 96 * (1 - up), .56); g.restore()
    })
    const hx = lerp(790, 957, out), hy = lerp(330, 694, out) + shake, turn = lerp(12, 62, out)
    if (!has) { g.save(); g.fillStyle = '#070b18'; g.globalAlpha = .5; g.beginPath(); g.ellipse(950, 862, 150, 13, 0, 0, TAU); g.fill(); g.restore(); put(g, art.chi.pistol, 955, 806 + (t > GRAB.takes ? shake : 0), 3.6, { flip: true, r: -5 }) }
    if (out > .02) {
      // from between the slats down to the ground: a neck longer than anyone would guess
      const bx = 772, by = 362, wide = lerp(48, 38, out)
      g.save(); g.strokeStyle = '#f9b21b'; g.lineWidth = wide * 1.6; g.lineCap = 'round'
      // (it comes out under the middle board)
      g.beginPath(); g.rect(0, 384, W, H); g.clip()
      g.beginPath(); g.moveTo(bx, by); g.bezierCurveTo(bx + 60 * out, by + (hy - by) * .3, hx - 40 * out, hy - (hy - by) * .35, hx - 6, hy - 10); g.stroke()
      g.lineWidth = 5; g.lineCap = 'butt'
      for (let i = 1; i < 6; i++) {
        const k = i / 6, x = lerp(bx + 14, hx - 24, k), y = lerp(by + 20, hy - 30, k); if (hy - by < 60) break
        g.strokeStyle = i % 2 ? '#fff3b8' : '#e5432a'; g.beginPath(); g.moveTo(x - 8, y - 5); g.lineTo(x, y + 4); g.lineTo(x + 8, y - 5); g.stroke()
      }
      g.restore()
      if (has) { const hang = (turn + 30) * Math.PI / 180, far = lerp(60, 112, out); put(g, art.chi.pistol, hx + Math.cos(hang) * far, hy + Math.sin(hang) * far, lerp(2.3, 3.6, out), { flip: true, r: turn - 67 }) }
      put(g, art.chi.head, hx, hy, lerp(1.9, 2.35, out), { r: turn })
    }
    if (t > GRAB.takes && t < GRAB.takes + .5) {
      g.save(); g.strokeStyle = '#ffe9a8'; g.lineWidth = 6; g.lineCap = 'round'; g.globalAlpha = 1 - (t - GRAB.takes) * 2
      g.beginPath(); g.moveTo(958, 700); g.lineTo(992, 674); g.moveTo(976, 734); g.lineTo(1020, 720); g.stroke(); g.restore()
    }
  }); vignette(g, art)
}

// ---------- 6. the eyes ----------
function eyes(g: Ctx, t: number, art: DeliveryArt) {
  const push = keys(t, [[0, 1], [12, 1.14]])
  camera(g, 800, 450, lerp(1, 1.05, linear(t, 0, 12)), () => {
    put(g, art.city.sky, 0, 0); put(g, art.city.houses[2], 380, 600, 1); put(g, art.city.houses[0], 1000, 600, 1.02)
    g.fillStyle = '#22335a'; g.fillRect(-100, 590, 1800, 400)
    put(g, art.city.lamp, 800, 640, 1.3)
    // they come closer and closer, always the same way
    const near = lerp(.72, 1.42, t / 12)
    for (const [i, [x, kind]] of ([[470, 1], [600, 0], [730, 3], [850, 2], [985, 5], [1110, 4]] as const).entries()) put(g, frameOf(art.crowd.black[kind].steps, t * .5 + i * .13), 800 + (x - 800) * near * .8, 640 + near * 40 + (i % 3) * 8, near * (.9 + (i % 3) * .1), { flip: i > 2 })
    cover(g, '#0a1228', .25)
  })
  camera(g, 800, 470, push, () => {
    put(g, art.chi.face, 210, 1480 + breath(t, 2.2) * 5, 5.2, { r: keys(t, [[2, 0], [3.4, 2], [9, 2]]) })
    if (blinkAt(t, [2.6, 6.9, 9.8])) { g.save(); g.fillStyle = '#f9b21b'; g.beginPath(); g.ellipse(476, 472, 36, 34, 0, 0, TAU); g.fill(); g.strokeStyle = '#7a4a10'; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(450, 474); g.quadraticCurveTo(476, 490, 502, 474); g.stroke(); g.restore() }
    // Ken wakes, sees her, looks at the empty street, and stays
    const shut = t < 1.4 || blinkAt(t, [1.7, 1.95, 5.2, 10.4]) > 0, looksAway = t > 5.3 && t < 8.2
    put(g, shut ? art.ken.shut : looksAway ? art.ken.away : art.ken.face, 1390, 1440 + (t < 1.4 ? 40 : 40 * (1 - ramp(t, 1.4, 1.9))) + breath(t + .7, 1.9) * 5, 5.4, { flip: true, r: keys(t, [[1.4, 5], [2, 0], [5.3, 0], [5.9, 4], [8.2, 4], [8.9, -1]]) })
  })
  // the glass between the two, and what their breath leaves on it
  g.fillStyle = 'rgba(191,224,255,.1)'; g.fillRect(770, 0, 60, H)
  g.strokeStyle = 'rgba(216,236,255,.5)'; g.lineWidth = 5; g.beginPath(); g.moveTo(766, 0); g.lineTo(766, H); g.moveTo(834, 0); g.lineTo(834, H); g.moveTo(784, 120); g.lineTo(818, 60); g.moveTo(784, 700); g.lineTo(818, 640); g.stroke()
  const fog = (from: number, seconds: number, offset: number) => t < from ? 0 : (.3 + .7 * Math.max(0, Math.sin((t - from) / seconds * TAU + offset))) * Math.min(1, (t - from) * .8)
  put(g, art.city.mist, 772, 520, 1, { alpha: .75 * fog(.6, 2.2, 0), sy: 1.2 }); put(g, art.city.mist, 846, 556, 1, { alpha: .75 * fog(2, 1.9, 2) })
  g.fillStyle = '#c9950c'; g.fillRect(0, 0, W, 46); g.fillRect(0, 850, W, 50); g.fillStyle = '#7a5a08'; g.fillRect(0, 42, W, 8); g.fillRect(0, 846, W, 8)
  vignette(g, art)
}

// ---------- 7. Ken drives ----------
export const DRIVE = { jumps: .7, lands: 1.2, goes: 1.5, spins: 9.4, crash: 11.6, breaks: 14.2, falls: 14.7 } as const
const drive = { speed: (t: number) => t < DRIVE.goes ? 0 : t > DRIVE.crash ? 0 : 980 * ramp(t, DRIVE.goes, DRIVE.goes + 1.6), road: (t: number) => { let sum = 0; const end = Math.min(t, DRIVE.crash); for (let at = DRIVE.goes; at < end; at += .02) sum += drive.speed(at) * Math.min(.02, end - at); return sum } }
/** Where the ramp's corner of the trailer is once the ride is over (the end of this scene and the game's first frame). */
const REST = { x: -270, y: 826, s: 1.12 } as const
/** The trailer's fallen gate; `down`: 0 shut, 1 on the ground. */
function gate(g: Ctx, down: number) {
  const long = lerp(92, 306, ramp(down, 0, .6))
  g.save(); g.translate(610, 692); g.rotate(lerp(-Math.PI / 2 + .1, .555, down))
  g.fillStyle = '#1c6e27'; g.fillRect(0, -6, long, 20); g.fillStyle = '#55c463'; g.fillRect(0, -8, long, 7); g.fillStyle = '#123f19'; for (const k of [.18, .39, .6, .82]) g.fillRect(long * k, -1, 6, 15)
  g.restore()
}
function street(g: Ctx, art: DeliveryArt, off: number) {
  put(g, art.city.sky, 0, 0)
  const tile = (n: number, gap: number, speed: number, draw: (x: number, i: number) => void) => { const total = n * gap; for (let i = 0; i < n; i++) draw((((i * gap - off * speed) % total) + total) % total - gap, i) }
  tile(9, 300, .35, (x, i) => put(g, art.city.houses[i % 5], x, 690, 1.05))
  put(g, art.city.opera, 1240 - off * .035, 652, .85, { alpha: .95 })
}
function kenDrives(g: Ctx, t: number, art: DeliveryArt) {
  const v = drive.speed(t), off = drive.road(t), fast = v / 980, crash = t - DRIVE.crash, over = crash >= 0
  const spin = linear(t, DRIVE.spins, DRIVE.crash), turnX = Math.cos(spin * Math.PI * 3), quake = over ? 26 * Math.exp(-crash * 3.4) : fast * 5
  const tilt = over ? lerp(-6, 0, ramp(crash, .3, 2)) : -6 * fast + Math.sin(t * 5) * 1.4 * fast
  camera(g, 800 + Math.sin(t * 61) * quake, 450 + Math.sin(t * 47) * quake, lerp(1.02, 1.12, over ? 1 - ramp(crash, .3, 2) : fast), () => {
    street(g, art, off)
    g.fillStyle = '#22335a'; g.fillRect(-300, 680, 2300, 700)
    g.save(); g.strokeStyle = 'rgba(201,214,242,.35)'; g.lineWidth = 8; g.setLineDash([120, 70]); g.lineDashOffset = off % 190; g.beginPath(); g.moveTo(-300, 786); g.lineTo(1900, 786); g.stroke(); g.restore()
    if (fast > .3) {
      g.save(); g.strokeStyle = '#dfe9ff'; g.lineWidth = 4; g.globalAlpha = .22 * fast; g.beginPath()
      for (let i = 0; i < 44; i++) { const long = 120 + chanceAt(i) * 320, x = W + 200 - (chanceAt(i + .4) * 2200 + off * (1.3 + chanceAt(i + .8))) % 2300; const y = chanceAt(i + .2) * H; g.moveTo(x, y); g.lineTo(x - long, y) }
      g.stroke(); g.restore()
    }
    // lamps in the way go down, people in the way go up
    for (const [i, at] of [3.4, 5.6, 7.7].entries()) {
      const x = 1180 - (off - drive.road(at)), k = clamp01((t - at) / .45)
      if (x > -500 && x < 2100) put(g, k > 0 ? art.city.lampOff : art.city.lamp, x, 770, 1.2, { r: -82 * k * k })
      if (i === 0 && x < -400) continue
    }
    const hits = [[2.9, 0], [3.9, 1], [4.7, 2], [5.3, 3], [6.3, 0], [6.9, 1], [7.4, 2], [8.3, 3], [8.9, 1]] as const
    for (const [i, [at, kind]] of hits.entries()) {
      const age = t - at
      if (age < 0) { const x = 1210 + (drive.road(at) - off); if (x < 2100) put(g, frameOf(art.crowd.walkers[[0, 1, 2, 5][kind]].steps, t * .8 + i * .2), x, 760 + (i % 3) * 12, 1.05, { flip: true }) }
      else if (age < 2.4) put(g, art.crowd.flying[kind], 1210 - age * (240 + chanceAt(i) * 260) * (i % 2 ? 1 : -.35), 700 - age * (760 + chanceAt(i + 3) * 200) + age * age * 520, 1, { r: age * (i % 2 ? -260 : 220), flip: i % 2 === 1 })
    }
    if (!over) {
      const x = 330 + Math.sin(t * 1.7) * 30 * fast, bounce = Math.abs(Math.sin(t * 11)) * 14 * fast, leap = linear(t, DRIVE.jumps, DRIVE.lands)
      tractor(g, t, x, 815 - bounce, 1.18, { on: t >= DRIVE.lands, moving: fast > 0, turned: off / 1.18, r: -7 * fast * (1 - spin) + Math.sin(t * 8) * 2 * fast, turnX: Math.abs(turnX) < .12 ? .12 * Math.sign(turnX || 1) : turnX }, () => {
        hens(g, art, t, { chi: false, scared: t > DRIVE.goes })
        put(g, fast > 0 || t < DRIVE.jumps ? art.chi.armed : art.chi.armed, 118, 190 - Math.abs(Math.sin(t * 11 + .6)) * 34 * fast, .52, { r: Math.sin(t * 9) * 10 * fast })
        put(g, leap > 0 && leap < 1 || fast > .2 ? art.ken.jump : art.ken.wide, 556, 190 - Math.sin(leap * Math.PI) * 46 - (fast > .2 ? 4 : 0), .54, { r: 12 * fast + Math.sin(t * 9) * 4 * fast })
      })
      if (t >= DRIVE.lands && spin <= 0) put(g, art.city.beam, x + 910, 665 - bounce, 1, { r: -7 * fast })
      for (let i = 0; i < 6; i++) { const k = (t * 1.6 + i / 6) % 1; if (fast > .1) put(g, art.city.smoke, x + 20 - k * 330, 790 - k * 40, .3 + k * .7, { alpha: .5 * (1 - k) * fast }) }
      // the waltz comes out wrong and in colors
      for (let i = 0; i < 9; i++) { const k = (t * .42 + i / 9) % 1; if (t > DRIVE.goes + .5) put(g, art.notes[i % 4], x + 640 - k * 620 + Math.sin(k * 9 + i) * 50, 560 - k * 520, 1 + chanceAt(i) * .7, { r: Math.sin(t * 3 + i * 2) * 40, alpha: Math.min(1, k * 6) * (1 - k * k) }) }
    } else {
      // it stops against the post, the other way round, and everything that was in the air comes down
      const k = ramp(crash, .3, 1.7), slam = linear(t, DRIVE.breaks, DRIVE.falls)
      put(g, art.city.lampOff, 60, 800, 1.5, { r: -16 })
      const fall = linear(crash, 0, 1.5), hurt = Math.exp(-crash * 3) * Math.sin(crash * 30) * 4
      tractor(g, t, lerp(240, REST.x, k), REST.y, lerp(1.18, REST.s, k), { on: crash < 1.6, flip: true, r: hurt }, () => { hens(g, art, t, { chi: false, scared: true }); if (fall >= 1) put(g, art.chi.armed, 90, 190, .62, { flip: true }) })
      if (fall < 1) put(g, art.chi.armedJump, lerp(700, 560, fall), 640 - Math.sin(fall * Math.PI) * 470, .92, { r: -20 - fall * 700 })
      if (crash > 1) { g.save(); g.globalAlpha = ramp(crash, 1.6, 2); gate(g, slam * slam); g.restore() }
      feathers(g, t, DRIVE.crash + .1, 640, 330, 9); plume(g, art, 120, 640, t, DRIVE.crash, 200, 12); if (t > DRIVE.falls) plume(g, art, 900, 830, t, DRIVE.falls, 70, 5)
    }
  }, tilt)
  if (over) cover(g, '#fff6dc', 1 - crash * 5)
  vignette(g, art)
}

// ---------- 8. the game begins ----------
export const OPENING = { lamp: 2.2, walks: 3.2, stops: 5 } as const
function opening(g: Ctx, t: number, art: DeliveryArt) {
  const lit = t > OPENING.lamp + .35 || (t > OPENING.lamp && Math.sin(t * 60) > 0)
  camera(g, 800, keys(t, [[0, -430], [2.2, 450]]), 1, () => {
    g.fillStyle = '#0a1128'; g.fillRect(-100, -1000, 1800, 700)
    put(g, art.city.sky, 0, 0); put(g, art.city.houses[1], 880, 630, .95); put(g, art.city.opera, 1240, 630, .8); put(g, art.city.houses[0], 1480, 630, .95); put(g, art.city.houses[3], -40, 640, 1); put(g, art.city.houses[4], 240, 640, .95)
    g.fillStyle = '#1d2c50'; g.fillRect(-100, 625, 1800, 700)
    // far away, all of them still go to the Opera
    for (const [i, x] of [1290, 1385, 1470, 1545, 1210].entries()) put(g, frameOf(art.crowd.far[[1, 0, 3, 2, 5][i]].steps, t * .5 + i * .19), x + t * 7, 652, .55 + (i % 3) * .07)
    g.fillStyle = '#16223f'; g.beginPath(); g.moveTo(-100, 762); g.quadraticCurveTo(800, 735, 1700, 765); g.lineTo(1700, 1300); g.lineTo(-100, 1300); g.fill()
    ripples(g, t, 14, 790, 90)
    put(g, art.city.lampOff, 60, 800, 1.5, { r: -16 })
    tractor(g, t, REST.x, REST.y, REST.s, { flip: true }, () => { hens(g, art, t, { chi: false }); if (t < OPENING.walks) put(g, art.chi.armed, 90, 190 + breath(t, 2.4), .62, { flip: true }) })
    put(g, lit ? art.city.lamp : art.city.lampOff, 1200, 846, 1.55)
    gate(g, 1)
    const walk = linear(t, OPENING.walks, OPENING.stops)
    if (t >= OPENING.walks) {
      const x = lerp(560, 800, walk), y = x < 612 ? 690 : lerp(692, 850, (x - 612) / 262)
      put(g, walk < 1 ? frameOf(art.chi.walk, t * 1.5) : art.chi.armed, x, y - 8 + (walk < 1 ? 0 : breath(t, 2.4) * 1.5), lerp(.7, 1.02, clamp01(walk * 2)), { r: walk > .2 ? 4 : 0 })
    }
    plume(g, art, 40, 520, t, -1.2, 160, 9)
  })
  rain(g, t, 80, .18, undefined, 50, 900)
  vignette(g, art)
}

export const DELIVERY_SCENES: readonly Scene<DeliveryArt>[] = [
  { id: 'windows', seconds: 18.5, fadeIn: 1.4, fadeOut: .5, draw: windows },
  { id: 'ride', seconds: 12, fadeIn: .5, fadeOut: .6, draw: ride },
  { id: 'road', seconds: 16, fadeIn: .5, fadeOut: .5, draw: road },
  { id: 'doorbell', seconds: 14.5, fadeIn: .5, draw: doorbell },
  { id: 'pistol', seconds: 8, draw: pistol },
  { id: 'eyes', seconds: 12, fadeIn: .3, draw: eyes },
  { id: 'drive', seconds: 15.6, draw: kenDrives },
  { id: 'opening', seconds: 6.4, draw: opening },
]
