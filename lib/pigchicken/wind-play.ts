// Sopro gravado em camadas: the recorded wind instruments (lib/pigchicken/wind-samples.ts chooses the recordings), on
// the notes' bus of PigChicKen's synth (lib/pigchicken/synth.ts). A voice with a bank here (WIND_BANKS: the Trompa's
// `horn`, the tubas' `tubaC` and `tubaEb` on the same tuba, the Cimbasso's bass trombone, the Fagote's `bassoon`, the
// Oboé's `oboe`, the Clarinete's `clarinet`, the Harmônica's `harmonica`) plays its recordings; its files are fetched the first time one of its notes is played or the instrument is
// in the hand, and until they are ready (or where they cannot be loaded) playNote plays the voice synthesized.
// A note: the layer (or the two neighbouring layers, crossfaded) for its loudness, each the nearest recording tuned to
// it; a held note (the Nota sustentada no clique) loops the recording's sustain until it is let go. A note softer than
// its softest layer is darker (a low-pass that closes with it), and the low-pass follows setVolume (the stance's
// crescendo on a held note opens it). A legato note (Ligadura) starts inside the sustain, faded in, with no attack.
// The note's vibrato (the item's Vibrato natural) sways the recordings' tuning; setPitch slides it (the slide of the
// Nota sustentada), setVolume and stop like the synthesized voices. A bank with a mouth (the Didgeridoo's) puts it
// between the recordings and the note's envelope (lib/pigchicken/drone-mouth.ts: setMouth). A bank's one-shots
// (playWindShot: the Didgeridoo's bark) play once, tuned to the note asked for.
import { sampleUrl } from '@/lib/music/sample-format'
import { HORN_BANK } from './horn-samples'
import { BASSOON_BANK } from './bassoon-samples'
import { OBOE_BANK } from './oboe-samples'
import { CLARINET_BANK } from './clarinet-samples'
import { TUBA_BANK } from './tuba-samples'
import { BASSTROMBONE_BANK } from './basstrombone-samples'
import { HARMONICA_BANK } from './harmonica-samples'
import { DIDGERIDOO_BANK } from './didgeridoo-samples'
import { windCutoff, windFiles, windPick, windShotFile, type WindBank } from './wind-samples'
import { mouthChain } from './drone-mouth'
import { HELD_VOLUME_MAX, noteBus, type Held, type Vibrato } from './synth'
import { LEGATO_FADE } from './sustain-note'

// the recorded banks, by voice (two voices may share one bank's files: the Tuba em Dó plays the tuba darker, the
// Tuba em Mi♭ as recorded)
const WIND_BANKS: Record<string, WindBank> = { horn: HORN_BANK, tubaC: { ...TUBA_BANK, tone: 0.55 }, tubaEb: TUBA_BANK, cimbasso: BASSTROMBONE_BANK, bassoon: BASSOON_BANK, oboe: OBOE_BANK, clarinet: CLARINET_BANK, harmonica: HARMONICA_BANK, didgeridoo: DIDGERIDOO_BANK }
/** The recorded bank of a voice (null: it is only synthesized). */
export const windBankOf = (voice: string): WindBank | null => WIND_BANKS[voice] ?? null

// the recordings' level on the bus (their sustain is levelled to the same loudness on every note and layer), and how
// long a note that is not held takes to die away once its length is over
const WIND_LEVEL = 0.62, RELEASE = 0.18
export type Loaded = { buffer: AudioBuffer; shift: number }
const buffers = new Map<string, Loaded | 'loading' | 'failed'>()
// (by folder: the voices sharing a bank fetch its files once)
const asked = new Set<string>()
function loadBank(a: BaseAudioContext, bank: WindBank) {
  if (asked.has(bank.folder)) return
  asked.add(bank.folder)
  for (const file of windFiles(bank)) {
    buffers.set(file, 'loading')
    fetch(sampleUrl(`/samples/${file}.ogg`))
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
      .then(data => a.decodeAudioData(data))
      .then(buffer => { buffers.set(file, { buffer, shift: onsetShift(buffer, bank.onset) }) }, () => { buffers.set(file, 'failed') })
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
/** A bank's recordings, for a player outside this file (lib/pigchicken/drone-play.ts): fetches them the first time and
 * returns the decoded file, with how much later its attack comes than in the prepared one (null: not ready). */
export function windBuffer(a: BaseAudioContext, bank: WindBank, file: string): Loaded | null {
  loadBank(a, bank)
  const got = buffers.get(file)
  return got && typeof got !== 'string' ? got : null
}
/** Fetches a voice's recordings now (its instrument in the hand), so its first notes are already recorded ones. */
export function preloadWind(voice: string) {
  const bank = windBankOf(voice), b = noteBus()
  if (bank && b) loadBank(b.a, bank)
}

/**
 * One note of a recorded wind (null: no sound now, or none of its files is ready: the synthesized voice plays
 * instead). Like playNote: `at` s from now, `dur` how long it is held, `vel` how loud (0..1), `sustain` (with no
 * `dur`) held until stopped, `fade` a gentle fade-in, `vib` the note's vibrato, `legato` tied to the note before it.
 */
export function playWindSample(bank: WindBank, midi: number, opts: { at?: number; dur?: number; vel?: number; sustain?: boolean; fade?: number; vib?: Vibrato; legato?: boolean } = {}): Held | null {
  const b = noteBus()
  if (!b) return null
  loadBank(b.a, bank)
  const vel = Math.max(0.05, Math.min(1, opts.vel ?? 0.8))
  const pick = windPick(bank, midi, vel)
  const parts = pick.parts.flatMap(p => { const got = buffers.get(p.file); return got && typeof got !== 'string' ? [{ ...p, got }] : [] })
  if (!parts.length) return null
  // (a layer still loading: the one that is ready plays at full strength)
  if (parts.length < pick.parts.length) parts.forEach(p => { p.gain = 1 })
  const { a, bus } = b
  const t = a.currentTime + Math.max(0, opts.at ?? 0)
  const open = bank.tone ?? 1
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5; lp.frequency.value = windCutoff(pick.tone * open)
  const g = a.createGain(), level = a.createGain(), peak = WIND_LEVEL * (0.35 + 0.65 * vel)
  const fade = Math.max(0.008, opts.legato ? Math.max(LEGATO_FADE, opts.fade ?? 0) : opts.fade ?? 0)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + fade)
  // (the Didgeridoo's mouth, over the recordings)
  const mouth = bank.mouth ? mouthChain(a, t) : null
  if (mouth) { lp.connect(mouth.input); mouth.output.connect(g) } else lp.connect(g)
  g.connect(level); level.connect(bus)
  const held = !!opts.sustain && opts.dur === undefined
  let end = t + 600
  if (!held) {
    const off = t + Math.max(fade + 0.04, opts.dur ?? 0.3)
    g.gain.setValueAtTime(peak, off); g.gain.setTargetAtTime(0, off, RELEASE / 4)
    end = off + RELEASE
  }
  const sources: AudioScheduledSourceNode[] = mouth ? [...mouth.sources] : []
  const srcs = parts.map(p => {
    const s = p.sample, src = a.createBufferSource(); src.buffer = p.got.buffer
    src.loop = true; src.loopStart = s.loopStart + p.got.shift; src.loopEnd = s.loopEnd + p.got.shift
    src.detune.setValueAtTime(p.detune, t)
    const mix = a.createGain(); mix.gain.value = p.gain
    src.connect(mix); mix.connect(lp); sources.push(src)
    return { src, p }
  })
  // the note's own vibrato: the recordings' tuning swaying by its depth (cents), coming in after its delay
  if (opts.vib && opts.vib.depth > 0) {
    const lfo = a.createOscillator(); lfo.frequency.value = Math.max(0.1, Math.min(20, opts.vib.rate))
    const depth = a.createGain(), delay = Math.max(0, opts.vib.delay)
    depth.gain.setValueAtTime(0, t); depth.gain.setValueAtTime(0, t + delay); depth.gain.linearRampToValueAtTime(Math.min(200, opts.vib.depth), t + delay + 0.15)
    lfo.connect(depth); srcs.forEach(({ src }) => depth.connect(src.detune)); sources.push(lfo)
  }
  // a legato note comes in on the sustain (the loop's start), not on the recording's attack
  srcs.forEach(({ src, p }) => src.start(t, opts.legato ? p.sample.loopStart + p.got.shift : 0))
  sources.forEach(o => { if (!srcs.some(x => x.src === o)) o.start(t); if (!held) o.stop(end + 0.05) })
  const v = { end, kill: (at: number) => { g.gain.cancelScheduledValues(at); g.gain.setValueAtTime(g.gain.value, at); g.gain.linearRampToValueAtTime(0, at + 0.05); sources.forEach(o => { try { o.stop(at + 0.08) } catch { /* already stopped */ } }) } }
  b.admit(v)
  return {
    setPitch(m: number) {
      const now = a.currentTime
      for (const { src, p } of srcs) {
        const d = (m - p.sample.midi) * 100 - p.sample.cents
        src.detune.cancelScheduledValues(now); src.detune.setValueAtTime(src.detune.value, now); src.detune.linearRampToValueAtTime(d, now + 0.06)
      }
    },
    setVolume(x: number) {
      const k = Math.max(0, Math.min(HELD_VOLUME_MAX, x)), now = a.currentTime
      level.gain.setTargetAtTime(k, now, 0.03)
      // louder than it started, brighter (up to the layer as recorded); softer, darker
      lp.frequency.setTargetAtTime(windCutoff(Math.min(1, pick.tone * Math.max(0.2, k)) * open), now, 0.05)
    },
    stop(fade = 0.25) {
      const now = a.currentTime, d = Math.max(0.02, fade)
      v.end = now
      g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.setTargetAtTime(0, now, d / 5)
      sources.forEach(o => { try { o.stop(now + d + 0.05) } catch { /* already stopped */ } })
    },
    ...(mouth ? { setMouth: mouth.set } : {}),
  }
}

// the one-shots' level on the bus (each file's peak is the same)
const SHOT_LEVEL = 0.5
/**
 * One of a bank's one-shots (the Didgeridoo's `bark`), played once and tuned to `midi` (null: no sound now, or the
 * file is not ready: the synthesized voice plays instead). `at` s from now, `vel` how loud (0..1).
 */
export function playWindShot(voice: string, key: string, midi: number, opts: { at?: number; vel?: number } = {}): Held | null {
  const bank = windBankOf(voice), shot = bank?.shots?.[key], b = noteBus()
  if (!bank || !shot || !b) return null
  loadBank(b.a, bank)
  const got = buffers.get(windShotFile(bank, key))
  if (!got || typeof got === 'string') return null
  const { a, bus } = b
  const t = a.currentTime + Math.max(0, opts.at ?? 0), vel = Math.max(0.05, Math.min(1, opts.vel ?? 0.8))
  const src = a.createBufferSource(); src.buffer = got.buffer
  src.detune.setValueAtTime((midi - shot.midi) * 100, t)
  const g = a.createGain(); g.gain.setValueAtTime(SHOT_LEVEL * (0.35 + 0.65 * vel), t)
  src.connect(g); g.connect(bus)
  src.start(t)
  const long = got.buffer.duration * 2 ** ((shot.midi - midi) / 12)
  const v = { end: t + long, kill: (at: number) => { g.gain.cancelScheduledValues(at); g.gain.setValueAtTime(g.gain.value, at); g.gain.linearRampToValueAtTime(0, at + 0.05); try { src.stop(at + 0.08) } catch { /* already stopped */ } } }
  b.admit(v)
  return {
    setPitch(m: number) { src.detune.setTargetAtTime((m - shot.midi) * 100, a.currentTime, 0.02) },
    setVolume(x: number) { g.gain.setTargetAtTime(SHOT_LEVEL * (0.35 + 0.65 * vel) * Math.max(0, Math.min(HELD_VOLUME_MAX, x)), a.currentTime, 0.03) },
    stop(fade = 0.25) { const now = a.currentTime, d = Math.max(0.02, fade); v.end = now; g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(g.gain.value, now); g.gain.setTargetAtTime(0, now, d / 5); try { src.stop(now + d + 0.05) } catch { /* already stopped */ } },
  }
}
