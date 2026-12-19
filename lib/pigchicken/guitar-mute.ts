// The Violão's reload: strokes on muted strings in rhythm (the hand holding the strings, a Spanish rasgueado), on the
// zone's sixteenths for as long as it reloads. Pure choice, no sound: lib/pigchicken/sfx.ts plays the recordings
// (public/samples/chicken-guitar-mute-v1, cut by scripts/prepare-guitar-mute-recordings.py).

export type MuteStroke = 'accent' | 'mute' | 'ghost'
/** How many recordings of each stroke the bank has (accent-1 …, mute-1 …, ghost-1 …). */
export const MUTE_TAKES: Record<MuteStroke, number> = { accent: 6, mute: 5, ghost: 8 }
/** Each stroke's loudness (the recordings are all brought to the same peak). */
export const MUTE_GAIN: Record<MuteStroke, number> = { accent: 0.32, mute: 0.2, ghost: 0.12 }
/** Two beats in sixteenths, as in the recording: the slap on the first beat, a soft pickup three sixteenths later,
 * the muted stroke on the second beat and another pickup just before the next slap. */
export const MUTE_PATTERN: readonly (MuteStroke | null)[] = ['accent', null, null, 'ghost', 'mute', null, null, 'ghost']

/** The stroke on sixteenth `step` (counted from the start of the zone's clock), or null for a rest. The first
 * sixteenth of a reload always sounds: a soft pickup where the pattern rests, so the reload is heard at once. */
export function muteStroke(step: number, first = false): MuteStroke | null {
  const s = MUTE_PATTERN[((step % MUTE_PATTERN.length) + MUTE_PATTERN.length) % MUTE_PATTERN.length]
  return s ?? (first ? 'ghost' : null)
}
