// What a Jogo musical is drawn from: the state, what is sounding now and how spoilt the place is.
import type { LessonSeen } from "@/lib/pigchicken/lesson-store"
import { ctxOf, goneOf, litFor, playingOf, spoilt, type Playing } from "@/lib/pigchicken/lessons/core"
import type { Ctx, LessonState, LessonValues } from "@/lib/pigchicken/lessons/types"
import type { Pen } from "./pen"

export type View = {
  c: Ctx; v: LessonValues; s: LessonState; now: Playing | null
  edited: boolean // in the Modo editor: all that can be seen shows
  hover: number // the target under the mouse; -1: none
  time: number // s, for what never stops moving
  lit(i: number): number // s since it lit up
  pressed(i: number): number // s since somebody pressed it
  gone(n: number): number // of n things that break, how many are gone
  spoilt: number // 0 to 1
  shake: number // px, right after a mistake
  left: number // s of listening left before her turn; 0: it is her turn, or nobody is here
}
export type LessonDraw = (p: Pen, o: View) => void
export function viewOf(b: LessonSeen, time: number, edited: boolean, hover: number): View {
  const { v } = b.params, s = b.state, now = playingOf(b.game, v, s)
  return {
    c: ctxOf(b.game, v, s), v, s, now, edited, hover, time,
    lit: i => litFor(now, s, i), pressed: i => s.rang.get(i)?.t ?? 99, gone: n => goneOf(v, s, n), spoilt: spoilt(v, s),
    left: s.phase === "show" ? Math.max(0, b.game.demoTime(ctxOf(b.game, v, s)) - s.t) : 0,
    shake: s.missT < 0.45 ? Math.sin(s.missT * 70) * 7 * (1 - s.missT / 0.45) : 0,
  }
}
/** The s of a thing that fell when the game broke, or on its way back: 0, whole; 1, down. */
export const fallenOf = (s: LessonState, wait = 0) => s.phase === "broken" ? Math.max(0, Math.min(1, (s.t - wait) / 0.7)) : s.phase === "mend" ? Math.max(0, 1 - s.t / 0.9) : 0
