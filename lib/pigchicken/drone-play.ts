// Drone gravado: the zones' sustained voices played from recordings (the Baixo Harmônio and Órgão of
// lib/pigchicken/zone-ambience.ts), on the zones' background bus of PigChicKen's synth (lib/pigchicken/synth.ts
// createDrone asks for them, and plays its synthesized Pad until the files are ready or where they cannot load).
// Like the synthesized drone: three voices on the bar's chord, its root, its fifth and its third an octave up, held
// and changing note on the bar. Each voice is the nearest recording of the bank, tuned to its note and looped on its
// seamless sustain (lib/pigchicken/wind-samples.ts: the same banks as the recorded winds, from
// scripts/prepare-wind-recordings.py). A voice whose new note is on the same recording only slides to it (a quick
// change, as the synthesized one); one on another recording starts it (the key pressed again: its own attack) while
// the old one fades. Its voices go through the zone's gate, so the zone's music switch stops them like a record.
import { HARMONIUM_BANK } from './harmonium-samples'
import { ORGAN_BANK } from './organ-samples'
import { ambienceBus } from './synth'
import { windBuffer } from './wind-play'
import { windFile, windSampleOf, type WindBank } from './wind-samples'
import { ambienceDrone, isRecordedDrone, type RecordedDroneTone, type ZoneAmbience } from './zone-ambience'

// oct: octaves above the synthesized drone's register (its root two octaves under the key's): the harmonium starts
// at C3 and sits an octave up; level: the bank's loudness on the bus (its recordings' sustain is levelled to the same
// loudness on every note); cutoff: a gentle low-pass, so it stays behind the notes
export type DroneBank = { bank: WindBank; oct: number; level: number; cutoff: number }
export const DRONE_BANKS: Record<RecordedDroneTone, DroneBank> = {
  harmonium: { bank: HARMONIUM_BANK, oct: 1, level: 0.3, cutoff: 4200 },
  organ: { bank: ORGAN_BANK, oct: 0, level: 0.36, cutoff: 6000 },
}
// how loud each voice is: the root, the fifth, the third
export const DRONE_WEIGHTS = [1, 0.7, 0.5]
// semitones the root may sit past the bank's lowest (or highest) recording before the chord moves an octave
export const DRONE_FOLD = 3
const SLIDE = 0.015, FADE_IN = 0.06, FADE_OUT = 0.08

/**
 * The notes (MIDI) the three voices play for a bar: `root` the chord's root near the key, `fifth` and `third`
 * semitones above it (music.ts droneOf), in the bank's register; the chord moves by octaves to stay within its
 * recordings, and a voice still past them moves on its own.
 */
export function droneNotes(tone: RecordedDroneTone, root: number, fifth: number, third: number): number[] {
  const d = DRONE_BANKS[tone], list = d.bank.layers.mf ?? []
  const lo = list[0].midi - DRONE_FOLD, hi = list[list.length - 1].midi + DRONE_FOLD
  let r = root - 24 + 12 * d.oct
  while (r < lo) r += 12
  while (r > hi) r -= 12
  return [r, r + fifth, r + 12 + third].map(n => { while (n > hi) n -= 12; return n })
}

type Voice = { file: string; src: AudioBufferSourceNode; g: GainNode }

export function createRecordedDrone() {
  let out: { g: GainNode; lp: BiquadFilterNode; tone: RecordedDroneTone } | null = null
  let voices: (Voice | null)[] = []
  const release = (v: Voice, now: number, tau = FADE_OUT / 4) => {
    v.g.gain.cancelScheduledValues(now); v.g.gain.setValueAtTime(v.g.gain.value, now); v.g.gain.setTargetAtTime(0.0001, now, tau)
    try { v.src.stop(now + tau * 10) } catch { /* already stopped */ }
  }
  const silence = (now: number) => {
    if (!out) return
    out.g.gain.cancelScheduledValues(now); out.g.gain.setValueAtTime(out.g.gain.value, now); out.g.gain.setTargetAtTime(0.0001, now, 0.3)
    voices.forEach(v => { if (v) try { v.src.stop(now + 2) } catch { /* already stopped */ } })
    out = null; voices = []
  }
  return {
    /**
     * Plays the bar's chord on `tone`'s recordings (null: the drone fades out). Returns false, and stays silent, while
     * a recording it needs is not ready (they load the first time they are asked for) or there is no sound now.
     */
    set(root: number | null, fifth = 7, third = 4, tone: RecordedDroneTone = 'organ', vol = 1): boolean {
      const b = ambienceBus()
      if (!b) { silence(0); return false }
      const now = b.a.currentTime
      if (root === null || (out && out.tone !== tone)) silence(now)
      if (root === null) return false
      const d = DRONE_BANKS[tone]
      const picks = droneNotes(tone, root, fifth, third).map(n => windSampleOf(d.bank, 'mf', n)!)
      const got = picks.map(p => windBuffer(b.a, d.bank, p.file))
      if (got.some(g => !g)) { silence(now); return false }
      if (!out) {
        const g = b.a.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.setTargetAtTime(d.level * vol, now, 0.8)
        const lp = b.a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = d.cutoff; lp.Q.value = 0.5
        lp.connect(g); g.connect(b.zone)
        out = { g, lp, tone }
      } else out.g.gain.setTargetAtTime(d.level * vol, now, 0.3)
      const o = out
      voices = picks.map((p, i) => {
        const old = voices[i]
        if (old && old.file === p.file) { old.src.detune.setTargetAtTime(p.detune, now, SLIDE); return old }
        if (old) release(old, now)
        const loaded = got[i]!, src = b.a.createBufferSource()
        src.buffer = loaded.buffer; src.loop = true
        src.loopStart = p.sample.loopStart + loaded.shift; src.loopEnd = p.sample.loopEnd + loaded.shift
        src.detune.setValueAtTime(p.detune, now)
        const g = b.a.createGain(); g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(DRONE_WEIGHTS[i], now + FADE_IN)
        src.connect(g); g.connect(o.lp); src.start(now); b.voice(src)
        return { file: p.file, src, g }
      })
      return true
    },
  }
}

/** Fetches the files of a zone's recorded drone, if it has one, now (it plays or is about to), so its bars play them. */
export function preloadDrone(a: ZoneAmbience) {
  const tone = ambienceDrone(a)?.tone
  if (!tone || !isRecordedDrone(tone)) return
  const b = ambienceBus(), d = DRONE_BANKS[tone], first = d.bank.layers.mf?.[0]
  // (the bank's files are fetched together, the first time any of them is asked for)
  if (b && first) windBuffer(b.a, d.bank, windFile(d.bank, 'mf', first.midi))
}
