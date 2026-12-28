// The Clavemusicum's recorded bank (public/samples/chicken-harpsichord-v1, from scripts/prepare-harpsichord-recordings.py):
// the Italian harpsichord of the Versilian Community Sample Library (CC0), one 8' stop, each string left to ring (up to
// 6 s). Not the Clavemusicum Omnitonum itself, of which no single notes are published, but one of its family. Every
// semitone or two from B1 to B5; the 31 keys of an octave come from the nearest one, tuned to the key.
// `cents` and `onset` as in the Violão's bank (lib/pigchicken/guitar-samples.ts), whose nylonPick chooses the recording.
// Pure data: no sound (lib/pigchicken/guitar-play.ts plays it).
import type { NylonNote } from './guitar-samples'

export const HARPSICHORD_FOLDER = 'chicken-harpsichord-v1'
export const HARPSICHORD_NOTES: readonly NylonNote[] = [
  { midi: 35, cents: -2.5, onset: 0.0003 },
  { midi: 37, cents: -2.0, onset: 0.0003 },
  { midi: 39, cents: -0.5, onset: 0.0002 },
  { midi: 40, cents: -0.2, onset: 0.0002 },
  { midi: 42, cents: -0.6, onset: 0.0003 },
  { midi: 44, cents: -2.1, onset: 0.0002 },
  { midi: 46, cents: -1.3, onset: 0.0001 },
  { midi: 47, cents: -0.8, onset: 0.0001 },
  { midi: 49, cents: -0.5, onset: 0.0002 },
  { midi: 51, cents: -0.5, onset: 0.0001 },
  { midi: 52, cents: -0.2, onset: 0.0002 },
  { midi: 54, cents: -0.9, onset: 0.0002 },
  { midi: 56, cents: -1.1, onset: 0.0003 },
  { midi: 58, cents: -0.4, onset: 0.0002 },
  { midi: 59, cents: -1.1, onset: 0.0002 },
  { midi: 61, cents: -0.9, onset: 0.0002 },
  { midi: 63, cents: -1.9, onset: 0.0003 },
  { midi: 64, cents: -0.8, onset: 0.0002 },
  { midi: 66, cents: -0.9, onset: 0.0004 },
  { midi: 68, cents: -1.8, onset: 0.0003 },
  { midi: 70, cents: -2.9, onset: 0.0002 },
  { midi: 71, cents: -2.5, onset: 0.0002 },
  { midi: 73, cents: -3.4, onset: 0.0005 },
  { midi: 75, cents: -1.5, onset: 0.0003 },
  { midi: 76, cents: 0.3, onset: 0.0003 },
  { midi: 78, cents: -1.6, onset: 0.0003 },
  { midi: 80, cents: -4.3, onset: 0.0004 },
  { midi: 82, cents: -1.4, onset: 0.0003 },
  { midi: 83, cents: -0.7, onset: 0.0003 },
]
/** A recording's file (without the extension), under public/samples. */
export const harpsichordFile = (n: NylonNote) => `${HARPSICHORD_FOLDER}/italian-${n.midi}`
