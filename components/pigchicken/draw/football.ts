// The Bolas de futebol and what changes on the Quadras' scoreboards (the numbers and the life bar; the board itself is
// part of the court's drawing, components/pigchicken/court-art.tsx). Each piece is painted once in a small canvas, and
// laid in WebGL or, where there is none (Desenho: Clássico), by the 2D canvas, from the same list.
import { BALL_R } from "@/lib/pigchicken/football"
import { ballsSeen, courtsSeen } from "@/lib/pigchicken/football-store"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { rgb, type GlStage } from "./gl/batch"
import type { Place } from "./gl/layer"
import type { Ctx } from "./shared"

const SS = 3 // px of a piece's canvas per world px
const kept = new Map<string, HTMLCanvasElement>()
function piece(key: string, w: number, h: number, paint: (g: Ctx) => void) {
  let c = kept.get(key)
  if (!c) {
    c = document.createElement("canvas"); c.width = Math.ceil(w * SS); c.height = Math.ceil(h * SS)
    const g = c.getContext("2d")!; g.scale(SS, SS); paint(g); kept.set(key, c)
  }
  return c
}

const D = BALL_R * 2 + 4
// the leather: a pentagon in the middle, five at the edge and the seams between them
const leather = () => piece("leather", D, D, g => {
  const R = BALL_R, at = (r: number, a: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r]
  g.translate(D / 2, D / 2)
  g.fillStyle = "#f7f5ee"; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill()
  g.save(); g.clip()
  g.fillStyle = "#23262d"; g.strokeStyle = "#5a5f69"; g.lineWidth = 1.3; g.lineJoin = "round"
  const penta = (x: number, y: number, r: number, a: number) => { g.beginPath(); for (let i = 0; i < 5; i++) { const [px, py] = at(r, a + i * Math.PI * 0.4); g.lineTo(x + px, y + py) } g.closePath(); g.fill() }
  penta(0, 0, R * 0.36, -Math.PI / 2)
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + i * Math.PI * 0.4, [ax, ay] = at(R * 0.36, a), [bx, by] = at(R * 0.68, a), [cx, cy] = at(R * 1.02, a)
    g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke()
    penta(cx, cy, R * 0.36, a + Math.PI)
    const [dx, dy] = at(R * 0.78, a + Math.PI * 0.2), [ex, ey] = at(R * 1.1, a + Math.PI * 0.2)
    const [fx, fy] = at(R * 0.68, a + Math.PI * 0.4)
    g.beginPath(); g.moveTo(bx, by); g.lineTo(dx, dy); g.lineTo(fx, fy); g.moveTo(dx, dy); g.lineTo(ex, ey); g.stroke()
  }
  g.restore()
})
// the light on it, which does not turn with it
const light = () => piece("light", D, D, g => {
  const R = BALL_R; g.translate(D / 2, D / 2)
  const s = g.createRadialGradient(-R * 0.35, -R * 0.4, R * 0.2, 0, 0, R)
  s.addColorStop(0, "rgba(255,255,255,.35)"); s.addColorStop(0.5, "rgba(255,255,255,0)"); s.addColorStop(1, "rgba(20,24,40,.42)")
  g.fillStyle = s; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill()
  g.strokeStyle = "#2b2e36"; g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, R - 0.3, 0, Math.PI * 2); g.stroke()
})
const NUM = { w: 40, h: 62 }
const digit = (d: string, lit: boolean) => piece(`${d}${lit}`, NUM.w, NUM.h, g => {
  g.font = "800 56px ui-monospace, Menlo, monospace"; g.textAlign = "center"; g.textBaseline = "middle"
  g.shadowColor = lit ? "#fff6c9" : "#ffb52e"; g.shadowBlur = 8 * SS
  g.fillStyle = lit ? "#fffbe6" : "#ffc648"; g.fillText(d, NUM.w / 2, NUM.h / 2 + 3)
})

type Shape = { img: HTMLCanvasElement; x: number; y: number; w: number; h: number; a: number; alpha: number } | { rect: string; x: number; y: number; w: number; h: number; alpha: number }
/** how long the life bar stays after a blow (s), and fades at the end of it */
const BAR = { show: 3.5, fade: 0.6 }

function shapes(view: ViewRect): Shape[] {
  const out: Shape[] = [], seen = (x: number, y: number, m: number) => x > view.x - m && x < view.x + view.w + m && y > view.y - m && y < view.y + view.h + m
  for (const c of courtsSeen()) {
    const b = c.shape.board, mid = (b.l + b.r) / 2
    if (!seen(mid, b.t, 200)) continue
    const shake = c.hitT < 0.25 ? Math.sin(c.hitT * 90) * 3 * (1 - c.hitT / 0.25) : 0
    c.score.forEach((n, side) => {
      const s = String(n), lit = c.goalT < 1.8 && c.goalSide === (side ? -1 : 1) && Math.floor(c.goalT * 6) % 2 === 0
      const step = s.length > 1 ? 34 : 0, x = mid + (side ? 1 : -1) * 62 + shake
      ;[...s].forEach((d, i) => out.push({ img: digit(d, lit), x: x + (i - (s.length - 1) / 2) * step, y: (b.t + b.b) / 2, w: NUM.w, h: NUM.h, a: 0, alpha: 1 }))
    })
    const left = BAR.show - c.hitT
    if (left > 0) {
      const alpha = Math.min(1, left / BAR.fade), w = b.r - b.l - 40, x = b.l + 20, y = b.b + 12
      out.push({ rect: "#14161c", x: x - 2, y: y - 2, w: w + 4, h: 12, alpha: alpha * 0.8 })
      out.push({ rect: c.hp / c.life > 0.35 ? "#7bd88f" : "#ff7259", x, y, w: w * Math.max(0, Math.min(1, c.hp / c.life)), h: 8, alpha })
    }
  }
  for (const { ball: b } of ballsSeen()) if (seen(b.x, b.y, 60)) {
    out.push({ img: leather(), x: b.x, y: b.y, w: D, h: D, a: b.a, alpha: 1 }, { img: light(), x: b.x, y: b.y, w: D, h: D, a: 0, alpha: 1 })
  }
  return out
}
export const footballInView = (view: ViewRect) => (ballsSeen().length || courtsSeen().length ? shapes(view) : [])

export function glFootball(gl: GlStage, list: readonly Shape[], camX: number, at: Place) {
  const z = at.z
  for (const s of list) {
    if ("rect" in s) { gl.rect(at.x + (s.x - camX) * z, at.y + s.y * z, s.w * z, s.h * z, rgb(s.rect), s.alpha); continue }
    const cos = Math.cos(s.a) * z, sin = Math.sin(s.a) * z, ax = s.w * cos, ay = s.w * sin, bx = -s.h * sin, by = s.h * cos
    gl.image(s.img, at.x + (s.x - camX) * z - (ax + bx) / 2, at.y + s.y * z - (ay + by) / 2, ax, ay, bx, by, s.alpha)
  }
}
export function drawFootball(ctx: Ctx, list: readonly Shape[], camX: number) {
  for (const s of list) {
    ctx.save(); ctx.globalAlpha *= s.alpha
    if ("rect" in s) { ctx.fillStyle = s.rect; ctx.fillRect(s.x - camX, s.y, s.w, s.h) }
    else { ctx.translate(s.x - camX, s.y); ctx.rotate(s.a); ctx.drawImage(s.img, -s.w / 2, -s.h / 2, s.w, s.h) }
    ctx.restore()
  }
}
