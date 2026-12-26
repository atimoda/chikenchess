// The "Hit-boxes" layer (debug, the header's layers menu): what the game tests hits against, in screen units.
// Yellow: each player's blow sector while it lasts (centre, aim, arc and reach of inSector; the 20 px core always
// counts). Red: the targets' boxes (aliens, zombies, dummies, the undead, the temple's buttons). Cyan: each player's
// box (what explosions and incoming notes hit). Pink circles: the heads (a shot there is a headshot). Thin rings: shots and notes in flight with their radius.
// Green: each item on the floor (the circle the Golpe and the Bicada touch) and, dashed, each player's reach at her
// feet for items (what is offered to Pegar). Orange: the Bicada's cone from the neck while the beak is out.
// Magenta (dashed): Parquinho boarding/activation hit-boxes (Star Flyer chairs, Ferris wheel cabins and upright swing seats).
import { PICKUP_HIT_R, pickupBox, type Combat } from "@/lib/pigchicken/combat"
import { targetHead, type Head } from "@/lib/pigchicken/headshot"
import { FERRIS_BOARD_R, ferrisCabinPose, ferrisGeometry } from "@/lib/pigchicken/ferriswheel"
import { COASTER_BOARD_R, coasterCarPoses } from "@/lib/pigchicken/rollercoaster"
import { swingGeometry, swingSeatPose } from "@/lib/pigchicken/playground"
import { coastersSeen, ferrisWheelsSeen, starFlyersSeen, swingsSeen } from "@/lib/pigchicken/playground-store"
import { STARFLYER_BOARD_R, starFlyerChairPose, starFlyerGeometry } from "@/lib/pigchicken/starflyer"

export type HitboxPlayer = { id: string; shoulder: { x: number; y: number }; neck: { x: number; y: number }; feet: { x: number; y: number }; scale: number; angle?: number; box: { l: number; r: number; t: number; b: number }; head?: Head | null }

export function drawHitboxes(ctx: CanvasRenderingContext2D, combat: Combat, camX: number, camY: number, players: HitboxPlayer[]) {
  ctx.save()
  ctx.lineWidth = 1.5
  // the targets: centred on x, standing on y
  ctx.strokeStyle = "#ff4d4d"; ctx.fillStyle = "rgba(255,77,77,0.08)"
  for (const t of combat.targets) {
    if (t.deadT > 0) continue
    const x = t.x - t.w / 2 - camX, y = t.y - t.h + camY
    ctx.fillRect(x, y, t.w, t.h); ctx.strokeRect(x, y, t.w, t.h)
  }
  // the players' boxes
  ctx.strokeStyle = "#4cc9f0"; ctx.setLineDash([5, 4])
  for (const p of players) ctx.strokeRect(p.box.l, p.box.t, p.box.r - p.box.l, p.box.b - p.box.t)
  ctx.setLineDash([])
  // the heads
  ctx.strokeStyle = "#ff7ac6"; ctx.fillStyle = "rgba(255,122,198,0.15)"
  const ring = (x: number, y: number, r: number) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke() }
  for (const t of combat.targets) { const h = t.deadT > 0 ? null : targetHead(t); if (h) ring(h.x - camX, h.y + camY, h.r) }
  for (const p of players) if (p.head) ring(p.head.x, p.head.y, p.head.r)
  // the items on the floor and the players' reach for them
  ctx.strokeStyle = "#7ae582"; ctx.fillStyle = "rgba(122,229,130,0.12)"
  for (const p of combat.pickups) {
    ctx.beginPath(); ctx.arc(p.x - camX, p.y - PICKUP_HIT_R + camY, PICKUP_HIT_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
  }
  ctx.strokeStyle = "rgba(122,229,130,0.7)"; ctx.setLineDash([3, 4])
  for (const p of players) {
    const r = pickupBox(p.feet.x, p.feet.y, p.scale, p.angle)
    ctx.strokeRect(r.l, r.t, r.r - r.l, r.b - r.t)
  }
  ctx.setLineDash([])
  // Parquinho activation hit-boxes (boarding reach for Star Flyer double chairs & upright swing seats)
  ctx.lineWidth = 1.5
  for (const sf of starFlyersSeen()) {
    const g = starFlyerGeometry(sf.box, sf.box.params.chainLength)
    const pairs = sf.box.params.pairs
    for (let pairIdx = 0; pairIdx < pairs; pairIdx++) {
      const hasFree = !sf.run.riders[pairIdx * 2] || !sf.run.riders[pairIdx * 2 + 1]
      const pose = starFlyerChairPose(g, pairs, pairIdx, sf.run.height, sf.run.spin, sf.run.omega, sf.run.flare)
      const cx = pose.chairX - camX, cy = pose.chairY + camY
      ctx.strokeStyle = hasFree ? "#e066ff" : "rgba(224,102,255,0.35)"
      ctx.fillStyle = hasFree ? "rgba(224,102,255,0.08)" : "rgba(224,102,255,0.02)"
      ctx.setLineDash([4, 4])
      ctx.beginPath(); ctx.arc(cx, cy, STARFLYER_BOARD_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = hasFree ? "#e066ff" : "rgba(224,102,255,0.4)"
      for (const slot of pose.slots) {
        ctx.beginPath(); ctx.arc(slot.x - camX, slot.y + camY, 2.5, 0, Math.PI * 2); ctx.fill()
      }
    }
  }
  for (const rc of coastersSeen()) {
    const cars = coasterCarPoses(rc.track, rc.box.params, rc.run.s, rc.run.v)
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i]
      if (car.inBack) continue
      const hasFree = !rc.run.riders[i]
      const cx = car.x - camX, cy = car.y + camY
      ctx.strokeStyle = hasFree ? "#e066ff" : "rgba(224,102,255,0.35)"
      ctx.fillStyle = hasFree ? "rgba(224,102,255,0.08)" : "rgba(224,102,255,0.02)"
      ctx.setLineDash([4, 4])
      ctx.beginPath(); ctx.arc(cx, cy, COASTER_BOARD_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = hasFree ? "#e066ff" : "rgba(224,102,255,0.4)"
      ctx.beginPath(); ctx.arc(car.seatX - camX, car.seatY + camY, 2.5, 0, Math.PI * 2); ctx.fill()
    }
  }
  for (const fw of ferrisWheelsSeen()) {
    const g = ferrisGeometry(fw.box)
    const cabins = fw.box.params.cabins
    for (let cabinIdx = 0; cabinIdx < cabins; cabinIdx++) {
      const hasFree = !fw.run.riders[cabinIdx * 2] || !fw.run.riders[cabinIdx * 2 + 1]
      const pose = ferrisCabinPose(g, cabins, cabinIdx, fw.run.spin, fw.run.omega, fw.run.rock[cabinIdx] ?? 0, fw.run.rockVel[cabinIdx] ?? 0)
      const cx = pose.cabinX - camX, cy = pose.cabinY + camY
      ctx.strokeStyle = hasFree ? "#e066ff" : "rgba(224,102,255,0.35)"
      ctx.fillStyle = hasFree ? "rgba(224,102,255,0.08)" : "rgba(224,102,255,0.02)"
      ctx.setLineDash([4, 4])
      ctx.beginPath(); ctx.arc(cx, cy, FERRIS_BOARD_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = hasFree ? "#e066ff" : "rgba(224,102,255,0.4)"
      for (const slot of pose.slots) {
        ctx.beginPath(); ctx.arc(slot.x - camX, slot.y + camY, 2.5, 0, Math.PI * 2); ctx.fill()
      }
    }
  }
  for (const rc of coastersSeen()) {
    const cars = coasterCarPoses(rc.track, rc.box.params, rc.run.s, rc.run.v)
    for (let i = 0; i < cars.length; i++) {
      const car = cars[i]
      if (car.inBack) continue
      const hasFree = !rc.run.riders[i]
      const cx = car.x - camX, cy = car.y + camY
      ctx.strokeStyle = hasFree ? "#e066ff" : "rgba(224,102,255,0.35)"
      ctx.fillStyle = hasFree ? "rgba(224,102,255,0.08)" : "rgba(224,102,255,0.02)"
      ctx.setLineDash([4, 4])
      ctx.beginPath(); ctx.arc(cx, cy, COASTER_BOARD_R, 0, Math.PI * 2); ctx.fill(); ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = hasFree ? "#e066ff" : "rgba(224,102,255,0.4)"
      ctx.beginPath(); ctx.arc(car.seatX - camX, car.seatY + camY, 2.5, 0, Math.PI * 2); ctx.fill()
    }
  }
  for (const sw of swingsSeen()) {
    const g = swingGeometry(sw.box, sw.box.params.count)
    sw.seats.forEach((seat, idx) => {
      const pose = swingSeatPose(g.pivots[idx], g.barY, g.rope, g.seatHalf, seat.angle, seat.omega)
      if (!pose.upright) return
      const hasFree = !seat.rider
      const halfX = g.seatHalf + 26
      ctx.strokeStyle = hasFree ? "#e066ff" : "rgba(224,102,255,0.35)"
      ctx.fillStyle = hasFree ? "rgba(224,102,255,0.08)" : "rgba(224,102,255,0.02)"
      ctx.setLineDash([4, 4])
      ctx.fillRect(pose.cx - halfX - camX, pose.cy - 42 + camY, halfX * 2, 96)
      ctx.strokeRect(pose.cx - halfX - camX, pose.cy - 42 + camY, halfX * 2, 96)
      ctx.setLineDash([])
    })
  }
  // shots and notes in flight
  ctx.strokeStyle = "rgba(255,255,255,0.7)"; ctx.lineWidth = 1
  for (const b of combat.bullets) { ctx.beginPath(); ctx.arc(b.x - camX, b.y + camY, Math.max(2, b.size), 0, Math.PI * 2); ctx.stroke() }
  for (const n of combat.noteShots) { ctx.beginPath(); ctx.arc(n.x - camX, n.y + camY, Math.max(2, n.size), 0, Math.PI * 2); ctx.stroke() }
  // the blows
  ctx.lineWidth = 2
  for (const p of players) {
    combat.use(p.id)
    const pk = combat.peckZone
    if (pk) {
      const { x, y } = p.neck
      ctx.strokeStyle = pk.hit ? "#ff9f43" : "rgba(255,159,67,0.6)"
      ctx.fillStyle = pk.hit ? "rgba(255,159,67,0.22)" : "rgba(255,159,67,0.08)"
      ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, pk.reach, pk.angle - pk.arc / 2, pk.angle + pk.arc / 2); ctx.closePath()
      ctx.fill(); ctx.stroke()
    }
    const sw = combat.swing
    if (!sw) continue
    const { x, y } = p.shoulder
    const landed = sw.hit, fat = sw.fat ?? 0, reach = sw.reach * (1 + fat), arc = Math.min(Math.PI * 2, sw.arc + fat)
    ctx.strokeStyle = landed ? "#ffd166" : "rgba(255,209,102,0.6)"
    ctx.fillStyle = landed ? "rgba(255,209,102,0.22)" : "rgba(255,209,102,0.08)"
    ctx.beginPath()
    if (arc >= Math.PI * 2 - 1e-6) ctx.arc(x, y, reach, 0, Math.PI * 2)
    else { ctx.moveTo(x, y); ctx.arc(x, y, reach, sw.angle - arc / 2, sw.angle + arc / 2); ctx.closePath() }
    ctx.fill(); ctx.stroke()
    ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.stroke()
  }
  combat.use("p1")
  ctx.restore()
}
