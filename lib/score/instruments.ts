// The instruments that play a score (lib/score/score.ts): each part names one of these. Two kinds of sound:
//   banks: recordings made for held notes (lib/pigchicken/wind-samples.ts), looped while the key is down, with the
//     instrument's own wind, room and tuning; one after the other when a single bank does not reach every note;
//   voice: any voice of the Pátio's instruments (lib/pigchicken/synth.ts: violin, pedalHarp, flute, grandPiano…).
// Pure data; lib/score/player.ts plays them.
import type { VoiceId } from '../pigchicken/synth'
import type { WindBank } from '../pigchicken/wind-samples'
import { ORGAN_BANK } from '../pigchicken/organ-samples'

// the same stop above the drone's range, in a bank of its own: `python3 scripts/prepare-wind-recordings.py organhigh`
export const ORGAN_HIGH_BANK: WindBank = {
  folder: 'chicken-organ-high-v1', prefix: 'organ', onset: 0.003,
  layers: {
    mf: [
      { midi: 75, cents: -2.9, loopStart: 2.6, loopEnd: 4.073062 },
      { midi: 78, cents: -0.4, loopStart: 2.5, loopEnd: 4.489625 },
      { midi: 81, cents: -0.5, loopStart: 1.75, loopEnd: 3.227469 },
      { midi: 84, cents: -3.5, loopStart: 1.3, loopEnd: 2.785844 },
    ],
  },
}

// level: the sound's loudness; attack, release: seconds; cents: the whole instrument's tuning;
// tremulant: the wind shaken `rate` times a second, by `cents` each way and `db` each way;
// tone: filters over all of it, in order; room: the place it stands in (seconds until its echo dies, how much of it)
export type BankSound = {
  kind: 'banks'; banks: WindBank[]; level: number; attack: number; release: number; cents: number
  tremulant?: { rate: number; cents: number; db: number }
  tone?: { type: BiquadFilterType; hz: number; q: number; db?: number }[]
  room?: { seconds: number; wet: number }
}
export type VoiceSound = { kind: 'voice'; voice: VoiceId; level: number }
export type ScoreInstrument = { sound: BankSound | VoiceSound }

export const SCORE_INSTRUMENTS = {
  // a small pipe organ, its soft stopped flute with the tremulant on
  organ: {
    sound: {
      kind: 'banks', banks: [ORGAN_BANK, ORGAN_HIGH_BANK], level: 0.36, attack: 0.06, release: 0.12, cents: -14,
      tremulant: { rate: 4.3, cents: 6, db: 1.5 },
      // measured against a recording of the piece on such an organ: less of the lowest and of the third harmonic
      tone: [
        { type: 'lowshelf', hz: 180, q: 1, db: -6 }, { type: 'peaking', hz: 490, q: 1.3, db: 4 }, { type: 'peaking', hz: 1700, q: 0.9, db: -12 },
        { type: 'highshelf', hz: 2600, q: 1, db: 4 }, { type: 'highshelf', hz: 6000, q: 1, db: -6 },
      ],
      room: { seconds: 1.7, wet: 0.33 },
    },
  },
  piano: { sound: { kind: 'voice', voice: 'grandPiano', level: 0.7 } },
  harp: { sound: { kind: 'voice', voice: 'pedalHarp', level: 0.7 } },
  violin: { sound: { kind: 'voice', voice: 'violin', level: 0.6 } },
  flute: { sound: { kind: 'voice', voice: 'flute', level: 0.6 } },
  oboe: { sound: { kind: 'voice', voice: 'oboe', level: 0.6 } },
  clarinet: { sound: { kind: 'voice', voice: 'clarinet', level: 0.6 } },
  bassoon: { sound: { kind: 'voice', voice: 'bassoon', level: 0.6 } },
  horn: { sound: { kind: 'voice', voice: 'horn', level: 0.6 } },
} as const satisfies Record<string, ScoreInstrument>
export type ScoreInstrumentId = keyof typeof SCORE_INSTRUMENTS
export const SCORE_INSTRUMENT_IDS = Object.keys(SCORE_INSTRUMENTS) as ScoreInstrumentId[]
export const scoreInstrument = (id: ScoreInstrumentId): ScoreInstrument => SCORE_INSTRUMENTS[id]
