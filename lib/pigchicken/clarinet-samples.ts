// The Clarinete's recorded bank (public/samples/chicken-clarinet-v1): a B♭ clarinet played pp, mf and ff, from the University of Iowa
// Musical Instrument Samples (scripts/prepare-wind-recordings.py clarinet wrote these numbers and the bank's manifest.json).
// Played by lib/pigchicken/wind-play.ts as any recorded wind (lib/pigchicken/wind-samples.ts says which recordings a
// note plays).
//   every layer: the pre-2012 runs (one file per octave), one note every minor third from D3 to B6. The runs had no
//   clean take of Ab6 in pp and ff nor of B6 in pp: those notes play the layers that have them.
//   each: `cents` the player's own tuning off the tempered note (measured on the recording, put right in the game);
//   `loopStart` … `loopEnd` the seamless sustain a held note loops.
import type { WindBank } from './wind-samples'

export const CLARINET_BANK: WindBank = {
  folder: 'chicken-clarinet-v1', prefix: 'clarinet', onset: 0.003,
  layers: {
    pp: [
      { midi: 50, cents: 9.9, loopStart: 0.75, loopEnd: 1.244656 },
      { midi: 53, cents: 1.6, loopStart: 1.0, loopEnd: 1.492125 },
      { midi: 56, cents: 7.9, loopStart: 1.15, loopEnd: 1.624625 },
      { midi: 59, cents: 6.6, loopStart: 0.7, loopEnd: 1.188375 },
      { midi: 62, cents: 7.0, loopStart: 0.6, loopEnd: 1.085 },
      { midi: 65, cents: 6.5, loopStart: 1.3, loopEnd: 1.782063 },
      { midi: 68, cents: 12.2, loopStart: 0.65, loopEnd: 1.135406 },
      { midi: 71, cents: 6.0, loopStart: 0.9, loopEnd: 1.384375 },
      { midi: 74, cents: -0.0, loopStart: 0.7, loopEnd: 1.476406 },
      { midi: 77, cents: 7.1, loopStart: 1.05, loopEnd: 1.544812 },
      { midi: 80, cents: 5.1, loopStart: 1.05, loopEnd: 1.524156 },
      { midi: 83, cents: 6.4, loopStart: 0.7, loopEnd: 1.195281 },
      { midi: 86, cents: -6.9, loopStart: 1.0, loopEnd: 1.4855 },
      { midi: 89, cents: -17.9, loopStart: 1.05, loopEnd: 1.548406 },
    ],
    mf: [
      { midi: 50, cents: -10.0, loopStart: 1.15, loopEnd: 1.643219 },
      { midi: 53, cents: -5.5, loopStart: 1.3, loopEnd: 1.776844 },
      { midi: 56, cents: -4.4, loopStart: 1.2, loopEnd: 1.677969 },
      { midi: 59, cents: -6.7, loopStart: 1.2, loopEnd: 1.695969 },
      { midi: 62, cents: -14.3, loopStart: 1.1, loopEnd: 1.584125 },
      { midi: 65, cents: -8.9, loopStart: 1.15, loopEnd: 1.630688 },
      { midi: 68, cents: -10.2, loopStart: 0.6, loopEnd: 1.798656 },
      { midi: 71, cents: -2.7, loopStart: 1.15, loopEnd: 1.648906 },
      { midi: 74, cents: -9.5, loopStart: 1.3, loopEnd: 1.781125 },
      { midi: 77, cents: -9.2, loopStart: 1.25, loopEnd: 1.726469 },
      { midi: 80, cents: -6.3, loopStart: 1.2, loopEnd: 1.678469 },
      { midi: 83, cents: 0.6, loopStart: 0.75, loopEnd: 1.220625 },
      { midi: 86, cents: -8.6, loopStart: 0.75, loopEnd: 1.220687 },
      { midi: 89, cents: -32.4, loopStart: 1.05, loopEnd: 1.534406 },
      { midi: 92, cents: -26.3, loopStart: 0.65, loopEnd: 1.428094 },
      { midi: 95, cents: -33.6, loopStart: 0.85, loopEnd: 1.349531 },
    ],
    ff: [
      { midi: 50, cents: -8.2, loopStart: 1.35, loopEnd: 1.822156 },
      { midi: 53, cents: -0.2, loopStart: 1.15, loopEnd: 1.642594 },
      { midi: 56, cents: 2.9, loopStart: 0.95, loopEnd: 1.421156 },
      { midi: 59, cents: -7.1, loopStart: 1.15, loopEnd: 1.633875 },
      { midi: 62, cents: -8.2, loopStart: 1.1, loopEnd: 1.5995 },
      { midi: 65, cents: -3.4, loopStart: 1.1, loopEnd: 1.579125 },
      { midi: 68, cents: -6.7, loopStart: 1.05, loopEnd: 1.528594 },
      { midi: 71, cents: -4.3, loopStart: 1.05, loopEnd: 1.520938 },
      { midi: 74, cents: -4.7, loopStart: 1.05, loopEnd: 1.541688 },
      { midi: 77, cents: -0.7, loopStart: 1.15, loopEnd: 1.645656 },
      { midi: 80, cents: -6.3, loopStart: 1.1, loopEnd: 1.592969 },
      { midi: 83, cents: 2.7, loopStart: 1.2, loopEnd: 1.669031 },
      { midi: 86, cents: -2.3, loopStart: 1.4, loopEnd: 1.871469 },
      { midi: 89, cents: -20.3, loopStart: 1.15, loopEnd: 1.630313 },
      { midi: 95, cents: -22.8, loopStart: 0.85, loopEnd: 1.349625 },
    ],
  },
}
