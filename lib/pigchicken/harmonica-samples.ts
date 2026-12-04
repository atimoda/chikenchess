// The Harmônica's recorded bank (public/samples/chicken-harmonica-v1): a Hohner Special 20 in C (a ten-hole diatonic
// harmonica) from the Versilian Community Sample Library (VCSL, CC0), its ten blow notes, C4 E4 G4 … C7 (holes 1 to
// 10), played soft (pp) and normal (mf); there is no loud take, so mf plays the loud notes too, and the normal take has
// no G4 (that note plays the soft one). scripts/prepare-wind-recordings.py harmonica wrote these numbers and the
// bank's manifest.json. Played by lib/pigchicken/wind-play.ts as any recorded wind (lib/pigchicken/wind-samples.ts
// says which recordings a note plays): the draw notes and every other key are the nearest blow note tuned to them.
//   each: `cents` the player's own tuning off the tempered note (measured on the recording, put right in the game);
//   `loopStart` … `loopEnd` the seamless sustain a held note loops.
import type { WindBank } from './wind-samples'

export const HARMONICA_BANK: WindBank = {
  folder: 'chicken-harmonica-v1', prefix: 'harmonica', onset: 0.003,
  layers: {
    pp: [
      { midi: 60, cents: -0.2, loopStart: 1.6, loopEnd: 2.077937 },
      { midi: 64, cents: 0.0, loopStart: 1.7, loopEnd: 2.182437 },
      { midi: 67, cents: -0.5, loopStart: 1.6, loopEnd: 2.370375 },
      { midi: 72, cents: 1.5, loopStart: 1.4, loopEnd: 1.881375 },
      { midi: 76, cents: -1.3, loopStart: 1.6, loopEnd: 2.081 },
      { midi: 79, cents: -2.7, loopStart: 1.4, loopEnd: 2.179719 },
      { midi: 84, cents: -1.4, loopStart: 1.15, loopEnd: 1.619 },
      { midi: 88, cents: 2.3, loopStart: 1.8, loopEnd: 2.269125 },
      { midi: 91, cents: 2.6, loopStart: 1.45, loopEnd: 1.923687 },
      { midi: 96, cents: 0.3, loopStart: 1.25, loopEnd: 1.729 },
    ],
    mf: [
      { midi: 60, cents: 1.5, loopStart: 1.7, loopEnd: 2.177469 },
      { midi: 64, cents: 0.9, loopStart: 1.1, loopEnd: 1.570031 },
      { midi: 72, cents: 0.7, loopStart: 1.85, loopEnd: 2.320219 },
      { midi: 76, cents: -2.2, loopStart: 1.7, loopEnd: 2.193281 },
      { midi: 79, cents: -3.1, loopStart: 0.75, loopEnd: 1.220906 },
      { midi: 84, cents: -6.1, loopStart: 1.7, loopEnd: 2.191719 },
      { midi: 88, cents: 2.3, loopStart: 1.55, loopEnd: 2.019375 },
      { midi: 91, cents: 7.6, loopStart: 1.3, loopEnd: 1.788781 },
      { midi: 96, cents: 4.0, loopStart: 1.25, loopEnd: 1.7495 },
    ],
  },
}
