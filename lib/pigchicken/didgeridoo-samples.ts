// The Didgeridoo's recorded bank (public/samples/chicken-didgeridoo-v1): the didgeridoo of the Versilian Community
// Sample Library (VCSL, CC0), one tube whose drone is a little over C♯2. Its three long sustains are the three
// layers, the darkest take soft (pp) and the brightest loud (ff), each looped over two seconds (a drone that moves,
// not a frozen wave); the game tunes the drone to the zone's tonic (up to half an octave either way: `reach`).
// Its bark, its falling bark and its short stab are one-shots (`shots`), tuned like the drone.
// scripts/prepare-wind-recordings.py didgeridoo wrote these numbers and the bank's manifest.json. Played by
// lib/pigchicken/wind-play.ts as any recorded wind (lib/pigchicken/wind-samples.ts says which recordings a note
// plays), with the mouth over it (`mouth`: lib/pigchicken/drone-mouth.ts).
//   each: `cents` the tube's own tuning off the tempered note (measured on the recording, put right in the game);
//   `loopStart` … `loopEnd` the seamless sustain a held note loops.
import type { WindBank } from './wind-samples'

/** The note (MIDI) the recorded tube drones on: C♯2. */
export const DIDGERIDOO_TUBE = 37

export const DIDGERIDOO_BANK: WindBank = {
  folder: 'chicken-didgeridoo-v1', prefix: 'didgeridoo', onset: 0.003, reach: 7, mouth: true,
  layers: {
    pp: [
      { midi: 37, cents: 7.3, loopStart: 5.6, loopEnd: 7.585906 },
    ],
    mf: [
      { midi: 37, cents: 13.3, loopStart: 4.65, loopEnd: 6.642688 },
    ],
    ff: [
      { midi: 37, cents: 34.1, loopStart: 6.75, loopEnd: 8.729156 },
    ],
  },
  shots: { bark: { midi: DIDGERIDOO_TUBE }, barkdown: { midi: DIDGERIDOO_TUBE }, short: { midi: DIDGERIDOO_TUBE } },
}
