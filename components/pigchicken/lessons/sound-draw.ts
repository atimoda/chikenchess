// The other games, drawn: O trem dos doze compassos, Os sons nos vidros, O rio que treme and A neve que escuta.
import { humanSit } from "@/lib/chicken/humanoid"
import { BLUES_BAR, TRACKS, bluesBarNow, barTime, formOf } from "@/lib/pigchicken/lessons/blues"
import { LANTERN, lanternAt, wantedOf } from "@/lib/pigchicken/lessons/dynamics"
import { crackedJars, jarX, layersOf, type JarIcon } from "@/lib/pigchicken/lessons/timbre"
import { SLIDE, beatsOf, centsOff, slideX } from "@/lib/pigchicken/lessons/tuning"
import { INK, box, clamp01, disc, ease, glowOf, hopOf, mixN, noise, personOf, poly, text } from "./pen"
import { fallenOf, type LessonDraw } from "./view"

// ---------- O trem dos doze compassos ----------
const TRAIN = { l: 130, r: 1170 }, LEVEL: Record<number, number> = { 1: 440, 4: 360, 5: 280 }, CHORD: Record<number, string> = { 1: "#2f7fb0", 4: "#d9962c", 5: "#c9423a" }
export const drawBlues: LessonDraw = (p, o) => {
  const form = formOf(o.v), n = form.length, W = (TRAIN.r - TRAIN.l) / n, { phase, at, t } = o.s, done = at[1] ?? 0
  const bar = phase === "show" ? t / barTime(o.c) : phase === "play" ? Math.max(-0.6, bluesBarNow(o.c)) : phase === "clear" ? n + t * 0.8 : phase === "won" ? (t / barTime(o.c)) % n : -0.4
  const knows = o.edited || o.c.lit || phase === "show" || phase === "won" || phase === "clear", passed = (k: number) => phase === "play" && k < done
  const way = (k: number) => form[Math.max(0, Math.min(n - 1, k))], track = (k: number) => phase === "play" && k >= done ? at[0] ?? 1 : way(k)
  // the board: a box for each bar
  for (let k = 0; k < n; k++) {
    const x = TRAIN.l + (k + 0.5) * W, seen = knows || passed(k), on = Math.floor(bar) === k ? 1 : glowOf(o.lit(BLUES_BAR + k), 0.4) * 0.6, c = way(k)
    p.put(`blues-box${seen ? c : 0}`, 96, 84, g => { box(g, -W / 2 + 5, -36, W - 10, 72, 9, seen ? CHORD[c] : "#39332f", "#17120f", 4); if (seen) text(g, String(c), 0, 2, 40, "#fff6e2"); else disc(g, 0, 0, 6, "#6f655c") }, x, 66)
    if (on) p.put("blues-box-on", 100, 88, g => box(g, -W / 2 + 4, -37, W - 8, 74, 10, undefined, "#fff3c9", 6), x, 66, { alpha: on })
  }
  // the three tracks, and the way through them
  for (const c of TRACKS) {
    for (let k = 0; k <= 26; k++) p.rect(TRAIN.l - 10 + k * 41, LEVEL[c] + 1, 9, 13, "#5c4030", 0.55)
    p.rect(TRAIN.l - 30, LEVEL[c], TRAIN.r - TRAIN.l + 60, 5, "#8d867c", 0.8)
    p.word(String(c), TRAIN.l - 62, LEVEL[c] - 12, 34, CHORD[c], { edge: "#17120f" })
  }
  for (let k = 0; k < n; k++) if (knows || passed(k)) {
    const x = TRAIN.l + k * W, y = LEVEL[way(k)], y0 = k ? LEVEL[way(k - 1)] : y
    if (k && y0 !== y) p.line(x - 14, y0 + 2, x + 22, y + 2, CHORD[way(k)], 7, 0.9)
    p.line(x + (k && y0 !== y ? 22 : -14), y + 2, x + W - 14, y + 2, CHORD[way(k)], 7, passed(k) || phase === "show" ? 1 : 0.6)
  }
  // the train: where it is on the tracks, wagon by wagon
  const down = fallenOf(o.s), wagons = 4 - o.gone(4), high = (b: number) => { const k = Math.floor(b), u = ease((b - k) / 0.22); return mixN(LEVEL[track(k - 1)], LEVEL[track(k)], u) }
  const lay = (key: string, w: number, paint: (g: CanvasRenderingContext2D) => void, off: number, i: number) => {
    const b = bar - off / W, x = TRAIN.l + b * W, y = high(b), tilt = Math.atan2(high(b + 0.12) - high(b - 0.12), W * 0.24)
    p.put(key, w, 92, paint, x, y - 28 + down * (60 + i * 26) + Math.sin(o.time * 16 + i) * (phase === "idle" ? 0 : 0.8), { a: tilt + down * (i % 2 ? 0.7 : -0.5) })
  }
  const wheels = (g: CanvasRenderingContext2D, xs: number[]) => xs.forEach(x => { disc(g, x, 20, 11, "#17120f"); disc(g, x, 20, 5, "#b9aa94") })
  const wagon = (k: number) => (g: CanvasRenderingContext2D) => { box(g, -34, -28, 68, 44, 6, ["#8c3a2f", "#3d6b57", "#4f5a8a", "#a87a24"][k], "#17120f", 4); for (const x of [-20, 0, 20]) box(g, x - 7, -20, 14, 15, 3, "#ffe08a"); wheels(g, [-20, 20]) }
  for (let k = 0; k < 4; k++) {
    if (k < wagons) lay(`blues-wagon${k}`, 84, wagon(k), 84 + k * 76, k + 1)
    // (a lost one stays behind, off the track)
    else if (k === wagons && o.s.missT < 1.4 && phase === "play") p.put(`blues-wagon${k}`, 84, 92, wagon(k), TRAIN.l + bar * W - 84 - k * 76 - o.s.missT * 90, 440 - 28 + o.s.missT * 90, { a: -o.s.missT * 2, alpha: 1 - o.s.missT / 1.4 })
  }
  lay("blues-loco", 130, g => {
    box(g, -54, -40, 38, 56, 5, "#2b3a55", "#17120f", 4); box(g, -46, -32, 22, 20, 3, "#ffe08a"); box(g, -18, -20, 66, 36, 14, "#33456a", "#17120f", 4); box(g, 22, -40, 15, 22, 3, "#17120f"); poly(g, [[46, 18], [62, 18], [48, -2]], "#c9423a", "#17120f", 3); disc(g, 46, -10, 6, "#fff3c9"); wheels(g, [-38, -6, 24])
  }, 0, 0)
  if (phase !== "idle" && !down) for (let k = 0; k < 4; k++) { const u = (o.time * 0.9 + k / 4) % 1, x = TRAIN.l + bar * W + 28 - u * 90; p.oval(x, high(bar) - 74 - u * 44, 8 + u * 15, 7 + u * 12, "#e9e1d3", 0.5 * (1 - u)) }
  // the switches
  TRACKS.forEach((c, k) => {
    const x = 450 + k * 200, set = phase === "play" && at[0] === c, next = phase === "play" && o.c.lit && done < n && form[done] === c && form[done] !== at[0], press = hopOf(o.pressed(c), 8, 0.2)
    if (next) p.glow(x, 545, 110, "#ffd24a", 0.45 + Math.sin(o.time * 7) * 0.2)
    p.put("blues-lever-base", 150, 60, g => { box(g, -60, -14, 120, 38, 8, "#3b332d", "#17120f", 4); box(g, -40, -4, 80, 9, 4, "#17120f") }, x, 610)
    p.line(x, 606, x + (set ? 34 : -34), 540 + press, "#8d867c", 11)
    p.put(`blues-lever${c}${set}`, 92, 92, g => { disc(g, 0, 0, 40, set ? "#fff3c9" : "#17120f"); disc(g, 0, 0, 34, CHORD[c]); text(g, String(c), 0, 2, 38, "#fff6e2") }, x + (set ? 34 : -34), 528 + press, { k: o.hover === c ? 1.08 : 1 })
    p.ripple(x + (set ? 34 : -34), 528, 40, o.pressed(c), "#fff3c9")
  })
}

// ---------- Os sons nos vidros ----------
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
  const layers = layersOf(o.v), n = layers.length, cracked = o.s.phase === "idle" ? [] : crackedJars(o.c), found = o.s.phase === "play" ? o.s.at[0] ?? 0 : 0, down = fallenOf(o.s)
  // the lamps of the machine, one for each mistake it takes, and its horn, that beats with the song
  const gone = o.gone(5)
  for (let k = 0; k < 5; k++) { const x = 400 + k * 80, off = k < gone; p.oval(x, 214, 15, 15, "#1c2430"); p.oval(x, 214, 11, 11, off ? "#5a3a3a" : "#7be0c3"); if (!off) p.glow(x, 214, 30, "#7be0c3", 0.4) }
  const beat = Math.min(...layers.map((_, i) => o.lit(i))), thump = o.now ? glowOf(beat, 0.25) : 0
  for (const s of [-1, 1]) p.put("timbre-horn", 150, 150, g => { disc(g, 0, 0, 66, "#1c2430"); disc(g, 0, 0, 58, "#46566b"); disc(g, 0, 0, 40, "#2a3544"); disc(g, 0, 0, 17, "#8fa3b8") }, 560 + s * 470, 214, { k: 1 + thump * 0.05 })
  layers.forEach((l, i) => {
    const x = jarX(i, n) + o.shake * (o.s.missI === i ? 1 : 0.2), on = glowOf(o.lit(i), 0.4), seen = o.now ? on : 0, crack = cracked.includes(i), open = (found >> i & 1) === 1 || (o.s.phase === "clear" && o.c.q.includes(i)), press = hopOf(o.pressed(i), 8, 0.2), y = 400 + down * (20 + noise(i) * 60)
    p.put(`timbre-jar:${l.icon}:${crack}`, 140, 210, g => {
      g.beginPath(); g.moveTo(-36, -78); g.lineTo(-36, -62); g.quadraticCurveTo(-58, -54, -58, -30); g.lineTo(-58, 76); g.quadraticCurveTo(-58, 92, -42, 92); g.lineTo(42, 92); g.quadraticCurveTo(58, 92, 58, 76); g.lineTo(58, -30); g.quadraticCurveTo(58, -54, 36, -62); g.lineTo(36, -78); g.closePath()
      g.fillStyle = "rgba(216,236,240,.34)"; g.fill()
      g.save(); g.clip(); g.fillStyle = l.color; g.globalAlpha = crack ? 0.25 : 0.72; g.fillRect(-60, -8, 120, 104); g.restore()
      g.strokeStyle = "#e4f1f3"; g.lineWidth = 5; g.stroke(); g.strokeStyle = "rgba(255,255,255,.75)"; g.lineWidth = 6; g.beginPath(); g.moveTo(-44, -20); g.lineTo(-44, 52); g.stroke()
      g.save(); g.translate(4, 36); ICONS[l.icon](g); g.restore()
      if (crack) { g.strokeStyle = "#17120f"; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-30, -50); g.lineTo(-8, -18); g.lineTo(-24, 8); g.lineTo(12, 34); g.lineTo(-2, 62); g.lineTo(26, 88); g.moveTo(-8, -18); g.lineTo(26, -34); g.moveTo(12, 34); g.lineTo(48, 24); g.stroke() }
    }, x, y - press, { a: down * (noise(i) - 0.5) * 1.2, k: (1 + seen * 0.045) * (o.hover === i ? 1.04 : 1) })
    p.put("timbre-lid", 90, 30, g => { box(g, -40, -10, 80, 20, 6, "#8a5a34", INK, 4) }, x + (open ? 40 : 0), y - 88 - press - (open ? 34 : 0), { a: open ? 0.7 : 0 })
    if (seen) { p.glow(x, y + 30, 90, l.color, seen * 0.8); for (let k = 0; k < 3; k++) p.oval(x - 30 + k * 30, y - 20 - (1 - seen) * 40 - k * 6, 5, 5, "#fff6e2", seen) }
    if (open) { p.glow(x, y - 90, 90, l.color, 0.7); p.ring(x, y - 90, 30 + (o.time * 50) % 40, "#fff6e2", 4, 1 - ((o.time * 50) % 40) / 40) }
  })
}

// ---------- O rio que treme ----------
const RIVER = { l: 0, r: 1300, top: 312, bottom: 452 }
export const drawTuning: LessonDraw = (p, o) => {
  const hold = o.s.hold, near = o.v.near as number, playing = o.s.phase === "play" || o.s.phase === "show", hz = hold ? beatsOf(o.c, hold.x) : 0, off = hold ? Math.abs(centsOff(o.c, hold.x)) : 0, calm = o.s.phase === "clear" || o.s.phase === "won"
  const seen = o.edited || o.c.lit, down = fallenOf(o.s)
  // the beat of the two notes, as the river: how high says how far, how fast is the beat itself
  const beat = hold ? Math.abs(Math.cos(Math.PI * Math.min(hz, 7) * hold.t)) : 1, high = !seen ? 2 : calm ? 0.6 : hold ? 1.5 + Math.min(1, off / 160) * 19 * beat + (off > near ? 3 : 0) : 5
  p.rect(RIVER.l, RIVER.top, RIVER.r, RIVER.bottom - RIVER.top, calm || (hold && off <= near && seen) ? "#4f8f9a" : "#3d7683")
  for (let r = 0; r < 6; r++) {
    const y = RIVER.top + 12 + r * 23, len = 84, drift = (o.time * (18 + r * 4) + r * 37) % (len * 2)
    for (let x = RIVER.l - len * 2 + drift; x < RIVER.r; x += len) { const a = Math.max(RIVER.l, x), b = Math.min(RIVER.r, x + len); if (b - a > 6) p.line(a, y, b, y, r % 2 ? "#a6d2d2" : "#79b3b8", 3.5, 0.75, [(a + b) / 2, y + (Math.round((x - drift) / len) % 2 ? high * 2 : -high * 2)]) }
  }
  if (!seen) p.put("tuning-mist", 1300, 170, g => { const s = g.createLinearGradient(0, -80, 0, 80); s.addColorStop(0, "rgba(233,228,214,0)"); s.addColorStop(0.4, "rgba(233,228,214,.8)"); s.addColorStop(1, "rgba(233,228,214,.15)"); g.fillStyle = s; g.fillRect(-650, -85, 1300, 170) }, 650, 380, { alpha: 0.8 })
  // the river comes round a bend on one side and goes on round another
  for (const side of [-1, 1]) p.put(`tuning-bend${side}`, 150, 190, g => {
    g.beginPath(); g.moveTo(-side * 60, 92); g.quadraticCurveTo(-side * 40, 10, side * 6, -24); g.quadraticCurveTo(side * 30, -70, side * 72, -84); g.lineTo(side * 72, 92); g.closePath(); g.fillStyle = "#6c7f4b"; g.fill()
    g.beginPath(); g.moveTo(-side * 22, 92); g.quadraticCurveTo(side * 4, 24, side * 72, -20); g.lineTo(side * 72, 92); g.closePath(); g.fillStyle = "#5f7345"; g.fill()
  }, side < 0 ? 72 : 1228, 370)
  // the boat, its lamp and who holds the note on it
  const come = calm ? ease(o.s.phase === "won" ? 1 : o.s.t / 1.2) * 150 : 0, bx = 250 + come, rock = Math.sin(o.time * 1.4) * 0.02 + (hold && seen ? Math.sin(o.time * 9) * high * 0.0035 : 0)
  p.person("tuning-boatman", personOf("humano-homem", { skin: "#7a4a2f", top: "#f4ead6", band: "#2c3350", legs: "#2c3350", shoes: "#17120f", hair: { style: "chapeu", color: "#1d1412", cap: "#d9c08c", tie: "#b8322f" } }), bx - 20, 356, { tall: 118, a: rock, pose: ["horn", () => ({ rootLift: 0, hipDx: 0, hipDrop: 0, lean: -4, head: -6, footF: { x: 6, y: 0, pitch: 0 }, footB: { x: -9, y: 0, pitch: 0 }, armF: { a: 92, b: 14 }, armB: { a: 70, b: 44 } })] })
  p.put("tuning-horn", 120, 40, g => { g.strokeStyle = "#6b4a1e"; g.lineWidth = 9; g.beginPath(); g.moveTo(-50, 4); g.lineTo(24, 4); g.stroke(); g.strokeStyle = "#e9b949"; g.lineWidth = 5; g.stroke(); poly(g, [[22, 1], [52, -16], [52, 20], [22, 8]], "#e9b949", "#6b4a1e", 3) }, bx + 42, 262, { a: rock - 0.06 })
  p.put("tuning-boat", 330, 120, g => { poly(g, [[-150, -20], [150, -20], [120, 40], [-120, 40]], "#8c3a2f", "#3b1a14", 5); g.fillStyle = "#f4ead6"; g.fillRect(-141, -8, 282, 8); box(g, -140, -58, 70, 40, 5, "#f4ead6", "#3b1a14", 4); box(g, -126, -50, 18, 18, 3, "#ffe08a"); box(g, -100, -50, 18, 18, 3, "#ffe08a") }, bx, 374, { a: rock })
  if (playing) for (let k = 0; k < 3; k++) { const u = (o.time * 0.8 + k / 3) % 1; p.arc(bx + 96, 258, 12 + u * 60, -0.6, 0.6, "#fff3c9", 4, 1 - u) }
  // the pier, plank by plank
  const gone = o.gone(5)
  for (const x of [1030, 1250]) p.put("tuning-post", 26, 230, g => box(g, -9, -112, 18, 224, 4, "#6b4a30", "#2e1d12", 4), x, 380 + down * 26, { a: down * (x < 1100 ? -0.2 : 0.2) })
  for (let k = 0; k < 5; k++) {
    const broke = k < gone, last = k === gone - 1 && o.s.missT < 1.2 && o.s.phase === "play"
    if (broke && !last) continue
    p.put("tuning-plank", 60, 30, g => box(g, -25, -10, 50, 20, 3, "#b98149", "#4e3218", 4), 1042 + k * 49, 296 + (last ? o.s.missT * o.s.missT * 260 : 0), { a: last ? o.s.missT * 3 : 0, alpha: last ? 1 - o.s.missT / 1.2 : 1 })
  }
  // her slide: the tube along the bank, and the part that moves
  const hx = slideX(hold ? hold.x : 0.5), y = SLIDE.y, good = hold ? hold.good / (o.v.keep as number) : 0, over = o.hover === 0 && !hold
  p.line(SLIDE.l - 120, y - 13, SLIDE.r + 20, y - 13, "#6b4a1e", 13); p.line(SLIDE.l - 120, y - 13, SLIDE.r + 20, y - 13, "#e9d9a8", 7)
  p.line(SLIDE.l - 120, y + 17, SLIDE.r + 20, y + 17, "#6b4a1e", 13); p.line(SLIDE.l - 120, y + 17, SLIDE.r + 20, y + 17, "#e9d9a8", 7)
  p.put("tuning-bell", 170, 150, g => { g.beginPath(); g.moveTo(70, -8); g.quadraticCurveTo(0, -10, -56, -62); g.lineTo(-56, 62); g.quadraticCurveTo(0, 14, 70, 8); g.closePath(); g.fillStyle = "#e9b949"; g.fill(); g.strokeStyle = "#6b4a1e"; g.lineWidth = 5; g.stroke(); disc(g, -56, 0, 12, "#b9832c", 60) }, SLIDE.l - 150, y + 2)
  if (good > 0) { p.glow(hx, y + 2, 90, "#ffe08a", good); p.arc(hx, y + 2, 52, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, good), "#fff3c9", 8) }
  p.put(`tuning-handle${!!hold}`, 80, 96, g => { box(g, -22, -40, 44, 80, 20, undefined, "#6b4a1e", 17); box(g, -22, -40, 44, 80, 20, undefined, hold ? "#fff3c9" : "#e9b949", 10) }, hx, y + 2, { k: over ? 1.1 : 1 })
}

// ---------- A neve que escuta ----------
export const drawDynamics: LessonDraw = (p, o) => {
  const n = o.edited || o.s.phase !== "idle" ? o.c.q.length : o.v.length as number, playing = o.s.phase === "play", done = o.s.phase === "clear" || o.s.phase === "won" ? 99 : playing ? o.s.at[0] ?? 0 : 0, known = o.edited || o.s.phase === "clear" || o.s.phase === "won" || (o.c.lit && o.s.phase !== "idle"), down = fallenOf(o.s)
  const hold = o.s.hold, force = hold ? hold.x : 0
  for (let k = 0; k < n; k++) {
    const { x, y } = lanternAt(k, n), age = o.lit(LANTERN + k), on = glowOf(age, 0.8), want = o.c.q.length > k ? wantedOf(o.c, k) : 0.5, lit = k < done, asked = playing && k === done
    p.line(x, y + 42, x, y + 4, INK, 6)
    // how strong it is asked: the size of the flame
    const flame = (size: number, alpha: number, color: string) => { const h = 12 + size * 46; p.glow(x, y - 24, 26 + size * 74, "#ffb347", alpha * 0.8); p.put(`dyn-flame:${color}`, 60, 80, g => { g.beginPath(); g.moveTo(0, -38); g.bezierCurveTo(26, -4, 24, 36, 0, 36); g.bezierCurveTo(-24, 36, -26, -4, 0, -38); g.fillStyle = color; g.fill(); disc(g, 0, 16, 8, "#fff6d8", 14) }, x, y - 12 - h / 2 + Math.sin(o.time * 9 + k) * 1.2, { k: h / 74, alpha }) }
    p.put(`dyn-lantern${lit || on > 0.2}`, 60, 80, g => { box(g, -17, -26, 34, 50, 5, lit || on > 0.2 ? "rgba(255,214,130,.55)" : "rgba(70,84,110,.5)", INK, 4); poly(g, [[-23, -26], [23, -26], [0, -40]], INK); box(g, -21, 22, 42, 8, 3, INK) }, x, y - 8)
    if (lit) flame(want, 1, "#ff9d3b"); else if (on) flame(want, on, "#ff9d3b"); else if (known) flame(want, 0.4, "#c9b48c")
    if (asked) {
      p.put("dyn-here", 30, 22, g => poly(g, [[-11, -8], [11, -8], [0, 9]], "#d8433b", "#fff6e2", 3), x, y - 92 + Math.sin(o.time * 5) * 3)
      // the strength she has now, growing over the lantern
      if (hold) { flame(force, 0.95, force > want + (o.v.near as number) / 100 && known ? "#e0604f" : "#ffd24a"); p.ring(x, y - 20, 24 + force * 44, "#fff6e2", 4, 0.8) }
    }
  }
  // the piano, who plays it, and her strength on its side
  p.put("dyn-piano", 380, 220, g => {
    poly(g, [[-150, -30], [-40, -96], [140, -104], [150, -34]], "#26303f", "#11151d", 5)
    box(g, -170, -34, 330, 46, 8, "#1b2330", "#11151d", 5); box(g, -186, -22, 60, 20, 4, "#f7f2e6", "#11151d", 4); g.fillStyle = "#11151d"; for (let k = 0; k < 4; k++) g.fillRect(-178 + k * 14, -22, 6, 11)
    for (const x of [-140, 40, 138]) box(g, x - 7, 12, 14, 84, 3, "#1b2330", "#11151d", 3)
    g.strokeStyle = "#d9a441"; g.lineWidth = 3; g.beginPath(); g.moveTo(-30, -88); g.lineTo(120, -94); g.stroke()
  }, 232, 494, { a: down * 0.05, k: o.hover === 0 ? 1.02 : 1 })
  const strike = o.pressed(0)
  p.person("dyn-pianist", personOf("humano-homem", { skin: "#f4c7a1", top: "#3b4a63", band: "#f7f2e6", legs: "#26303f", shoes: "#11151d", hair: { style: "curto", color: "#c98a3d" } }), 26, 578, { tall: 150, pose: [`sit${strike < 0.2 || !!hold}`, () => { const s = humanSit({ skel: "adult" }, 0); return { ...s, armF: { a: strike < 0.2 || hold ? 76 : 62, b: 18 }, armB: { a: 60, b: 24 } } }] })
  if (hold) { p.rect(90, 380, 260, 16, "#11151d", 0.8); p.rect(93, 383, 254 * force, 10, force > 0.8 ? "#ff9d3b" : "#ffd24a") }
  if (strike < 0.6) p.ripple(232, 440, 30 + (o.s.rang.get(0)?.x ?? 0.5) * 60, strike, "#fff6e2", 0.6)
  // the snow that comes down with each mistake, and stays over the piano
  const gone = o.gone(5), falling = o.s.missT < 1 && o.s.missI >= 0 && (playing || o.s.phase === "broken") ? 1 - o.s.missT : 0
  for (let k = 0; k < gone; k++) for (let j = 0; j < 6; j++) { const last = k === gone - 1 && o.s.missI >= 0 ? ease(o.s.missT / 0.9) : 1, x = 60 + j * 66 + noise(k * 7 + j) * 30, y = 604 - k * 27 - noise(j + k) * 14; p.oval(mixN(700 + j * 40, x, last), mixN(330, y, last), 58, 24 + noise(j * 3 + k) * 9, k % 2 ? "#eef3f7" : "#ffffff") }
  if (falling) for (let k = 0; k < 14; k++) p.oval(760 - (1 - falling) * 560 + noise(k) * 180, 300 + (1 - falling) * 230 + noise(k + 30) * 70, 9 + noise(k + 3) * 12, 9 + noise(k + 3) * 10, "#ffffff", clamp01(falling * 1.6))
}
