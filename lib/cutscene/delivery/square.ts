// The square before the Opera seen from above, in the rain: cobbles laid in fans and five rails side by side, and what the
// tractor writes on them when it loses its grip. The conductor stands at 0, 0, on the second rail from below; whoever
// skids round him from there draws what that rail is named after.
import { chanceAt, clamp01, keys, lerp, smooth, type Ctx } from '../timeline'
import { under, type Point, type Tone } from '../drawing'
import { line, rect, sheet, type Sheet } from '../stagecraft'
import { ABOVE as A } from './beats'

/** From one rail to the next. */
export const SP = 178
export const RAILS = [-3, -2, -1, 0, 1].map(n => n * SP)
/** The white line across the rails, where vehicles stop. */
export const STOP_LINE = 6.7 * SP
const RAD = Math.PI / 180

// ---------- the way of the tractor ----------
const COMES: readonly Point[] = [[8.6, 1], [6.8, 1], [5, 1], [3.6, 1], [2.4, .98], [1.5, .88], [.75, .7]]
const CLEF: readonly Point[] = [[.12, .54], [-.38, .36], [-.5, -.18], [-.14, -.64], [.46, -.62], [.93, -.04], [.76, .66], [.06, 1], [-.76, .8], [-1.31, .08], [-1.22, -.86], [-.64, -1.78], [.08, -2.6], [.55, -3.42], [.52, -4.08], [.24, -4.42], [-.05, -4.1], [-.12, -3.3], [.03, -2.2], [.22, -1], [.42, .4], [.54, 1.42], [.42, 2.06], [.02, 2.34], [-.4, 2.2], [-.5, 1.84]]
const GOES: readonly Point[] = [[-.5, 1.84], [-.42, 1.98], [.1, 2.14], [1.4, 2.16], [3.4, 2.04], [6, 1.94], [9, 1.88], [13, 1.8]]
/** Evenly spaced points of a curve through these, `step` units apart. */
function curve(through: readonly Point[], step = 8): Point[] {
  const fine: Point[] = []
  for (let i = 0; i < through.length - 1; i++) {
    const a = through[Math.max(0, i - 1)], b = through[i], c = through[i + 1], d = through[Math.min(through.length - 1, i + 2)]
    for (let k = 0; k < 24; k++) { const t = k / 24, at = (j: 0 | 1) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t) * SP; fine.push([at(0), at(1)]) }
  }
  const end = through[through.length - 1]; fine.push([end[0] * SP, end[1] * SP])
  const out: Point[] = [fine[0]]; let left = step
  for (let i = 1; i < fine.length; i++) {
    let [x, y] = fine[i - 1]; const [tx, ty] = fine[i]
    for (let d = Math.hypot(tx - x, ty - y); d >= left; d = Math.hypot(tx - x, ty - y)) { x += (tx - x) * left / d; y += (ty - y) * left / d; out.push([x, y]); left = step }
    left -= Math.hypot(tx - x, ty - y)
  }
  return out
}
export type Going = { x: number; y: number; /** where the tractor and its trailer point (radians) */ head: number; tow: number; /** how hard everybody in the trailer is thrown to its left (-1) or right (1) */ thrown: number; /** how much of the clef is written, 0 to 1 */ written: number }
/** How far the hitch is behind the tractor's middle, and the trailer's axle behind the hitch. */
export const HITCH = 60, TOW = 122
const HZ = 120
let known: { way: Going[]; clef: Point[] } | null = null
/** The whole way, worked out once: along the lowest rail, round the conductor, up, over, down the stem turning on itself,
 * a last turn on the spot, and backwards out of the square. */
export function way() {
  if (known) return known
  const comes = curve([...COMES, CLEF[0]]), clef = curve(CLEF), goes = curve(GOES), B = A.beat
  // each stretch is run through at its own pace, its ends at the beats they belong to
  const pace = (from: number, to: number, speeds: readonly (readonly [number, number])[]) => {
    const n = Math.round((to - from) * HZ * 4), sums = [0]; for (let i = 0; i < n; i++) sums.push(sums[i] + keys((i + .5) / n, speeds))
    return (t: number) => sums[Math.round(clamp01((t - from) / (to - from)) * n)] / sums[n]
  }
  const start = A.skids - 2.6 * B, along = pace(start, A.skids, [[0, 1], [.7, 1], [1, .84]]), round = pace(A.skids, A.written, [[0, .84], [.3, 1], [.5, 1.1], [.6, .74], [.68, 1], [.86, 1.3], [.95, .7], [1, .35]])
  const raw = (t: number) => { // the middle of the tractor, and the way it goes
    const [p, k] = t < A.skids ? [comes, along(t)] : t < A.written ? [clef, round(t)] : [goes, clamp01(Math.max(0, t - A.written - .12) / (A.gone - A.written - .12)) ** 1.2], f = k * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), u = f - i
    const a = p[Math.max(0, i - 3)], b = p[Math.min(p.length - 1, i + 4)]
    return { x: lerp(p[i][0], p[i + 1][0], u), y: lerp(p[i][1], p[i + 1][1], u), go: Math.atan2(b[1] - a[1], b[0] - a[0]) }
  }
  const out: Going[] = []; let go = Math.PI, head = Math.PI, tow = Math.PI, spun = 0, was: Point | null = null
  for (let i = 0; i <= Math.ceil(A.long * HZ); i++) {
    const t = i / HZ, now = raw(t); let turn = now.go - go; turn -= Math.round(turn / Math.PI / 2) * Math.PI * 2; go += turn
    const beats = (t - A.skids) / B
    if (t < A.written) {
      // the nose looks into the turn; going down the stem it goes round once
      const slip = keys(beats, [[-.5, 0], [.6, 34], [3, 24], [3.9, 4], [4.4, -32], [4.95, -34], [6.35, 338], [6.7, 386], [7, 392]]); head = go + slip * RAD; spun = head
    } else {
      // one more turn on the spot, and it is left looking back at where it was
      const back = Math.PI, end = back + Math.PI * 2 * Math.ceil((spun + 5.6 - back) / (Math.PI * 2)), k = clamp01((t - A.written) / (A.turned - A.written)); head = lerp(spun, end, 1 - (1 - k) ** 2.2)
    }
    const hx = now.x - Math.cos(head) * HITCH, hy = now.y - Math.sin(head) * HITCH
    if (was) for (let k = 0; k < 4; k++) tow += (-(hx - was[0]) * Math.sin(tow) + (hy - was[1]) * Math.cos(tow)) / TOW / 4
    // (a trailer does not fold flat against its tractor; pushed backwards, it ends up straight behind it)
    let fold = head - tow; fold -= Math.round(fold / Math.PI / 2) * Math.PI * 2; const most = lerp(1.25, .04, smooth((t - A.written - .35) / .6)); if (Math.abs(fold) > most) tow = head - Math.sign(fold) * most
    was = [hx, hy]
    const before = out[out.length - 1]; let d = before ? tow - before.tow : 0; d -= Math.round(d / Math.PI / 2) * Math.PI * 2
    out.push({ x: now.x, y: now.y, head, tow, thrown: before ? lerp(before.thrown, clamp01(Math.abs(d) * HZ / 7) * -Math.sign(d), .08) : 0, written: t < A.skids ? 0 : t < A.written ? round(t) : 1 })
  }
  return known = { way: out, clef }
}
export function going(t: number): Going {
  const { way: w } = way(), f = Math.max(0, Math.min(w.length - 1.001, t * HZ)), i = Math.floor(f), k = f - i, a = w[i], b = w[i + 1]
  return { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), head: lerp(a.head, b.head, k), tow: lerp(a.tow, b.tow, k), thrown: lerp(a.thrown, b.thrown, k), written: lerp(a.written, b.written, k) }
}
/** The second in which the tractor passes closest to a place, and how close that is. */
export function passes(x: number, y: number) {
  const { way: w } = way(); let near = Infinity, at = 0
  for (let i = 0; i < w.length; i += 2) { const d = Math.hypot(w[i].x - x, w[i].y - y); if (d < near) { near = d; at = i / HZ } }
  return { at, near }
}
/** How wide the pen of the clef is, along it (0 to 1). */
const pen = (k: number) => SP * keys(k, [[0, .13], [.06, .22], [.13, .2], [.24, .3], [.33, .18], [.46, .3], [.58, .2], [.66, .3], [.74, .13], [.8, .12], [.93, .15], [1, .1]])
/** The clef from its start to `k` of it, as one stroke of a broad pen, `more` units wider all round. */
export function clefTo(k: number, more = 0): Path2D {
  const { clef } = way(), n = Math.max(1, Math.round(k * (clef.length - 1))), path = new Path2D(), left: Point[] = [], right: Point[] = []
  for (let i = 0; i <= n; i += i + 3 > n && i < n ? n - i : 3) {
    const a = clef[Math.max(0, i - 2)], b = clef[Math.min(clef.length - 1, i + 2)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = pen(i / (clef.length - 1)) / 2 * Math.min(1, (n - i) / 4 + .3) + more, nx = -(b[1] - a[1]) / d * w, ny = (b[0] - a[0]) / d * w
    left.push([clef[i][0] + nx, clef[i][1] + ny]); right.push([clef[i][0] - nx, clef[i][1] - ny])
    if (i === n) break
  }
  path.moveTo(left[0][0], left[0][1]); for (const p of left) path.lineTo(p[0], p[1]); for (const p of right.reverse()) path.lineTo(p[0], p[1]); path.closePath()
  return path
}
/** The dot the stem ends in: where it turned on the spot. */
export const DOT: Point = [-.36 * SP, 1.9 * SP]

// ---------- what the square is made of ----------
const N: Tone = under('#93a2dc', '#0b1330', .26)
/** Cobbles laid in fans, one tile of them: `wet` paints only what shines. */
function fans(g: Ctx, wet: boolean) {
  const W = 132, H = 66, n = 4
  if (!wet) { g.fillStyle = '#10172e'; g.fillRect(0, 0, W * n, H * n * 2) }
  for (let row = -2; row <= n * 2 + 1; row++) for (let col = -1; col <= n; col++) {
    const cx = (col + (row % 2 ? .5 : 0)) * W + W / 2, cy = row * H + H, id = ((row + n * 4) % (n * 2)) * 31 + ((col + n) % n) * 7
    if (!wet) { g.save(); g.beginPath(); g.arc(cx, cy, W * .72, Math.PI * 1.08, Math.PI * 1.92); g.lineTo(cx, cy); g.fillStyle = '#10172e'; g.fill(); g.restore() }
    for (let ring = 1; ring <= 9; ring++) {
      const r = ring * 10.4, many = Math.max(2, Math.round(r * 2.5 / 11.4))
      for (let i = 0; i < many; i++) {
        const a = Math.PI * (1.1 + .8 * (i + .5) / many), c = chanceAt(id * 3.1 + ring * 17 + i * 5.3), x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r
        g.save(); g.translate(x, y); g.rotate(a + Math.PI / 2 + (c - .5) * .16); const w = Math.min(10.4, r * 2.5 / many - 1.1), h = 9
        if (wet) { if (c > .42) { g.globalAlpha = .25 + (c - .42) * 1.1; g.fillStyle = '#ffedc6'; g.beginPath(); g.roundRect(-w / 2 + 1.2, -h / 2 + 1, w * (.35 + c * .3), 2.6, 1.2); g.fill() } }
        else { g.fillStyle = ['#2a3556', '#313d62', '#252f4d', '#38456c', '#2d3859', '#343f5c'][Math.floor(c * 6)]; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 2.6); g.fill(); g.fillStyle = 'rgba(150,170,226,.17)'; g.fillRect(-w / 2 + 1, -h / 2 + .8, w - 2.4, 1.8) }
        g.restore()
      }
    }
  }
}
/** What lies on it: standing water, stains, tracks of others, manholes, a crossing, the line where one stops. */
function stains(g: Ctx) {
  for (let i = 0; i < 60; i++) { const x = -2200 + chanceAt(i * 1.7) * 6400, y = -2100 + chanceAt(i * 3.3) * 3700; g.globalAlpha = .16 + chanceAt(i) * .2; g.fillStyle = i % 3 ? '#070c1e' : '#46558a'; g.beginPath(); g.ellipse(x, y, 90 + chanceAt(i * 5) * 260, 60 + chanceAt(i * 7) * 130, chanceAt(i * 9) * 3, 0, 7); g.fill() }
  g.globalAlpha = 1
}
function markings(g: Ctx) {
  // the line where one stops, worn
  for (let i = 0; i < 60; i++) { const y = -3.12 * SP + i * 4.24 * SP / 60; g.globalAlpha = .5 + chanceAt(i * 3) * .4; rect(g, '#aeb9dc', STOP_LINE - 15 + chanceAt(i) * 3, y, 27 + chanceAt(i * 7) * 3, 4.24 * SP / 60 + .6) }
  // a crossing, far to the left
  for (let i = 0; i < 9; i++) { g.globalAlpha = .4 + chanceAt(i) * .15; rect(g, '#9ba7ce', -1860, -3.4 * SP + i * 118, 190, 58, 3) }
  g.globalAlpha = 1
  for (const [x, y] of [[-560, 330], [860, -660], [1900, 300], [330, 560]]) { g.fillStyle = '#0c1226'; g.beginPath(); g.arc(x, y, 37, 0, 7); g.fill(); g.strokeStyle = '#4b5a86'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 31, 0, 7); g.stroke(); for (let i = -2; i <= 2; i++) line(g, '#33406a', 4, [x - 22, y + i * 10], [x + 22, y + i * 10]) }
}
/** Water standing on the stones, giving back the sky. */
const PUDDLES: readonly (readonly [x: number, y: number, rx: number, ry: number])[] = [[-700, -430, 170, 86], [560, 84, 150, 52], [980, -450, 180, 70], [-400, 610, 210, 80], [1500, 64, 160, 56], [300, -960, 170, 70], [1840, -720, 190, 84], [-1080, 140, 180, 96]]
function puddles(g: Ctx) {
  for (const [i, [x, y, rx, ry]] of PUDDLES.entries()) {
    const edge = (more: number) => { g.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 2, r = 1 + .16 * Math.sin(a * 3 + i) + .1 * Math.sin(a * 5 + i * 2) + .05 * Math.sin(a * 9); g.lineTo(x + Math.cos(a) * (rx + more) * r, y + Math.sin(a) * (ry + more) * r) } g.closePath() }
    g.fillStyle = 'rgba(8,13,32,.5)'; edge(12); g.fill(); const f = g.createLinearGradient(x - rx, y - ry, x + rx, y + ry); f.addColorStop(0, '#56679f'); f.addColorStop(.45, '#33416f'); f.addColorStop(1, '#1d284e'); g.fillStyle = f; edge(0); g.fill()
    g.save(); edge(0); g.clip(); g.fillStyle = 'rgba(214,226,255,.32)'; g.beginPath(); g.ellipse(x - rx * .36, y - ry * .4, rx * .5, ry * .22, -.3, 0, 7); g.fill(); g.restore()
  }
}
/** An umbrella from above, open, 116 across; `inner`: turned over, its ribs and its handle showing. */
function umbrella(g: Ctx, color: string, inner = false) {
  const R = 58, at = (i: number, r: number): Point => [Math.cos(i * Math.PI / 4) * r, Math.sin(i * Math.PI / 4) * r]
  for (let i = 0; i < 8; i++) {
    const a = at(i, R), b = at(i + 1, R), m = at(i + .5, R * .86), p = new Path2D(); p.moveTo(0, 0); p.lineTo(a[0], a[1]); p.quadraticCurveTo(m[0], m[1], b[0], b[1]); p.closePath()
    g.fillStyle = N(color); g.fill(p); g.fillStyle = inner ? 'rgba(4,6,18,.45)' : i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(4,6,18,.12)'; g.fill(p)
  }
  for (let i = 0; i < 8; i++) line(g, inner ? '#c3cbe2' : 'rgba(6,8,20,.42)', inner ? 2.2 : 1.6, [0, 0], at(i, R - 1))
  if (inner) { for (let i = 0; i < 8; i++) line(g, '#8f99b8', 1.4, at(i, R * .5), [0, 0]); line(g, N('#8a5a34'), 6, [0, 0], [34, 26]); g.strokeStyle = N('#8a5a34'); g.lineWidth = 6; g.beginPath(); g.arc(40, 20, 9, 2.2, 5.4); g.stroke() } else { g.fillStyle = '#d6deF4'; g.beginPath(); g.arc(0, 0, 3.4, 0, 7); g.fill() }
}
export const CANOPIES = ['#20263d', '#20263d', '#d23c4c', '#20263d', '#e6ac3c', '#2f9a8c', '#20263d', '#e08aa8', '#20263d', '#7d62b8', '#efe6d0'] as const
/** What falls on a canopy wherever it is turned: the moon on one side, the night on the other. */
function sheen(g: Ctx) { const f = g.createRadialGradient(-22, -26, 4, 0, 0, 62); f.addColorStop(0, 'rgba(214,226,255,.42)'); f.addColorStop(.35, 'rgba(150,170,230,.12)'); f.addColorStop(.7, 'rgba(5,8,24,.1)'); f.addColorStop(1, 'rgba(5,8,24,.5)'); g.fillStyle = f; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, m = a + Math.PI / 8, b = a + Math.PI / 4; if (!i) g.moveTo(58, 0); g.quadraticCurveTo(Math.cos(m) * 50, Math.sin(m) * 50, Math.cos(b) * 58, Math.sin(b) * 58) } g.fill() }
/** A Beetle parked, from above, 170 long, looking right. */
function beetle(g: Ctx, color: string) {
  g.fillStyle = 'rgba(3,5,14,.55)'; g.beginPath(); g.roundRect(-80, -28, 172, 76, 34); g.fill()
  for (const [x, y] of [[-52, -36], [50, -36], [-52, 36], [50, 36]]) rect(g, '#0b0d16', x - 17, y - 6, 34, 12, 4)
  g.fillStyle = N(color); g.beginPath(); g.ellipse(-52, 0, 34, 35, 0, 0, 7); g.ellipse(52, 0, 33, 34, 0, 0, 7); g.fill(); g.beginPath(); g.roundRect(-72, -28, 144, 56, 26); g.fill()
  g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.roundRect(-70, -26, 140, 18, 14); g.fill()
  g.fillStyle = '#131a33'; g.beginPath(); g.roundRect(-34, -24, 62, 48, 16); g.fill(); g.fillStyle = N(color); g.beginPath(); g.roundRect(-24, -21, 38, 42, 13); g.fill(); g.fillStyle = 'rgba(214,226,255,.3)'; g.beginPath(); g.ellipse(-10, -10, 13, 5, -.2, 0, 7); g.fill()
  line(g, 'rgba(10,12,26,.5)', 2, [32, 0], [80, 0]); line(g, 'rgba(10,12,26,.5)', 2, [-40, -9], [-70, -8]); line(g, 'rgba(10,12,26,.5)', 2, [-40, 9], [-70, 8]); rect(g, '#8f99b8', 82, -26, 5, 52, 2); rect(g, '#8f99b8', -90, -26, 5, 52, 2); for (const y of [-22, 22]) { g.fillStyle = '#c9d4f2'; g.beginPath(); g.arc(74, y, 6, 0, 7); g.fill(); g.fillStyle = '#8c2430'; g.beginPath(); g.arc(-78, y, 4.6, 0, 7); g.fill() }
}
/** The pillar of posters and a tree with nothing on it yet: both from above. */
const pillarTop = (g: Ctx) => { g.fillStyle = 'rgba(3,5,14,.5)'; g.beginPath(); g.arc(16, 20, 62, 0, 7); g.fill(); g.fillStyle = N('#3f5a4a'); g.beginPath(); g.arc(0, 0, 58, 0, 7); g.fill(); g.fillStyle = N('#58806a'); g.beginPath(); g.arc(-5, -6, 42, 0, 7); g.fill(); for (let i = 0; i < 12; i++) line(g, 'rgba(8,14,20,.4)', 2, [Math.cos(i * .5236) * 10, Math.sin(i * .5236) * 10], [Math.cos(i * .5236) * 57, Math.sin(i * .5236) * 57]); g.fillStyle = N('#8fb8a0'); g.beginPath(); g.arc(-2, -3, 11, 0, 7); g.fill() }
function tree(g: Ctx) {
  const grow = (x: number, y: number, a: number, long: number, wide: number, seed: number) => { const x2 = x + Math.cos(a) * long, y2 = y + Math.sin(a) * long; line(g, wide > 5 ? '#1a1f36' : '#2a3150', wide, [x, y], [x2, y2]); if (wide > 1.6) for (let i = 0; i < 3; i++) grow(x2, y2, a + (chanceAt(seed + i) - .5) * 1.7, long * (.55 + chanceAt(seed * 3 + i) * .25), wide * .6, seed * 3 + i + 1) }
  for (let i = 0; i < 7; i++) grow(0, 0, i * .9 + chanceAt(i) * .5, 46, 9, i * 11 + 2)
  g.fillStyle = '#12172b'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill()
}
export type Square = { stones: HTMLCanvasElement; shine: HTMLCanvasElement; soft: Sheet; paint: Sheet; water: Sheet; umbrellas: Sheet[]; inside: Sheet[]; sheen: Sheet; cars: Sheet[]; pillar: Sheet; tree: Sheet; /** pixels per unit of the tiles */ grain: number }
export const TILE = 528
export function buildSquare(k: number): Square {
  const grain = Math.min(1.6, 1.3 * k), s = Math.min(3, 1.7 * k), tile = (wet: boolean) => { const c = document.createElement('canvas'); c.width = c.height = Math.round(TILE * grain); const g = c.getContext('2d')!; g.scale(c.width / TILE, c.height / TILE); fans(g, wet); return c }
  return {
    stones: tile(false), shine: tile(true), grain, soft: sheet([-2400, -2200, 6800, 4000], .12 * k, stains, 24), paint: sheet([-1900, -1000, 4300, 1800], .5 * k, markings), water: sheet([-1500, -1300, 3900, 2200], .5 * k, puddles, 2),
    umbrellas: CANOPIES.map(c => sheet([-62, -62, 124, 124], s, g => umbrella(g, c))), inside: CANOPIES.map(c => sheet([-62, -62, 124, 124], s, g => umbrella(g, c, true))), sheen: sheet([-62, -62, 124, 124], s, sheen),
    cars: ['#e8dcc0', '#7fb0c4', '#c9463a'].map(c => sheet([-100, -56, 210, 120], 1.3 * k, g => beetle(g, c))), pillar: sheet([-80, -80, 170, 170], k, pillarTop), tree: sheet([-190, -190, 380, 380], .8 * k, tree),
  }
}
