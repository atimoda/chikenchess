// 8, seen from above: the square, the umbrellas of an audience that came for the opera, and the one who conducts it. The
// tractor cannot stop; it goes round him, up, over and down, and what its wheels leave on the five rails can be read.
import { STAGE, chanceAt, clamp01, keys, lerp, linear, ramp, smooth, type Ctx } from '../../timeline'
import type { Point } from '../../drawing'
import { back, snap } from '../../cast/rig'
import { beam, camera, glow, held, lay, line, puff, rect, shade, veil, vignette, type View } from '../../stagecraft'
import { CANOPIES, DOT, HITCH, RAILS, SP, TILE, TOW, clefTo, going, passes, way, type Going, type Square } from '../square'
import { ABOVE as A } from '../beats'
import { NOTES, TAU, note } from './common'

/** The tractor's size here: a person is 44 across the shoulders. */
const RIG = .88
const B = A.beat
/** While the last chord is held, nothing falls. */
const clock = (t: number) => { const d = t - A.glows; return d < 0 ? t : A.glows + .16 * (1 - Math.exp(-d / .16)) + .035 * d + Math.max(0, t - A.cuts - .06) * .9 }
/** Where something `h` high is seen by a camera at height 1 right above `v`, and how many times bigger. */
const above = (v: View, x: number, y: number, h: number): readonly [x: number, y: number, bigger: number] => { const f = 1 / (1 - Math.min(.94, h)); return [v.x + (x - v.x) * f, v.y + (y - v.y) * f, f] }

// ---------- who is there ----------
const COATS = ['#262a42', '#1f2338', '#353052', '#262a42', '#5a2a44', '#2b4f58', '#6b5834', '#474b70'] as const, SKIN = '#86a67c', MAN = 1.16
type Standing = { x: number; y: number; turn: number; seed: number; /** its umbrella: which one, -1 none */ canopy: number; woman: boolean; at: number; near: number }
let folk: Standing[] | null = null
/** The audience: half circles round the conductor, like an orchestra, their umbrellas open. */
const audience = () => folk ??= [2.2, 2.92, 3.62, 4.34, 5.06, 5.8].flatMap((r, row) => { const from = 98 + row * 2, to = 286 - row * 5, many = Math.round((to - from) * Math.PI / 180 * r / .66); return Array.from({ length: many }, (_, i): Standing => { const seed = row * 31 + i * 7 + 3, a = lerp(from, to, (i + .5) / many) * Math.PI / 180 + (chanceAt(seed) - .5) * .07, d = (r + (chanceAt(seed * 3) - .5) * .16) * SP, x = Math.cos(a) * d, y = Math.sin(a) * d, p = passes(x, y); return { x, y, turn: a + Math.PI, seed, canopy: chanceAt(seed * 5) < .86 ? Math.floor(chanceAt(seed * 7) * CANOPIES.length) : -1, woman: chanceAt(seed * 11) < .4, ...p } }) })
/** Four gentlemen who were crossing the rails. */
const LATE = [[4.7, .86], [3.75, 1.12], [2.95, .9], [2.15, 1.06]] as const
type Look = { coat: string; hat?: boolean; hair?: string; skin?: string; arms?: readonly [number, number]; step?: number; woman?: boolean; spread?: number }
/** Somebody from above, looking to the right: shoulders 44 across, arms at these angles (0 forward, 90 sideways). */
function fromAbove(g: Ctx, { coat, hat, hair = '#2a2230', skin = SKIN, arms = [12, 12], step = 0, woman, spread = 1 }: Look, baton?: number) {
  g.lineCap = 'round'; g.scale(MAN, MAN)
  // (the edge the lamps draw round a dark coat)
  for (const [i, s] of [[0, -1], [1, 1]] as const) { const a = arms[i] * s * Math.PI / 180, ex = 3 + Math.cos(a) * 24, ey = s * 18 + Math.sin(a) * 24; line(g, 'rgba(178,194,240,.5)', 15.4, [0, s * 18], [ex, ey], [ex + Math.cos(a * .8) * 18, ey + Math.sin(a * .8) * 18]) } g.fillStyle = 'rgba(178,194,240,.5)'; g.beginPath(); g.ellipse(-2, 0, 14.6, 24.4, 0, 0, 7); g.fill()
  if (woman) { g.fillStyle = coat; g.beginPath(); g.moveTo(4, -15); g.quadraticCurveTo(-34, -30, -52, -20 + step * 3); g.quadraticCurveTo(-60, 0, -52, 20 + step * 3); g.quadraticCurveTo(-34, 30, 4, 15); g.fill() } else for (const s of [-1, 1]) { g.fillStyle = '#0d0f1b'; g.beginPath(); g.ellipse(s * step * 15 + (spread - 1) * -26, s * 9 * spread, 12, 6, 0, 0, 7); g.fill() }
  for (const [i, s] of [[0, -1], [1, 1]] as const) { const a = arms[i] * s * Math.PI / 180, ex = 3 + Math.cos(a) * 24, ey = s * 18 + Math.sin(a) * 24, hx = ex + Math.cos(a * .8) * 20, hy = ey + Math.sin(a * .8) * 20; line(g, coat, 13, [0, s * 18], [ex, ey]); line(g, coat, 11, [ex, ey], [hx, hy]); g.fillStyle = '#b9c0d8'; g.beginPath(); g.arc(hx - Math.cos(a) * 2, hy - Math.sin(a) * 2, 5.6, 0, 7); g.fill(); g.fillStyle = skin; g.beginPath(); g.arc(hx + Math.cos(a) * 3, hy + Math.sin(a) * 3, 5.6, 0, 7); g.fill(); if (i === 1 && baton !== undefined) line(g, '#fff5dc', 3.4, [hx, hy], [hx + Math.cos(a * .6 + baton) * 50, hy + Math.sin(a * .6 + baton) * 50]) }
  g.fillStyle = coat; g.beginPath(); g.ellipse(-2, 0, 13, 23, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(180,196,240,.16)'; g.beginPath(); g.ellipse(-4, -9, 7, 11, 0, 0, 7); g.fill()
  if (hat) { hatTop(g, 1) } else { g.fillStyle = skin; g.beginPath(); g.arc(2, 0, 12.5, 0, 7); g.fill(); g.fillStyle = hair; g.beginPath(); g.arc(-2, 0, 12.5, 0, 7); g.fill(); if (woman) { g.beginPath(); g.arc(-9, 0, 8, 0, 7); g.fill(); g.fillStyle = '#e6d9a8'; g.beginPath(); g.arc(1, -8, 2.2, 0, 7); g.arc(4, 0, 2.2, 0, 7); g.arc(1, 8, 2.2, 0, 7); g.fill() } }
}
/** A top hat from above (the head of a short note) or from inside, its silk lining showing (the head of a long one). */
function hatTop(g: Ctx, s: number, inside = false) {
  g.save(); g.scale(s, s); g.fillStyle = '#0d0e17'; g.beginPath(); g.arc(0, 0, 18, 0, 7); g.fill(); g.strokeStyle = 'rgba(190,204,246,.55)'; g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 17.4, 2.6, 5.4); g.stroke()
  if (inside) {
    g.fillStyle = '#7a2a3c'; g.beginPath(); g.arc(0, 0, 13.2, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(0, 0, 11.9, 0, 7); g.clip()
    g.fillStyle = '#cfd5e6'; g.fillRect(-14, -14, 28, 28); g.globalAlpha = .5; for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + .3; line(g, '#aeb6ce', 1.5, [2, 3], [Math.cos(a) * 14, Math.sin(a) * 14]) } g.globalAlpha = 1
    g.fillStyle = '#fbf9f1'; g.beginPath(); g.arc(1.6, 2.4, 8.4, 0, 7); g.fill(); g.fillStyle = '#c9a24a'; g.beginPath(); g.ellipse(1.6, 1.4, 3, 1.5, 0, 0, 7); g.fill(); line(g, '#c9a24a', .7, [-1.4, 4.4], [4.6, 4.4]); g.fillStyle = 'rgba(12,14,30,.34)'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.arc(2.4, 4.2, 12.4, 7, 0, true); g.fill(); g.restore()
  } else {
    const [dx, dy] = [-3.4, -6.2]; g.lineCap = 'round'; line(g, '#0a0b13', 25.4, [0, 0], [dx, dy]); line(g, '#7a2a3c', 25.4, [0, 0], [dx * .3, dy * .3]); g.fillStyle = '#12131e'; g.beginPath(); g.arc(dx * .5, dy * .5, 12.7, 0, 7); g.fill(); const f = g.createLinearGradient(dx - 12, dy - 12, dx + 12, dy + 12); f.addColorStop(0, '#4a4f6c'); f.addColorStop(.42, '#1e2030'); f.addColorStop(1, '#14151f'); g.fillStyle = f; g.beginPath(); g.arc(dx, dy, 13.2, 0, 7); g.fill(); g.strokeStyle = 'rgba(190,204,246,.4)'; g.lineWidth = .8; g.beginPath(); g.arc(dx, dy, 12.8, 2.7, 5.3); g.stroke(); g.fillStyle = 'rgba(214,224,255,.34)'; g.beginPath(); g.ellipse(dx - 4.4, dy - 5, 5, 2.3, -.75, 0, 7); g.fill()
  }
  g.restore()
}

// ---------- the tractor from above ----------
const Y = '#e9b71e', Y2 = '#ffdf62', Y3 = '#b98a10', G1 = '#2f9e3c', G2 = '#55c463', G3 = '#1c6e27'
function tyre(g: Ctx, x: number, y: number, w: number, h: number, t: number, turn = 0) { g.save(); g.translate(x, y); g.rotate(turn); rect(g, '#17181d', -w / 2, -h / 2, w, h, h * .26); g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h * .26); g.clip(); for (let i = -4; i <= 4; i++) { const px = i * 9 + (t * 260) % 9; line(g, '#3b3e49', 2.6, [px, -h / 2], [px + 4, 0]); line(g, '#3b3e49', 2.6, [px, h / 2], [px + 4, 0]) } g.restore() }
/** A hen from above, looking to the right, 46 long; `open`: how far its wings are. */
function henTop(g: Ctx, [body, wing, tail, crest]: readonly [string, string, string, string], t: number, open: number, look: number, pistol = false) {
  for (const i of [-1, 0, 1]) { g.save(); g.translate(-15, 0); g.rotate(i * .42); g.fillStyle = tail; g.beginPath(); g.ellipse(-12, 0, 13, 5, 0, 0, 7); g.fill(); g.restore() }
  for (const s of [-1, 1]) { g.save(); g.translate(2, s * 10); g.rotate(s * (.25 + open * 1.25 + Math.sin(t * 34 + s) * .22 * open)); g.fillStyle = wing; g.beginPath(); g.ellipse(-9, 0, 15 + open * 7, 6 + open * 2, 0, 0, 7); g.fill(); g.restore() }
  g.fillStyle = body; g.beginPath(); g.ellipse(-2, 0, 18, 12.5, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(-5, -4, 9, 4, 0, 0, 7); g.fill()
  g.save(); g.translate(12, 0); g.rotate(look); g.fillStyle = body; g.beginPath(); g.ellipse(4, 0, 9, 7, 0, 0, 7); g.fill(); g.fillStyle = '#f28a1c'; g.beginPath(); g.moveTo(11, -3.4); g.lineTo(20, 0); g.lineTo(11, 3.4); g.fill(); if (pistol) { rect(g, '#23262e', 14, -19, 6.5, 32, 2); rect(g, '#6b727f', 14.6, -19, 2.2, 30, 1); rect(g, '#5a3a22', 19, 5, 11, 7, 2) } g.fillStyle = crest; g.beginPath(); g.ellipse(3, 0, 7, 2.6, 0, 0, 7); g.fill(); for (const s of [-1, 1]) { g.fillStyle = '#ffffff'; g.beginPath(); g.arc(7, s * 5.2, 2.7, 0, 7); g.fill(); g.fillStyle = '#1a1016'; g.beginPath(); g.arc(7.8, s * 5.6, 1.4, 0, 7); g.fill() } g.restore()
}
const HENS: readonly (readonly [x: number, y: number, turn: number, colors: readonly [string, string, string, string], pistol?: boolean])[] = [[84, -18, .4, ['#a65c2e', '#7d4220', '#643318', '#d2402a']], [36, 18, -2.6, ['#4e4e60', '#363644', '#2a2a36', '#d2402a']], [-4, -16, 2.2, ['#efe9dd', '#d3cab8', '#c4bba9', '#d2402a']], [-52, 10, -.5, ['#f7b21b', '#e8961a', '#e5402a', '#e5402a'], true]]
function rig(g: Ctx, t: number, at: Going, skidding: number) {
  const hitch: Point = [at.x - Math.cos(at.head) * HITCH, at.y - Math.sin(at.head) * HITCH], s = RIG
  const placed = (x: number, y: number, a: number, draw: () => void) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); draw(); g.restore() }
  const axle: Point = [hitch[0] - Math.cos(at.tow) * TOW, hitch[1] - Math.sin(at.tow) * TOW]
  for (const [x, y, a, w, l] of [[at.x + 16, at.y + 22, at.head, 164, 96], [axle[0] + 16, axle[1] + 22, at.tow, 204, 108]] as const) placed(x, y, a, () => { g.fillStyle = 'rgba(2,4,14,.55)'; g.beginPath(); g.roundRect(-w / 2, -l / 2, w, l, 22); g.fill() })
  placed(axle[0], axle[1], at.tow, () => {
    line(g, '#23252c', 9, [TOW / s, 0], [92, -22]); line(g, '#23252c', 9, [TOW / s, 0], [92, 22])
    for (const x of [-24, 26]) for (const y of [-57, 57]) tyre(g, x, y, 46, 15, t)
    rect(g, G3, -100, -53, 200, 106, 6); rect(g, '#6d4a2c', -92, -45, 184, 90, 2); for (let i = 1; i < 6; i++) line(g, '#54361f', 2, [-92, -45 + i * 15], [92, -45 + i * 15]); g.fillStyle = 'rgba(2,4,14,.34)'; g.fillRect(-92, -45, 184, 16); g.fillRect(-92, -45, 12, 90)
    // straw, and who holds on to what
    for (let i = 0; i < 24; i++) { const x = -86 + chanceAt(i) * 172, y = -40 + chanceAt(i * 3) * 80, a = chanceAt(i * 5) * 3; line(g, '#d2ad58', 2, [x, y], [x + Math.cos(a) * 13, y + Math.sin(a) * 13]) }
    for (const [i, [x, y, turn, colors, pistol]] of HENS.entries()) { const w = Math.sin(t * 23 + i * 2) * 2 * skidding, slide = clamp01(Math.abs(at.thrown)) * Math.sign(at.thrown); g.save(); g.translate(x + w, lerp(y, slide * 26, Math.abs(slide)) + (pistol ? 4 : 0)); g.rotate(turn + slide * .8 + Math.sin(t * 11 + i) * .2 * skidding); henTop(g, colors, t + i, .25 + .75 * skidding, Math.sin(t * 9 + i * 2) * .5, pistol); g.restore() }
    g.strokeStyle = G1; g.lineWidth = 9; g.beginPath(); g.roundRect(-96, -49, 192, 98, 5); g.stroke(); g.strokeStyle = G2; g.lineWidth = 2.6; g.beginPath(); g.roundRect(-99, -52, 196, 102, 6); g.stroke(); for (const x of [-96, -32, 32, 96]) for (const y of [-49, 49]) rect(g, G3, x - 6, y - 6, 12, 12, 3)
  })
  placed(at.x, at.y, at.head, () => {
    const steer = clamp01(skidding) * -.5
    rect(g, '#23252c', -46, -46, 9, 92); rect(g, '#23252c', 52, -40, 8, 80); for (const y of [-52, 52]) tyre(g, -40, y, 70, 25, t); for (const y of [-41, 41]) tyre(g, 56, y, 44, 16, t, steer)
    rect(g, Y3, 0, -29, 92, 58, 10); rect(g, Y, 0, -26, 90, 52, 9); rect(g, Y2, 4, -9, 82, 9, 4); for (const y of [-21, 17]) for (let i = 0; i < 4; i++) rect(g, '#6b5210', 22 + i * 12, y, 7, 4, 2); rect(g, '#24262c', 86, -23, 8, 46, 3)
    for (const y of [-17, 17]) { g.fillStyle = '#fff6c4'; g.beginPath(); g.arc(92, y, 6.5, 0, 7); g.fill() } g.fillStyle = '#15161a'; g.beginPath(); g.arc(48, 15, 7, 0, 7); g.fill(); g.fillStyle = '#4d5059'; g.beginPath(); g.arc(48, 15, 4, 0, 7); g.fill()
    for (const y of [-47, 47]) rect(g, Y3, -66, y - 9, 52, 18, 8)
    rect(g, Y3, -68, -38, 76, 76, 12); rect(g, '#1f2b4c', 0, -31, 10, 62, 4); rect(g, Y, -66, -36, 68, 72, 11); rect(g, Y2, -60, -30, 54, 24, 8); g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.ellipse(-44, -20, 12, 5, 0, 0, 7); g.fill()
    // what he cannot see through
    g.save(); g.translate(0, 1); g.rotate(-.12 + Math.sin(t * 31) * .03); rect(g, '#5a1522', -31, -29, 62, 60, 2); rect(g, '#a8293f', -32, -31, 62, 60, 2); g.rotate(Math.PI / 2); g.fillStyle = '#f6e8c6'; g.font = '700 10px Georgia, serif'; g.textAlign = 'center'; g.fillText('DER ROSEN-', 0, -14, 52); g.fillText('KAVALIER', 0, -3, 50); g.fillStyle = '#eef2f8'; g.beginPath(); g.arc(0, 11, 7, 0, 7); g.fill(); line(g, '#d9dfe8', 2, [0, 18], [-2, 26]); g.restore()
  })
}
/** Tyre marks: what the clef looks like while it is being written. */
function marks(g: Ctx, k: number, bright: number) {
  if (k <= 0) return
  const { clef } = way(), n = Math.max(2, Math.round(k * (clef.length - 1)))
  const lane = (off: number, color: string, width: number) => { g.strokeStyle = color; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'butt'; g.beginPath(); for (let i = 0; i <= n; i += 3) { const a = clef[Math.max(0, i - 2)], b = clef[Math.min(clef.length - 1, i + 2)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; g.lineTo(clef[i][0] - (b[1] - a[1]) / d * off, clef[i][1] + (b[0] - a[0]) / d * off) } g.stroke() }
  const base = g.globalAlpha; g.save(); g.globalAlpha = .34 * base; lane(0, '#c3cff5', 76); g.globalAlpha = base
  for (const off of [-34, 34]) { lane(off, 'rgba(6,9,24,.8)', 25); g.setLineDash([5, 6]); lane(off - 6, `rgba(196,208,246,${.34 + .2 * bright})`, 9); lane(off + 6, `rgba(196,208,246,${.34 + .2 * bright})`, 9); g.setLineDash([]) } g.restore()
}

// ---------- the scene ----------
/** Where the first notes of the waltz are written: B, D, G and F sharp; the first and the third are long. */
export const WRITTEN: readonly (readonly [x: number, y: number, long: boolean])[] = [[3.35, -1, true], [5.35, -2, false], [8.05, -3.5, true], [10.05, -3, false]]
const LAMPS: readonly Point[] = [[-330, 262], [1010, 470], [1960, -760], [-1050, -960], [620, -880]]
const CARS: readonly (readonly [x: number, y: number, turn: number, which: number])[] = [[1390, 560, .04, 0], [1610, 566, -.03, 1], [-1150, 560, Math.PI, 2], [1840, -900, .02, 1], [1180, -940, Math.PI + .05, 0]]
const PLACE: readonly Point[] = [[-1240, -900], [2010, 560]]
const viewAt = (t: number): View => ({ x: keys(t, [[0, -70], [2.6 * B, 20], [6 * B, 30], [11.4 * B, 690]]), y: keys(t, [[0, 30], [3 * B, 20], [5 * B, -50], [8 * B, -230], [11.4 * B, -176]]), zoom: Math.exp(keys(t, [[0, Math.log(1.5)], [3 * B, Math.log(1.26)], [6.4 * B, Math.log(.86)], [11.4 * B, Math.log(.6)]])), roll: 184 * (1 - smooth(clamp01((t + .3) / (10.6 * B + .3)) ** 1.15)) })

export function spin(g: Ctx, t: number, art: { square: Square }) {
  const { square: S } = art, wt = clock(t), at = going(wt), v = held(viewAt(t), wt, 1, t > A.skids && t < A.turned ? 3.4 : 1), flash = t < A.glows ? 0 : t > A.cuts + .12 ? .55 : 1 - .22 * smooth((t - A.glows) / .3), skidding = smooth((t - A.skids + .1) / .2) * (1 - .4 * smooth((t - A.turned) / .5))
  g.fillStyle = '#0b1126'; g.fillRect(0, 0, STAGE.w, STAGE.h)
  const half = Math.hypot(STAGE.w, STAGE.h) / 2 / v.zoom + 20, tiles = (tile: HTMLCanvasElement) => { const p = g.createPattern(tile, 'repeat')!; p.setTransform(new DOMMatrix().scale(TILE / tile.width)); return p }
  const front: Point = [at.x + Math.cos(at.head) * 92 * RIG, at.y + Math.sin(at.head) * 92 * RIG], on = ramp(t, 0, .25)
  camera(g, v, g => {
    g.fillStyle = tiles(S.stones); g.fillRect(v.x - half, v.y - half, half * 2, half * 2)
    lay(g, S.soft); lay(g, S.water); lay(g, S.paint)
    for (const y of RAILS) { rect(g, 'rgba(4,6,18,.85)', v.x - half, y - 8, half * 2, 16); rect(g, '#7484b8', v.x - half, y - 3.6, half * 2, 7.2); rect(g, flash ? '#ffffff' : '#dbe4ff', v.x - half, y - 2.4, half * 2, 2 + flash * 1.6) }
    g.save(); g.globalAlpha = 1 - .55 * flash; marks(g, at.written, flash); g.restore()
    // where light falls, the stones shine
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = tiles(S.shine)
    for (const [x, y] of LAMPS) { g.globalAlpha = .34; g.beginPath(); g.arc(x, y, 330, 0, 7); g.fill() }
    if (t < A.gone + .4) { g.globalAlpha = .46; g.beginPath(); g.moveTo(front[0], front[1]); g.arc(front[0], front[1], 1050, at.head - .2, at.head + .2); g.fill(); g.globalAlpha = .24; g.beginPath(); g.moveTo(front[0], front[1]); g.arc(front[0], front[1], 760, at.head - .3, at.head + .3); g.fill() }
    g.restore()
    for (const [x, y] of LAMPS) { glow(g, x, y, 460, '#ffcf80', .5); for (const ry of RAILS) if (Math.abs(ry - y) < 380) glow(g, x, ry, 300, '#ffe0a0', .5 * (1 - Math.abs(ry - y) / 380), .05) }
    for (const y of [-15, 15]) { const px = front[0] - Math.sin(at.head) * y, py = front[1] + Math.cos(at.head) * y; beam(g, px, py, at.head * 180 / Math.PI + y * .16, 1150, 14, 400, '#ffe6a4', .6 * on); glow(g, px, py, 90, '#fff0c0', .8) } beam(g, front[0], front[1], at.head * 180 / Math.PI, 1500, 30, 1250, '#ffdf9c', .34 * on)
    // rain that arrives
    for (let i = 0; i < 130; i++) { const life = .5 + chanceAt(i * 3) * .35, n = wt / life + chanceAt(i * 7), c = Math.floor(n), k = n - c, a = chanceAt(i * 1.9 + c * .77), b = chanceAt(i * 4.3 + c * 1.31), x = v.x + (a * 2 - 1) * half, y = v.y + (b * 2 - 1) * half; g.globalAlpha = .42 * (1 - k); g.strokeStyle = '#d3defc'; g.lineWidth = 1.6; g.beginPath(); g.arc(x, y, 3 + k * 20, 0, 7); g.stroke(); if (k > .25) { g.globalAlpha *= .6; g.beginPath(); g.arc(x, y, (k - .25) * 18, 0, 7); g.stroke() } } g.globalAlpha = 1
    for (const [x, y, turn, which] of CARS) { g.save(); g.translate(x, y); g.rotate(turn); lay(g, S.cars[which]); g.restore() }
    { g.save(); g.translate(PLACE[0][0], PLACE[0][1]); lay(g, S.pillar); g.restore(); g.save(); g.translate(PLACE[1][0], PLACE[1][1]); lay(g, S.tree); g.restore() }
  })
  // ---------- people ----------
  camera(g, v, g => {
    const flying: (() => void)[] = []
    for (const p of audience()) {
      if (Math.abs(p.x - v.x) > half + 80 || Math.abs(p.y - v.y) > half + 80) continue
      const d = wt - p.at + .06, hit = p.near < 118, blown = p.near < 330 && d > -.02 ? (1 - p.near / 330) : 0, sway = Math.sin(wt / B * Math.PI / 1.5 + p.seed * .1) * 7, out = Math.atan2(p.y - 0, p.x - 0), k = snap(d / .5) * blown * 90, x = p.x + Math.cos(out) * k - Math.sin(p.turn) * sway, y = p.y + Math.sin(out) * k + Math.cos(p.turn) * sway, after = wt > p.at + .4 || wt > A.skids + 1 ? smooth((wt - Math.max(p.at + .4, A.skids + 1)) / .5) : 0
      let turn = Math.atan2(at.y - y, at.x - x) - p.turn; turn -= Math.round(turn / TAU) * TAU; const faces = p.turn + turn * after * .8
      const look: Look = { coat: COATS[p.seed % COATS.length], hat: !p.woman && p.seed % 5 !== 1, woman: p.woman, hair: ['#2a2230', '#6a4a2a', '#8f8fa0', '#3a2a20'][p.seed % 4], arms: p.canopy >= 0 && !(hit && d > 0) ? [62, 10 + after * 10] : [20 + Math.sin(wt * 6 + p.seed) * 14, 24], step: Math.sin(wt * 5 + p.seed) * .4 }
      if (!(hit && d > 0)) { shade(g, x + 12, y + 16, 50, 42, .5); g.save(); g.translate(x, y); g.rotate(faces); fromAbove(g, look); g.restore() } else if (d < 1.15) flying.push(() => { const u = d / 1.15, h = .52 * 4 * u * (1 - u), px = x + Math.cos(out) * 420 * d + Math.cos(at.head) * 60, py = y + Math.sin(out) * 420 * d - 150 * d, [ax, ay, f] = above(v, px, py, h); g.save(); g.globalAlpha = clamp01((1.15 - d) * 5); g.translate(ax, ay); g.rotate(p.turn + d * 8 * (p.seed % 2 ? 1 : -1)); g.scale(f, f); fromAbove(g, { ...look, arms: [70, 76], spread: 1.7 }); g.restore() })
      if (p.canopy < 0) continue
      const loose = hit || (blown > .46), fly = loose && d > 0 ? d : 0, spinning = p.seed + Math.sin(wt * .9 + p.seed) * .2 + (blown ? snap(d / .8) * 9 * blown * (p.seed % 2 ? 1 : -1) : 0)
      const draw = () => {
        let h = .045, px = x + Math.cos(faces) * 7, py = y + Math.sin(faces) * 7, flip = 1, over = false
        if (fly) { const life = 1.5 + chanceAt(p.seed) * .7, u = Math.min(1, fly / life); h = .045 * (1 - u) + (.3 + chanceAt(p.seed * 3) * .42) * 4 * u * (1 - u); px += Math.cos(out + chanceAt(p.seed * 9) - .5) * 520 * (1 - Math.exp(-fly * 1.6)); py += Math.sin(out + chanceAt(p.seed * 9) - .5) * 520 * (1 - Math.exp(-fly * 1.6)); const a = u * Math.PI * (3 + p.seed % 3 * 2); flip = Math.max(.16, Math.abs(Math.cos(a))); over = Math.cos(a) < 0; if (u >= 1) { flip = 1 - .1 * Math.exp(-(fly - life) * 3) * Math.cos(fly * 14); h = .01 } }
        const [ax, ay, f] = above(v, px, py, h); if (h < .12) shade(g, px + 26 + h * 300, py + 32 + h * 340, 62, 58, .42)
        g.save(); g.translate(ax, ay); g.rotate(spinning + fly * 6); g.scale(f, f * flip); lay(g, over ? S.inside[p.canopy] : S.umbrellas[p.canopy]); g.restore(); if (!over) { g.save(); g.translate(ax, ay); g.scale(f, f * flip); lay(g, S.sheen); g.restore() }
      }
      if (fly) flying.push(draw); else draw()
    }
    // the four who were crossing
    for (const [i, [cx, cy]] of LATE.entries()) {
      const x0 = cx * SP - wt * 34, y0 = cy * SP, p = passes(x0, y0), d = wt - p.at + .1, look: Look = { coat: COATS[i], hat: true, step: Math.sin(wt * 7 + i), arms: [14, 40] }
      if (d < 0) { shade(g, x0 + 12, y0 + 16, 44, 38, .5); g.save(); g.translate(x0, y0); g.rotate(Math.PI + Math.sin(wt * 3 + i) * .14); line(g, '#120e14', 5, [24, 30], [70, 34]); fromAbove(g, look); g.restore() } else if (d < 1.2) flying.push(() => { const u = d / 1.2, h = (.5 + i * .06) * 4 * u * (1 - u), side = i % 2 ? 1 : -1, [ax, ay, f] = above(v, x0 - 520 * d, y0 + side * 620 * d, h); g.save(); g.globalAlpha = clamp01((1.2 - d) * 5); g.translate(ax, ay); g.rotate(Math.PI + d * 9 * side); g.scale(f, f); fromAbove(g, { ...look, hat: false, arms: [74, 80], spread: 1.8 }); g.restore() })
    }
    // ---------- the conductor ----------
    const seenAt = Math.atan2(at.y, at.x), beatNow = t / B, sweep = Math.sin(beatNow * Math.PI / 1.5), turned = ramp(t, 2.3 * B, 2.9 * B), away = ramp(t, A.written, A.turned), facing = keys(t, [[0, Math.PI], [2.2 * B, Math.PI]]) + (() => { if (!turned) return 0; let a = seenAt - Math.PI; while (a > .4) a -= TAU; while (a < -TAU) a += TAU; return a * turned })()
    const face = t < A.written ? facing : lerp(facing - Math.round(facing / TAU) * TAU, .32, away)
    const lit = t < A.skids + .3 ? clamp01(1 - Math.abs(Math.atan2(-at.y, -at.x) - at.head + Math.round((at.head - Math.atan2(-at.y, -at.x)) / TAU) * TAU) / .5) * clamp01(1.3 - Math.hypot(at.x, at.y) / 1500) : 0
    if (lit > .02) { const a = Math.atan2(-front[1], -front[0]), far = 1250; g.save(); g.rotate(a); const f = g.createLinearGradient(0, 0, far, 0); f.addColorStop(0, `rgba(2,3,12,${.75 * lit})`); f.addColorStop(1, 'rgba(2,3,12,0)'); g.fillStyle = f; g.beginPath(); g.moveTo(0, -17); g.lineTo(far, -140); g.lineTo(far, 140); g.lineTo(0, 17); g.fill(); g.beginPath(); g.moveTo(10, 20); g.lineTo(700, 330 + sweep * 90); g.lineTo(716, 296 + sweep * 90); g.lineTo(14, 8); g.fill(); g.restore() }
    const hold = t > A.glows - .1 && t < A.cuts, cut = snap((t - A.cuts) / .16) * (t > A.cuts ? 1 : 0), arms: [number, number] = hold ? [58, 58] : cut ? [lerp(58, 8, cut), lerp(58, -6, cut)] : [48 + sweep * 26, 44 - sweep * 34 + Math.cos(beatNow * Math.PI / .75) * 12]
    shade(g, 14, 18, 52, 46, .6); g.save(); g.rotate(face); g.scale(1.1, 1.1); for (const s of [-1, 1]) { g.fillStyle = '#0e101b'; g.beginPath(); g.moveTo(-6, s * 4); g.quadraticCurveTo(-34, s * 6, -52, s * (13 + Math.sin(wt * 9) * 3)); g.quadraticCurveTo(-36, s * 20, -8, s * 18); g.fill() } fromAbove(g, { coat: '#141624', hair: '#e8e6ee', arms }, hold ? -.5 : sweep * .5); g.fillStyle = '#8fae84'; g.beginPath(); g.arc(1, 0, 7.4, 0, 7); g.fill(); for (const s of [-1, 1]) { g.fillStyle = '#e8e6ee'; g.beginPath(); g.arc(-3, s * 11, 6, 0, 7); g.arc(-10, s * 7, 5, 0, 7); g.fill() } g.restore()

    // ---------- the tractor ----------
    for (let i = Math.ceil((wt - .55) / .022); i * .022 < wt; i++) { const s = i * .022, age = wt - s; if (s < .1 || s > A.gone) continue; const w = going(s), a = chanceAt(i * 1.7), b = chanceAt(i * 3.1), wild = s > A.skids ? 1 : .45; puff(g, w.x - Math.cos(w.head) * 40 + (a - .5) * 190 * wild * (.4 + age * 2.4), w.y - Math.sin(w.head) * 40 + (b - .5) * 190 * wild * (.4 + age * 2.4), 22 + age * 110, '#b4c2ee', .34 * wild * (1 - age / .55)) }
    rig(g, wt, at, skidding)
    for (const f of flying) f()
    // ---------- the lamps, taller than everybody ----------
    for (const [x, y] of LAMPS) { const [hx, hy, f] = above(v, x, y, .17), [mx, my] = above(v, x, y, .16); shade(g, x, y, 26, 26, .7); line(g, '#0e1326', 9, [x, y], [mx, my]); line(g, '#33406a', 2.6, [x - 2, y - 2], [mx - 2, my - 2]); g.save(); g.translate(hx, hy); g.scale(f, f); rect(g, '#141a30', -34, -13, 68, 26, 12); rect(g, '#fff2c0', -26, -7, 52, 14, 7); g.restore(); glow(g, hx, hy, 190, '#ffe2a0', .75) }
    // ---------- what the wheels wrote ----------
    if (t > A.glows - .02) {
      const k = snap((t - A.glows + .02) / .34), dead = 1 - .5 * smooth((t - A.cuts) / .1)
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; for (const [more, a] of [[52, .07], [30, .1], [14, .18]] as const) { g.globalAlpha = a * dead; g.fillStyle = '#ffb02e'; g.fill(clefTo(k, more)) } g.restore()
      g.save(); g.globalAlpha = dead; g.fillStyle = '#ffc94a'; g.fill(clefTo(k)); g.fillStyle = '#fff3c4'; g.globalAlpha = .75 * dead; g.fill(clefTo(k, -9)); if (k > .96) { g.globalAlpha = dead; g.fillStyle = '#ffc94a'; g.beginPath(); g.arc(DOT[0], DOT[1], .27 * SP, 0, 7); g.fill(); g.fillStyle = '#fff3c4'; g.globalAlpha = .75 * dead; g.beginPath(); g.arc(DOT[0], DOT[1], .27 * SP - 9, 0, 7); g.fill() } g.restore(); glow(g, 0, -200, 900, '#ffb43c', .24 * k * dead); glow(g, DOT[0], DOT[1], 190, '#ffcf6a', .5 * k * dead)
    }
    // ---------- the exhaust plays ----------
    for (let i = Math.ceil((wt - 1.25) / .1); i * .1 < wt; i++) { const s = i * .1, age = wt - s; if (s < .3 || s > A.turned) continue; const w = going(s), ex = w.x + Math.cos(w.head) * 44, ey = w.y + Math.sin(w.head) * 44, h = .06 + age * .52, [ax, ay, f] = above(v, ex + Math.sin(i * 2.4) * 130 * age, ey + Math.cos(i * 1.7) * 130 * age, h); g.save(); g.globalAlpha = clamp01((1.25 - age) * 4) * clamp01(age * 12); g.translate(ax, ay); g.rotate(-(v.roll ?? 0) * Math.PI / 180); note(g, 0, 0, .72 * f, NOTES[((i % 7) + 7) % 7], Math.sin(age * 6 + i) * .4, i % 4 === 2); g.restore() }
  })
  // ---------- the flash that stays ----------
  if (flash > 0) { veil(g, '#8ea6ea', .34 * flash, 'lighter'); veil(g, '#dfe8ff', .75 * Math.exp(-(t - A.glows) * 13)) }
  // ---------- hats and canes come down where the notes are ----------
  camera(g, v, g => {
    const cane = (x: number, y: number, long: number, turn: number, s = 1) => { g.save(); g.translate(x, y); g.rotate(turn); g.scale(s, s); line(g, 'rgba(255,226,160,.85)', 21, [0, 0], [0, long]); line(g, '#0c0c14', 15.5, [0, 0], [0, long]); line(g, 'rgba(180,196,240,.5)', 3, [-4, 14], [-4, long - 40]); rect(g, '#d9b65a', -9.5, long - 34, 19, 34, 5); g.restore() }
    const arrive = (at: number, x: number, y: number, draw: (bigger: number, turn: number) => void, from: Point = [1, -1]) => { const u = (t - at + .3) / .3; if (u <= 0) return; const k = snap(u), late = t - at, far = 1 - k, down = 1 - .72 * clamp01((t - A.cuts) / .24) ** 2; g.save(); g.translate(v.x + (x + from[0] * 1300 * far - v.x) * down, v.y + (y + from[1] * 1300 * far + (late > 0 ? Math.sin(late * 1.9 + x) * 5 : 0) - v.y) * down); draw((1 + far * 2.2 + (late > 0 ? .16 * Math.exp(-late * 9) * Math.cos(late * 26) : 0)) * down, far * 4.5 + (late > 0 ? Math.sin(late * 1.4 + y) * .02 : 0) + (1 - down) * 2.4); g.restore() }
    // (the key: one sharp, on the highest rail)
    for (const [i, [dx, dy, long, turn]] of ([[-34, -205, 410, .02], [34, -225, 410, .02], [92, -76, 184, 1.36], [92, 40, 184, 1.36]] as const).entries()) arrive(A.sharp + i * .07, 1.78 * SP, -3 * SP, (s, r) => { g.rotate(r); g.scale(s * .74, s * .74); cane(dx, dy, long, turn, 1) }, [i % 2 ? .6 : -.4, -1])
    for (const [i, [nx, ny, long]] of WRITTEN.entries()) arrive(A.hats[i], nx * SP, ny * SP, (s, r) => { shade(g, 56, 84, 200, 150, .3 * clamp01(2 - s)); g.rotate(r); g.scale(s, s); cane(-.52 * SP, 18, 3.35 * SP, 0); g.rotate(-.36); g.scale(1.2, .88); g.fillStyle = 'rgba(255,226,160,.85)'; g.beginPath(); g.arc(0, 0, 108, 0, 7); g.fill(); hatTop(g, 5.8, long) }, i % 2 ? [-.3, -1] : [.8, -.8])
  })
  // ---------- rain between the camera and the square ----------
  g.save(); g.translate(STAGE.w / 2, STAGE.h / 2); g.strokeStyle = '#d5e0ff'; g.lineCap = 'round'
  for (let i = 0; i < 150; i++) { const life = .34 + chanceAt(i * 3.3) * .2, n = wt / life + chanceAt(i * 5.7), c = Math.floor(n), k = n - c, a = chanceAt(i * 2.1 + c * .61) * TAU, r = 90 + Math.sqrt(chanceAt(i * 6.1 + c * 1.7)) * 760, h = .82 * (1 - k), h2 = Math.min(.86, h + .1), f1 = 1 / (1 - h), f2 = 1 / (1 - h2), x = Math.cos(a) * r, y = Math.sin(a) * r; if (Math.abs(x * f1) > 900 || Math.abs(y * f1) > 520) continue; g.globalAlpha = .14 + .26 * h; g.lineWidth = .9 + h * 2.4; g.beginPath(); g.moveTo(x * f1, y * f1); g.lineTo(x * f2, y * f2); g.stroke() }
  g.restore(); g.globalAlpha = 1
  vignette(g, .72 - .3 * flash, .5); void linear; void back; void ramp
}
