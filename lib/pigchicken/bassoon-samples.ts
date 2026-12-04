// The Fagote's recorded bank (public/samples/chicken-bassoon-v1): a bassoon played pp, mf and ff, from the University of Iowa
// Musical Instrument Samples (scripts/prepare-wind-recordings.py bassoon wrote these numbers and the bank's manifest.json).
// Played by lib/pigchicken/wind-play.ts as any recorded wind (lib/pigchicken/wind-samples.ts says which recordings a
// note plays).
//   every layer: the pre-2012 runs (one file per octave), one note every minor third from Bb1 to Db5.
//   each: `cents` the player's own tuning off the tempered note (measured on the recording, put right in the game);
//   `loopStart` … `loopEnd` the seamless sustain a held note loops.
import type { WindBank } from './wind-samples'

export const BASSOON_BANK: WindBank = {
  folder: 'chicken-bassoon-v1', prefix: 'bassoon', onset: 0.003,
  layers: {
    pp: [
      { midi: 34, cents: 21.1, loopStart: 0.6, loopEnd: 1.074719 },
      { midi: 37, cents: 19.4, loopStart: 0.6, loopEnd: 1.070906 },
      { midi: 40, cents: 21.9, loopStart: 0.6, loopEnd: 1.079312 },
      { midi: 43, cents: 14.4, loopStart: 0.75, loopEnd: 1.225656 },
      { midi: 46, cents: 19.2, loopStart: 0.6, loopEnd: 1.083719 },
      { midi: 49, cents: 19.1, loopStart: 0.65, loopEnd: 1.128094 },
      { midi: 52, cents: 12.0, loopStart: 1.05, loopEnd: 1.532031 },
      { midi: 55, cents: 20.6, loopStart: 0.6, loopEnd: 1.078969 },
      { midi: 58, cents: 20.2, loopStart: 0.6, loopEnd: 1.096313 },
      { midi: 61, cents: 10.6, loopStart: 1.2, loopEnd: 1.680375 },
      { midi: 64, cents: 10.9, loopStart: 0.65, loopEnd: 1.123188 },
      { midi: 67, cents: 8.1, loopStart: 1.0, loopEnd: 1.472375 },
      { midi: 70, cents: 5.2, loopStart: 0.8, loopEnd: 1.296219 },
      { midi: 73, cents: 12.6, loopStart: 0.9, loopEnd: 1.369094 },
    ],
    mf: [
      { midi: 34, cents: 14.3, loopStart: 0.85, loopEnd: 1.343562 },
      { midi: 37, cents: 16.7, loopStart: 1.2, loopEnd: 1.685938 },
      { midi: 40, cents: 9.4, loopStart: 0.7, loopEnd: 1.496406 },
      { midi: 43, cents: 2.1, loopStart: 0.85, loopEnd: 1.318812 },
      { midi: 46, cents: -1.4, loopStart: 1.2, loopEnd: 1.689469 },
      { midi: 49, cents: 9.1, loopStart: 1.1, loopEnd: 1.573656 },
      { midi: 52, cents: 13.5, loopStart: 1.05, loopEnd: 1.543688 },
      { midi: 55, cents: 8.3, loopStart: 1.15, loopEnd: 1.647563 },
      { midi: 58, cents: 5.6, loopStart: 1.25, loopEnd: 1.7375 },
      { midi: 61, cents: -7.5, loopStart: 1.15, loopEnd: 1.639125 },
      { midi: 64, cents: 5.5, loopStart: 1.25, loopEnd: 1.727656 },
      { midi: 67, cents: 11.1, loopStart: 0.7, loopEnd: 1.199375 },
      { midi: 70, cents: 6.7, loopStart: 1.3, loopEnd: 1.787219 },
      { midi: 73, cents: 13.1, loopStart: 0.9, loopEnd: 1.376187 },
    ],
    ff: [
      { midi: 34, cents: 1.7, loopStart: 1.1, loopEnd: 1.580031 },
      { midi: 37, cents: 9.6, loopStart: 1.35, loopEnd: 1.823594 },
      { midi: 40, cents: 10.6, loopStart: 0.8, loopEnd: 1.282437 },
      { midi: 43, cents: 3.5, loopStart: 1.35, loopEnd: 1.828625 },
      { midi: 46, cents: 2.5, loopStart: 1.15, loopEnd: 1.638375 },
      { midi: 49, cents: 6.4, loopStart: 0.85, loopEnd: 1.3245 },
      { midi: 52, cents: 13.9, loopStart: 0.9, loopEnd: 1.682406 },
      { midi: 55, cents: 0.9, loopStart: 0.7, loopEnd: 1.179375 },
      { midi: 58, cents: -4.0, loopStart: 0.7, loopEnd: 1.19025 },
      { midi: 61, cents: -4.9, loopStart: 0.7, loopEnd: 1.170281 },
      { midi: 64, cents: -6.0, loopStart: 0.8, loopEnd: 1.299187 },
      { midi: 67, cents: 15.9, loopStart: 0.65, loopEnd: 1.436219 },
      { midi: 70, cents: 10.5, loopStart: 1.3, loopEnd: 1.773344 },
      { midi: 73, cents: 20.7, loopStart: 1.1, loopEnd: 1.568781 },
    ],
  },
}
