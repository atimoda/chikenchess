// Sopro gravado em camadas: which recordings of a wind instrument's bank a note plays. Pure choice, no sound:
// lib/pigchicken/wind-play.ts loads the files and plays them (the synthesized voice of lib/pigchicken/synth.ts until
// they are ready). Each bank (the Trompa's is lib/pigchicken/horn-samples.ts) is written by
// scripts/prepare-wind-recordings.py, which also writes its manifest.json.
//   layers: the instrument recorded pp, mf and ff (a bank may lack a layer, or a layer some notes). Every recording's
//     sustain is levelled to the same loudness: the layer gives the colour (piano dark and soft, forte bright and
//     brassy), the game's volume the loudness.
//   which layer: the note's final loudness (its `vel`: Volume pela distância × the stance's dynamic) between the
//     loudness each layer stands for (LAYER_AT); between two layers both play, crossfaded (equal power). A layer
//     counts for a note only with a recording within LAYER_REACH semitones of it; with none, the layer with the
//     nearest recording plays alone.
//   tone: under the softest layer that plays, a softer note is also darker (a low-pass that closes with it, as a
//     single-layer bank always did).
//   loop: a held note loops `loopStart` … `loopEnd` (seconds from the file's start, the sustain made seamless there);
//     the bank's `onset` is where the file's attack crosses 5% of its peak, found again in the decoded file to move the
//     loop by whatever a decoder added at the start.

export const WIND_LAYERS = ['pp', 'mf', 'ff'] as const
export type WindLayer = (typeof WIND_LAYERS)[number]
export type WindSample = { midi: number; cents: number; loopStart: number; loopEnd: number }
// folder: the bank's folder under public/samples; prefix: its files' (`<prefix>-<layer>-<midi>`); tone: how open its
// low-pass is at most (1, or missing: the recordings as they are; less: darker, a voice playing a bank of another
// one's colour, the Tuba Iberian's); reach: semitones a recording may be tuned before its layer gives way (LAYER_REACH
// when missing; a bank of one note, the Didgeridoo's, tunes it half an octave); mouth: its held notes have a mouth
// over them (lib/pigchicken/drone-mouth.ts); shots: recordings played once, never looped (`<prefix>-<key>`), each
// with the note it was played on; glide: a held note bent far (the Trombone de vara's slide, up to a tritone) changes
// to the nearer recording on the way, crossfaded, instead of bending one recording that far (lib/pigchicken/wind-play.ts);
// mute: its notes go through a plunger mute that can close over the bell (Held.setMute)
export type WindShot = { midi: number }
export type WindBank = { folder: string; prefix: string; onset: number; layers: Partial<Record<WindLayer, WindSample[]>>; tone?: number; reach?: number; mouth?: boolean; shots?: Record<string, WindShot>; glide?: boolean; mute?: boolean }

// the note loudness (vel, 0..1) each layer stands for: a Forte with the aim far (0.75) is ff, standing still (mp) mf,
// brooding (ppp) pp
export const LAYER_AT: Record<WindLayer, number> = { pp: 0.2, mf: 0.45, ff: 0.75 }
// semitones a recording may be tuned for a note before its layer gives way to one with a nearer recording
export const LAYER_REACH = 2
// a crossfade weaker than this leaves only the other layer playing (one sound less)
const LAYER_MIN = 0.05

/** The file of one recording (no extension), under public/samples. */
export const windFile = (bank: WindBank, layer: WindLayer, midi: number) => `${bank.folder}/${bank.prefix}-${layer}-${midi}`
/** The file of one of a bank's one-shots (no extension), under public/samples. */
export const windShotFile = (bank: WindBank, key: string) => `${bank.folder}/${bank.prefix}-${key}`
/** Every file of a bank (what to load). */
export const windFiles = (bank: WindBank) => [...WIND_LAYERS.flatMap(l => (bank.layers[l] ?? []).map(s => windFile(bank, l, s.midi))), ...Object.keys(bank.shots ?? {}).map(k => windShotFile(bank, k))]

export type WindPart = { layer: WindLayer; sample: WindSample; file: string; detune: number; gain: number }

/** A layer's recording for a note (the nearest; between two, the lower) and how far to tune it, in cents. */
export function windSampleOf(bank: WindBank, layer: WindLayer, midi: number): Omit<WindPart, 'gain'> | null {
  const list = bank.layers[layer]
  if (!list?.length) return null
  let best = list[0]
  for (const s of list) if (Math.abs(s.midi - midi) < Math.abs(best.midi - midi)) best = s
  return { layer, sample: best, file: windFile(bank, layer, best.midi), detune: (midi - best.midi) * 100 - best.cents }
}

/**
 * What a note plays: one or two recordings (gains adding to equal power) and `tone`, how open the low-pass is
 * (1: the layer as recorded; less: a note softer than its softest layer, darker).
 */
export function windPick(bank: WindBank, midi: number, vel: number): { parts: WindPart[]; tone: number } {
  const v = Number.isFinite(vel) ? Math.max(0, Math.min(1, vel)) : 0.8
  const all = WIND_LAYERS.map(l => windSampleOf(bank, l, midi)).filter((p): p is Omit<WindPart, 'gain'> => !!p)
  if (!all.length) return { parts: [], tone: 1 }
  const reach = bank.reach ?? LAYER_REACH
  let usable = all.filter(p => Math.abs(midi - p.sample.midi) <= reach)
  if (!usable.length) {
    const near = Math.min(...all.map(p => Math.abs(midi - p.sample.midi)))
    usable = [all.filter(p => Math.abs(midi - p.sample.midi) === near).pop()!]
  }
  const at = (p: { layer: WindLayer }) => LAYER_AT[p.layer]
  const tone = Math.min(1, v / at(usable[0]))
  if (v <= at(usable[0])) return { parts: [{ ...usable[0], gain: 1 }], tone }
  const top = usable[usable.length - 1]
  if (v >= at(top)) return { parts: [{ ...top, gain: 1 }], tone }
  const k = usable.findIndex(p => at(p) > v), lo = usable[k - 1], hi = usable[k]
  const t = (v - at(lo)) / (at(hi) - at(lo))
  if (t < LAYER_MIN) return { parts: [{ ...lo, gain: 1 }], tone }
  if (t > 1 - LAYER_MIN) return { parts: [{ ...hi, gain: 1 }], tone }
  return { parts: [{ ...lo, gain: Math.cos(t * Math.PI / 2) }, { ...hi, gain: Math.sin(t * Math.PI / 2) }], tone }
}

/** The low-pass for a tone (Hz): 11.6 kHz open, closing to 600 Hz. */
export const windCutoff = (tone: number) => Math.min(16000, 600 + 11000 * Math.max(0, Math.min(1, tone)) ** 2)
