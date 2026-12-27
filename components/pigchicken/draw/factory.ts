// The Fábrica de mostarda on the canvas (lib/pigchicken/factory.ts): the belts going, Pig on his way to the press and
// what is canned before him, the lift, the steam, the people at the machines and the score. In plain blocks for
// now: this is the line to be played, its look comes after. The machines are in factory-machines.ts. Everything here goes behind the zombies and the notes.
import { glLayer } from "./gl/layer"
import { COLD, INK, LIT, RED, drawDrive, drawMachine } from "./factory-machines"
import { drawGuest } from "./opera"
import {
  BELT_THICK, CANNING, FACTORY_BELTS, FACTORY_CABIN, FACTORY_CHUTE, FACTORY_FEED, FACTORY_JET, FACTORY_LID, FACTORY_LIFT, FACTORY_MACHINES, FACTORY_ROOM, FACTORY_SIZE, FACTORY_START, FACTORY_WALKWAY, PIG_STAGES, pigStage,
  type Factory, type MachineId, type Worker,
} from "@/lib/pigchicken/factory"
import type { Guest, GuestState } from "@/lib/pigchicken/opera"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { t as tr } from "@/lib/i18n"

type Ctx = CanvasRenderingContext2D
const PIG_IN = 270 // how far inside the room he waits
const LOOKS: Record<Worker["state"], GuestState> = { cured: "cured", walk: "seek", guard: "stand", grabbed: "grabbed", dance: "dance", leave: "flee" }

/** way: Pig's belt says where it goes (1 to the press, -1 back, 0 stopped). */
function belt(ctx: Ctx, l: number, r: number, y: number, gone: number, view: ViewRect, camX: number, way?: number) {
  ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(l, y, r - l, BELT_THICK, BELT_THICK / 2); ctx.fill()
  // its slats, and the rollers under it turning with it
  ctx.fillStyle = "#9aa1a8"
  const step = 46, off = ((gone % step) + step) % step, from = Math.max(l + 6, view.x - camX - 60), to = Math.min(r - 12, view.x - camX + view.w + 60)
  for (let x = l + off + Math.ceil((from - l - off) / step) * step; x < to; x += step) ctx.fillRect(x, y, 6, 7)
  if (way !== undefined) {
    ctx.strokeStyle = way > 0 ? RED : way < 0 ? LIT : "#59626b"; ctx.lineWidth = 6; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.beginPath()
    for (let x = l + off + Math.ceil((from - l - off) / step) * step + 26; x < to - 10; x += step) { ctx.moveTo(x - way * 5, y + 8); ctx.lineTo(x + way * 5, y + 14); ctx.lineTo(x - way * 5, y + 20) }
    ctx.stroke()
    return
  }
  ctx.strokeStyle = "#9aa1a8"; ctx.lineWidth = 3
  for (let x = l + 13; x < r; x += 118) {
    if (x < from - 20 || x > to + 20) continue
    const a = gone / 10
    ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 8, y + BELT_THICK / 2 + 2 - Math.sin(a) * 8); ctx.lineTo(x + Math.cos(a) * 8, y + BELT_THICK / 2 + 2 + Math.sin(a) * 8); ctx.stroke()
  }
}

/** What the machines in time give, over the belts: the lift, the walkway, the steam and the mustard under the zombies. */
function works(ctx: Ctx, o: Factory, X: (n: number) => number, y: number) {
  const s = o.state, on = (id: MachineId) => s.machines[FACTORY_MACHINES.findIndex(q => q.id === id)].on
  ctx.fillStyle = on("press") ? LIT : "#7f868d"; ctx.beginPath(); ctx.roundRect(X(FACTORY_LIFT.l), y - s.lift, FACTORY_LIFT.r - FACTORY_LIFT.l, 18, 6); ctx.fill()
  if (on("clock")) { ctx.fillStyle = LIT; ctx.beginPath(); ctx.roundRect(X(FACTORY_WALKWAY.l), y - FACTORY_WALKWAY.high, FACTORY_WALKWAY.r - FACTORY_WALKWAY.l, 14, 5); ctx.fill() }
  const jy = y - FACTORY_BELTS[FACTORY_JET.floor].high, blow = s.jet < 0.7 ? 1 - s.jet / 0.7 : 0
  ctx.fillStyle = on("valve") ? LIT : COLD; ctx.fillRect(X(FACTORY_JET.x) - FACTORY_JET.half, jy + BELT_THICK, FACTORY_JET.half * 2, 12)
  if (blow > 0) for (let i = 0; i < 7; i++) { const u = (i + s.jet * 7) / 7; ctx.fillStyle = `rgba(240,244,248,${0.4 * blow})`; ctx.beginPath(); ctx.arc(X(FACTORY_JET.x) + Math.sin(i * 2.4 + s.jet * 9) * 16, jy - u * 330, 22 + i * 5, 0, Math.PI * 2); ctx.fill() }
}

/** The mustard the compressor lets out on the belts, going with them. */
function puddles(ctx: Ctx, o: Factory, X: (n: number) => number, y: number, t: number) {
  if (!o.state.machines[FACTORY_MACHINES.findIndex(q => q.id === "compressor")].on) return
  ctx.fillStyle = "#e0a81e"
  FACTORY_BELTS.forEach((b, f) => { for (let k = 0; k < 9; k++) {
    const span = b.r - b.l - 160, x = b.l + 80 + ((((k * span) / 9 + o.state.belts[f]) % span) + span) % span
    ctx.beginPath(); ctx.ellipse(X(x), y - b.high + 1, 52 + (k % 3) * 14, 6 + Math.sin(t * 3 + k) * 1, 0, 0, Math.PI * 2); ctx.fill()
  } })
}

const ZOMBIE = "#6f8f55"
/** What goes to the press before Pig: a cabbage drops, rolls under it, and leaves by the chute as a can. */
function pack(ctx: Ctx, u: number, X: (n: number) => number, y: number, what = "#7fb069") {
  const by = y - FACTORY_BELTS[2].high, R = 40, { l, r, high, drop } = FACTORY_CHUTE
  if (u < 0) {
    const fall = Math.min(1, (u + 3) / 0.7), roll = Math.max(0, Math.min(1, (u + 2.1) / 1.4)), x = FACTORY_FEED + (FACTORY_LID - FACTORY_FEED) * roll
    ctx.save(); ctx.translate(X(x), by - R - (1 - fall * fall) * 250); ctx.rotate((x - FACTORY_FEED) / R)
    ctx.fillStyle = "#7fb069"; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#4f7f45"; ctx.lineWidth = 5; ctx.lineCap = "round"
    for (const a of [0.4, 2.5, 4.6]) { ctx.beginPath(); ctx.arc(Math.cos(a) * 14, Math.sin(a) * 14, 20, a - 1.3, a + 1.1); ctx.stroke() }
    ctx.restore()
    return
  }
  // juice, for a moment
  if (u < 0.5) { ctx.fillStyle = what === ZOMBIE ? "#7a9a5a" : "#a9d18e"; for (let k = 0; k < 10; k++) { const a = -Math.PI * (0.04 + 0.92 * k / 9), d = 60 + u * 260; ctx.beginPath(); ctx.arc(X(FACTORY_LID) + Math.cos(a) * d, by - 14 + Math.sin(a) * d * 0.5 + u * u * 160, 9 * (1 - u), 0, Math.PI * 2); ctx.fill() } }
  const go = Math.max(0, u - 0.45) * 240, x = FACTORY_LID + go, down = Math.max(0, Math.min(1, (x - l) / (r - l)))
  if (x > r) return
  ctx.save(); ctx.translate(X(x), (x < l ? by : y - high + down * drop) - 30); ctx.rotate(go / 30)
  ctx.fillStyle = "#e3e7ea"; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = what; ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill()
  if (what === ZOMBIE) { ctx.fillStyle = "#f6f7ee"; for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(k * 8, -3, 5.5, 0, Math.PI * 2); ctx.fill() } ctx.fillStyle = INK; for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(k * 8 + 1, -3, 2.2, 0, Math.PI * 2); ctx.fill() } ctx.fillRect(-7, 7, 14, 3) }
  else { ctx.fillStyle = "#e3e7ea"; ctx.fillRect(-4, -21, 8, 42) }
  ctx.restore()
}

/** The press at the end of Pig's belt: a block as wide as he is, on a thick piston. It shakes, up, once he is near. */
function press(ctx: Ctx, o: Factory, x: number, by: number, t: number) {
  const s = o.state, canning = s.phase === "canned", near = (s.phase === "line" && s.way > 0 && s.pig > 0.86) || (canning && s.t < CANNING.up) ? Math.sin(t * 46) * 3 : 0
  // (before it falls on him it goes up a little more)
  const wind = canning && s.t < CANNING.down ? Math.sin(Math.min(1, s.t / CANNING.down) * Math.PI / 2) * 34 : 0, bottom = by - 206 - wind + s.lid * (canning ? 176 : 188)
  ctx.fillStyle = "#c9d0d6"; ctx.fillRect(x - 17 + near, by - 330, 34, bottom - 70 - by + 330)
  ctx.fillStyle = near ? RED : "#59626b"; ctx.beginPath(); ctx.roundRect(x - 78 + near, bottom - 84, 156, 74, 8); ctx.fill()
  ctx.fillStyle = INK; ctx.fillRect(x - 70 + near, bottom - 14, 140, 14)
  ctx.fillStyle = LIT; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x - 66 + k * 36 + near, bottom - 22); ctx.lineTo(x - 48 + k * 36 + near, bottom - 22); ctx.lineTo(x - 30 + k * 36 + near, bottom - 46); ctx.lineTo(x - 48 + k * 36 + near, bottom - 46); ctx.fill() }
}

/** What Pig says, over his head: it pops up, trembles and goes. */
function cry(ctx: Ctx, x: number, y: number, age: number) {
  const LAST = 1.9
  if (age > LAST) return
  const pop = Math.min(1, age / 0.14), size = (pop < 1 ? pop * 1.15 : 1 + Math.sin(age * 38) * 0.02) * (age > LAST - 0.2 ? (LAST - age) / 0.2 : 1), words = tr("Socorro!")
  ctx.save(); ctx.translate(x + 66, y - 128); ctx.scale(size, size); ctx.rotate(-0.05)
  ctx.font = "800 40px ui-sans-serif, system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"
  const w = ctx.measureText(words).width + 48
  ctx.fillStyle = "#fffdf5"; ctx.beginPath(); ctx.roundRect(-34, -84, w, 66, 26); ctx.fill(); ctx.beginPath(); ctx.moveTo(-6, -24); ctx.lineTo(-14, 6); ctx.lineTo(26, -24); ctx.fill()
  ctx.fillStyle = INK; ctx.fillText(words, w / 2 - 34, -50); ctx.restore()
}

/** The room Pig and the zombies come from, in front of them: a box with a door on its right side for each of the two
 *  upper belts, closed by strips that swing when somebody goes through. On its front, a dish under its cover. */
export function drawFactoryRooms(ctx: Ctx, factories: Iterable<Factory>, camX: number, view: ViewRect) {
  const { l, r, low, top, door } = FACTORY_ROOM
  for (const { state: s } of factories) {
    const x = s.x + l - camX, w = r - l, y0 = s.y - top, y1 = s.y - low, right = x + w
    if (s.x + r + 60 < view.x || s.x + l > view.x + view.w) continue
    ctx.fillStyle = "#59626b"; ctx.fillRect(x, y0, w, y1 - y0); ctx.fillStyle = "#6b757e"; ctx.fillRect(x + 12, y0 + 12, w - 30, y1 - y0 - 24)
    // its seams
    ctx.fillStyle = "#59626b"; for (const h of [FACTORY_BELTS[1].high + 215, FACTORY_BELTS[2].high - 20]) ctx.fillRect(x + 12, s.y - h, w - 30, 8)
    for (const f of [1, 2] as const) {
      const floor = s.y - FACTORY_BELTS[f].high, age = s.doors[f], swing = age < 2.4 ? Math.exp(-age * 1.5) * Math.cos(age * 7) : 0
      // the frame, and the strips hanging in it, seen from the side
      ctx.fillStyle = "#3f474e"; ctx.fillRect(right - 20, floor - door - 16, 30, door + 16)
      ctx.lineCap = "butt"; ctx.lineWidth = 9
      for (let k = 0; k < 3; k++) {
        const out = Math.max(0, swing) * (74 - k * 16) + Math.min(0, swing) * 10, tipY = floor - 8 - Math.max(0, swing) * (52 - k * 12)
        ctx.strokeStyle = ["#e3a92a", "#c98f1c", "#f0c558"][k]; ctx.beginPath(); ctx.moveTo(right + 4 + k * 5, floor - door); ctx.quadraticCurveTo(right + 4 + k * 5 + out * 0.2, floor - door * 0.45, right + 4 + k * 5 + out, tipY); ctx.stroke()
      }
    }
    // the dish
    const cx = x + (w - 18) / 2, cy = s.y - 930
    ctx.fillStyle = "#c9d0d6"; ctx.beginPath(); ctx.arc(cx, cy, 54, Math.PI, 0); ctx.fill(); ctx.beginPath(); ctx.arc(cx, cy - 58, 9, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.roundRect(cx - 74, cy + 5, 148, 12, 6); ctx.fill()
  }
}

/** Pig, tied up as a sausage: a block for each thing they put on him. */
function pig(ctx: Ctx, o: Factory, x: number, y: number, t: number) {
  const s = o.state, stage = s.phase === "canned" ? PIG_STAGES : pigStage(s.pig), free = s.phase === "shift" || s.phase === "done", scared = s.phase === "canned" || (s.phase === "line" && s.way > 0), wag = Math.sin(t * (scared ? 13 : 9)) * (free ? 7 : scared ? 3 + s.pig * 6 : 2)
  const canned = s.phase === "canned" ? s.t : -1
  if (canned >= CANNING.up) {
    // the can: it jumps from under the press, blinks, and rolls back
    const u = canned - CANNING.up, pop = u < 0.5 ? Math.sin(u / 0.5 * Math.PI) : 0, gone = Math.max(0, canned - CANNING.roll), turn = -((1 - s.pig) * (FACTORY_LID - FACTORY_START) + (s.pig ? 0 : s.tucked * PIG_IN)) / 56
    ctx.save(); ctx.translate(x, y - 56 - pop * 34); ctx.scale(1 + (u < 0.5 ? -pop * 0.14 : 0), 1 + pop * 0.16); ctx.rotate(gone > 0 ? turn : Math.sin(u * 9) * 0.12 * Math.exp(-u * 2))
    // (his tail, out of the back)
    ctx.strokeStyle = "#f4a7a7"; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(-66, -4, 10, 0.4, 5.2); ctx.stroke()
    ctx.fillStyle = "#c9ced3"; ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#7f868d"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke()
    ctx.fillStyle = "#f4a7a7"; ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fill()
    ctx.fillStyle = "#e58a8f"; ctx.beginPath(); ctx.ellipse(0, 9, 18, 13, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#a85a5e"; ctx.fillRect(-8, 4, 5, 10); ctx.fillRect(3, 4, 5, 10)
    const shut = (u % 1.1) < 0.14 || (u > 0.3 && u < 0.4)
    for (const k of [-1, 1]) {
      if (shut) { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(k * 15 - 7, -14); ctx.lineTo(k * 15 + 7, -14); ctx.stroke(); continue }
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(k * 15, -14, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(k * 15 + Math.sin(u * 5) * 3, -13, 3.6, 0, Math.PI * 2); ctx.fill()
    }
    ctx.restore()
    return
  }
  // under the press: he looks up at it, ducks, and goes as flat as it leaves him, with all he had on splashing out
  if (canned >= CANNING.down) {
    const u = canned - CANNING.down
    for (let k = 0; k < 18; k++) {
      const a = -Math.PI * (0.03 + 0.94 * k / 17), v = 330 + (k * 71) % 260, d = u * v, side = Math.cos(a)
      ctx.globalAlpha = Math.max(0, 1 - u / 0.8); ctx.fillStyle = ["#e0a81e", "#e0a81e", "#4e9a4a", "#f7f3e8", "#f4a7a7"][k % 5]
      ctx.beginPath(); ctx.arc(x + Math.sign(side) * 60 + side * d, y - 18 + Math.sin(a) * d * 0.7 + u * u * 620, 6 + (k % 3) * 4, 0, Math.PI * 2); ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  const flat = canned < 0 ? 0 : canned < CANNING.down ? 0.1 * Math.min(1, canned / CANNING.down) : Math.min(1, (canned - CANNING.down) / 0.09)
  ctx.save(); ctx.translate(x, y); ctx.scale(1 + flat * 0.5, 1 - flat * 0.8)
  ctx.fillStyle = "#c9ced3"; ctx.fillRect(-74, -16, 148, 16) // the tray
  ctx.fillStyle = "#f4a7a7"; ctx.beginPath(); ctx.roundRect(-62, -76, 124, 62, 30); ctx.fill()
  ctx.beginPath(); ctx.arc(54, -74 + wag * 0.4, 32, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(34, -98); ctx.lineTo(42, -122 + wag); ctx.lineTo(56, -102); ctx.fill()
  ctx.fillStyle = "#e58a8f"; ctx.beginPath(); ctx.ellipse(76, -68 + wag * 0.4, 13, 11, 0, 0, Math.PI * 2); ctx.fill()
  // his face says how it goes: wide eyes and an open mouth on the way there, shut and smiling on the way back
  const ey = -86 + wag * 0.4
  ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = "round"
  if (scared) { ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(59, ey, 10, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(63, ey, 4, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#8c3b45"; ctx.beginPath(); ctx.ellipse(62, ey + 34, 8, 6 + Math.abs(wag) * 0.6, 0, 0, Math.PI * 2); ctx.fill() }
  else if (free || s.way < 0) { ctx.beginPath(); ctx.arc(59, ey + 3, 7, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); ctx.beginPath(); ctx.arc(60, ey + 28, 9, 0.2, Math.PI - 0.4); ctx.stroke() }
  else { ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(60, ey, 4, 0, Math.PI * 2); ctx.fill() }
  // the ropes, until he is free
  if (!free) { ctx.strokeStyle = "#8a5a2c"; ctx.lineWidth = 7; for (const k of [-34, 4]) { ctx.beginPath(); ctx.moveTo(k, -75); ctx.quadraticCurveTo(k + 12, -44, k, -15); ctx.stroke() } }
  // napkin, mustard, parsley, bow, label
  if (stage >= 1) { ctx.fillStyle = "#f7f3e8"; ctx.beginPath(); ctx.moveTo(22, -62); ctx.lineTo(52, -44); ctx.lineTo(24, -20); ctx.fill() }
  if (stage >= 2) { ctx.strokeStyle = "#e0a81e"; ctx.lineWidth = 9; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.beginPath(); for (let i = 0; i <= 6; i++) ctx.lineTo(-48 + i * 12, i % 2 ? -58 : -72); ctx.stroke() }
  if (stage >= 3) { ctx.fillStyle = "#4e9a4a"; for (const k of [-40, -30, -20]) { ctx.beginPath(); ctx.arc(k, -84 - (k === -30 ? 8 : 0), 9, 0, Math.PI * 2); ctx.fill() } }
  if (stage >= 4) { ctx.fillStyle = "#c23f4d"; ctx.beginPath(); ctx.moveTo(-62, -48); ctx.lineTo(-92, -66); ctx.lineTo(-92, -30); ctx.fill(); ctx.beginPath(); ctx.moveTo(-62, -48); ctx.lineTo(-34, -66); ctx.lineTo(-34, -30); ctx.fill() }
  if (stage >= 5) { ctx.fillStyle = "#f0e3bd"; ctx.fillRect(-24, -52, 44, 30); ctx.fillStyle = "#8a5a2c"; ctx.fillRect(-18, -45, 32, 4); ctx.fillRect(-18, -36, 22, 4) }
  ctx.restore()
}

function silhouette(ctx: Ctx, x: number, y: number, seen: number, threw: number, t: number) {
  if (seen < 0.02) return
  ctx.save(); ctx.globalAlpha *= seen; ctx.translate(x + Math.sin(t * 1.3) * 7, y - (threw < 0.35 ? Math.sin(threw / 0.35 * Math.PI) * 16 : 0))
  ctx.fillStyle = "#0a1016"; ctx.fillRect(-34, 10, 68, 66); ctx.beginPath(); ctx.ellipse(0, -26, 34, 46, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = threw < 0.5 ? "#d9fff0" : "#9effd6"; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(k * 14, -30, 7, 12, k * 0.35, 0, Math.PI * 2); ctx.fill() }
  ctx.restore()
}

function score(ctx: Ctx, o: Factory, cx: number, top: number, shots: number) {
  const s = o.state
  if (s.phase !== "done") return
  const c = s.score, w = 560, lines: [string, string][] = [
    [tr("Máquinas no tempo"), String(c.machines)], [tr("Pessoas acordadas"), String(c.saved)], [tr("Mais tempo sem parar"), `${c.flow} s`], [tr("Pig vestido"), `${c.dressed}/${PIG_STAGES}`], [tr("Tiros"), String(shots)],
  ]
  ctx.save(); ctx.fillStyle = "#efe7d2"; ctx.fillRect(cx - w / 2, top, w, 54 + lines.length * 56); ctx.fillStyle = LIT; ctx.fillRect(cx - w / 2, top, w, 10); ctx.textBaseline = "middle"
  lines.forEach(([label, n], i) => {
    const u = Math.max(0, Math.min(1, (s.t - i * 0.4) / 0.35)), y = top + 54 + i * 56
    if (u <= 0) return
    ctx.globalAlpha = u; ctx.fillStyle = INK; ctx.textAlign = "left"; ctx.font = "600 27px ui-sans-serif, system-ui, sans-serif"; ctx.fillText(label, cx - w / 2 + 32, y)
    ctx.textAlign = "right"; ctx.font = "700 34px ui-sans-serif, system-ui, sans-serif"; ctx.fillText(n, cx + w / 2 - 32, y)
  })
  ctx.restore()
}

export function drawFactories(ctx: Ctx, factories: Iterable<Factory>, camX: number, view: ViewRect, shotsOf: (id: string) => number, t: number) {
  const layer = glLayer(ctx)
  for (const o of factories) {
    const s = o.state, x = s.x - camX, y = s.y, X = (n: number) => x + n
    if (s.x + FACTORY_SIZE.w < view.x - 200 || s.x > view.x + view.w + 200) continue
    silhouette(ctx, X(FACTORY_CABIN.x), y - FACTORY_CABIN.high, s.eye, s.threw, t)
    drawDrive(ctx, s.machines, X, h => y - h, s.belts[2])
    FACTORY_MACHINES.forEach((m, i) => { if (X(m.x) > view.x - camX - 200 && X(m.x) < view.x - camX + view.w + 200) drawMachine(ctx, i, s.machines[i], X(m.x), y - FACTORY_BELTS[m.floor].high, s.beat, t) })
    works(ctx, o, X, y)
    FACTORY_BELTS.forEach((b, i) => belt(ctx, X(b.l), X(b.r), y - b.high, s.belts[i], view, camX, i === 2 ? s.way : undefined))
    puddles(ctx, o, X, y, t)
    const by = y - FACTORY_BELTS[2].high
    for (const at of s.packs) pack(ctx, s.beat - at, X, y)
    for (const c of s.cans) if (s.beat - c.at - c.k * 0.4 >= 0) pack(ctx, s.beat - c.at - c.k * 0.4, X, y, ZOMBIE)
    const inside = s.tucked * s.tucked * (3 - 2 * s.tucked) * PIG_IN, pigX = X(FACTORY_START + s.pig * (FACTORY_LID - FACTORY_START)) - inside
    if (s.tucked < 1) pig(ctx, o, pigX, by, t)
    press(ctx, o, X(FACTORY_LID), by, t)
    cry(ctx, pigX, by, s.cry)
    for (const w of s.workers) {
      const g: Guest = { id: w.id, body: w.body, x: w.x, face: w.face, state: LOOKS[w.state], look: w.state === "dance" ? "robot" : w.state === "guard" ? "tend" : undefined, t: w.t, seat: null, by: w.by }
      drawGuest(ctx, layer, g, X(w.x), y - FACTORY_BELTS[w.floor].high, s.beat, t, w.state === "walk" ? 170 : undefined)
    }
    layer?.paint()
    score(ctx, o, X(1400), y - 1090, shotsOf(o.id))
    for (const k of s.sparks) {
      if (k.t < 0) continue
      ctx.save(); ctx.globalAlpha *= Math.max(0, 1 - k.t / 2.6); ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(k.x - camX, k.y, 11, 0, Math.PI * 2); ctx.fill(); ctx.restore()
    }
  }
}
