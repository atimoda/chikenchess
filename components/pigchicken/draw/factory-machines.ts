// The eight machines of the Fábrica de mostarda (lib/pigchicken/factory.ts), each with the shape of what it does, the
// hatch the notes go in by, and the pipe to the wheel that moves Pig's belt. In plain shapes for now, on the 2D canvas.
import { FACTORY_BELTS, FACTORY_MACHINES, FACTORY_WHEEL, MACHINE, factoryPipe, type Machine, type MachineId } from "@/lib/pigchicken/factory"

type Ctx = CanvasRenderingContext2D
export const LIT = "#f2b632", COLD = "#8b939b", INK = "#24282c", STEEL = "#c9d0d6", RED = "#d9503f"
const DARK = "#59626b"

const bar = (ctx: Ctx, x: number, y: number, w: number, h: number, r = 0) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill() }
const disc = (ctx: Ctx, x: number, y: number, r: number) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill() }
const line = (ctx: Ctx, w: number, ...p: number[]) => { ctx.lineWidth = w; ctx.beginPath(); for (let i = 0; i < p.length; i += 2) ctx.lineTo(p[i], p[i + 1]); ctx.stroke() }

/** What each one is, over its body: the belt is at 0, up is less. go: how far its work has gone (beats; it stands while
 *  it is out of time) · kick: 1 on the beat, down to 0. */
type Work = { on: boolean; go: number; kick: number; open: number; t: number }
const WORKS: Record<MachineId, (ctx: Ctx, w: Work) => void> = {
  // a press for lids: two posts and a heavy stamp between them, that comes down over the belt
  stamp(ctx, { on, open }) {
    const down = on ? open : 0
    ctx.fillStyle = DARK; bar(ctx, -118, -286, 16, 286); bar(ctx, 102, -286, 16, 286); bar(ctx, -118, -300, 236, 20, 5)
    ctx.fillStyle = STEEL; bar(ctx, -11, -284, 22, 40 + down * 190)
    ctx.fillStyle = on ? LIT : COLD; bar(ctx, -98, -254 + down * 194, 196, 44, 6); ctx.fillStyle = INK; bar(ctx, -84, -212 + down * 194, 168, 9)
  },
  // two rolling pins, one on the other
  rollers(ctx, { on, go }) {
    for (const [y, way] of [[-206, 1], [-250, -1]]) {
      ctx.fillStyle = DARK; bar(ctx, -120, y - 7, 240, 14, 6)
      ctx.save(); ctx.fillStyle = on ? LIT : STEEL; ctx.beginPath(); ctx.roundRect(-96, y - 20, 192, 40, 12); ctx.fill(); ctx.clip()
      ctx.strokeStyle = on ? "#b87f12" : COLD; const off = (((go * way * 48) % 48) + 48) % 48
      for (let x = -144 + off; x < 144; x += 48) line(ctx, 9, x, y + 22, x + 26, y - 22)
      ctx.restore()
    }
  },
  // the pump of the lift: a beam that nods, its rod going down
  press(ctx, { on, go }) {
    const a = on ? Math.sin(go * Math.PI / 2) * 0.24 : 0.24, ex = Math.cos(a) * 104, ey = Math.sin(a) * 104
    ctx.strokeStyle = DARK; ctx.lineCap = "round"; line(ctx, 14, -36, -186, 0, -258, 36, -186)
    ctx.strokeStyle = STEEL; line(ctx, 9, ex, -258 + ey, 96, -120); line(ctx, 9, -ex, -258 - ey, -96, -120)
    ctx.strokeStyle = on ? LIT : COLD; line(ctx, 24, -ex, -258 - ey, ex, -258 + ey); ctx.fillStyle = INK; disc(ctx, 0, -258, 9)
    ctx.fillStyle = DARK; bar(ctx, 80, -150, 32, 150, 6); bar(ctx, -112, -150, 32, 150, 6)
  },
  // a clock, its hand jumping a mark each beat
  clock(ctx, { on, go, t }) {
    ctx.fillStyle = DARK; disc(ctx, 0, -238, 61); ctx.fillStyle = on ? "#fff3cf" : "#e6eaed"; disc(ctx, 0, -238, 51)
    ctx.strokeStyle = INK; ctx.lineCap = "butt"
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; line(ctx, k % 2 ? 4 : 8, Math.sin(a) * 37, -238 - Math.cos(a) * 37, Math.sin(a) * 47, -238 - Math.cos(a) * 47) }
    const a = on ? Math.floor(go) * Math.PI / 4 : 2.1 + (Math.sin(t * 6) > 0.6 ? 0.14 : 0)
    ctx.lineCap = "round"; ctx.strokeStyle = on ? "#b87f12" : COLD; line(ctx, 9, 0, -238, Math.sin(a) * 35, -238 - Math.cos(a) * 35); line(ctx, 9, 0, -238, 16, -222)
    ctx.fillStyle = INK; disc(ctx, 0, -238, 7)
  },
  // a board of bulbs, lit one after the other
  lamps(ctx, { on, go, t }) {
    ctx.fillStyle = INK; bar(ctx, -116, -286, 232, 104, 8)
    for (let k = 0; k < 14; k++) {
      const c = k % 7, r = k < 7 ? 0 : 1, lit = on ? Math.floor(go * 2) % 7 === (r ? 6 - c : c) : k === 3 && Math.sin(t * 9) > 0.5
      ctx.fillStyle = lit ? "#ffe27a" : on ? "#8a6a1e" : "#4a5159"; disc(ctx, -93 + c * 31, -258 + r * 48, 12)
    }
  },
  // a pipe with a red hand wheel on it
  valve(ctx, { on, go }) {
    ctx.fillStyle = DARK; bar(ctx, -120, -224, 240, 34, 6); bar(ctx, -22, -250, 44, 60, 4); bar(ctx, -120, -224, 34, 224, 6)
    ctx.save(); ctx.translate(0, -252); ctx.rotate(on ? go * Math.PI / 4 : 0.3); ctx.strokeStyle = on ? LIT : COLD; ctx.lineCap = "round"
    for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; line(ctx, 8, -Math.cos(a) * 40, -Math.sin(a) * 40, Math.cos(a) * 40, Math.sin(a) * 40) }
    ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(0, 0, 42, 0, Math.PI * 2); ctx.stroke(); ctx.restore()
  },
  // a tank of mustard under a bellows that breathes
  compressor(ctx, { on, kick }) {
    const top = -196 - (on ? 22 + kick * 58 : 18)
    ctx.fillStyle = DARK
    for (let k = 0; k < 4; k++) { const y0 = -196 + (top + 196) * k / 4, y1 = -196 + (top + 196) * (k + 1) / 4; ctx.beginPath(); ctx.moveTo(-62, y0); ctx.lineTo(-80, (y0 + y1) / 2); ctx.lineTo(-62, y1); ctx.lineTo(62, y1); ctx.lineTo(80, (y0 + y1) / 2); ctx.lineTo(62, y0); ctx.fill() }
    ctx.fillStyle = on ? LIT : COLD; bar(ctx, -78, top - 14, 156, 16, 5)
    // the glass of the tank, and how full it is
    for (const x of [-98, 62]) { ctx.fillStyle = INK; bar(ctx, x, -178, 36, 156, 16); ctx.fillStyle = "#e0a81e"; const h = on ? 128 - kick * 26 : 60; bar(ctx, x + 6, -28 - h, 24, h, 10) }
  },
  // a steam whistle on a boiler
  whistle(ctx, { on, open, t }) {
    ctx.fillStyle = DARK; bar(ctx, -9, -222, 18, 30); ctx.fillStyle = on ? LIT : COLD
    bar(ctx, -30, -236, 60, 14, 4); ctx.beginPath(); ctx.moveTo(-24, -244); ctx.lineTo(-24, -276); ctx.arc(0, -276, 24, Math.PI, 0); ctx.lineTo(24, -244); ctx.fill()
    if (!on || !open) return
    ctx.fillStyle = "#f3f6f8"; for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { ctx.globalAlpha = open * (0.85 - k * 0.18); disc(ctx, s * (40 + k * 24), -246 - k * 7 + Math.sin(t * 20 + k) * 3, 10 + k * 5) }
    ctx.globalAlpha = 1
  },
}

/** A machine: crooked and still while it is out of time, straight, lit and at work once it is in. */
export function drawMachine(ctx: Ctx, i: number, m: Machine, x: number, y: number, beat: number, t: number) {
  const { id } = FACTORY_MACHINES[i], my = -MACHINE.mouth, kick = m.on ? Math.max(0, 1 - (beat - Math.floor(beat)) * 2.4) : 0, open = m.on ? 0 : m.open
  // a zombie at it: it shakes; turned off: it drops with a clank, and gives a last puff
  const jolt = m.knock < 0.12 ? Math.sin(t * 64) * 5 : m.spit < 0.3 ? Math.sin(m.spit * 70) * 6 * (1 - m.spit / 0.3) : 0
  const fall = m.fell < 0.8 ? Math.exp(-m.fell * 5) * Math.cos(m.fell * 22) * 0.13 : 0
  ctx.save(); ctx.translate(x + jolt, y)
  if (!m.on) ctx.rotate(fall + Math.sin(t * 2.3 + i * 1.7) * 0.01 + (i % 2 ? 0.022 : -0.022))
  ctx.fillStyle = m.on ? "#ecd9a4" : "#dde2e7"
  if (id === "whistle" || id === "compressor") { ctx.beginPath(); ctx.roundRect(-MACHINE.half, -196, MACHINE.half * 2, 196, [90, 90, 8, 8]); ctx.fill() } else bar(ctx, -MACHINE.half, -190, MACHINE.half * 2, 190, 8)
  // the hatch: two doors that part on its beats, light inside
  const gap = 34 * open
  ctx.fillStyle = INK; bar(ctx, -58, my - 40, 116, 80, 8)
  if (open > 0) { ctx.fillStyle = LIT; ctx.fillRect(-50, my - gap, 100, gap * 2) }
  if (open < 1) { ctx.fillStyle = m.on ? "#b87f12" : COLD; ctx.fillRect(-50, my - 34, 100, 34 - gap - 1); ctx.fillRect(-50, my + gap + 1, 100, 34 - gap - 1) }
  // the notes it holds, four of them: hollows until one gets in
  for (let k = 0; k < MACHINE.teeth; k++) {
    const nx = -48 + k * 29, set = k < m.teeth, size = 1 + (set && k === m.teeth - 1 ? Math.max(0, 1 - m.hit * 4) * 0.7 : 0)
    ctx.save(); ctx.translate(nx, -52 - (set ? kick * 4 : 0)); ctx.scale(size, size)
    ctx.fillStyle = ctx.strokeStyle = set ? "#e09a10" : "#b3bbc2"; ctx.beginPath(); ctx.ellipse(0, 0, 10, 7.5, -0.4, 0, Math.PI * 2); ctx.fill(); line(ctx, 4, 8, -3, 8, -27, 15, -21); ctx.restore()
  }
  WORKS[id](ctx, { on: m.on, go: beat, kick, open: m.open, t })
  if (m.fell < 1.1) for (let k = 0; k < 5; k++) { const u = m.fell / 1.1; ctx.fillStyle = `rgba(70,76,82,${0.6 * (1 - u)})`; disc(ctx, -44 + k * 22 + Math.sin(k * 2 + u * 5) * 10, -200 - u * (90 + k * 14), 14 + u * 26) }
  if (m.marked) { ctx.fillStyle = Math.sin(t * 12) > 0 ? "#ff5a4a" : "#6e2a24"; disc(ctx, 0, -308, 13) }
  ctx.restore()
}

const PIPES = FACTORY_MACHINES.map((_, i) => factoryPipe(i))
const PIPE_SPEED = 1500
/** The mustard in each machine's pipe, running from it to the wheel as it gets in time, and the wheel itself: a wedge
 *  for each machine that is pulling Pig back, turning the way his belt goes. X, Y: from the factory's own measures. */
export function drawDrive(ctx: Ctx, machines: readonly Machine[], X: (x: number) => number, Y: (high: number) => number, gone: number) {
  ctx.lineJoin = "round"; ctx.lineCap = "round"
  const full = machines.map((m, i) => {
    if (!m.on) return false
    let left = m.since * PIPE_SPEED, [px, ph] = PIPES[i][0]
    ctx.strokeStyle = LIT; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(X(px), Y(ph))
    for (const [nx, nh] of PIPES[i].slice(1)) {
      const d = Math.hypot(nx - px, nh - ph), u = Math.min(1, left / d)
      px += (nx - px) * u; ph += (nh - ph) * u; ctx.lineTo(X(px), Y(ph)); left -= d
      if (left <= 0) break
    }
    ctx.stroke()
    if (left > 0) return true
    ctx.fillStyle = "#ffe27a"; disc(ctx, X(px), Y(ph), 13)
    return false
  })
  const { x, high, r } = FACTORY_WHEEL, n = full.filter(Boolean).length
  ctx.save(); ctx.translate(X(x), Y(high))
  // the strap down to the belt
  ctx.strokeStyle = DARK; line(ctx, 8, -r + 14, 0, -26, high - FACTORY_BELTS[2].high - 12); line(ctx, 8, r - 14, 0, 26, high - FACTORY_BELTS[2].high - 12)
  ctx.rotate(gone / r); ctx.fillStyle = INK; disc(ctx, 0, 0, r)
  for (let k = 0; k < machines.length; k++) { ctx.fillStyle = k < n ? LIT : DARK; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r - 9, k * Math.PI / 4 + 0.05, (k + 1) * Math.PI / 4 - 0.05); ctx.fill() }
  ctx.fillStyle = INK; disc(ctx, 0, 0, 20); ctx.restore()
}
