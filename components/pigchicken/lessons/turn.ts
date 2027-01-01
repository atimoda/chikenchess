// What a Jogo musical says over itself: listen, whose turn it is and, while it is still being taught, what to do. And
// the hand that shows how: where to press, or to hold and let go.
import { t } from "@/lib/i18n"
import { INK, SANS, disc, text, type Pen } from "./pen"
import type { View } from "./view"

export const SAY_Y = -66
const SIZE = 34, EDGE = "#3a1220"
/** s of the count before her turn. */
const COUNT = 4
const say = (p: Pen, s: string, x: number, size: number, color: string, alpha = 1, k = 1) => p.put(`say:${s}:${size}:${color}`, 1000, 64, g => text(g, s, 0, 0, size, color, { edge: EDGE, max: 980 }), x, SAY_Y, { alpha, k })
// "Sua vez em... 4, 3, 2, 1" over the lamps of the rounds; the number comes up strong each second and fades
export function drawCount(p: Pen, x: number, left: number, waiting: boolean) {
  const n = Math.ceil(left)
  if (waiting) { say(p, t("Sua vez!"), x, SIZE + 6, "#ffe9b5"); return }
  if (left <= 0 || n > COUNT) return
  const s = t("Sua vez em..."), lay = (g: CanvasRenderingContext2D, num: boolean) => {
    g.font = `800 ${SIZE}px ${SANS}`
    const w = g.measureText(s).width, all = w + 46
    if (num) text(g, String(n), all / 2 - 16, 0, SIZE + 14, "#ffd24a", { edge: EDGE }); else text(g, s, -all / 2 + w / 2, 0, SIZE, "#fff3dc", { edge: EDGE })
  }
  p.put(`clave-count:${s}`, 520, 72, g => lay(g, false), x, SAY_Y)
  const gone = n - left
  p.put(`clave-count:${s}:${n}`, 520, 72, g => lay(g, true), x, SAY_Y, { alpha: gone < 0.55 ? 1 : 1 - (gone - 0.55) / 0.45 })
}
/** ask: what to do, in her turn; it goes once she has got it (done), or after a moment where there is no more help. */
export function drawAsk(p: Pen, o: View, x: number, ask: string, done = false) {
  const { phase, t: at } = o.s
  if (o.edited) return
  if (phase === "show") { say(p, t("Escute"), x, SIZE, "#fff3dc", Math.min(1, at / 0.3)); return }
  if (phase !== "play" || done || (!o.c.lit && at > 2.2)) return
  say(p, ask, x, SIZE, "#ffe9b5", o.c.lit ? 1 : Math.min(1, (2.2 - at) / 0.4), 1 + 0.12 * Math.max(0, 1 - at / 0.2))
}
/** Whether the hand shows: the first round, and nobody has done it yet. */
export const handShows = (o: View, done: boolean, wait = 1) => !o.edited && o.s.phase === "play" && o.s.round === 0 && o.c.lit && !done && !o.s.hold && o.s.quiet > wait
/** A hand whose finger is at x, y; down: it presses. */
export function drawHand(p: Pen, x: number, y: number, down: boolean) {
  if (down) p.ring(x, y, 24, "#fff6e2", 4, 0.85)
  p.put("turn-hand", 76, 92, g => {
    g.fillStyle = "#ffffff"; g.strokeStyle = INK; g.lineWidth = 4; g.beginPath()
    g.moveTo(-10, -36); g.quadraticCurveTo(-1, -46, 7, -36); g.lineTo(8, -6); g.quadraticCurveTo(18, -14, 23, -3); g.quadraticCurveTo(32, -8, 33, 6); g.lineTo(30, 26); g.quadraticCurveTo(26, 40, 8, 40); g.quadraticCurveTo(-8, 40, -16, 26); g.lineTo(-30, 6); g.quadraticCurveTo(-30, -8, -18, -2); g.lineTo(-10, 8); g.closePath(); g.fill(); g.stroke()
    g.lineWidth = 3; g.beginPath(); g.moveTo(8, -6); g.lineTo(8, 8); g.moveTo(21, -1); g.lineTo(20, 10); g.stroke(); disc(g, -1, -33, 3, "#e9dcd0")
  }, x + (down ? 4 : 12), y + (down ? 36 : 50), { k: down ? 0.92 : 1 })
}
/** The hand taps, once each `every` s. */
export const drawTap = (p: Pen, o: View, x: number, y: number, every = 1) => drawHand(p, x, y, (o.time % every) < every * 0.35)
/** A little note in the air. */
export const drawNote = (p: Pen, x: number, y: number, color: string, alpha: number) => p.put(`turn-note${color}`, 40, 46, g => {
  for (const [c, w] of [[INK, 10], [color, 5]] as const) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(2, 10); g.lineTo(2, -14); g.quadraticCurveTo(12, -12, 12, -2); g.stroke(); disc(g, -4, 11, w === 10 ? 10 : 7, c, w === 10 ? 8 : 5.5) }
}, x, y, { alpha })
