// The four games in time, drawn: A roda da clave, A roda que manca, A carreta de duas rodas and Metade para cada um.
import { humanIdle, type HumanPose } from "@/lib/chicken/humanoid"
import { t } from "@/lib/i18n"
import { CLAVE_LAMP, CLAVE_STEPS, clavePattern } from "@/lib/pigchicken/lessons/clave"
import { HOCKET_BAR, HOCKET_STEPS, halvesOf, mineHocket } from "@/lib/pigchicken/lessons/hocket"
import { METER_SLAB, groupsOf, meterPattern } from "@/lib/pigchicken/lessons/meter"
import { POLY_MARK, minePoly, polyPattern, wheelsOf } from "@/lib/pigchicken/lessons/poly"
import { bpmOf, lapTime, stepNow, type Pattern } from "@/lib/pigchicken/lessons/rhythm"
import { drawCouples } from "./dance-floor"
import { INK, Pen, SANS, box, disc, ease, glowOf, hopOf, personOf, poly, text } from "./pen"
import { fallenOf, type LessonDraw, type View } from "./view"

const runs = (o: View) => o.s.phase === "show" || o.s.phase === "play"
/** Where the lap is, in steps; still when nothing runs. */
const head = (o: View, p: Pattern) => runs(o) || o.s.phase === "won" || o.s.phase === "clear" ? stepNow(p, Math.max(0, o.s.phase === "clear" ? o.s.t - 0.35 : o.s.t)) : -1
const seesAll = (o: View) => o.edited || o.c.lit || o.s.phase === "show" || o.s.phase === "clear"
/** What has just gone, going: 1 to 0 in `time` s; the rest that went are not there. */
const leaving = (o: View, k: number, gone: number, time = 1) => k >= gone ? 1 : k === gone - 1 && o.s.missT < time && o.s.phase === "play" ? 1 - o.s.missT / time : o.s.phase === "broken" ? Math.max(0, 1 - o.s.t) : 0

// ---------- A roda da clave ----------
const WHEEL = { x: 550, y: 262, r: 186 }
/** s of the count before her turn. */
const COUNT = 4
// "Sua vez em... 4, 3, 2, 1" over the lamps of the rounds; the number comes up strong each second and fades
function drawCount(p: Pen, left: number, waiting: boolean) {
  const y = -66, size = 34, n = Math.ceil(left)
  if (waiting) { const s = t("Sua vez!"); p.put(`clave-now:${s}`, 420, 64, g => text(g, s, 0, 0, size + 6, "#ffe9b5", { edge: "#3a1220" }), WHEEL.x, y); return }
  if (left <= 0 || n > COUNT) return
  const s = t("Sua vez em..."), lay = (g: CanvasRenderingContext2D, num: boolean) => {
    g.font = `800 ${size}px ${SANS}`
    const w = g.measureText(s).width, all = w + 46
    if (num) text(g, String(n), all / 2 - 16, 0, size + 14, "#ffd24a", { edge: "#3a1220" }); else text(g, s, -all / 2 + w / 2, 0, size, "#fff3dc", { edge: "#3a1220" })
  }
  p.put(`clave-count:${s}`, 520, 72, g => lay(g, false), WHEEL.x, y)
  const gone = n - left
  p.put(`clave-count:${s}:${n}`, 520, 72, g => lay(g, true), WHEEL.x, y, { alpha: gone < 0.55 ? 1 : 1 - (gone - 0.55) / 0.45 })
}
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
  drawCount(p, left, o.s.phase === "play" && !o.s.at[0])
  const beat = Math.floor((runs(o) || o.s.phase === "won" || o.s.phase === "clear" ? o.s.t : o.time * 0.5) / (pat.step * 4)) % 2 ? 1 : -1
  drawCouples(p, o, left, beat, hopOf(o.pressed(0), 7, 0.24))
}

// ---------- A roda que manca ----------
const FLOOR = { x: 550, y: 440, rx: 400, ry: 92 }
const GROUP = ["#e2a336", "#2f8fb0", "#3f9d6b", "#a5588f", "#c9593a"]
const linked = (up: boolean): HumanPose => ({ ...humanIdle({ skel: "adult", zombiePose: false }, 0), armF: { a: 78, b: 28 }, armB: { a: -74, b: -24 }, lean: up ? -3 : 3, footF: { x: up ? 14 : 2, y: up ? 12 : 0, pitch: 0 }, footB: { x: -9, y: 0, pitch: 0 } })
export const drawMeter: LessonDraw = (p, o) => {
  const pat = meterPattern(o.v, o.s.round), groups = groupsOf(o.v), at = head(o, pat), show = seesAll(o)
  const place = (step: number, k = 1) => { const a = step / pat.steps * Math.PI * 2 - Math.PI / 2; return { x: FLOOR.x + Math.cos(a) * FLOOR.rx * k, y: FLOOR.y + Math.sin(a) * FLOOR.ry * k } }
  // the bar goes round the floor: each step as long as it lasts
  let from = 0
  groups.forEach((len, n) => {
    const color = show ? GROUP[groups.length > 3 && len === 2 ? 1 : len === 3 ? 0 : 1 + (n % 2)] : "#8d8577", on = glowOf(o.lit(METER_SLAB + n), 0.5)
    const pieces = len * 7
    for (let k = 0; k < pieces; k++) { const a = place(from + 0.12 + (k / pieces) * (len - 0.24), 0.86), b = place(from + 0.12 + ((k + 1) / pieces) * (len - 0.24), 0.86); p.line(a.x, a.y, b.x, b.y, color, 24, 0.9); if (on) p.line(a.x, a.y, b.x, b.y, "#fff3c9", 24, on * 0.7) }
    const s = place(from + 0.12, 0.86)
    if (show) p.put(`meter-n${len}`, 40, 30, g => { disc(g, 0, 0, 18, "#fbf3df", 13); text(g, String(len), 0, 1, 19, INK) }, s.x, s.y, { k: 1 + on * 0.35 })
    from += len
  })
  if (at >= 0) { const h = place(at, 0.86); p.glow(h.x, h.y, 44, "#fff3c9", 0.9); p.oval(h.x, h.y, 13, 9, "#ffffff") }
  p.put("meter-drum", 130, 90, g => { disc(g, 0, 14, 56, "#7a3f22", 24); g.fillStyle = "#a4562f"; g.fillRect(-56, -6, 112, 20); disc(g, 0, -6, 56, "#f4e4c3", 24); g.strokeStyle = "#6b3a17"; g.lineWidth = 3; g.beginPath(); g.ellipse(0, -6, 56, 24, 0, 0, 7); g.stroke() }, FLOOR.x, FLOOR.y - 4 + hopOf(o.pressed(0), 5, 0.15), { k: o.hover === 0 ? 1.07 : 1 })
  p.ripple(FLOOR.x, FLOOR.y - 8, 40, o.pressed(0), "#fff3c9")
  // the dancers, hand in hand, going round a little on every bar
  const gone = o.gone(6), n = 6, turn = (runs(o) || o.s.phase === "won" || o.s.phase === "clear" ? o.s.t / (pat.steps * pat.step) : 0) * 0.35, sofar = o.lit(METER_SLAB), up = Math.min(o.pressed(0), sofar) < 0.22
  const spots = Array.from({ length: n }, (_, k) => { const a = (k + turn) / n * Math.PI * 2 + 0.5; return { k, x: FLOOR.x + Math.cos(a) * FLOOR.rx * 1.02, y: FLOOR.y + Math.sin(a) * FLOOR.ry * 1.12, here: leaving(o, [3, 0, 4, 1, 5, 2][k], gone) } }).sort((a, b) => a.y - b.y)
  for (const d of spots) {
    if (d.here <= 0) continue
    const tall = 128 + (d.y - FLOOR.y) * 0.16, foot = d.y + 6 - (up ? 9 : 0), woman = d.k % 2 === 0, dx = (1 - d.here) * (d.x < FLOOR.x ? -140 : 140)
    p.oval(d.x + dx, d.y + 7, 30, 7, "#2b2a20", 0.22 * d.here)
    p.person(`meter${d.k}`, woman ? personOf("humano-mulher", { skin: "#e7b48a", top: ["#b8322f", "#2f6f9e", "#d28a2c"][d.k / 2], band: "#fbf3df", legs: "#f4e9d4", shoes: INK }) : personOf("humano-homem", { skin: "#d9a077", top: "#fbf6ea", band: "#b8322f", legs: "#2c3350", shoes: INK }), d.x + dx, foot, { tall, alpha: d.here, flip: d.x > FLOOR.x, pose: [`k${up}`, () => linked(up)] })
  }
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

// ---------- Metade para cada um ----------
const SIDE = ["#d8433b", "#2f8fb0"], GATE_X = 600
const seat = (hit: boolean): HumanPose => ({ ...humanIdle({ skel: "adult", zombiePose: false }, 0), armF: { a: hit ? 52 : 74, b: hit ? 20 : 40 }, armB: { a: 40, b: 40 }, lean: hit ? 8 : 3 })
export const drawHocket: LessonDraw = (p, o) => {
  const halves = halvesOf(o.v), pat: Pattern = { steps: HOCKET_STEPS, step: 30 / bpmOf(o.v, o.s.round), hits: halves }, at = head(o, pat), show = seesAll(o)
  const whole = o.s.phase === "won" ? 1 : o.s.phase === "clear" ? ease(o.s.t) : 0, apart = 34 + o.spoilt * 150 - whole * 34 + Math.abs(o.shake), down = fallenOf(o.s)
  p.glow(GATE_X, 250, 190, "#ffe6a3", 0.25 + whole * 0.7)
  // the split gate: each half is the other's mirror
  for (const side of [-1, 1]) p.put("hocket-gate", 220, 420, g => {
    // (the left half: its inner side is straight)
    const steps: [number, number][] = [[100, 205], [100, -200], [86, -200], [78, -168], [64, -160], [64, -128], [44, -120], [44, -84], [22, -76], [22, -36], [0, -28], [0, 16], [-26, 24], [-26, 74], [-52, 84], [-52, 140], [-84, 150], [-84, 205]]
    poly(g, steps, "#b5654a", "#6a2f22", 5)
    for (const [y, l] of [[-80, 34], [-32, 14], [20, -10], [80, -36], [146, -64]]) { g.fillStyle = "#d98e6b"; g.fillRect(l, y, 98 - l, 10); g.fillStyle = "#8c4632"; g.fillRect(l, y + 10, 98 - l, 5) }
    for (const y of [-140, -58, 48, 112]) { disc(g, 74, y, 11, "#e9c46a"); disc(g, 74, y, 6, "#8c4632") }
  }, GATE_X + side * (apart / 2 + 102), 232 + down * 24, { flip: side > 0, a: side * down * 0.2 })
  // the line of the tune: whose each note is
  for (let k = 0; k < HOCKET_STEPS; k++) {
    const x = 250 + k * 100, whose = halves[0].includes(k) ? 0 : halves[1].includes(k) ? 1 : -1, on = whose < 0 ? 0 : glowOf(o.lit(HOCKET_BAR[whose] + k), 0.4), here = at >= 0 && Math.floor(at) === k, y = 34
    p.oval(x, y, 21, 21, INK, 0.85); p.oval(x, y, 17, 17, whose < 0 ? "#6a5a4c" : show ? SIDE[whose] : "#b9a78c")
    if (here) p.ring(x, y, 27, "#fff3c9", 4, 0.9)
    if (on) { p.glow(x, y, 54, "#ffe6a3", on); p.oval(x, y, 18, 18, "#fff6e2", on) }
  }
  const mine = o.s.phase === "idle" ? [0, 1] : mineHocket(o.c)
  ;[300, 900].forEach((x, i) => {
    const own = mine.includes(i) || o.s.phase === "won", hits = halves[i], struck = Math.min(o.pressed(i), ...hits.map(k => o.lit(HOCKET_BAR[i] + k))), hit = struck < 0.14
    p.person(`hocket${i}`, personOf(i ? "humano-homem" : "humano-mulher", { skin: "#b57a4e", top: SIDE[i], band: "#e9c46a", legs: i ? "#e9c46a" : "#7a4fa3", shoes: "#b57a4e" }), x + (i ? 46 : -46), 500, { tall: 150, flip: !!i, alpha: own && o.s.phase !== "idle" ? 0.35 : 1, pose: [`g${hit}`, () => seat(hit)] })
    p.put(`hocket-frame${i}`, 380, 130, g => {
      box(g, -180, -20, 360, 76, 14, "#8c2f24", "#4a1610", 5)
      for (let k = 0; k < 6; k++) { const px = -150 + k * 60; poly(g, [[px, 44], [px - 20, 24], [px, 4], [px + 20, 24]], "#e9c46a", "#a87a24", 2) }
      box(g, -190, -34, 380, 22, 8, "#c9953a", "#4a1610", 4); box(g, -168, 52, 34, 14, 3, "#4a1610"); box(g, 134, 52, 34, 14, 3, "#4a1610")
    }, x, 500, { k: own && o.hover === i ? 1.03 : 1 })
    for (let k = 0; k < HOCKET_STEPS; k++) {
      const bx = x - 154 + k * 44, on = hits.includes(k) ? glowOf(o.lit(HOCKET_BAR[i] + k), 0.35) : 0, press = hits.includes(k) && o.pressed(i) < 0.3 ? 1 - o.pressed(i) / 0.3 : 0, ho = Math.max(on, press * 0.5)
      p.put(`hocket-bar${hits.includes(k)}${i}`, 40, 60, g => { box(g, -17, -25, 34, 50, 6, hits.includes(k) ? "#e9b949" : "#a3875a", "#5c3b12", 3); g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(-11, -20, 7, 38) }, bx, 454 - ho * 6)
      if (on) { p.glow(bx, 450, 44, "#fff3c9", on); }
    }
    p.ripple(x, 455, 60, o.pressed(i), "#fff3c9")
  })
}
