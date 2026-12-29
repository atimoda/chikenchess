// The sung samples of the game's own library (public/samples/chicken-voices-v1), a note at a time, for the Jogos
// musicais: an aah, an ooh, a doo-wah and the bass's bom, each recorded at a few pitches. The nearest one is played a
// little faster or slower to reach the note; until its file is ready the synth's choir sings it. Browser only.
import { sampleUrl } from '@/lib/music/sample-format'
import { noteBus, playNote } from './synth'

const MIDI = { a1: 33, a2: 45, a4: 69, c3: 48, c4: 60, d2: 38, d3: 50, e1: 28, f4: 65, g2: 43, g3: 55 } as const
type At = keyof typeof MIDI
const MEN: readonly At[] = ['a2', 'd3', 'g3', 'c4', 'f4', 'a4']
const VOICES = { aah: { file: 'aah-0', at: MEN, gain: 0.55 }, ooh: { file: 'ooh-0', at: MEN, gain: 0.55 }, doo: { file: 'doo-wah-0', at: MEN, gain: 0.6 }, bom: { file: 'bass-bom-0', at: ['e1', 'a1', 'd2', 'g2', 'c3'] as readonly At[], gain: 0.8 } }
export type VocalId = keyof typeof VOICES

const buffers = new Map<string, AudioBuffer | 'loading' | 'failed'>()
function load(a: BaseAudioContext, name: string) {
  if (buffers.has(name)) return
  buffers.set(name, 'loading')
  fetch(sampleUrl(`/samples/chicken-voices-v1/${name}.ogg`))
    .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then(data => a.decodeAudioData(data))
    .then(buffer => { buffers.set(name, buffer) }, () => { buffers.set(name, 'failed') })
}
export function preloadVocals() {
  const b = noteBus()
  if (b) for (const v of Object.values(VOICES)) for (const at of v.at) load(b.a, `${v.file}-${at}`)
}
/** One sung note, `at` seconds from now. */
export function playVocal(voice: VocalId, midi: number, at = 0, vel = 0.7) {
  const bus = noteBus()
  if (!bus) return
  const v = VOICES[voice], near = v.at.reduce((best, k) => Math.abs(MIDI[k] - midi) < Math.abs(MIDI[best] - midi) ? k : best), name = `${v.file}-${near}`, buffer = buffers.get(name)
  if (!buffer || typeof buffer === 'string') { if (!buffer) load(bus.a, name); playNote('hum', midi, { at, dur: 0.6, vel: vel * 0.8 }); return }
  const { a } = bus, t = a.currentTime + Math.max(0, at), rate = 2 ** ((midi - MIDI[near]) / 12), long = buffer.duration / rate
  const src = a.createBufferSource(), g = a.createGain()
  src.buffer = buffer; src.playbackRate.value = rate
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v.gain * vel, t + 0.012)
  bus.admit({ end: t + long, kill: k => { g.gain.cancelScheduledValues(k); g.gain.setTargetAtTime(0, k, 0.02); src.stop(k + 0.12) } })
  src.connect(g); g.connect(bus.bus); src.start(t)
}
