// The eight machines of the Fábrica de mostarda (lib/pigchicken/factory.ts), each with the shape of what it does, the
// hatch the notes go in by, and the pipe to the wheel that moves Pig's belt. Grey enamel while it is out of time; mustard
// yellow, lit and at work once it is in. Drawn with a Brush (brush.ts), so it is one drawing for WebGL and for 2D.
import { FACTORY_BELTS, FACTORY_MACHINES, FACTORY_WHEEL, MACHINE, factoryPipe, type Machine, type MachineId } from "@/lib/pigchicken/factory"
import { stamp, type Brush, type Stamp } from "./brush"

type Ctx = CanvasRenderingContext2D
export const LIT = "#f2b632", GLOW = "#ffc95a", INK = "#1d2126", STEEL = "#c3ccd2", RED = "#d9503f", IRON = "#4d565e", SMOKE = "#e9eef2"
const MUSTARD = "#e8ae1f", BRIGHT = "#ffe9a8"

// how each enamel goes: its light, its face, its shade, its edge
type Enamel = readonly [light: string, face: string, shade: string, edge: string]
const GREY: Enamel = ["#a9b4b8", "#87939a", "#5f6b73", "#39424a"], YELLOW: Enamel = ["#fdeab4", "#f1cd74", "#c48f33", "#7a5416"]
export function across(g: Ctx, l: number, r: number, [light, face, shade]: readonly string[]) { const q = g.createLinearGradient(l, 0, r, 0); q.addColorStop(0, light); q.addColorStop(0.18, face); q.addColorStop(0.72, face); q.addColorStop(1, shade); return q }
export function down(g: Ctx, t: number, b: number, [light, face, shade]: readonly string[]) { const q = g.createLinearGradient(0, t, 0, b); q.addColorStop(0, light); q.addColorStop(0.35, face); q.addColorStop(1, shade); return q }
export const bar = (g: Ctx, x: number, y: number, w: number, h: number, r: number | number[] = 0) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
export const disc = (g: Ctx, x: number, y: number, r: number) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
export const line = (g: Ctx, w: number, color: string, ...p: number[]) => { g.lineWidth = w; g.strokeStyle = color; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke() }
const rivets = (g: Ctx, color: string, ...p: number[]) => { for (let i = 0; i < p.length; i += 2) { g.fillStyle = "rgba(0,0,0,.28)"; disc(g, p[i] + 0.8, p[i + 1] + 1.2, 3.4); g.fillStyle = color; disc(g, p[i], p[i + 1], 3) } }
/** The same piece out of time and in time. */
type Pair = readonly [off: Stamp, on: Stamp]
const pair = (l: number, t: number, r: number, b: number, paint: (g: Ctx, e: Enamel, on: boolean) => void): Pair => [stamp(l, t, r, b, g => paint(g, GREY, false)), stamp(l, t, r, b, g => paint(g, YELLOW, true))]

const H = MACHINE.half, MOUTH = -MACHINE.mouth
const body = (round: boolean) => pair(-H - 6, -200, H + 6, 2, (g, e) => {
  const top = round ? -196 : -190, r = round ? [88, 88, 5, 5] : [12, 12, 5, 5]
  g.fillStyle = e[3]; bar(g, -H - 3, top - 3, H * 2 + 6, -top + 3, r)
  g.fillStyle = across(g, -H, H, e); bar(g, -H, top, H * 2, -top - 2, r)
  // its lit edge, a panel round the hatch and the foot it stands on
  g.save(); g.beginPath(); g.roundRect(-H, top, H * 2, -top, r); g.clip()
  g.strokeStyle = e[0]; g.lineWidth = 7; g.globalAlpha = 0.85; g.beginPath(); g.roundRect(-H + 1, top + 1, H * 2 + 14, -top + 30, r); g.stroke(); g.globalAlpha = 1
  g.fillStyle = e[2]; g.globalAlpha = 0.5; bar(g, -78, -178, 156, 142, 14); g.globalAlpha = 1; g.fillStyle = e[1]; bar(g, -76, -176, 152, 137, 12)
  g.fillStyle = e[3]; g.fillRect(-H, -17, H * 2, 17); g.fillStyle = e[2]; g.fillRect(-H, -20, H * 2, 4)
  g.restore()
  rivets(g, e[0], -92, -34, 92, -34, ...(round ? [-90, -94, 90, -94] : [-92, -176, 92, -176, -92, -104, 92, -104]))
})
const BODY = body(false), ROUND = body(true)

// the hatch: a dark mouth in a thick frame, and the two halves of its door
const FRAME = pair(-64, MOUTH - 46, 64, MOUTH + 46, (g, e, on) => {
  g.fillStyle = e[3]; bar(g, -62, MOUTH - 44, 124, 88, 12); g.fillStyle = on ? "#a8741c" : "#4b555d"; bar(g, -60, MOUTH - 42, 120, 84, 11); g.fillStyle = "#14171b"; bar(g, -52, MOUTH - 35, 104, 70, 6)
})
const DOOR = pair(-50, -34, 50, 0, (g, e) => {
  g.fillStyle = down(g, -34, 0, e); g.fillRect(-50, -34, 100, 33.5); g.fillStyle = e[3]; g.fillRect(-50, -3, 100, 3)
  g.fillStyle = e[2]; bar(g, -18, -14, 36, 6, 3); g.strokeStyle = e[2]; g.lineWidth = 2; g.strokeRect(-46, -30, 92, 24)
})
// a note: a hollow in the enamel, or a lamp
const note = (g: Ctx) => { g.beginPath(); g.ellipse(0, 0, 10, 7.5, -0.4, 0, Math.PI * 2); g.fill(); g.lineWidth = 4; g.beginPath(); g.moveTo(8, -3); g.lineTo(8, -27); g.quadraticCurveTo(10, -20, 16, -17); g.stroke() }
const HOLLOW = stamp(-16, -34, 22, 14, g => { g.translate(0, 1.5); g.fillStyle = g.strokeStyle = "rgba(255,255,255,.35)"; note(g); g.translate(0, -1.5); g.fillStyle = g.strokeStyle = "#59656d"; note(g) })
const NOTE = stamp(-16, -34, 22, 14, g => { g.fillStyle = g.strokeStyle = "#8c4a06"; g.save(); g.translate(1.5, 2); note(g); g.restore(); g.fillStyle = g.strokeStyle = "#e8860c"; note(g); g.fillStyle = "#ffd98a"; g.beginPath(); g.ellipse(-3, -2.5, 4, 2.4, -0.4, 0, Math.PI * 2); g.fill() })

/** What each one is, over its body: the belt is at 0, up is less. go: how far its work has gone (beats) · kick: 1 on the
 *  beat, down to 0 · n: 1 in time, 0 out of it. */
type Work = { on: boolean; n: 0 | 1; go: number; kick: number; open: number; t: number }
const iron = (g: Ctx, x: number, y: number, w: number, h: number, r = 4) => { g.fillStyle = INK; bar(g, x - 2, y - 2, w + 4, h + 4, r + 2); g.fillStyle = w < h ? across(g, x, x + w, ["#7d8890", "#5a646c", "#3d464d"]) : down(g, y, y + h, ["#7d8890", "#5a646c", "#3d464d"]); bar(g, x, y, w, h, r) }

const GANTRY = stamp(-126, -312, 126, 4, g => { for (const s of [-1, 1]) { iron(g, s * 110 - 9, -290, 18, 288, 3); g.fillStyle = INK; bar(g, s * 110 - 15, -10, 30, 10, 2) } iron(g, -122, -306, 244, 24, 6); rivets(g, "#9aa5ac", -110, -294, 110, -294, -40, -294, 40, -294) })
const RAM = pair(-102, -26, 102, 36, (g, e) => { g.fillStyle = e[3]; bar(g, -100, -24, 200, 50, 9); g.fillStyle = down(g, -22, 24, e); bar(g, -98, -22, 196, 46, 8); g.fillStyle = e[3]; for (const x of [-72, -24, 24, 72]) { g.beginPath(); g.moveTo(x - 12, -8); g.lineTo(x, 4); g.lineTo(x + 12, -8); g.lineTo(x + 12, 2); g.lineTo(x, 14); g.lineTo(x - 12, 2); g.fill() } g.fillStyle = INK; bar(g, -88, 24, 176, 11, [0, 0, 5, 5]) })

const PINS = stamp(-128, -14, 128, 14, g => { iron(g, -122, -8, 244, 16, 7) })
const TURNS = 8
const rolls = (on: boolean) => Array.from({ length: TURNS }, (_, k) => stamp(-100, -24, 100, 24, g => {
  const e = on ? YELLOW : GREY
  g.fillStyle = e[3]; bar(g, -99, -23, 198, 46, 15); g.save(); g.beginPath(); g.roundRect(-96, -20, 192, 40, 12); g.clip(); g.fillStyle = e[1]; g.fillRect(-96, -20, 192, 40)
  for (let x = -144 + k * 48 / TURNS; x < 144; x += 48) line(g, 10, e[2], x, 24, x + 26, -24)
  const q = g.createLinearGradient(0, -20, 0, 20); q.addColorStop(0, "rgba(255,255,255,.28)"); q.addColorStop(0.3, "rgba(255,255,255,.12)"); q.addColorStop(0.55, "rgba(0,0,0,0)"); q.addColorStop(1, "rgba(0,0,0,.36)"); g.fillStyle = q; g.fillRect(-96, -20, 192, 40); g.restore()
}))
const ROLLS = [rolls(false), rolls(true)]

const TRESTLE = stamp(-124, -276, 124, 4, g => {
  for (const s of [-1, 1]) { line(g, 18, INK, s * 40, -188, 0, -258); line(g, 13, "#5a646c", s * 40, -188, 0, -258); iron(g, s * 98 - 17, -150, 34, 148, 7); g.fillStyle = "#8f9aa1"; bar(g, s * 98 - 20, -156, 40, 12, 4) }
})
const BEAM = pair(-124, -20, 124, 20, (g, e) => {
  g.fillStyle = e[3]; g.beginPath(); g.moveTo(-108, -12); g.lineTo(0, -19); g.lineTo(108, -12); g.arc(108, 0, 12, -Math.PI / 2, Math.PI / 2); g.lineTo(0, 19); g.lineTo(-108, 12); g.arc(-108, 0, 12, Math.PI / 2, Math.PI * 1.5); g.fill()
  g.fillStyle = down(g, -16, 16, e); g.beginPath(); g.moveTo(-107, -9); g.lineTo(0, -16); g.lineTo(107, -9); g.arc(107, 0, 9, -Math.PI / 2, Math.PI / 2); g.lineTo(0, 16); g.lineTo(-107, 9); g.arc(-107, 0, 9, Math.PI / 2, Math.PI * 1.5); g.fill()
  g.fillStyle = e[3]; for (const x of [-62, 62]) { g.beginPath(); g.ellipse(x, 0, 20, 5, 0, 0, Math.PI * 2); g.fill() } g.fillStyle = INK; disc(g, 0, 0, 12); g.fillStyle = "#9aa5ac"; disc(g, 0, 0, 6); g.fillStyle = INK; disc(g, 104, 0, 5); disc(g, -104, 0, 5)
})

const CLOCK = pair(-68, -70, 68, 68, (g, e, on) => {
  // two bells and what strikes them, then the dial
  for (const s of [-1, 1]) { g.save(); g.rotate(s * 0.55); g.fillStyle = e[3]; g.beginPath(); g.arc(0, -56, 17, Math.PI, 0); g.fill(); g.fillStyle = e[1]; g.beginPath(); g.arc(0, -58, 13, Math.PI, 0); g.fill(); g.restore() }
  g.fillStyle = e[3]; disc(g, 0, 0, 62); g.fillStyle = across(g, -59, 59, e); disc(g, 0, 0, 59); g.fillStyle = e[3]; disc(g, 0, 0, 51); g.fillStyle = on ? "#fff6d8" : "#c9d1d5"; disc(g, 0, 0, 48)
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; line(g, k % 2 ? 4 : 7, INK, Math.sin(a) * 36, -Math.cos(a) * 36, Math.sin(a) * 42, -Math.cos(a) * 42) }
})

const BOARD = stamp(-124, -294, 124, -180, g => { iron(g, -118, -290, 236, 106, 12); g.fillStyle = "#15191d"; bar(g, -108, -280, 216, 86, 7); for (let k = 0; k < 14; k++) { g.fillStyle = "#2c343a"; disc(g, -90 + (k % 7) * 30, -258 + (k < 7 ? 0 : 1) * 42, 13.5) } })
const BULB = [stamp(-14, -14, 14, 14, g => { g.fillStyle = "#4a545b"; disc(g, 0, 0, 11); g.fillStyle = "#77838b"; disc(g, -3, -4, 3) }), stamp(-14, -14, 14, 14, g => { g.fillStyle = "#8a6420"; disc(g, 0, 0, 11); g.fillStyle = "#c79a45"; disc(g, -3, -4, 3.4) }), stamp(-14, -14, 14, 14, g => { g.fillStyle = "#ffd766"; disc(g, 0, 0, 12); g.fillStyle = "#fffbe6"; disc(g, 0, 0, 7.5) })]

const STEAMPIPE = stamp(-134, -262, 130, 4, g => {
  g.lineCap = "butt"; for (const [w, c] of [[38, INK], [33, "#5a646c"], [9, "#87939a"]] as const) { g.save(); if (w === 9) g.translate(-6, -7); g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(-104, 2); g.lineTo(-104, -176); g.quadraticCurveTo(-104, -207, -72, -207); g.lineTo(w === 9 ? 122 : 116, -207); g.stroke(); g.restore() }
  for (const x of [-46, 40, 108]) iron(g, x, -231, 14, 48, 3); iron(g, -128, -64, 48, 14, 3); iron(g, -14, -256, 28, 34, 3)
})
const HANDWHEEL = pair(-54, -54, 54, 54, (g, e) => {
  for (const [w, c] of [[15, e[3]], [9.5, e[1]]] as const) { for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; line(g, w - 3, c, -Math.cos(a) * 40, -Math.sin(a) * 40, Math.cos(a) * 40, Math.sin(a) * 40) } g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(0, 0, 42, 0, Math.PI * 2); g.stroke() }
  g.lineWidth = 3; g.strokeStyle = e[0]; g.beginPath(); g.arc(0, 0, 44, Math.PI * 1.05, Math.PI * 1.6); g.stroke(); g.fillStyle = e[3]; disc(g, 0, 0, 11); g.fillStyle = e[0]; disc(g, 0, 0, 6)
})

// (it is 100 high as it is painted, and stretched to where the bellows is)
const BELLOWS = stamp(-90, -104, 90, 4, g => {
  for (let k = 0; k < 4; k++) { const t = -100 + k * 25, m = t + 12.5; g.fillStyle = down(g, t, t + 25, ["#8a5a3e", "#6a4330", "#33201a"]); g.beginPath(); g.moveTo(-60, t); g.lineTo(-84, m); g.lineTo(-60, t + 25); g.lineTo(60, t + 25); g.lineTo(84, m); g.lineTo(60, t); g.fill() }
})
const LID = pair(-86, -14, 86, 12, (g, e) => { g.fillStyle = e[3]; bar(g, -82, -11, 164, 21, 8); g.fillStyle = down(g, -9, 8, e); bar(g, -80, -9, 160, 17, 7); g.fillStyle = e[3]; bar(g, -16, -13, 32, 5, 2) })
const TUBE = stamp(-22, -184, 22, -14, g => { g.fillStyle = INK; bar(g, -19, -181, 38, 162, 19); g.fillStyle = "#2b3238"; bar(g, -14, -176, 28, 152, 14) })
const SHINE = stamp(-22, -184, 22, -14, g => { line(g, 4, "rgba(255,255,255,.5)", -7, -164, -7, -44); g.fillStyle = "#8f9aa1"; bar(g, -20, -184, 40, 11, 4); bar(g, -20, -25, 40, 11, 4) })

const FLUTE = pair(-40, -312, 40, -184, (g, e) => {
  iron(g, -9, -224, 18, 36, 3); g.fillStyle = e[3]; bar(g, -32, -240, 64, 18, 6); g.fillStyle = across(g, -30, 30, e); bar(g, -30, -238, 60, 14, 5)
  g.fillStyle = e[3]; bar(g, -26, -304, 52, 61, [26, 26, 3, 3]); g.fillStyle = across(g, -23, 23, e); bar(g, -23, -301, 46, 55, [23, 23, 2, 2]); g.fillStyle = INK; bar(g, -17, -256, 34, 8, 2); g.fillStyle = e[3]; disc(g, 0, -305, 5)
})

const WORKS: Record<MachineId, (q: Brush, w: Work) => void> = {
  // a press for lids: two posts and a heavy stamp between them, that comes down over the belt
  stamp(q, { on, n, open }) { const low = on ? open * 194 : 0; q.rect(-10, -288, 20, 46 + low, STEEL); q.rect(-10, -288, 5, 46 + low, "#eef2f4"); q.put(GANTRY); q.put(RAM[n], 0, -236 + low) },
  // two rolling pins, one on the other
  rollers(q, { on, n, go }) {
    for (const [y, way] of [[-206, 1], [-250, -1]]) { q.put(PINS, 0, y); const k = on ? Math.floor(go * way * TURNS) : 0; q.put(ROLLS[n][((k % TURNS) + TURNS) % TURNS], 0, y) }
  },
  // the pump of the lift: a beam that nods, its rods going down
  press(q, { on, n, go }) {
    const a = on ? Math.sin(go * Math.PI / 2) * 0.24 : 0.24, ex = Math.cos(a) * 104, ey = Math.sin(a) * 104
    for (const s of [-1, 1]) { q.line(11, INK, s * ex, -258 + s * ey, s * 97, -140); q.line(7, STEEL, s * ex, -258 + s * ey, s * 97, -140) }
    q.put(TRESTLE); q.at(0, -258, () => q.put(BEAM[n]), a)
  },
  // a clock, its hand jumping a mark each beat
  clock(q, { on, n, go, t }) {
    const a = on ? Math.floor(go) * Math.PI / 4 : 2.1 + (Math.sin(t * 6) > 0.6 ? 0.14 : 0), color = on ? "#b0590c" : IRON
    if (on) q.glow(0, -238, 120, GLOW, 0.3)
    q.put(CLOCK[n], 0, -238); q.line(8, INK, 0, -238, 16, -222); q.line(8, color, 0, -238, Math.sin(a) * 33, -238 - Math.cos(a) * 33); q.disc(0, -238, 7, INK); q.disc(0, -238, 3, STEEL)
  },
  // a board of bulbs, lit one after the other
  lamps(q, { on, n, go, t }) {
    q.put(BOARD)
    for (let k = 0; k < 14; k++) {
      const c = k % 7, r = k < 7 ? 0 : 1, lit = on ? Math.floor(go * 2) % 7 === (r ? 6 - c : c) : k === 3 && Math.sin(t * 9) > 0.5, x = -90 + c * 30, y = -258 + r * 42
      q.put(BULB[lit ? 2 : n], x, y); if (lit) q.glow(x, y, 44, GLOW, 0.75)
    }
  },
  // a pipe with a hand wheel on it
  valve(q, { on, n, go }) { q.put(STEAMPIPE); q.at(0, -252, () => q.put(HANDWHEEL[n]), on ? go * Math.PI / 4 : 0.3) },
  // a tank of mustard under a bellows that breathes
  compressor(q, { on, n, kick }) {
    const high = on ? 24 + kick * 56 : 20
    q.at(0, -192, () => q.put(BELLOWS), 0, 1, high / 100); q.put(LID[n], 0, -196 - high)
    for (const x of [-84, 84]) { const h = on ? 124 - kick * 26 : 54; q.put(TUBE, x); q.line(21, MUSTARD, x, -38, x, -38 - Math.max(1, h - 20)); q.oval(x, -46 - Math.max(1, h - 20), 9, 3, BRIGHT, 0.7); q.put(SHINE, x) }
  },
  // a steam whistle on a boiler
  whistle(q, { on, n, open, t }) {
    q.put(FLUTE[n])
    if (on && open) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) q.glow(s * (40 + k * 26), -252 - k * 7 + Math.sin(t * 20 + k) * 3, 26 + k * 13, SMOKE, open * (0.9 - k * 0.17))
  },
}

/** A machine: crooked and still while it is out of time, straight, lit and at work once it is in. */
export function drawMachine(q: Brush, i: number, m: Machine, x: number, y: number, beat: number, t: number) {
  const { id } = FACTORY_MACHINES[i], n = m.on ? 1 : 0, kick = m.on ? Math.max(0, 1 - (beat - Math.floor(beat)) * 2.4) : 0, open = m.on ? 0 : m.open, shell = id === "whistle" || id === "compressor" ? ROUND : BODY
  // a zombie at it: it shakes; turned off: it drops with a clank, and gives a last puff
  const jolt = m.knock < 0.12 ? Math.sin(t * 64) * 5 : m.spit < 0.3 ? Math.sin(m.spit * 70) * 6 * (1 - m.spit / 0.3) : 0
  const fall = m.fell < 0.8 ? Math.exp(-m.fell * 5) * Math.cos(m.fell * 22) * 0.13 : 0
  if (m.on) q.glow(x, y - 130, 250, GLOW, 0.2 + kick * 0.08)
  q.at(x + jolt, y, () => {
    q.put(shell[n])
    if (m.on && m.since < 0.5) q.put(shell[0], 0, 0, 1 - m.since / 0.5)
    // the hatch: two doors that part on its beats, light inside
    const gap = 34 * open
    q.put(FRAME[n])
    if (open > 0) { q.rect(-50, MOUTH - gap, 100, gap * 2, GLOW); q.rect(-50, MOUTH - gap * 0.45, 100, gap * 0.9, "#fff3c9") }
    if (open < 1) { const k = 1 - open; q.at(0, MOUTH - gap, () => q.put(DOOR[n]), 0, 1, k); q.at(0, MOUTH + gap, () => q.put(DOOR[n]), 0, 1, -k) }
    if (open > 0) q.glow(0, MOUTH, 128, GLOW, open * 0.6)
    // the notes it holds, four of them: hollows until one gets in
    for (let k = 0; k < MACHINE.teeth; k++) {
      const set = k < m.teeth, size = 1 + (set && k === m.teeth - 1 ? Math.max(0, 1 - m.hit * 4) * 0.7 : 0)
      if (set && !m.on) q.glow(-48 + k * 30, -56, 34, GLOW, 0.6)
      q.at(-48 + k * 30, -52 - (set ? kick * 4 : 0), () => q.put(set ? NOTE : HOLLOW), 0, size)
    }
    WORKS[id](q, { on: m.on, n, go: beat, kick, open: m.open, t })
    if (m.fell < 1.1) for (let k = 0; k < 5; k++) { const u = m.fell / 1.1; q.glow(-44 + k * 22 + Math.sin(k * 2 + u * 5) * 10, -200 - u * (90 + k * 14), 26 + u * 48, "#59616a", 0.9 * (1 - u)) }
    if (m.marked) { const lit = Math.sin(t * 12) > 0; q.disc(0, -322, 15, INK); q.disc(0, -322, 11, lit ? "#ff5a4a" : "#6e2a24"); if (lit) q.glow(0, -322, 60, "#ff5a4a", 0.7) }
  }, m.on ? 0 : fall + Math.sin(t * 2.3 + i * 1.7) * 0.01 + (i % 2 ? 0.022 : -0.022))
}

const PIPES = FACTORY_MACHINES.map((_, i) => factoryPipe(i))
const PIPE_SPEED = 1500, { x: WX, high: WHIGH, r: WR } = FACTORY_WHEEL
const wedge = (on: boolean) => stamp(-4, 0, WR, WR, g => {
  g.beginPath(); g.moveTo(16, 7); g.arc(0, 0, WR - 12, 0.1, Math.PI / 4 - 0.1); g.closePath(); g.lineWidth = 6
  g.fillStyle = g.strokeStyle = on ? LIT : "#4a545b"; g.stroke(); g.fill(); g.strokeStyle = on ? BRIGHT : "#66727a"; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, WR - 13, 0.14, Math.PI / 4 - 0.14); g.stroke()
})
const WEDGE = [wedge(false), wedge(true)]
const RIM = stamp(-WR - 4, -WR - 4, WR + 4, WR + 4, g => { g.fillStyle = INK; disc(g, 0, 0, WR + 2); g.fillStyle = "#6f7b83"; disc(g, 0, 0, WR - 1); g.fillStyle = "#23292e"; disc(g, 0, 0, WR - 7) })
const HUB = stamp(-24, -24, 24, 24, g => { g.fillStyle = INK; disc(g, 0, 0, 21); g.fillStyle = "#87939a"; disc(g, 0, 0, 16); g.fillStyle = "#4a545b"; for (let k = 0; k < 4; k++) disc(g, Math.cos(k * Math.PI / 2) * 10, Math.sin(k * Math.PI / 2) * 10, 2.4) })
/** The mustard in each machine's pipe, running from it to the wheel as it gets in time, and the wheel itself: a wedge
 *  for each machine that is pulling Pig back, turning the way his belt goes. X, Y: from the factory's own measures. */
export function drawDrive(q: Brush, machines: readonly Machine[], X: (x: number) => number, Y: (high: number) => number, gone: number) {
  let full = 0
  machines.forEach((m, i) => {
    if (!m.on) return
    let left = m.since * PIPE_SPEED, [px, ph] = PIPES[i][0]
    for (const [nx, nh] of PIPES[i].slice(1)) {
      const d = Math.hypot(nx - px, nh - ph), u = Math.min(1, left / d), ex = px + (nx - px) * u, eh = ph + (nh - ph) * u
      q.line(8, MUSTARD, X(px), Y(ph), X(ex), Y(eh)); px = ex; ph = eh; left -= d
      if (left <= 0) break
    }
    if (left > 0) { full++; return }
    q.glow(X(px), Y(ph), 44, GLOW, 0.8); q.disc(X(px), Y(ph), 12, BRIGHT)
  })
  // the strap down to the belt, and the wheel
  const low = WHIGH - FACTORY_BELTS[2].high - 12
  if (full) q.glow(X(WX), Y(WHIGH), 190, GLOW, 0.05 * full)
  for (const s of [-1, 1]) { q.line(12, INK, X(WX) + s * (WR - 14), Y(WHIGH), X(WX) + s * 26, Y(WHIGH) + low); q.line(7, "#5a646c", X(WX) + s * (WR - 14), Y(WHIGH), X(WX) + s * 26, Y(WHIGH) + low) }
  q.put(RIM, X(WX), Y(WHIGH))
  for (let k = 0; k < machines.length; k++) q.at(X(WX), Y(WHIGH), () => q.put(WEDGE[k < full ? 1 : 0]), gone / WR + k * Math.PI / 4)
  q.put(HUB, X(WX), Y(WHIGH))
}
