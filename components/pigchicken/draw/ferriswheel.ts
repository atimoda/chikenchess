// Canvas rendering for the Giant Fairground Ferris Wheel (Roda-gigante):
// twin trussed A-frame support legs with cascading lights, raised boarding deck with side stairs,
// double-ring spoked steel wheel with chasing fairground bulbs & illuminated central hub star,
// and suspended double-seat gondolas with damped pendulum sway.
import {
  FERRIS_PALETTES, ferrisCabinPose, ferrisGeometry,
  type FerrisCabinPose, type FerrisGeometry, type FerrisPalette,
} from "@/lib/pigchicken/ferriswheel"
import { ferrisWheelsSeen, type FerrisSeen } from "@/lib/pigchicken/playground-store"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { roundRect } from "./hud"

type Ctx = CanvasRenderingContext2D

const TAU = Math.PI * 2

const vis = (fw: FerrisSeen, view: ViewRect) =>
  fw.box.x + fw.box.w > view.x - 240 && fw.box.x < view.x + view.w + 240

function drawBulb(ctx: Ctx, x: number, y: number, r: number, color: string, glow = 0.4) {
  if (glow > 0) {
    ctx.save()
    ctx.globalAlpha = glow
    ctx.fillStyle = color
    ctx.beginPath(); ctx.arc(x, y, r * 2.4, 0, TAU); ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = color
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill()
}

function drawSupportFrame(ctx: Ctx, camX: number, g: FerrisGeometry, pal: FerrisPalette, time: number) {
  const cx = g.cx - camX
  const hubY = g.hubY
  const botY = g.botY
  const spread = g.legSpread
  const legW = Math.max(10, Math.min(22, g.wheelR * 0.042))
  const topOff = g.hubR * 0.36

  ctx.save()
  // Twin trussed A-frame legs (left and right)
  for (const dir of [-1, 1]) {
    const xTop = cx + dir * topOff
    const xBot = cx + dir * spread
    const dx = xBot - xTop, dy = botY - hubY
    const len = Math.hypot(dx, dy) || 1
    const nx = (-dy / len) * legW * 0.5, ny = (dx / len) * legW * 0.5

    // Main leg girder silhouette
    ctx.fillStyle = pal.steelDark
    ctx.beginPath()
    ctx.moveTo(xTop - nx, hubY - ny)
    ctx.lineTo(xTop + nx, hubY + ny)
    ctx.lineTo(xBot + nx * 1.25, botY)
    ctx.lineTo(xBot - nx * 1.25, botY)
    ctx.closePath(); ctx.fill()

    // Inner bright steel truss lattice
    const bays = Math.max(7, Math.round(len / 52))
    ctx.strokeStyle = pal.steel; ctx.lineWidth = 2.2
    for (let i = 0; i < bays; i++) {
      const t0 = i / bays, t1 = (i + 1) / bays
      const ax = xTop + dx * t0, ay = hubY + dy * t0
      const bx = xTop + dx * t1, by = hubY + dy * t1
      const s0 = 1 + t0 * 0.25, s1 = 1 + t1 * 0.25
      ctx.beginPath()
      ctx.moveTo(ax - nx * s0, ay - ny * s0); ctx.lineTo(bx + nx * s1, by + ny * s1)
      ctx.moveTo(ax + nx * s0, ay + ny * s0); ctx.lineTo(bx - nx * s1, by - ny * s1)
      ctx.stroke()
    }

    // Bright edge flanges
    ctx.strokeStyle = pal.steelLight; ctx.lineWidth = 3.2; ctx.lineCap = "round"
    ctx.beginPath()
    ctx.moveTo(xTop - nx, hubY - ny); ctx.lineTo(xBot - nx * 1.25, botY)
    ctx.moveTo(xTop + nx, hubY + ny); ctx.lineTo(xBot + nx * 1.25, botY)
    ctx.stroke()

    // Heavy anchored steel base shoe
    ctx.fillStyle = pal.hubDark
    roundRect(ctx, xBot - legW * 1.15, botY - 11, legW * 2.3, 11, 3); ctx.fill()
    ctx.fillStyle = pal.trim
    ctx.fillRect(xBot - legW * 0.95, botY - 9, legW * 1.9, 2.5)

    // Ascending warm lights along each support leg
    const bulbs = Math.max(8, Math.round(len / 58))
    for (let i = 1; i < bulbs; i++) {
      const t = i / bulbs
      const bx = xTop + dx * t, by = hubY + dy * t
      const wave = 0.55 + 0.45 * Math.sin(time * 3.4 - i * 0.55)
      drawBulb(ctx, bx, by, 2.3, i % 2 === 0 ? pal.bulbA : pal.bulbB, 0.28 * wave)
    }
  }

  // Lower horizontal structural tie beam connecting both A-frame legs behind the boarding deck
  const tieY = g.deckY + 6
  const tieFrac = (tieY - hubY) / Math.max(1, botY - hubY)
  const tieX = topOff + (spread - topOff) * tieFrac
  ctx.strokeStyle = pal.steelDark; ctx.lineWidth = 8
  ctx.beginPath(); ctx.moveTo(cx - tieX, tieY); ctx.lineTo(cx + tieX, tieY); ctx.stroke()
  ctx.strokeStyle = pal.steel; ctx.lineWidth = 4
  ctx.beginPath(); ctx.moveTo(cx - tieX, tieY); ctx.lineTo(cx + tieX, tieY); ctx.stroke()
  ctx.restore()
}

function drawBoardingDeck(ctx: Ctx, camX: number, g: FerrisGeometry, pal: FerrisPalette, time: number, boardingTimer: number) {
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
    ctx.strokeStyle = pal.trim; ctx.lineWidth = 2.4
    for (let i = 1; i <= 4; i++) {
      const t = i / 5
      const sx = cx + dir * (hw + (sw - hw) * t)
      const sy = y + (bot - y) * t
      ctx.beginPath(); ctx.moveTo(sx - dir * 5, sy); ctx.lineTo(sx + dir * 5, sy); ctx.stroke()
    }
  }

  // Raised boarding station fascia
  ctx.fillStyle = pal.hubDark
  roundRect(ctx, cx - hw, y, hw * 2, bot - y, 4); ctx.fill()
  ctx.fillStyle = pal.hub
  ctx.fillRect(cx - hw + 6, y + 6, hw * 2 - 12, bot - y - 10)
  // Golden vertical panel dividers
  ctx.strokeStyle = pal.trim; ctx.lineWidth = 2
  const panels = 8
  for (let i = 1; i < panels; i++) {
    const px = cx - hw + (hw * 2 * i) / panels
    ctx.beginPath(); ctx.moveTo(px, y + 6); ctx.lineTo(px, bot - 4); ctx.stroke()
  }
  // Wooden top boarding floor
  ctx.fillStyle = pal.deck
  roundRect(ctx, cx - hw - 4, y - 3, hw * 2 + 8, 9, 3); ctx.fill()
  ctx.fillStyle = pal.trim
  ctx.fillRect(cx - hw - 2, y + 4, hw * 2 + 4, 2.5)

  // Warm bulbs along the deck rim
  const nBulbs = 11
  for (let i = 0; i < nBulbs; i++) {
    const bx = cx - hw + 10 + ((hw * 2 - 20) * i) / (nBulbs - 1)
    const on = Math.sin(time * 5 + i * 0.9) > -0.2
    drawBulb(ctx, bx, y + 12, 2.4, i % 2 === 0 ? pal.bulbA : pal.bulbB, on ? 0.32 : 0.08)
  }

  // Minimal boarding countdown badge on the fascia while waiting
  if (boardingTimer > 0) {
    const pulse = 0.72 + 0.28 * Math.sin(time * 8)
    ctx.fillStyle = `rgba(255, 224, 118, ${pulse.toFixed(2)})`
    ctx.font = "bold 12px ui-monospace, monospace"
    ctx.textAlign = "center"
    ctx.fillText(`${Math.ceil(boardingTimer)}s`, cx, y + 29)
  }
  ctx.restore()
}

function drawWheelStructure(
  ctx: Ctx,
  camX: number,
  g: FerrisGeometry,
  cabins: number,
  spin: number,
  pal: FerrisPalette,
  time: number,
) {
  const cx = g.cx - camX
  const cy = g.hubY
  const R = g.wheelR
  const rIn = g.innerR
  const rMid = R * 0.5

  ctx.save()
  // Radial spokes + diagonal outer-truss webbing between adjacent cabins
  const n = Math.max(6, cabins)
  for (let i = 0; i < n; i++) {
    const a0 = spin + (i / n) * TAU + Math.PI / 2
    const a1 = spin + ((i + 1) / n) * TAU + Math.PI / 2
    const aMid = (a0 + a1) * 0.5
    const c0 = Math.cos(a0), s0 = Math.sin(a0)
    const c1 = Math.cos(a1), s1 = Math.sin(a1)
    const cm = Math.cos(aMid), sm = Math.sin(aMid)

    // Zigzag truss struts between innerR and wheelR
    ctx.strokeStyle = pal.steelDark; ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.moveTo(cx + rIn * c0, cy + rIn * s0)
    ctx.lineTo(cx + R * cm, cy + R * sm)
    ctx.lineTo(cx + rIn * c1, cy + rIn * s1)
    ctx.stroke()

    ctx.strokeStyle = pal.steel; ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(cx + rIn * c0, cy + rIn * s0)
    ctx.lineTo(cx + R * cm, cy + R * sm)
    ctx.lineTo(cx + rIn * c1, cy + rIn * s1)
    ctx.stroke()

    // Main radial steel spoke from hub to outer rim
    ctx.strokeStyle = pal.steelDark; ctx.lineWidth = 5
    ctx.beginPath(); ctx.moveTo(cx + g.hubR * 0.7 * c0, cy + g.hubR * 0.7 * s0); ctx.lineTo(cx + R * c0, cy + R * s0); ctx.stroke()
    ctx.strokeStyle = pal.steelLight; ctx.lineWidth = 2.4
    ctx.beginPath(); ctx.moveTo(cx + g.hubR * 0.7 * c0, cy + g.hubR * 0.7 * s0); ctx.lineTo(cx + R * c0, cy + R * s0); ctx.stroke()

    // Chasing spoke lights (3 per spoke on tall wheels, 2 on compact ones)
    const spokeLights = R > 250 ? 3 : 2
    for (let k = 1; k <= spokeLights; k++) {
      const frac = 0.28 + (k / (spokeLights + 0.6)) * 0.56
      const lx = cx + R * frac * c0, ly = cy + R * frac * s0
      const wave = 0.5 + 0.5 * Math.sin(time * 4.5 - k * 1.1 + i * 0.7)
      drawBulb(ctx, lx, ly, 2.2, (i + k) % 2 === 0 ? pal.bulbA : pal.bulbB, 0.34 * wave)
    }
  }

  // Decorative inner concentric tension ring
  ctx.strokeStyle = pal.steelDark; ctx.lineWidth = 4
  ctx.beginPath(); ctx.arc(cx, cy, rMid, 0, TAU); ctx.stroke()
  ctx.strokeStyle = pal.trim; ctx.lineWidth = 1.6
  ctx.beginPath(); ctx.arc(cx, cy, rMid, 0, TAU); ctx.stroke()

  // Inner structural truss rim
  ctx.strokeStyle = pal.steelDark; ctx.lineWidth = 7.5
  ctx.beginPath(); ctx.arc(cx, cy, rIn, 0, TAU); ctx.stroke()
  ctx.strokeStyle = pal.steel; ctx.lineWidth = 4.2
  ctx.beginPath(); ctx.arc(cx, cy, rIn, 0, TAU); ctx.stroke()

  // Outer wheel rim
  ctx.strokeStyle = pal.steelDark; ctx.lineWidth = 9
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke()
  ctx.strokeStyle = pal.steelLight; ctx.lineWidth = 5
  ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke()
  ctx.strokeStyle = pal.trim; ctx.lineWidth = 1.8
  ctx.beginPath(); ctx.arc(cx, cy, R - 2, 0, TAU); ctx.stroke()

  // Rim chasing fairground lights (2 per cabin bay)
  const rimBulbs = n * 2
  for (let i = 0; i < rimBulbs; i++) {
    const a = spin + (i / rimBulbs) * TAU + Math.PI / 2
    const bx = cx + R * Math.cos(a), by = cy + R * Math.sin(a)
    const chase = 0.45 + 0.55 * Math.sin(time * 5.6 - i * 0.65)
    drawBulb(ctx, bx, by, 2.6, i % 2 === 0 ? pal.bulbA : pal.bulbB, 0.42 * chase)
  }

  // Central illuminated hub medallion + rotating festive star
  const hr = g.hubR
  const halo = ctx.createRadialGradient(cx, cy, hr * 0.3, cx, cy, hr * 1.9)
  halo.addColorStop(0, "rgba(255, 236, 158, 0.36)")
  halo.addColorStop(1, "rgba(255, 200, 82, 0)")
  ctx.fillStyle = halo
  ctx.beginPath(); ctx.arc(cx, cy, hr * 1.9, 0, TAU); ctx.fill()

  ctx.fillStyle = pal.hubDark
  ctx.beginPath(); ctx.arc(cx, cy, hr, 0, TAU); ctx.fill()
  ctx.fillStyle = pal.hub
  ctx.beginPath(); ctx.arc(cx, cy, hr * 0.86, 0, TAU); ctx.fill()
  ctx.strokeStyle = pal.trim; ctx.lineWidth = 3
  ctx.beginPath(); ctx.arc(cx, cy, hr * 0.92, 0, TAU); ctx.stroke()

  // 8-point festive star medallion rotating with the wheel
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate(spin)
  ctx.fillStyle = pal.star
  ctx.beginPath()
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? hr * 0.68 : hr * 0.28
    const a = (i * Math.PI) / 8
    const sx = Math.cos(a) * r, sy = Math.sin(a) * r
    if (i === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy)
  }
  ctx.closePath(); ctx.fill()
  ctx.fillStyle = pal.trim
  ctx.beginPath(); ctx.arc(0, 0, hr * 0.22, 0, TAU); ctx.fill()
  ctx.restore()
  ctx.restore()
}

function drawGondola(
  ctx: Ctx,
  camX: number,
  g: FerrisGeometry,
  pose: FerrisCabinPose,
  cabinPal: FerrisPalette["cabins"][number],
  pal: FerrisPalette,
  pass: "back" | "front",
) {
  const px = pose.pinX - camX
  const py = pose.pinY
  const hw = g.cabinW * 0.5
  const hang = g.hangLen
  const roofY = Math.max(8, hang - g.cabinH * 0.66)
  const seatBackTop = hang - 22
  const hullBot = hang + 10

  ctx.save()
  // Exact match to ferrisCabinPose: rotate(rock) around the rim pivot pin (pinX, pinY)
  ctx.translate(px, py)
  ctx.rotate(pose.rock)

  if (pass === "back") {
    // Pivot shackle collar directly on the rim pin (0, 0)
    ctx.fillStyle = pal.steelDark
    ctx.beginPath(); ctx.arc(0, 0, 5.2, 0, TAU); ctx.fill()
    ctx.fillStyle = pal.trim
    ctx.beginPath(); ctx.arc(0, 0, 2.7, 0, TAU); ctx.fill()

    // Central steel hanger strut + curved canopy yoke from pivot pin to gondola roof
    ctx.strokeStyle = pal.steelDark; ctx.lineWidth = 4.2; ctx.lineCap = "round"
    ctx.beginPath()
    ctx.moveTo(0, 0); ctx.lineTo(0, roofY + 2)
    ctx.moveTo(0, 2); ctx.quadraticCurveTo(-hw * 0.52, roofY * 0.55, -hw * 0.86, roofY + 5)
    ctx.moveTo(0, 2); ctx.quadraticCurveTo(hw * 0.52, roofY * 0.55, hw * 0.86, roofY + 5)
    ctx.stroke()

    ctx.strokeStyle = pal.steelLight; ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.moveTo(0, 0); ctx.lineTo(0, roofY + 2)
    ctx.moveTo(0, 2); ctx.quadraticCurveTo(-hw * 0.52, roofY * 0.55, -hw * 0.86, roofY + 5)
    ctx.moveTo(0, 2); ctx.quadraticCurveTo(hw * 0.52, roofY * 0.55, hw * 0.86, roofY + 5)
    ctx.stroke()

    // Vertical gondola side window pillars from roof down to bench
    ctx.strokeStyle = cabinPal.dark; ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.moveTo(-hw * 0.86, roofY + 5); ctx.lineTo(-hw * 0.92, hang + 2)
    ctx.moveTo(hw * 0.86, roofY + 5); ctx.lineTo(hw * 0.92, hang + 2)
    ctx.stroke()

    // Panoramic tinted rear glass backdrop (subtle shine behind seated riders)
    ctx.fillStyle = "rgba(210, 236, 255, 0.14)"
    ctx.fillRect(-hw * 0.84, roofY + 6, hw * 1.68, hang - roofY - 8)

    // Fairground curved canopy roof above the cabin
    ctx.fillStyle = cabinPal.dark
    ctx.beginPath()
    ctx.moveTo(-hw * 0.98, roofY + 7)
    ctx.quadraticCurveTo(0, roofY - 5, hw * 0.98, roofY + 7)
    ctx.lineTo(hw * 0.9, roofY + 10)
    ctx.lineTo(-hw * 0.9, roofY + 10)
    ctx.closePath(); ctx.fill()

    ctx.fillStyle = cabinPal.roof
    ctx.beginPath()
    ctx.moveTo(-hw * 0.94, roofY + 6)
    ctx.quadraticCurveTo(0, roofY - 3, hw * 0.94, roofY + 6)
    ctx.closePath(); ctx.fill()

    ctx.strokeStyle = cabinPal.trim; ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-hw * 0.94, roofY + 7); ctx.lineTo(hw * 0.94, roofY + 7)
    ctx.stroke()

    // Double seat backrests + shared cushioned bench at exact y = hang
    const seatW = hw * 0.82
    for (const dir of [-1, 1]) {
      const bx = dir < 0 ? -hw * 0.88 : hw * 0.06
      ctx.fillStyle = cabinPal.dark
      roundRect(ctx, bx, seatBackTop, seatW, 20, 4); ctx.fill()
      ctx.fillStyle = cabinPal.body
      roundRect(ctx, bx + 1.5, seatBackTop + 1.5, seatW - 3, 16, 3); ctx.fill()
    }
    // Bench seat & center armrest
    ctx.fillStyle = cabinPal.dark
    roundRect(ctx, -hw * 0.94, hang - 3, hw * 1.88, 13, 5); ctx.fill()
    ctx.fillStyle = cabinPal.body
    roundRect(ctx, -hw * 0.9, hang - 4, hw * 1.8, 9, 4); ctx.fill()
    ctx.fillStyle = cabinPal.trim
    roundRect(ctx, -2, hang - 11, 4, 10, 2); ctx.fill()
  } else {
    // Front lower gondola basket skirt + gold safety lap rail over seated riders
    ctx.fillStyle = cabinPal.dark
    ctx.beginPath()
    ctx.moveTo(-hw * 0.95, hang - 4)
    ctx.lineTo(hw * 0.95, hang - 4)
    ctx.lineTo(hw * 0.82, hullBot)
    ctx.lineTo(-hw * 0.82, hullBot)
    ctx.closePath(); ctx.fill()

    ctx.fillStyle = cabinPal.body
    ctx.beginPath()
    ctx.moveTo(-hw * 0.89, hang - 3)
    ctx.lineTo(hw * 0.89, hang - 3)
    ctx.lineTo(hw * 0.78, hullBot - 2)
    ctx.lineTo(-hw * 0.78, hullBot - 2)
    ctx.closePath(); ctx.fill()

    // Gold decorative trim stripe & center badge on the gondola front
    ctx.fillStyle = cabinPal.trim
    ctx.fillRect(-hw * 0.84, hang + 1, hw * 1.68, 2.4)
    ctx.beginPath(); ctx.arc(0, hang + 2.2, 3.2, 0, TAU); ctx.fill()

    // Front safety bar across the open cabin doorway
    ctx.strokeStyle = "#262a31"; ctx.lineWidth = 3.8; ctx.lineCap = "round"
    ctx.beginPath(); ctx.moveTo(-hw * 0.88, hang - 11); ctx.lineTo(hw * 0.88, hang - 11); ctx.stroke()
    ctx.strokeStyle = cabinPal.trim; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(-hw * 0.86, hang - 11); ctx.lineTo(hw * 0.86, hang - 11); ctx.stroke()
  }

  ctx.restore()
}

/** Behind the characters: A-frame support legs, boarding deck, spoked wheel, hub medallion, and gondola backs/benches. */
export function drawFerrisWheelsBack(ctx: Ctx, camX: number, view: ViewRect, time = performance.now() / 1000) {
  for (const fw of ferrisWheelsSeen()) {
    if (!vis(fw, view)) continue
    const pal = FERRIS_PALETTES[fw.box.params.theme]
    const g = ferrisGeometry(fw.box)
    const cabins = fw.box.params.cabins

    // 1. Twin A-frame legs + boarding deck
    drawSupportFrame(ctx, camX, g, pal, time)
    drawBoardingDeck(ctx, camX, g, pal, time, fw.run.phase === "boarding" ? fw.run.timer : 0)
    // 2. Rotating double-ring wheel + spokes + lights + central hub star
    drawWheelStructure(ctx, camX, g, cabins, fw.run.spin, pal, time)
    // 3. Gondola canopies, hangers & benches behind seated characters
    for (let i = 0; i < cabins; i++) {
      const pose = ferrisCabinPose(g, cabins, i, fw.run.spin, fw.run.omega, fw.run.rock[i] ?? 0, fw.run.rockVel[i] ?? 0)
      const cabinPal = pal.cabins[i % pal.cabins.length]
      drawGondola(ctx, camX, g, pose, cabinPal, pal, "back")
    }
  }
}

/** In front of the characters: gondola front basket skirts & safety lap bars over seated riders. */
export function drawFerrisWheelsFront(ctx: Ctx, camX: number, view: ViewRect) {
  for (const fw of ferrisWheelsSeen()) {
    if (!vis(fw, view)) continue
    const pal = FERRIS_PALETTES[fw.box.params.theme]
    const g = ferrisGeometry(fw.box)
    const cabins = fw.box.params.cabins

    for (let i = 0; i < cabins; i++) {
      const pose = ferrisCabinPose(g, cabins, i, fw.run.spin, fw.run.omega, fw.run.rock[i] ?? 0, fw.run.rockVel[i] ?? 0)
      const cabinPal = pal.cabins[i % pal.cabins.length]
      drawGondola(ctx, camX, g, pose, cabinPal, pal, "front")
    }
  }
}

export function ferrisWheelsInFront(_camX: number, view: ViewRect) {
  return ferrisWheelsSeen().some(fw => vis(fw, view))
}
