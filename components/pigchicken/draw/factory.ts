// The Fábrica de mostarda on the canvas (lib/pigchicken/factory.ts): the belts going, the machines' mouths, teeth and
// levers, Pig on his way to the lid, the lift, the steam, the people at the machines and the score. In plain blocks for
// now: this is the line to be played, its look comes after. Everything here goes behind the zombies and the notes.
import { glLayer } from "./gl/layer"
import { drawGuest } from "./opera"
import {
  BELT_THICK, FACTORY_BELTS, FACTORY_CABIN, FACTORY_JET, FACTORY_LID, FACTORY_LIFT, FACTORY_MACHINES, FACTORY_SIZE, FACTORY_START, FACTORY_WALKWAY, MACHINE, PIG_STAGES, pigStage,
  type Factory, type Machine, type Worker,
} from "@/lib/pigchicken/factory"
import type { Guest, GuestState } from "@/lib/pigchicken/opera"
import type { ViewRect } from "@/lib/pigchicken/viewport"
import { t as tr } from "@/lib/i18n"

type Ctx = CanvasRenderingContext2D
const LIT = "#f2b632", COLD = "#8b939b", INK = "#24282c"
const LOOKS: Record<Worker["state"], GuestState> = { cured: "cured", walk: "seek", guard: "stand", grabbed: "grabbed", dance: "dance", leave: "flee" }

function belt(ctx: Ctx, l: number, r: number, y: number, gone: number, view: ViewRect, camX: number) {
  ctx.fillStyle = INK; ctx.beginPath(); ctx.roundRect(l, y, r - l, BELT_THICK, BELT_THICK / 2); ctx.fill()
  // its slats, and the rollers under it turning with it
  ctx.fillStyle = "#9aa1a8"
  const step = 46, off = ((gone % step) + step) % step, from = Math.max(l + 6, view.x - camX - 60), to = Math.min(r - 12, view.x - camX + view.w + 60)
  for (let x = l + off + Math.ceil((from - l - off) / step) * step; x < to; x += step) ctx.fillRect(x, y, 6, 7)
  ctx.strokeStyle = "#9aa1a8"; ctx.lineWidth = 3
  for (let x = l + 13; x < r; x += 118) {
    if (x < from - 20 || x > to + 20) continue
    const a = gone / 10
    ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 8, y + BELT_THICK / 2 + 2 - Math.sin(a) * 8); ctx.lineTo(x + Math.cos(a) * 8, y + BELT_THICK / 2 + 2 + Math.sin(a) * 8); ctx.stroke()
  }
}

function machine(ctx: Ctx, i: number, m: Machine, x: number, y: number, beat: number, t: number) {
  const top = y - MACHINE.high, my = y - MACHINE.mouth, pulse = m.on ? Math.max(0, 1 - (beat - Math.floor(beat)) * 2.4) : 0
  // crooked while it is out of time, straight and lit once it is in
  ctx.save(); ctx.translate(x, y); ctx.rotate(m.on ? 0 : Math.sin(t * 2.3 + i * 1.7) * 0.012 + (i % 2 ? 0.02 : -0.02)); ctx.scale(1, 1 + pulse * 0.02); ctx.translate(-x, -y)
  if (m.on) { ctx.fillStyle = `rgba(242,182,50,${0.35 + pulse * 0.4})`; ctx.beginPath(); ctx.roundRect(x - MACHINE.half - 7, top - 7, MACHINE.half * 2 + 14, MACHINE.high + 7, 14); ctx.fill() }
  ctx.fillStyle = m.on ? "#e2cf9c" : "#dfe4e9"; ctx.beginPath(); ctx.roundRect(x - MACHINE.half, top, MACHINE.half * 2, MACHINE.high, 10); ctx.fill()
  // the teeth of its gear, over the mouth
  for (let k = 0; k < MACHINE.teeth; k++) {
    const tx = x - 54 + k * 36, set = k < m.teeth, pop = set && k === m.teeth - 1 ? Math.max(0, 1 - m.hit * 4) : 0
    ctx.fillStyle = set ? LIT : COLD; ctx.fillRect(tx - 11 - pop * 4, top + 24 - pop * 4, 22 + pop * 8, 26 + pop * 8)
  }
  // the mouth
  const shake = m.spit < 0.3 ? Math.sin(m.spit * 70) * 6 * (1 - m.spit / 0.3) : 0, open = m.on ? 0.5 + pulse * 0.5 : m.open
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + shake, my, 46, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = open > 0 ? LIT : "#3a3f45"; ctx.beginPath(); ctx.arc(x + shake, my, 8 + 32 * open, 0, Math.PI * 2); ctx.fill()
  if (!open) { ctx.strokeStyle = COLD; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + shake - 30, my); ctx.lineTo(x + shake + 30, my); ctx.stroke() }
  ctx.restore()
  // the lever, up while it works
  const lx = x + MACHINE.lever, a = m.on ? -1.15 : 0.5
  ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(lx, y - 46); ctx.lineTo(lx + Math.cos(a) * 44, y - 46 + Math.sin(a) * 44); ctx.stroke()
  ctx.fillStyle = m.on ? LIT : "#b04a3c"; ctx.beginPath(); ctx.arc(lx + Math.cos(a) * 44, y - 46 + Math.sin(a) * 44, 10, 0, Math.PI * 2); ctx.fill()
  if (m.marked) { ctx.fillStyle = Math.sin(t * 12) > 0 ? "#ff5a4a" : "#6e2a24"; ctx.beginPath(); ctx.arc(x, top - 22, 13, 0, Math.PI * 2); ctx.fill() }
}

/** What each machine's work looks like, over its belt. */
function works(ctx: Ctx, o: Factory, X: (n: number) => number, y: number) {
  const s = o.state, m = (id: string) => { const i = FACTORY_MACHINES.findIndex(q => q.id === id); return { m: s.machines[i], def: FACTORY_MACHINES[i] } }
  const st = m("stamp"), down = st.m.on ? st.m.open : 0, sy = y - FACTORY_BELTS[0].high
  ctx.fillStyle = "#3f454b"; ctx.fillRect(X(st.def.x) - 12, sy - 300, 24, 60 + down * 210); ctx.fillStyle = st.m.on ? LIT : COLD; ctx.fillRect(X(st.def.x) - 120, sy - 250 + down * 214, 240, 32)
  ctx.fillStyle = m("press").m.on ? LIT : "#7f868d"; ctx.beginPath(); ctx.roundRect(X(FACTORY_LIFT.l), y - s.lift, FACTORY_LIFT.r - FACTORY_LIFT.l, 18, 6); ctx.fill()
  if (m("clock").m.on) { ctx.fillStyle = LIT; ctx.beginPath(); ctx.roundRect(X(FACTORY_WALKWAY.l), y - FACTORY_WALKWAY.high, FACTORY_WALKWAY.r - FACTORY_WALKWAY.l, 14, 5); ctx.fill() }
  const jy = y - FACTORY_BELTS[FACTORY_JET.floor].high, blow = s.jet < 0.7 ? 1 - s.jet / 0.7 : 0
  ctx.fillStyle = m("valve").m.on ? LIT : COLD; ctx.fillRect(X(FACTORY_JET.x) - FACTORY_JET.half, jy + BELT_THICK, FACTORY_JET.half * 2, 12)
  if (blow > 0) for (let i = 0; i < 7; i++) { const u = (i + s.jet * 7) / 7; ctx.fillStyle = `rgba(240,244,248,${0.4 * blow})`; ctx.beginPath(); ctx.arc(X(FACTORY_JET.x) + Math.sin(i * 2.4 + s.jet * 9) * 16, jy - u * 330, 22 + i * 5, 0, Math.PI * 2); ctx.fill() }
}

/** Pig, tied up as a sausage: a block for each thing they put on him. */
function pig(ctx: Ctx, o: Factory, x: number, y: number, t: number) {
  const s = o.state, stage = s.phase === "canned" ? PIG_STAGES : pigStage(s.pig), wag = Math.sin(t * 9) * (s.phase === "shift" || s.phase === "done" ? 7 : 3)
  if (s.phase === "canned" && s.t > 0.4) {
    // the can, rolling back
    ctx.save(); ctx.translate(x, y - 56); ctx.rotate(s.t > 1.2 ? (s.pig - 1) * (FACTORY_LID - FACTORY_START) / 56 : 0)
    ctx.fillStyle = "#c9ced3"; ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = "#7f868d"; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.stroke()
    ctx.fillStyle = "#f4a7a7"; ctx.beginPath(); ctx.ellipse(0, 0, 20, 15, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = "#a85a5e"; ctx.fillRect(-9, -5, 6, 10); ctx.fillRect(3, -5, 6, 10); ctx.restore()
    return
  }
  ctx.save(); ctx.translate(x, y)
  ctx.fillStyle = "#c9ced3"; ctx.fillRect(-74, -16, 148, 16) // the tray
  ctx.fillStyle = "#f4a7a7"; ctx.beginPath(); ctx.roundRect(-62, -76, 124, 62, 30); ctx.fill()
  ctx.beginPath(); ctx.arc(54, -74 + wag * 0.4, 32, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(34, -98); ctx.lineTo(42, -122 + wag); ctx.lineTo(56, -102); ctx.fill()
  ctx.fillStyle = "#e58a8f"; ctx.beginPath(); ctx.ellipse(76, -68 + wag * 0.4, 13, 11, 0, 0, Math.PI * 2); ctx.fill()
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(60, -84 + wag * 0.4, 4, 0, Math.PI * 2); ctx.fill()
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
    FACTORY_MACHINES.forEach((m, i) => { if (X(m.x) > view.x - camX - 200 && X(m.x) < view.x - camX + view.w + 200) machine(ctx, i, s.machines[i], X(m.x), y - FACTORY_BELTS[m.floor].high, s.beat, t) })
    works(ctx, o, X, y)
    FACTORY_BELTS.forEach((b, i) => belt(ctx, X(b.l), X(b.r), y - b.high, s.belts[i], view, camX))
    const by = y - FACTORY_BELTS[2].high
    // the lid over its place, and Pig
    ctx.fillStyle = "#c9ced3"; ctx.fillRect(X(FACTORY_LID) - 5, by - 300, 10, 60 + s.lid * 130); ctx.beginPath(); ctx.roundRect(X(FACTORY_LID) - 62, by - 246 + s.lid * 130, 124, 20, 8); ctx.fill()
    pig(ctx, o, X(FACTORY_START + s.pig * (FACTORY_LID - FACTORY_START)), by, t)
    for (const w of s.workers) {
      const g: Guest = { id: w.id, body: w.body, x: w.x, face: w.face, state: LOOKS[w.state], t: w.t, seat: null, by: w.by }
      drawGuest(ctx, layer, g, X(w.x), y - FACTORY_BELTS[w.floor].high, s.beat * 0.75, t, w.state === "walk" ? 170 : undefined)
    }
    layer?.paint()
    score(ctx, o, X(1400), y - 1090, shotsOf(o.id))
    for (const k of s.sparks) {
      if (k.t < 0) continue
      ctx.save(); ctx.globalAlpha *= Math.max(0, 1 - k.t / 2.6); ctx.fillStyle = k.color; ctx.beginPath(); ctx.arc(k.x - camX, k.y, 11, 0, Math.PI * 2); ctx.fill(); ctx.restore()
    }
  }
}
