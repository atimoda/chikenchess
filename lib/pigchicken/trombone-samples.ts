// The Trombone de vara's recorded bank (public/samples/chicken-trombone-v1): a tenor trombone played pp, mf and ff,
// from the University of Iowa Musical Instrument Samples (scripts/prepare-wind-recordings.py trombone wrote these
// numbers and the bank's manifest.json). The slide glides up to a tritone on one note, so the bank has a recording
// every whole tone (not every minor third, like the other winds) and the glide changes recording on the way
// (`glide`: lib/pigchicken/wind-play.ts). The plunger mute (`mute`) closes over the recordings.
//   the three layers: the older runs, one file per octave, one note every whole tone from E2 to Bb4 (pp only up to
//   Bb3: its highest octave did not cut into notes; those notes play the mf layer).
//   each: `cents` the player's own tuning off the tempered note (measured on the recording, put right in the game);
//   `loopStart` … `loopEnd` the seamless sustain a held note loops.
import type { WindBank } from './wind-samples'

export const TROMBONE_BANK: WindBank = {
  folder: 'chicken-trombone-v1', prefix: 'trombone', onset: 0.003, glide: true, mute: true,
  layers: {
    pp: [
      { midi: 40, cents: 21.4, loopStart: 0.75, loopEnd: 1.529594 },
      { midi: 42, cents: 9.8, loopStart: 1.05, loopEnd: 1.544594 },
      { midi: 44, cents: -0.6, loopStart: 1.0, loopEnd: 1.48175 },
      { midi: 46, cents: -0.5, loopStart: 0.85, loopEnd: 1.330625 },
      { midi: 48, cents: -10.2, loopStart: 1.45, loopEnd: 1.919094 },
      { midi: 50, cents: -3.2, loopStart: 1.05, loopEnd: 1.527656 },
      { midi: 52, cents: -5.9, loopStart: 1.2, loopEnd: 1.699219 },
      { midi: 54, cents: 1.8, loopStart: 0.95, loopEnd: 1.425312 },
      { midi: 56, cents: -12.0, loopStart: 1.05, loopEnd: 1.520219 },
      { midi: 58, cents: 5.9, loopStart: 1.05, loopEnd: 1.520344 },
    ],
    mf: [
      { midi: 40, cents: 29.2, loopStart: 0.8, loopEnd: 1.27725 },
      { midi: 42, cents: 12.0, loopStart: 0.8, loopEnd: 1.272438 },
      { midi: 44, cents: -7.2, loopStart: 0.7, loopEnd: 1.173844 },
      { midi: 46, cents: 1.6, loopStart: 0.7, loopEnd: 1.4885 },
      { midi: 48, cents: 3.7, loopStart: 0.95, loopEnd: 1.445844 },
      { midi: 50, cents: 13.5, loopStart: 1.25, loopEnd: 1.723125 },
      { midi: 52, cents: -3.0, loopStart: 0.9, loopEnd: 1.386313 },
      { midi: 54, cents: -9.6, loopStart: 0.85, loopEnd: 1.339187 },
      { midi: 56, cents: 0.7, loopStart: 0.7, loopEnd: 1.191 },
      { midi: 58, cents: 3.3, loopStart: 1.0, loopEnd: 1.471062 },
      { midi: 60, cents: 6.8, loopStart: 1.0, loopEnd: 1.475906 },
      { midi: 62, cents: 12.0, loopStart: 0.7, loopEnd: 1.19375 },
      { midi: 64, cents: -0.7, loopStart: 0.8, loopEnd: 1.583125 },
      { midi: 66, cents: 5.9, loopStart: 0.85, loopEnd: 1.636437 },
      { midi: 68, cents: 8.8, loopStart: 1.1, loopEnd: 1.595906 },
      { midi: 70, cents: 14.7, loopStart: 0.65, loopEnd: 1.124281 },
    ],
    ff: [
      { midi: 40, cents: 28.4, loopStart: 1.15, loopEnd: 1.627594 },
      { midi: 42, cents: 12.9, loopStart: 1.15, loopEnd: 1.622125 },
      { midi: 44, cents: -5.7, loopStart: 1.15, loopEnd: 1.623469 },
      { midi: 46, cents: 1.5, loopStart: 0.9, loopEnd: 1.671906 },
      { midi: 48, cents: -7.6, loopStart: 0.75, loopEnd: 1.249094 },
      { midi: 50, cents: -18.1, loopStart: 0.7, loopEnd: 1.188656 },
      { midi: 52, cents: -7.0, loopStart: 0.6, loopEnd: 1.373531 },
      { midi: 54, cents: -10.6, loopStart: 0.75, loopEnd: 1.244938 },
      { midi: 56, cents: -7.7, loopStart: 1.3, loopEnd: 1.79825 },
      { midi: 58, cents: 12.7, loopStart: 0.95, loopEnd: 1.721 },
      { midi: 60, cents: 0.4, loopStart: 0.95, loopEnd: 1.740969 },
      { midi: 62, cents: 14.3, loopStart: 1.0, loopEnd: 1.77025 },
      { midi: 64, cents: 15.7, loopStart: 1.4, loopEnd: 1.872031 },
      { midi: 66, cents: 12.3, loopStart: 0.65, loopEnd: 1.849063 },
      { midi: 68, cents: 6.8, loopStart: 1.6, loopEnd: 2.098844 },
      { midi: 70, cents: 9.6, loopStart: 0.65, loopEnd: 1.435125 },
    ],
  },
}
