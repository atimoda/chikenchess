// The Trator com caçamba in the world (lib/pigchicken/tractor.ts): a yellow tractor pulling a green open-top trailer
// with slatted walls. Behind the characters: the trailer's far wall and the cab's inside (the riders and the driver
// stand in front of them). In front of the characters: the trailer's near wall (its slats let the riders show through),
// the wheels, the cab's frame and glass, the hood, the exhaust and its smoke, and what Usar does there.
// Drawn in the element's own box facing right; `flip` mirrors it. Running, the body shakes a little over its wheels.
import { addTextTag } from "@/lib/pigchicken/use-tags"
import { CAB, EXHAUST, HOOD, TRACTOR_BOX, TRAILER, WHEELS, smokeRate, tractorShake, tractorX } from "@/lib/pigchicken/tractor"
import { tractorsSeen, type TractorSeen } from "@/lib/pigchicken/tractor-store"
import { t as tr } from "@/lib/i18n"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { tractorHints } from "../tractor-play"
import { roundRect } from "./hud"

type Ctx = CanvasRenderingContext2D

const YELLOW = "#f6c21c", YELLOW_LIGHT = "#ffe066", YELLOW_DARK = "#c9950c"
const GREEN = "#2f9e3c", GREEN_LIGHT = "#55c463", GREEN_DARK = "#1c6e27", GREEN_DEEP = "#123f19"
const TIRE = "#1d1d1f", TIRE_LUG = "#323236", HUB = "#d9dbde", HUB_DARK = "#8b8f95"
const GOLD = "#ffd34a"

const visible = (t: TractorSeen, camX: number, view: ViewRect) => {
  const l = t.box.x + t.off
  return l + t.box.w > view.x - 60 && l < view.x + view.w + 60
}
// into the tractor's own box (facing right), at its place in the run, with the body's shake if `body`
function into(ctx: Ctx, t: TractorSeen, camX: number, dy = 0) {
  ctx.translate(t.box.x + t.off - camX, t.box.y + dy)
  if (t.box.params.flip) { ctx.translate(TRACTOR_BOX.w, 0); ctx.scale(-1, 1) }
}
const moving = (t: TractorSeen) => Math.abs(t.vx) > 5

/** behind the characters: the trailer's far wall and floor, the cab's dark inside and its seat */
export function drawTractorsBack(ctx: Ctx, camX: number, view: ViewRect, time = performance.now() / 1000) {
  for (const t of tractorsSeen()) if (visible(t, camX, view)) drawTractorBack(ctx, t, camX, time)
}
/** one tractor's far side (the cutscenes draw theirs with it) */
export function drawTractorBack(ctx: Ctx, t: TractorSeen, camX: number, time: number) {
  ctx.save()
  into(ctx, t, camX, tractorShake(t.mode, time, moving(t)))
  const T = TRAILER
  // far wall: the inside of the box, darker, with its slats
  ctx.fillStyle = GREEN_DEEP
  ctx.fillRect(T.l + 4, T.top + 6, T.r - T.l - 8, T.floor - T.top)
  ctx.fillStyle = GREEN_DARK
  for (let y = T.top + 16; y < T.floor - 8; y += 22) ctx.fillRect(T.l + 6, y, T.r - T.l - 12, 11)
  // the cab's inside and the seat's back
  ctx.fillStyle = "#2a2d31"
  ctx.fillRect(CAB.l + 6, CAB.roof + 10, CAB.r - CAB.l - 12, CAB.floor - CAB.roof - 6)
  ctx.fillStyle = "#151617"
  roundRect(ctx, CAB.l + 18, CAB.floor - 78, 22, 80, 6); ctx.fill()
  ctx.restore()
}

// the smoke from the exhausts (world): where, how fast, how big, how old (s)
const puffs: { x: number; y: number; vx: number; vy: number; r: number; t: number; life: number }[] = []
const owed = new Map<string, number>()
let lastT = 0

function wheel(ctx: Ctx, x: number, y: number, r: number, turn: number) {
  ctx.save()
  ctx.translate(x, y); ctx.rotate(turn)
  // the tread's lugs, then the tire and the rim
  ctx.fillStyle = TIRE_LUG
  const lugs = Math.max(10, Math.round(r / 4))
  for (let i = 0; i < lugs; i++) { ctx.rotate((Math.PI * 2) / lugs); ctx.fillRect(-r * 0.12, -r - 2, r * 0.24, 7) }
  ctx.fillStyle = TIRE; ctx.beginPath(); ctx.arc(0, 0, r - 2, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = HUB_DARK; ctx.beginPath(); ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = HUB; ctx.beginPath(); ctx.arc(0, 0, r * 0.48, 0, Math.PI * 2); ctx.fill()
  // the rim's holes turn with the wheel
  ctx.fillStyle = HUB_DARK
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, r * 0.07, 0, Math.PI * 2); ctx.fill() }
  ctx.fillStyle = "#5c6066"; ctx.beginPath(); ctx.arc(0, 0, r * 0.13, 0, Math.PI * 2); ctx.fill()
  ctx.restore()
}

function trailerFront(ctx: Ctx) {
  const T = TRAILER
  // the chassis under the box and the drawbar to the tractor
  ctx.fillStyle = "#2b2b2e"
  ctx.fillRect(T.l + 30, T.under - 2, T.r - T.l - 60, 12)
  ctx.beginPath(); ctx.moveTo(T.r - 4, T.under - 8); ctx.lineTo(CAB.l + 12, 206); ctx.lineTo(CAB.l + 12, 216); ctx.lineTo(T.r - 4, T.under + 6); ctx.closePath(); ctx.fill()
  // the fenders over the wheels
  ctx.fillStyle = GREEN_DARK
  roundRect(ctx, WHEELS.trailer[0] - 56, T.under - 4, WHEELS.trailer[1] - WHEELS.trailer[0] + 112, 12, 5); ctx.fill()
  // the near wall: the solid bottom, the posts and the slats (the riders show between them)
  ctx.fillStyle = GREEN
  ctx.fillRect(T.l, T.floor - 26, T.r - T.l, T.under - T.floor + 26)
  ctx.fillStyle = GREEN_DARK
  ctx.fillRect(T.l, T.under - 6, T.r - T.l, 6)
  const posts = [T.l, T.l + 108, T.l + 216, T.l + 324, T.r - 14]
  for (const y of [T.top + 24]) {
    ctx.fillStyle = GREEN; ctx.fillRect(T.l, y, T.r - T.l, 12)
    ctx.fillStyle = GREEN_LIGHT; ctx.fillRect(T.l, y, T.r - T.l, 3)
  }
  // the top rail
  ctx.fillStyle = GREEN; roundRect(ctx, T.l - 2, T.top, T.r - T.l + 4, 14, 4); ctx.fill()
  ctx.fillStyle = GREEN_LIGHT; ctx.fillRect(T.l + 2, T.top + 2, T.r - T.l - 4, 3)
  for (const x of posts) {
    ctx.fillStyle = GREEN_DARK; ctx.fillRect(x, T.top + 4, 14, T.under - T.top - 4)
    ctx.fillStyle = GREEN; ctx.fillRect(x + 2, T.top + 4, 9, T.under - T.top - 8)
  }
  // bolts along the bottom
  ctx.fillStyle = GREEN_LIGHT
  for (let x = T.l + 30; x < T.r - 20; x += 54) { ctx.beginPath(); ctx.arc(x, T.floor - 13, 2.5, 0, Math.PI * 2); ctx.fill() }
}

function tractorBody(ctx: Ctx, t: TractorSeen) {
  // chassis and the yellow body under the cab, round the rear wheel
  ctx.fillStyle = "#2b2b2e"
  ctx.fillRect(CAB.l + 10, 200, HOOD.r - CAB.l - 20, 26)
  ctx.fillStyle = YELLOW
  roundRect(ctx, CAB.l - 4, 150, CAB.r - CAB.l + 12, 52, 8); ctx.fill()
  // the hood: a long rounded box with a grille at the front, a headlight and vents on the side
  ctx.fillStyle = YELLOW
  roundRect(ctx, HOOD.l, HOOD.top, HOOD.r - HOOD.l, HOOD.bottom - HOOD.top, 18); ctx.fill()
  ctx.fillStyle = YELLOW_LIGHT; roundRect(ctx, HOOD.l + 10, HOOD.top + 5, HOOD.r - HOOD.l - 34, 7, 3); ctx.fill()
  ctx.fillStyle = YELLOW_DARK; ctx.fillRect(HOOD.l + 8, HOOD.bottom - 14, HOOD.r - HOOD.l - 16, 8)
  ctx.fillStyle = "#2b2b2e"; roundRect(ctx, HOOD.r - 22, HOOD.top + 18, 18, 52, 6); ctx.fill()
  ctx.strokeStyle = "#55585e"; ctx.lineWidth = 2
  for (let y = HOOD.top + 26; y < HOOD.top + 66; y += 8) { ctx.beginPath(); ctx.moveTo(HOOD.r - 19, y); ctx.lineTo(HOOD.r - 7, y); ctx.stroke() }
  ctx.fillStyle = "#fff6c4"; ctx.beginPath(); ctx.arc(HOOD.r - 30, HOOD.top + 20, 8, 0, Math.PI * 2); ctx.fill()
  ctx.strokeStyle = YELLOW_DARK; ctx.lineWidth = 2; ctx.stroke()
  ctx.fillStyle = "#1f2023"
  for (let i = 0; i < 4; i++) { roundRect(ctx, HOOD.l + 70 + i * 18, HOOD.top + 28, 8, 34, 3); ctx.fill() }
  // the exhaust pipe on the hood, and its cap
  ctx.fillStyle = "#3a3c40"; ctx.fillRect(EXHAUST.x - 5, EXHAUST.top, 10, HOOD.top - EXHAUST.top + 2)
  ctx.fillStyle = "#24262a"; ctx.fillRect(EXHAUST.x - 7, EXHAUST.top - 4, 14, 7)
  // the cab: glass (the driver shows through), pillars, the lower panel and the roof
  ctx.fillStyle = "rgba(190,225,255,0.16)"
  ctx.fillRect(CAB.l + 10, CAB.roof + 12, CAB.r - CAB.l - 20, 150 - CAB.roof - 12)
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 3
  ctx.beginPath(); ctx.moveTo(CAB.r - 40, CAB.roof + 22); ctx.lineTo(CAB.r - 62, CAB.roof + 58); ctx.stroke()
  ctx.fillStyle = YELLOW
  ctx.fillRect(CAB.l, CAB.roof + 8, 12, 150 - CAB.roof - 6)
  ctx.fillRect(CAB.r - 12, CAB.roof + 8, 12, 150 - CAB.roof - 6)
  ctx.fillStyle = YELLOW_DARK; ctx.fillRect(CAB.r - 4, CAB.roof + 8, 4, 150 - CAB.roof - 6)
  roundRect(ctx, CAB.roofL, CAB.roof, CAB.roofR - CAB.roofL, 14, 5); ctx.fillStyle = YELLOW; ctx.fill()
  ctx.fillStyle = YELLOW_LIGHT; ctx.fillRect(CAB.roofL + 4, CAB.roof + 2, CAB.roofR - CAB.roofL - 8, 3)
  // the steering wheel at the driver's hands
  ctx.strokeStyle = "#1b1c1e"; ctx.lineWidth = 5
  ctx.beginPath(); ctx.moveTo(CAB.r - 14, 150); ctx.lineTo(CAB.r - 40, 116); ctx.stroke()
  ctx.beginPath(); ctx.ellipse(CAB.r - 42, 113, 5, 16, 0.5, 0, Math.PI * 2); ctx.stroke()
  // the rear fender over the big wheel
  ctx.fillStyle = YELLOW
  ctx.beginPath(); ctx.arc(WHEELS.rear, 224, WHEELS.rearR + 12, Math.PI * 1.02, Math.PI * 1.98); ctx.lineTo(WHEELS.rear + WHEELS.rearR + 12, 232); ctx.lineTo(WHEELS.rear + WHEELS.rearR, 232)
  ctx.arc(WHEELS.rear, 224, WHEELS.rearR + 2, Math.PI * 1.98, Math.PI * 1.02, true); ctx.closePath(); ctx.fill()
  // Desligado: the headlight is dark
  if (t.mode === "off") { ctx.fillStyle = "rgba(40,40,40,0.55)"; ctx.beginPath(); ctx.arc(HOOD.r - 30, HOOD.top + 20, 8, 0, Math.PI * 2); ctx.fill() }
}

/** one tractor's near side, with no smoke nor hint: the trailer's wall, the wheels and the tractor. `turned`: how far its
 * wheels have rolled (default: as far as it went from its place) */
export function drawTractorFront(ctx: Ctx, t: TractorSeen, camX: number, time: number, turned = t.off) {
  // the wheels roll with the way it went (mirrored, the same turn reads the right way)
  const roll = (r: number) => (t.box.params.flip ? -turned : turned) / r
  ctx.save()
  into(ctx, t, camX)
  for (const x of WHEELS.trailer) wheel(ctx, x, TRACTOR_BOX.h - WHEELS.trailerR, WHEELS.trailerR, roll(WHEELS.trailerR))
  ctx.restore()
  ctx.save()
  into(ctx, t, camX, tractorShake(t.mode, time, moving(t)))
  trailerFront(ctx)
  tractorBody(ctx, t)
  ctx.restore()
  ctx.save()
  into(ctx, t, camX)
  wheel(ctx, WHEELS.rear, TRACTOR_BOX.h - WHEELS.rearR, WHEELS.rearR, roll(WHEELS.rearR))
  wheel(ctx, WHEELS.front, TRACTOR_BOX.h - WHEELS.frontR, WHEELS.frontR, roll(WHEELS.frontR))
  ctx.restore()
}

/** in front of the characters: the trailer's near wall, the wheels, the tractor and its smoke, and the hints */
export function drawTractorsFront(ctx: Ctx, camX: number, view: ViewRect, time = performance.now() / 1000) {
  const dt = Math.max(0, Math.min(0.1, time - lastT)); lastT = time
  const list = tractorsSeen()
  for (const t of list) {
    // smoke: a few puffs while on, more as it goes (from where the exhaust is, shaking with the body)
    const shake = tractorShake(t.mode, time, moving(t))
    const rate = smokeRate(t.mode, t.vx), owe = (owed.get(t.box.id) ?? 0) + rate * dt
    let n = Math.floor(owe)
    owed.set(t.box.id, owe - n)
    const dir = t.box.params.flip ? -1 : 1
    while (n-- > 0 && puffs.length < 120) puffs.push({
      x: tractorX(t.box, t.box.params.flip, EXHAUST.x, t.off) + (Math.random() - 0.5) * 4, y: t.box.y + EXHAUST.top - 6 + shake,
      vx: -t.vx * 0.35 - dir * (6 + Math.random() * 14), vy: -(45 + Math.random() * 35), r: 6 + Math.random() * 4, t: 0, life: 1.4 + Math.random() * 0.8,
    })
    if (!visible(t, camX, view)) continue
    drawTractorFront(ctx, t, camX, time)
  }
  for (let i = puffs.length - 1; i >= 0; i--) {
    const p = puffs[i]
    if ((p.t += dt) >= p.life) { puffs.splice(i, 1); continue }
    p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 0.8; p.r += dt * 16
    if (p.x < view.x - 80 || p.x > view.x + view.w + 80) continue
    const k = p.t / p.life
    ctx.globalAlpha = 0.5 * (1 - k) * Math.min(1, p.t * 8)
    ctx.fillStyle = k < 0.15 ? "#6f6f73" : "#a9abae"
    ctx.beginPath(); ctx.arc(p.x - camX, p.y, p.r, 0, Math.PI * 2); ctx.fill()
  }
  ctx.globalAlpha = 1
  // over the cab: what Usar does there (get in and drive, get out)
  ctx.textAlign = "center"
  for (const t of list) {
    const hint = tractorHints.get(t.box.id)
    if (!hint || !visible(t, camX, view)) continue
    const x = tractorX(t.box, t.box.params.flip, (CAB.roofL + CAB.roofR) / 2, t.off) - camX, y = t.box.y + CAB.roof - 16
    const text = `${hint.key ? `${hint.key} - ` : ""}${hint.leave ? tr("Sair do trator") : tr("Dirigir")}`
    ctx.font = "bold 12px ui-monospace, monospace"
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(0,0,0,0.7)"; ctx.strokeText(text, x, y)
    ctx.fillStyle = GOLD; ctx.fillText(text, x, y)
    addTextTag(ctx, hint.by, text, x + camX, y)
  }
}

/** whether the canvas over the characters has a tractor (or its smoke) to show this frame */
export function tractorsInFront(camX: number, view: ViewRect) {
  return puffs.length > 0 || tractorsSeen().some(t => visible(t, camX, view))
}
