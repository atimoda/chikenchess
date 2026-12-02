// The Trompa's recorded notes (public/samples/chicken-horn-v1, a horn played ff, from the University of Iowa Musical
// Instrument Samples: see scripts/prepare-horn-recordings.py, which wrote these numbers and the bank's manifest.json).
// Pure choice, no sound: lib/pigchicken/horn-synth.ts loads the files and plays them, with its synthesized horn until
// they are ready.
//   notes: one every minor third from C2 to Eb5; a note plays the nearest recording, tuned by at most a semitone and a
//     half (and by the player's own `cents` off the tempered note, measured on the recording).
//   loop: a held note loops `loopStart` … `loopEnd` (seconds from the file's start, the sustain made seamless there);
//     `HORN_ONSET` is where the file's attack crosses 5% of its peak, found again in the decoded file to move the loop by
//     whatever a decoder added at the start.

export const HORN_BANK = 'chicken-horn-v1'
export const HORN_ONSET = 0.003
export type HornSample = { midi: number; cents: number; loopStart: number; loopEnd: number }
export const HORN_SAMPLES: HornSample[] = [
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
]

/** Every file of the recorded horn, without its extension (what to load). */
export const hornFiles = () => HORN_SAMPLES.map(s => `${HORN_BANK}/horn-${s.midi}`)

/** The recording a note plays (the nearest one; between two, the lower) and how far to tune it, in cents. */
export function hornSampleOf(midi: number): { sample: HornSample; file: string; detune: number } {
  let best = HORN_SAMPLES[0]
  for (const s of HORN_SAMPLES) if (Math.abs(s.midi - midi) < Math.abs(best.midi - midi)) best = s
  return { sample: best, file: `${HORN_BANK}/horn-${best.midi}`, detune: (midi - best.midi) * 100 - best.cents }
}
