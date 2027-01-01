// The Jogos musicais in the Pátio's frame: each one's drawing (components/pigchicken/lessons/*-draw.ts) and what they all
// have: the lamps of the rounds, the button, and what Usar would press. What stands still in each one is
// components/pigchicken/lesson-art.tsx.
import { addUseTag, type UseTagAction } from "@/lib/pigchicken/use-tags"
import { t } from "@/lib/i18n"
import { lessonsEdited, lessonsSeen, type LessonSeen } from "@/lib/pigchicken/lesson-store"
import { BUTTON, buttonShown, roundsOf } from "@/lib/pigchicken/lessons/core"
import type { LessonId } from "@/lib/pigchicken/lessons/types"
import { intersectsView, type ViewRect } from "@/lib/pigchicken/viewport"
import { Pen, box, sharpFor, text, type Shape } from "../lessons/pen"
import { drawDynamics, drawHocket, drawMeter, drawTimbre } from "../lessons/flow-draw"
import { drawChords, drawContour, drawInterval, drawStaff } from "../lessons/notes-draw"
import { drawClave, drawPoly } from "../lessons/rhythm-draw"
import { drawBlues, drawTuning } from "../lessons/sound-draw"
import { drawScale } from "../lessons/tone-draw"
import { viewOf, type LessonDraw } from "../lessons/view"

const DRAWS: Record<LessonId, LessonDraw> = {
  clave: drawClave, chords: drawChords, staff: drawStaff, blues: drawBlues, timbre: drawTimbre, poly: drawPoly, contour: drawContour,
  tuning: drawTuning, interval: drawInterval, dynamics: drawDynamics, meter: drawMeter, scale: drawScale, hocket: drawHocket,
}
/** What Usar would press for each player near (lesson-play.ts); spot -1: the button. */
export type LessonMark = { spot: number; key: string; key2?: string; by: string }
export const lessonMarks = new Map<string, LessonMark[]>()
/** The target or the button under the mouse. */
export const lessonHover: { id: string; spot: number } = { id: "", spot: -1 }

const LAMP_GAP = 26
function shapes(b: LessonSeen): Shape[] {
  const p = new Pen(b.x, b.y), over = lessonHover.id === b.id ? lessonHover.spot : -2, o = viewOf(b, performance.now() / 1000, lessonsEdited(), over), { hub, size } = b.game, s = b.state
  DRAWS[b.game.id](p, o)
  // the rounds done, in a row over it
  const rounds = roundsOf(b.game, b.params.v), done = s.phase === "won" ? rounds : s.phase === "idle" ? 0 : s.round + (s.phase === "clear" ? 1 : 0)
  if (rounds > 1) for (let i = 0; i < rounds; i++) {
    const x = size.w / 2 + (i - (rounds - 1) / 2) * LAMP_GAP, on = i < done
    p.oval(x, -22, 9, 9, "#2b1a14", 0.8); p.oval(x, -22, 6, 6, on ? "#ffd24a" : i === s.round && s.phase === "play" ? "#c98a42" : "#6d5a4c")
    if (on) p.glow(x, -22, 24, "#ffd24a", 0.6)
  }
  if (buttonShown(s)) {
    const label = s.phase === "broken" ? t("Tentar de novo") : t("Jogar de novo"), strong = over === -1
    p.put(`lesson-button:${strong}:${label}`, BUTTON.w + 8, BUTTON.h + 8, g => { box(g, -BUTTON.w / 2, -BUTTON.h / 2, BUTTON.w, BUTTON.h, BUTTON.h / 2, strong ? "#fff4d6" : "#f0dcb0", "#5a3316", 3); text(g, label, 0, 1, 23, "#3d210e", { weight: 700, max: BUTTON.w - 34 }) }, hub.x, hub.y)
  }
  const spots = b.game.spots(o.c)
  for (const m of lessonMarks.get(b.id) ?? []) {
    if (m.spot < 0) { if (m.key) keyOf(p, m.key, hub.x, hub.y - BUTTON.h / 2 - 14, m.by); continue }
    const at = spots.find(q => q.i === m.spot)
    if (!at) continue
    p.put("lesson-here", 34, 22, g => { g.beginPath(); g.moveTo(-12, 7); g.lineTo(12, 7); g.lineTo(0, -8); g.closePath(); g.fillStyle = "#7bdff2"; g.fill(); g.strokeStyle = "#123"; g.lineWidth = 3; g.stroke() }, at.x, Math.min(size.h - 6, at.y + at.h / 2 + 8))
    if (m.key) keyOf(p, m.key, at.x, at.y - at.h / 2 - 10, m.by)
    const other = m.key2 ? spots.find(q => q.i !== m.spot) : undefined
    if (other && m.key2) keyOf(p, m.key2, other.x, other.y - other.h / 2 - 10, m.by, "melee")
  }
  return p.out
}
const keyOf = (p: Pen, key: string, x: number, y: number, by: string, action: UseTagAction = "grab") => {
  addUseTag(by, p.ox + x, p.oy + y, Math.max(20, key.length * 9), 20, action)
  p.put(`lesson-key:${key}`, 90, 26, g => { g.font = "700 15px ui-monospace, Menlo, monospace"; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 4; g.strokeStyle = "rgba(20,12,8,.85)"; g.strokeText(key, 0, 0); g.fillStyle = "#ffffff"; g.fillText(key, 0, 0) }, x, y)
}

const SPREAD = 160
/** The games in view (z: px of the screen per world px). */
export function lessonsInView(view: ViewRect, z: number): Shape[] {
  const list = lessonsSeen().filter(b => intersectsView({ x: b.x - SPREAD, y: b.y - 60, w: b.game.size.w + SPREAD * 2, h: b.game.size.h + 120 }, view, 0))
  if (!list.length) return []
  sharpFor(z)
  return list.flatMap(shapes)
}
export { glShapes as glLessons, drawShapes as drawLessons } from "../lessons/pen"
