// The Clavemusicum (a fixed instrument: lib/pigchicken/fixed-instruments.ts) drawn in the world, seen from the side: the
// bench on the player's side, the stepped keyboard facing her, the long, thin case of an Italian harpsichord in cypress
// wood on its turned legs, and the painted lid propped open. It stands still, so it is painted once into an image for
// each size. Free and with a player next to it, the hint to sit shows under it.
import { FIXED_INSTRUMENTS, type Seat } from "@/lib/pigchicken/fixed-instruments"
import { drawSeatHint } from "./harp"
import { type Ctx } from "./shared"

const WOOD = "#b9854c", WOOD_LIGHT = "#d6a76b", WOOD_DARK = "#7d5229", LEG = "#5b3a22", GOLD = "#e0b354", IVORY = "#f1ead8"
const { box: BOX, stool: STOOL, stoolTop: TOP } = FIXED_INSTRUMENTS.clavemusicum
const PAD = 12

// one leg turned on the lathe, from `y` down to the floor
function leg(ctx: Ctx, x: number, y: number) {
  ctx.fillStyle = LEG
  ctx.fillRect(x - 5, -y, 10, 6)
  ctx.beginPath()
  ctx.moveTo(x - 3, -y + 6)
  for (const s of [1, -1]) {
    const at = (dy: number, w: number): [number, number] => [x + s * -w, -y + 6 + (y - 10) * dy]
    const pts = [at(0, 3), at(0.16, 7), at(0.34, 3), at(0.5, 6), at(0.72, 3), at(0.88, 6), at(1, 3)]
    const list = s === 1 ? pts : pts.reverse()
    if (s === -1) ctx.lineTo(...list[0])
    for (let i = 1; i < list.length; i++) { const [px, py] = list[i - 1], [qx, qy] = list[i]; ctx.quadraticCurveTo(px, (py + qy) / 2, qx, qy) }
  }
  ctx.closePath(); ctx.fill()
}

// the instrument with its middle at (0, 0) on the floor, her side to the left
function paint(ctx: Ctx) {
  const poly = (...p: number[]) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) if (i) ctx.lineTo(p[i], -p[i + 1]); else ctx.moveTo(p[i], -p[i + 1]); ctx.closePath() }
  ctx.lineCap = "round"; ctx.lineJoin = "round"
  // shadows on the floor
  ctx.fillStyle = "rgba(0,0,0,0.26)"
  ctx.beginPath(); ctx.ellipse(28, 0, 116, 6, 0, 0, Math.PI * 2); ctx.fill()
  ctx.beginPath(); ctx.ellipse(-STOOL, 0, 27, 4, 0, 0, Math.PI * 2); ctx.fill()

  // the bench: a red cushion on two turned legs
  leg(ctx, -STOOL - 16, TOP - 6); leg(ctx, -STOOL + 16, TOP - 6)
  ctx.fillStyle = WOOD_DARK; ctx.fillRect(-STOOL - 25, -TOP + 1, 50, 6)
  ctx.fillStyle = "#8e2f2b"; ctx.beginPath(); ctx.roundRect(-STOOL - 24, -TOP - 5, 48, 8, 4); ctx.fill()
  ctx.fillStyle = GOLD; for (const x of [-23, 23]) { ctx.beginPath(); ctx.arc(-STOOL + x, -TOP, 2, 0, Math.PI * 2); ctx.fill() }

  // the trestle: three legs and the rail between them
  for (const x of [-66, 28, 118]) leg(ctx, x, 66)
  ctx.fillStyle = LEG; ctx.fillRect(-66, -20, 184, 5)

  // the lid, propped open on the far side: a painted sky over hills, in a gold frame
  poly(-52, 96, 136, 96, 128, 166, -34, 170)
  ctx.fillStyle = WOOD_DARK; ctx.fill()
  ctx.save()
  poly(-44, 100, 129, 100, 122, 161, -29, 164); ctx.clip()
  const sky = ctx.createLinearGradient(0, -166, 0, -98)
  sky.addColorStop(0, "#7fb3c8"); sky.addColorStop(0.65, "#f0d9a8"); sky.addColorStop(1, "#d9b27a")
  ctx.fillStyle = sky; ctx.fillRect(-60, -172, 200, 80)
  ctx.fillStyle = "#8aa06a"; ctx.beginPath(); ctx.moveTo(-60, -96); ctx.quadraticCurveTo(-10, -132, 40, -110); ctx.quadraticCurveTo(88, -136, 140, -104); ctx.lineTo(140, -90); ctx.lineTo(-60, -90); ctx.closePath(); ctx.fill()
  ctx.fillStyle = "#5f7a4c"; ctx.beginPath(); ctx.moveTo(-60, -90); ctx.quadraticCurveTo(6, -118, 74, -101); ctx.quadraticCurveTo(110, -112, 140, -98); ctx.lineTo(140, -90); ctx.closePath(); ctx.fill()
  ctx.fillStyle = "#41583a"
  for (const [x, y, h] of [[-14, 108, 20], [-7, 107, 15], [92, 106, 22], [101, 106, 16]] as const) { ctx.beginPath(); ctx.ellipse(x, -y - h / 2, 2.6, h / 2, 0, 0, Math.PI * 2); ctx.fill() }
  ctx.restore()
  poly(-44, 100, 129, 100, 122, 161, -29, 164); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.6; ctx.stroke()
  // the stick that holds it
  ctx.strokeStyle = WOOD_DARK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(84, -92); ctx.lineTo(98, -128); ctx.stroke()

  // the case: long and thin, narrowing to the tail, a gold line and a rose along its side
  poly(-82, 66, 126, 66, 138, 72, 138, 90, 126, 96, -82, 96); ctx.fillStyle = WOOD; ctx.fill()
  ctx.fillStyle = WOOD_LIGHT; ctx.fillRect(-82, -96, 210, 5)
  ctx.fillStyle = WOOD_DARK; ctx.fillRect(-82, -69, 210, 3)
  ctx.strokeStyle = GOLD; ctx.lineWidth = 1.4
  ctx.strokeRect(-68, -87, 190, 14)
  for (const x of [-40, 0, 40, 80]) { ctx.beginPath(); ctx.arc(x, -80, 4, 0, Math.PI * 2); ctx.stroke(); ctx.beginPath(); ctx.arc(x, -80, 1.2, 0, Math.PI * 2); ctx.stroke() }

  // the keyboard sticking out toward her: the white keys and, behind them, the black ones going up in steps
  ctx.fillStyle = WOOD_DARK; ctx.fillRect(-108, -77, 28, 9)
  ctx.fillStyle = IVORY; ctx.fillRect(-109, -81, 13, 5)
  for (const [x, y, c] of [[-97, 84, "#231c20"], [-93, 87, "#3b2c31"], [-89, 90, "#5a4038"], [-85, 93, "#7a5a44"]] as const) { ctx.fillStyle = c; ctx.fillRect(x, -y, 5, y - 76) }
  ctx.fillStyle = WOOD_LIGHT; poly(-83, 76, -76, 76, -76, 104, -80, 104); ctx.fill()

  // the music on its stand
  ctx.strokeStyle = WOOD_DARK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-70, -96); ctx.lineTo(-60, -124); ctx.stroke()
  poly(-74, 99, -69, 98, -59, 125, -64, 127); ctx.fillStyle = "#efe6cf"; ctx.fill()
}

const images = new Map<number, HTMLCanvasElement>()
// x: the element's middle on the screen; the floor is seat.y
export function drawClavemusicum(ctx: Ctx, seat: Seat, x: number) {
  const t = ctx.getTransform?.(), k = typeof document !== "undefined" && t ? Math.ceil(Math.min(4, Math.hypot(t.a, t.b) || 1) * 2) / 2 : 0
  ctx.save()
  ctx.translate(x, seat.y)
  if (seat.face < 0) ctx.scale(-1, 1)
  if (k) {
    const w = BOX.w + PAD * 4, h = BOX.h + PAD * 2
    let img = images.get(k)
    if (!img) {
      if (images.size >= 4) images.delete(images.keys().next().value!)
      img = document.createElement("canvas"); img.width = Math.ceil(w * k); img.height = Math.ceil(h * k)
      const g = img.getContext("2d")
      if (g) { g.scale(k, k); g.translate(w / 2, BOX.h + PAD); paint(g) }
      images.set(k, img)
    }
    ctx.drawImage(img, -w / 2, -BOX.h - PAD, w, h)
  } else paint(ctx)
  ctx.restore()
  drawSeatHint(ctx, seat, x)
}
