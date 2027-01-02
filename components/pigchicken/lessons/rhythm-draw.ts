// Two of the games in time, drawn: A roda da clave and A carreta de duas rodas. The other two: step-draw.ts.
import { CLAVE_LAMP, CLAVE_STEPS, clavePattern } from "@/lib/pigchicken/lessons/clave"
import { POLY_MARK, minePoly, polyPattern, wheelsOf } from "@/lib/pigchicken/lessons/poly"
import { bpmOf, lapTime, stepNow, type Pattern } from "@/lib/pigchicken/lessons/rhythm"
import { drawCouples } from "./dance-floor"
import { drawCount } from "./turn"
import { INK, Pen, box, disc, ease, glowOf, hopOf, poly, text } from "./pen"
import { fallenOf, type LessonDraw, type View } from "./view"

const runs = (o: View) => o.s.phase === "show" || o.s.phase === "play"
/** Where the lap is, in steps; still when nothing runs. */
const head = (o: View, p: Pattern) => runs(o) || o.s.phase === "won" || o.s.phase === "clear" ? stepNow(p, Math.max(0, o.s.phase === "clear" ? o.s.t - 0.35 : o.s.t)) : -1
const seesAll = (o: View) => o.edited || o.c.lit || o.s.phase === "show" || o.s.phase === "clear"

// ---------- A roda da clave ----------
const WHEEL = { x: 550, y: 262, r: 186 }
// "BPM: 140" over the sticks when the speed changes, the number going from the one to the other
const TEMPO = { wait: 0.3, run: 1.1, hold: 2.8, fade: 0.5 }
const tempos = new WeakMap<object, { from: number; to: number; at: number }>()
function drawTempo(p: Pen, o: View) {
  const bpm = bpmOf(o.v, o.s.round), was = tempos.get(o.s)
  if (!was || o.edited) { if (was?.to !== bpm || was.at > 0) tempos.set(o.s, { from: bpm, to: bpm, at: -99 }); return }
  if (was.to !== bpm) { was.from = was.to; was.to = bpm; was.at = o.time }
  const age = o.time - was.at
  if (was.from === was.to || age >= TEMPO.hold + TEMPO.fade) return
  const u = ease((age - TEMPO.wait) / TEMPO.run), n = Math.round(was.from + (was.to - was.from) * u), going = u > 0 && u < 1
  const alpha = Math.min(1, age / 0.15, (TEMPO.hold + TEMPO.fade - age) / TEMPO.fade), x = WHEEL.x + o.shake, y = WHEEL.y - 84
  p.put("clave-bpm", 110, 44, g => text(g, "BPM:", 0, 0, 30, "#fff3dc", { edge: "#6d1f2b" }), x - 36, y, { alpha })
  p.put(`clave-bpm:${n}`, 100, 50, g => text(g, String(n), 0, 0, 34, "#ffd24a", { edge: "#6d1f2b" }), x + 42, y, { alpha, k: going ? 1.12 : 1 })
}
export const drawClave: LessonDraw = (p, o) => {
  const pat = clavePattern(o.v, o.s.round), at = head(o, pat), hits = pat.hits[0], show = seesAll(o), listening = o.s.phase === "show"
  const left = listening ? lapTime(pat) * (o.v.demo as number) - o.s.t : 0
  p.put("clave-wheel", 460, 460, g => {
    disc(g, 0, 0, 222, "#5d1f33"); disc(g, 0, 0, 210, "#8b2f42"); disc(g, 0, 0, 150, "#f4d9a0"); disc(g, 0, 0, 140, "#b8404a")
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 - Math.PI / 2; g.strokeStyle = "#f4d9a0"; g.lineWidth = 4; g.beginPath(); g.moveTo(Math.cos(a) * 152, Math.sin(a) * 152); g.lineTo(Math.cos(a) * 164, Math.sin(a) * 164); g.stroke() }
  }, WHEEL.x + o.shake, WHEEL.y)
  // her turn: the lamps she has to play stay on, low; each stroke of hers blinks green, or red where it fell
  const waits = o.s.phase === "play" && o.c.lit
  for (let k = 0; k < CLAVE_STEPS; k++) {
    const a = k / CLAVE_STEPS * Math.PI * 2 - Math.PI / 2, x = WHEEL.x + Math.cos(a) * WHEEL.r + o.shake, y = WHEEL.y + Math.sin(a) * WHEEL.r
    const hit = hits.includes(k), on = glowOf(o.lit(CLAVE_LAMP + k), 0.5), here = at >= 0 && Math.floor(at) === k, m = o.s.marks.get(k), told = m ? glowOf(m.t, m.good ? 0.55 : 0.7) : 0
    if (waits && hit) p.glow(x, y, 34, "#ffb53d", 0.5)
    p.oval(x, y, 15, 15, "#401323")
    p.oval(x, y, 11, 11, show && hit ? "#f0a02c" : "#7d5a4a")
    if (waits && hit) p.oval(x, y, 12, 12, "#ffc65c", 0.75)
    if (here) p.oval(x, y, 11, 11, "#ffe9b5", 0.75)
    if (on) { p.glow(x, y, 46, "#ffd24a", on); p.oval(x, y, 14, 14, "#fff3c9", on) }
    if (m && told) {
      p.glow(x, y, m.good ? 74 : 60, m.good ? "#4dff88" : "#ff3b30", Math.min(1, told * 1.4))
      p.oval(x, y, m.good ? 18 : 16, m.good ? 18 : 16, m.good ? "#c9ffd9" : "#ff6a5e", Math.min(1, told * 1.6))
    }
  }
  drawTempo(p, o)
  if (at >= 0) { const a = at / CLAVE_STEPS * Math.PI * 2 - Math.PI / 2; p.line(WHEEL.x + o.shake, WHEEL.y, WHEEL.x + Math.cos(a) * 128 + o.shake, WHEEL.y + Math.sin(a) * 128, "#f4d9a0", 5, 0.55) }
  // the two sticks, that knock together
  const knock = hopOf(o.pressed(0), 1, 0.16), over = o.hover === 0 ? 1.06 : 1
  const stick = (side: number) => p.put("clave-stick", 170, 34, g => { box(g, -80, -12, 160, 24, 12, "#c98142", "#6b3a17", 3); box(g, -70, -7, 120, 5, 2, "#e7ab68") }, WHEEL.x + o.shake + side * (12 - knock * 8), WHEEL.y + side * (14 - knock * 9), { a: side > 0 ? -0.75 : 0.35, k: over })
  stick(-1); stick(1)
  p.ripple(WHEEL.x, WHEEL.y, 90, o.pressed(0), o.s.missT < 0.05 ? "#ff8a7a" : "#ffe9b5")
  drawCount(p, WHEEL.x, left, o.s.phase === "play" && !o.s.at[0])
  const beat = Math.floor((runs(o) || o.s.phase === "won" || o.s.phase === "clear" ? o.s.t : o.time * 0.5) / (pat.step * 4)) % 2 ? 1 : -1
  drawCouples(p, o, left, beat, hopOf(o.pressed(0), 7, 0.24))
}

// ---------- A carreta de duas rodas ----------
const RIM = 122
export const drawPoly: LessonDraw = (p, o) => {
  const pat = polyPattern(o.v, o.s.round, true), moving = runs(o) || o.s.phase === "won" || o.s.phase === "clear", at = head(o, pat), turn = at < 0 ? 0 : at / pat.steps, mine = o.s.phase === "idle" ? [0, 1] : minePoly(o.v, o.s.round)
  const down = fallenOf(o.s), wheels = wheelsOf(o.v), roll = moving ? o.s.t * 90 : 0
  // the road goes by, and the fence, plank by plank
  for (let k = 0; k < 9; k++) { const x = ((k * 150 - roll) % 1350 + 1350) % 1350 - 80; p.rect(x, 506, 70, 5, "#8a6238", 0.8) }
  const gone = o.gone(5)
  for (let k = 0; k < 5; k++) {
    const broke = k < gone, x = 130 + k * 235
    p.put(`poly-plank${broke}`, 230, 74, g => { if (broke) { poly(g, [[-112, -8], [-34, -14], [-44, -2], [-28, 6], [-112, 8]], "#a9743f"); poly(g, [[112, 10], [36, 24], [46, 12], [30, 2], [112, -6]], "#a9743f") } else { box(g, -114, -9, 228, 18, 3, "#b98149"); g.fillStyle = "#d39c5f"; g.fillRect(-112, -7, 224, 4) } }, x, 214 + (broke ? 8 : 0))
  }
  // the cart: it leans to the side that failed
  const lean = (o.shake / 7) * 0.05 + down * 0.16, bob = moving ? Math.sin(o.s.t * 9) * 1.6 : 0
  p.put("poly-cart", 760, 250, g => {
    poly(g, [[-330, -20], [330, -20], [300, 70], [-300, 70]], "#a4562f", "#5a2c14", 6)
    for (const x of [-200, -70, 60, 190]) { g.strokeStyle = "#7e3e1e"; g.lineWidth = 5; g.beginPath(); g.moveTo(x, -16); g.lineTo(x * 0.93, 66); g.stroke() }
    box(g, -345, -34, 690, 20, 8, "#c97a3f", "#5a2c14", 4)
    ;[[-230, "#d9b26b"], [-130, "#c79a50"], [130, "#d9b26b"], [220, "#b9883f"]].forEach(([x, c]) => { g.beginPath(); g.moveTo(x as number - 48, -34); g.quadraticCurveTo(x as number - 54, -96, x as number, -98); g.quadraticCurveTo(x as number + 54, -96, x as number + 48, -34); g.closePath(); g.fillStyle = c as string; g.fill(); g.strokeStyle = "#6b4a1e"; g.lineWidth = 4; g.stroke() })
    box(g, -6, 70, 12, 40, 3, "#5a2c14")
  }, 600, 300 + bob + down * 90, { a: lean })
  p.animal("caipira", 600, 268 + bob + down * 90, { tall: 104, a: lean })
  ;[350, 850].forEach((x0, i) => {
    const n = wheels[i], own = mine.includes(i), marks = seesAll(o) || !own, x = x0 + down * (i ? 90 : -90), y = 380, a0 = -turn * Math.PI * 2 + down * (i ? 3 : -3), color = i ? "#2f8fb0" : "#d8433b", hit = o.pressed(i)
    p.put("poly-wheel", 290, 290, g => {
      g.strokeStyle = "#5a2c14"; g.lineWidth = 26; g.beginPath(); g.arc(0, 0, RIM, 0, 7); g.stroke(); g.strokeStyle = "#a4662f"; g.lineWidth = 14; g.stroke()
      for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; g.strokeStyle = "#8a5226"; g.lineWidth = 9; g.beginPath(); g.moveTo(Math.cos(a) * 44, Math.sin(a) * 44); g.lineTo(Math.cos(a) * (RIM - 8), Math.sin(a) * (RIM - 8)); g.stroke() }
    }, x, y, { a: a0 })
    // the strokes on the rim: each one sounds as it goes by the top
    for (let k = 0; k < n; k++) {
      const a = a0 + k / n * Math.PI * 2 - Math.PI / 2, mx = x + Math.cos(a) * RIM, my = y + Math.sin(a) * RIM, on = glowOf(o.lit(POLY_MARK[i] + k), 0.35)
      if (!marks && !on) continue
      if (on) p.glow(mx, my, 50, "#fff3c9", on)
      p.oval(mx, my, 17, 17, INK); p.oval(mx, my, 13, 13, on > 0.4 ? "#fff3c9" : color)
    }
    p.put(`poly-top${i}`, 40, 34, g => poly(g, [[-15, -12], [15, -12], [0, 12]], "#fff6e2", INK, 4), x, y - RIM - 34, { alpha: down ? 0 : 1 })
    // the drum in the middle
    p.put(`poly-drum${i}`, 124, 124, g => { disc(g, 0, 0, 56, INK); disc(g, 0, 0, 51, color); disc(g, 0, 0, 40, "#f4e4c3"); disc(g, -8, -10, 14, "#fff6e2") }, x, y, { k: (1 - hopOf(hit, 0.12, 0.14)) * (own ? o.hover === i ? 1.08 : 1 : 0.8), alpha: own ? 1 : 0.7 })
    p.ripple(x, y, 52, hit, "#fff3c9")
  })
}
