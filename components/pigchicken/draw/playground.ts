// Canvas rendering for the Parquinho elements (lib/pigchicken/playground.ts + playground-store.ts):
// Balanço (swing), Gangorra (seesaw), Escorregador (slide) and Trepa-trepa (monkeybars).
// Back pass draws frames/decks/chute beds behind characters; front pass draws near A-frame legs,
// near slide railings/trough wall, seesaw front pivot cap and minimalist Usar hints on active swings.
import { addUseTag } from "@/lib/pigchicken/use-tags"
import {
  PLAYGROUND_PALETTES, monkeyBarsGeometry, seesawGeometry, seesawPlank, slideGeometry,
  swingGeometry, swingSeatPose, type Box, type PlaygroundPalette,
} from "@/lib/pigchicken/playground"
import { monkeysSeen, seesawsSeen, slidesSeen, swingsSeen } from "@/lib/pigchicken/playground-store"
import { drawStarFlyersBack, drawStarFlyersFront, starFlyersInFront } from "./starflyer"
import { drawFerrisWheelsBack, drawFerrisWheelsFront, ferrisWheelsInFront } from "./ferriswheel"
import { drawCoastersBack, drawCoastersFront, coastersInFront } from "./rollercoaster"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { swingHints } from "../playground-play"
import { roundRect } from "./hud"

type Ctx = CanvasRenderingContext2D

const vis = (b: Box, view: ViewRect, pad = 260) =>
  b.x + b.w > view.x - pad && b.x < view.x + view.w + pad

function drawChain(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, color: string, shade: string) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy)
  if (len < 2) return
  const links = Math.max(4, Math.round(len / 10))
  ctx.save()
  ctx.lineCap = "round"
  ctx.strokeStyle = shade; ctx.lineWidth = 4
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
  ctx.strokeStyle = color; ctx.lineWidth = 2.4
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
  // Chain link notches
  ctx.strokeStyle = shade; ctx.lineWidth = 1.4
  for (let i = 1; i < links; i++) {
    const t = i / links
    const mx = x1 + dx * t, my = y1 + dy * t
    const nx = (-dy / len) * 2.2, ny = (dx / len) * 2.2
    ctx.beginPath(); ctx.moveTo(mx - nx, my - ny); ctx.lineTo(mx + nx, my + ny); ctx.stroke()
  }
  ctx.restore()
}

function drawTube(ctx: Ctx, x1: number, y1: number, x2: number, y2: number, w: number, main: string, dark: string, light: string) {
  ctx.save()
  ctx.lineCap = "round"
  ctx.strokeStyle = dark; ctx.lineWidth = w + 2
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
  ctx.strokeStyle = main; ctx.lineWidth = w
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke()
  ctx.strokeStyle = light; ctx.lineWidth = Math.max(1.5, w * 0.28)
  ctx.beginPath(); ctx.moveTo(x1, y1 - w * 0.16); ctx.lineTo(x2, y2 - w * 0.16); ctx.stroke()
  ctx.restore()
}

function drawSwingSeat(ctx: Ctx, px: number, barY: number, rope: number, seatHalf: number, angle: number, pal: PlaygroundPalette, backOnly: boolean) {
  const pose = swingSeatPose(px, barY, rope, seatHalf, angle)
  const sin = Math.sin(angle), cos = Math.cos(angle)
  const tx = Math.cos(-angle), ty = Math.sin(-angle)
  const hookOff = seatHalf * 0.72
  const lx = pose.cx - hookOff * tx, ly = pose.cy - hookOff * ty
  const rx = pose.cx + hookOff * tx, ry = pose.cy + hookOff * ty
  // Top pivot shackles
  if (backOnly) {
    drawChain(ctx, px - hookOff * 0.38, barY + 4, lx, ly, pal.metal, pal.metalDark)
    // Seat plank
    ctx.save()
    ctx.translate(pose.cx, pose.cy)
    ctx.rotate(pose.rot)
    ctx.fillStyle = pal.woodDark
    roundRect(ctx, -seatHalf, -2, seatHalf * 2, 11, 4); ctx.fill()
    ctx.fillStyle = pal.wood
    roundRect(ctx, -seatHalf, -4, seatHalf * 2, 8, 3); ctx.fill()
    ctx.fillStyle = "rgba(255,255,255,0.22)"
    ctx.fillRect(-seatHalf + 4, -3, seatHalf * 2 - 8, 2)
    // Metal brackets on the plank ends
    ctx.fillStyle = pal.metalDark
    ctx.fillRect(-hookOff - 3, -5, 6, 11)
    ctx.fillRect(hookOff - 3, -5, 6, 11)
    ctx.restore()
    // Pivot collar on the top beam
    ctx.fillStyle = pal.metalDark
    roundRect(ctx, px - 10, barY - 7, 20, 14, 4); ctx.fill()
    ctx.fillStyle = pal.metal
    ctx.beginPath(); ctx.arc(px, barY + 3, 3.5, 0, Math.PI * 2); ctx.fill()
  } else {
    // Near chain in front of the seated/standing character for natural depth
    drawChain(ctx, px + hookOff * 0.38, barY + 4, rx, ry, pal.metal, pal.metalDark)
    ctx.fillStyle = pal.metal
    ctx.beginPath(); ctx.arc(rx, ry, 3, 0, Math.PI * 2); ctx.fill()
    // Subtle glint on the top hinge when swinging fast
    if (Math.abs(sin) > 0.2 || cos < 0) {
      ctx.fillStyle = pal.accentLight
      ctx.beginPath(); ctx.arc(px, barY, 2.2, 0, Math.PI * 2); ctx.fill()
    }
  }
}

function drawSeesaw(ctx: Ctx, camX: number, b: Box, angle: number, pal: PlaygroundPalette, front: boolean) {
  const g = seesawGeometry(b)
  const px = g.px - camX, py = g.py
  const botY = b.y + b.h
  const p = seesawPlank(g, angle)

  if (!front) {
    // Ground rubber tire bumpers under both ends
    for (const dir of [-1, 1]) {
      const bx = px + dir * g.halfLen * 0.84
      ctx.fillStyle = "#242629"
      ctx.beginPath(); ctx.arc(bx, botY, g.bumperH, Math.PI, 0); ctx.closePath(); ctx.fill()
      ctx.fillStyle = "#3a3d42"
      ctx.beginPath(); ctx.arc(bx, botY, g.bumperH * 0.56, Math.PI, 0); ctx.closePath(); ctx.fill()
    }
    // Central A-frame pedestal behind the plank
    const baseW = Math.max(26, Math.min(44, g.fulcrumH * 0.55))
    drawTube(ctx, px - baseW, botY - 4, px - 5, py + 2, 9, pal.frame, pal.frameDark, pal.frameLight)
    drawTube(ctx, px + baseW, botY - 4, px + 5, py + 2, 9, pal.frame, pal.frameDark, pal.frameLight)
    // Foot plate
    ctx.fillStyle = pal.frameDark
    roundRect(ctx, px - baseW - 8, botY - 8, (baseW + 8) * 2, 8, 3); ctx.fill()
    // Pivoting plank
    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(angle)
    const hl = g.halfLen
    // Plank shadow/underside
    ctx.fillStyle = pal.woodDark
    roundRect(ctx, -hl, -3, hl * 2, 16, 5); ctx.fill()
    // Plank top deck
    ctx.fillStyle = pal.wood
    roundRect(ctx, -hl, -7, hl * 2, 13, 5); ctx.fill()
    // Painted seat pads near both ends
    ctx.fillStyle = pal.accent
    roundRect(ctx, -hl + 12, -8, 46, 7, 3); ctx.fill()
    roundRect(ctx, hl - 58, -8, 46, 7, 3); ctx.fill()
    ctx.fillStyle = pal.accentLight
    ctx.fillRect(-hl + 16, -7, 38, 2)
    ctx.fillRect(hl - 54, -7, 38, 2)
    // Rear handles (U-bars) near the seat pads
    for (const dir of [-1, 1]) {
      const hx = dir * (hl - 72)
      ctx.strokeStyle = pal.metalDark; ctx.lineWidth = 6; ctx.lineCap = "round"
      ctx.beginPath(); ctx.moveTo(hx, -6); ctx.lineTo(hx, -28); ctx.lineTo(hx + dir * 12, -28); ctx.stroke()
      ctx.strokeStyle = pal.metal; ctx.lineWidth = 3.5
      ctx.beginPath(); ctx.moveTo(hx, -6); ctx.lineTo(hx, -28); ctx.lineTo(hx + dir * 12, -28); ctx.stroke()
    }
    // Center collar
    ctx.fillStyle = pal.frameDark
    roundRect(ctx, -18, -9, 36, 20, 5); ctx.fill()
    ctx.restore()
  } else {
    // Front pivot cap + subtle end-cap rivet over the plank
    ctx.save()
    ctx.fillStyle = pal.metalDark
    ctx.beginPath(); ctx.arc(px, py + 2, 9, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = pal.metal
    ctx.beginPath(); ctx.arc(px, py + 2, 5.5, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = "rgba(255,255,255,0.45)"
    ctx.beginPath(); ctx.arc(px - 1.5, py + 0.5, 2, 0, Math.PI * 2); ctx.fill()
    // Tiny grip highlight at both tips
    ctx.fillStyle = pal.accentLight
    ctx.beginPath(); ctx.arc(p.ax - camX, p.ay, 2, 0, Math.PI * 2); ctx.fill()
    ctx.beginPath(); ctx.arc(p.bx - camX, p.by, 2, 0, Math.PI * 2); ctx.fill()
    ctx.restore()
  }
}

function drawSlide(ctx: Ctx, camX: number, b: Box, flip: boolean, pal: PlaygroundPalette, front: boolean) {
  const g = slideGeometry(b.w, b.h, flip)
  const ox = b.x - camX, oy = b.y
  const mx = (nx: number) => ox + (flip ? b.w * (1 - nx) : b.w * nx)
  const my = (ny: number) => oy + b.h * ny
  const botY = oy + b.h
  const dir = flip ? -1 : 1

  ctx.save()
  if (!front) {
    // Support posts under the top platform
    drawTube(ctx, mx(0.28), my(0.22), mx(0.28), botY - 4, 9, pal.frameDark, "#1b1d20", pal.frame)
    drawTube(ctx, mx(0.40), my(0.22), mx(0.40), botY - 4, 9, pal.frame, pal.frameDark, pal.frameLight)
    // Cross brace between posts
    drawTube(ctx, mx(0.28), my(0.62), mx(0.40), my(0.62), 6, pal.frameDark, "#1b1d20", pal.frame)
    // Rear handrail along the stairs + top safety rail
    drawTube(ctx, mx(0.05), my(0.82), mx(0.27), my(0.06), 6, pal.frameDark, "#1b1d20", pal.frame)
    drawTube(ctx, mx(0.27), my(0.06), mx(0.41), my(0.06), 6, pal.frameDark, "#1b1d20", pal.frame)
    drawTube(ctx, mx(0.41), my(0.06), mx(0.41), my(0.22), 6, pal.frameDark, "#1b1d20", pal.frame)

    // Stair stringer (rear + main)
    drawTube(ctx, mx(0.05), my(0.98), mx(0.27), my(0.21), 8, pal.frame, pal.frameDark, pal.frameLight)
    // Wooden/colored stair treads
    for (const st of g.steps) {
      ctx.fillStyle = pal.accentDark
      roundRect(ctx, ox + st.x1 - 4, oy + st.y - 1, (st.x2 - st.x1) + 8, 9, 3); ctx.fill()
      ctx.fillStyle = pal.accent
      roundRect(ctx, ox + st.x1 - 4, oy + st.y - 3, (st.x2 - st.x1) + 8, 6, 2.5); ctx.fill()
    }
    // Top platform deck
    const p1 = ox + g.platform[0][0], p2 = ox + g.platform[1][0], py = oy + g.platform[0][1]
    ctx.fillStyle = pal.frameDark
    roundRect(ctx, Math.min(p1, p2) - 4, py - 2, Math.abs(p2 - p1) + 8, 12, 4); ctx.fill()
    ctx.fillStyle = pal.accent
    roundRect(ctx, Math.min(p1, p2) - 2, py - 4, Math.abs(p2 - p1) + 4, 8, 3); ctx.fill()

    // Slide chute bed + underside support leg near exit
    const pts = g.chute
    const endPt = flip ? pts[0] : pts[pts.length - 1]
    drawTube(ctx, ox + endPt[0] - dir * 24, oy + endPt[1] + 4, ox + endPt[0] - dir * 24, botY - 3, 7, pal.frameDark, "#1b1d20", pal.frame)
    // Back lip of the trough (rises behind the sliding character)
    ctx.lineCap = "round"; ctx.lineJoin = "round"
    ctx.strokeStyle = pal.accentDark; ctx.lineWidth = 22
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(ox + x, oy + y - 6) : ctx.moveTo(ox + x, oy + y - 6)); ctx.stroke()
    ctx.strokeStyle = pal.accent; ctx.lineWidth = 17
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(ox + x, oy + y - 5) : ctx.moveTo(ox + x, oy + y - 5)); ctx.stroke()
    // Glossy metallic slide surface
    ctx.strokeStyle = pal.metal; ctx.lineWidth = 10
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(ox + x, oy + y) : ctx.moveTo(ox + x, oy + y)); ctx.stroke()
    ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 3
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(ox + x, oy + y - 2) : ctx.moveTo(ox + x, oy + y - 2)); ctx.stroke()
  } else {
    // Near trough wall (translucent/low rim so character slides visibly inside the chute)
    const pts = g.chute
    ctx.lineCap = "round"; ctx.lineJoin = "round"
    ctx.strokeStyle = pal.accentDark; ctx.lineWidth = 9
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(ox + x, oy + y + 5) : ctx.moveTo(ox + x, oy + y + 5)); ctx.stroke()
    ctx.strokeStyle = pal.accentLight; ctx.lineWidth = 3.5
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(ox + x, oy + y + 2) : ctx.moveTo(ox + x, oy + y + 2)); ctx.stroke()
    // Near stair handrail
    drawTube(ctx, mx(0.05), my(0.84), mx(0.27), my(0.08), 5.5, pal.frame, pal.frameDark, pal.frameLight)
    drawTube(ctx, mx(0.27), my(0.08), mx(0.41), my(0.08), 5.5, pal.frame, pal.frameDark, pal.frameLight)
  }
  ctx.restore()
}

function drawMonkeyBars(ctx: Ctx, camX: number, b: Box, style: "bridge" | "arch" | "pyramid", pal: PlaygroundPalette, jolt: number, phase: number) {
  const g = monkeyBarsGeometry(b.w, b.h, style)
  const ox = b.x - camX
  const dy = jolt > 0 ? Math.sin(phase) * jolt * 2.4 : 0
  const oy = b.y + dy

  ctx.save()
  // Footing pads anchored on ground (do not bounce)
  ctx.fillStyle = "#2b2e33"
  for (const pole of g.poles) {
    const [bx, by] = pole[pole.length - 1]
    roundRect(ctx, ox + bx - 7, b.y + by - 5, 14, 6, 2); ctx.fill()
  }
  // Vertical poles
  for (const pole of g.poles) {
    drawTube(ctx, ox + pole[0][0], oy + pole[0][1], ox + pole[1][0], b.y + pole[1][1] - 3, 9, pal.frame, pal.frameDark, pal.frameLight)
  }
  // Ladder rungs
  for (const rung of g.rungs) {
    drawTube(ctx, ox + rung[0][0], oy + rung[0][1], ox + rung[1][0], oy + rung[1][1], 6.5, pal.accent, pal.accentDark, pal.accentLight)
  }
  // Overhead & mid monkey-bar spans (two-sided rails)
  for (const wire of g.wires) {
    for (let i = 1; i < wire.length; i++) {
      const [ax, ay] = wire[i - 1], [bx, by] = wire[i]
      // Rear parallel rail slightly offset up-back for 3D ladder depth
      drawTube(ctx, ox + ax, oy + ay - 6, ox + bx, oy + by - 6, 5.5, pal.frameDark, "#1b1d20", pal.frame)
      // Main rail
      drawTube(ctx, ox + ax, oy + ay, ox + bx, oy + by, 8.5, pal.frame, pal.frameDark, pal.frameLight)
    }
  }
  // Cross-rungs / collars along the top span
  for (const [nx, ny] of g.topNodes) {
    ctx.strokeStyle = pal.accentDark; ctx.lineWidth = 6; ctx.lineCap = "round"
    ctx.beginPath(); ctx.moveTo(ox + nx, oy + ny - 7); ctx.lineTo(ox + nx, oy + ny + 1); ctx.stroke()
    ctx.strokeStyle = pal.accent; ctx.lineWidth = 3.5
    ctx.beginPath(); ctx.moveTo(ox + nx, oy + ny - 7); ctx.lineTo(ox + nx, oy + ny + 1); ctx.stroke()
  }
  ctx.restore()
}

/** Behind the characters: frames, rear legs/chains, seesaw plank, slide bed, and Trepa-trepa. */
export function drawPlaygroundBack(ctx: Ctx, camX: number, view: ViewRect) {
  drawCoastersBack(ctx, camX, view)
  drawFerrisWheelsBack(ctx, camX, view)
  drawStarFlyersBack(ctx, camX, view)
  for (const m of monkeysSeen()) {
    if (!vis(m.box, view, 80)) continue
    drawMonkeyBars(ctx, camX, m.box, m.box.params.style, PLAYGROUND_PALETTES[m.box.params.color], m.jolt, m.phase)
  }
  for (const sl of slidesSeen()) {
    if (!vis(sl, view, 80)) continue
    drawSlide(ctx, camX, sl, sl.params.flip, PLAYGROUND_PALETTES[sl.params.color], false)
  }
  for (const ss of seesawsSeen()) {
    if (!vis(ss.box, view, 80)) continue
    drawSeesaw(ctx, camX, ss.box, ss.angle, PLAYGROUND_PALETTES[ss.box.params.color], false)
  }
  for (const sw of swingsSeen()) {
    if (!vis(sw.box, view)) continue
    const pal = PLAYGROUND_PALETTES[sw.box.params.color]
    const g = swingGeometry(sw.box, sw.box.params.count)
    const botY = sw.box.y + sw.box.h
    // Rear A-frame legs (splayed slightly inward for 3D depth)
    drawTube(ctx, g.barL - camX, g.barY, sw.box.x + 26 - camX, botY - 4, 8, pal.frameDark, "#1b1d20", pal.frame)
    drawTube(ctx, g.barR - camX, g.barY, sw.box.x + sw.box.w - 26 - camX, botY - 4, 8, pal.frameDark, "#1b1d20", pal.frame)
    // Side horizontal tie braces
    const midY = g.barY + (botY - g.barY) * 0.56
    drawTube(ctx, sw.box.x + 14 - camX, midY, sw.box.x + 34 - camX, midY, 5.5, pal.frameDark, "#1b1d20", pal.frame)
    drawTube(ctx, sw.box.x + sw.box.w - 34 - camX, midY, sw.box.x + sw.box.w - 14 - camX, midY, 5.5, pal.frameDark, "#1b1d20", pal.frame)
    // Top horizontal beam
    drawTube(ctx, g.barL - 10 - camX, g.barY, g.barR + 10 - camX, g.barY, 12, pal.frame, pal.frameDark, pal.frameLight)
    // Rear chains + seats
    sw.seats.forEach((seat, idx) => {
      drawSwingSeat(ctx, g.pivots[idx] - camX, g.barY, g.rope, g.seatHalf, seat.angle, pal, true)
    })
  }
}

/** In front of the characters: near A-frame legs, near chains, near slide rim, seesaw pivot cap, and Usar key badge. */
export function drawPlaygroundFront(ctx: Ctx, camX: number, view: ViewRect) {
  drawCoastersFront(ctx, camX, view)
  drawFerrisWheelsFront(ctx, camX, view)
  drawStarFlyersFront(ctx, camX, view)
  for (const sl of slidesSeen()) {
    if (!vis(sl, view, 80)) continue
    drawSlide(ctx, camX, sl, sl.params.flip, PLAYGROUND_PALETTES[sl.params.color], true)
  }
  for (const ss of seesawsSeen()) {
    if (!vis(ss.box, view, 80)) continue
    drawSeesaw(ctx, camX, ss.box, ss.angle, PLAYGROUND_PALETTES[ss.box.params.color], true)
  }
  for (const sw of swingsSeen()) {
    if (!vis(sw.box, view)) continue
    const pal = PLAYGROUND_PALETTES[sw.box.params.color]
    const g = swingGeometry(sw.box, sw.box.params.count)
    const botY = sw.box.y + sw.box.h
    // Near chains in front of characters
    sw.seats.forEach((seat, idx) => {
      drawSwingSeat(ctx, g.pivots[idx] - camX, g.barY, g.rope, g.seatHalf, seat.angle, pal, false)
    })
    // Front A-frame legs
    drawTube(ctx, g.barL - camX, g.barY, sw.box.x + 8 - camX, botY - 4, 10, pal.frame, pal.frameDark, pal.frameLight)
    drawTube(ctx, g.barR - camX, g.barY, sw.box.x + sw.box.w - 8 - camX, botY - 4, 10, pal.frame, pal.frameDark, pal.frameLight)
    // Corner joint caps
    for (const cx of [g.barL - camX, g.barR - camX]) {
      ctx.fillStyle = pal.accentDark; ctx.beginPath(); ctx.arc(cx, g.barY, 8.5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = pal.accent; ctx.beginPath(); ctx.arc(cx, g.barY, 6, 0, Math.PI * 2); ctx.fill()
    }
    // Ground anchors
    ctx.fillStyle = "#2b2e33"
    roundRect(ctx, sw.box.x + 1 - camX, botY - 6, 15, 6, 2); ctx.fill()
    roundRect(ctx, sw.box.x + sw.box.w - 16 - camX, botY - 6, 15, 6, 2); ctx.fill()
  }

  // Minimalist key pill for active swing seats (just the Use key, no redundant text)
  if (swingHints.size) {
    ctx.save()
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.font = "bold 12px ui-monospace, monospace"
    for (const h of swingHints.values()) {
      if (h.leave || !h.key) continue
      const x = h.x - camX, y = h.y
      const tw = Math.max(20, ctx.measureText(h.key).width + 12)
      ctx.fillStyle = "rgba(12, 16, 14, 0.78)"
      roundRect(ctx, x - tw / 2, y - 11, tw, 22, 6); ctx.fill()
      ctx.strokeStyle = "rgba(255, 211, 74, 0.85)"; ctx.lineWidth = 1.5
      roundRect(ctx, x - tw / 2, y - 11, tw, 22, 6); ctx.stroke()
      ctx.fillStyle = "#ffd34a"
      ctx.fillText(h.key, x, y + 0.5)
      addUseTag(h.by, h.x, y, tw, 22)
    }
    ctx.restore()
  }
}

export function playgroundInFront(camX: number, view: ViewRect) {
  return coastersInFront(camX, view) ||
    ferrisWheelsInFront(camX, view) ||
    starFlyersInFront(camX, view) ||
    swingsSeen().some(s => vis(s.box, view)) ||
    seesawsSeen().some(s => vis(s.box, view, 80)) ||
    slidesSeen().some(s => vis(s, view, 80))
}
