// The Oboé's recorded bank (public/samples/chicken-oboe-v1): an oboe played pp, mf and ff, from the University of Iowa
// Musical Instrument Samples (scripts/prepare-wind-recordings.py oboe wrote these numbers and the bank's manifest.json).
// Played by lib/pigchicken/wind-play.ts as any recorded wind (lib/pigchicken/wind-samples.ts says which recordings a
// note plays).
//   every layer: the pre-2012 runs (one file per octave), one note every minor third from Bb3 to G6. The runs had no
//   clean take of Db4 in pp and mf nor of E4 in mf: those notes play the layers that have them.
//   each: `cents` the player's own tuning off the tempered note (measured on the recording, put right in the game);
//   `loopStart` … `loopEnd` the seamless sustain a held note loops.
import type { WindBank } from './wind-samples'

export const OBOE_BANK: WindBank = {
  folder: 'chicken-oboe-v1', prefix: 'oboe', onset: 0.003,
  layers: {
    pp: [
      { midi: 58, cents: 17.3, loopStart: 0.65, loopEnd: 0.934594 },
      { midi: 64, cents: 6.7, loopStart: 0.6, loopEnd: 1.0715 },
      { midi: 67, cents: 0.2, loopStart: 0.6, loopEnd: 1.094906 },
      { midi: 70, cents: -8.9, loopStart: 0.6, loopEnd: 0.992406 },
      { midi: 73, cents: -4.0, loopStart: 0.6, loopEnd: 1.098937 },
      { midi: 76, cents: -5.6, loopStart: 0.7, loopEnd: 1.17025 },
      { midi: 79, cents: 18.0, loopStart: 0.7, loopEnd: 1.174719 },
      { midi: 82, cents: -11.1, loopStart: 0.6, loopEnd: 1.070688 },
      { midi: 85, cents: 5.0, loopStart: 0.7, loopEnd: 1.172219 },
      { midi: 88, cents: -0.8, loopStart: 0.7, loopEnd: 1.199281 },
      { midi: 91, cents: -19.3, loopStart: 0.45, loopEnd: 0.719406 },
    ],
    mf: [
      { midi: 58, cents: 10.7, loopStart: 0.7, loopEnd: 1.194562 },
      { midi: 67, cents: 5.4, loopStart: 0.6, loopEnd: 1.090812 },
      { midi: 70, cents: 1.8, loopStart: 0.45, loopEnd: 0.747875 },
      { midi: 73, cents: 4.0, loopStart: 0.8, loopEnd: 1.271531 },
      { midi: 76, cents: 9.7, loopStart: 0.65, loopEnd: 1.120625 },
      { midi: 79, cents: 2.7, loopStart: 0.6, loopEnd: 1.069969 },
      { midi: 82, cents: 4.6, loopStart: 0.7, loopEnd: 1.199719 },
      { midi: 85, cents: 0.2, loopStart: 0.85, loopEnd: 1.348656 },
      { midi: 88, cents: 6.8, loopStart: 0.7, loopEnd: 1.172187 },
      { midi: 91, cents: -12.1, loopStart: 0.95, loopEnd: 1.439938 },
    ],
    ff: [
      { midi: 58, cents: -1.2, loopStart: 1.2, loopEnd: 1.67225 },
      { midi: 61, cents: -0.7, loopStart: 0.95, loopEnd: 1.419188 },
      { midi: 64, cents: 1.0, loopStart: 0.85, loopEnd: 1.34725 },
      { midi: 67, cents: -1.7, loopStart: 0.6, loopEnd: 1.092812 },
      { midi: 70, cents: -0.1, loopStart: 0.95, loopEnd: 1.449906 },
      { midi: 73, cents: 10.7, loopStart: 0.6, loopEnd: 1.0805 },
      { midi: 76, cents: 10.4, loopStart: 0.65, loopEnd: 1.121938 },
      { midi: 79, cents: 7.6, loopStart: 0.6, loopEnd: 1.06975 },
      { midi: 82, cents: 0.9, loopStart: 0.6, loopEnd: 1.095375 },
      { midi: 85, cents: -1.7, loopStart: 0.7, loopEnd: 1.187437 },
      { midi: 88, cents: -6.7, loopStart: 0.6, loopEnd: 1.093438 },
      { midi: 91, cents: -7.6, loopStart: 0.75, loopEnd: 1.249625 },
    ],
  },
}
