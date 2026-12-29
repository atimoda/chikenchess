// What the games that answer with notes share: the keys, the scales, rows of cues.
import { msg } from '../../i18n'
import { NOTE_NAMES, SCALES, type ScaleId } from '../music'
import type { VoiceId } from '../synth'
import type { Cue, LessonField, Sound } from './types'

export const MAJOR = SCALES.major.steps
/** The n-th note of a scale from its tonic (0: the tonic; it goes on over the octave and under it). */
export const degreeMidi = (tonic: number, scale: readonly number[], n: number) => tonic + scale[((n % scale.length) + scale.length) % scale.length] + 12 * Math.floor(n / scale.length)
export const tonicField = (value: number): LessonField => ({ kind: 'select', key: 'tonic', label: msg('Tom'), group: 'music', value: String(value), options: Object.fromEntries(NOTE_NAMES.map((n, i) => [String(i), n])) })
export const scaleField = (value: ScaleId): LessonField => ({ kind: 'select', key: 'scale', label: msg('Escala'), group: 'music', value, options: Object.fromEntries((Object.keys(SCALES) as ScaleId[]).map(k => [k, SCALES[k].label])) })
export const gapField = (value: number, label = msg('Tempo entre as notas')): LessonField => ({ kind: 'range', key: 'gap', label, group: 'music', min: 0.15, max: 1.5, step: 0.05, value, unit: 's' })
export const note = (v: VoiceId, m: number, d: number, g: number): Sound => ({ v, m, d, g })
export const pick = (rand: () => number, n: number) => Math.min(n - 1, Math.floor(rand() * n))
/** A row of notes, one each `gap`, from `from`. */
export const row = (list: readonly { i?: number; s?: Sound | readonly Sound[] }[], gap: number, from = 0): Cue[] => list.map((c, k) => ({ ...c, at: from + k * gap }))
