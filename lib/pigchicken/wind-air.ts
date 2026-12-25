// Sopro junto com a nota (ItemDef.airVol): the air that sounds with a wind instrument's note, set apart from its tone so
// it has a volume of its own. The synthesized voices make that air as a noise of their own (WIND_AIR in
// lib/pigchicken/synth.ts). In a recording it is inside the sound: splitAir takes it out, once per file as it loads
// (lib/pigchicken/wind-play.ts). Pure numbers, no sound.
import type { VoiceId } from './synth'

/** The air's volume over the original sound (1: as recorded) where nothing else says it: the items' default. */
export const NOTE_AIR = 0.7
/** The voices with air in their notes: only their instruments show the number. */
export const AIR_VOICES: ReadonlySet<VoiceId> = new Set<VoiceId>(['flute', 'nativeFlute', 'horn', 'tubaC', 'tubaEb', 'cimbasso', 'trombone', 'bassTrombone', 'vuvuzela', 'bassoon', 'oboe', 'clarinet', 'harmonica', 'didgeridoo'])

// periods on each side of a sample that its tone is averaged over
const PERIODS = 4

/**
 * Parts a recording of one steady note into its tone (what repeats every period of `hz`) and its air (what does not:
 * the breath, the hiss). tone + air is the recording again, sample by sample. `loopStart`, `loopEnd` (samples): past
 * the loop's end the note goes on from its start, so the loop stays as seamless as it was.
 */
export function splitAir(x: Float32Array, rate: number, hz: number, loopStart: number, loopEnd: number): { tone: Float32Array; air: Float32Array } {
  const n = x.length, period = rate / hz
  const end = Math.min(n, Math.round(loopEnd)), loop = Math.max(1, end - Math.round(loopStart))
  const sum = new Float32Array(n), weight = new Float32Array(n)
  for (let k = -PERIODS; k <= PERIODS; k++) {
    const w = 0.5 + 0.5 * Math.cos((Math.PI * k) / (PERIODS + 1))
    const off = Math.floor(k * period), f = k * period - off
    const first = Math.max(0, -off), plain = Math.max(first, Math.min(end, end - off - 1))
    for (let i = first; i < plain; i++) { const a = x[i + off]; sum[i] += w * (a + (x[i + off + 1] - a) * f); weight[i] += w }
    // (past the loop's end: on from its start)
    for (let i = plain; i < end; i++) {
      let a = i + off, b = a + 1
      while (a >= end) a -= loop
      while (b >= end) b -= loop
      sum[i] += w * (x[a] + (x[b] - x[a]) * f); weight[i] += w
    }
  }
  const tone = new Float32Array(n), air = new Float32Array(n)
  for (let i = 0; i < n; i++) { tone[i] = i < end ? sum[i] / weight[i] : x[i]; air[i] = x[i] - tone[i] }
  return { tone, air }
}
