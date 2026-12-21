// Canvas rendering for the customizable 2D Roller Coaster (Montanha-russa) in 4 PigChicKen styles:
// Madeira Clássica (wooden trestle), Feira de Edimburgo (illuminated fairground), Aço Moderno (tubular steel),
// and Trem de Mina (mine trestle with warm lanterns).
// Back pass draws 2.5D rear return track + rear cars, support pillars, boarding station, front track spline
// (with animated lift chain, launch boosters, brake fins, and shuttle bumpers), and car interiors/backrests;
// Front pass draws outer car hulls, safety lap bars, and lead nose over seated characters.
import {
  COASTER_PALETTES, coasterCarPoses, sampleCoasterTrack,
  type CoasterCarPose, type CoasterPalette, type CoasterStyle, type CoasterTrack,
} from "@/lib/pigchicken/rollercoaster"
import { coastersSeen, type CoasterSeen } from "@/lib/pigchicken/playground-store"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { roundRect } from "./hud"

type Ctx = CanvasRenderingContext2D

const TAU = Math.PI * 2

const vis = (rc: CoasterSeen, view: ViewRect) =>
  rc.box.x + rc.box.w > view.x - 240 && rc.box.x < view.x + view.w + 240

function drawBulb(ctx: Ctx, x: number, y: number, r: number, color: string, glow = 0.36) {
  if (glow > 0) {
    ctx.save()
    ctx.globalAlpha = glow
    ctx.fillStyle = color
    ctx.beginPath(); ctx.arc(x, y, r * 2.3, 0, TAU); ctx.fill()
    ctx.restore()
  }
  ctx.fillStyle = color
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill()
}

function drawSupports(
  ctx: Ctx,
  camX: number,
  track: CoasterTrack,
  style: CoasterStyle,
  pal: CoasterPalette,
  time: number,
) {
  const botY = track.botY
  const stepS = style === "wooden" ? 56 : style === "mine" ? 88 : style === "edinburgh" ? 104 : 132
  const posts: { x: number; y: number }[] = []

  // Collect upright track support attachment points (skip inverted top of loops!)
  for (let s = 24; s < track.frontLen - 16; s += stepS) {
    const pt = sampleCoasterTrack(track, s)
    if (pt.inBack || pt.tx < 0.25) continue
    if (botY - pt.y < 18) continue
    // Avoid duplicating posts right on top of each other where a loop crosses over itself
    if (posts.some(p => Math.abs(p.x - pt.x) < stepS * 0.45 && Math.abs(p.y - pt.y) < 90)) continue
    posts.push({ x: pt.x, y: pt.y + 8 })
  }

  ctx.save()
  if (style === "wooden") {
    // Classic wooden trestle: dense vertical posts + horizontal ledger beams + diagonal X-bracing
    const sorted = posts.slice().sort((a, b) => a.x - b.x)
    const bayH = 58
    for (let i = 0; i < sorted.length; i++) {
      const p = sorted[i], x = p.x - camX
      // Cross-bracing to next adjacent post if close enough
      const next = sorted[i + 1]
      if (next && next.x - p.x < stepS * 1.45) {
        const nx = next.x - camX
        const topY = Math.max(p.y, next.y) + 8
        const bays = Math.max(1, Math.floor((botY - topY) / bayH))
        ctx.strokeStyle = pal.pillarDark; ctx.lineWidth = 2.2
        for (let b = 0; b < bays; b++) {
          const y0 = botY - b * bayH
          const y1 = Math.max(topY, botY - (b + 1) * bayH)
          ctx.beginPath()
          ctx.moveTo(x, y0); ctx.lineTo(nx, y1)
          ctx.moveTo(nx, y0); ctx.lineTo(x, y1)
          ctx.moveTo(x, y1); ctx.lineTo(nx, y1)
          ctx.stroke()
        }
      }
      // Vertical timber post
      ctx.strokeStyle = pal.pillarDark; ctx.lineWidth = 7.5
      ctx.beginPath(); ctx.moveTo(x, p.y); ctx.lineTo(x, botY); ctx.stroke()
      ctx.strokeStyle = pal.pillar; ctx.lineWidth = 4.6
      ctx.beginPath(); ctx.moveTo(x, p.y); ctx.lineTo(x, botY); ctx.stroke()
      ctx.strokeStyle = pal.pillarLight; ctx.lineWidth = 1.4
      ctx.beginPath(); ctx.moveTo(x - 1.2, p.y); ctx.lineTo(x - 1.2, botY); ctx.stroke()
    }
  } else if (style === "edinburgh") {
    // Festive fairground lattice columns with golden collar bands & cascading lights
    for (let idx = 0; idx < posts.length; idx++) {
      const p = posts[idx], x = p.x - camX
      const h = botY - p.y
      const hw = 6
      ctx.fillStyle = pal.pillarDark
      ctx.fillRect(x - hw, p.y, hw * 2, h)
      ctx.fillStyle = pal.pillar
      ctx.fillRect(x - hw + 2, p.y, hw * 2 - 4, h)
      // X-lattice inside the column
      const bays = Math.max(2, Math.round(h / 36))
      ctx.strokeStyle = pal.pillarDark; ctx.lineWidth = 1.6
      for (let b = 0; b < bays; b++) {
        const y0 = p.y + (h * b) / bays, y1 = p.y + (h * (b + 1)) / bays
        ctx.beginPath()
        ctx.moveTo(x - hw + 1, y0); ctx.lineTo(x + hw - 1, y1)
        ctx.moveTo(x + hw - 1, y0); ctx.lineTo(x - hw + 1, y1)
        ctx.stroke()
      }
      // Crimson & gold collar near top + base plinth
      ctx.fillStyle = pal.accent
      roundRect(ctx, x - hw - 3, p.y - 2, (hw + 3) * 2, 8, 2); ctx.fill()
      ctx.fillStyle = pal.trim
      ctx.fillRect(x - hw - 1, p.y + 1, (hw + 1) * 2, 2)
      ctx.fillStyle = pal.accentDark
      roundRect(ctx, x - hw - 4, botY - 8, (hw + 4) * 2, 8, 2); ctx.fill()
      // Subtle lights along taller columns
      if (pal.lights && h > 90) {
        const bulbs = Math.max(2, Math.round(h / 72))
        for (let b = 1; b < bulbs; b++) {
          const by = p.y + (h * b) / bulbs
          const wave = 0.55 + 0.45 * Math.sin(time * 3.5 - b * 0.7 + idx)
          drawBulb(ctx, x, by, 2.0, b % 2 === 0 ? pal.lights.bulbA : pal.lights.bulbB, 0.25 * wave)
        }
      }
    }
  } else if (style === "steel") {
    // Sleek modern hypercoaster tubular columns with angled steel footplates & Y-cradles
    for (const p of posts) {
      const x = p.x - camX
      // Top Y-cradle
      ctx.strokeStyle = pal.pillarDark; ctx.lineWidth = 7; ctx.lineCap = "round"
      ctx.beginPath(); ctx.moveTo(x - 10, p.y); ctx.lineTo(x, p.y + 14); ctx.lineTo(x + 10, p.y); ctx.stroke()
      ctx.strokeStyle = pal.pillar; ctx.lineWidth = 4.2
      ctx.beginPath(); ctx.moveTo(x - 10, p.y); ctx.lineTo(x, p.y + 14); ctx.lineTo(x + 10, p.y); ctx.stroke()
      // Main cylindrical steel column
      ctx.strokeStyle = pal.pillarDark; ctx.lineWidth = 11
      ctx.beginPath(); ctx.moveTo(x, p.y + 12); ctx.lineTo(x, botY - 4); ctx.stroke()
      ctx.strokeStyle = pal.pillar; ctx.lineWidth = 7.5
      ctx.beginPath(); ctx.moveTo(x, p.y + 12); ctx.lineTo(x, botY - 4); ctx.stroke()
      ctx.strokeStyle = pal.pillarLight; ctx.lineWidth = 2.2
      ctx.beginPath(); ctx.moveTo(x - 2, p.y + 12); ctx.lineTo(x - 2, botY - 4); ctx.stroke()
      // Anchored concrete/steel base pad
      ctx.fillStyle = pal.pillarDark
      roundRect(ctx, x - 12, botY - 9, 24, 9, 3); ctx.fill()
    }
  } else {
    // Mine train: rough timber posts with angled knee braces & glowing hanging mining lanterns
    for (let idx = 0; idx < posts.length; idx++) {
      const p = posts[idx], x = p.x - camX
      const h = botY - p.y
      // Diagonal knee braces under track
      if (h > 36) {
        ctx.strokeStyle = pal.pillarDark; ctx.lineWidth = 5
        ctx.beginPath()
        ctx.moveTo(x - 16, p.y + 2); ctx.lineTo(x, p.y + 22)
        ctx.moveTo(x + 16, p.y + 2); ctx.lineTo(x, p.y + 22)
        ctx.stroke()
      }
      // Rough timber pole
      ctx.strokeStyle = pal.pillarDark; ctx.lineWidth = 9
      ctx.beginPath(); ctx.moveTo(x, p.y); ctx.lineTo(x, botY); ctx.stroke()
      ctx.strokeStyle = pal.pillar; ctx.lineWidth = 5.5
      ctx.beginPath(); ctx.moveTo(x, p.y); ctx.lineTo(x, botY); ctx.stroke()
      ctx.strokeStyle = pal.pillarLight; ctx.lineWidth = 1.6
      ctx.beginPath(); ctx.moveTo(x - 1.5, p.y); ctx.lineTo(x - 1.5, botY); ctx.stroke()
      // Hanging warm mine lantern on alternating tall posts
      if (idx % 2 === 0 && h > 72) {
        const ly = p.y + 30
        const lx = x + 10
        ctx.strokeStyle = "#3f220e"; ctx.lineWidth = 2
        ctx.beginPath(); ctx.moveTo(x + 3, ly - 8); ctx.lineTo(lx, ly - 8); ctx.lineTo(lx, ly - 2); ctx.stroke()
        const flicker = 0.72 + 0.28 * Math.sin(time * 5.2 + idx * 1.7)
        drawBulb(ctx, lx, ly + 2, 3.2, "#fbbf24", 0.42 * flicker)
        ctx.strokeStyle = "#292524"; ctx.lineWidth = 1.5
        ctx.strokeRect(lx - 3.5, ly - 2, 7, 8)
      }
    }
  }
  ctx.restore()
}

function drawStation(
  ctx: Ctx,
  camX: number,
  track: CoasterTrack,
  style: CoasterStyle,
  pal: CoasterPalette,
  time: number,
  boardingTimer: number,
) {
  const deckY = Math.min(track.botY - 6, track.stationY + 14)
  const botY = track.botY
  const l = track.stationX1 - 22 - camX
  const r = track.stationX2 + 22 - camX
  const w = Math.max(80, r - l)
  const cx = l + w * 0.5
  const stairW = Math.min(54, Math.max(28, (botY - deckY) * 1.1))

  ctx.save()
  // Side access stairs
  if (botY - deckY > 10) {
    for (const [edge, dir] of [[l, -1], [r, 1]] as const) {
      ctx.fillStyle = pal.deckDark
      ctx.beginPath()
      ctx.moveTo(edge, deckY)
      ctx.lineTo(edge + dir * stairW, botY)
      ctx.lineTo(edge, botY)
      ctx.closePath(); ctx.fill()
      ctx.strokeStyle = pal.trim; ctx.lineWidth = 2
      for (let i = 1; i <= 4; i++) {
        const t = i / 5
        const sx = edge + dir * stairW * t
        const sy = deckY + (botY - deckY) * t
        ctx.beginPath(); ctx.moveTo(sx - dir * 4, sy); ctx.lineTo(sx + dir * 4, sy); ctx.stroke()
      }
    }
  }

  // Station lower fascia
  const fasciaH = Math.max(10, botY - deckY)
  ctx.fillStyle = pal.deckDark
  roundRect(ctx, l, deckY, w, fasciaH, 4); ctx.fill()
  ctx.fillStyle = pal.accent
  ctx.fillRect(l + 5, deckY + 6, Math.max(0, w - 10), Math.max(0, fasciaH - 9))
  ctx.fillStyle = pal.deck
  roundRect(ctx, l - 4, deckY - 3, w + 8, 8, 3); ctx.fill()
  ctx.fillStyle = pal.trim
  ctx.fillRect(l - 2, deckY + 4, w + 4, 2)

  // Overhead station canopy / shelter (behind track & cars)
  const roofY = track.stationY - 76
  const roofH = 16
  ctx.strokeStyle = pal.pillarDark; ctx.lineWidth = 5
  ctx.beginPath()
  ctx.moveTo(l + 10, deckY - 2); ctx.lineTo(l + 10, roofY + roofH)
  ctx.moveTo(r - 10, deckY - 2); ctx.lineTo(r - 10, roofY + roofH)
  ctx.stroke()

  if (style === "edinburgh") {
    // Festive scalloped striped awning + lights
    ctx.fillStyle = pal.accentDark
    roundRect(ctx, l - 4, roofY, w + 8, roofH, 5); ctx.fill()
    const stripes = Math.max(6, Math.round(w / 24))
    for (let i = 0; i < stripes; i++) {
      const sx = l + (w * i) / stripes
      ctx.fillStyle = i % 2 === 0 ? pal.accent : pal.rail
      ctx.fillRect(sx, roofY + 2, w / stripes, roofH - 4)
    }
    ctx.fillStyle = pal.trim
    ctx.fillRect(l - 4, roofY + roofH - 3, w + 8, 3)
    if (pal.lights) {
      for (let i = 0; i < 9; i++) {
        const bx = l + 8 + ((w - 16) * i) / 8
        drawBulb(ctx, bx, roofY + roofH + 2, 2.2, i % 2 === 0 ? pal.lights.bulbA : pal.lights.bulbB, 0.35)
      }
    }
  } else if (style === "steel") {
    // Sleek curved modern canopy
    ctx.fillStyle = pal.pillarDark
    roundRect(ctx, l - 4, roofY + 4, w + 8, 10, 5); ctx.fill()
    ctx.fillStyle = pal.accent
    roundRect(ctx, l, roofY + 2, w, 6, 3); ctx.fill()
  } else {
    // Classic wooden / mine pitched gable roof
    ctx.fillStyle = pal.deckDark
    ctx.beginPath()
    ctx.moveTo(l - 10, roofY + roofH)
    ctx.lineTo(cx, roofY - 10)
    ctx.lineTo(r + 10, roofY + roofH)
    ctx.closePath(); ctx.fill()
    ctx.strokeStyle = pal.trim; ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.moveTo(l - 10, roofY + roofH); ctx.lineTo(cx, roofY - 10); ctx.lineTo(r + 10, roofY + roofH)
    ctx.stroke()
  }

  // Subtle boarding countdown on the fascia
  if (boardingTimer > 0) {
    const pulse = 0.72 + 0.28 * Math.sin(time * 8)
    ctx.fillStyle = `rgba(255, 224, 118, ${pulse.toFixed(2)})`
    ctx.font = "bold 12px ui-monospace, monospace"
    ctx.textAlign = "center"
    ctx.fillText(`${Math.ceil(boardingTimer)}s`, cx, deckY + Math.min(26, fasciaH - 4))
  }
  ctx.restore()
}

function drawTrackCurve(
  ctx: Ctx,
  camX: number,
  track: CoasterTrack,
  style: CoasterStyle,
  pal: CoasterPalette,
  time: number,
  backOnly: boolean,
) {
  const pts = track.samples.filter(sp => sp.inBack === backOnly)
  if (pts.length < 2) return

  ctx.save()
  ctx.lineCap = "round"
  ctx.lineJoin = "round"
  if (backOnly) ctx.globalAlpha = 0.56

  const trace = (offsetNormal = 0) => {
    ctx.beginPath()
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]
      // Perpendicular toward underside of the track
      const nx = backOnly ? 0 : -p.ty
      const ny = backOnly ? 1 : p.tx
      const x = p.x + nx * offsetNormal - camX
      const y = p.y + ny * offsetNormal
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
  }

  // 1. Lower structural truss spine + cross ties
  const spineOff = style === "steel" ? 11 : 8
  ctx.strokeStyle = pal.railDark; ctx.lineWidth = backOnly ? 3.5 : 5.5
  trace(spineOff); ctx.stroke()
  ctx.strokeStyle = pal.spine; ctx.lineWidth = backOnly ? 2 : 3.2
  trace(spineOff); ctx.stroke()

  // Cross-ties / truss webbing along the track
  const tieStep = style === "steel" ? 16 : 13
  ctx.strokeStyle = pal.tie; ctx.lineWidth = backOnly ? 1.8 : 2.6
  ctx.beginPath()
  let lastS = -1e9
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i]
    if (p.s - lastS < tieStep) continue
    lastS = p.s
    const nx = backOnly ? 0 : -p.ty
    const ny = backOnly ? 1 : p.tx
    const x0 = p.x - camX, y0 = p.y
    const x1 = p.x + nx * spineOff - camX, y1 = p.y + ny * spineOff
    ctx.moveTo(x0, y0); ctx.lineTo(x1, y1)
  }
  ctx.stroke()

  // 2. Main running rail (dark outline -> main steel -> bright specular highlight)
  ctx.strokeStyle = pal.railDark; ctx.lineWidth = backOnly ? 5.5 : 8.5
  trace(0); ctx.stroke()
  ctx.strokeStyle = pal.rail; ctx.lineWidth = backOnly ? 3.5 : 5.2
  trace(0); ctx.stroke()
  ctx.strokeStyle = pal.railLight; ctx.lineWidth = backOnly ? 1 : 1.8
  trace(-1.5); ctx.stroke()

  // 3. Front-only special segment details (lift chain, launch chevrons, brake fins, fairground bulbs, shuttle bumpers)
  if (!backOnly) {
    let lastDec = -1e9
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]
      const x = p.x - camX, y = p.y
      const nx = -p.ty, ny = p.tx

      // Edinburgh fairground chasing bulbs along the entire track
      if (pal.lights && p.s - lastDec >= 34) {
        const chase = 0.5 + 0.5 * Math.sin(time * 5.2 - p.s * 0.04)
        const bx = x + nx * (spineOff + 1), by = y + ny * (spineOff + 1)
        drawBulb(ctx, bx, by, 2.1, Math.floor(p.s / 34) % 2 === 0 ? pal.lights.bulbA : pal.lights.bulbB, 0.36 * chase)
      }

      if (p.seg === "lift" && p.s - lastDec >= 18) {
        // Moving chain dogs climbing along the lift spine
        const phase = (time * 90) % 18
        const lx = x + p.tx * (phase - 9) + nx * 4
        const ly = y + p.ty * (phase - 9) + ny * 4
        ctx.fillStyle = "#fb923c"
        ctx.beginPath(); ctx.arc(lx, ly, 2.3, 0, TAU); ctx.fill()
      } else if (p.seg === "boost" && p.s - lastDec >= 26) {
        // Glowing magnetic launch accelerator fins
        const pulse = 0.45 + 0.55 * Math.sin(time * 9 - p.s * 0.08)
        drawBulb(ctx, x + nx * 4, y + ny * 4, 2.6, "#38bdf8", 0.5 * pulse)
      } else if (p.seg === "brake" && p.s - lastDec >= 20) {
        // Crimson hydraulic brake fins
        ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2.6
        ctx.beginPath()
        ctx.moveTo(x + nx * 2, y + ny * 2)
        ctx.lineTo(x + nx * 9, y + ny * 9)
        ctx.stroke()
      }
      if (p.s - lastDec >= 18) lastDec = p.s
    }

    // Open shuttle track end bumpers (red/gold spring stops at both ends)
    if (!track.closed) {
      for (const [endPt, dir] of [[pts[0], -1], [pts[pts.length - 1], 1]] as const) {
        ctx.save()
        ctx.translate(endPt.x - camX, endPt.y)
        ctx.rotate(Math.atan2(endPt.ty, endPt.tx))
        ctx.fillStyle = "#dc2626"
        roundRect(ctx, dir > 0 ? -2 : -10, -16, 12, 18, 3); ctx.fill()
        ctx.fillStyle = "#ffd166"
        ctx.fillRect(dir > 0 ? 1 : -7, -14, 4, 14)
        ctx.restore()
      }
    }
  }
  ctx.restore()
}

function drawCouplers(ctx: Ctx, camX: number, cars: readonly CoasterCarPose[], backOnly: boolean) {
  ctx.save()
  ctx.strokeStyle = "#2b3038"; ctx.lineWidth = 4; ctx.lineCap = "round"
  if (backOnly) ctx.globalAlpha = 0.65
  for (let i = 1; i < cars.length; i++) {
    const a = cars[i - 1], b = cars[i]
    if (a.inBack !== backOnly || b.inBack !== backOnly) continue
    ctx.beginPath()
    ctx.moveTo(a.x - camX, a.y)
    ctx.lineTo(b.x - camX, b.y)
    ctx.stroke()
  }
  ctx.restore()
}

function drawCar(
  ctx: Ctx,
  camX: number,
  car: CoasterCarPose,
  pal: CoasterPalette,
  style: CoasterStyle,
  pass: "back" | "front",
) {
  const x = car.x - camX
  const y = car.y
  const scale = car.inBack ? 0.9 : 1
  const isLead = car.carIndex === 0

  ctx.save()
  if (car.inBack) ctx.globalAlpha = 0.72
  ctx.translate(x, y)
  ctx.rotate(car.rot)
  ctx.scale(car.face * scale, scale)

  if (pass === "back") {
    // Wheel bogie clasping the rail (upper & upstop wheels)
    ctx.fillStyle = "#1f242c"
    for (const wx of [-12, 12]) {
      ctx.beginPath(); ctx.arc(wx, 1, 4.2, 0, TAU); ctx.fill()
      ctx.fillStyle = "#94a3b8"
      ctx.beginPath(); ctx.arc(wx, 1, 1.8, 0, TAU); ctx.fill()
      ctx.fillStyle = "#1f242c"
    }
    // Seat backrest & dark interior behind the rider
    ctx.fillStyle = pal.carDark
    roundRect(ctx, -20, -25, 11, 20, 4); ctx.fill()
    ctx.fillStyle = pal.carBody
    roundRect(ctx, -18, -23, 7, 16, 3); ctx.fill()
    // Inner floor bench at y = -10 (matches seatLift = 11)
    ctx.fillStyle = "#1e2229"
    roundRect(ctx, -18, -11, 36, 9, 3); ctx.fill()
  } else {
    // Outer sculpted car hull over the seated character's feet/lower body
    ctx.fillStyle = pal.carDark
    ctx.beginPath()
    ctx.moveTo(-21, -15)
    if (isLead && style === "steel") {
      // Sleek streamlined hypercoaster nose
      ctx.lineTo(14, -15)
      ctx.quadraticCurveTo(27, -14, 28, -3)
    } else if (isLead) {
      // Classic rounded coaster / mine front nose
      ctx.lineTo(18, -15)
      ctx.quadraticCurveTo(25, -14, 25, -3)
    } else {
      ctx.lineTo(20, -15)
      ctx.lineTo(20, -3)
    }
    ctx.lineTo(-19, -3)
    ctx.closePath(); ctx.fill()

    // Painted car body panel
    ctx.fillStyle = pal.carBody
    ctx.beginPath()
    ctx.moveTo(-19, -13.5)
    ctx.lineTo(isLead ? 19 : 18, -13.5)
    ctx.lineTo(isLead ? 23 : 18, -4.5)
    ctx.lineTo(-17.5, -4.5)
    ctx.closePath(); ctx.fill()

    // Signature racing stripe / gold trim
    ctx.fillStyle = pal.carStripe
    ctx.fillRect(-17, -10.5, isLead ? 36 : 33, 2.8)

    // Lead car headlamp (mine / edinburgh / wooden) or sleek visor (steel)
    if (isLead) {
      if (style === "steel") {
        ctx.fillStyle = "rgba(186, 230, 253, 0.85)"
        ctx.beginPath()
        ctx.moveTo(10, -15); ctx.lineTo(18, -15); ctx.lineTo(14, -22); ctx.closePath(); ctx.fill()
      } else {
        drawBulb(ctx, 23, -10, 2.5, "#fef08a", 0.45)
      }
    }

    // Over-the-lap safety restraint bar
    ctx.strokeStyle = "#262a31"; ctx.lineWidth = 3.8; ctx.lineCap = "round"
    ctx.beginPath(); ctx.moveTo(-6, -18); ctx.lineTo(11, -18); ctx.stroke()
    ctx.strokeStyle = pal.trim; ctx.lineWidth = 2
    ctx.beginPath(); ctx.moveTo(-5, -18); ctx.lineTo(10, -18); ctx.stroke()
  }

  ctx.restore()
}

/** Behind characters: 2.5D rear return track + rear cars, support pillars, station, front track, and front car backs. */
export function drawCoastersBack(ctx: Ctx, camX: number, view: ViewRect, time = performance.now() / 1000) {
  for (const rc of coastersSeen()) {
    if (!vis(rc, view)) continue
    const pal = COASTER_PALETTES[rc.box.params.style]
    const cars = coasterCarPoses(rc.track, rc.box.params, rc.run.s, rc.run.v)

    // 1. Rear 2.5D return track & any cars currently gliding behind the ride
    if (rc.track.closed) {
      drawTrackCurve(ctx, camX, rc.track, rc.box.params.style, pal, time, true)
      drawCouplers(ctx, camX, cars, true)
      for (const c of cars) if (c.inBack) drawCar(ctx, camX, c, pal, rc.box.params.style, "back")
      for (const c of cars) if (c.inBack) drawCar(ctx, camX, c, pal, rc.box.params.style, "front")
    }
    // 2. Support pillars/trestle + boarding station
    drawSupports(ctx, camX, rc.track, rc.box.params.style, pal, time)
    drawStation(ctx, camX, rc.track, rc.box.params.style, pal, time, rc.run.phase === "boarding" ? rc.run.timer : 0)
    // 3. Front track curve + special segments
    drawTrackCurve(ctx, camX, rc.track, rc.box.params.style, pal, time, false)
    // 4. Front-track car couplers & seats behind seated characters
    drawCouplers(ctx, camX, cars, false)
    for (const c of cars) if (!c.inBack) drawCar(ctx, camX, c, pal, rc.box.params.style, "back")
  }
}

/** In front of characters: front-track car outer hulls & safety lap bars over seated riders. */
export function drawCoastersFront(ctx: Ctx, camX: number, view: ViewRect) {
  for (const rc of coastersSeen()) {
    if (!vis(rc, view)) continue
    const pal = COASTER_PALETTES[rc.box.params.style]
    const cars = coasterCarPoses(rc.track, rc.box.params, rc.run.s, rc.run.v)
    for (const c of cars) if (!c.inBack) drawCar(ctx, camX, c, pal, rc.box.params.style, "front")
  }
}

export function coastersInFront(_camX: number, view: ViewRect) {
  return coastersSeen().some(rc => vis(rc, view))
}
