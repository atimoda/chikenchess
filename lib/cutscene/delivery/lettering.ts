// The two writings of the story, drawn as single strokes so that they are the same on every machine: the neon of
// "Chicken's Delivery" on the front of the house, and the road sign at the entrance of Dortmund.
import type { Ctx } from '../timeline'

type Letters = Record<string, readonly [wide: number, d: string]>
/** A neon tube's hand: 90 up, 40 for the small ones, baseline at 0. */
const TUBE: Letters = {
  C: [62, 'M56 -72C46 -96 4 -94 4 -44C4 4 42 8 58 -18'], D: [66, 'M8 0L8 -88C74 -96 76 6 8 0'],
  h: [40, 'M4 0L4 -92M4 -22C8 -46 34 -48 34 -22L34 0'], i: [16, 'M6 -40L6 0M6 -58L6 -57'], c: [38, 'M33 -31C24 -48 4 -42 4 -20C4 4 24 6 34 -9'], k: [38, 'M4 0L4 -92M31 -40L5 -17M13 -23L33 0'],
  e: [40, 'M5 -21L33 -21C34 -48 4 -48 4 -20C4 5 24 6 34 -8'], n: [40, 'M4 0L4 -40M4 -22C8 -46 34 -48 34 -22L34 0'], "'": [16, 'M8 -92L4 -72'], s: [33, 'M27 -33C20 -44 4 -42 5 -31C6 -19 28 -22 28 -10C28 3 8 4 3 -8'],
  l: [16, 'M6 0L6 -92'], v: [36, 'M3 -40L17 0L31 -40'], r: [29, 'M4 0L4 -40M4 -19C6 -37 16 -44 27 -37'], y: [36, 'M3 -40L17 -3M31 -40L15 14C11 26 4 28 -3 25'], ' ': [30, ''],
}
/** The road's own letters (DIN 1451): 100 up, 72 for the small ones. */
const ROAD: Letters = {
  D: [86, 'M8 0V-100H28C60 -100 67 -80 67 -50C67 -20 60 0 28 0Z'], o: [68, 'M31 -72C48 -72 54 -60 54 -36C54 -12 48 0 31 0C14 0 8 -12 8 -36C8 -60 14 -72 31 -72Z'], r: [45, 'M8 7V-79M8 -44C12 -62 22 -73 41 -71'],
  t: [47, 'M16 -98V-20C16 -5 22 0 39 -1M2 -72H37'], m: [102, 'M8 7V-79M8 -48C12 -65 20 -72 29 -72C42 -72 47 -64 47 -48V7M47 -48C51 -65 59 -72 68 -72C81 -72 86 -64 86 -48V7'],
  u: [66, 'M8 -79V-26C8 -8 15 0 29 0C42 0 50 -10 50 -28M50 -79V7'], n: [66, 'M8 7V-79M8 -44C12 -63 21 -72 31 -72C45 -72 50 -63 50 -46V7'], d: [66, 'M50 -107V7M50 -36C50 -60 44 -72 29 -72C13 -72 8 -60 8 -36C8 -12 13 0 29 0C44 0 50 -12 50 -36'],
}
const written = (letters: Letters, text: string): { wide: number; path: () => Path2D } => ({
  wide: [...text].reduce((sum, c) => sum + letters[c][0], 0),
  path: () => { const all = new Path2D(); let x = 0; for (const c of text) { all.addPath(new Path2D(letters[c][1]), new DOMMatrix([1, 0, letters === TUBE ? -.14 : 0, 1, x, 0])); x += letters[c][0] } return all },
})

// ---------- the neon ----------
const CHICKENS = written(TUBE, "Chicken's"), DELIVERY = written(TUBE, 'Delivery')
/** How wide the whole name is, in the letters' own units. */
export const NAME_WIDE = CHICKENS.wide + 26 + DELIVERY.wide
export const NEON = { first: '#ffc447', second: '#ff5a45', hen: '#ffe9b0', clock: '#58e0d4' } as const
/** A tube: its halo, its color and the white-hot gas in the middle. `on` 0: dull glass. */
export function tube(g: Ctx, path: Path2D, color: string, on = 1, wide = 9) {
  g.save(); g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = 'rgba(8,8,16,.55)'; g.lineWidth = wide * 1.1; g.translate(2.4, 3.6); g.stroke(path); g.translate(-2.4, -3.6)
  g.strokeStyle = '#6d6a72'; g.lineWidth = wide * .74; g.stroke(path)
  if (on > 0) {
    g.globalAlpha *= on
    g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = color
    for (const [w, a] of [[7.4, .035], [5, .05], [3.4, .075], [2.1, .13]]) { g.save(); g.globalAlpha *= a; g.lineWidth = wide * w; g.stroke(path); g.restore() }
    g.restore()
    g.strokeStyle = color; g.lineWidth = wide; g.stroke(path); g.strokeStyle = '#fffaf0'; g.lineWidth = wide * .4; g.stroke(path)
  }
  g.restore()
}
/** "Chicken's Delivery", from the baseline's left end; a word given nothing is not drawn at all. */
export function nameInNeon(g: Ctx, on: readonly [first?: number, second?: number]) {
  if (on[0] !== undefined) tube(g, CHICKENS.path(), NEON.first, on[0])
  if (on[1] !== undefined) { g.save(); g.translate(CHICKENS.wide + 26, 0); tube(g, DELIVERY.path(), NEON.second, on[1]); g.restore() }
}
const HEN = 'M-46 6C-52 -22 -34 -34 -18 -25C-4 -17 6 -24 10 -44C14 -62 34 -64 40 -48C44 -36 38 -20 36 -8C32 18 8 28 -16 25C-34 23 -44 18 -46 6Z', COMB = 'M14 -58C10 -72 22 -74 24 -63C27 -76 38 -72 36 -60', BEAK = 'M41 -47L55 -41L40 -35', WING = 'M-26 -2C-14 14 8 12 16 -6'
const LEGS = ['M-8 25L-26 42L-34 37M8 24L24 42L34 40', 'M-8 25L-16 46L-26 47M8 24L6 48L16 50', 'M-8 25L6 44L15 43M8 24L-10 44L-20 40'] as const
/** The hen that runs on the sign: three tubes take turns for her legs. */
export function henInNeon(g: Ctx, t: number, on: number) {
  tube(g, new Path2D(HEN), NEON.hen, on, 7); tube(g, new Path2D(COMB), NEON.second, on, 6); tube(g, new Path2D(BEAK), NEON.first, on, 6); tube(g, new Path2D(WING), NEON.first, on, 6)
  tube(g, new Path2D(LEGS[on > .5 ? [0, 1, 2, 1][Math.floor(t * 7) % 4] : 1]), NEON.first, on, 6)
}
/** And the clock beside her name: she is rented by the hour. */
export function clockInNeon(g: Ctx, t: number, on: number) {
  const ring = new Path2D(); ring.arc(0, 0, 44, 0, Math.PI * 2); tube(g, ring, NEON.clock, on, 7)
  const step = Math.floor(t * 2.6) / 12 * Math.PI * 2, hands = new Path2D(); hands.moveTo(0, 0); hands.lineTo(Math.sin(step) * 30, -Math.cos(step) * 30); hands.moveTo(0, 0); hands.lineTo(Math.sin(step / 12 + 5.2) * 19, -Math.cos(step / 12 + 5.2) * 19); tube(g, hands, NEON.hen, on, 6)
}

// ---------- the road sign ----------
const TOWN = written(ROAD, 'Dortmund')
/** The yellow sign at a German town's entrance, its middle at 0, 0: 620 wide, 250 high. */
export function townSign(g: Ctx) {
  const w = 620, h = 250
  g.save(); g.fillStyle = '#d9a900'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 20); g.fill(); g.fillStyle = '#ffcf14'; g.beginPath(); g.roundRect(-w / 2 + 2, -h / 2 + 2, w - 4, h - 7, 18); g.fill()
  g.strokeStyle = '#141414'; g.lineWidth = 9; g.beginPath(); g.roundRect(-w / 2 + 13, -h / 2 + 13, w - 26, h - 26, 11); g.stroke()
  g.translate(-TOWN.wide * .5 + 2, 26); g.strokeStyle = '#141414'; g.lineWidth = 14.5; g.lineCap = 'butt'; g.lineJoin = 'miter'; g.stroke(TOWN.path()); g.restore()
  g.save(); g.fillStyle = '#141414'; g.font = '600 31px "Helvetica Neue", Arial, sans-serif'; g.textAlign = 'center'; g.fillText('Reg.-Bez. Arnsberg', 0, 84); g.restore()
}
