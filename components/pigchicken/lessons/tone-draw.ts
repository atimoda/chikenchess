// A escada que falta degrau, drawn.
import { SCALE_STEP, STAIR, stepTop, stepX, stepWide } from "@/lib/pigchicken/lessons/scale"
import { box, disc, ease, glowOf, hopOf, mixN, noise, personOf } from "./pen"
import { fallenOf, type LessonDraw, type View } from "./view"

const answered = (o: View) => o.s.phase === "clear" || o.s.phase === "won" ? 99 : o.s.phase === "play" ? o.s.at[0] ?? 0 : 0
const helped = (o: View) => o.edited || (o.c.lit && o.s.phase !== "idle")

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
