// The Harpejji's recorded bank (public/samples/chicken-tapped-v1, from scripts/prepare-harpejji-recordings.py):
// Karoryfer's Black And Green Guitars (CC0), a clean hollowbody electric guitar whose strings are struck on the fret by
// the finger, with no pick (hammer-ons), as a Harpejji is played. It is not a Harpejji: no recording of one that the
// game may use was found. Every semitone from E2 to B5, each left to ring (up to 6 s), levelled by its tone. `cents`
// and `onset` as in the Violão's bank (lib/pigchicken/guitar-samples.ts), whose nylonPick chooses the recording.
// Pure data: no sound (lib/pigchicken/guitar-play.ts plays it).
import type { NylonNote } from './guitar-samples'

export const TAP_FOLDER = 'chicken-tapped-v1'
export const TAP_NOTES: readonly NylonNote[] = [
  { midi: 40, cents: 7.5, onset: 0.0004 },
  { midi: 41, cents: 21.1, onset: 0.0004 },
  { midi: 42, cents: 18.8, onset: 0.0 },
  { midi: 43, cents: 15.4, onset: 0.0 },
  { midi: 44, cents: 16.1, onset: 0.0 },
  { midi: 45, cents: 16.0, onset: 0.0 },
  { midi: 46, cents: 17.4, onset: 0.001 },
  { midi: 47, cents: 14.5, onset: 0.0 },
  { midi: 48, cents: 19.4, onset: 0.0 },
  { midi: 49, cents: 11.1, onset: 0.0 },
  { midi: 50, cents: 10.3, onset: 0.0 },
  { midi: 51, cents: 8.5, onset: 0.0 },
  { midi: 52, cents: 10.0, onset: 0.0001 },
  { midi: 53, cents: 8.5, onset: 0.0 },
  { midi: 54, cents: 7.4, onset: 0.0001 },
  { midi: 55, cents: 5.8, onset: 0.0 },
  { midi: 56, cents: 12.6, onset: 0.0 },
  { midi: 57, cents: 15.1, onset: 0.0 },
  { midi: 58, cents: 13.2, onset: 0.0 },
  { midi: 59, cents: 10.3, onset: 0.0 },
  { midi: 60, cents: 7.5, onset: 0.0 },
  { midi: 61, cents: 9.4, onset: 0.0 },
  { midi: 62, cents: 8.1, onset: 0.0001 },
  { midi: 63, cents: 6.7, onset: 0.0 },
  { midi: 64, cents: 6.2, onset: 0.0 },
  { midi: 65, cents: 5.3, onset: 0.0 },
  { midi: 66, cents: 6.1, onset: 0.0 },
  { midi: 67, cents: 5.1, onset: 0.0 },
  { midi: 68, cents: 1.8, onset: 0.0001 },
  { midi: 69, cents: 2.5, onset: 0.0 },
  { midi: 70, cents: 1.7, onset: 0.0 },
  { midi: 71, cents: -0.7, onset: 0.0 },
  { midi: 72, cents: -2.1, onset: 0.0 },
  { midi: 73, cents: -4.0, onset: 0.0 },
  { midi: 74, cents: -3.7, onset: 0.0 },
  { midi: 75, cents: -6.2, onset: 0.0 },
  { midi: 76, cents: -5.3, onset: 0.0 },
  { midi: 77, cents: -3.0, onset: 0.0 },
  { midi: 78, cents: -8.4, onset: 0.0 },
  { midi: 79, cents: -7.4, onset: 0.0 },
  { midi: 80, cents: -8.3, onset: 0.0 },
  { midi: 81, cents: -4.3, onset: 0.0 },
  { midi: 82, cents: -8.5, onset: 0.0 },
  { midi: 83, cents: -13.1, onset: 0.0 },
]
/** A recording's file (without the extension), under public/samples. */
export const tapFile = (n: NylonNote) => `${TAP_FOLDER}/tap-${n.midi}`
