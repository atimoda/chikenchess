// Synth de mão: the numbers of a subtractive synth voice (the Itens panel's group Synth) and the patch the voice
// plays from them. Two sawtooth oscillators a little apart and a square an octave under them go through a drive, a
// resonant low-pass filter (opened by an envelope at the note's start and by an LFO in time with the zone's music)
// and into an echo. Each number is a key of ItemDef, so what her body is doing (lib/pigchicken/stance-dynamics.ts)
// can change any of them while she is in a stance: on this instrument the stances shape the sound, not its loudness.
// Pure maths: no sound (the voice is lib/pigchicken/hand-synth-voice.ts), no combat state.

// the voice that reads these numbers (any instrument whose Som is this one has them)
export const SYNTH_VOICE = 'handSynth'

// in the order the panel lists them
export const SYNTH_KEYS = ['synthCutoff', 'synthReso', 'synthEnv', 'synthLfoDepth', 'synthLfoRate', 'synthDetune', 'synthSub', 'synthDrive', 'synthDelay'] as const
export type SynthKey = (typeof SYNTH_KEYS)[number]
export type SynthNumbers = Record<SynthKey, number>
export const isSynthKey = (k: unknown): k is SynthKey => typeof k === 'string' && (SYNTH_KEYS as readonly string[]).includes(k)

// the Synth de mão's own sound standing still (and what a note with no patch of its own plays)
//   synthCutoff (%): how far over the note the filter lets through, 0 = the note's fundamental, 100 = everything
//   synthReso (%): the filter's resonance at the cutoff
//   synthEnv (%): how far over the cutoff the filter opens at the note's start, closing quickly (the note's snap)
//   synthLfoDepth (%): how far the LFO opens and closes the filter each way (the wah)
//   synthLfoRate (cycles per beat of the zone's music): 4 = sixteenths
//   synthDetune (cents): each of the two oscillators that far from the note, one up, one down
//   synthSub (%): the square an octave under the note
//   synthDrive (%): how hard the oscillators hit the drive
//   synthDelay (%): how much of the note goes into the echo
export const SYNTH_DEFAULT: SynthNumbers = { synthCutoff: 55, synthReso: 25, synthEnv: 30, synthLfoDepth: 0, synthLfoRate: 2, synthDetune: 8, synthSub: 20, synthDrive: 0, synthDelay: 15 }

export const CUTOFF_OCTAVES = 7 // the filter's cutoff at 100%, in octaves over the note
export const CUTOFF_MAX = 16000 // Hz: the cutoff never goes over it
export const CUTOFF_MIN = 60
export const RESO_Q_MIN = 0.7
export const RESO_Q_MAX = 16
export const ENV_OCTAVES = 4 // the envelope's opening at 100%
export const LFO_OCTAVES = 2.5 // the LFO's sway each way at 100%
export const ECHO_BEATS = 0.75 // the echo repeats every dotted eighth of the zone's music
export const ECHO_MIN = 0.08
export const ECHO_MAX = 1.5
export const DRIVE_MAX = 10 // the gain into the drive at 100% (1 at 0%)

// what the voice plays: the numbers in the units of the sound
//   cutoff: octaves over the note; q: the filter's Q; env: octaves the filter opens at the start; lfoHz, lfoCents:
//   the LFO on the filter's cutoff; detune: cents each oscillator sits from the note; sub: the lower square's level
//   (0..1); drive: the gain into the drive (1..DRIVE_MAX); echo: the send to the echo (0..1); echoTime: s between
//   its repeats
export type SynthPatch = { cutoff: number; q: number; env: number; lfoHz: number; lfoCents: number; detune: number; sub: number; drive: number; echo: number; echoTime: number }

const unit = (n: number) => Math.max(0, Math.min(1, (Number.isFinite(n) ? n : 0) / 100))

/** The patch of an instrument's Synth numbers, at the zone's tempo (`spb`: seconds per beat). */
export function synthPatch(d: SynthNumbers, spb: number): SynthPatch {
  const beat = Number.isFinite(spb) && spb > 0 ? spb : 0.5
  const reso = unit(d.synthReso)
  return {
    cutoff: CUTOFF_OCTAVES * unit(d.synthCutoff),
    // (the Q grows faster near the top: the last third of the slider is where the filter sings)
    q: RESO_Q_MIN + (RESO_Q_MAX - RESO_Q_MIN) * reso * reso,
    env: ENV_OCTAVES * unit(d.synthEnv),
    lfoHz: Math.max(0.05, Math.min(40, (Number.isFinite(d.synthLfoRate) ? d.synthLfoRate : 0) / beat)),
    lfoCents: 1200 * LFO_OCTAVES * unit(d.synthLfoDepth),
    detune: Math.max(0, Math.min(100, Number.isFinite(d.synthDetune) ? d.synthDetune : 0)),
    sub: unit(d.synthSub),
    drive: 1 + (DRIVE_MAX - 1) * unit(d.synthDrive),
    echo: unit(d.synthDelay),
    echoTime: Math.max(ECHO_MIN, Math.min(ECHO_MAX, ECHO_BEATS * beat)),
  }
}

// a note with no patch of its own (another browser's, a preview): the default sound at 120 BPM
export const SYNTH_PATCH: SynthPatch = synthPatch(SYNTH_DEFAULT, 0.5)

/** The filter's cutoff (Hz) for a note of `f` Hz, `octaves` over it. */
export const cutoffHz = (f: number, octaves: number) => Math.max(CUTOFF_MIN, Math.min(CUTOFF_MAX, f * 2 ** octaves))

/** The level after the filter that keeps a resonant patch from jumping out (1 with no resonance). */
export const resoLevel = (q: number) => 1 / (1 + Math.max(0, q - RESO_Q_MIN) / 20)

// the drive: tanh(DRIVE_K × in), the oscillators reaching it at DRIVE_IN × the patch's drive
export const DRIVE_K = 3
export const DRIVE_IN = 0.12
/** The level after the drive (1 at drive 1): its peaks kept where they are with no drive, then a little under,
 * since a driven wave is fuller at the same peak. */
export function driveLevel(drive: number) {
  const d = Math.max(1, drive)
  return (Math.tanh(DRIVE_K * DRIVE_IN) / Math.tanh(Math.min(DRIVE_K, DRIVE_K * DRIVE_IN * d))) * d ** -0.12
}

/** How open the filter is, 0 to 1 (the disc round the reticle): the Corte do filtro of the numbers given. */
export const synthOpen = (d: Pick<SynthNumbers, 'synthCutoff'>) => unit(d.synthCutoff)
