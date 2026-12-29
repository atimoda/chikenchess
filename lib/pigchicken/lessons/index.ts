// The Jogos musicais there are, and the parameters of an element (types.ts).
import { noWinEvent, normalizeWinEvent, winEventWith } from '../win-event'
import { blues } from './blues'
import { chords } from './chords'
import { clave } from './clave'
import { contour } from './contour'
import { defaultValues, normalizeValues } from './core'
import { dynamics } from './dynamics'
import { hocket } from './hocket'
import { interval } from './interval'
import { meter } from './meter'
import { poly } from './poly'
import { scale } from './scale'
import { staff } from './staff'
import { timbre } from './timbre'
import { tuning } from './tuning'
import { LESSON_IDS, type LessonGame, type LessonId, type LessonParams, type LessonValues } from './types'

export const LESSONS: Record<LessonId, LessonGame> = { clave, chords, staff, blues, timbre, poly, contour, tuning, interval, dynamics, meter, scale, hocket }
export const defaultLesson = (game: LessonId = 'clave', values: LessonValues = {}): LessonParams => ({
  game, v: { ...defaultValues(LESSONS[game]), ...values }, clear: noWinEvent(), win: winEventWith(['key'], { height: 700 }),
})
export function normalizeLesson(raw: unknown): LessonParams {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const game = LESSON_IDS.includes(o.game as LessonId) ? o.game as LessonId : 'clave', d = defaultLesson(game)
  return { game, v: normalizeValues(LESSONS[game], o.v), clear: normalizeWinEvent(o.clear, d.clear), win: normalizeWinEvent(o.win, d.win) }
}
export const lessonSize = (p: LessonParams | undefined) => LESSONS[p?.game ?? 'clave'].size
