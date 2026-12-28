// As cordas gravadas: the voices of the Violão (`guitar`, lib/pigchicken/guitar-samples.ts), the Harpejji (`harpejji`,
// lib/pigchicken/harpejji-samples.ts), the Baixo elétrico (`ebass`, lib/pigchicken/bass-samples.ts) and the
// Clavemusicum (`harpsichord`, lib/pigchicken/harpsichord-samples.ts) from their
// recordings, on the notes' bus of PigChicKen's synth (lib/pigchicken/synth.ts). A bank's files are fetched the first time one of its notes is played or its instrument is
// in the hand (preloadStrings); until they are ready (or where they cannot be loaded) playNote plays the synthesized voice.
// A note: the nearest recording, tuned to it, plucked and left to ring as recorded (its natural decay): a note that is
// not held stops after nylonRing (or where the recording ends); a held note (the Nota sustentada no clique) rings while
// Atirar is held and is muted when it is let go (stop). A softer note is a little darker (a low-pass that closes with
// it). A legato note (Ligadura) comes in a moment after the recording's pluck, faded in, with no attack (a hammer-on
// or a pull-off). setPitch slides it (the tremolo across the string, the Slide's bottleneck), setVolume and stop like
// the synthesized voices; the note's vibrato (the item's Vibrato natural) sways its tuning.
import { sampleUrl } from '@/lib/music/sample-format'
import { NYLON_NOTES, nylonFile, nylonPick, nylonRing, type NylonNote } from './guitar-samples'
import { BASS_NOTES, bassFile } from './bass-samples'
import { TAP_NOTES, tapFile } from './harpejji-samples'
import { HARPSICHORD_NOTES, harpsichordFile } from './harpsichord-samples'
import { HELD_VOLUME_MAX, noteBus, type Held, type Vibrato, type VoiceId } from './synth'
import { LEGATO_FADE } from './sustain-note'

// each voice's recordings and their level on the bus
type StringBank = { notes: readonly NylonNote[]; file: (n: NylonNote) => string; level: number }
const BASS: StringBank = { notes: BASS_NOTES, file: bassFile, level: 1.1 }
const BANKS: Partial<Record<VoiceId, StringBank>> = {
  guitar: { notes: NYLON_NOTES, file: nylonFile, level: 0.7 },
  harpejji: { notes: TAP_NOTES, file: tapFile, level: 1.1 },
  ebass: BASS, ebassSlap: BASS, ebassPop: BASS, ebassMute: BASS,
  harpsichord: { notes: HARPSICHORD_NOTES, file: harpsichordFile, level: 0.8 },
}
// how long a note takes to be muted, and how far into the recording a tied note comes in (past the pluck)
const MUTE = 0.08, TIED_AT = 0.12
// Slap e pop, over the same recordings: the string hitting the frets (a snap of noise round `snap` Hz, `loud`, `for` s
// long), a brighter note (`bright` dB over 1.4 kHz) that falls fast to `left` of its loudness; the pop with less of the bottom.
// The palm mute: the same with no snap but the palm's dull tap, a dark note (`bright` under 0) gone at once
type Snap = { snap: number; loud: number; for: number; bright: number; left: number; low: number }
const SNAPS: Partial<Record<VoiceId, Snap>> = {
  ebassSlap: { snap: 1900, loud: 0.5, for: 0.03, bright: 9, left: 0.4, low: 20 },
  ebassPop: { snap: 3400, loud: 0.6, for: 0.018, bright: 11, left: 0.3, low: 130 },
  ebassMute: { snap: 320, loud: 0.35, for: 0.02, bright: -16, left: 0.03, low: 20 },
}
// n: the snap's noise (none on a tied note)
function snapOn(a: AudioContext, n: AudioBufferSourceNode | null, s: Snap, from: AudioNode, to: AudioNode, t: number) {
  const shelf = a.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 1400; shelf.gain.value = s.bright
  const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = s.low
  const body = a.createGain(); body.gain.setValueAtTime(1, t); body.gain.setTargetAtTime(s.left, t + 0.04, 0.1)
  from.connect(shelf); shelf.connect(hp); hp.connect(body); body.connect(to)
  if (!n) return
  const bp = a.createBiquadFilter(), g = a.createGain()
  bp.type = 'bandpass'; bp.frequency.value = s.snap; bp.Q.value = 0.9
  g.gain.setValueAtTime(s.loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + s.for * 2.5)
  n.connect(bp); bp.connect(g); g.connect(to); n.start(t); n.stop(t + s.for * 3)
}
type Loaded = { buffer: AudioBuffer; shift: number }
const buffers = new Map<string, Loaded | 'loading' | 'failed'>()
const asked = new Set<StringBank>()
function load(a: BaseAudioContext, bank: StringBank) {
  if (asked.has(bank)) return
  asked.add(bank)
  for (const n of bank.notes) {
    const file = bank.file(n)
    buffers.set(file, 'loading')
    fetch(sampleUrl(`/samples/${file}.ogg`))
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then(data => a.decodeAudioData(data))
      .then(buffer => { buffers.set(file, { buffer, shift: onsetShift(buffer, n.onset) }) }, () => { buffers.set(file, 'failed') })
  }
}
// how much later than in the prepared file the attack comes in the decoded one (seconds; a decoder's added silence)
function onsetShift(buffer: AudioBuffer, onset: number) {
  const d = buffer.getChannelData(0)
  let peak = 0
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]))
  let at = 0
  while (at < d.length && Math.abs(d[at]) <= peak * 0.05) at++
  return Math.max(0, Math.min(0.2, at / buffer.sampleRate - onset))
}
// a softer pluck is darker: the low-pass for a loudness (0..1)
const cutoff = (vel: number) => 1800 + 16000 * Math.max(0, Math.min(1, vel)) ** 1.5

/** Fetches a voice's recordings now (its instrument in the hand), so its first notes are already recorded ones; nothing
 * for a voice with no recorded strings. */
export function preloadStrings(voice: VoiceId) { const bank = BANKS[voice], b = bank && noteBus(); if (bank && b) load(b.a, bank) }

/**
 * One note of a recorded string voice (null: another voice, no sound now, or its recording is not ready: the
 * synthesized voice plays instead). Like playNote: `at` s from now, `dur` how long it is held, `vel` how loud (0..1), `sustain` (with no `dur`)
 * held until stopped, `fade` a gentle fade-in, `vib` the note's vibrato, `legato` tied to the note before it.
 */
export function playStringSample(voice: VoiceId, midi: number, opts: { at?: number; dur?: number; vel?: number; sustain?: boolean; fade?: number; vib?: Vibrato; legato?: boolean } = {}): Held | null {
  const bank = BANKS[voice], b = bank && noteBus()
  if (!bank || !b) return null
  load(b.a, bank)
  const pick = nylonPick(midi, bank.notes), got = buffers.get(bank.file(pick.note))
  if (!got || typeof got === 'string') return null
  const { a, bus } = b
  const t = a.currentTime + Math.max(0, opts.at ?? 0)
  const vel = Math.max(0.05, Math.min(1, opts.vel ?? 0.8))
  const src = a.createBufferSource(); src.buffer = got.buffer
  src.detune.setValueAtTime(pick.detune, t)
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.4; lp.frequency.value = cutoff(vel)
  const g = a.createGain(), level = a.createGain(), peak = bank.level * (0.3 + 0.7 * vel)
  const fade = opts.legato ? Math.max(LEGATO_FADE, opts.fade ?? 0) : opts.fade ?? 0
  if (fade > 0) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + fade) } else g.gain.setValueAtTime(peak, t)
  const snap = SNAPS[voice]
  src.connect(lp)
  if (snap) snapOn(a, opts.legato ? null : b.noise(), snap, lp, g, t); else lp.connect(g)
  g.connect(level); level.connect(bus)
  const held = !!opts.sustain && opts.dur === undefined
  // (the recording's own length at this pitch: it rings out by itself)
  const offset = opts.legato ? got.shift + TIED_AT : 0
  const natural = t + Math.max(0.05, (got.buffer.duration - offset) / 2 ** (pick.detune / 1200))
  let end = natural
  if (!held) {
    const off = Math.min(natural, t + nylonRing(opts.dur ?? 0.3))
    if (off < natural) { g.gain.setValueAtTime(peak, off); g.gain.setTargetAtTime(0, off, MUTE / 3) }
    end = Math.min(natural, off + MUTE * 2)
  }
  const sources: AudioScheduledSourceNode[] = [src]
  if (opts.vib && opts.vib.depth > 0) {
    const lfo = a.createOscillator(); lfo.frequency.value = Math.max(0.1, Math.min(20, opts.vib.rate))
    const depth = a.createGain(), delay = Math.max(0, opts.vib.delay)
    depth.gain.setValueAtTime(0, t); depth.gain.setValueAtTime(0, t + delay); depth.gain.linearRampToValueAtTime(Math.min(200, opts.vib.depth), t + delay + 0.15)
    lfo.connect(depth); depth.connect(src.detune); sources.push(lfo)
  }
  src.start(t, offset)
  // (a held note's recording ends by itself, however far its pitch was slid)
  sources.forEach(o => { if (o !== src) o.start(t); if (!held || o !== src) o.stop((held ? t + 60 : end) + 0.05) })
  const v = { end, kill: (at: number) => { g.gain.cancelScheduledValues(at); g.gain.setValueAtTime(g.gain.value, at); g.gain.linearRampToValueAtTime(0, at + 0.05); sources.forEach(o => { try { o.stop(at + 0.08) } catch { /* already stopped */ } }) } }
  b.admit(v)
  return {
    setPitch(m: number) {
      const now = a.currentTime, d = (m - pick.note.midi) * 100 - pick.note.cents
      src.detune.cancelScheduledValues(now); src.detune.setValueAtTime(src.detune.value, now); src.detune.linearRampToValueAtTime(d, now + 0.03)
    },
    setVolume(x: number) { level.gain.setTargetAtTime(Math.max(0, Math.min(HELD_VOLUME_MAX, x)), a.currentTime, 0.03) },
    stop(fade = MUTE) {
      const now = a.currentTime, d = Math.max(0.02, fade)
      v.end = now
      g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.setTargetAtTime(0, now, d / 4)
      sources.forEach(o => { try { o.stop(now + d + 0.05) } catch { /* already stopped */ } })
    },
  }
}
