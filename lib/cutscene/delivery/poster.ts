// The poster of the Opera's opening night: glued on the pillar of the street, and, once the tractor goes through it, a
// wet sheet of paper that the wind presses on the glass of the cab. Its middle is at 0, 0; 92 by 132.
import { chanceAt, type Ctx } from '../timeline'
import { plain, type Tone } from '../drawing'
import { across, down, line, rect, sheet, type Sheet } from '../stagecraft'

const W = 92, H = 132
/** The sheet's outline: whole on the pillar; torn off it, it left a piece of its top and a corner behind. */
function outline(g: Ctx, torn: boolean) {
  g.beginPath()
  if (!torn) { g.rect(-W / 2, -H / 2, W, H); return }
  g.moveTo(-46, -49); for (let i = 1; i <= 7; i++) g.lineTo(-46 + i * 4.6, -49 - i * 2.3 - (i % 2 ? 2.8 : -.6)); for (let i = 1; i <= 11; i++) g.lineTo(-13.8 + i * 5.44, -65 + chanceAt(i * 3) * 3.6)
  g.lineTo(46, 47); for (let i = 1; i <= 5; i++) g.lineTo(46 - i * 4.4, 47 + i * 3.7 + (i % 2 ? 2 : -1)); g.lineTo(-45, 66); g.closePath()
}
/** The silver rose he brings her. */
function rose(g: Ctx, tone: Tone) {
  g.strokeStyle = tone('#c3cede'); g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(1, 2); g.bezierCurveTo(7, 14, -5, 24, 1, 39); g.stroke()
  for (const [x, y, r] of [[3, 14, .5], [-1, 25, 2.5]] as const) { g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = tone('#aab7cc'); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(8, -9, 19, -4); g.quadraticCurveTo(12, 6, 0, 0); g.fill(); line(g, tone('#eef3fa'), .8, [1, 0], [16, -3.4]); g.restore() }
  for (let i = 0; i < 5; i++) { g.save(); g.translate(0, -8); g.rotate(i * 1.2566 + .3); g.fillStyle = tone(i % 2 ? '#dfe7f2' : '#c6d1e2'); g.beginPath(); g.ellipse(0, -8, 9.4, 8, 0, 0, 7); g.fill(); g.restore() }
  g.fillStyle = tone('#f4f7fc'); g.beginPath(); g.arc(0, -8, 8.6, 0, 7); g.fill(); g.strokeStyle = tone('#8e9bb4'); g.lineWidth = 1.5
  g.beginPath(); g.arc(0, -8, 6, .5, 4.4); g.stroke(); g.beginPath(); g.arc(.6, -7.4, 3.2, 2.4, 6.6); g.stroke()
}
/** What is printed on it. */
export function printed(g: Ctx, tone: Tone = plain, torn = false) {
  outline(g, torn); g.save(); g.clip()
  g.fillStyle = tone('#efe5cb'); g.fillRect(-W / 2, -H / 2, W, H); g.fillStyle = down(g, -61, 61, tone('#b32c42'), tone('#7f1b2f')); g.fillRect(-41, -61, 82, 122)
  g.textAlign = 'center'; g.fillStyle = tone('#f7ebcd'); g.font = '700 6.6px Arial, sans-serif'; g.fillText('OPERNHAUS DORTMUND', 0, -50, 74); rect(g, tone('#f7ebcd'), -37, -46.4, 74, .9)
  g.font = '700 11px Georgia, serif'; g.fillText('DER', 0, -34); g.font = '700 16px Georgia, serif'; g.fillText('ROSEN-', 0, -19.5); g.fillText('KAVALIER', 0, -5, 76)
  g.save(); g.translate(0, 18); g.scale(.86, .86); rose(g, tone); g.restore()
  g.fillStyle = tone('#f7ebcd'); g.font = '700 8.6px Arial, sans-serif'; g.fillText('3. MÄRZ 1966', 0, 58, 76); g.restore()
}
/** The sheet once it is loose: creased, wet along its edges; and its back, with the glue. */
function loose(g: Ctx, back: boolean) {
  if (back) { outline(g, true); g.fillStyle = '#e4d8bb'; g.fill() } else printed(g, plain, true)
  g.globalCompositeOperation = 'source-atop'
  if (back) for (let i = 0; i < 16; i++) { g.strokeStyle = i % 3 ? 'rgba(150,128,92,.28)' : 'rgba(255,252,240,.5)'; g.lineWidth = 5 + chanceAt(i) * 6; g.beginPath(); g.moveTo(-50, -60 + i * 8.4); g.quadraticCurveTo(0, -66 + i * 8.4 + chanceAt(i * 5) * 14, 50, -60 + i * 8.4); g.stroke() }
  g.fillStyle = across(g, -46, 46, 'rgba(30,16,30,.34)', 'rgba(30,16,30,0)', 'rgba(30,16,30,.2)'); g.fillRect(-50, -70, 100, 140)
  for (const [a, b, c] of [[[-46, -20], [-8, -30], [46, -52]], [[-46, 34], [2, 22], [46, 30]], [[-24, 70], [-14, 20], [-26, -66]], [[22, 70], [12, 26], [30, -70]], [[-46, 6], [-20, 2], [-8, -30]]] as const) {
    line(g, 'rgba(24,4,18,.34)', 1.5, a, b, c); line(g, 'rgba(255,240,226,.4)', 1, [a[0], a[1] + 1.4], [b[0], b[1] + 1.4], [c[0], c[1] + 1.4])
  }
  g.globalCompositeOperation = 'source-over'
}
const BOX = [-50, -70, 100, 140] as const
let sheets: { front: Sheet; back: Sheet; dark: Sheet; light: Sheet } | null = null
function paper() {
  const flat = (color: string) => sheet(BOX, 1, g => { outline(g, true); g.fillStyle = color; g.fill() })
  return sheets ??= { front: sheet(BOX, 4, g => loose(g, false)), back: sheet(BOX, 4, g => loose(g, true)), dark: flat('#16040f'), light: flat('#fff3e2') }
}
/** The torn sheet, `s` times its size, at the second `t`. Held by its right edge (`hangs`: by its top one), it waves in the
 * `wind` (the steepest it gets, in radians) all the way to the other. */
export function poster(g: Ctx, s: number, t = 0, wind = 0, { hangs = false, back = false } = {}) {
  const { front, back: other, dark, light } = paper(), art = back ? other : front, [x, y, w, h] = BOX, n = wind ? s > 1.5 ? 28 : 14 : 1, step = (hangs ? h : w) / n
  g.save(); g.scale(s, s)
  for (let i = 0, at = hangs ? y : x + w, lift = 0; i < n; i++) {
    // each strip leans to where the next one begins
    const k = (i + .5) / n, a = Math.sin(t * 25 - k * 12.5) * wind * (.12 + k * .88), wide = step * Math.cos(a), rise = Math.sin(a) * step * (hangs ? .12 : .62), lean = rise / wide
    g.save(); if (hangs) g.transform(1, 0, lean, 1, lift - at * lean, 0); else { g.transform(1, -lean, 0, 1, 0, lift + at * lean); at -= wide }
    const strip = ({ image }: Sheet) => hangs ? g.drawImage(image, 0, image.height * i / n, image.width, image.height / n, x, at, w, wide + .4) : g.drawImage(image, image.width * (n - 1 - i) / n, 0, image.width / n, image.height, at, y, wide + .4, h)
    strip(art); if (wind) { g.globalAlpha *= Math.min(.5, Math.abs(a) * .55); strip(a > 0 ? dark : light) }
    g.restore(); lift += rise; if (hangs) at += wide
  }
  g.restore()
}
