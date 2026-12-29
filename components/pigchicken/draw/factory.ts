// The Fábrica de mostarda on the canvas (lib/pigchicken/factory.ts): the belts going, the lift, the steam, what is canned
// before Pig, the press, the alien in the cabin, the people at the machines and the score. The machines are in
// factory-machines.ts, Pig and his stations in factory-pig.ts; what stands still is SVG (components/pigchicken/factory-art.tsx).
// It is written with a Brush (brush.ts): one drawing, in WebGL or in 2D. Everything here goes behind the zombies and the notes.
import { glLayer, type DirectView, type GlLayer } from "./gl/layer"
import { Brush, stamp, type Stamp } from "./brush"
import { GLOW, INK, IRON, LIT, RED, SMOKE, STEEL, across, bar, disc, down, drawDrive, drawMachine, line } from "./factory-machines"
import { drawPig, drawStations } from "./factory-pig"
import { drawGuest } from "./opera"
import {
  BELT_THICK, CANNING, FACTORY_BELTS, FACTORY_CABIN, FACTORY_CHUTE, FACTORY_FEED, FACTORY_JET, FACTORY_LID, FACTORY_LIFT, FACTORY_MACHINES, FACTORY_ROOM, FACTORY_SIZE, FACTORY_START, FACTORY_WALKWAY, PIG_STAGES,
  type Factory, type MachineId, type Worker,
} from "@/lib/pigchicken/factory"
import type { Guest, GuestState } from "@/lib/pigchicken/opera"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { t as tr } from "@/lib/i18n"

type Ctx = CanvasRenderingContext2D
const PIG_IN = 270 // how far inside the room he waits
const LOOKS: Record<Worker["state"], GuestState> = { cured: "cured", walk: "seek", guard: "stand", grabbed: "grabbed", dance: "dance", leave: "flee" }

const ROLLER = stamp(-10, -10, 10, 10, g => { g.fillStyle = "#59646c"; disc(g, 0, 0, 8.5); g.fillStyle = "#2a3036"; disc(g, 0, 0, 5.5); line(g, 2.4, "#a9b4b8", -5, 0, 5, 0); line(g, 2.4, "#59646c", 0, -5, 0, 5) })
/** way: Pig's belt says where it goes (1 to the press, -1 back, 0 stopped). */
function belt(q: Brush, l: number, r: number, y: number, gone: number, view: ViewRect, camX: number, way?: number) {
  const mid = y + BELT_THICK / 2, half = BELT_THICK / 2, step = 46, off = ((gone % step) + step) % step, from = Math.max(l + 6, view.x - camX - 60), to = Math.min(r - 12, view.x - camX + view.w + 60)
  q.line(BELT_THICK, INK, l + half, mid, r - half, mid); q.line(5, "#59646c", l + half, y + 3, r - half, y + 3)
  // its slats, and the rollers inside it turning with it
  for (let x = l + off + Math.ceil((from - l - off) / step) * step; x < to; x += step) q.rect(x, y, 6, 8, "#b6c0c5")
  if (way !== undefined) {
    const color = way > 0 ? RED : way < 0 ? LIT : IRON
    for (let x = l + off + Math.ceil((from - l - off) / step) * step + 26; x < to - 10; x += step) { q.line(5.5, color, x - way * 5, y + 10, x + way * 5, y + 16); q.line(5.5, color, x + way * 5, y + 16, x - way * 5, y + 22) }
    return
  }
  for (let x = l + 13; x < r; x += 59) if (x > from - 20 && x < to + 20) q.at(x, mid + 2, () => q.put(ROLLER), gone / 10)
}

const LIFT = [false, true].map(on => stamp(FACTORY_LIFT.l - FACTORY_LIFT.r - 4, -6, 4, 34, g => {
  const w = FACTORY_LIFT.r - FACTORY_LIFT.l
  g.translate(-w, 0); g.fillStyle = INK; bar(g, -3, -1, w + 6, 24, 6); g.fillStyle = down(g, 0, 22, on ? ["#fdeab4", "#f1cd74", "#c48f33"] : ["#a9b4b8", "#87939a", "#5f6b73"]); bar(g, 0, 1, w, 19, 4)
  g.save(); g.beginPath(); g.rect(4, 11, w - 8, 7); g.clip(); for (let x = -10; x < w; x += 26) line(g, 8, INK, x, 22, x + 14, 6); g.restore(); g.fillStyle = INK; bar(g, 20, 22, w - 40, 8, 3)
}))
const WALK = stamp(-4, -4, FACTORY_WALKWAY.r - FACTORY_WALKWAY.l + 4, 26, g => {
  const w = FACTORY_WALKWAY.r - FACTORY_WALKWAY.l
  g.fillStyle = INK; bar(g, -3, -2, w + 6, 20, 6); g.fillStyle = down(g, 0, 15, ["#fdeab4", "#f1cd74", "#c48f33"]); bar(g, 0, 0, w, 15, 4); g.fillStyle = "#7a5416"; for (let x = 12; x < w - 12; x += 22) bar(g, x, 5, 14, 5, 2)
})
const NOZZLE = [false, true].map(on => stamp(-FACTORY_JET.half - 4, -4, FACTORY_JET.half + 4, 30, g => {
  const h = FACTORY_JET.half, e = on ? ["#fdeab4", "#f1cd74", "#c48f33"] : ["#a9b4b8", "#87939a", "#5f6b73"]
  g.fillStyle = INK; bar(g, -h - 2, -2, h * 2 + 4, 18, 5); g.fillStyle = down(g, 0, 14, e); bar(g, -h, 0, h * 2, 14, 4); g.fillStyle = INK; for (let x = -h + 12; x < h - 6; x += 20) bar(g, x, 3, 11, 6, 3); bar(g, -11, 14, 22, 14, 3)
}))
/** What the machines in time give, over the belts: the lift, the walkway, the steam and the mustard under the zombies. */
function works(q: Brush, o: Factory, X: (n: number) => number, y: number) {
  const s = o.state, of = (id: MachineId) => s.machines[FACTORY_MACHINES.findIndex(m => m.id === id)], pump = of("press").on, clock = of("clock"), valve = of("valve").on
  for (const x of [FACTORY_LIFT.l + 12, FACTORY_LIFT.r - 12]) { q.line(5, INK, X(x), y - FACTORY_LIFT.top - 44, X(x), y - s.lift); q.line(2, "#87939a", X(x), y - FACTORY_LIFT.top - 44, X(x), y - s.lift) }
  if (pump) q.glow(X((FACTORY_LIFT.l + FACTORY_LIFT.r) / 2), y - s.lift + 10, 130, GLOW, 0.3)
  q.put(LIFT[pump ? 1 : 0], X(FACTORY_LIFT.r), y - s.lift)
  if (clock.on) { const w = (FACTORY_WALKWAY.r - FACTORY_WALKWAY.l) / 2, out = Math.min(1, clock.since * 5), by = y - FACTORY_WALKWAY.high; for (const d of [-w + 16, w - 16]) q.line(4, INK, X(FACTORY_WALKWAY.l) + w + d, by - 132, X(FACTORY_WALKWAY.l) + w + d * out, by); q.at(X(FACTORY_WALKWAY.l) + w, by, () => q.put(WALK, -w), 0, out, 1) }
  const jx = X(FACTORY_JET.x), jy = y - FACTORY_BELTS[FACTORY_JET.floor].high, blow = s.jet < 0.7 ? 1 - s.jet / 0.7 : 0
  q.put(NOZZLE[valve ? 1 : 0], jx, jy + BELT_THICK)
  if (blow > 0) for (let i = 0; i < 9; i++) { const u = (i + s.jet * 9) / 9; q.glow(jx + Math.sin(i * 2.4 + s.jet * 9) * 16, jy - u * 330, 44 + i * 9, SMOKE, 0.62 * blow) }
}

const PUDDLE = stamp(-60, -10, 60, 10, g => { g.fillStyle = "#a87508"; g.beginPath(); g.ellipse(0, 1.5, 58, 8, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = "#e8ae1f"; g.beginPath(); g.ellipse(0, -0.5, 57, 7, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = "#ffe08a"; g.beginPath(); g.ellipse(-14, -3, 24, 1.8, -0.02, 0, Math.PI * 2); g.fill() })
/** The mustard the compressor lets out on the belts, going with them. */
function puddles(q: Brush, o: Factory, X: (n: number) => number, y: number, t: number) {
  if (!o.state.machines[FACTORY_MACHINES.findIndex(m => m.id === "compressor")].on) return
  FACTORY_BELTS.forEach((b, f) => { for (let k = 0; k < 9; k++) {
    const span = b.r - b.l - 160, x = b.l + 80 + ((((k * span) / 9 + o.state.belts[f]) % span) + span) % span
    q.at(X(x), y - b.high + 1, () => q.put(PUDDLE), 0, 0.9 + (k % 3) * 0.24, 0.85 + Math.sin(t * 3 + k) * 0.12)
  } })
}

const CABBAGE = stamp(-44, -44, 44, 44, g => {
  g.fillStyle = "#3f6d3a"; disc(g, 0, 0, 41); g.fillStyle = "#7fb069"; disc(g, 0, 0, 38.5)
  for (const [a, c] of [[0.4, "#97c67e"], [2.5, "#8dbd75"], [4.6, "#a6d08e"]] as const) { g.save(); g.rotate(a); g.fillStyle = c; g.strokeStyle = "#4f7f45"; g.lineWidth = 3; g.beginPath(); g.moveTo(-4, 6); g.bezierCurveTo(2, -30, 28, -30, 37, -8); g.bezierCurveTo(40, 14, 20, 26, -4, 6); g.fill(); g.stroke(); g.lineWidth = 2.4; g.strokeStyle = "#d6ecc4"; g.beginPath(); g.moveTo(2, 4); g.quadraticCurveTo(16, -8, 31, -6); g.moveTo(14, -3); g.lineTo(20, -17); g.moveTo(17, -4); g.lineTo(27, 7); g.stroke(); g.restore() }
})
const can = (label: string, draw: (g: Ctx) => void) => stamp(-32, -32, 32, 32, g => { g.fillStyle = IRON; disc(g, 0, 0, 31); g.fillStyle = across(g, -29, 29, ["#f8fafb", STEEL, "#7c878e"]); disc(g, 0, 0, 29); g.strokeStyle = "#7c878e"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 25, 0, Math.PI * 2); g.stroke(); g.fillStyle = label; disc(g, 0, 0, 21); draw(g) })
const ZOMBIE = "#6f8f55"
const CANS = { cabbage: can("#f4e6bb", g => { g.scale(0.4, 0.4); CABBAGE.paint(g) }), zombie: can(ZOMBIE, g => { g.fillStyle = "#f6f7ee"; for (const k of [-1, 1]) disc(g, k * 8, -3, 6 - k * 0.8); g.fillStyle = INK; for (const k of [-1, 1]) disc(g, k * 8 + 1, -3, 2.2); bar(g, -8, 7, 16, 3.4, 1.7); g.fillStyle = "#f6f7ee"; g.fillRect(-3, 7, 3.4, 4) }) }
/** What goes to the press before Pig: a cabbage drops, rolls under it, and leaves by the chute as a can. */
function pack(q: Brush, u: number, X: (n: number) => number, y: number, what: keyof typeof CANS = "cabbage") {
  const by = y - FACTORY_BELTS[2].high, R = 40, { l, r, high, drop } = FACTORY_CHUTE
  if (u < 0) {
    const fall = Math.min(1, (u + 3) / 0.7), roll = Math.max(0, Math.min(1, (u + 2.1) / 1.4)), x = FACTORY_FEED + (FACTORY_LID - FACTORY_FEED) * roll
    q.at(X(x), by - R - (1 - fall * fall) * 250, () => q.put(CABBAGE), (x - FACTORY_FEED) / R)
    return
  }
  // juice, for a moment
  if (u < 0.5) for (let k = 0; k < 10; k++) { const a = -Math.PI * (0.04 + 0.92 * k / 9), d = 60 + u * 260; q.disc(X(FACTORY_LID) + Math.cos(a) * d, by - 14 + Math.sin(a) * d * 0.5 + u * u * 160, 9 * (1 - u), what === "zombie" ? "#7a9a5a" : "#a9d18e") }
  const go = Math.max(0, u - 0.45) * 240, x = FACTORY_LID + go, low = Math.max(0, Math.min(1, (x - l) / (r - l)))
  if (x > r) return
  q.at(X(x), (x < l ? by : y - high + low * drop) - 30, () => q.put(CANS[what]), go / 30)
}

const BLOCK = [false, true].map(hot => stamp(-86, -92, 86, 6, g => {
  g.fillStyle = INK; bar(g, -80, -86, 160, 80, 10); g.fillStyle = across(g, -77, 77, hot ? ["#ef8a78", RED, "#8f2f24"] : ["#a9b4b8", "#75818a", "#434c54"]); bar(g, -77, -83, 154, 72, 8)
  // its warning, and the rim that closes the lid
  g.save(); g.beginPath(); g.roundRect(-70, -48, 140, 26, 4); g.clip(); g.fillStyle = LIT; g.fillRect(-70, -48, 140, 26); for (let x = -100; x < 90; x += 36) line(g, 15, INK, x, -16, x + 26, -54); g.restore()
  g.fillStyle = "rgba(255,255,255,.25)"; bar(g, -70, -78, 140, 6, 3); g.fillStyle = INK; bar(g, -72, -15, 144, 18, [2, 2, 7, 7]); g.fillStyle = "#87939a"; bar(g, -66, -10, 132, 4, 2)
}))
/** The press at the end of Pig's belt: a block as wide as he is, on a thick piston. It shakes, up, once he is near. */
function press(q: Brush, o: Factory, x: number, by: number, t: number) {
  const s = o.state, canning = s.phase === "canned", hot = (s.phase === "line" && s.way > 0 && s.pig > 0.86) || (canning && s.t < CANNING.up), near = hot ? Math.sin(t * 46) * 3 : 0
  // (before it falls on him it goes up a little more)
  const wind = canning && s.t < CANNING.down ? Math.sin(Math.min(1, s.t / CANNING.down) * Math.PI / 2) * 34 : 0, bottom = by - 206 - wind + s.lid * (canning ? 176 : 188), top = by - 326, rod = bottom - 80 - top
  q.rect(x - 19 + near, top, 38, rod, INK); q.rect(x - 16 + near, top, 32, rod, STEEL); q.rect(x - 10 + near, top, 7, rod, "#f4f7f8"); q.rect(x + 8 + near, top, 8, rod, "#8f9aa1")
  if (hot) q.glow(x, bottom - 40, 190, RED, 0.35)
  q.put(BLOCK[hot ? 1 : 0], x + near, bottom)
}

let said: { words: string; bubble: Stamp } | null = null
const bubbleOf = (words: string) => said?.words === words ? said.bubble : (said = { words, bubble: (() => {
  const font = "800 40px ui-sans-serif, system-ui, sans-serif", c = document.createElement("canvas").getContext("2d")!
  c.font = font
  const w = c.measureText(words).width + 48
  return stamp(-40, -90, w - 28, 12, g => {
    g.fillStyle = "#fffdf5"; g.beginPath(); g.roundRect(-34, -84, w, 66, 26); g.fill(); g.beginPath(); g.moveTo(-6, -24); g.lineTo(-14, 6); g.lineTo(26, -24); g.fill()
    g.font = font; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = INK; g.fillText(words, w / 2 - 34, -50)
  })
})() }).bubble
/** What Pig says, over his head: it pops up, trembles and goes. */
function cry(q: Brush, x: number, y: number, age: number) {
  const LAST = 1.9
  if (age > LAST) return
  const pop = Math.min(1, age / 0.14), size = (pop < 1 ? pop * 1.15 : 1 + Math.sin(age * 38) * 0.02) * (age > LAST - 0.2 ? (LAST - age) / 0.2 : 1)
  q.at(x + 62, y - 158, () => q.put(bubbleOf(tr("Socorro!"))), -0.05, size)
}

const ROOM_W = FACTORY_ROOM.r - FACTORY_ROOM.l, ROOM_H = FACTORY_ROOM.top - FACTORY_ROOM.low
// (0, 0 is its corner above, on the left)
const ROOM = stamp(-6, -6, ROOM_W + 16, ROOM_H + 6, g => {
  const w = ROOM_W - 6, steel = ["#7f8b93", "#66727a", "#4b555d"], seam = [FACTORY_BELTS[1].high + 215, FACTORY_BELTS[2].high - 20].map(h => FACTORY_ROOM.top - h)
  g.fillStyle = INK; bar(g, -3, -3, w + 6, ROOM_H + 6, 12); g.fillStyle = across(g, 0, w, steel); bar(g, 0, 0, w, ROOM_H, 10)
  // plates of steel, one over the other, with their rivets
  const plates = [0, ...seam.sort((a, b) => a - b), ROOM_H]
  for (let i = 0; i < 3; i++) { const t = plates[i] + 12, b = plates[i + 1] - 12; g.strokeStyle = "#424b52"; g.lineWidth = 3; g.beginPath(); g.roundRect(14, t, w - 52, b - t, 9); g.stroke(); g.strokeStyle = "rgba(255,255,255,.16)"; g.lineWidth = 2; g.beginPath(); g.roundRect(17, t + 3, w - 58, b - t - 6, 7); g.stroke(); g.fillStyle = "#96a2a9"; for (const x of [28, w - 52]) for (const y of [t + 14, b - 14]) disc(g, x, y, 3.4) }
  for (const y of seam) { g.fillStyle = "#39424a"; g.fillRect(0, y - 4, w, 8); g.fillStyle = "rgba(255,255,255,.2)"; g.fillRect(0, y + 4, w, 2) }
  // the dish under its cover
  const cx = (w - 38) / 2 + 2, cy = FACTORY_ROOM.top - 930
  g.fillStyle = "#39424a"; g.beginPath(); g.arc(cx, cy + 2, 60, Math.PI, 0); g.fill(); g.fillStyle = across(g, cx - 57, cx + 57, ["#f2f6f8", STEEL, "#87939a"]); g.beginPath(); g.arc(cx, cy, 57, Math.PI, 0); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, 44, Math.PI * 1.12, Math.PI * 1.4); g.stroke()
  g.fillStyle = "#39424a"; disc(g, cx, cy - 63, 11); g.fillStyle = STEEL; disc(g, cx, cy - 64, 8); g.fillStyle = "#39424a"; bar(g, cx - 80, cy + 4, 160, 16, 8); g.fillStyle = STEEL; bar(g, cx - 77, cy + 6, 154, 10, 5)
  // the two doorways, seen from the side
  for (const f of [1, 2] as const) { const floor = FACTORY_ROOM.top - FACTORY_BELTS[f].high, t = floor - FACTORY_ROOM.door; g.fillStyle = INK; bar(g, ROOM_W - 26, t - 20, 38, FACTORY_ROOM.door + 20, [7, 7, 0, 0]); g.fillStyle = down(g, t - 17, t, ["#a9b4b8", "#87939a", "#5f6b73"]); bar(g, ROOM_W - 23, t - 17, 32, 15, 4); g.fillStyle = "#4b555d"; g.fillRect(ROOM_W - 23, t, 18, FACTORY_ROOM.door) }
})
/** The room Pig and the zombies come from, in front of them: a box with a door on its right side for each of the two
 *  upper belts, closed by strips that swing when somebody goes through. On its front, a dish under its cover. */
export function drawFactoryRooms(ctx: Ctx, factories: Iterable<Factory>, camX: number, view: ViewRect) {
  const { l, r, top, door } = FACTORY_ROOM
  for (const { state: s } of factories) {
    if (s.x + r + 60 < view.x || s.x + l > view.x + view.w) continue
    const layer = glLayer(ctx), q = new Brush(ctx, layer), right = s.x + r - camX
    q.put(ROOM, s.x + l - camX, s.y - top)
    for (const f of [1, 2] as const) {
      const floor = s.y - FACTORY_BELTS[f].high, age = s.doors[f], swing = age < 2.4 ? Math.exp(-age * 1.5) * Math.cos(age * 7) : 0
      for (let k = 0; k < 3; k++) {
        const x = right + 2 + k * 5, out = Math.max(0, swing) * (74 - k * 16) + Math.min(0, swing) * 10, tip = floor - 8 - Math.max(0, swing) * (52 - k * 12)
        q.line(9, ["#d99a1f", "#b97f16", "#f3c95f"][k], x, floor - door + 4, x + out, tip, x + out * 0.2, floor - door * 0.45)
        if (k === 2) q.line(2, "#ffeab0", x - 2, floor - door + 6, x + out - 2, tip, x + out * 0.2 - 2, floor - door * 0.45)
      }
    }
    layer?.paint(); q.done()
  }
}

// the cabin: the light behind its frosted glass, and who stands there
const PANE = stamp(-100, -78, 100, 68, g => { g.fillStyle = "#8fd6c3"; bar(g, -98, -76, 196, 142, 4); const q = g.createRadialGradient(0, -14, 10, 0, -14, 120); q.addColorStop(0, "rgba(240,255,246,.85)"); q.addColorStop(1, "rgba(30,86,84,.55)"); g.fillStyle = q; g.fillRect(-98, -76, 196, 142) })
const ALIEN = stamp(-80, -130, 80, 39, g => {
  // (blurred by the glass)
  g.shadowColor = "#10252b"; g.shadowBlur = 14; g.shadowOffsetX = 4000; g.translate(-4000 / g.getTransform().a, 0); g.fillStyle = g.strokeStyle = "#10252b"
  g.beginPath(); g.moveTo(-42, 90); g.quadraticCurveTo(-40, 26, -8, 20); g.lineTo(-7, 2); g.bezierCurveTo(-46, -20, -36, -78, 0, -78); g.bezierCurveTo(36, -78, 46, -20, 7, 2); g.lineTo(8, 20); g.quadraticCurveTo(40, 26, 42, 90); g.fill()
  for (const s of [-1, 1]) { g.lineWidth = 6; g.beginPath(); g.moveTo(s * 11, -72); g.quadraticCurveTo(s * 22, -92, s * 26, -104); g.stroke(); disc(g, s * 27, -106, 8) }
})
const SASH = stamp(-100, -78, 100, 68, g => { g.fillStyle = INK; for (const x of [-35, 33]) g.fillRect(x, -76, 4, 142); g.fillRect(-98, 48, 196, 18); g.fillStyle = IRON; g.fillRect(-98, 48, 196, 3); g.save(); g.beginPath(); g.rect(-98, -76, 196, 142); g.clip(); g.globalAlpha = 0.16; g.strokeStyle = "#ffffff"; g.lineWidth = 16; for (const x of [-60, 20, 60]) { g.beginPath(); g.moveTo(x - 50, 80); g.lineTo(x + 60, -90); g.stroke() } g.restore() })
function silhouette(q: Brush, x: number, y: number, seen: number, threw: number, t: number) {
  if (seen < 0.02) return
  const hop = threw < 0.35 ? Math.sin(threw / 0.35 * Math.PI) * 8 : 0, sway = Math.sin(t * 1.3) * 9, eyes = threw < 0.5 ? "#f2fff9" : "#b8ffe2", shut = (t * 0.9) % 4 < 0.12 ? 0.15 : 1
  q.glow(x, y, 210, "#8fe6cd", 0.4 * seen); q.put(PANE, x, y, seen); q.put(ALIEN, x + sway * 0.6, y + 26 - hop - seen * 4, seen)
  for (const k of [-1, 1]) { q.glow(x + sway * 0.6 + k * 14, y - 12 - hop, 34, eyes, (threw < 0.5 ? 0.9 : 0.5) * seen); q.oval(x + sway * 0.6 + k * 14, y - 12 - hop, 6, 9 * shut, eyes, seen) }
  q.put(SASH, x, y, seen)
}

function score(ctx: Ctx, o: Factory, cx: number, top: number, shots: number) {
  const s = o.state, c = s.score, w = 560, lines: [string, string][] = [
    [tr("Máquinas no tempo"), String(c.machines)], [tr("Pessoas acordadas"), String(c.saved)], [tr("Mais tempo sem parar"), `${c.flow} s`], [tr("Pig vestido"), `${c.dressed}/${PIG_STAGES}`], [tr("Tiros"), String(shots)],
  ]
  ctx.save(); const l = cx - w / 2, h = 60 + lines.length * 56
  // a punch card: the clock's hole for each line, down its side
  ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(l - 3, top - 3, w + 6, h + 6, 15); ctx.fill(); ctx.fillStyle = "#f6edd6"; ctx.beginPath(); ctx.roundRect(l, top, w, h, 12); ctx.fill()
  ctx.fillStyle = LIT; ctx.beginPath(); ctx.roundRect(l, top, w, 16, [12, 12, 0, 0]); ctx.fill(); ctx.textBaseline = "middle"
  lines.forEach(([label, n], i) => {
    const u = Math.max(0, Math.min(1, (s.t - i * 0.4) / 0.35)), y = top + 54 + i * 56
    if (u <= 0) return
    ctx.fillStyle = "#e2d6b6"; ctx.fillRect(l + 30, y + 27, w - 60, 2)
    ctx.globalAlpha = u; ctx.fillStyle = INK; ctx.textAlign = "left"; ctx.font = "600 27px ui-sans-serif, system-ui, sans-serif"; ctx.fillText(label, cx - w / 2 + 32, y)
    ctx.textAlign = "right"; ctx.font = "700 34px ui-sans-serif, system-ui, sans-serif"; ctx.fillText(n, cx + w / 2 - 32, y)
  })
  ctx.restore()
}

/** Gives the layer it drew in (null: in 2D), not laid yet, for what comes next to go on with (drawWorld): a view that is
 *  all factory is one batch. undefined: there is none in sight. */
export function drawFactories(ctx: Ctx, factories: Iterable<Factory>, camX: number, view: ViewRect, shotsOf: (id: string) => number, t: number, direct?: DirectView): GlLayer | null | undefined {
  let layer: GlLayer | null | undefined
  for (const o of factories) {
    const s = o.state, x = s.x - camX, y = s.y, X = (n: number) => x + n
    if (s.x + FACTORY_SIZE.w < view.x - 200 || s.x > view.x + view.w + 200) continue
    if (layer === undefined) layer = glLayer(ctx, direct)
    const q = new Brush(ctx, layer), l = view.x - camX - 200, r = view.x - camX + view.w + 200
    silhouette(q, X(FACTORY_CABIN.x), y - FACTORY_CABIN.high, s.eye, s.threw, t)
    drawDrive(q, s.machines, X, h => y - h, s.belts[2])
    FACTORY_MACHINES.forEach((m, i) => { if (X(m.x) > l && X(m.x) < r) drawMachine(q, i, s.machines[i], X(m.x), y - FACTORY_BELTS[m.floor].high, s.beat, t) })
    works(q, o, X, y)
    FACTORY_BELTS.forEach((b, i) => belt(q, X(b.l), X(b.r), y - b.high, s.belts[i], view, camX, i === 2 ? s.way : undefined))
    puddles(q, o, X, y, t)
    const by = y - FACTORY_BELTS[2].high
    for (const at of s.packs) pack(q, s.beat - at, X, y)
    for (const c of s.cans) if (s.beat - c.at - c.k * 0.4 >= 0) pack(q, s.beat - c.at - c.k * 0.4, X, y, "zombie")
    const inside = s.tucked * s.tucked * (3 - 2 * s.tucked) * PIG_IN, pigX = X(FACTORY_START + s.pig * (FACTORY_LID - FACTORY_START)) - inside
    if (s.tucked < 1 && pigX > l && pigX < r) drawPig(q, o, pigX, by, t)
    drawStations(q, o, X, y)
    press(q, o, X(FACTORY_LID), by, t)
    q.done()
    for (const w of s.workers) {
      const g: Guest = { id: w.id, body: w.body, x: w.x, face: w.face, state: LOOKS[w.state], look: w.state === "dance" ? "robot" : w.state === "guard" ? "tend" : undefined, t: w.t, seat: null, by: w.by }
      drawGuest(ctx, layer, g, X(w.x), y - FACTORY_BELTS[w.floor].high, s.beat, t, w.state === "walk" ? 170 : undefined)
    }
    for (const k of s.sparks) if (k.t >= 0) { const fade = Math.max(0, 1 - k.t / 2.6); q.glow(k.x - camX, k.y, 34, k.color, fade * 0.7); q.disc(k.x - camX, k.y, 9, k.color, fade) }
    cry(q, pigX, by, s.cry); q.done()
    if (s.phase === "done") { layer?.paint(); score(ctx, o, X(1400), y - 1090, shotsOf(o.id)) }
  }
  return layer
}
