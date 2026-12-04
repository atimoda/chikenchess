// The tubas' recorded bank (public/samples/chicken-tuba-v1): a tuba played pp, mf and ff, from the University of Iowa
// Musical Instrument Samples (scripts/prepare-wind-recordings.py tuba wrote these numbers and the bank's manifest.json).
// The Tuba Iberian plays it low and darker, the Tuba Elgar higher up and open (lib/pigchicken/wind-play.ts,
// WIND_BANKS; lib/pigchicken/wind-samples.ts says which recordings a note plays).
//   the three layers: the same tuba (the older runs, one file per octave), one note every minor third from E1 to Bb3
//     (its ff Eb1 is most of a semitone sharp, so the bank starts on E1).
//   each: `cents` the player's own tuning off the tempered note (measured on the recording, put right in the game);
//   `loopStart` … `loopEnd` the seamless sustain a held note loops.
import type { WindBank } from './wind-samples'

export const TUBA_BANK: WindBank = {
  folder: 'chicken-tuba-v1', prefix: 'tuba', onset: 0.003,
  layers: {
    pp: [
      { midi: 28, cents: 1.6, loopStart: 1.3, loopEnd: 2.076281 },
      { midi: 31, cents: -24.2, loopStart: 1.35, loopEnd: 1.846937 },
      { midi: 34, cents: 27.2, loopStart: 0.9, loopEnd: 1.373031 },
      { midi: 37, cents: 27.2, loopStart: 0.95, loopEnd: 1.418906 },
      { midi: 40, cents: 38.1, loopStart: 0.9, loopEnd: 1.375 },
      { midi: 43, cents: 28.2, loopStart: 0.95, loopEnd: 1.432562 },
      { midi: 46, cents: 37.3, loopStart: 1.25, loopEnd: 1.745313 },
      { midi: 49, cents: 28.1, loopStart: 1.15, loopEnd: 1.639812 },
      { midi: 52, cents: 15.1, loopStart: 1.25, loopEnd: 1.73725 },
      { midi: 55, cents: 26.5, loopStart: 0.9, loopEnd: 1.683531 },
      { midi: 58, cents: 25.3, loopStart: 1.15, loopEnd: 1.61925 },
    ],
    mf: [
      { midi: 28, cents: 5.1, loopStart: 1.0, loopEnd: 1.483875 },
      { midi: 31, cents: -0.5, loopStart: 0.65, loopEnd: 1.14 },
      { midi: 34, cents: 27.3, loopStart: 0.8, loopEnd: 1.289813 },
      { midi: 37, cents: 23.2, loopStart: 0.6, loopEnd: 1.069937 },
      { midi: 40, cents: 14.1, loopStart: 0.75, loopEnd: 1.219437 },
      { midi: 43, cents: 10.9, loopStart: 0.6, loopEnd: 1.076531 },
      { midi: 46, cents: 22.6, loopStart: 0.95, loopEnd: 1.424313 },
      { midi: 49, cents: 13.2, loopStart: 0.75, loopEnd: 1.236969 },
      { midi: 52, cents: 3.3, loopStart: 0.6, loopEnd: 1.072406 },
      { midi: 55, cents: 6.6, loopStart: 0.6, loopEnd: 1.072656 },
      { midi: 58, cents: 31.3, loopStart: 0.6, loopEnd: 1.071781 },
    ],
    ff: [
      { midi: 28, cents: 17.6, loopStart: 0.95, loopEnd: 1.431188 },
      { midi: 31, cents: 1.9, loopStart: 0.6, loopEnd: 1.374969 },
      { midi: 34, cents: 26.9, loopStart: 0.65, loopEnd: 1.139844 },
      { midi: 37, cents: -13.0, loopStart: 0.6, loopEnd: 1.079687 },
      { midi: 40, cents: 28.0, loopStart: 0.6, loopEnd: 1.077625 },
      { midi: 43, cents: 21.3, loopStart: 0.65, loopEnd: 1.123531 },
      { midi: 46, cents: 38.2, loopStart: 0.7, loopEnd: 1.170094 },
      { midi: 49, cents: 15.6, loopStart: 0.6, loopEnd: 1.079063 },
      { midi: 52, cents: 31.0, loopStart: 0.7, loopEnd: 1.170813 },
      { midi: 55, cents: 36.6, loopStart: 0.6, loopEnd: 1.069594 },
      { midi: 58, cents: 24.5, loopStart: 0.6, loopEnd: 1.099125 },
    ],
  },
}
