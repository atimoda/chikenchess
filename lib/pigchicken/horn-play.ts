// The Trompa's recorded horn (lib/pigchicken/horn-samples.ts), on the notes' bus of PigChicKen's synth
// (lib/pigchicken/synth.ts, voice `horn`). The files are fetched the first time a horn note is played or the Trompa is
// in the hand; until they are ready, or where they cannot be loaded, playNote plays its synthesized horn instead.
// A note: the nearest recording, tuned to it; a held note (the Nota sustentada no clique) loops the recording's sustain
// until it is let go. The recordings are ff: a softer note is quieter and darker (a low-pass that closes with it), the
// way a horn played softly loses its brass. The note's vibrato (the item's Vibrato natural) sways the recording's tuning;
// setPitch slides it (the slide of the Nota sustentada), setVolume and stop like the synthesized voices.
import { sampleUrl } from '@/lib/music/sample-format'
import { HORN_ONSET, hornFiles, hornSampleOf } from './horn-samples'
import { HELD_VOLUME_MAX, noteBus, type Held, type Vibrato } from './synth'

// the recordings' level on the bus (their sustain is levelled to the same loudness on every note), and how long a
// note that is not held takes to die away once its length is over
const HORN_LEVEL = 0.62, RELEASE = 0.18
type Loaded = { buffer: AudioBuffer; shift: number }
const buffers = new Map<string, Loaded | 'loading' | 'failed'>()
let asked = false
function loadHorn(a: BaseAudioContext) {
  if (asked) return
  asked = true
  for (const file of hornFiles()) {
    buffers.set(file, 'loading')
    fetch(sampleUrl(`/samples/${file}.ogg`))
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then(data => a.decodeAudioData(data))
      .then(buffer => { buffers.set(file, { buffer, shift: onsetShift(buffer) }) }, () => { buffers.set(file, 'failed') })
  }
}
// how much later than in the prepared file the attack comes in the decoded one (seconds; a decoder's added silence)
function onsetShift(buffer: AudioBuffer) {
  const d = buffer.getChannelData(0)
  let peak = 0
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]))
  let at = 0
  while (at < d.length && Math.abs(d[at]) <= peak * 0.05) at++
  return Math.max(0, Math.min(0.2, at / buffer.sampleRate - HORN_ONSET))
}
/** Fetches the recorded horn now (the Trompa in the hand), so its first notes are already recorded ones. */
export function preloadHorn() {
  const b = noteBus()
  if (b) loadHorn(b.a)
}

/**
 * One note of the recorded horn (null: no sound now, or its file is not ready: the synthesized horn plays instead).
 * Like playNote: `at` s from now, `dur` how long it is held, `vel` how loud (0..1), `sustain` (with no `dur`) held
 * until stopped, `fade` a gentle fade-in, `vib` the note's vibrato.
 */
export function playHornSample(midi: number, opts: { at?: number; dur?: number; vel?: number; sustain?: boolean; fade?: number; vib?: Vibrato } = {}): Held | null {
  const b = noteBus()
  if (!b) return null
  loadHorn(b.a)
  const pick = hornSampleOf(midi), got = buffers.get(pick.file)
  if (!got || typeof got === 'string') return null
  const { a, bus } = b, s = pick.sample
  const t = a.currentTime + Math.max(0, opts.at ?? 0)
  const vel = Math.max(0.05, Math.min(1, opts.vel ?? 0.8))
  const src = a.createBufferSource(); src.buffer = got.buffer
  src.loop = true; src.loopStart = s.loopStart + got.shift; src.loopEnd = s.loopEnd + got.shift
  src.detune.setValueAtTime(pick.detune, t)
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.value = Math.min(16000, 600 + 11000 * vel * vel)
  const g = a.createGain(), level = a.createGain(), peak = HORN_LEVEL * (0.35 + 0.65 * vel)
  const fade = Math.max(0.008, opts.fade ?? 0)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + fade)
  src.connect(lp); lp.connect(g); g.connect(level); level.connect(bus)
  const held = !!opts.sustain && opts.dur === undefined
  let end = t + 600
  if (!held) {
    const off = t + Math.max(fade + 0.04, opts.dur ?? 0.3)
    g.gain.setValueAtTime(peak, off); g.gain.setTargetAtTime(0, off, RELEASE / 4)
    end = off + RELEASE
  }
  const sources: AudioScheduledSourceNode[] = [src]
  // the note's own vibrato: the recording's tuning swaying by its depth (cents), coming in after its delay
  if (opts.vib && opts.vib.depth > 0) {
    const lfo = a.createOscillator(); lfo.frequency.value = Math.max(0.1, Math.min(20, opts.vib.rate))
    const depth = a.createGain(), delay = Math.max(0, opts.vib.delay)
    depth.gain.setValueAtTime(0, t); depth.gain.setValueAtTime(0, t + delay); depth.gain.linearRampToValueAtTime(Math.min(200, opts.vib.depth), t + delay + 0.15)
    lfo.connect(depth); depth.connect(src.detune); sources.push(lfo)
  }
  sources.forEach(o => { o.start(t); if (!held) o.stop(end + 0.05) })
  const v = { end, kill: (at: number) => { g.gain.cancelScheduledValues(at); g.gain.setValueAtTime(g.gain.value, at); g.gain.linearRampToValueAtTime(0, at + 0.05); sources.forEach(o => { try { o.stop(at + 0.08) } catch { /* already stopped */ } }) } }
  b.admit(v)
  return {
    setPitch(m: number) {
      const now = a.currentTime, d = (m - s.midi) * 100 - s.cents
      src.detune.cancelScheduledValues(now); src.detune.setValueAtTime(src.detune.value, now); src.detune.linearRampToValueAtTime(d, now + 0.06)
    },
    setVolume(x: number) { level.gain.setTargetAtTime(Math.max(0, Math.min(HELD_VOLUME_MAX, x)), a.currentTime, 0.03) },
    stop(fade = 0.25) {
      const now = a.currentTime, d = Math.max(0.02, fade)
      v.end = now
      g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.setTargetAtTime(0, now, d / 5)
      sources.forEach(o => { try { o.stop(now + d + 0.05) } catch { /* already stopped */ } })
    },
  }
}
