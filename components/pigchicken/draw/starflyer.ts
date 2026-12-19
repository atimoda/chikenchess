// Canvas rendering for the Around the World Star Flyer (Edinburgh Christmas Market replica):
// tall illuminated white/gold lattice tower with twinkling Christmas lights, rotating star/globe finial,
// raised boarding deck with side stairs, sliding scalloped fairground crown, and 2.5D double swing chairs
// flaring outward under centrifugal force.
import {
  STARFLYER_PALETTES, starFlyerChairPose, starFlyerCrownY, starFlyerGeometry,
  type StarFlyerChairPose, type StarFlyerGeometry, type StarFlyerPalette,
} from "@/lib/pigchicken/starflyer"
import { starFlyersSeen, type StarFlyerSeen } from "@/lib/pigchicken/playground-store"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { roundRect } from "./hud"

type Ctx = CanvasRenderingContext2D

const vis = (sf: StarFlyerSeen, view: ViewRect) =>
  sf.box.x + sf.box.w > view.x - 320 && sf.box.x < view.x + view.w + 320

function drawBulb(ctx: Ctx, x: number, y: number, r: number, color: string, glow = 0.45) {
  if (glow > 0) {
    ctx.save()
    ctx.globalAlpha = glow
    ctx.fillStyle = color
    ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = color
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill()
}

function drawChairChain(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, alpha: number, thin = false) {
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.lineCap = "round"
  ctx.strokeStyle = "#48505a"; ctx.lineWidth = thin ? 2.4 : 3.2
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
  ctx.strokeStyle = "#d5dde6"; ctx.lineWidth = thin ? 1.3 : 1.8
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
  ctx.restore()
}

function drawDoubleChair(
  ctx: Ctx,
  camX: number,
  pose: StarFlyerChairPose,
  pal: StarFlyerPalette,
  pass: "back" | "front",
) {
  const alx = pose.attachLX - camX, aly = pose.attachLY
  const arx = pose.attachRX - camX, ary = pose.attachRY
  const cx = pose.chairX - camX, cy = pose.chairY
  const s = pose.persp
  const halfW = 28 * s
  const cosR = Math.cos(pose.rot), sinR = Math.sin(pose.rot)
  const localToWorld = (lx: number, ly: number): [number, number] => [
    cx + lx * cosR - ly * sinR,
    cy + lx * sinR + ly * cosR,
  ]
  const alpha = pose.inFront ? 1 : 0.78

  // Exact world positions of the twin hanger corners of the rotated chair crossbar
  const barH = 34 * s
  const [lBarX, lBarY] = localToWorld(-halfW * 0.82, -barH)
  const [rBarX, rBarY] = localToWorld(halfW * 0.82, -barH)

  if (pass === "back") {
    // Suspension chains connected exactly from the circular crown rim to the chair crossbar corners
    drawChairChain(ctx, alx, aly, lBarX, lBarY, alpha, !pose.inFront)
    drawChairChain(ctx, arx, ary, rBarX, rBarY, alpha, !pose.inFront)

    // Metallic shackle joints at top rim and bottom crossbar corners
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.fillStyle = pal.crownTrim
    for (const [jx, jy] of [[alx, aly], [arx, ary], [lBarX, lBarY], [rBarX, rBarY]]) {
      ctx.beginPath(); ctx.arc(jx, jy, 2.3 * s, 0, Math.PI * 2); ctx.fill()
    }
    ctx.restore()

    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(cx, cy)
    ctx.rotate(pose.rot)

    // Side hanger rods down to the double bench
    ctx.strokeStyle = "#9aa4b2"; ctx.lineWidth = 2.4 * s
    ctx.beginPath()
    ctx.moveTo(-halfW * 0.82, -barH); ctx.lineTo(-halfW * 0.88, 2)
    ctx.moveTo(halfW * 0.82, -barH); ctx.lineTo(halfW * 0.88, 2)
    ctx.moveTo(-halfW * 0.82, -barH); ctx.lineTo(halfW * 0.82, -barH)
    ctx.stroke()

    // Twin backrests side-by-side (left & right seats)
    const seatW = halfW * 0.84
    const backH = 22 * s
    for (const dir of [-1, 1]) {
      const bx = dir < 0 ? -halfW + 2 * s : 2 * s
      ctx.fillStyle = pal.seatDark
      roundRect(ctx, bx, -backH - 2 * s, seatW, backH, 4 * s); ctx.fill()
      ctx.fillStyle = pal.seat
      roundRect(ctx, bx + 1.5 * s, -backH, seatW - 3 * s, backH - 3 * s, 3 * s); ctx.fill()
      // Gold trim stripe on each seat back
      ctx.fillStyle = pal.seatTrim
      ctx.fillRect(bx + 3 * s, -backH + 2 * s, seatW - 6 * s, 2.5 * s)
    }

    // Shared double bench cushion
    ctx.fillStyle = pal.seatDark
    roundRect(ctx, -halfW, -1, halfW * 2, 10 * s, 4 * s); ctx.fill()
    ctx.fillStyle = pal.seat
    roundRect(ctx, -halfW + 1, -3 * s, halfW * 2 - 2, 7.5 * s, 3 * s); ctx.fill()
    // Center divider armrest between the two riders
    ctx.fillStyle = pal.seatTrim
    roundRect(ctx, -2 * s, -11 * s, 4 * s, 11 * s, 2 * s); ctx.fill()
    ctx.restore()
  } else {
    // Front lap safety bar + subtle front chain glints over the seated riders
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(cx, cy)
    ctx.rotate(pose.rot)
    ctx.strokeStyle = "#2b3038"; ctx.lineWidth = 4 * s; ctx.lineCap = "round"
    ctx.beginPath(); ctx.moveTo(-halfW * 0.86, -12 * s); ctx.lineTo(halfW * 0.86, -12 * s); ctx.stroke()
    ctx.strokeStyle = pal.seatTrim; ctx.lineWidth = 2.2 * s
    ctx.beginPath(); ctx.moveTo(-halfW * 0.84, -12 * s); ctx.lineTo(halfW * 0.84, -12 * s); ctx.stroke()
    ctx.restore()
  }
}

function drawTowerMast(ctx: Ctx, camX: number, g: StarFlyerGeometry, pal: StarFlyerPalette, time: number) {
  const cx = g.cx - camX
  const mastTop = g.topY + g.topCapH * 0.55
  const mastBot = g.deckY
  const halfBot = g.mastW * 0.62
  const halfTop = g.mastW * 0.44
  const spanY = Math.max(40, mastBot - mastTop)

  ctx.save()
  // Solid inner core shadow
  ctx.fillStyle = pal.towerDark
  ctx.beginPath()
  ctx.moveTo(cx - halfTop, mastTop)
  ctx.lineTo(cx + halfTop, mastTop)
  ctx.lineTo(cx + halfBot, mastBot)
  ctx.lineTo(cx - halfBot, mastBot)
  ctx.closePath()
  ctx.fill()

  // Center light-cream structural column
  ctx.fillStyle = pal.tower
  ctx.beginPath()
  ctx.moveTo(cx - halfTop * 0.72, mastTop)
  ctx.lineTo(cx + halfTop * 0.72, mastTop)
  ctx.lineTo(cx + halfBot * 0.72, mastBot)
  ctx.lineTo(cx - halfBot * 0.72, mastBot)
  ctx.closePath()
  ctx.fill()

  // Truss bays with X cross-bracing all the way up
  const bays = Math.max(8, Math.round(spanY / 46))
  const xAt = (t: number) => halfTop + (halfBot - halfTop) * t
  ctx.strokeStyle = pal.towerDark; ctx.lineWidth = 2.5
  for (let i = 0; i < bays; i++) {
    const t0 = i / bays, t1 = (i + 1) / bays
    const y0 = mastTop + spanY * t0, y1 = mastTop + spanY * t1
    const w0 = xAt(t0), w1 = xAt(t1)
    ctx.beginPath()
    ctx.moveTo(cx - w0, y0); ctx.lineTo(cx + w1, y1)
    ctx.moveTo(cx + w0, y0); ctx.lineTo(cx - w1, y1)
    ctx.moveTo(cx - w0, y0); ctx.lineTo(cx + w0, y0)
    ctx.stroke()
  }

  // Outer tower edge rails with bright highlight
  ctx.strokeStyle = pal.towerLight; ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(cx - halfTop, mastTop); ctx.lineTo(cx - halfBot, mastBot)
  ctx.moveTo(cx + halfTop, mastTop); ctx.lineTo(cx + halfBot, mastBot)
  ctx.stroke()

  // Decorative festive collar bands every few bays
  const bands = Math.max(3, Math.floor(bays / 5))
  for (let i = 1; i < bands; i++) {
    const t = i / bands, y = mastTop + spanY * t, hw = xAt(t) + 3
    ctx.fillStyle = pal.crown
    roundRect(ctx, cx - hw, y - 4, hw * 2, 8, 3); ctx.fill()
    ctx.fillStyle = pal.crownTrim
    ctx.fillRect(cx - hw + 2, y - 1, hw * 2 - 4, 2)
  }

  // Cascading warm Christmas lights running up both edges of the tower
  const bulbs = Math.max(12, Math.round(spanY / 34))
  for (let i = 0; i <= bulbs; i++) {
    const t = i / bulbs, y = mastTop + spanY * t, hw = xAt(t) + 1
    const wave = 0.55 + 0.45 * Math.sin(time * 3.8 - i * 0.55)
    const color = i % 2 === 0 ? pal.bulbA : pal.bulbB
    drawBulb(ctx, cx - hw, y, 2.6, color, 0.28 * wave)
    drawBulb(ctx, cx + hw, y, 2.6, color, 0.28 * wave)
  }

  // Top pinnacle platform + festive finial + glowing 8-point Star / Around-the-World globe
  const platW = g.mastW * 1.75
  ctx.fillStyle = pal.crownDark
  roundRect(ctx, cx - platW / 2, mastTop - 8, platW, 14, 4); ctx.fill()
  ctx.fillStyle = pal.crownTrim
  roundRect(ctx, cx - platW / 2 + 2, mastTop - 10, platW - 4, 5, 2); ctx.fill()

  const starY = g.topY + g.topCapH * 0.26
  // Spire stem
  ctx.strokeStyle = pal.crownTrim; ctx.lineWidth = 4
  ctx.beginPath(); ctx.moveTo(cx, mastTop - 10); ctx.lineTo(cx, starY + 14); ctx.stroke()
  // Glowing golden halo
  const starR = Math.max(18, Math.min(34, g.topCapH * 0.28))
  const pulse = 0.88 + 0.12 * Math.sin(time * 2.6)
  const grad = ctx.createRadialGradient(cx, starY, 2, cx, starY, starR * 2.3 * pulse)
  grad.addColorStop(0, "rgba(255, 244, 178, 0.72)")
  grad.addColorStop(0.5, "rgba(255, 200, 82, 0.24)")
  grad.addColorStop(1, "rgba(255, 200, 82, 0)")
  ctx.fillStyle = grad
  ctx.beginPath(); ctx.arc(cx, starY, starR * 2.3 * pulse, 0, Math.PI * 2); ctx.fill()

  // Rotating 8-point Christmas Star over the globe finial
  ctx.save()
  ctx.translate(cx, starY)
  ctx.rotate(time * 0.45)
  ctx.fillStyle = pal.star
  ctx.beginPath()
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? starR : starR * 0.42
    const a = (i * Math.PI) / 8
    const sx = Math.cos(a) * r, sy = Math.sin(a) * r
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy)
  }
  ctx.closePath(); ctx.fill()
  ctx.fillStyle = pal.crownTrim
  ctx.beginPath(); ctx.arc(0, 0, starR * 0.34, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
  ctx.restore()
}

function drawBoardingDeck(ctx: Ctx, camX: number, g: StarFlyerGeometry, pal: StarFlyerPalette, time: number, boardingTimer: number) {
  const cx = g.cx - camX
  const y = g.deckY, bot = g.botY, hw = g.deckHalfW, sw = g.stairOuterW

  ctx.save()
  // Side stairs
  for (const dir of [-1, 1]) {
    ctx.fillStyle = pal.deckDark
    ctx.beginPath()
    ctx.moveTo(cx + dir * hw, y)
    ctx.lineTo(cx + dir * sw, bot)
    ctx.lineTo(cx + dir * hw, bot)
    ctx.closePath(); ctx.fill()
    // Stair treads
    ctx.strokeStyle = pal.crownTrim; ctx.lineWidth = 2.5
    for (let i = 1; i <= 4; i++) {
      const t = i / 5
      const sx = cx + dir * (hw + (sw - hw) * t)
      const sy = y + (bot - y) * t
      ctx.beginPath(); ctx.moveTo(sx - dir * 5, sy); ctx.lineTo(sx + dir * 5, sy); ctx.stroke()
    }
  }

  // Main raised boarding plinth with festive striped fairground fascia
  ctx.fillStyle = pal.crownDark
  roundRect(ctx, cx - hw, y, hw * 2, bot - y, 4); ctx.fill()
  ctx.fillStyle = pal.crown
  ctx.fillRect(cx - hw + 6, y + 6, hw * 2 - 12, bot - y - 10)
  // Golden vertical panel dividers
  ctx.strokeStyle = pal.crownTrim; ctx.lineWidth = 2
  const panels = 8
  for (let i = 1; i < panels; i++) {
    const px = cx - hw + (hw * 2 * i) / panels
    ctx.beginPath(); ctx.moveTo(px, y + 6); ctx.lineTo(px, bot - 4); ctx.stroke()
  }
  // Wooden top deck floor
  ctx.fillStyle = pal.deck
  roundRect(ctx, cx - hw - 4, y - 3, hw * 2 + 8, 9, 3); ctx.fill()
  ctx.fillStyle = pal.crownTrim
  ctx.fillRect(cx - hw - 2, y + 4, hw * 2 + 4, 2.5)

  // Warm bulbs along the deck rim
  const nBulbs = 11
  for (let i = 0; i < nBulbs; i++) {
    const bx = cx - hw + 10 + ((hw * 2 - 20) * i) / (nBulbs - 1)
    const on = Math.sin(time * 5 + i * 0.9) > -0.2
    drawBulb(ctx, bx, y + 12, 2.4, i % 2 === 0 ? pal.bulbA : pal.bulbB, on ? 0.32 : 0.08)
  }

  // Subtle golden boarding countdown bar on the deck center while waiting for passengers
  if (boardingTimer > 0) {
    const pulse = 0.7 + 0.3 * Math.sin(time * 8)
    ctx.fillStyle = `rgba(255, 224, 118, ${pulse.toFixed(2)})`
    ctx.font = "bold 12px ui-monospace, monospace"
    ctx.textAlign = "center"
    ctx.fillText(`${Math.ceil(boardingTimer)}s`, cx, y + 29)
  }
  ctx.restore()
}

function drawCrown(
  ctx: Ctx,
  camX: number,
  g: StarFlyerGeometry,
  crownY: number,
  spin: number,
  pal: StarFlyerPalette,
  time: number,
  front: boolean,
) {
  const cx = g.cx - camX
  const r = g.ringR
  const ry = g.ringRy
  const rimH = g.rimDrop

  ctx.save()
  if (!front) {
    // Conical upper carnival roof & collar sliding along the tower
    const roofH = Math.max(36, Math.min(58, r * 0.42))
    ctx.fillStyle = pal.crownDark
    ctx.beginPath()
    ctx.moveTo(cx - g.mastW * 0.72, crownY - roofH)
    ctx.lineTo(cx + g.mastW * 0.72, crownY - roofH)
    ctx.lineTo(cx + r, crownY)
    ctx.lineTo(cx - r, crownY)
    ctx.closePath(); ctx.fill()

    // Rotating striped roof panels
    const stripes = 12
    for (let i = 0; i < stripes; i++) {
      const a0 = spin + (i / stripes) * Math.PI * 2
      const a1 = spin + ((i + 0.5) / stripes) * Math.PI * 2
      if (Math.sin((a0 + a1) / 2) < -0.1) continue
      const x0 = cx + Math.cos(a0) * r, x1 = cx + Math.cos(a1) * r
      const tx0 = cx + Math.cos(a0) * g.mastW * 0.65, tx1 = cx + Math.cos(a1) * g.mastW * 0.65
      ctx.fillStyle = i % 2 === 0 ? pal.crown : pal.tower
      ctx.beginPath()
      ctx.moveTo(tx0, crownY - roofH)
      ctx.lineTo(tx1, crownY - roofH)
      ctx.lineTo(x1, crownY)
      ctx.lineTo(x0, crownY)
      ctx.closePath(); ctx.fill()
    }

    // Back half of the circular crown ring (upper & lower attachment rim where rear chains connect)
    ctx.fillStyle = pal.crownDark
    ctx.beginPath()
    ctx.ellipse(cx, crownY, r, ry, 0, Math.PI, Math.PI * 2)
    ctx.lineTo(cx + r, crownY + rimH)
    ctx.ellipse(cx, crownY + rimH, r, ry, 0, Math.PI * 2, Math.PI, true)
    ctx.closePath(); ctx.fill()
    ctx.strokeStyle = pal.crownTrim; ctx.lineWidth = 3
    ctx.beginPath(); ctx.ellipse(cx, crownY, r, ry, 0, Math.PI, Math.PI * 2); ctx.stroke()
    ctx.lineWidth = 2.4
    ctx.beginPath(); ctx.ellipse(cx, crownY + rimH, r, ry, 0, Math.PI, Math.PI * 2); ctx.stroke()
  } else {
    // Front scalloped marquee skirt + glowing festive ring bulbs
    ctx.fillStyle = pal.crown
    ctx.beginPath()
    ctx.ellipse(cx, crownY, r, ry, 0, 0, Math.PI)
    ctx.lineTo(cx - r, crownY + rimH)
    ctx.ellipse(cx, crownY + rimH, r, ry, 0, Math.PI, 0, true)
    ctx.closePath(); ctx.fill()

    // Gold top & bottom trim borders on the front rim (lower rim matches exact chain attachment ellipse)
    ctx.strokeStyle = pal.crownTrim; ctx.lineWidth = 3
    ctx.beginPath(); ctx.ellipse(cx, crownY, r, ry, 0, 0, Math.PI); ctx.stroke()
    ctx.lineWidth = 2.6
    ctx.beginPath(); ctx.ellipse(cx, crownY + rimH, r, ry, 0, 0, Math.PI); ctx.stroke()

    // Glowing marquee bulbs rotating with the crown around the front arc
    const bulbs = 16
    for (let i = 0; i < bulbs; i++) {
      const a = spin + (i / bulbs) * Math.PI * 2
      const s = Math.sin(a)
      if (s < 0) continue
      const bx = cx + Math.cos(a) * r
      const by = crownY + rimH * 0.5 + s * ry
      const pulse = 0.6 + 0.4 * Math.sin(time * 6 + i)
      drawBulb(ctx, bx, by, 2.7, i % 2 === 0 ? pal.bulbA : pal.bulbB, 0.4 * pulse)
    }
  }
  ctx.restore()
}

function chairPosesSorted(sf: StarFlyerSeen) {
  const g = starFlyerGeometry(sf.box, sf.box.params.chainLength)
  const poses: StarFlyerChairPose[] = []
  for (let i = 0; i < sf.box.params.pairs; i++) {
    poses.push(starFlyerChairPose(g, sf.box.params.pairs, i, sf.run.height, sf.run.spin, sf.run.omega, sf.run.flare))
  }
  poses.sort((a, b) => a.depth - b.depth)
  return { g, poses }
}

/** Behind the characters: boarding deck, far chairs, tower mast, back crown, and near chair benches. */
export function drawStarFlyersBack(ctx: Ctx, camX: number, view: ViewRect, time = performance.now() / 1000) {
  for (const sf of starFlyersSeen()) {
    if (!vis(sf, view)) continue
    const pal = STARFLYER_PALETTES[sf.box.params.theme]
    const { g, poses } = chairPosesSorted(sf)
    const crownY = starFlyerCrownY(g, sf.run.height)

    // 1. Far-side chairs (behind the mast)
    for (const p of poses) if (!p.inFront) drawDoubleChair(ctx, camX, p, pal, "back")
    // 2. Tower mast & festive lights + boarding deck
    drawTowerMast(ctx, camX, g, pal, time)
    drawBoardingDeck(ctx, camX, g, pal, time, sf.run.phase === "boarding" ? sf.run.timer : 0)
    // 3. Crown canopy back
    drawCrown(ctx, camX, g, crownY, sf.run.spin, pal, time, false)
    // 4. Near-side chair benches (behind seated characters)
    for (const p of poses) if (p.inFront) drawDoubleChair(ctx, camX, p, pal, "back")
  }
}

/** In front of the characters: front crown marquee lights and front lap bars of near chairs. */
export function drawStarFlyersFront(ctx: Ctx, camX: number, view: ViewRect, time = performance.now() / 1000) {
  for (const sf of starFlyersSeen()) {
    if (!vis(sf, view)) continue
    const pal = STARFLYER_PALETTES[sf.box.params.theme]
    const { g, poses } = chairPosesSorted(sf)
    const crownY = starFlyerCrownY(g, sf.run.height)
    drawCrown(ctx, camX, g, crownY, sf.run.spin, pal, time, true)
    for (const p of poses) if (p.inFront) drawDoubleChair(ctx, camX, p, pal, "front")
  }
}

export function starFlyersInFront(camX: number, view: ViewRect) {
  return starFlyersSeen().some(sf => vis(sf, view))
}
