// The games where something goes by, drawn: Passo longo, passo curto, Metade para cada um, O voo do cisne and Os sons
// nos vidros.
import { humanIdle, humanSit, type HumanPose } from "@/lib/chicken/humanoid"
import { t } from "@/lib/i18n"
import { LANTERN, lanternTime, litLanterns, passTime, strengthAt, wantedOf, wayAt } from "@/lib/pigchicken/lessons/dynamics"
import { HOCKET_BAR, HOCKET_STEPS, hocketWhole, mineHocket, strokesOf } from "@/lib/pigchicken/lessons/hocket"
import { groupsOf, meterPattern } from "@/lib/pigchicken/lessons/meter"
import { JAR_Y, crackedJars, foundJars, jarX, layersOf, type JarIcon } from "@/lib/pigchicken/lessons/timbre"
import { drawCrowd, folk, inRow, warm, type CrowdPlan } from "./crowd"
import { INK, type Pen, box, clamp01, disc, ease, glowOf, hopOf, noise, personOf, poly } from "./pen"
import { drawAsk, drawCount, drawHand, drawNote, drawTap, handShows } from "./turn"
import { fallenOf, type LessonDraw, type View } from "./view"

const over = (o: View) => o.s.phase === "clear" || o.s.phase === "won"
const runs = (o: View) => o.s.phase === "show" || o.s.phase === "play" || over(o)
/** s since what runs began: the round's reward starts a moment after the round is done. */
const clock = (o: View) => o.s.phase === "clear" ? Math.max(0, o.s.t - 0.35) : o.s.t
const nod = (o: View, each = 0.6) => Math.floor(o.time / each) % 2 ? 1 : -1
const GOOD = "#4dff88", BAD = "#ff3b30"
/** A game in time: the count before her turn and, while it is taught, what to do. */
function timed(p: Pen, o: View, x: number, ask: string) {
  if (o.edited) return
  if (o.s.phase === "play" && !o.s.at[0] && o.c.lit) { drawAsk(p, o, x, ask); return }
  if (o.s.phase === "show" && o.left > 4) { drawAsk(p, o, x, ask); return }
  drawCount(p, x, o.left, o.s.phase === "play" && !o.s.at[0])
}

// ---------- Passo longo, passo curto ----------
// px of a quick beat on the ground, where a stone is under the one who leads, and the ground
const STEP_PX = 70, HERE = 600, WAY = 480
const GROUP = { long: "#e2a336", short: "#2f8fb0" }
const DANCERS = folk(["#b8322f", "#fbf6ea", "#2f6f9e", "#fbf6ea", "#d28a2c", "#fbf6ea"], ["#2c3350", "#f4e9d4"], { band: "#e9c46a", skins: ["#d9a077", "#e7b48a", "#c98a5e"] })
const LINE: CrowdPlan = { w: 1150, out: 700, inLine: true, placed: n => Array.from({ length: n }, (_, k) => ({ home: HERE - 84 - k * Math.min(84, 470 / n), side: -1 as const })) }
const linked = (up: boolean): HumanPose => ({ ...humanIdle({ skel: "adult", zombiePose: false }, 0), armF: { a: 82, b: 20 }, armB: { a: -82, b: -20 }, lean: up ? -3 : 3, footF: { x: up ? 15 : 2, y: up ? 14 : 0, pitch: 0 }, footB: { x: -9, y: 0, pitch: 0 } })
const leading = (up: boolean): HumanPose => ({ ...linked(up), armF: { a: up ? 138 : 116, b: 20 } })
export const drawMeter: LessonDraw = (p, o) => {
  const { s, v } = o, pat = meterPattern(v, s.round), groups = groupsOf(v), steps = pat.steps, now = runs(o) ? clock(o) / pat.step : 0, down = fallenOf(s), play = s.phase === "play", sees = o.edited || o.c.lit || s.phase !== "play"
  const starts = pat.hits[0], lap = Math.floor(now / steps)
  // the stones come along the way: a long step is a wide gap, a short one a narrow gap
  let from = 0, till = starts[0]
  for (let l = lap - 2; l <= lap + 2; l++) starts.forEach((k, g) => {
    const at = l * steps + k, x = HERE + (at - now) * STEP_PX, len = groups[g], long = len > 2
    if (at <= now + 0.001) { from = at; till = at + len }
    if (at < 0 || x < -60 || x > 1210) return
    const m = s.marks.get(k), mine = m && Math.abs(at - (now - m.t / pat.step)) < steps / 2 ? m : undefined, told = mine ? clamp01(1.3 - mine.t) : 0, gone = at < now - 0.2, seen = sees || gone || mine
    // the quick beats of the step: pebbles between two stones
    for (let j = 1; j < len; j++) { const px = x + j * STEP_PX; if (px > -20 && px < 1180) p.oval(px, WAY + 3, 7, 4, "#8f8265", seen ? 0.85 : 0) }
    if (!seen) return
    if (told) p.glow(x, WAY, 90, mine!.good ? GOOD : BAD, told)
    const fill = mine ? mine.good ? "#8ff0ae" : "#ff8a7a" : long ? GROUP.long : GROUP.short
    p.put(`meter-stone:${long}:${fill}`, 112, 44, g => { disc(g, 0, 5, long ? 46 : 33, "#6f644c", 15); disc(g, 0, 0, long ? 46 : 33, fill, 13); g.globalAlpha = 0.35; disc(g, -6, -4, long ? 28 : 18, "#ffffff", 5); g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, long ? 46 : 33, 13, 0, 0, 7); g.stroke() }, x, WAY + (mine && !mine.good ? 7 : 0) + down * 20, { a: mine && !mine.good ? 0.14 : 0 })
  })
  // they all go over them together: a long step is a long, high leap
  const len = Math.max(1, till - from), u = runs(o) ? clamp01((now - from) / len) : 0, lift = Math.sin(Math.PI * u) * (16 + len * 17), up = u > 0.1 && u < 0.85, stamp = o.pressed(0), trip = play && s.missT < 0.5 ? Math.sin(s.missT * 26) * 0.16 * (1 - s.missT / 0.5) : 0
  // (where the step comes down: what she waits for)
  if (play) p.ring(HERE, WAY, 52, "#fff6e2", 3, 0.5)
  drawCrowd(p, o, { id: "dance", people: DANCERS, tall: 140, foot: WAY + 4, left: o.left, beat: 1, plan: LINE, facing: 1, set: () => ({ pose: [`l${up}`, () => linked(up)], lift: lift * 0.86 }) })
  if (stamp < 0.4) { p.ripple(HERE, WAY, 40, stamp, s.missT < 0.06 ? "#ff8a7a" : "#fff3c9", 0.4); for (let k = 0; k < 6; k++) p.oval(HERE + (k - 2.5) * 20 * (1 + stamp * 3), WAY - 6 - stamp * 60 * noise(k), 7 * (1 - stamp / 0.4) + 1, 6 * (1 - stamp / 0.4) + 1, "#d8c9a4", 0.8) }
  p.oval(HERE, WAY + 4, 30 - lift * 0.15, 6, INK, 0.25)
  const lead = (high: boolean, mood: "scared" | "happy", alpha = 1) => p.person("meter-lead", personOf("humano-mulher", { skin: "#e7b48a", top: "#b8322f", band: "#fbf3df", legs: "#f4e9d4", shoes: INK }), HERE, WAY + 4 - lift, { tall: 150, alpha, a: trip + down * 0.3, pose: [`k${high}`, () => leading(high)], face: { mood } })
  warm(o, () => { for (const high of [true, false]) for (const mood of ["scared", "happy"] as const) lead(high, mood, 0) })
  lead(up, s.missT < 0.6 && play ? "scared" : "happy")
  p.put("meter-scarf", 50, 40, g => { g.beginPath(); g.moveTo(-20, 12); g.quadraticCurveTo(-6, -16, 20, -12); g.quadraticCurveTo(8, 2, 16, 14); g.quadraticCurveTo(0, 6, -20, 12); g.closePath(); g.fillStyle = "#fffaf0"; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke() }, HERE + 62, WAY - 126 - lift - (up ? 14 : 0), { a: up ? -0.5 : 0.2 })
  if (handShows(o, !!s.at[0], 0.2)) drawHand(p, HERE + 4, WAY + 20, u < 0.2 || u > 0.94)
  timed(p, o, 575, t("Bata o pé em cada pedra"))
}

// ---------- Metade para cada um ----------
const SIDE = ["#d8433b", "#2f8fb0"], SEAT = [290, 910], BAR_TOP = 428
const WATCH = folk(["#f4ead6", "#d28a2c", "#7a4fa3", "#3f9d6b", "#e9c46a", "#b8322f"], ["#7a4a2f", "#2f5f5a"], { skins: ["#b57a4e", "#a96b43"], hair: { style: "gorro", color: "#1d1412", cap: "#f4ead6", tie: "#e9c46a" } })
const STEPS_AT: CrowdPlan = { w: 1200, out: 700, placed: inRow(505, 695, 60) }
const barX = (i: number, k: number) => SEAT[i] - 161 + k * 46
const seat = (hit: boolean): HumanPose => ({ ...humanIdle({ skel: "adult", zombiePose: false }, 0), armF: { a: hit ? 52 : 92, b: hit ? 20 : 50 }, armB: { a: 40, b: 40 }, lean: hit ? 9 : 2 })
export const drawHocket: LessonDraw = (p, o) => {
  const { s, c } = o, pat = hocketWhole(c), play = s.phase === "play", at = runs(o) ? (clock(o) / pat.step) % HOCKET_STEPS : 0, mine = s.phase === "won" ? [0, 1] : mineHocket(c), down = fallenOf(s), list = strokesOf(pat)
  const whole = s.phase === "won" ? 1 : s.phase === "clear" ? ease(s.t) : 0
  p.glow(600, 250, 220, "#ffe6a3", 0.2 + whole * 0.75)
  for (const side of [-1, 1]) p.put("hocket-gate", 220, 420, g => {
    // (the left half: its inner side is straight)
    const steps: [number, number][] = [[100, 205], [100, -200], [86, -200], [78, -168], [64, -160], [64, -128], [44, -120], [44, -84], [22, -76], [22, -36], [0, -28], [0, 16], [-26, 24], [-26, 74], [-52, 84], [-52, 140], [-84, 150], [-84, 205]]
    poly(g, steps, "#b5654a", "#6a2f22", 5)
    for (const [y, l] of [[-80, 34], [-32, 14], [20, -10], [80, -36], [146, -64]]) { g.fillStyle = "#d98e6b"; g.fillRect(l, y, 98 - l, 10); g.fillStyle = "#8c4632"; g.fillRect(l, y + 10, 98 - l, 5) }
    for (const y of [-140, -58, 48, 112]) { disc(g, 74, y, 11, "#e9c46a"); disc(g, 74, y, 6, "#8c4632") }
  }, 600 + side * 124, 262 + down * 24, { flip: side > 0, a: side * down * 0.14 })
  drawCrowd(p, o, { id: "ubud", people: WATCH, tall: 104, foot: 520, left: o.left, beat: nod(o), plan: STEPS_AT })
  // where the ball is: from the stroke that sent it to the one that will send it back
  const n = list.length, after = list.findIndex(q => q.k > at + 1e-6), b = list[after < 0 ? 0 : after], a = list[(after < 0 ? n - 1 : after - 1 + n) % n], long = (b.k - a.k + HOCKET_STEPS) % HOCKET_STEPS || HOCKET_STEPS, u = ((at - a.k + HOCKET_STEPS) % HOCKET_STEPS) / long
  const toMe = mine.includes(b.i), hides = play && !o.c.lit && toMe
  ;[0, 1].forEach(i => {
    const x = SEAT[i], own = mine.includes(i), hits = pat.hits[i], struck = Math.min(o.pressed(i), ...hits.map(k => o.lit(HOCKET_BAR[i] + k))), hit = struck < 0.14, sad = own && play && s.missT < 0.6
    if (own && play) p.glow(x, 410, 210, "#ffe9a8", 0.4 + 0.1 * Math.sin(o.time * 4))
    const player = (strikes: boolean, mood: "scared" | "neutral", alpha = 1) => p.person(`hocket${i}`, personOf(i ? "humano-homem" : "humano-mulher", { skin: "#b57a4e", top: SIDE[i], band: "#e9c46a", legs: i ? "#e9c46a" : "#7a4fa3", shoes: "#b57a4e" }), x + (i ? 50 : -50), 506, { tall: 168, alpha, flip: !!i, pose: [`g${strikes}`, () => seat(strikes)], face: { mood } })
    if (i === 0) warm(o, () => { for (const strikes of [true, false]) player(strikes, "scared", 0) })
    player(hit, sad ? "scared" : "neutral")
    p.put(`hocket-frame${i}`, 400, 130, g => {
      box(g, -186, -20, 372, 76, 14, i ? "#23506b" : "#8c2f24", INK, 5)
      for (let k = 0; k < 6; k++) { const px = -150 + k * 60; poly(g, [[px, 44], [px - 20, 24], [px, 4], [px + 20, 24]], "#e9c46a", "#a87a24", 2) }
      box(g, -196, -34, 392, 22, 8, "#c9953a", INK, 4); box(g, -168, 52, 34, 14, 3, INK); box(g, 134, 52, 34, 14, 3, INK)
    }, x, 508 + down * 10, { k: own && o.hover === i ? 1.03 : 1, a: down * (i ? 0.06 : -0.06) })
    for (let k = 0; k < HOCKET_STEPS; k++) {
      const used = hits.includes(k), m = s.marks.get(i * HOCKET_STEPS + k), told = m ? clamp01(1 - m.t / 0.6) : 0, on = used ? glowOf(o.lit(HOCKET_BAR[i] + k), 0.35) : 0, bx = barX(i, k)
      p.put(`hocket-bar${used}`, 44, 64, g => { box(g, -18, -27, 36, 54, 6, used ? "#e9b949" : "#a3875a", "#5c3b12", 3); g.fillStyle = "rgba(255,255,255,.4)"; g.fillRect(-12, -22, 7, 42) }, bx, BAR_TOP + 32 + Math.max(on, told) * 7)
      if (on) p.glow(bx, BAR_TOP + 24, 50, "#fff3c9", on)
      if (m && told) { p.glow(bx, BAR_TOP + 20, 74, m.good ? GOOD : BAD, told); p.rect(bx - 15, BAR_TOP + 10, 30, 46, m.good ? "#c9ffd9" : "#ff6a5e", told * 0.8) }
    }
  })
  // the ring that closes on the bar as the ball gets to her
  if (toMe && !hides && (play || s.phase === "show")) { const bx = barX(b.i, b.k); p.ring(bx, BAR_TOP + 4, 16 + (1 - u) * 56, "#fff6e2", 5, 0.25 + u * 0.75) }
  // (a ball she missed bursts there, and the next one comes from the other side)
  const lost = play && s.at[0] && s.missT < 0.5 && mine.includes(a.i)
  if (runs(o) && !lost) {
    const spot = (w: number) => ({ x: barX(a.i, a.k) + (barX(b.i, b.k) - barX(a.i, a.k)) * w, y: BAR_TOP - Math.sin(Math.PI * w) * (a.i === b.i ? 60 : 120 + Math.min(3, long) * 56) }), dim = hides ? clamp01((0.42 - u) / 0.14) : 1
    for (let k = 5; k > 0; k--) { const w = u - k * 0.035; if (w > 0) { const q = spot(w); p.oval(q.x, q.y, 15 - k * 2, 15 - k * 2, "#ffd98a", dim * (0.5 - k * 0.07)) } }
    const q = spot(u); p.glow(q.x, q.y, 64, "#ffd24a", dim); p.oval(q.x, q.y, 18, 18, INK, dim); p.oval(q.x, q.y, 15, 15, "#fff3c9", dim)
  } else if (lost) for (let k = 0; k < 9; k++) { const w = s.missT / 0.5; p.oval(barX(a.i, a.k) + Math.cos(k * 0.7) * 90 * w, BAR_TOP - Math.abs(Math.sin(k * 0.7)) * 80 * w + 60 * w * w, 7 * (1 - w) + 1, 7 * (1 - w) + 1, "#ff8a5e", 1 - w) }
  if (handShows(o, !!s.at[0], 0.2) && mine.length === 1) drawHand(p, SEAT[0] + 20, BAR_TOP + 70, toMe ? u > 0.93 : u < 0.12)
  timed(p, o, 600, t("Rebata a bola quando ela chegar"))
}

// ---------- O voo do cisne ----------
const SKY = { l: 300, r: 1180, low: 470, high: 350 }
const SKATERS = folk(["#a8564a", "#3f5f8a", "#c9a25a", "#5a7f6a", "#7a5a8a"], ["#26303f", "#4a3a3a"], { skins: ["#f4c7a1", "#f0c39c", "#e7b48a"], hair: { style: "gorro", color: "#8a5a34", cap: "#b8322f", tie: "#f4f8fb" }, band: "#f4f8fb" })
const ICE: CrowdPlan = { w: 1250, out: 600, placed: inRow(430, 1080) }
const flyY = (level: number) => SKY.low - level * SKY.high
function swan(p: Pen, x: number, y: number, wing: number, a: number) {
  p.put(`dyn-swan${wing}`, 190, 170, g => {
    g.strokeStyle = "#5f7590"; g.lineWidth = 3.5; g.fillStyle = "#ffffff"
    const back = () => { g.beginPath(); g.moveTo(-14, -4); g.quadraticCurveTo(-34, -20 - wing * 26, -52, -6 - wing * 34); g.quadraticCurveTo(-24, 6, 10, 6); g.closePath(); g.fillStyle = "#d5e0ea"; g.fill(); g.stroke(); g.fillStyle = "#ffffff" }
    back()
    g.beginPath(); g.moveTo(-52, 2); g.quadraticCurveTo(-30, 26, 6, 20); g.quadraticCurveTo(30, 16, 44, -4); g.quadraticCurveTo(54, -20, 66, -22); g.lineTo(68, -32); g.quadraticCurveTo(46, -36, 34, -16); g.quadraticCurveTo(24, -2, 4, -4); g.quadraticCurveTo(-22, -12, -52, 2); g.closePath(); g.fill(); g.stroke()
    disc(g, 68, -28, 9, "#5f7590"); disc(g, 68, -28, 7, "#ffffff"); poly(g, [[74, -31], [92, -25], [74, -22]], "#f08a3c", "#5f7590", 2); disc(g, 70, -30, 2, INK)
    g.beginPath(); g.moveTo(14, 0); g.quadraticCurveTo(0, -20 - wing * 46, -22, -12 - wing * 62); g.quadraticCurveTo(-34, -2 - wing * 20, -18, 10); g.quadraticCurveTo(0, 14, 14, 0); g.closePath(); g.fillStyle = "#ffffff"; g.fill(); g.stroke()
  }, x, y, { a })
}
export const drawDynamics: LessonDraw = (p, o) => {
  const { s, c, c: { q, lit } } = o, n = q.length, play = s.phase === "play", long = passTime(c), pass = play ? Math.floor(s.t / long) : 0, at = play ? s.t - pass * long : s.phase === "show" ? s.t : 0, X = (w: number) => SKY.l + w / long * (SKY.r - SKY.l), done = over(o), known = o.edited || done || lit, near = (o.v.near as number) / 100
  const own = strengthAt(c, s.t), level = play ? own.level : s.phase === "show" ? wayAt(c, at) : 0, lights = litLanterns(c), down = fallenOf(s)
  // how loud it is: the same rings that carry the swan leave from the piano
  if (play || s.phase === "show") for (let k = 0; k < 3; k++) { const u = (o.time * 1.1 + k / 3) % 1; p.ring(176, 500, 40 + u * (30 + level * 150), "#fff6e2", 3 + level * 5, (1 - u) * (0.12 + level * 0.7)) }
  // the way, with help
  if (known && s.phase !== "idle") for (let w = 0.25; w < long - 0.2; w += 0.17) p.oval(X(w), flyY(wayAt(c, w)), 3.5, 3.5, "#ffffff", 0.55)
  for (let k = 0; k < n; k++) {
    const x = X(lanternTime(c, k)), want = s.phase === "idle" && !o.edited ? 0.5 : wantedOf(c, k), y = flyY(want), on = done || (play && lights[k]), age = o.lit(LANTERN + k), flash = glowOf(age, 0.8), since = play ? at - lanternTime(c, k) : -1, miss = play && own.touched && !on && since > 0.05 && since < 0.8, fresh = play && on && since >= 0 && since < 0.7, shows = known || on || flash > 0.05 || s.phase === "idle"
    p.line(x, 548, x, shows ? y + 20 : flyY(1), "#3b4a60", 5); p.oval(x, 550, 20, 6, "#f4f8fb")
    if (!shows) continue
    // how far off still lights it
    if (!on && play) p.put(`dyn-reach${Math.round(near * 100)}`, 84, near * SKY.high * 2 + 12, g => { g.strokeStyle = "rgba(255,246,216,.75)"; g.setLineDash([7, 7]); g.lineWidth = 3; g.beginPath(); g.ellipse(0, 0, 36, near * SKY.high, 0, 0, 7); g.stroke(); g.setLineDash([]) }, x, y)
    if (on || flash) p.glow(x, y, 96, "#ffb347", on ? 0.95 : flash)
    if (fresh) p.ring(x, y, 34 + since * 90, GOOD, 6, 1 - since / 0.7); if (miss) p.glow(x, y, 80, BAD, 1 - since / 0.8)
    p.put(`dyn-lantern${on || flash > 0.3}`, 62, 84, g => { const l = on || flash > 0.3; box(g, -18, -27, 36, 52, 5, l ? "#ffe08a" : "#54657e", INK, 4); if (l) { g.beginPath(); g.moveTo(0, -18); g.bezierCurveTo(13, 0, 12, 18, 0, 18); g.bezierCurveTo(-12, 18, -13, 0, 0, -18); g.fillStyle = "#ff8c2f"; g.fill() } else { g.fillStyle = "#f4f8fb"; g.beginPath(); g.ellipse(0, -27, 22, 9, 0, Math.PI, 0); g.fill() } poly(g, [[-24, -27], [24, -27], [0, -41]], INK); box(g, -22, 23, 44, 8, 3, INK) }, x, y, { a: down * (noise(k) - 0.5) })
  }
  // the piano on the ice, that plays by itself as loud as she lets it
  p.put("dyn-piano", 380, 220, g => {
    poly(g, [[-150, -30], [-40, -96], [140, -104], [150, -34]], "#26303f", "#11151d", 5)
    box(g, -170, -34, 330, 46, 8, "#1b2330", "#11151d", 5); box(g, -186, -22, 60, 20, 4, "#f7f2e6", "#11151d", 4); g.fillStyle = "#11151d"; for (let k = 0; k < 4; k++) g.fillRect(-178 + k * 14, -22, 6, 11)
    for (const x of [-140, 40, 138]) box(g, x - 7, 12, 14, 84, 3, "#1b2330", "#11151d", 3)
    g.strokeStyle = "#d9a441"; g.lineWidth = 3; g.beginPath(); g.moveTo(-30, -88); g.lineTo(120, -94); g.stroke()
  }, 190, 524, { k: 0.74, a: down * 0.05 })
  const beat = Math.floor(o.time * 5) % 2 === 0 && level > 0.02
  p.person("dyn-pianist", personOf("humano-homem", { skin: "#f4c7a1", top: "#3b4a63", band: "#f7f2e6", legs: "#26303f", shoes: "#11151d", hair: { style: "curto", color: "#c98a3d" } }), 42, 590, { tall: 122, pose: [`sit${beat}`, () => ({ ...humanSit({ skel: "adult" }, 0), armF: { a: beat ? 76 : 62, b: 18 }, armB: { a: 60, b: 24 } })] })
  // the swan, and where it has been
  if (play || s.phase === "show") for (let k = 1; k < 16; k++) { const w = at - k * 0.06; if (w > 0) p.oval(X(w), flyY(play ? strengthAt(c, pass * long + w).level : wayAt(c, w)) + 6, 5 - k * 0.25, 5 - k * 0.25, "#ffffff", 0.6 - k * 0.035) }
  const fly = done ? { x: 700 + Math.sin(o.time * 0.9) * 330, y: 190 + Math.sin(o.time * 1.8) * 60, a: 0 } : { x: X(at), y: flyY(level), a: play ? own.held && level < 1 ? -0.3 : !own.held && level > 0 ? 0.26 : 0 : s.phase === "show" ? (wayAt(c, at) - wayAt(c, at + 0.1)) * 1.6 : 0 }
  const beats = play ? own.held : s.phase === "show" ? wayAt(c, at + 0.1) > level + 0.005 : done, flap = beats ? Math.round((Math.sin(o.time * 17) * 0.5 + 0.5) * 3) / 3 : level > 0.02 ? 0.34 : 0
  swan(p, fly.x, s.phase === "broken" ? SKY.low : fly.y, flap, fly.a)
  drawCrowd(p, o, { id: "ice", people: SKATERS, tall: 104, foot: 596, left: o.left, beat: nod(o, 0.7), plan: ICE })
  if (handShows(o, s.at.length > 4, 0.5)) drawHand(p, 720, 470, o.time % 2 < 1.1)
  drawAsk(p, o, 625, t("Segure para subir, solte para descer"), false)
}

// ---------- Os sons nos vidros ----------
const SHOP = folk(["#e07ab0", "#2f9e77", "#3b8fd6", "#f2b632", "#7d5bd0"], ["#8fa3b8", "#c9b48c"], { skins: ["#f0c39c", "#e7b48a"], hair: { color: "#1d1a22" } })
const SHOP_AT: CrowdPlan = { w: 1120, out: 600, placed: inRow(270, 850) }
const ICONS: Record<JarIcon, (g: CanvasRenderingContext2D) => void> = {
  drum: g => { box(g, -24, -12, 48, 30, 4, "#fff6e2", INK, 4); disc(g, 0, -12, 25, INK, 9); disc(g, 0, -12, 21, "#fff6e2", 6); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(-26, -34); g.lineTo(-6, -14); g.moveTo(26, -34); g.lineTo(6, -14); g.stroke() },
  bass: g => { g.strokeStyle = INK; g.lineWidth = 7; g.beginPath(); g.moveTo(6, -36); g.lineTo(0, 6); g.stroke(); disc(g, -2, 16, 21, INK, 18); disc(g, -2, 16, 16, "#fff6e2", 13); box(g, -2, -40, 16, 9, 3, INK) },
  keys: g => { box(g, -28, -18, 56, 36, 4, "#fff6e2", INK, 4); g.fillStyle = INK; for (const x of [-14, 0, 14]) g.fillRect(x - 1.5, 0, 3, 16); for (const x of [-18, -4, 10]) g.fillRect(x, -16, 8, 18) },
  bell: g => { g.beginPath(); g.moveTo(-24, 14); g.bezierCurveTo(-14, 4, -18, -28, 0, -30); g.bezierCurveTo(18, -28, 14, 4, 24, 14); g.closePath(); g.fillStyle = "#fff6e2"; g.fill(); g.strokeStyle = INK; g.lineWidth = 4; g.stroke(); disc(g, 0, 20, 6, INK) },
  shaker: g => { g.save(); g.rotate(0.5); disc(g, 0, -10, 18, INK, 22); disc(g, 0, -10, 14, "#fff6e2", 18); box(g, -4, 10, 8, 28, 3, INK); g.restore() },
  flute: g => { g.save(); g.rotate(-0.5); box(g, -36, -6, 72, 12, 6, "#fff6e2", INK, 4); for (const x of [-10, 2, 14, 26]) disc(g, x, 0, 2.6, INK); g.restore() },
  strings: g => { disc(g, 0, -8, 13, INK); disc(g, 0, 14, 18, INK); disc(g, 0, -8, 9, "#fff6e2"); disc(g, 0, 14, 14, "#fff6e2"); g.strokeStyle = INK; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -36); g.lineTo(0, 20); g.stroke() },
}
export const drawTimbre: LessonDraw = (p, o) => {
  const { s, c, c: { q, lit } } = o, layers = layersOf(o.v), n = layers.length, play = s.phase === "play", done = s.phase === "clear", idle = s.phase === "idle", cracked = idle ? [] : crackedJars(c), found = play || done ? foundJars(c) : [], down = fallenOf(s)
  const beat = Math.min(...layers.map((_, i) => o.lit(i))), thump = o.now ? glowOf(beat, 0.25) : 0
  for (const side of [-1, 1]) {
    p.put("timbre-horn", 150, 150, g => { disc(g, 0, 0, 66, "#1c2430"); disc(g, 0, 0, 58, "#46566b"); disc(g, 0, 0, 40, "#2a3544"); disc(g, 0, 0, 17, "#8fa3b8") }, 560 + side * 470, 184, { k: 1 + thump * 0.09 })
    if (play) for (let k = 0; k < 2; k++) { const u = (o.time * 1.3 + k / 2) % 1; p.arc(560 + side * 470, 184, 70 + u * 60, side > 0 ? -0.8 : Math.PI - 0.8, side > 0 ? 0.8 : Math.PI + 0.8, "#bfe4ff", 4, 0.7 * (1 - u)) }
  }
  // how many instruments play, and the ones already found
  if (!idle && s.phase !== "won") for (let k = 0; k < q.length; k++) {
    const x = 560 + (k - (q.length - 1) / 2) * 84, got = found[k], l = got === undefined ? null : layers[got], fresh = got !== undefined && o.pressed(got) < 0.5
    if (l) p.glow(x, 178, 58, l.color, 0.7)
    p.put(`timbre-slot:${l?.icon ?? ""}`, 78, 78, g => { disc(g, 0, 0, 34, "#1c2430"); disc(g, 0, 0, 29, l ? l.color : "#2a3544"); if (l) { g.scale(0.62, 0.62); ICONS[l.icon](g) } else { g.strokeStyle = "#8fa3b8"; g.lineWidth = 3; g.setLineDash([6, 6]); g.beginPath(); g.arc(0, 0, 24, 0, 7); g.stroke(); g.setLineDash([]) } }, x, 178, { k: fresh ? 1.25 - o.pressed(got!) * 0.5 : 1 })
  }
  layers.forEach((l, i) => {
    const crack = cracked.includes(i), got = found.includes(i) || (done && q.includes(i)), tells = got || lit || s.phase === "won" || o.edited, on = tells && o.now ? glowOf(o.lit(i), 0.35) : 0, fresh = s.missI === i && s.missT < 0.7 && crack
    const x = jarX(i, n) + (fresh ? o.shake : 0) + (got ? 0 : Math.sin(o.lit(i) * 60) * on * 3), press = hopOf(o.pressed(i), 8, 0.2) + (got ? on * 16 : on * 5), y = JAR_Y + down * (20 + noise(i) * 60)
    if (fresh) p.glow(x, y, 120, BAD, 1 - s.missT / 0.7); else if (got) p.glow(x, y + 20, 120, l.color, 0.45 + on * 0.5)
    if (play && got && o.pressed(i) < 0.7) p.glow(x, y, 120, GOOD, 1 - o.pressed(i) / 0.7)
    p.put(`timbre-jar:${l.icon}:${crack}:${got}`, 140, 210, g => {
      g.beginPath(); g.moveTo(-36, -78); g.lineTo(-36, -62); g.quadraticCurveTo(-58, -54, -58, -30); g.lineTo(-58, 76); g.quadraticCurveTo(-58, 92, -42, 92); g.lineTo(42, 92); g.quadraticCurveTo(58, 92, 58, 76); g.lineTo(58, -30); g.quadraticCurveTo(58, -54, 36, -62); g.lineTo(36, -78); g.closePath()
      g.fillStyle = "rgba(216,236,240,.34)"; g.fill()
      g.save(); g.clip(); g.fillStyle = l.color; g.globalAlpha = crack ? 0.2 : got ? 0.95 : 0.55; g.fillRect(-60, got ? -34 : -8, 120, 130); g.restore()
      g.strokeStyle = "#e4f1f3"; g.lineWidth = 5; g.stroke(); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 6; g.beginPath(); g.moveTo(-44, -20); g.lineTo(-44, 52); g.stroke()
      g.save(); g.translate(4, 32); g.scale(1.2, 1.2); g.globalAlpha = crack ? 0.45 : 1; ICONS[l.icon](g); g.restore()
      if (crack) { g.strokeStyle = "#17120f"; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-30, -50); g.lineTo(-8, -18); g.lineTo(-24, 8); g.lineTo(12, 34); g.lineTo(-2, 62); g.lineTo(26, 88); g.moveTo(-8, -18); g.lineTo(26, -34); g.moveTo(12, 34); g.lineTo(48, 24); g.stroke() }
    }, x, y - press, { a: down * (noise(i) - 0.5) * 1.2, k: o.hover === i && !got && !crack ? 1.05 : 1 })
    p.put("timbre-lid", 90, 30, g => { box(g, -40, -10, 80, 20, 6, "#8a5a34", INK, 4) }, x + (got ? 46 : 0), y - 88 - press - (got ? 20 + on * 12 : 0), { a: got ? 0.8 + on * 0.3 : 0 })
    // what is in it comes out with each of its sounds
    if (got && on) for (let k = 0; k < 2; k++) drawNote(p, x - 18 + k * 30, y - 104 - (1 - on) * 46 - k * 12, "#fff6e2", on)
  })
  drawCrowd(p, o, { id: "shop", people: SHOP, tall: 112, foot: 598, left: 0, beat: thump > 0.3 ? 1 : -1, plan: SHOP_AT })
  if (handShows(o, found.length > 0, 2.5)) drawTap(p, o, jarX(q[0], n) + 10, JAR_Y + 30)
  drawAsk(p, o, 560, q.length > 1 ? t("Quais destes sons estão tocando?") : t("Qual destes sons está tocando?"), false)
}
