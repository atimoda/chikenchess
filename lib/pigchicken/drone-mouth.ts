// The mouth over a held drone (the Didgeridoo's; lib/pigchicken/didgeridoo.ts says what it is asked for): Web Audio
// nodes put between a drone's sound and its envelope, by the synthesized voice (lib/pigchicken/synth.ts) and by the
// recorded one (lib/pigchicken/wind-play.ts) alike.
//   formant: a narrow peak on one harmonic of the drone, the one the mouth's shape brings out (the overtone heard as
//     a whistle over the drone, the vowels going from u to i as it climbs);
//   sing: her voice in the tube: an oscillator on the sung note that shakes the drone's loudness (the two beating
//     against each other: sum and difference tones, the growl) and is heard a little itself;
//   closed: the breath in of the Respiração circular: the cheeks push the air, the throat is shut: darker.
// Everything glides (MOUTH_GLIDE): the drone never starts again, only its colour moves.
import type { Mouth } from './didgeridoo'

export const MOUTH_GLIDE = 0.06 // s the mouth takes to get to a new shape
const PEAK_DB = 17, PEAK_Q = 9
const SING_DEPTH = 0.5 // how much the voice shakes the drone's loudness (0..1)
const SING_LEVEL = 0.05 // the voice heard itself
const OPEN_HZ = 14000, SHUT_HZ = 520

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12)

export type MouthNodes = { input: AudioNode; output: AudioNode; sources: AudioScheduledSourceNode[]; set: (m: Mouth) => void }

/** The mouth's nodes: connect the drone to `input` and `output` onward; start `sources` with the note's own. */
export function mouthChain(a: BaseAudioContext, t: number): MouthNodes {
  const peak = a.createBiquadFilter(); peak.type = 'peaking'; peak.Q.value = PEAK_Q
  peak.frequency.setValueAtTime(600, t); peak.gain.setValueAtTime(0, t)
  const shut = a.createBiquadFilter(); shut.type = 'lowpass'; shut.Q.value = 0.6; shut.frequency.setValueAtTime(OPEN_HZ, t)
  const shake = a.createGain(); shake.gain.setValueAtTime(1, t)
  const output = a.createGain()
  const voice = a.createOscillator(); voice.type = 'sawtooth'; voice.frequency.setValueAtTime(220, t)
  const body = a.createBiquadFilter(); body.type = 'lowpass'; body.frequency.value = 900; body.Q.value = 0.7
  const depth = a.createGain(); depth.gain.setValueAtTime(0, t)
  const heard = a.createGain(); heard.gain.setValueAtTime(0, t)
  peak.connect(shut); shut.connect(shake); shake.connect(output)
  voice.connect(body); body.connect(depth); depth.connect(shake.gain)
  body.connect(heard); heard.connect(output)
  const tau = MOUTH_GLIDE / 3
  return {
    input: peak, output, sources: [voice],
    set(m: Mouth) {
      const now = a.currentTime
      const on = m.formant > 0 && !m.closed
      if (m.formant > 0) peak.frequency.setTargetAtTime(Math.max(60, Math.min(12000, m.formant)), now, tau)
      peak.gain.setTargetAtTime(on ? PEAK_DB : 0, now, tau)
      shut.frequency.setTargetAtTime(m.closed ? SHUT_HZ : OPEN_HZ, now, tau)
      const sung = m.sing !== null && !m.closed
      if (m.sing !== null) voice.frequency.setTargetAtTime(hz(m.sing), now, tau / 2)
      depth.gain.setTargetAtTime(sung ? SING_DEPTH : 0, now, tau)
      heard.gain.setTargetAtTime(sung ? SING_LEVEL : 0, now, tau)
    },
  }
}
