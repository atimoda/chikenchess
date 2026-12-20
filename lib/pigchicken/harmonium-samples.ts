// The Harmônio drone's recorded bank (public/samples/chicken-harmonium-v1): a harmonium recorded at the Euterpea
// Studio of Yale University (donyaquick on Freesound, sound 330410, CC0), a note every minor third from C3 to C6,
// one layer, each looped over a couple of seconds (the bellows' air keeps it moving). The reeds sit a little sharp
// of A 440, which `cents` puts right. scripts/prepare-wind-recordings.py harmonium wrote these numbers and the
// bank's manifest.json. Played under a zone by lib/pigchicken/drone-play.ts (the Baixo Harmônio), not by an
// instrument.
import type { WindBank } from './wind-samples'

export const HARMONIUM_BANK: WindBank = {
  folder: 'chicken-harmonium-v1', prefix: 'harmonium', onset: 0.003,
  layers: {
    mf: [
      { midi: 48, cents: 0.1, loopStart: 2.4, loopEnd: 4.38675 },
      { midi: 51, cents: 5.5, loopStart: 0.65, loopEnd: 2.629688 },
      { midi: 54, cents: 6.4, loopStart: 1.95, loopEnd: 3.4475 },
      { midi: 57, cents: 9.2, loopStart: 2.45, loopEnd: 4.92775 },
      { midi: 60, cents: 5.1, loopStart: 0.6, loopEnd: 2.592844 },
      { midi: 63, cents: 4.0, loopStart: 0.6, loopEnd: 2.097562 },
      { midi: 66, cents: 19.4, loopStart: 0.8, loopEnd: 3.269781 },
      { midi: 69, cents: 10.2, loopStart: 2.4, loopEnd: 4.899375 },
      { midi: 72, cents: 8.0, loopStart: 1.5, loopEnd: 3.998031 },
      { midi: 75, cents: 8.3, loopStart: 1.5, loopEnd: 3.993656 },
      { midi: 78, cents: 2.9, loopStart: 2.5, loopEnd: 4.969594 },
      { midi: 81, cents: 10.0, loopStart: 2.0, loopEnd: 3.969438 },
      { midi: 84, cents: 14.9, loopStart: 1.75, loopEnd: 3.728281 },
    ],
  },
}
