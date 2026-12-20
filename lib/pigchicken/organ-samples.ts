// The Órgão drone's recorded bank (public/samples/chicken-organ-v1): the pipe organ of the Versilian Community Sample
// Library (VCSL, CC0; sampled by Simon Dalzell, Ivy Audio), its quiet stop on the third manual, a note every minor
// third from C2 to C5, one layer, each looped over a couple of seconds (the pipes breathe, the wind wavers).
// scripts/prepare-wind-recordings.py organ wrote these numbers and the bank's manifest.json. Played under a zone by
// lib/pigchicken/drone-play.ts (the Baixo Órgão), not by an instrument.
//   each: `cents` the pipe's own tuning off the tempered note (measured on the recording, put right in the game);
//   `loopStart` … `loopEnd` the seamless sustain the drone loops.
import type { WindBank } from './wind-samples'

export const ORGAN_BANK: WindBank = {
  folder: 'chicken-organ-v1', prefix: 'organ', onset: 0.003,
  layers: {
    mf: [
      { midi: 36, cents: -14.2, loopStart: 2.05, loopEnd: 3.541219 },
      { midi: 39, cents: 2.9, loopStart: 1.95, loopEnd: 3.927156 },
      { midi: 42, cents: 11.4, loopStart: 2.5, loopEnd: 4.99175 },
      { midi: 45, cents: 0.4, loopStart: 2.55, loopEnd: 4.533 },
      { midi: 48, cents: -0.7, loopStart: 2.4, loopEnd: 3.883938 },
      { midi: 51, cents: 2.6, loopStart: 1.7, loopEnd: 3.690375 },
      { midi: 54, cents: 5.6, loopStart: 2.25, loopEnd: 3.748219 },
      { midi: 57, cents: 4.0, loopStart: 2.35, loopEnd: 4.826094 },
      { midi: 60, cents: 2.8, loopStart: 2.8, loopEnd: 4.792469 },
      { midi: 63, cents: 0.5, loopStart: 2.1, loopEnd: 4.581 },
      { midi: 66, cents: 1.2, loopStart: 2.35, loopEnd: 4.338281 },
      { midi: 69, cents: -3.4, loopStart: 2.55, loopEnd: 4.037187 },
      { midi: 72, cents: -3.4, loopStart: 1.55, loopEnd: 3.520656 },
    ],
  },
}
