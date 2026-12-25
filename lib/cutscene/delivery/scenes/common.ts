// What several scenes of "A entrega" share: the art they are drawn with, the night on a character, the game's own
// tractor and the hens in its trailer.
import { drawTractorBack, drawTractorFront } from '@/components/pigchicken/draw/tractor'
import { TRACTOR_BOX, defaultTractor } from '@/lib/pigchicken/tractor'
import type { TractorSeen } from '@/lib/pigchicken/tractor-store'
import { chanceAt, lerp, type Ctx } from '../../timeline'
import { drawing, lit, paint, plain, type Drawing, type Light, type Tone } from '../../drawing'
import { ITEM_SVG } from '@/lib/pigchicken/art'
import { chi, type ChiPose } from '../../cast/chi'
import { drop, type Placing } from '../../cast/rig'
import { ken, type KenPose } from '../../cast/ken'
import { OWNER, person, type Act } from '../../cast/people'
import { beam, camera, glow, puff, rect, smoke, type View } from '../../stagecraft'

export const TAU = Math.PI * 2
/** The room a character takes around its feet, for its light to be worked out. */
export const around = ({ x, y, s = 1 }: Placing, wide = 210, high = 330, under = 40) => [x - wide * s, y - high * s, wide * 2 * s, (high + under) * s] as const
/** Draws a character with the light of the place on it. */
export const inLight = (g: Ctx, at: Placing, light: Light, draw: (g: Ctx) => void, wide?: number, high?: number, under?: number) => lit(g, around(at, wide, high, under), light, draw)

/** The other hens of the house: Chi's own drawing in white, brown and black. */
const COATS = [
  { '#f7b21b': '#f1ebdf', '#e8961a': '#d3cab8', '#e5402a': '#cfc2ac', '#fff1b8': '#ffffff', '#fde68a': '#fbf8f0', '#df8d17': '#c4bba9', '#c27510': '#a49b8a', '#a51d1d': '#b5a88f', '#a8321f': '#b5a88f' },
  { '#f7b21b': '#a65c2e', '#e8961a': '#7d4220', '#e5402a': '#6b3319', '#fff1b8': '#d79a62', '#fde68a': '#c07a45', '#df8d17': '#7d4220', '#c27510': '#643318', '#a51d1d': '#4e2411', '#a8321f': '#4e2411' },
  { '#f7b21b': '#4e4e60', '#e8961a': '#363644', '#e5402a': '#30303e', '#fff1b8': '#8f8fa8', '#fde68a': '#66667e', '#df8d17': '#363644', '#c27510': '#2a2a36', '#a51d1d': '#23232e', '#a8321f': '#23232e' },
] as const satisfies readonly Record<string, string>[]
export type Kind = 0 | 1 | 2
export const hen = (g: Ctx, kind: Kind, t: number, act: (t: number) => ChiPose, tone: Tone = plain, close = false) => {
  const coat: Record<string, string> = COATS[kind]
  chi(g, t, act, color => tone(coat[color] ?? color), { close, tail: color => tone(color === '#f2522f' ? coat['#e8961a'] : coat[color] ?? color) })
}
export type Rolling = { on?: boolean; vx?: number; turned?: number; flip?: boolean; r?: number; light?: Light }
/** The game's own tractor: the left end of its trailer at `x`, its wheels on the ground at `y`; `inside` draws who rides
 * it, in its own units (800 long, the ground at 300, facing right). */
export function tractor(g: Ctx, t: number, x: number, y: number, s: number, { on = false, vx = 0, turned = 0, flip = false, r = 0, light }: Rolling, inside?: (g: Ctx) => void) {
  const seen: TractorSeen = { box: { id: 'cutscene', x: 0, y: 0, w: TRACTOR_BOX.w, h: TRACTOR_BOX.h, params: defaultTractor() }, off: 0, vx, mode: on ? 'idle' : 'off', driver: null, wait: -1 }
  g.save(); g.translate(x + TRACTOR_BOX.w * s / 2, y); g.rotate(r * Math.PI / 180); g.scale(flip ? -s : s, s); g.translate(-TRACTOR_BOX.w / 2, -TRACTOR_BOX.h)
  const shaded = (draw: (g: Ctx) => void) => { if (light) lit(g, [-20, -30, TRACTOR_BOX.w + 40, TRACTOR_BOX.h + 40], light, draw); else draw(g) }
  shaded(g => drawTractorBack(g, seen, 0, t)); inside?.(g); shaded(g => drawTractorFront(g, seen, 0, t, turned))
  g.restore()
}
/** Where a point of the tractor's own box is in the world. */
export const onTractor = (x: number, y: number, s: number, px: number, py: number) => [x + px * s, y - (TRACTOR_BOX.h - py) * s] as const

type Cab = {
  on: boolean; dial: boolean; lamp: boolean
  /** when the last failed start was, and when the engine caught */
  coughs?: number; started: number
  driver: (t: number) => Act; stowaway?: (t: number) => KenPose; tail?: { out: number; shake: number }
}
/** The cab from near, in the tractor's own units: the owner at the wheel and, behind his seat, who he does not see. */
export function inCab(g: Ctx, t: number, v: View, { on, dial, lamp, coughs, started, driver, stowaway, tail }: Cab) {
  camera(g, v, g => {
    tractor(g, t, 0, 300, 1, { on, light: { veil: ['#101a40', .3], key: ['#ffb84a', .14, -92], rim: ['#ffd08a', .55, 3] } }, g => {
      glow(g, 560, 70, 130, '#ffcf8a', .32)
      if (tail && tail.out > 0) {
        const up = 1 - tail.out; g.save(); g.translate(lerp(492, 524, drop(up)), lerp(158, 176, up)); g.rotate(-.95 + Math.sin(t * 5) * .16 + Math.sin(t * 60) * .05 * tail.shake); g.scale(1.12, 1.12); g.fillStyle = '#d06c1e'; g.beginPath(); g.moveTo(-9, 14); g.bezierCurveTo(-30, -16, -22, -54, 4, -66); g.bezierCurveTo(22, -46, 20, -14, 9, 14); g.fill()
        g.fillStyle = '#e2ceb4'; g.beginPath(); g.moveTo(-19, -34); g.lineTo(-10, -30); g.lineTo(-3, -36); g.lineTo(5, -30); g.lineTo(17, -36); g.bezierCurveTo(16, -52, 12, -60, 4, -66); g.bezierCurveTo(-10, -60, -17, -50, -19, -34); g.fill(); g.restore()
      }
      if (stowaway) inLight(g, stowaway(t), { veil: ['#141c40', .36], rim: ['#ffc68a', .7, 3] }, g => ken(g, t, stowaway, undefined, { close: true, only: 'head' }))
      rect(g, '#1c1d20', 506, 118, 20, 82, 6); rect(g, '#2e3036', 508, 120, 4, 76, 2)
      inLight(g, driver(t), { veil: ['#16224c', .16], key: ['#ffcf8a', .3, -90], rim: ['#ffe0ae', .6, 3] }, g => person(g, OWNER, t, driver, undefined, { badge: true }))
    })
    // the board with its lamp
    rect(g, '#2b2b2e', 604, 128, 24, 26, 4); g.fillStyle = on ? '#58d46a' : dial ? '#ff4a34' : '#5a1f1a'; g.beginPath(); g.arc(612, 136, 2.6, 0, 7); g.fill(); if (on || dial) glow(g, 612, 136, 26, on ? '#58d46a' : '#ff4a34', .8)
    if (lamp) { beam(g, 764, 170, 4, 420, 8, 150, '#ffe9ae', .7); glow(g, 764, 170, 80, '#fff0c0', .9) }
    if (coughs !== undefined) for (let i = 0; i < 6; i++) { const d = t - coughs - i * .06; if (d > 0) puff(g, 668 - d * 20 + chanceAt(i) * 6, 70 - d * 90, 7 + d * 40, '#6a7084', .7 * Math.max(0, 1 - d / .9), i) }
    if (on) smoke(g, t, 668, 70, { from: started, every: .09, life: 1.2, rise: 70, wind: -20, size: 5, grow: 26, color: '#8d94a8', alpha: .55 })
    // rain on the roof
    for (let i = 0; i < 26; i++) { const n = t * 2.6 + chanceAt(i), k = n % 1, x = 476 + chanceAt(i * 3 + Math.floor(n)) * 168; g.globalAlpha = 1 - k; g.fillStyle = '#d5e2ff'; g.beginPath(); g.arc(x + (chanceAt(i * 5) - .5) * 12 * k, 35 - Math.sin(k * Math.PI) * 7, .9, 0, 7); g.fill() } g.globalAlpha = 1
  })
}
/** The world in the tractor's own units (its box, 800 by 300, facing right), for what is in front of its slats or behind it. */
export const aboard = (g: Ctx, x: number, y: number, s: number, draw: (g: Ctx) => void) => { g.save(); g.translate(x, y - TRACTOR_BOX.h * s); g.scale(s, s); draw(g); g.restore() }
let gunArt: Drawing | null = null
/** The owner's pistol: held at 0, 0, the muzzle to the right. */
export const gun = (g: Ctx, tone: Tone = plain) => paint(g, gunArt ??= drawing(ITEM_SVG.pistol ?? ''), tone)
/** The same lying down, its middle at x, y, as Chi's beak leaves it when it lets go: the muzzle to the right, turned `r` degrees more. */
export const gunDown = (g: Ctx, x: number, y: number, s: number, r = 0, tone: Tone = plain) => { g.save(); g.translate(x, y); g.scale(1, .9); g.rotate((4 + r) * Math.PI / 180); g.scale(s, s); g.translate(-24, 6); gun(g, tone); g.restore() }

export const NOTES = ['#ff5d5d', '#ffb13d', '#ffe14a', '#7be07b', '#4ec9ff', '#a98bff', '#ff7ad1'] as const
/** A note of music, its head at x, y. */
export function note(g: Ctx, x: number, y: number, s: number, color: string, r = 0, two = false) {
  g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.lineCap = g.lineJoin = 'round'
  for (const [c, w] of [['#2a1420', 5], [color, 0]] as const) {
    g.fillStyle = g.strokeStyle = c; g.lineWidth = 4.4 + w; g.beginPath(); g.moveTo(9, -4); g.lineTo(9, -46); if (two) { g.moveTo(43, -10); g.lineTo(43, -52); g.moveTo(9, -46); g.lineTo(43, -52); g.moveTo(9, -39); g.lineTo(43, -45) } else { g.quadraticCurveTo(24, -40, 22, -22) } g.stroke()
    for (const dx of two ? [0, 34] : [0]) { g.beginPath(); g.ellipse(dx, two && dx ? -6 : 0, 11.5, 8.6, -.4, 0, 7); g.fill(); if (w) { g.lineWidth = w; g.stroke() } }
  }
  g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(-3, -3, 3.4, 2, -.4, 0, 7); g.fill(); g.restore()
}
/** Notes shaken out of something at the second `at`. */
export function burst(g: Ctx, t: number, at: number, x: number, y: number, many: number, { spread = 420, up = 520, s = 1.2, life = 1.5, fall = 520, drift = 0 } = {}) {
  const d = t - at; if (d < 0 || d > life) return
  for (let i = 0; i < many; i++) { const a = chanceAt(i * 3.7 + at) * 2 - 1, b = .45 + chanceAt(i * 5.9 + at) * .75; g.save(); g.globalAlpha = Math.min(1, (life - d) * 3); note(g, x + (a * spread + drift) * d, y - b * up * d + fall * d * d * .5, s * (.7 + b * .5) * Math.min(1, d * 9 + .3), NOTES[(i + Math.floor(at * 7)) % NOTES.length], Math.sin(d * 6 + i) * .5, i % 3 === 1); g.restore() }
}
