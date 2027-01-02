// O trem dos doze compassos and O rio que treme, drawn.
import { BLUES_BAR, TRACKS, bluesBarNow, barTime, formOf } from "@/lib/pigchicken/lessons/blues"
import { SLIDE, beatsOf, centsOff, slideX } from "@/lib/pigchicken/lessons/tuning"
import { box, disc, ease, glowOf, hopOf, mixN, personOf, poly, text } from "./pen"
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
