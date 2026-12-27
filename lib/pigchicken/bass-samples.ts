// The Baixo elétrico's recorded bank (public/samples/chicken-ebass-v1, from scripts/prepare-bass-recordings.py), plucked
// with the fingers and left to ring (up to 5 s), levelled by its tone, CC0: FreePats' Finger Bass YR (a Yamaha RBX), every
// semitone from E1 to D#2, and Karoryfer's Big Little Bass (a hollowbody), every semitone from C3 to G3. Between the two
// the nearest one is played, at most a third or so away. `cents` and `onset` as in the Violão's bank
// (lib/pigchicken/guitar-samples.ts), whose nylonPick chooses the recording.
// Pure data: no sound (lib/pigchicken/guitar-play.ts plays it).
import type { NylonNote } from './guitar-samples'

export const BASS_FOLDER = 'chicken-ebass-v1'
export const BASS_NOTES: readonly NylonNote[] = [
  { midi: 28, cents: 1.4, onset: 0.001 },
  { midi: 29, cents: 6.5, onset: 0.0029 },
  { midi: 30, cents: 18.2, onset: 0.0 },
  { midi: 31, cents: 10.3, onset: 0.0014 },
  { midi: 32, cents: 7.3, onset: 0.0003 },
  { midi: 33, cents: 2.3, onset: 0.0001 },
  { midi: 34, cents: 9.6, onset: 0.0017 },
  { midi: 35, cents: 6.4, onset: 0.003 },
  { midi: 36, cents: 0.9, onset: 0.0023 },
  { midi: 37, cents: -0.5, onset: 0.0021 },
  { midi: 38, cents: -1.9, onset: 0.0001 },
  { midi: 39, cents: -2.0, onset: 0.003 },
  { midi: 48, cents: -10.9, onset: 0.003 },
  { midi: 49, cents: -7.5, onset: 0.003 },
  { midi: 50, cents: -1.3, onset: 0.003 },
  { midi: 51, cents: 1.2, onset: 0.003 },
  { midi: 52, cents: 0.7, onset: 0.003 },
  { midi: 53, cents: 3.7, onset: 0.003 },
  { midi: 54, cents: -4.5, onset: 0.003 },
  { midi: 55, cents: -5.4, onset: 0.003 },
]
/** A recording's file (without the extension), under public/samples. */
export const bassFile = (n: NylonNote) => `${BASS_FOLDER}/ebass-${n.midi}`
