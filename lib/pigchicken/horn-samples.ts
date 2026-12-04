// The Trompa's recorded bank (public/samples/chicken-horn-v1): a horn played pp, mf and ff, from the University of Iowa
// Musical Instrument Samples (scripts/prepare-wind-recordings.py horn wrote these numbers and the bank's manifest.json).
// Played by lib/pigchicken/wind-play.ts as any recorded wind (lib/pigchicken/wind-samples.ts says which recordings a
// note plays).
//   ff: the 2012 horn, one note every minor third from C2 to Eb5.
//   mf and pp: the older horn (pre-2012 runs, one file per octave). mf has C2 to A2 and C4 to Eb5, pp only C4 to Eb5:
//     the notes in between play the layers that have them (ff alone from about Bb2 to Bb3).
//   each: `cents` the player's own tuning off the tempered note (measured on the recording, put right in the game);
//   `loopStart` … `loopEnd` the seamless sustain a held note loops.
import type { WindBank } from './wind-samples'

export const HORN_BANK: WindBank = {
  folder: 'chicken-horn-v1', prefix: 'horn', onset: 0.003,
  layers: {
    pp: [
      { midi: 60, cents: -12.0, loopStart: 1.3, loopEnd: 2.093437 },
      { midi: 63, cents: 2.5, loopStart: 0.95, loopEnd: 1.4475 },
      { midi: 66, cents: -8.3, loopStart: 1.2, loopEnd: 1.691594 },
      { midi: 69, cents: -12.6, loopStart: 0.7, loopEnd: 1.473781 },
      { midi: 72, cents: -4.7, loopStart: 0.8, loopEnd: 1.599344 },
      { midi: 75, cents: -6.2, loopStart: 0.8, loopEnd: 1.570719 },
    ],
    mf: [
      { midi: 36, cents: -18.6, loopStart: 1.45, loopEnd: 2.237625 },
      { midi: 39, cents: -6.7, loopStart: 1.55, loopEnd: 2.324469 },
      { midi: 42, cents: 25.3, loopStart: 1.35, loopEnd: 2.149375 },
      { midi: 45, cents: 15.7, loopStart: 1.05, loopEnd: 1.833937 },
      { midi: 60, cents: -0.1, loopStart: 0.95, loopEnd: 1.435437 },
      { midi: 63, cents: -2.9, loopStart: 1.4, loopEnd: 2.175937 },
      { midi: 66, cents: 7.1, loopStart: 1.45, loopEnd: 1.948094 },
      { midi: 69, cents: 1.5, loopStart: 1.65, loopEnd: 2.126906 },
      { midi: 72, cents: 0.5, loopStart: 0.6, loopEnd: 1.376031 },
      { midi: 75, cents: -4.2, loopStart: 0.65, loopEnd: 1.847938 },
    ],
    ff: [
      { midi: 36, cents: -27.3, loopStart: 0.95, loopEnd: 2.124719 },
      { midi: 39, cents: -17.9, loopStart: 0.6, loopEnd: 1.780687 },
      { midi: 42, cents: -17.6, loopStart: 0.9, loopEnd: 2.07825 },
      { midi: 45, cents: -18.2, loopStart: 1.4, loopEnd: 2.171719 },
      { midi: 48, cents: 11.2, loopStart: 1.0, loopEnd: 1.797594 },
      { midi: 51, cents: 14.5, loopStart: 1.6, loopEnd: 2.396688 },
      { midi: 54, cents: 10.5, loopStart: 1.1, loopEnd: 1.594281 },
      { midi: 57, cents: -5.1, loopStart: 1.65, loopEnd: 2.119531 },
      { midi: 60, cents: -6.8, loopStart: 1.2, loopEnd: 1.978906 },
      { midi: 63, cents: 6.2, loopStart: 1.25, loopEnd: 1.723969 },
      { midi: 66, cents: 21.2, loopStart: 1.0, loopEnd: 1.768781 },
      { midi: 69, cents: 4.4, loopStart: 0.95, loopEnd: 1.432875 },
      { midi: 72, cents: 3.3, loopStart: 1.35, loopEnd: 1.847875 },
      { midi: 75, cents: -9.0, loopStart: 1.45, loopEnd: 1.926562 },
    ],
  },
}
