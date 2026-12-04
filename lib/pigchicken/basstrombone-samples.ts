// The Cimbasso's recorded bank (public/samples/chicken-basstrombone-v1): a bass trombone played pp, mf and ff, from the
// University of Iowa Musical Instrument Samples (scripts/prepare-wind-recordings.py basstrombone wrote these numbers
// and the bank's manifest.json). The cimbasso is a contrabass trombone with valves: the bass trombone's narrow bore and
// forward bell give its edge (lib/pigchicken/wind-play.ts, WIND_BANKS).
//   the three layers: the older runs, one file per octave, one note every minor third from A1 to C4.
//   each: `cents` the player's own tuning off the tempered note (measured on the recording, put right in the game);
//   `loopStart` … `loopEnd` the seamless sustain a held note loops.
import type { WindBank } from './wind-samples'

export const BASSTROMBONE_BANK: WindBank = {
  folder: 'chicken-basstrombone-v1', prefix: 'basstrombone', onset: 0.003,
  layers: {
    pp: [
      { midi: 33, cents: -3.8, loopStart: 0.65, loopEnd: 1.123719 },
      { midi: 36, cents: 1.3, loopStart: 0.7, loopEnd: 1.478719 },
      { midi: 39, cents: -12.9, loopStart: 0.65, loopEnd: 1.129438 },
      { midi: 42, cents: 0.5, loopStart: 1.7, loopEnd: 2.175562 },
      { midi: 45, cents: -16.2, loopStart: 1.25, loopEnd: 1.727156 },
      { midi: 48, cents: 17.3, loopStart: 0.7, loopEnd: 1.479844 },
      { midi: 51, cents: -0.4, loopStart: 0.75, loopEnd: 1.232219 },
      { midi: 54, cents: -11.0, loopStart: 0.9, loopEnd: 1.395031 },
      { midi: 57, cents: 3.8, loopStart: 1.2, loopEnd: 1.694406 },
      { midi: 60, cents: -3.4, loopStart: 0.9, loopEnd: 1.66975 },
    ],
    mf: [
      { midi: 33, cents: 16.9, loopStart: 1.5, loopEnd: 1.986187 },
      { midi: 36, cents: 26.7, loopStart: 1.0, loopEnd: 1.481781 },
      { midi: 39, cents: 0.9, loopStart: 1.45, loopEnd: 1.925375 },
      { midi: 42, cents: 2.2, loopStart: 0.65, loopEnd: 1.125063 },
      { midi: 45, cents: 6.4, loopStart: 1.6, loopEnd: 2.070937 },
      { midi: 48, cents: -6.6, loopStart: 1.2, loopEnd: 1.997656 },
      { midi: 51, cents: 0.2, loopStart: 1.75, loopEnd: 2.244906 },
      { midi: 54, cents: -30.0, loopStart: 1.5, loopEnd: 2.270062 },
      { midi: 57, cents: 1.0, loopStart: 1.15, loopEnd: 1.636062 },
      { midi: 60, cents: 7.2, loopStart: 1.05, loopEnd: 1.537219 },
    ],
    ff: [
      { midi: 33, cents: 14.8, loopStart: 1.3, loopEnd: 1.786719 },
      { midi: 36, cents: 13.3, loopStart: 1.0, loopEnd: 1.789313 },
      { midi: 39, cents: 8.0, loopStart: 0.7, loopEnd: 1.480844 },
      { midi: 42, cents: -0.4, loopStart: 1.0, loopEnd: 1.47575 },
      { midi: 45, cents: -3.2, loopStart: 1.1, loopEnd: 1.573562 },
      { midi: 48, cents: 10.1, loopStart: 0.75, loopEnd: 1.929563 },
      { midi: 51, cents: -2.9, loopStart: 0.7, loopEnd: 1.88525 },
      { midi: 54, cents: -16.4, loopStart: 1.05, loopEnd: 1.519281 },
      { midi: 57, cents: -8.8, loopStart: 0.7, loopEnd: 1.170625 },
      { midi: 60, cents: 6.8, loopStart: 0.95, loopEnd: 1.730156 },
    ],
  },
}
