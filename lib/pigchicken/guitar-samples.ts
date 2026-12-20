// The Violão's recorded bank (public/samples/chicken-nylon-v1, from scripts/prepare-nylon-recordings.py): FreePats'
// Spanish classical guitar (nylon strings, CC0), every note it has (G1 to C6; F♯2, G♯2, A♯2, C♯3 and D♯3 are missing
// from the source), each plucked once and left to ring (up to 6 s), levelled by its first 300 ms. `cents`: how far the
// recording is from the tempered note (the game corrects it); `onset`: where its attack is in the prepared file.
// Pure data and choice: no sound (lib/pigchicken/guitar-play.ts plays it).
export type NylonNote = { midi: number; cents: number; onset: number }
export const NYLON_FOLDER = 'chicken-nylon-v1'
export const NYLON_NOTES: readonly NylonNote[] = [
  { midi: 31, cents: 11.2, onset: 0.003 },
  { midi: 32, cents: 5.1, onset: 0.003 },
  { midi: 33, cents: 1.9, onset: 0.003 },
  { midi: 34, cents: 4.3, onset: 0.003 },
  { midi: 35, cents: 2.4, onset: 0.003 },
  { midi: 36, cents: 5.1, onset: 0.003 },
  { midi: 37, cents: -0.4, onset: 0.003 },
  { midi: 38, cents: -0.8, onset: 0.003 },
  { midi: 39, cents: 2.1, onset: 0.003 },
  { midi: 40, cents: 1.7, onset: 0.003 },
  { midi: 41, cents: 9.1, onset: 0.003 },
  { midi: 43, cents: 12.2, onset: 0.0001 },
  { midi: 45, cents: 4.3, onset: 0.003 },
  { midi: 47, cents: 8.6, onset: 0.003 },
  { midi: 48, cents: 4.3, onset: 0.0007 },
  { midi: 50, cents: 6.8, onset: 0.003 },
  { midi: 52, cents: 6.0, onset: 0.0029 },
  { midi: 53, cents: 5.9, onset: 0.0021 },
  { midi: 54, cents: 3.7, onset: 0.003 },
  { midi: 55, cents: 1.6, onset: 0.003 },
  { midi: 56, cents: 8.7, onset: 0.003 },
  { midi: 57, cents: 14.9, onset: 0.003 },
  { midi: 58, cents: 11.9, onset: 0.003 },
  { midi: 59, cents: 15.8, onset: 0.003 },
  { midi: 60, cents: 9.4, onset: 0.003 },
  { midi: 61, cents: 18.2, onset: 0.003 },
  { midi: 62, cents: 8.9, onset: 0.0028 },
  { midi: 63, cents: 10.7, onset: 0.0029 },
  { midi: 64, cents: 1.8, onset: 0.003 },
  { midi: 65, cents: 4.3, onset: 0.003 },
  { midi: 66, cents: 3.8, onset: 0.003 },
  { midi: 67, cents: 3.7, onset: 0.003 },
  { midi: 69, cents: 4.7, onset: 0.003 },
  { midi: 70, cents: 2.9, onset: 0.003 },
  { midi: 71, cents: 16.8, onset: 0.003 },
  { midi: 72, cents: 11.9, onset: 0.003 },
  { midi: 73, cents: 9.6, onset: 0.003 },
  { midi: 74, cents: 12.1, onset: 0.003 },
  { midi: 75, cents: 8.8, onset: 0.0001 },
  { midi: 76, cents: 7.7, onset: 0.003 },
  { midi: 77, cents: -0.3, onset: 0.0001 },
  { midi: 78, cents: 5.3, onset: 0.003 },
  { midi: 79, cents: -0.5, onset: 0.0002 },
  { midi: 80, cents: -0.8, onset: 0.0013 },
  { midi: 81, cents: 10.0, onset: 0.003 },
  { midi: 82, cents: 5.0, onset: 0.003 },
  { midi: 83, cents: 5.8, onset: 0.0006 },
  { midi: 84, cents: 7.5, onset: 0.0 },
]
/** A recording's file (without the extension), under public/samples. */
export const nylonFile = (n: NylonNote) => `${NYLON_FOLDER}/nylon-${n.midi}`
/** The recording a note plays: the nearest one (the lower on a tie), and the cents it is tuned by to sound `midi`. */
export function nylonPick(midi: number, notes: readonly NylonNote[] = NYLON_NOTES): { note: NylonNote; detune: number } {
  let best = notes[0]
  for (const n of notes) if (Math.abs(n.midi - midi) < Math.abs(best.midi - midi)) best = n
  return { note: best, detune: (midi - best.midi) * 100 - best.cents }
}
/** How long a plucked (not held) note rings, seconds: its length three times over, at least 0.8 s (what was left of
 * the recording, or its natural end, cuts it sooner). */
export const nylonRing = (dur: number) => Math.max(0.8, 3 * Math.max(0, dur))
