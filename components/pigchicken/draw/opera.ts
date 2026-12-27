// The Casa de ópera on the canvas (lib/pigchicken/opera.ts): the doors, the boxes' silhouettes, the seats and who is on
// them, the orchestra's instruments, the dark with its light on the player and the score on the stage's cloth. The
// building itself is SVG (components/pigchicken/opera-art.tsx). Everything here goes behind the zombies and the notes.
import { HORDE_SCALE, guestFrame, hordeKey, hordePerson, hordeZombie, type GuestLook } from "@/lib/chicken/humanoid-horde"
import { HUMAN_SKEL, humanIdle, type HumanFace, type HumanPose, type HumanSpec } from "@/lib/chicken/humanoid"
import { OPERA_BOXES, OPERA_DOORS, OPERA_DOORWAY, OPERA_GATES, OPERA_HALL, OPERA_PARAPET, OPERA_PODIUM, OPERA_SIZE, OPERA_STAGE, OPERA_WALLS, operaFloor, operaVault, type Guest, type Opera } from "@/lib/pigchicken/opera"
import type { ItemId } from "@/lib/pigchicken/items"
import { t as tr } from "@/lib/i18n"
import { drawHumanFigure } from "./human-figure"
import { glHuman } from "./gl/figures"
import { glLayer, type GlLayer } from "./gl/layer"
import { drawItem, type Ctx } from "./shared"
import type { ViewRect } from "@/lib/pigchicken/viewport"

const INK = "#1d1420"
/** Each instrument of the orchestra where it stands, by section: upright on its own stand, all of them on the boards.
 *  up: the bell or the scroll on top; foot: how far over the boards it rests. */
type Stood = { item: ItemId; x: number; long: number; wide: number; up?: boolean; foot: number; lean?: number }
const SECTIONS: Stood[][] = [
  [{ item: "violin", x: 2826, long: 92, wide: 46, up: true, foot: 9, lean: -0.1 }, { item: "violin", x: 2906, long: 92, wide: 46, up: true, foot: 9, lean: 0.1 }],
  [{ item: "flute", x: 3098, long: 82, wide: 20, foot: 7 }, { item: "oboe", x: 3132, long: 82, wide: 20, foot: 7 }, { item: "clarinet", x: 3166, long: 86, wide: 20, foot: 7 }],
  [{ item: "horn", x: 3216, long: 88, wide: 46, foot: 7 }, { item: "trumpet", x: 3270, long: 84, wide: 34, foot: 7 }, { item: "trombone", x: 3322, long: 104, wide: 46, foot: 7 }],
  [],
]
const DRUMS = [3372, 3436]
// what the aliens stole, box by box: the voice each one throws its notes with
const STOLEN: { item: ItemId; long: number; dx: number; dy: number; a: number }[] = [
  { item: "violin", long: 74, dx: 27, dy: -14, a: -0.5 }, { item: "oboe", long: 66, dx: 15, dy: -4, a: 0.72 }, { item: "horn", long: 70, dx: 27, dy: -20, a: 0.12 }, { item: "clarinet", long: 68, dx: 15, dy: -4, a: 0.72 },
]

function door(ctx: Ctx, x: number, y: number, open: number) {
  // two leaves that turn inwards: narrower as they open
  const k = 1 - Math.min(1, open) * 0.86, { half, high } = OPERA_DOORWAY
  for (const side of [-1, 1]) {
    ctx.save(); ctx.translate(x + side * half, y); ctx.scale(-side * k, 1)
    ctx.fillStyle = "#6f1d2c"; ctx.fillRect(0, -high, half, high)
    ctx.fillStyle = side < 0 ? "#8c2939" : "#7a2131"; ctx.fillRect(5, -high + 6, half - 9, high - 12)
    // a round window with the light of the corridor behind it, and a long handle
    ctx.fillStyle = "#e0b466"; ctx.beginPath(); ctx.arc(half / 2, -high + 52, 15, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = open > 0.1 ? "#fff0c4" : "#c98f4b"; ctx.beginPath(); ctx.arc(half / 2, -high + 52, 11, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = "#e0b466"; ctx.beginPath(); ctx.roundRect(half - 11, -104, 5, 44, 2.5); ctx.fill(); ctx.fillRect(4, -22, half - 8, 15)
    ctx.fillStyle = "#fff0bf"; ctx.fillRect(4, -22, half - 8, 2.5); ctx.fillRect(half - 11, -103, 1.6, 42)
    ctx.fillStyle = "rgba(20,6,10,.4)"; ctx.fillRect(half - 1.6, -high, 1.6, high)
    ctx.restore()
  }
}
/** An armchair of the hall seen from its side: red velvet in a shell of wood on one foot. */
function seatBack(ctx: Ctx, x: number, y: number, full: boolean) {
  ctx.fillStyle = "#2a1712"; ctx.beginPath(); ctx.moveTo(x - 5, y - 22); ctx.lineTo(x + 5, y - 22); ctx.lineTo(x + 7, y - 3); ctx.lineTo(x + 15, y); ctx.lineTo(x - 15, y); ctx.lineTo(x - 7, y - 3); ctx.closePath(); ctx.fill()
  // the shell of the back, then its velvet
  ctx.fillStyle = "#6b3b20"; ctx.beginPath(); ctx.moveTo(x - 16, y - 20); ctx.bezierCurveTo(x - 24, y - 40, x - 29, y - 60, x - 30, y - 76); ctx.quadraticCurveTo(x - 29, y - 83, x - 22, y - 83); ctx.lineTo(x - 17, y - 82); ctx.lineTo(x - 7, y - 24); ctx.closePath(); ctx.fill()
  ctx.fillStyle = "#c2323f"; ctx.beginPath(); ctx.moveTo(x - 9, y - 27); ctx.bezierCurveTo(x - 18, y - 42, x - 22, y - 60, x - 23, y - 74); ctx.quadraticCurveTo(x - 22, y - 81, x - 15, y - 80); ctx.bezierCurveTo(x - 8, y - 66, x - 8, y - 46, x - 1, y - 30); ctx.closePath(); ctx.fill()
  ctx.strokeStyle = "#ec7277"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 15, y - 77); ctx.bezierCurveTo(x - 9, y - 64, x - 9, y - 46, x - 3, y - 33); ctx.stroke()
  ctx.fillStyle = "#e0b466"; ctx.beginPath(); ctx.arc(x - 24, y - 62, 3.6, 0, Math.PI * 2); ctx.fill()
  // the seat folds up while nobody is on it
  ctx.save(); ctx.translate(x - 8, y - 25); ctx.rotate(full ? 0.04 : -1.18)
  ctx.fillStyle = "#6b3b20"; ctx.beginPath(); ctx.roundRect(0, -2, 31, 6, 3); ctx.fill(); ctx.fillStyle = "#c2323f"; ctx.beginPath(); ctx.roundRect(0, -11, 32, 11, 5); ctx.fill(); ctx.fillStyle = "#e4626a"; ctx.beginPath(); ctx.roundRect(3, -11, 26, 3, 1.5); ctx.fill()
  ctx.restore()
}
function seatArm(ctx: Ctx, x: number, y: number) {
  ctx.fillStyle = "#4a2716"; ctx.beginPath(); ctx.moveTo(x - 13, y - 45); ctx.lineTo(x - 7, y - 45); ctx.lineTo(x - 2, y - 20); ctx.lineTo(x - 9, y - 20); ctx.closePath(); ctx.fill()
  ctx.fillStyle = "#96602f"; ctx.beginPath(); ctx.roundRect(x - 19, y - 50, 37, 7, 3.5); ctx.fill(); ctx.fillStyle = "#e0a860"; ctx.beginPath(); ctx.roundRect(x - 16, y - 50, 31, 2, 1); ctx.fill()
}

function silhouette(ctx: Ctx, x: number, y: number, seen: number, threw: number, t: number, k: number) {
  if (seen < 0.02) return
  const jump = threw < 0.35 ? Math.sin((threw / 0.35) * Math.PI) * 16 : 0, sway = Math.sin(t * 1.3 + k * 2) * 7
  const head = () => { ctx.beginPath(); ctx.moveTo(-40, 64); ctx.quadraticCurveTo(-37, 15, -7, 9); ctx.lineTo(-6, -8); ctx.bezierCurveTo(-46, -30, -34, -88, 0, -88); ctx.bezierCurveTo(34, -88, 46, -30, 6, -8); ctx.lineTo(7, 9); ctx.quadraticCurveTo(37, 15, 40, 64); ctx.closePath() }
  ctx.save(); ctx.translate(x + sway, y + 66 - seen * 42 - jump); ctx.globalAlpha *= seen
  // a head too long for a person and a neck too thin, with the light of its own eyes round it
  ctx.fillStyle = "#0a1016"; head(); ctx.fill(); ctx.save(); head(); ctx.clip(); ctx.strokeStyle = "rgba(93,255,192,.42)"; ctx.lineWidth = 6; head(); ctx.stroke(); ctx.restore()
  ctx.strokeStyle = "#0a1016"; ctx.lineWidth = 3.4
  for (const s of [-1, 1]) { const ax = s * 20 + Math.sin(t * 3 + k + s) * 5; ctx.beginPath(); ctx.moveTo(s * 12, -82); ctx.quadraticCurveTo(s * 26, -104, ax, -118); ctx.stroke(); ctx.fillStyle = threw < 0.5 ? "#9effd6" : "#2f7f68"; ctx.beginPath(); ctx.arc(ax, -120, 4.5, 0, Math.PI * 2); ctx.fill() }
  const blink = (t * 0.9 + k * 0.7) % 4 < 0.12 ? 0.12 : 1, glow = threw < 0.5 ? 1 : 0.8
  ctx.fillStyle = `rgba(158,255,214,${glow})`; ctx.shadowColor = "#5dffc0"; ctx.shadowBlur = 16
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * 14, -46, 7.5, 12 * blink, s * 0.35, 0, Math.PI * 2); ctx.fill() }
  ctx.shadowBlur = 0
  // the instrument it stole, held to a mouth nobody sees
  const it = STOLEN[k % STOLEN.length]
  ctx.save(); ctx.translate(it.dx, it.dy); ctx.rotate(it.a + (threw < 0.35 ? -0.16 : Math.sin(t * 1.7 + k) * 0.05)); ctx.shadowColor = "rgba(158,255,214,.9)"; ctx.shadowBlur = 5; drawItem(ctx, it.item, it.long, 46); ctx.restore()
  ctx.restore()
}
/** Its fingers, over the rail. */
function fingers(ctx: Ctx, x: number, y: number, seen: number, t: number, k: number) {
  if (seen < 0.02) return
  ctx.save(); ctx.globalAlpha *= seen; ctx.strokeStyle = "#0e1a1f"; ctx.lineWidth = 5; ctx.lineCap = "round"
  for (const s of [-1, 1]) for (let f = 0; f < 3; f++) { const fx = x + s * (58 + f * 8), tap = Math.max(0, Math.sin(t * 5 - f * 0.7 + k * 2)) * 3; ctx.beginPath(); ctx.moveTo(fx - s * 3, y - 4 - tap); ctx.quadraticCurveTo(fx, y - 7 - tap, fx + s * 1.5, y + 9 - tap * 0.4); ctx.stroke() }
  ctx.restore()
}
/** The parapet of a box, over whoever is in it: a rail one can stand on and a front of cream and gold. */
function parapet(ctx: Ctx, x: number, y: number, dim: number) {
  const { half, high, low } = OPERA_PARAPET, top = y - high, foot = y - low
  const front = () => { ctx.beginPath(); ctx.moveTo(x - half + 5, top + 8); ctx.lineTo(x + half - 5, top + 8); ctx.quadraticCurveTo(x + half + 1, foot - 32, x + half - 16, foot); ctx.lineTo(x - half + 16, foot); ctx.quadraticCurveTo(x - half - 1, foot - 32, x - half + 5, top + 8); ctx.closePath() }
  ctx.fillStyle = "#e4d0aa"; front(); ctx.fill()
  ctx.fillStyle = "rgba(120,82,40,.28)"; ctx.fillRect(x - half + 9, foot - 26, half * 2 - 18, 16)
  // three panels, with a lyre in the middle one
  ctx.strokeStyle = "#c0904a"; ctx.lineWidth = 3
  for (const p of [-1, 0, 1]) { ctx.beginPath(); ctx.roundRect(x + p * 80 - 34, top + 24, 68, 52, 9); ctx.stroke() }
  ctx.fillStyle = "#cfa053"; for (const p of [-1, 1]) { ctx.beginPath(); ctx.ellipse(x + p * 80, top + 50, 8, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(x + p * 80, top + 50, 21, 5.5, 0, 0, Math.PI * 2); ctx.fill() }
  ctx.lineWidth = 3.6; ctx.lineCap = "round"; ctx.strokeStyle = "#c0904a"; ctx.beginPath(); ctx.moveTo(x - 15, top + 33); ctx.bezierCurveTo(x - 4, top + 44, x - 20, top + 60, x, top + 68); ctx.bezierCurveTo(x + 20, top + 60, x + 4, top + 44, x + 15, top + 33); ctx.moveTo(x - 11, top + 40); ctx.lineTo(x + 11, top + 40); ctx.stroke()
  ctx.lineWidth = 1.5; ctx.beginPath(); for (const p of [-4, 0, 4]) { ctx.moveTo(x + p, top + 40); ctx.lineTo(x + p, top + 64) } ctx.stroke()
  // (in the dark of a concert the front goes dim, and only the rail keeps its light)
  if (dim > 0.02) { ctx.fillStyle = `rgba(16,10,30,${0.46 * dim})`; front(); ctx.fill() }
  // the rails: red velvet on the gold
  const rail = (l: number, t: number, w: number, h: number) => { const g = ctx.createLinearGradient(0, t, 0, t + h); g.addColorStop(0, "#ffe9ae"); g.addColorStop(0.4, "#dcae5c"); g.addColorStop(1, "#8e6227"); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(l, t, w, h, Math.min(6, h / 2)); ctx.fill() }
  rail(x - half + 12, foot - 9, half * 2 - 24, 9); rail(x - half, top + 4, half * 2, 14)
  ctx.fillStyle = "#b02b3a"; ctx.beginPath(); ctx.roundRect(x - half + 2, top, half * 2 - 4, 8, 4); ctx.fill(); ctx.fillStyle = "#ee7a7c"; ctx.beginPath(); ctx.roundRect(x - half + 8, top, half * 2 - 16, 2.4, 1.2); ctx.fill()
}

/** Somebody the music brought back, standing on (x, y). speed: how fast they walk. */
export function drawGuest(ctx: Ctx, layer: GlLayer | null, g: Guest, x: number, y: number, beat: number, t: number, speed = g.state === "flee" ? 260 : g.state === "maestro" ? 150 : 105) {
  const v = hordePerson(g.body)
  if (!v) return
  // (the seats are all as high: whoever has short legs sits with the feet in the air)
  const at = y - (g.state === "seated" ? (HUMAN_SKEL.adult.hip - HUMAN_SKEL[v.skel].hip) * 0.53 * HORDE_SCALE : 0)
  let look: GuestLook = g.look ?? g.state
  if (g.state === "maestro" && Math.abs(g.x - OPERA_PODIUM) < 1) look = "bow"
  const f = guestFrame(v, look, look === "stand" || look === "dance" ? t + g.id : g.t, beat + (g.id % 3) * 0.04, speed)
  // a pair turns around together: they change sides every two bars
  const turn = look === "dance" ? Math.cos(beat * Math.PI / 6 + (g.pair ?? 0)) : 1
  const px = look === "dance" ? x + (g.face > 0 ? 1 : -1) * (Math.abs(turn) - 1) * 16 : x
  const draw = (id: string, v: HumanSpec, pose: HumanPose, face: HumanFace, dir: number, alpha: number) => {
    if (layer) { const { x, y, z } = layer.at; glHuman(layer.open(), id, v, pose, face, x + px * z, y + at * z, dir, HORDE_SCALE * z, alpha); return }
    ctx.save(); ctx.globalAlpha *= alpha; drawHumanFigure(ctx, id, v, pose, face, px, at, dir, HORDE_SCALE); ctx.restore()
  }
  draw(hordeKey(g.body, false), v, f.pose, f.face, look === "dance" && turn < 0 ? -g.face : g.face, 1)
  // the colour comes back: the zombie they were fades over them
  if (g.state === "cured" && g.t < 0.7) {
    const z = hordeZombie(g.body)
    if (z) draw(hordeKey(g.body, true), z, { ...humanIdle(z, g.t), ...f.pose }, {}, g.face, 1 - g.t / 0.7)
  }
}

// lit: the sections back in the hall (over the dark), or the ones still silent
function orchestra(ctx: Ctx, X: (x: number) => number, floor: number, on: boolean[], pass: boolean, beat: number, t: number) {
  const y = floor - OPERA_STAGE.h
  SECTIONS.forEach((items, i) => {
    const lit = on[i]
    if (lit !== pass) return
    // a section that plays again sways on its stands; none leaves the boards
    const pulse = lit ? Math.abs(Math.sin(beat * Math.PI / 1.5 + i)) : 0
    ctx.save()
    if (lit) { ctx.shadowColor = "#ffd98a"; ctx.shadowBlur = 14 + pulse * 10 } else ctx.globalAlpha *= 0.82
    items.forEach((s, k) => {
      const x = X(s.x), sway = (s.lean ?? 0) + (lit ? Math.sin(t * 2.6 + k * 1.3) * 0.07 : 0)
      // its stand: three feet, a stem and the fork that holds it
      ctx.save(); ctx.shadowBlur = 0; ctx.strokeStyle = INK; ctx.lineWidth = 3.4; ctx.lineCap = "round"; ctx.beginPath()
      ctx.moveTo(x - 15, y); ctx.lineTo(x, y - 9); ctx.lineTo(x + 15, y); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(s.lean ?? 0) * 40, y - 42); ctx.stroke(); ctx.restore()
      ctx.save(); ctx.translate(x, y - s.foot); ctx.rotate(sway); ctx.translate(0, -s.long / 2); ctx.rotate(s.up ? -Math.PI / 2 : Math.PI / 2); drawItem(ctx, s.item, s.long, s.wide); ctx.restore()
    })
    // the kettledrums
    if (i === 3) for (const [k, d] of DRUMS.entries()) {
      const dx = X(d), r = k ? 27 : 31, head = y - 52
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(dx - r + 5, head + 12); ctx.lineTo(dx - r - 1, y - 1); ctx.moveTo(dx + r - 5, head + 12); ctx.lineTo(dx + r + 1, y - 1); ctx.moveTo(dx, y - 16); ctx.lineTo(dx, y - 1); ctx.stroke()
      const g = ctx.createLinearGradient(dx - r, 0, dx + r, 0); g.addColorStop(0, "#7a4322"); g.addColorStop(0.35, "#e2a062"); g.addColorStop(0.6, "#c07a40"); g.addColorStop(1, "#5e3018")
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(dx, head, r, 37, 0, 0, Math.PI); ctx.fill(); ctx.shadowBlur = 0
      ctx.fillStyle = "#cfd4dc"; ctx.beginPath(); ctx.ellipse(dx, head + 1.5, r + 1.5, 7.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#f8eed8"; ctx.beginPath(); ctx.ellipse(dx, head - 1 + pulse * 1.4, r - 1.5, 5.6, 0, 0, Math.PI * 2); ctx.fill()
      if (lit) { ctx.shadowColor = "#ffd98a"; ctx.shadowBlur = 14 + pulse * 10 }
    }
    ctx.restore()
  })
}

/** The dark of the hall, with a soft light around each player. */
function dark(ctx: Ctx, x: number, y: number, amount: number, lights: readonly { x: number; y: number }[]) {
  if (amount < 0.02) return
  const l = x + OPERA_WALLS.divider[1], r = x + OPERA_WALLS.back[0], top = y - OPERA_SIZE.h, t = top + OPERA_WALLS.loft[1], side = x + OPERA_WALLS.frame[0], head = y - OPERA_GATES.frame
  ctx.save(); ctx.beginPath(); ctx.moveTo(l, y)
  for (let i = 0; i <= 20; i++) { const vx = l + (side - l) * i / 20; ctx.lineTo(vx, top + operaVault(vx - x)) }
  ctx.lineTo(side, head); ctx.lineTo(x + OPERA_WALLS.frame[1], head); ctx.lineTo(x + OPERA_WALLS.frame[1], t); ctx.lineTo(r, t); ctx.lineTo(r, y); ctx.closePath(); ctx.clip()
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
  // it comes down from behind the valance, on two ropes
  const w = 520, h = 330, cx = x + (OPERA_WALLS.frame[1] + OPERA_WALLS.back[0]) / 2, hem = y - 604, top = hem + 44 - (1 - show) * (h + 60)
  ctx.save(); ctx.beginPath(); ctx.rect(cx - w, hem, w * 2, 604 - OPERA_STAGE.h); ctx.clip()
  ctx.strokeStyle = "#8d7a5c"; ctx.lineWidth = 3; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(cx + s * (w / 2 - 30), hem); ctx.lineTo(cx + s * (w / 2 - 30), top) } ctx.stroke()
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
  const layer = glLayer(ctx)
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
      drawGuest(ctx, layer, g, X(g.x) + 4, y - operaFloor(g.x), beat, t)
    }
    layer?.paint()
    o.seats.forEach(seat => { const sx = X(seat.x); if (sx > view.x - camX - 80 && sx < view.x - camX + view.w + 80) seatArm(ctx, sx, y) })
    const here = lights.filter(l => l.x > s.x + OPERA_HALL.l - 200 && l.x < s.x + OPERA_SIZE.w).map(l => ({ x: l.x - camX, y: l.y }))
    dark(ctx, x, y, s.dark, here)
    // what shines in the dark
    orchestra(ctx, X, y, on, true, beat, t)
    OPERA_BOXES.forEach((b, i) => { silhouette(ctx, X(b.x), y - b.y, s.eyes[i], s.throwT[i], t, i); parapet(ctx, X(b.x), y, s.dark); fingers(ctx, X(b.x), y - OPERA_PARAPET.high, s.eyes[i], t, i) })
    for (const g of moving) drawGuest(ctx, layer, g, X(g.x), y - operaFloor(g.x), beat, t)
    layer?.paint()
    for (const k of s.sparks) {
      if (k.t < 0) continue
      ctx.save(); ctx.globalAlpha *= Math.max(0, 1 - k.t / 2.6); ctx.translate(k.x - camX, k.y); ctx.rotate(Math.sin(k.t * 5) * 0.4)
      ctx.fillStyle = k.color; ctx.shadowColor = k.color; ctx.shadowBlur = 14; ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(7, -36, 4, 36); ctx.beginPath(); ctx.moveTo(9, -36); ctx.quadraticCurveTo(26, -28, 20, -12); ctx.lineWidth = 4; ctx.strokeStyle = k.color; ctx.stroke()
      ctx.restore()
    }
  }
}
