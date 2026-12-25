// The Casa de ópera on the canvas (lib/pigchicken/opera.ts): the doors, the boxes' silhouettes, the seats and who is on
// them, the orchestra's instruments, the dark with its light on the player and the score on the stage's cloth. The
// building itself is SVG (components/pigchicken/opera-art.tsx). Everything here goes behind the zombies and the notes.
import { HORDE_SCALE, guestFrame, hordeKey, hordePerson, hordeZombie, type GuestLook } from "@/lib/chicken/humanoid-horde"
import { humanIdle } from "@/lib/chicken/humanoid"
import { OPERA_BOXES, OPERA_DOORS, OPERA_HALL, OPERA_PODIUM, OPERA_SIZE, OPERA_STAGE, operaFloor, type Guest, type Opera } from "@/lib/pigchicken/opera"
import type { ItemId } from "@/lib/pigchicken/items"
import { t as tr } from "@/lib/i18n"
import { drawHumanFigure } from "./human-figure"
import { drawItem, type Ctx } from "./shared"
import type { ViewRect } from "@/lib/pigchicken/viewport"

// which instruments stand for each section, and where on the stage
const SECTIONS: { x: number; items: ItemId[] }[] = [
  { x: 2850, items: ["violin", "violin"] }, { x: 3110, items: ["flute", "oboe", "clarinet"] }, { x: 3245, items: ["horn", "trumpet", "trombone"] }, { x: 3380, items: [] },
]

function door(ctx: Ctx, x: number, y: number, open: number) {
  // two leaves that turn inwards: narrower as they open
  const k = 1 - Math.min(1, open) * 0.82
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(x + side * 48, y); ctx.scale(-side * k, 1)
    ctx.fillStyle = "#6e2430"; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(48, 0); ctx.lineTo(48, -206); ctx.quadraticCurveTo(22, -200, 0, -188); ctx.closePath(); ctx.fill()
    ctx.strokeStyle = "#c99a4e"; ctx.lineWidth = 3; ctx.strokeRect(9, -84, 30, 66); ctx.strokeRect(9, -170, 30, 72)
    ctx.fillStyle = "#e9c57d"; ctx.beginPath(); ctx.arc(42, -92, 4, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
}
function seatBack(ctx: Ctx, x: number, y: number, full: boolean) {
  ctx.fillStyle = "#5c1822"; ctx.fillRect(x - 6, y - 24, 12, 24); ctx.fillRect(x - 13, y - 5, 26, 5)
  ctx.fillStyle = "#a82b3a"; ctx.beginPath(); ctx.roundRect(x - 27, y - 74, 15, 54, 6); ctx.fill()
  // the seat folds up while nobody is on it
  ctx.fillStyle = "#c43a49"; ctx.beginPath()
  if (full) ctx.roundRect(x - 17, y - 34, 36, 12, 5); else ctx.roundRect(x - 14, y - 58, 11, 36, 5)
  ctx.fill()
  ctx.fillStyle = "#d9a95b"; ctx.fillRect(x - 27, y - 74, 15, 4)
}
function seatArm(ctx: Ctx, x: number, y: number) {
  ctx.fillStyle = "#6b3a22"; ctx.beginPath(); ctx.roundRect(x - 18, y - 46, 32, 6, 3); ctx.fill(); ctx.fillRect(x - 15, y - 42, 5, 22)
}

function silhouette(ctx: Ctx, x: number, y: number, seen: number, threw: number, t: number, k: number) {
  if (seen < 0.02) return
  const jump = threw < 0.35 ? Math.sin((threw / 0.35) * Math.PI) * 16 : 0, sway = Math.sin(t * 1.3 + k * 2) * 7
  ctx.save(); ctx.translate(x + sway, y + 60 - seen * 38 - jump); ctx.globalAlpha *= seen
  ctx.fillStyle = "#06070d"
  // a head too long for a person, a neck too thin, and fingers over the parapet
  ctx.beginPath(); ctx.moveTo(-36, 60); ctx.quadraticCurveTo(-34, 14, -7, 8); ctx.lineTo(-6, -8); ctx.bezierCurveTo(-46, -30, -34, -88, 0, -88); ctx.bezierCurveTo(34, -88, 46, -30, 6, -8); ctx.lineTo(7, 8); ctx.quadraticCurveTo(34, 14, 36, 60); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = "#06070d"; ctx.lineWidth = 3
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 12, -82); ctx.quadraticCurveTo(s * 26, -104, s * 20 + Math.sin(t * 3 + k + s) * 5, -118); ctx.stroke(); ctx.beginPath(); ctx.arc(s * 20 + Math.sin(t * 3 + k + s) * 5, -120, 4.5, 0, Math.PI * 2); ctx.fill() }
  const blink = (t * 0.9 + k * 0.7) % 4 < 0.12 ? 0.12 : 1, glow = threw < 0.5 ? 1 : 0.75
  ctx.fillStyle = `rgba(158,255,214,${glow})`; ctx.shadowColor = "#5dffc0"; ctx.shadowBlur = 16
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 14, -46, 7.5, 12 * blink, s * 0.35, 0, Math.PI * 2); ctx.fill() }
  ctx.restore()
}
/** The parapet of a box, over whoever is in it. */
function parapet(ctx: Ctx, x: number, y: number) {
  ctx.fillStyle = "#b9813d"; ctx.beginPath(); ctx.moveTo(x - 124, y + 44); ctx.lineTo(x + 124, y + 44); ctx.quadraticCurveTo(x + 112, y + 118, x, y + 122); ctx.quadraticCurveTo(x - 112, y + 118, x - 124, y + 44); ctx.fill()
  ctx.fillStyle = "#e7c27a"; ctx.beginPath(); ctx.roundRect(x - 130, y + 36, 260, 14, 6); ctx.fill()
  ctx.strokeStyle = "#e7c27a"; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y + 78, 17, 0, Math.PI * 2); ctx.stroke()
}

function guest(ctx: Ctx, g: Guest, x: number, y: number, beat: number, t: number) {
  const v = hordePerson(g.body)
  if (!v) return
  const at = y - operaFloor(g.x)
  let look: GuestLook = g.state
  if (g.state === "maestro" && Math.abs(g.x - OPERA_PODIUM) < 1) look = "bow"
  const speed = g.state === "flee" ? 260 : g.state === "maestro" ? 150 : 105
  const f = guestFrame(v, look, look === "stand" || look === "dance" ? t + g.id : g.t, beat + (g.id % 3) * 0.04, speed)
  // a pair turns around together: they change sides every two bars
  const turn = look === "dance" ? Math.cos(beat * Math.PI / 6 + (g.pair ?? 0)) : 1
  const px = look === "dance" ? x + (g.face > 0 ? 1 : -1) * (Math.abs(turn) - 1) * 16 : x
  drawHumanFigure(ctx, hordeKey(g.body, false), v, f.pose, f.face, px, at, look === "dance" && turn < 0 ? -g.face : g.face, HORDE_SCALE)
  // the colour comes back: the zombie they were fades over them
  if (g.state === "cured" && g.t < 0.7) {
    const z = hordeZombie(g.body)
    if (z) { ctx.save(); ctx.globalAlpha *= 1 - g.t / 0.7; drawHumanFigure(ctx, hordeKey(g.body, true), z, { ...humanIdle(z, g.t), ...f.pose }, {}, px, at, g.face, HORDE_SCALE); ctx.restore() }
  }
}

// lit: the sections back in the hall (over the dark), or the ones still silent
function orchestra(ctx: Ctx, X: (x: number) => number, floor: number, on: boolean[], pass: boolean, beat: number, t: number) {
  const y = floor - OPERA_STAGE.h
  SECTIONS.forEach((s, i) => {
    const lit = on[i]
    if (lit !== pass) return
    const bob = lit ? Math.abs(Math.sin(beat * Math.PI / 1.5 + i)) * 7 : 0
    ctx.save()
    if (lit) { ctx.shadowColor = "#ffd98a"; ctx.shadowBlur = 18 } else ctx.globalAlpha *= 0.7
    s.items.forEach((item, k) => {
      ctx.save(); ctx.translate(X(s.x + (k - (s.items.length - 1) / 2) * 44), y - 74 - (k % 2) * 50 - bob - (lit ? 10 : 0)); ctx.rotate(-0.9 + (lit ? Math.sin(t * 2.6 + k) * 0.12 : 0)); drawItem(ctx, item, 104, 62); ctx.restore()
      ctx.shadowBlur = 0; ctx.fillStyle = "#2a2430"; ctx.fillRect(X(s.x + (k - (s.items.length - 1) / 2) * 44) - 1.5, y - 40, 3, 40)
      if (lit) ctx.shadowBlur = 18
    })
    // the kettledrums
    if (i === 3) for (const k of [-1, 1]) {
      const dx = X(s.x + k * 32); ctx.fillStyle = "#b8743a"; ctx.beginPath(); ctx.arc(dx, y - 46, 28, 0, Math.PI); ctx.fill()
      ctx.fillStyle = "#f3e7cf"; ctx.beginPath(); ctx.ellipse(dx, y - 46 - bob * 0.2, 29, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#3a2b20"; ctx.fillRect(dx - 18, y - 24, 4, 24); ctx.fillRect(dx + 14, y - 24, 4, 24)
    }
    ctx.restore()
  })
  if (pass) return
  // the podium
  ctx.fillStyle = "#7a2433"; ctx.fillRect(X(OPERA_PODIUM) - 42, y - 12, 84, 12); ctx.fillStyle = "#d8ac5c"; ctx.fillRect(X(OPERA_PODIUM) - 42, y - 14, 84, 3)
}

/** The dark of the hall, with a soft light around each player. */
function dark(ctx: Ctx, x: number, y: number, amount: number, lights: readonly { x: number; y: number }[]) {
  if (amount < 0.02) return
  const l = x + OPERA_HALL.l, r = x + OPERA_STAGE.r, t = y - OPERA_SIZE.h + 100
  ctx.save(); ctx.beginPath(); ctx.moveTo(l, y); ctx.lineTo(l, y - 698); ctx.quadraticCurveTo(x + 1750, y - 1256, x + OPERA_HALL.r, y - 698); ctx.lineTo(x + OPERA_HALL.r, y - 780); ctx.lineTo(r, y - 780); ctx.lineTo(r, y); ctx.closePath(); ctx.clip()
  const at = lights[0], a = 0.64 * amount
  if (at) {
    const g = ctx.createRadialGradient(at.x, at.y - 70, 60, at.x, at.y - 70, 420)
    g.addColorStop(0, `rgba(9,8,22,${a * 0.1})`); g.addColorStop(0.45, `rgba(9,8,22,${a * 0.5})`); g.addColorStop(1, `rgba(9,8,22,${a})`)
    ctx.fillStyle = g
  } else ctx.fillStyle = `rgba(9,8,22,${a})`
  ctx.fillRect(l, t, r - l, y - t)
  ctx.restore()
}

function scoreCloth(ctx: Ctx, o: Opera, x: number, y: number) {
  const s = o.state, show = s.phase === "done" ? 1 : s.phase === "finale" ? Math.max(0, Math.min(1, (s.t - 9) / 1.2)) : 0
  if (show <= 0) return
  const w = 520, h = 330, cx = x + (OPERA_STAGE.l + OPERA_STAGE.r) / 2, top = y - OPERA_STAGE.h - 560 - (1 - show) * 260
  ctx.save(); ctx.beginPath(); ctx.rect(cx - w, y - 720, w * 2, 640); ctx.clip()
  ctx.fillStyle = "#f6edd6"; ctx.fillRect(cx - w / 2, top, w, h); ctx.fillStyle = "#c99a4e"; ctx.fillRect(cx - w / 2, top, w, 8); ctx.fillRect(cx - w / 2, top + h - 8, w, 8)
  const c = s.score, lines: [string, number][] = [[tr("Pessoas salvas"), c.saved], [tr("Notas rebatidas"), c.rebated], [tr("No tempo da música"), c.perfect], [tr("Maior sequência"), c.streak], [tr("Pessoas perdidas"), c.lost]]
  ctx.textBaseline = "middle"
  lines.forEach(([label, n], i) => {
    // one line after the other
    const u = s.phase === "done" ? Math.max(0, Math.min(1, (s.t - i * 0.45) / 0.4)) : 0
    if (u <= 0) return
    const ly = top + 46 + i * 60
    ctx.globalAlpha = u; ctx.fillStyle = "#3a2430"; ctx.font = "600 27px ui-serif, Georgia, serif"; ctx.textAlign = "left"; ctx.fillText(label, cx - w / 2 + 32, ly)
    ctx.font = "700 36px ui-serif, Georgia, serif"; ctx.textAlign = "right"; ctx.fillText(String(Math.round(n * u)), cx + w / 2 - 32, ly)
  })
  ctx.restore()
}

export function drawOperas(ctx: Ctx, operas: Iterable<Opera>, camX: number, view: ViewRect, lights: readonly { x: number; y: number }[], t: number) {
  for (const o of operas) {
    const s = o.state, x = s.x - camX, y = s.y
    if (s.x + OPERA_SIZE.w < view.x - 200 || s.x > view.x + view.w + 200) continue
    const X = (lx: number) => x + lx, beat = Math.max(0, s.bar) * 3, sections = o.sections, full = s.phase === "finale" || s.phase === "done"
    OPERA_DOORS.forEach((d, i) => { if (i) door(ctx, X(d), y, full ? 0 : s.doors[i]) })
    scoreCloth(ctx, o, x, y)
    const on = full ? [true, true, true, true] : sections
    orchestra(ctx, X, y, on, false, beat, t)
    const taken = new Set(s.guests.filter(g => g.state === "seated").map(g => g.seat))
    o.seats.forEach((seat, i) => { const sx = X(seat.x); if (sx > view.x - camX - 80 && sx < view.x - camX + view.w + 80) seatBack(ctx, sx, y, taken.has(i)) })
    const moving: Guest[] = []
    for (const g of s.guests) {
      if (g.state !== "seated") { moving.push(g); continue }
      guest(ctx, g, X(g.x) + 4, y, beat, t)
    }
    o.seats.forEach(seat => { const sx = X(seat.x); if (sx > view.x - camX - 80 && sx < view.x - camX + view.w + 80) seatArm(ctx, sx, y) })
    const here = lights.filter(l => l.x > s.x + OPERA_HALL.l - 200 && l.x < s.x + OPERA_SIZE.w).map(l => ({ x: l.x - camX, y: l.y }))
    dark(ctx, x, y, s.dark, here)
    // what shines in the dark
    orchestra(ctx, X, y, on, true, beat, t)
    OPERA_BOXES.forEach((b, i) => { silhouette(ctx, X(b.x), y - b.y, s.eyes[i], s.throwT[i], t, i); parapet(ctx, X(b.x), y - b.y) })
    for (const g of moving) guest(ctx, g, X(g.x), y, beat, t)
    for (const k of s.sparks) {
      if (k.t < 0) continue
      ctx.save(); ctx.globalAlpha *= Math.max(0, 1 - k.t / 2.6); ctx.translate(k.x - camX, k.y); ctx.rotate(Math.sin(k.t * 5) * 0.4)
      ctx.fillStyle = k.color; ctx.shadowColor = k.color; ctx.shadowBlur = 14; ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(7, -36, 4, 36); ctx.beginPath(); ctx.moveTo(9, -36); ctx.quadraticCurveTo(26, -28, 20, -12); ctx.lineWidth = 4; ctx.strokeStyle = k.color; ctx.stroke()
      ctx.restore()
    }
  }
}
