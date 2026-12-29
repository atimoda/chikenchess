// The games answered with notes, drawn: As quatro vozes da esquina, As ovelhas na pauta, As pontes de Veneza, A escada
// que falta degrau and O tambor que fala.
import { humanIdle, type HumanPose } from "@/lib/chicken/humanoid"
import { KEYS, KEY_COUNT, LOW, SINGER, isBlack, keyBox } from "@/lib/pigchicken/lessons/chords"
import { CONTOUR_NOTE, DOWN, UP } from "@/lib/pigchicken/lessons/contour"
import { STONES, stoneX } from "@/lib/pigchicken/lessons/interval"
import { SCALE_STEP, STAIR, stepTop, stepX, stepWide } from "@/lib/pigchicken/lessons/scale"
import { PLACES, SHEEP, STAFF, bellX, placeMidi, placeY, sheepX } from "@/lib/pigchicken/lessons/staff"
import { NOTE_NAMES } from "@/lib/pigchicken/music"
import { INK, box, clamp01, disc, ease, glowOf, hopOf, mixN, noise, personOf, poly, text } from "./pen"
import { fallenOf, type LessonDraw, type View } from "./view"

const answered = (o: View) => o.s.phase === "clear" || o.s.phase === "won" ? 99 : o.s.phase === "play" ? o.s.at[0] ?? 0 : 0
const helped = (o: View) => o.edited || (o.c.lit && o.s.phase !== "idle")
const IDLE = { skel: "adult", zombiePose: false } as const

// ---------- As quatro vozes da esquina ----------
const singing = (on: boolean): HumanPose => ({ ...humanIdle(IDLE, 0), armF: { a: on ? 58 : -6, b: on ? 44 : 16 }, armB: { a: on ? -38 : 12, b: on ? -30 : 12 }, head: on ? -8 : 0, lean: on ? -3 : 0 })
const SUIT = ["#2c3350", "#b8322f", "#2f7f80", "#d28a2c", "#6b4a8f"], VOICE = ["#f5c542", "#ff8f6b", "#6fd0c5", "#c6a2f2"]
export const drawChords: LessonDraw = (p, o) => {
  const gone = o.gone(5)
  for (let k = 0; k < 5; k++) {
    const x = 190 + k * 180, shut = k < gone, now = k === gone - 1 ? clamp01(o.s.missT / 0.18) : 1
    p.put("chords-window", 110, 140, g => { box(g, -50, -65, 100, 130, 4, "#ffd98a", "#3b2422", 6); g.fillStyle = "#ffefc4"; g.fillRect(-46, -61, 92, 40); disc(g, -18, 34, 15, "#8a4a3c"); g.fillStyle = "#8a4a3c"; g.fillRect(-36, 44, 36, 18); disc(g, 22, 30, 14, "#5d3a55"); g.fillRect(6, 40, 34, 22); g.fillStyle = "#3b2422"; g.fillRect(-2, -62, 4, 124); g.fillRect(-47, -4, 94, 4) }, x, 118)
    if (shut) p.put("chords-shutter", 110, 140, g => { box(g, -52, -67, 104, 134, 4, "#2e4a46", "#1b2b2a", 5); g.fillStyle = "#3f625d"; for (let r = 0; r < 9; r++) g.fillRect(-45, -58 + r * 14, 90, 7) }, x, 118 - (1 - now) * 40, { alpha: now })
  }
  // the keys, in the crossing
  const names = !!o.v.names, found = o.s.phase === "play" || o.s.phase === "clear" ? o.s.at : []
  for (const black of [false, true]) for (let k = 0; k < KEY_COUNT; k++) {
    if (isBlack(k) !== black) continue
    const b = keyBox(k), on = glowOf(o.lit(k), 0.7), press = hopOf(o.pressed(k), 5, 0.2), got = found.includes(k), wrong = o.s.missI === k && o.s.missT < 0.5
    const color = wrong ? "miss" : got ? "got" : black ? "black" : "white", fill = { miss: "#e0604f", got: VOICE[1 + found.indexOf(k) % 3], black: "#2b2226", white: "#f7f2e6" }[color]
    p.put(`chords-key:${black}:${fill}`, b.w, b.h + 6, g => {
      box(g, -b.w / 2 + 1, -b.h / 2, b.w - 2, b.h, 7, fill, INK, 3)
      if (black) { g.fillStyle = "rgba(255,255,255,.16)"; g.fillRect(-b.w / 2 + 8, -b.h / 2 + 6, b.w - 16, b.h - 26) } else { g.fillStyle = "rgba(70,40,30,.13)"; g.fillRect(-b.w / 2 + 3, b.h / 2 - 18, b.w - 6, 15) }
    }, b.x, b.y + press, { k: o.hover === k ? 1.03 : 1 })
    if (on) { p.glow(b.x, b.y + b.h * 0.2, 62, "#ffd24a", on * 0.95) }
    if (names) p.put(`chords-name:${k}:${black}`, 50, 30, g => text(g, NOTE_NAMES[(LOW + k) % 12], 0, 0, black ? 17 : 21, black ? "#e9dcd0" : "#4a332c", { max: 44 }), b.x, b.y + b.h / 2 - (black ? 20 : 34) + press)
  }
  // the bass by the lamp, the others over the keys: each one goes to the key of the note that was found
  const voices = Math.max(3, o.c.q.length - 1), talk = (i: number) => o.lit(SINGER + i) < 0.62
  const man = (i: number, x: number, foot: number, on: boolean) => {
    p.oval(x, foot, 30, 6, "#241616", 0.3)
    p.person(`chords${i}`, personOf("humano-homem", { skin: ["#7a4a2f", "#a96b43", "#8f5a38", "#6b3f28", "#c98a5e"][i], top: SUIT[i], band: "#f4e4c3", legs: SUIT[i], shoes: "#f7f2e6", hair: { style: "curto", color: "#1d1412" } }), x, foot, { tall: 158, flip: i === 0 ? false : x > 550, pose: [`s${on}`, () => singing(on)], face: { mood: on ? "happy" : "neutral", talk: on ? 1 : 0 } })
  }
  man(0, 48, 640, talk(0))
  for (let j = 0; j < voices; j++) {
    const rest = 550 + (j - (voices - 1) / 2) * 150, key = found[j], age = key === undefined ? 0 : o.pressed(key), x = key === undefined ? rest : mixN(rest, keyBox(key).x, ease(age / 0.35))
    man(j + 1, x, KEYS.top + 4 - (key === undefined ? 0 : hopOf(age, 40, 0.35)), o.s.phase === "play" && !o.now ? key !== undefined && age < 0.7 : talk(j + 1))
  }
}

// ---------- As ovelhas na pauta ----------
const WIRE = "#5b5f58"
export const drawStaff: LessonDraw = (p, o) => {
  const gone = o.gone(5), done = answered(o), lit = helped(o), down = fallenOf(o.s), clef = o.v.clef === "bass"
  const post = (x: number) => p.put("staff-post", 34, 330, g => { box(g, -11, -160, 22, 325, 5, "#9a6b3f", "#4e3218", 4); g.fillStyle = "#b98149"; g.fillRect(-7, -156, 5, 312) }, x + (x < 600 ? -1 : 1) * down * 20, 300, { a: (x < 600 ? -1 : 1) * down * 0.18 })
  // the five wires; a broken one hangs from the posts, and only its trace says where the line was
  for (let k = 0; k < 5; k++) {
    const y = placeY(k * 2), n = [2, 4, 1, 3, 0][k], broke = n < gone, sway = Math.sin(o.time * 3 + k) * 5
    if (!broke) { p.line(170, y, 1130, y, WIRE, 4.5, 1, [650, y + (o.s.missT < 0.4 ? o.shake : 0)]); continue }
    p.line(170, y, 1130, y, WIRE, 1.5, 0.35)
    p.line(170, y, 215, y + 78 + sway, WIRE, 4, 1, [232, y + 14]); p.line(1130, y, 1085, y + 74 - sway, WIRE, 4, 1, [1070, y + 12])
  }
  post(160); post(1140)
  p.put(`staff-clef${clef}`, 90, 260, g => {
    g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 8
    if (clef) { disc(g, -16, -50, 11, INK); g.beginPath(); g.moveTo(-22, -52); g.bezierCurveTo(-18, -98, 34, -92, 28, -44); g.bezierCurveTo(24, 0, -8, 34, -30, 46); g.stroke(); disc(g, 40, -66, 6, INK); disc(g, 40, -30, 6, INK) } else {
      g.beginPath(); g.moveTo(-2, 34); g.bezierCurveTo(-26, 30, -20, -6, 6, -2); g.bezierCurveTo(40, 4, 32, 62, -4, 60); g.bezierCurveTo(-54, 56, -44, -4, -8, -34); g.bezierCurveTo(28, -66, 22, -116, 4, -110); g.bezierCurveTo(-16, -102, -10, -50, 2, 8); g.lineTo(12, 88); g.bezierCurveTo(14, 116, -22, 116, -22, 94); g.stroke(); disc(g, -14, 92, 9, INK)
    }
  }, 212, (placeY(0) + placeY(8)) / 2 + 2)
  // the sheep
  const q = o.edited || o.s.phase !== "idle" ? o.c.q : [], n = q.length
  q.forEach((place, k) => {
    const sung = k < done, asked = k === done && o.s.phase === "play", age = o.lit(SHEEP + k), mine = sung && o.s.phase === "play" ? o.pressed(q[k]) : 99
    const flee = o.s.phase === "broken" ? o.s.t * 260 * (0.8 + noise(k) * 0.5) : 0, x = sheepX(k, n) + flee, y = placeY(place) - hopOf(age, 26) - (k === done - 1 ? hopOf(mine, 26) : 0) + (asked ? Math.sin(o.time * 5) * 2 : 0)
    if (o.s.phase === "show" && o.now && o.now.t < 0.4 + k * (o.v.gap as number) - 0.1) return
    const size = Math.min(1, 7.6 / n)
    if (age < 0.6) p.glow(x, y, 58, "#ffe08a", glowOf(age, 0.6))
    p.put(`staff-sheep${sung}`, 104, 76, g => {
      for (const lx of [-20, -8, 12, 24]) { g.strokeStyle = "#3b3230"; g.lineWidth = 6; g.beginPath(); g.moveTo(lx, 14); g.lineTo(lx, 32); g.stroke() }
      const wool = sung ? "#ffffff" : "#e4ddd0", edge = "#8d8475"
      const puffs = [[-22, -6, 17], [-6, -15, 18], [12, -13, 17], [24, -2, 15], [8, 8, 18], [-14, 9, 17]]
      puffs.forEach(([a, b, r]) => disc(g, a, b, r + 3, edge)); puffs.forEach(([a, b, r]) => disc(g, a, b, r, wool)); disc(g, 0, 0, 20, wool)
      disc(g, 36, -8, 13, "#3b3230", 11); disc(g, 28, -17, 7, "#3b3230", 4); disc(g, 41, -11, 2.6, "#ffffff")
    }, x, y, { k: size, a: flee ? Math.sin(o.s.t * 14 + k) * 0.12 : 0 })
    if (asked) p.put("staff-here", 30, 22, g => poly(g, [[-11, -8], [11, -8], [0, 9]], "#d8433b", "#fff6e2", 3), x, y - 48 * size + Math.sin(o.time * 5) * 3)
  })
  // the bells: the low ones are bigger, and in the same order as the places on the staff
  const next = o.s.phase === "play" && lit ? q[done] : -1
  for (let i = 0; i < PLACES; i++) {
    const x = bellX(i), k = 1 - i * 0.035, swing = o.pressed(i) < 1.2 ? Math.sin(o.pressed(i) * 18) * 0.28 * (1 - o.pressed(i) / 1.2) : 0, wrong = o.s.missI === i && o.s.missT < 0.5
    if (i === next) p.glow(x, 505, 70, "#ffd24a", 0.55 + Math.sin(o.time * 5) * 0.2)
    p.line(x, 440, x + swing * 10, 458, "#5b4a30", 5)
    p.put(`staff-bell${wrong}`, 90, 100, g => {
      g.beginPath(); g.moveTo(-34, 30); g.bezierCurveTo(-24, 14, -26, -36, 0, -40); g.bezierCurveTo(26, -36, 24, 14, 34, 30); g.closePath(); g.fillStyle = wrong ? "#d9705c" : "#d9a441"; g.fill(); g.strokeStyle = "#6b4a1e"; g.lineWidth = 4; g.stroke()
      disc(g, 0, 34, 8, "#6b4a1e"); g.strokeStyle = "rgba(255,246,214,.7)"; g.lineWidth = 5; g.beginPath(); g.moveTo(-14, 10); g.quadraticCurveTo(-14, -18, -6, -28); g.stroke()
    }, x + swing * 26, 500, { a: swing, k: k * (o.hover === i ? 1.08 : 1) })
    if (o.v.names === "letters") p.put(`staff-name${placeMidi(o.v, i) % 12}`, 60, 30, g => text(g, NOTE_NAMES[placeMidi(o.v, i) % 12], 0, 0, 20, "#fff6e2", { edge: "rgba(40,26,14,.8)" }), x, 556)
    p.ripple(x, 500, 30, o.pressed(i), "#fff3c9")
  }
}

// ---------- As pontes de Veneza ----------
export const drawInterval: LessonDraw = (p, o) => {
  const down = fallenOf(o.s), water = 474 - o.spoilt * 78, { phase, at } = o.s, chosen = at[0] ?? 0, right = phase === "clear" || phase === "won" ? o.c.q[1] : 0
  // the water, that goes up with each mistake
  p.rect(330, water, 735, 600 - water, "#2f7f86")
  p.rect(330, water, 735, 7, "#7cc3bd")
  for (let k = 0; k < 11; k++) { const x = 350 + ((k * 71 + o.time * 14) % 690), y = water + 22 + (k % 4) * 24; if (y < 592) p.line(x, y, x + 34, y, "#7cc3bd", 3, 0.5, [x + 17, y - 5 + Math.sin(o.time * 2 + k) * 3]) }
  p.put("interval-gondola", 210, 70, g => { g.beginPath(); g.moveTo(-98, -22); g.quadraticCurveTo(-78, 20, 0, 20); g.quadraticCurveTo(80, 20, 96, -30); g.quadraticCurveTo(70, 2, 0, 2); g.quadraticCurveTo(-74, 2, -98, -22); g.fillStyle = "#1d1a22"; g.fill(); box(g, -22, -12, 44, 14, 4, "#b8322f") }, 700 + Math.sin(o.time * 0.12) * 190, water + 4 + Math.sin(o.time * 1.6) * 3, { alpha: 0.95 })
  // the notes at both ends: a lamp in each house
  for (const [x, i] of [[250, 1], [1128, 100]] as const) { const on = glowOf(o.lit(i), 0.9); p.glow(x, 262, 80, "#ffd24a", 0.2 + on * 0.8); p.put(`interval-lamp${on > 0.3}`, 40, 60, g => { poly(g, [[-13, -18], [13, -18], [9, 18], [-9, 18]], on > 0.3 ? "#fff3c9" : "#d9a441", INK, 3.5); poly(g, [[-17, -18], [17, -18], [0, -30]], INK) }, x, 262, { k: 1 + on * 0.18 }) }
  // the stones: posts just out of the water, that rise under each note of the leap
  const age = chosen ? o.pressed(chosen) : 99, wrong = phase === "play" && chosen > 0 && age < 1.6 && o.s.missT < 1.6
  for (let n = 1; n <= STONES; n++) {
    const x = stoneX(n), walk = o.lit(n), inBridge = right ? n <= right : wrong && n <= chosen
    const up = right ? (phase === "clear" && age < 9 ? ease((age - n * 0.05) / 0.25) : 1) : wrong && n <= chosen ? ease((age - n * 0.05) / 0.2) * (1 - ease((age - 0.75) / 0.4)) : 0
    const on = glowOf(walk, 0.5) * (n > 1 || walk < 0.5 ? 1 : 0), show = o.c.lit && walk < 0.5, y = 432 - Math.max(up * 44, show ? 22 * on : 0) + down * 60, hover = o.hover === n
    if (on) p.glow(x, y - 14, 60, "#ffe08a", on)
    p.put(`interval-stone${inBridge}`, 96, 150, g => { box(g, -40, -56, 80, 28, 7, inBridge ? "#f6ead0" : "#cdbf9f", "#5d5140", 4); box(g, -26, -28, 52, 100, 3, inBridge ? "#d8c7a0" : "#a69a80", "#5d5140", 4) }, x, y + 40, { k: hover && n > 1 ? 1.05 : 1 })
    if (o.v.numbers) p.word(String(n), x, y - 2, 20, "#4a3d2c")
  }
  if (right) p.line(stoneX(1), 372, stoneX(right), 372, "#ffe08a", 5, phase === "clear" ? 0.9 : 0.4, [(stoneX(1) + stoneX(right)) / 2, 372 - right * 14])
  if (wrong && age > 0.7) for (let k = 0; k < 5; k++) p.ring(stoneX(chosen) - 40 + k * 20, water, (age - 0.7) * 60 + k * 4, "#d8f0ea", 3, clamp01(1.4 - age))
}

// ---------- A escada que falta degrau ----------
const BLOCKS = ["#e9c46a", "#d28a4c", "#b5583f"]
const blockH = (half: number) => 20 + half * STAIR.rise
export const drawScale: LessonDraw = (p, o) => {
  const steps = o.c.q, wide = stepWide(steps), built = answered(o), down = fallenOf(o.s), lit = helped(o), all = o.edited || o.s.phase === "won" || o.s.phase === "clear"
  const stone = (h: number, fill: string) => `scale-stone:${Math.round(h)}:${fill}`
  const column = (n: number, alpha: number) => {
    const top = stepTop(steps, n), h = STAIR.foot + 74 - top, x = stepX(steps, n), on = glowOf(o.lit(SCALE_STEP + n), 0.5), fall = down * (40 + noise(n + 5) * 190), fill = n ? BLOCKS[steps[n - 1] - 1] : "#cdbf9f"
    p.put(stone(h, fill) + Math.round(wide), wide + 4, h + 6, g => {
      box(g, -wide / 2, -h / 2, wide, h, 4, "#d9c08c", "#6b4f2a", 4)
      g.fillStyle = "#c4a86f"; for (let y = -h / 2 + 44; y < h / 2 - 10; y += 34) g.fillRect(-wide / 2 + 3, y, wide - 6, 4)
      box(g, -wide / 2, -h / 2, wide, 20, 4, fill, "#6b4f2a", 4)
    }, x, top + h / 2 + fall, { alpha, a: down * (noise(n) - 0.5) * 0.7 })
    if (on) { p.glow(x, top, 64, "#ffe08a", on * alpha); p.rect(x - wide / 2 + 3, top + 2, wide - 6, 15, "#fff6d8", on * alpha) }
  }
  const last = all ? steps.length : built
  // the door up there: dark until the stair reaches it
  const home = o.edited || o.s.phase === "won" || o.s.phase === "clear"
  p.put(`scale-door:${home}`, 78, 126, g => {
    g.beginPath(); g.moveTo(-32, 58); g.lineTo(-32, -18); g.quadraticCurveTo(-32, -44, 0, -58); g.quadraticCurveTo(32, -44, 32, -18); g.lineTo(32, 58); g.closePath()
    g.fillStyle = home ? "#ffdf8c" : "#4a2f2a"; g.fill(); g.lineWidth = 6; g.strokeStyle = "#7a5228"; g.stroke()
  }, 872, 134)
  if (home) p.glow(872, 140, 110, "#ffd24a", 0.55)
  for (let n = 0; n <= steps.length; n++) {
    if (n <= last) column(n, 1 - down)
    else if (lit && o.s.phase !== "idle") column(n, o.lit(SCALE_STEP + n) < 0.9 ? 0.75 * glowOf(o.lit(SCALE_STEP + n), 0.9) : 0)
    // (with no help, a spark says how far along the stair the tune is, never how high)
    else { const on = glowOf(o.lit(SCALE_STEP + n), 0.4); if (on) { p.glow(stepX(steps, n), 596, 40, "#ffe08a", on); p.oval(stepX(steps, n), 596, 8, 8, "#fff6d8", on) } }
  }
  // who climbs it
  const at = Math.min(last, steps.length), age = o.s.phase === "play" && built ? o.pressed(steps[built - 1]) : 9, u = ease(age / 0.3), from = Math.max(0, at - 1)
  const x = all ? stepX(steps, steps.length) : mixN(stepX(steps, from), stepX(steps, at), u), y = (all ? stepTop(steps, steps.length) : mixN(stepTop(steps, from), stepTop(steps, at), u)) - hopOf(age, 26, 0.3)
  p.person("scale-boy", personOf("humano-menino", { skin: "#c98a5e", top: "#f6ead0", band: "#2f7f80", legs: "#f6ead0", shoes: "#8a5226", hair: { style: "gorro", color: "#1d1412", cap: "#b8322f", tie: "#8c2420" } }), x, mixN(y, 604, down), { tall: 88, a: down * 0.6, face: { mood: o.s.missT < 0.8 ? "scared" : "neutral" } })
  // the wrong stone crumbles where the step would be
  if (o.s.phase === "play" && o.s.missI > 0 && o.s.missT < 0.9) for (let k = 0; k < 9; k++) { const t = o.s.missT, sx = stepX(steps, built + 1) + (noise(k) - 0.5) * 70 + (noise(k + 9) - 0.5) * 160 * t; p.rect(sx, stepTop(steps, built) - o.s.missI * 14 - noise(k + 4) * 60 * t + 700 * t * t, 12 + noise(k) * 10, 11, BLOCKS[o.s.missI - 1], 1 - t) }
  // the three stones to choose from, as tall as what they climb
  const next = o.s.phase === "play" && lit ? steps[built] : 0
  for (let i = 1; i <= 3; i++) {
    const bx = 905 + (i - 1) * 100, h = blockH(i), press = hopOf(o.pressed(i), 10, 0.2)
    if (i === next) p.glow(bx, 636 - h / 2, 80, "#ffd24a", 0.5 + Math.sin(o.time * 5) * 0.2)
    p.put(`scale-block${i}`, 92, h + 8, g => { box(g, -42, -h / 2, 84, h, 6, BLOCKS[i - 1], "#6b3a1e", 4); g.fillStyle = "rgba(255,255,255,.22)"; g.fillRect(-36, -h / 2 + 5, 72, 6); for (let k = 0; k < i; k++) disc(g, (k - (i - 1) / 2) * 20, 3, 6, "#fff6e2") }, bx, 636 - h / 2 - press, { k: o.hover === i ? 1.06 : 1 })
    p.ripple(bx, 636 - h / 2, 44, o.pressed(i), "#fff3c9")
  }
}

// ---------- O tambor que fala ----------
const GRAPH = { l: 215, r: 885, y: 250, step: 38 }
const TALK = ["#2f8fb0", "#d9a441", "#d8433b"]
export const drawContour: LessonDraw = (p, o) => {
  const q = o.edited || o.s.phase !== "idle" ? o.c.q : [], n = q.length, done = answered(o), lit = helped(o), levels = o.v.levels as number, step = Math.min(GRAPH.step, 150 / Math.max(1, levels - 1)), bend = o.spoilt * 0.5 + o.shake * 0.004
  // the mast: it bends with each mistake
  for (let k = 0; k < 7; k++) {
    const a = bend * (k / 7) ** 1.3, x0 = 1030 + Math.sin(bend * 1.4) * (k * 44) * (k / 7), y0 = 470 - k * 58, a1 = bend * ((k + 1) / 7) ** 1.3, x1 = 1030 + Math.sin(bend * 1.4) * ((k + 1) * 44) * ((k + 1) / 7), y1 = 470 - (k + 1) * 58 + a1 * 30, w = 44 - k * 5, w1 = 44 - (k + 1) * 5
    p.line(x0 - w, y0 + a * 30, x1 - w1, y1, "#c94f3a", 7); p.line(x0 + w, y0 + a * 30, x1 + w1, y1, "#c94f3a", 7); p.line(x0 - w, y0 + a * 30, x1 + w1, y1, "#f4ead6", 4); p.line(x0 + w, y0 + a * 30, x1 - w1, y1, "#f4ead6", 4)
    if (k === 6) { const good = o.s.phase === "clear" || o.s.phase === "won"; p.oval(x1, y1 - 8, 11, 11, good ? "#fff3c9" : "#e0604f"); if (good) for (let r = 0; r < 3; r++) p.ring(x1, y1 - 8, ((o.time * 60 + r * 34) % 102) + 12, "#fff3c9", 4, 1 - ((o.time * 60 + r * 34) % 102) / 102) }
  }
  // who speaks, far away, and the line the voice draws
  const talking = o.now ? q.some((_, k) => o.lit(CONTOUR_NOTE + k) < 0.2) : false
  p.person("contour-far", personOf("humano-homem", { skin: "#6b3f28", top: "#f4ead6", band: "#2f7f80", legs: "#f4ead6", shoes: "#6b3f28", hair: { style: "gorro", color: "#1d1412", cap: "#2f7f80", tie: "#d9a441" } }), 96, 330, { tall: 104, pose: [`t${talking}`, () => ({ ...humanIdle(IDLE, 0), armF: { a: talking ? 46 : 70, b: 60 }, armB: { a: 30, b: 70 } })] })
  p.put("contour-small", 44, 50, g => drumShape(g, 0.4, "#d9a441", 0), 122, 262, { a: -0.3 })
  const px = (k: number) => GRAPH.l + (n > 1 ? k / (n - 1) : 0) * (GRAPH.r - GRAPH.l), py = (k: number) => GRAPH.y - q[k] * step
  const seen = (k: number) => o.edited || o.s.phase === "clear" || o.s.phase === "won" || (lit && (o.s.phase !== "show" || o.lit(CONTOUR_NOTE + k) < 90)) || (o.s.phase === "play" && k < Math.max(1, done))
  for (let k = 0; k < n; k++) {
    const mine = o.s.phase !== "show" && k < Math.max(1, done), on = glowOf(o.lit(CONTOUR_NOTE + k), 0.5)
    if (!seen(k)) {
      // (only by ear: the notes go by on one line, at no height)
      p.oval(px(k), GRAPH.y + 38, 6 + on * 6, 6 + on * 6, on ? "#fff3c9" : "#6d5a63", 0.5 + on * 0.5)
      continue
    }
    if (k && seen(k - 1)) p.line(px(k - 1), py(k - 1), px(k), py(k), mine ? "#ffd24a" : "#fff6e2", mine ? 8 : 5, mine ? 1 : 0.55)
  }
  for (let k = 0; k < n; k++) if (seen(k)) {
    const mine = o.s.phase !== "show" && k < Math.max(1, done), on = Math.max(glowOf(o.lit(CONTOUR_NOTE + k), 0.5), 0)
    if (on) p.glow(px(k), py(k), 52, "#ffe08a", on)
    p.oval(px(k), py(k), 13 + on * 5, 13 + on * 5, INK); p.oval(px(k), py(k), 10 + on * 5, 10 + on * 5, mine ? "#ffd24a" : "#fff6e2")
  }
  // her three drums: loose, as it is, tight
  const next = o.s.phase === "play" && lit && done < n ? Math.sign(q[done] - q[done - 1]) + 1 : -1
  for (const i of [DOWN, 1, UP]) {
    const x = 395 + i * 180, hit = o.pressed(i), jump = hopOf(hit, 14, 0.2) * (i === UP ? 1 : i === DOWN ? -1 : 0.4)
    if (i === next) p.glow(x, 480, 110, "#ffd24a", 0.42 + Math.sin(o.time * 5) * 0.15)
    p.put(`contour-drum${i}`, 170, 210, g => drumShape(g, 1.7, TALK[i], i), x, 484 - jump, { k: o.hover === i ? 1.05 : 1 })
    p.ripple(x, 484, 62, hit, "#fff3c9")
  }
}
/** An hourglass drum with its cords: the tighter, the narrower its waist. tight: 0 to 2, and its arrow. */
function drumShape(g: CanvasRenderingContext2D, k: number, color: string, tight: number) {
  const w = 38 * k, h = 50 * k, waist = (24 - tight * 6) * k
  g.beginPath(); g.moveTo(-w, -h); g.quadraticCurveTo(-waist, 0, -w, h); g.lineTo(w, h); g.quadraticCurveTo(waist, 0, w, -h); g.closePath(); g.fillStyle = "#8a4a26"; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.6 * k; g.stroke()
  g.strokeStyle = "#f4e4c3"; g.lineWidth = 1.7 * k
  for (let c = -3; c <= 3; c++) { g.beginPath(); g.moveTo(c / 3 * w * 0.94, -h); g.quadraticCurveTo(c / 3 * waist * 0.8, 0, c / 3 * w * 0.94, h); g.stroke() }
  for (const s of [-1, 1]) { g.fillStyle = color; g.strokeStyle = INK; g.lineWidth = 2.6 * k; g.beginPath(); g.ellipse(0, s * h, w + 3 * k, 9 * k, 0, 0, 7); g.fill(); g.stroke(); disc(g, 0, s * h - k, w - 4 * k, "#f7ead0", 5 * k) }
  if (k < 1) return
  disc(g, 0, 0, 21, "#fff6e2"); g.fillStyle = color
  if (tight === 1) { box(g, -11, -4, 22, 8, 3, color); return }
  const s = tight === 2 ? -1 : 1
  poly(g, [[-12, -7 * s], [12, -7 * s], [0, 11 * s]], color)
}
