// The games answered with a place, drawn: As ovelhas na pauta, As pontes de Veneza, As quatro vozes da esquina and O
// tambor que fala.
import { humanIdle, type HumanPose } from "@/lib/chicken/humanoid"
import { t } from "@/lib/i18n"
import { BASS, answeredAt, chordOf, goOutAt, houseCount, houseNote, houseX, outOf, shutAt, staying, windowY } from "@/lib/pigchicken/lessons/chords"
import { BUS, CONTOUR_NOTE, SAY, busCount, busGone, busLine, busX } from "@/lib/pigchicken/lessons/contour"
import { FAR_SIDE, NEAR_SIDE, STONES, stoneX, stoneY, stonesAt } from "@/lib/pigchicken/lessons/interval"
import { PLACES, SHEEP, clefPlace, placeMidi, placeY, sheepX } from "@/lib/pigchicken/lessons/staff"
import { NOTE_NAMES } from "@/lib/pigchicken/music"
import { drawCrowd, folk, inRow, runCycle, running, RUN_STEPS, warm, type CrowdPlan } from "./crowd"
import { INK, type Pen, box, clamp01, disc, ease, glowOf, hopOf, mixN, noise, personOf, poly, text } from "./pen"
import { drawAsk, drawHand, drawNote, drawTap, handShows } from "./turn"
import { fallenOf, type LessonDraw, type View } from "./view"

const IDLE = { skel: "adult", zombiePose: false } as const
const over = (o: View) => o.s.phase === "clear" || o.s.phase === "won"
/** Which way who watches nods now: once each `each` s. */
const nod = (o: View, each = 0.6) => Math.floor(o.time / each) % 2 ? 1 : -1
const GOOD = "#4dff88", BAD = "#ff3b30"

// ---------- As ovelhas na pauta ----------
const WIRE = "#5b5f58", GATE = { x: 20, wait: 135, foot: 536 }
const CHOIR = folk(["#2f3f66", "#7a2f45", "#2f3f66", "#7a2f45", "#2f3f66"], ["#2b2a33", "#f4e4c3"], { kids: true, band: "#ffffff" })
const CHOIR_AT: CrowdPlan = { w: 1200, out: 600, placed: inRow(330, 1010) }
function sheep(p: Pen, key: string, x: number, y: number, o: { a?: number; k?: number; flip?: boolean; name?: string; sung?: boolean; cross?: boolean }) {
  p.put(`staff-sheep:${o.sung}:${o.cross}`, 112, 84, g => {
    for (const lx of [-20, -8, 12, 24]) { g.strokeStyle = "#3b3230"; g.lineWidth = 6; g.beginPath(); g.moveTo(lx, 14); g.lineTo(lx, 32); g.stroke() }
    const wool = o.sung ? "#ffffff" : "#f1eadd", edge = "#8d8475", puffs = [[-22, -6, 17], [-6, -15, 18], [12, -13, 17], [24, -2, 15], [8, 8, 18], [-14, 9, 17]]
    puffs.forEach(([a, b, r]) => disc(g, a, b, r + 3, edge)); puffs.forEach(([a, b, r]) => disc(g, a, b, r, wool)); disc(g, 0, 0, 22, wool)
    disc(g, 37, -8, 13, "#3b3230", 11); disc(g, 29, -17, 7, "#3b3230", 4); disc(g, 42, -11, 2.6, "#ffffff")
    if (o.cross) { g.strokeStyle = "#ffffff"; g.lineWidth = 3; g.beginPath(); g.moveTo(36, -19); g.lineTo(46, -15); g.stroke() }
  }, x, y, { a: o.a, k: o.k, flip: o.flip })
  if (o.name) p.put(`staff-name:${o.name}`, 60, 34, g => text(g, o.name!, 0, 0, 24, "#3a2a1e", { weight: 900, max: 52 }), x - 2 * (o.k ?? 1), y - 2, { a: o.a, k: o.k })
  return key
}
export const drawStaff: LessonDraw = (p, o) => {
  const { s, v, c: { q, lit } } = o, n = q.length, play = s.phase === "play", done = over(o) ? n : play ? s.at[0] ?? 0 : 0, down = fallenOf(s), clef = v.clef === "bass", nameOf = (place: number) => NOTE_NAMES[placeMidi(v, place) % 12]
  const wrong = play || s.phase === "broken" ? s.missI : -1, missed = wrong >= 0 ? s.missT : 99, last = done - 1, placed = last >= 0 && !over(o) ? o.pressed(q[last]) : s.phase === "clear" ? s.t : 99
  // where the choice fell, or where the mouse is: the whole wire, or the whole gap
  const band = (place: number, color: string, alpha: number) => p.rect(216, placeY(place) - (place % 2 ? 13 : 9), 900, place % 2 ? 26 : 18, color, alpha)
  if (o.hover >= 0 && play) band(o.hover, "#fff6d8", 0.5)
  if (last >= 0 && placed < 0.7) band(q[last], GOOD, 0.75 * (1 - placed / 0.7))
  if (missed < 0.8) band(wrong, BAD, 0.7 * (1 - missed / 0.8))
  // the five wires: the one that is touched shakes
  for (let k = 0; k < 5; k++) {
    const y = placeY(k * 2), age = Math.min(o.pressed(k * 2), ...(over(o) ? q.map((place, j) => place === k * 2 ? o.lit(SHEEP + 1 + j) : 99) : [])), sway = age < 0.6 ? Math.sin(age * 55) * 9 * (1 - age / 0.6) : 0
    p.line(200, y + down * (k * 16), 1132, y + down * (60 - k * 12), WIRE, 5, 1, [666, y + sway + down * 90])
  }
  for (const x of [200, 1132]) p.put("staff-post", 34, 350, g => { box(g, -11, -170, 22, 340, 5, "#9a6b3f", "#4e3218", 4); g.fillStyle = "#b98149"; g.fillRect(-7, -166, 5, 332) }, x, 322, { a: (x < 600 ? -1 : 1) * down * 0.14 })
  p.put(`staff-clef${clef}`, 110, 300, g => {
    g.scale(1.28, 1.28); g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 8
    if (clef) { disc(g, -16, -50, 11, INK); g.beginPath(); g.moveTo(-22, -52); g.bezierCurveTo(-18, -98, 34, -92, 28, -44); g.bezierCurveTo(24, 0, -8, 34, -30, 46); g.stroke(); disc(g, 40, -66, 6, INK); disc(g, 40, -30, 6, INK) } else {
      g.beginPath(); g.moveTo(-2, 34); g.bezierCurveTo(-26, 30, -20, -6, 6, -2); g.bezierCurveTo(40, 4, 32, 62, -4, 60); g.bezierCurveTo(-54, 56, -44, -4, -8, -34); g.bezierCurveTo(28, -66, 22, -116, 4, -110); g.bezierCurveTo(-16, -102, -10, -50, 2, 8); g.lineTo(12, 88); g.bezierCurveTo(14, 116, -22, 116, -22, 94); g.stroke(); disc(g, -14, 92, 9, INK)
    }
  }, 268, (placeY(0) + placeY(8)) / 2 + 2, { alpha: 1 - down })
  // the name of each place on the post: all of them with help, later only the clef's own
  const taught = missed > 0.3 && missed < 4 && lit && play ? q[done] : -1
  for (let i = 0; i < PLACES; i++) {
    if (down || !(o.edited || lit || over(o) || i === clefPlace(v))) continue
    const on = i === taught
    if (on) p.glow(1132, placeY(i), 60, GOOD, 0.5 + 0.3 * Math.sin(o.time * 8))
    p.put(`staff-plate:${nameOf(i)}:${i % 2}:${on}`, 72, 36, g => { box(g, -32, -15, 64, 30, 7, on ? "#c9ffd9" : i % 2 ? "#f4e4c3" : "#fffaf0", "#6b4a1e", 3); text(g, nameOf(i), 0, 1, 21, "#3a2a1e", { max: 56 }) }, 1132 + (i % 2 ? 46 : 0), placeY(i))
  }
  // who already stands on it
  const size = Math.min(1, 7.6 / Math.max(1, n)), foot = GATE.foot
  const shown = o.edited ? n : done
  for (let k = 0; k < shown; k++) {
    const age = k === last && !over(o) ? placed : k === n - 1 && s.phase === "clear" ? s.t : 99, u = ease(age / 0.45), sung = o.lit(SHEEP + 1 + k), x = mixN(GATE.wait, sheepX(k, n), u), y = mixN(foot, placeY(q[k]), u) - Math.sin(Math.PI * u) * 120 - hopOf(sung, 26)
    if (sung < 0.6) p.glow(x, y, 62, "#ffe08a", glowOf(sung, 0.6))
    sheep(p, "s", x, y, { k: size, sung: true, name: v.names ? nameOf(q[k]) : undefined, a: age < 0.45 ? -0.3 * Math.sin(Math.PI * u) : 0 })
  }
  // the one that went to the wrong place: it slips off and runs away, cross
  if (missed < 1.6 && wrong < PLACES) {
    const u = ease(missed / 0.35), fall = Math.max(0, missed - 0.55), at = q[Math.min(done, n - 1)], run = Math.max(0, missed - 0.95), land = mixN(placeY(wrong), foot, ease(fall / 0.3))
    const x = mixN(GATE.wait, 420, u) - run * 760, y = missed < 0.35 ? mixN(foot, placeY(wrong), u) - Math.sin(Math.PI * u) * 110 : land - Math.abs(Math.sin(run * 16)) * 18
    sheep(p, "w", x, y, { cross: true, flip: run > 0, name: v.names ? nameOf(at) : undefined, a: fall && !run ? 0.5 * Math.sin(missed * 18) : missed < 0.55 && missed > 0.35 ? Math.sin(missed * 50) * 0.16 : 0 })
  }
  // the one that waits to be told where it lives: out of the fold, and it sings
  if ((s.phase === "show" || (play && done < n)) && !o.edited) {
    const come = s.phase === "show" ? s.t / 0.9 : s.hintT < 0 ? clamp01(1 + s.hintT / 0.6) : 1, x = mixN(GATE.x, GATE.wait, ease(come)), sing = o.lit(SHEEP)
    if (come > 0.02) {
      for (let k = 0; k < 3; k++) { const a = sing - k * 0.16; if (a > 0 && a < 0.7) p.arc(x + 44, foot - 20, 16 + a * 80, -0.9, 0.5, "#fff6e2", 5, 1 - a / 0.7) }
      if (sing < 0.8) p.glow(x, foot, 74, "#ffe08a", glowOf(sing, 0.8))
      sheep(p, "q", x, foot - (come < 1 ? Math.abs(Math.sin(come * 9)) * 14 : hopOf(sing, 16, 0.3)), { k: 1.12, name: v.names ? nameOf(q[done]) : undefined })
    }
    if (play && handShows(o, done > 0, 1.2) && s.misses === 0) drawTap(p, o, 620, placeY(q[0]))
  }
  drawCrowd(p, o, { id: "choir", people: CHOIR, tall: 108, foot: 596, left: o.left, beat: nod(o), plan: CHOIR_AT })
  const asked = nameOf(q[Math.min(done, n - 1)])
  drawAsk(p, o, 670, v.names ? t("Onde mora o {note}?", { note: asked }) : t("Onde mora esta nota?"), !v.names && done > 0)
}

// ---------- As pontes de Veneza ----------
const MASKS = folk(["#7a2f45", "#2f6f6a", "#3b3f72", "#a5622c", "#54407a"], ["#26202a", "#3a2a3a"], { band: "#e9c46a", hair: { style: "chapeu", color: "#1d1412", cap: "#1d1a22", tie: "#e9c46a" } })
const QUEUE: CrowdPlan = { w: 1200, out: 700, inLine: true, placed: n => Array.from({ length: n }, (_, k) => ({ home: 296 - k * Math.min(58, 250 / n), side: -1 as const })) }
const WATER = 488
const bowing = (up: boolean): HumanPose => ({ ...humanIdle(IDLE, 0), head: 9, armF: { a: 84, b: 42 }, armB: { a: up ? 64 : 44, b: up ? 96 : 74 }, lean: up ? 3 : -2 })
export const drawInterval: LessonDraw = (p, o) => {
  const { s, c: { q, lit } } = o, dir = q[2], play = s.phase === "play", made = s.at[0] ?? 0, hold = play ? s.hold : null, missed = play && made && !hold ? s.missT : s.phase === "broken" && made ? s.t : 99, done = over(o), quay = stoneY(1, dir)
  const farX = stoneX(q[1]) + 104, farY = stoneY(q[1], dir)
  // the water, and the quay she starts from, as high as the first stone
  p.rect(326, WATER, 874, 600 - WATER, "#2f7f86"); p.rect(326, WATER, 874, 6, "#7cc3bd")
  for (let k = 0; k < 13; k++) { const x = 340 + ((k * 71 + o.time * 14) % 820), y = WATER + 20 + (k % 4) * 23; p.line(x, y, x + 34, y, "#7cc3bd", 3, 0.5, [x + 17, y - 5 + Math.sin(o.time * 2 + k) * 3]) }
  p.put(`interval-quay${quay}`, 346, 608 - quay, g => { const h = 600 - quay, y0 = -h / 2; box(g, -170, y0, 340, h, 4, "#b7a98d"); g.fillStyle = "#a69878"; for (let r = 0; 36 + r * 38 < h; r++) for (let k = 0; k < 5; k++) g.fillRect(-160 + k * 68 + (r % 2) * 26, y0 + 32 + r * 38, 48, 4); box(g, -173, y0 - 3, 346, 18, 4, "#e6dcc4", "#8d8068", 3) }, 156, (600 + quay) / 2)
  // the note of this side: a violin up in the window
  const near = o.lit(NEAR_SIDE), far = o.lit(FAR_SIDE), sings = (age: number, x: number, y: number, way: number) => { for (let k = 0; k < 3; k++) { const a = age - k * 0.18; if (a > 0 && a < 0.9) p.arc(x, y, 18 + a * 84, way > 0 ? -0.8 : Math.PI - 0.8, way > 0 ? 0.8 : Math.PI + 0.8, "#fff6e2", 5, 1 - a / 0.9) } }
  const fiddler = (id: string, x: number, foot: number, flip: boolean, age: number, top: string, alpha = 1) => {
    const up = age < 1 && Math.floor(age * 6) % 2 === 0, side = flip ? -1 : 1
    p.person(id, personOf("humano-homem", { skin: "#e7b48a", top, band: "#e9c46a", legs: "#26202a", shoes: "#1d1412", hair: { style: "curto", color: "#3a2a1e" } }), x, foot, { tall: 116, flip, alpha, pose: [`v${up}`, () => bowing(up)], face: { mood: age < 1 ? "happy" : "neutral" } })
    p.put("interval-violin", 66, 30, g => { g.fillStyle = "#a4562f"; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.ellipse(-16, 0, 13, 10, 0, 0, 7); g.ellipse(-2, 0, 9, 7, 0, 0, 7); g.fill(); g.stroke(); box(g, 6, -2.5, 24, 5, 2, INK) }, x + side * 26, foot - 86, { flip, a: side * -0.12, alpha })
  }
  if (near < 1) p.glow(118, 210, 110, "#ffd24a", glowOf(near, 1))
  fiddler("bridge-near", 108, 262, false, near, "#b8322f")
  p.put("interval-rail", 190, 64, g => { box(g, -90, -28, 180, 10, 3, "#f4e4c3", "#8d8068", 3); for (let k = 0; k < 9; k++) box(g, -84 + k * 20, -18, 7, 34, 2, "#f4e4c3", "#8d8068", 2); box(g, -94, 16, 188, 12, 3, "#f4e4c3", "#8d8068", 3) }, 124, 250)
  sings(near, 160, 180, 1)
  // the other side, where the last stone of the right bridge gets to
  const seen = o.edited || lit || done ? 1 : hold ? 0 : missed < 2.4 ? Math.min(1, missed / 0.3) * clamp01((2.4 - missed) / 0.4) : 0
  if (s.phase !== "idle" || o.edited) {
    p.put(`interval-far${Math.round(farY)}`, 132, 600 - farY + 8, g => { const h = 600 - farY; box(g, -44, -h / 2 + 10, 88, h, 3, "#c9a07c", "#6e5038", 4); for (let y = -h / 2 + 46; y < h / 2; y += 36) { g.fillStyle = "#b58a66"; g.fillRect(-40, y, 80, 4) } box(g, -60, -h / 2, 120, 18, 4, "#f4e4c3", "#8d8068", 4) }, farX, farY + (600 - farY) / 2 - 2, { alpha: Math.max(seen, 0) })
    if (far < 1.1) p.glow(farX, farY - 70, 120, "#ffd24a", glowOf(far, 1.1) * seen)
    fiddler("bridge-far", farX + 18, farY + 2, true, far, "#2f6f9e", seen)
    if (seen > 0.5) sings(far, farX - 20, farY - 84, -1); else for (const w of [-1, 1]) sings(far, 940, 240, w)
  }
  // fog over the canal: how far it is can only be heard
  const fog = s.phase === "idle" || o.edited ? 0 : 1 - seen
  if (fog > 0.01) for (let k = 0; k < 15; k++) { const x = 560 + (k % 8) * 92 + Math.sin(o.time * 0.4 + k * 2) * 18, y = 230 + Math.floor(k / 8) * 130 + noise(k) * 70; p.put("interval-fog", 320, 220, g => { const f = g.createRadialGradient(0, 0, 10, 0, 0, 108); f.addColorStop(0, "rgba(240,234,222,.92)"); f.addColorStop(0.6, "rgba(240,234,222,.6)"); f.addColorStop(1, "rgba(240,234,222,0)"); g.scale(1.45, 1); g.fillStyle = f; g.fillRect(-110, -110, 220, 220) }, x, y, { alpha: fog }) }
  // the bridge: what she holds now, the last one, or the one that is shown while it is heard
  const long = made > q[1], built = hold ? stonesAt(hold.x) : done ? q[1] : missed < 1.9 ? made : 0, sink = missed < 1.9 && !hold ? Math.max(0, missed - (long ? 0.75 : 1.15)) : 0
  for (let n = 1; n <= STONES; n++) {
    const x = stoneX(n), y = stoneY(n, dir), shown = o.lit(n), on = glowOf(shown, 0.5), demo = s.phase === "show" && shown < 90
    if (n > built && !demo) continue
    const rise = hold ? ease(hold.x * STONES - (n - 1) + 0.001 < 0.25 ? (hold.x * STONES - (n - 1)) / 0.25 : 1) : 1, drop = sink ? sink * sink * 900 * (0.7 + noise(n) * 0.6) : 0
    if (on) p.glow(x, y, 64, "#ffe08a", on)
    const ghost = demo && n > built, top = y + (1 - rise) * 130 + drop, tilt = sink ? (noise(n + 3) - 0.5) * sink * 2 : 0
    if (top > 560) continue
    p.rect(x - 24, top + 14, 48, 586 - top, ghost ? "#fff6e2" : "#5d5140", ghost ? 0.25 : 1)
    if (!ghost) p.rect(x - 20, top + 14, 40, 586 - top, "#d8c7a0")
    p.put(`interval-stone${ghost}`, 88, 40, g => box(g, -40, -15, 80, 30, 7, ghost ? "rgba(255,246,226,.5)" : "#f6ead0", ghost ? "#fff6e2" : "#5d5140", 4), x, top + 15, { a: tilt, alpha: demo ? 0.85 : 1 })
    if (hold && n === built) p.ring(x, y - 4, 48 + (hold.x * STONES % 1) * 16, "#fff3c9", 4, 1 - (hold.x * STONES % 1))
  }
  // who crosses it: all the way, or as far as it goes
  const walker = (x: number, foot: number, run: number, fell: number, mood?: "happy" | "scared", alpha = 1) => { const k = Math.floor((run / runCycle(112) % 1) * RUN_STEPS); p.person("bridge-walker", MASKS[1], x, foot, { tall: 112, alpha, a: fell * 2.2, pose: run >= 0 ? [`r${k}`, () => running(k)] : undefined, ...(mood ? { face: { mood } } : {}) }) }
  warm(o, () => { for (let k = -1; k < RUN_STEPS; k++) for (const mood of ["happy", "scared", undefined] as const) walker(0, 0, k < 0 ? -1 : (k + 0.5) / RUN_STEPS * runCycle(112), 0, mood, 0) })
  const along = (x: number) => { const n = (x - 285) / 82; return n < 1 ? quay : stoneY(Math.min(n, 8), dir) }
  if (s.phase === "clear") { const u = clamp01((s.t - 0.2) / 1.3), x = mixN(300, farX - 24, u); walker(x, u < 1 ? along(x) + 2 : farY + 2 - hopOf((s.t * 2) % 0.5, 16, 0.36), u < 1 ? (x - 300) : -1, 0, "happy") }
  else if (missed < 2.2) {
    const end = stoneX(Math.min(made, long ? q[1] : made)) + 30, fast = (end - 300) / (long ? 0.75 : 1.1), x = Math.min(end, 300 + missed * fast), fall = Math.max(0, missed - (long ? 0.8 : 1.12)), foot = along(Math.min(x, stoneX(made))) + 2 + fall * fall * 900
    if (foot < WATER + 90) walker(x + fall * 60, foot, fall ? -1 : x - 300, Math.min(0.6, fall), fall ? "scared" : undefined)
    if (fall > 0.3) for (let k = 0; k < 4; k++) p.arc(x + 20, WATER + 4, (fall - 0.3) * 110 + k * 13, Math.PI, Math.PI * 2, "#e9fbf7", 4, clamp01(1 - (fall - 0.3) / 0.7))
    if (missed < 0.9) p.glow(end, along(stoneX(made)), 70, BAD, 1 - missed / 0.9)
  }
  drawCrowd(p, o, { id: "mask", people: MASKS, tall: 114, foot: quay + 2, left: o.left, beat: nod(o, 0.8), plan: QUEUE, facing: 1 })
  // how it is done: hold, and it grows; let go
  if (handShows(o, made > 0, 0.6)) { const u = (o.time % 2.6) / 2.6, down = u > 0.15 && u < 0.75; drawHand(p, 560, 505, down); if (down) p.arc(560, 505, 36, -Math.PI / 2, -Math.PI / 2 + (u - 0.15) / 0.6 * Math.PI * 2, "#ffd24a", 7) }
  drawAsk(p, o, 660, t("Segure, e solte na nota do outro lado"), false)
}

// ---------- As quatro vozes da esquina ----------
const singing = (on: boolean): HumanPose => ({ ...humanIdle(IDLE, 0), armF: { a: on ? 58 : 16, b: on ? 44 : 30 }, armB: { a: on ? -38 : 12, b: on ? -30 : 12 }, head: on ? -8 : 0, lean: on ? -3 : 0 })
const BRICK = ["#9a4b3c", "#7d5160", "#a8644a", "#5f6788", "#8a5a46", "#6f4a5c"], SHIRTS = ["#f2b632", "#2f8fb0", "#e0705a", "#3f9d6b", "#c6a2f2", "#f4e4c3"]
const STREET = folk(["#d8433b", "#2f7f80", "#f0a02c", "#4f5a8a", "#e9d3b4"], ["#26303a", "#3b2f3a"])
const LISTEN: CrowdPlan = { w: 1150, out: 600, placed: inRow(280, 960) }
export const drawChords: LessonDraw = (p, o) => {
  const { s, v, c, c: { lit } } = o, n = houseCount(v), w = 940 / n, play = s.phase === "play", done = over(o), chord = chordOf(c), found = play || s.phase === "clear" ? answeredAt(c) : [], shut = play || s.phase === "clear" || s.phase === "broken" ? shutAt(c) : []
  const gone = s.phase === "show" && s.t > goOutAt(c), down = fallenOf(s)
  const singer = (h: number) => o.edited ? chord.includes(h) : play || s.phase === "clear" ? staying(c).includes(h) || found.includes(h) : s.phase === "won" ? o.lit(h) < 1.4 : s.phase === "show" ? o.lit(h) < 90 && (staying(c).includes(h) || (lit && !(gone && outOf(c).includes(h)))) : false
  let asks = false
  warm(o, () => { asks = true })
  for (let h = 0; h < n; h++) {
    const x = houseX(h, n), y = windowY(h), top = y - 84, tall = 640 - top, on = singer(h), wrong = shut.includes(h), fresh = wrong && s.missI === h && s.missT < 1.1, age = o.lit(h), sings = (on || fresh) && Math.min(age, o.pressed(h)) < 0.9, blown = s.phase === "show" && lit && gone && outOf(c).includes(h)
    // the room, who lives in it, and the front of the house round the window
    p.rect(x - 36, y - 46, 72, 92, on || fresh ? "#ffdf8c" : "#2a2236")
    const neighbour = (sing: boolean, cross: boolean, alpha = 1) => p.person(`win${h}`, personOf(h % 2 ? "humano-mulher" : "humano-homem", { skin: ["#7a4a2f", "#f0c39c", "#a96b43", "#c98a5e"][h % 4], top: SHIRTS[h % 6], band: "#fff6e2", legs: "#26303a", shoes: INK }), x, y + 104 - hopOf(age, 5), { tall: 140, alpha, pose: [`s${sing}`, () => singing(sing)], face: { mood: cross ? "angry" : sing ? "happy" : "neutral", talk: sing ? 1 : 0 } })
    if (asks) for (const sing of [true, false]) for (const cross of [true, false]) neighbour(sing, cross, 0)
    if (on || fresh) neighbour(sings, fresh)
    p.put(`chords-house:${n}:${h}`, w + 2, tall + 20, g => {
      const t0 = -tall / 2, wy = t0 + 84
      g.beginPath(); g.rect(-w / 2, t0, w, tall); g.rect(-33, wy - 43, 66, 84); g.fillStyle = BRICK[h % 6]; g.fill("evenodd")
      g.fillStyle = "rgba(30,16,20,.16)"; for (let r = 0, yy = t0 + 20; yy < tall / 2; yy += 18, r++) { if (yy > wy - 52 && yy < wy + 56) continue; g.fillRect(-w / 2, yy, w, 2) }
      box(g, -w / 2 - 1, t0 - 8, w + 2, 15, 2, "#e2c9a2", "#8d7452", 2)
      g.strokeStyle = "#f4e4c3"; g.lineWidth = 6; g.strokeRect(-35, wy - 45, 70, 88); box(g, -43, wy + 42, 86, 11, 2, "#f4e4c3", "#8d7452", 2)
      if (tall > 320) for (let yy = wy + 92; yy < tall / 2 - 130; yy += 76) { box(g, -20, yy, 40, 46, 2, "#3a3046", "#d8c3a0", 4) }
      box(g, -21, tall / 2 - 92, 42, 92, 3, h % 2 ? "#2f5f5a" : "#5a2f36", "#2b1a14", 3); disc(g, 12, tall / 2 - 44, 3, "#e9c46a")
    }, x, top + tall / 2 - 2)
    if (wrong) { const close = fresh ? ease((s.missT - 0.65) / 0.16) : 1; if (close > 0.02) for (const side of [-1, 1]) p.rect(side < 0 ? x - 33 : x + 33 - 33 * close, y - 43, 33 * close, 84, "#2e4a46"); if (close >= 1) for (let r = 0; r < 6; r++) p.rect(x - 29, y - 36 + r * 13, 58, 5, "#466b65") }
    if (sings) { p.glow(x, y - 4, 84, fresh ? BAD : "#ffd24a", glowOf(Math.min(age, o.pressed(h)), 0.9) * 0.4); for (let k = 0; k < 2; k++) { const a = Math.min(age, o.pressed(h)) - k * 0.2; if (a > 0 && a < 0.8) drawNote(p, x + 26 + a * 22 + k * 8, y - 50 - a * 46, fresh ? "#ff8a7a" : "#fff3c9", 1 - a / 0.8) } }
    if (found.includes(h) && play && o.pressed(h) < 0.8) p.ring(x, y, 46 + o.pressed(h) * 50, GOOD, 6, 1 - o.pressed(h) / 0.8)
    if (blown) p.glow(x, y, 60, "#8fa3ff", 0.5 * (1 - clamp01((s.t - goOutAt(c)) / 0.9)))
    if (o.hover === h && !wrong && play && !on) p.put("chords-hover", 86, 104, g => box(g, -37, -47, 74, 92, 3, "rgba(255,246,216,.22)", "#ffe9b5", 5), x, y)
    if (v.names) p.word(NOTE_NAMES[houseNote(v, h)], x, y + 66, 18, "#fff6e2", { edge: INK })
  }
  // closed: from window to window, with one house between
  if (done) { const all = [...chord].sort((a, b) => a - b); if (s.phase === "clear") for (let k = 1; k < all.length; k++) { const a = houseX(all[k - 1], n), b = houseX(all[k], n), ya = windowY(all[k - 1]) - 62, yb = windowY(all[k]) - 62, u = clamp01((s.t - 0.2 - k * 0.15) / 0.25); if (u > 0) p.line(a, ya, b, yb, "#ffe08a", 7, u, [(a + b) / 2, Math.min(ya, yb) - 46]) } }
  // the bass keeps time on the corner
  const low = o.lit(BASS) < 0.6
  p.oval(62, 638, 30, 6, INK, 0.3)
  p.person("corner-bass", personOf("humano-homem", { skin: "#7a4a2f", top: "#2c3350", band: "#f4e4c3", legs: "#2c3350", shoes: "#f7f2e6", hair: { style: "curto", color: "#1d1412" } }), 62, 638, { tall: 150, a: down * 0.1, pose: [`s${low}`, () => singing(low)], face: { mood: low ? "happy" : "neutral", talk: low ? 1 : 0 } })
  drawCrowd(p, o, { id: "corner", people: STREET, tall: 122, foot: 638, left: o.left, beat: nod(o, 0.55), plan: LISTEN })
  if (handShows(o, found.length > 0, 2.5)) { const h = outOf(c)[0]; drawTap(p, o, houseX(h, n), windowY(h) + 8) }
  drawAsk(p, o, 575, chord.length - staying(c).length - found.length > 1 ? t("Quais vizinhos completam o acorde?") : t("Qual vizinho completa o acorde?"), false)
}

// ---------- O tambor que fala ----------
const STOP = folk(["#2f8a7f", "#d8433b", "#f0a02c", "#4a86a8", "#a5588f"], ["#2f5f7a", "#f4ead6", "#7a3f22"], { skins: ["#6b3f28", "#7a4a2f", "#5a3320"] })
const STOP_AT: CrowdPlan = { w: 1200, out: 600, placed: inRow(470, 960) }
const SIGN = { w: 214, h: 92 }
export const drawContour: LessonDraw = (p, o) => {
  const { s, v, c, c: { q, lit } } = o, n = busCount(c), notes = q[2], play = s.phase === "play", levels = Math.max(1, (v.levels as number) - 1), width = Math.min(BUS.w, 960 / n), k0 = width / BUS.w
  // the note the drum says now
  let heard = -1, since = 99
  for (let k = 0; k < notes; k++) { const a = o.lit(CONTOUR_NOTE + k); if (a < since) { since = a; heard = k } }
  const talks = since < 0.22, high = heard >= 0 ? busLine(c, q[0])[heard] / levels : 0.5
  // who speaks, up on the hill: the drum is squeezed as the voice goes up
  p.person("contour-far", personOf("humano-homem", { skin: "#6b3f28", top: "#f4ead6", band: "#2f7f80", legs: "#f4ead6", shoes: "#6b3f28", hair: { style: "gorro", color: "#1d1412", cap: "#2f7f80", tie: "#d9a441" } }), 120, 352, { tall: 150, pose: [`t${talks}`, () => ({ ...humanIdle(IDLE, 0), armF: { a: talks ? 46 : 70, b: 60 }, armB: { a: 30, b: 70 } })] })
  const tight = since < 0.6 ? Math.round(high * 3) : 1
  p.put(`contour-drum${tight}`, 90, 96, g => drum(g, 0.78, tight), 166, 262, { a: -0.3, k: talks ? 1.08 : 1 })
  for (let k = 0; k < 3; k++) { const a = since - k * 0.12; if (a > 0 && a < 0.7) p.arc(190, 246, 24 + a * 110, -0.9, 0.35, "#fff6e2", 5, 1 - a / 0.7) }
  for (let i = 0; i < n; i++) {
    const right = i === q[0], out = busGone(c, i), last = out && s.missI === i, say = notes * SAY + 0.35, line = busLine(c, i)
    if (s.phase === "idle" && !o.edited) continue
    if (out && (!last || s.missT > say + 1.6) && s.phase !== "won") continue
    // they come along the road; the wrong one goes when it has said its line, the right one when all are on
    const come = s.phase === "show" ? (1 - ease((s.t - (n - 1 - i) * 0.16) / 0.95)) * -1400 : 0, leave = last && !s.hold ? Math.max(0, s.missT - say) : s.phase === "clear" ? Math.max(0, s.t - (right ? say + 0.9 : 0.5 + i * 0.1)) : s.phase === "broken" ? s.t : 0
    const x = busX(i, n) + come + leave * leave * 900 + leave * 120, moving = come < -2 || leave > 0, hop = moving ? Math.abs(Math.sin(o.time * 22)) * 3 : hopOf(o.pressed(i), 9, 0.2), y = BUS.y - hop
    if (x > 2600 || x < -900) continue
    const bad = last && s.missT < say, good = s.phase === "clear" && right
    if (good) p.glow(x, y - 10, 210 * k0, GOOD, 0.45 * clamp01(1.6 - s.t)); if (bad) p.glow(x, y - 10, 200 * k0, BAD, 0.4)
    p.oval(x, BUS.y + 96, width * 0.46, 9, INK, 0.25)
    p.put(`contour-bus:${n}:${o.hover === i && play}`, width + 16, 214, g => {
      g.scale(k0, 1)
      const lit2 = o.hover === i && play
      g.beginPath(); g.moveTo(-148, 74); g.lineTo(-148, -72); g.quadraticCurveTo(-148, -94, -126, -94); g.lineTo(104, -94); g.quadraticCurveTo(126, -94, 134, -66); g.lineTo(150, 4); g.lineTo(150, 74); g.closePath(); g.fillStyle = lit2 ? "#ffd24a" : "#f2b632"; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke()
      g.fillStyle = INK; g.fillRect(-146, 46, 294, 7); g.fillRect(-146, 58, 296, 7)
      poly(g, [[92, -78], [112, -78], [132, -8], [92, -8]], "#bfe4ee", INK, 4)
      box(g, -140, -50 - 32, SIGN.w, SIGN.h + 4, 7, "#fffaf0", INK, 4); disc(g, 142, 30, 8, "#fff3c9")
      for (const wx of [-88, 88]) { disc(g, wx, 78, 25, INK); disc(g, wx, 78, 12, "#b9aa94") }
    }, x, y)
    // the way painted on its side, and what says it now going along it
    const px = (k: number) => x + (-122 + k / Math.max(1, notes - 1) * 178) * k0, py = (k: number) => y - 2 - line[k] / levels * 64, said = bad ? Math.floor(s.missT / SAY) : good ? Math.floor((s.t - 0.35) / SAY) : lit || o.edited ? (since < 0.9 && heard >= 0 && !over(o) ? heard : -1) : -1
    const ink = bad ? "#c9372c" : good ? "#1f8f4d" : "#2b2a33"
    for (let k = 1; k < notes; k++) p.line(px(k - 1), py(k - 1), px(k), py(k), ink, 7)
    for (let k = 0; k < notes; k++) { const now = k === said; if (now) p.glow(px(k), py(k), 34, "#ffb53d", 1); p.oval(px(k), py(k), now ? 12 : 8, now ? 12 : 8, now ? "#f0802c" : ink) }
  }
  drawCrowd(p, o, { id: "stop", people: STOP, tall: 112, foot: 598, left: o.left, beat: nod(o, 0.5), plan: STOP_AT })
  if (handShows(o, s.misses > 0, 2)) drawTap(p, o, busX(q[0], n) + 20, BUS.y + 20)
  drawAsk(p, o, 690, t("Qual ônibus tem o desenho do tambor?"), false)
}
/** An hourglass drum with its cords: the tighter, the narrower its waist. */
function drum(g: CanvasRenderingContext2D, k: number, tight: number) {
  const w = 38 * k, h = 50 * k, waist = (28 - tight * 6) * k
  g.beginPath(); g.moveTo(-w, -h); g.quadraticCurveTo(-waist, 0, -w, h); g.lineTo(w, h); g.quadraticCurveTo(waist, 0, w, -h); g.closePath(); g.fillStyle = "#8a4a26"; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke()
  g.strokeStyle = "#f4e4c3"; g.lineWidth = 1.7 * k
  for (let c = -3; c <= 3; c++) { g.beginPath(); g.moveTo(c / 3 * w * 0.94, -h); g.quadraticCurveTo(c / 3 * waist * 0.8, 0, c / 3 * w * 0.94, h); g.stroke() }
  for (const s of [-1, 1]) { g.fillStyle = "#d9a441"; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.ellipse(0, s * h, w + 3 * k, 9 * k, 0, 0, 7); g.fill(); g.stroke(); disc(g, 0, s * h - k, w - 4 * k, "#f7ead0", 5 * k) }
}
