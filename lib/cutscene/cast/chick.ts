// The chicks (lib/chicken/chick-art.ts) and the eggs they come out of, posed anew in every frame.
import { chickArt, chickStyle } from '@/lib/chicken/chick-art'
import { clamp01, lerp, type Ctx } from '../timeline'
import { drawing, paint, plain, type Drawing, type Point, type Tone } from '../drawing'
import { stand, type Foot, type Placing } from './rig'

const RAD = Math.PI / 180
export type ChickPose = Placing & {
  squat?: number; lean?: number
  neck?: Point; head?: number // where the head goes from its place, and degrees (beak down)
  beak?: number; lid?: number
  wing?: number // degrees raised
  feet?: readonly [near: Foot, far: Foot]
  cap?: number // half a shell on the head: how far it has slipped back, 0 to 1 (nothing: no shell)
}
type Parts = Record<'torso' | 'tail' | 'neck' | 'face' | 'wing', Drawing> & { beak: string; eye: string; lid: string; legs: string; back: string }
const made = new Map<string, Parts>()
function partsOf(id: string): Parts {
  let p = made.get(id)
  if (!p) { const style = chickStyle(id), art = chickArt(style), of = (slot: 'torso' | 'tail' | 'neck' | 'face' | 'wing') => drawing(art[slot].svg ?? ''); made.set(id, p = { torso: of('torso'), tail: of('tail'), neck: of('neck'), face: of('face'), wing: of('wing'), beak: style.beak, eye: '#1a1614', lid: style.cap ?? style.head ?? style.down, legs: style.legs, back: style.back }) }
  return p
}
const NAPE: Point = [34, -112], HIPS: Point = [-4, -44]

/** Half an egg's shell, its broken edge at 0, 0; `up`: the one that comes off. */
export function shell(g: Ctx, up: boolean, tone: Tone = plain, s = 1) {
  g.save(); g.scale(s, up ? s : -s)
  const edge: Point[] = [[-34, 0], [-25, -9], [-16, 2], [-6, -8], [4, 3], [14, -7], [24, 2], [34, -3]]
  g.beginPath(); g.moveTo(edge[0][0], edge[0][1]); for (const [x, y] of edge.slice(1)) g.lineTo(x, y)
  g.bezierCurveTo(35, -30, 18, -52, 0, -52); g.bezierCurveTo(-18, -52, -35, -30, -34, 0); g.closePath()
  g.fillStyle = tone('#f6ead6'); g.fill(); g.strokeStyle = tone('#cdb698'); g.lineWidth = 2.4; g.stroke()
  g.globalAlpha *= .8; g.fillStyle = tone('#ffffff'); g.beginPath(); g.ellipse(-12, -34, 6, 9, .5, 0, 7); g.fill(); g.restore()
}
/** An egg on its side, `r` degrees rolled, its middle at x, y; `crack` 0 to 1. */
export function egg(g: Ctx, x: number, y: number, s: number, r: number, crack = 0, tone: Tone = plain) {
  g.save(); g.translate(x, y); g.rotate(r * RAD); g.scale(s, s)
  const f = g.createRadialGradient(-4, -9, 2, 0, 0, 25); f.addColorStop(0, tone('#fffaf0')); f.addColorStop(.62, tone('#f3e2c8')); f.addColorStop(1, tone('#bd9c78')); g.fillStyle = f
  g.beginPath(); g.moveTo(-22, 0); g.bezierCurveTo(-22, -12, -10, -17, 2, -16); g.bezierCurveTo(16, -15, 25, -8, 25, 0); g.bezierCurveTo(25, 8, 16, 15, 2, 16); g.bezierCurveTo(-10, 17, -22, 12, -22, 0); g.fill()
  if (crack > 0) {
    const way: Point[] = [[2, -16], [6, -9], [0, -4], [6, 2], [1, 7], [5, 12], [2, 16]], n = 1 + crack * (way.length - 1)
    g.strokeStyle = tone('#5a3f2c'); g.lineWidth = 1.7; g.beginPath(); g.moveTo(way[0][0], way[0][1])
    for (let i = 1; i < n; i++) { const k = Math.min(1, n - i), a = way[i - 1], b = way[i]; g.lineTo(lerp(a[0], b[0], k), lerp(a[1], b[1], k)) }
    g.stroke()
  }
  g.restore()
}
export function chick(g: Ctx, t: number, act: (t: number) => ChickPose, style: string, tone: Tone = plain) {
  const p = act(t), before = act(t - .07), art = partsOf(style), s = p.s ?? 1, low = (p.squat ?? 0) * 26, lean = (p.lean ?? 0) * RAD
  const vy = (p.y - before.y) / .07 / s, late = Math.max(-26, Math.min(26, vy * .03))
  stand(g, p, () => {
    for (const [i, x] of [[1, 4], [0, -10]] as const) {
      const [fx = 0, fy = 0, turn = 0] = p.feet?.[i] ?? []
      g.strokeStyle = tone(i ? art.back : art.legs); g.lineWidth = 7; g.beginPath(); g.moveTo(x, HIPS[1] + low); g.lineTo(x + fx, -3 + fy); g.stroke()
      g.strokeStyle = tone(art.legs); g.lineWidth = 5.5; g.save(); g.translate(x + fx, -3 + fy); g.rotate(turn * RAD); g.beginPath(); g.moveTo(17, 2); g.lineTo(0, 0); g.lineTo(-10, 2); g.moveTo(0, 0); g.lineTo(12, 5); g.stroke(); g.restore()
    }
    g.save(); g.translate(HIPS[0], HIPS[1] + low); g.rotate(lean); g.translate(-HIPS[0], -HIPS[1])
    g.save(); g.translate(-46, -88); g.rotate(late * RAD); g.translate(46, 88); paint(g, art.tail, tone); g.restore()
    paint(g, art.torso, tone)
    const [nx, ny] = p.neck ?? [0, 0]
    // the neck reaches wherever the head went
    if (Math.hypot(nx, ny) > 2) { g.strokeStyle = tone(art.lid); g.lineWidth = 34; g.beginPath(); g.moveTo(22, -100); g.lineTo(NAPE[0] + nx, NAPE[1] + ny - 6); g.stroke() } else paint(g, art.neck, tone)
    g.save(); g.translate(nx + NAPE[0], ny + NAPE[1]); g.rotate((p.head ?? 0) * RAD); g.translate(-NAPE[0], -NAPE[1])
    const open = clamp01(p.beak ?? 0)
    if (open > .03) { g.fillStyle = tone('#8a2f28'); g.beginPath(); g.moveTo(67, -152); g.lineTo(80, -149 - open * 5); g.lineTo(78, -145 + open * 9); g.lineTo(67, -142); g.fill() }
    for (const up of [false, true]) { g.save(); g.translate(67, -147); g.rotate((up ? -20 : 30) * open * RAD); g.fillStyle = tone(art.beak); g.beginPath(); if (up) { g.moveTo(0, -5.5); g.lineTo(14, .6); g.lineTo(0, 1) } else { g.moveTo(0, -1); g.lineTo(12, .4); g.lineTo(0, 5) } g.fill(); g.restore() }
    paint(g, art.face, tone)
    if ((p.lid ?? 0) > .85) { g.strokeStyle = tone(art.eye); g.lineWidth = 2.6; g.beginPath(); g.arc(52, -156, 5, .25, Math.PI - .25); g.stroke() } else {
      g.fillStyle = tone(art.eye); g.beginPath(); g.ellipse(52, -154, 5.6, 6.2 * (1 - (p.lid ?? 0) * .7), 0, 0, 7); g.fill(); g.fillStyle = tone('#ffffff'); g.beginPath(); g.arc(50.4, -156.4, 1.9, 0, 7); g.fill()
    }
    if (p.cap !== undefined && p.cap < 1) { g.save(); g.globalAlpha *= clamp01((1 - p.cap) * 5); g.translate(38 - p.cap * 40, -164 + p.cap * p.cap * 60); g.rotate((-8 - p.cap * 70) * RAD); shell(g, true, tone, .92); g.restore() }
    g.restore()
    g.save(); g.translate(10, -98); g.rotate((p.wing ?? 0) * RAD); g.translate(-10, 98); paint(g, art.wing, tone); g.restore()
    g.restore()
  })
}
