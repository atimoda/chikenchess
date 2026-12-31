// PigChicKen's light synth for the instruments, the enemies' answers and the ambience (percussion and drone).
// Plain Web Audio oscillators, filters and envelopes, with a cap on simultaneous voices so phones keep up.
import { audio } from './sfx'
import { midiHz } from './music'
import { isRecordedDrone, type BassTone, type DroneTone, type SynthDroneTone } from './zone-ambience'
import { createRecordedDrone } from './drone-play'
import { RECORD_STOP, recordStopCurve } from './zone-dynamics'
import { pieceOfMidi } from './drum-kit'
import { playKit } from './drum-synth'
import { playWindSample, playWindShot, windBankOf } from './wind-play'
import { NOTE_AIR } from './wind-air'
import { playStringSample } from './guitar-play'
import { nylonRing } from './guitar-samples'
import { mouthChain } from './drone-mouth'
import type { Mouth } from './didgeridoo'
import { LEGATO_FADE } from './sustain-note'
import { SYNTH_PATCH, type SynthPatch } from './hand-synth'
import { buildHandSynth } from './hand-synth-voice'
import { msg } from '../i18n'

export type VoiceId = 'flute' | 'sax' | 'trumpet' | 'guitar' | 'violin' | 'keys' | 'harp' | 'bells' | 'chip' | 'hum' | 'bird' | 'guzheng' | 'bass' | 'ebass' | 'ebassSlap' | 'ebassPop' | 'ebassMute' | 'pizz'
  | 'hang' | 'handpan' | 'hangSteel' | 'hangSlap' | 'nativeFlute' | 'marimbula' | 'horn' | 'balalaika' | 'tubaC' | 'tubaEb' | 'cimbasso' | 'trombone' | 'bassTrombone' | 'vuvuzela' | 'bassoon' | 'oboe' | 'clarinet' | 'harmonica' | 'didgeridoo' | 'didgeToot' | 'didgeBark' | 'harpejji' | 'handSynth' | 'pedalHarp' | 'harpHarmonic' | 'kit' | 'grandPiano' | 'harpsichord'
export const VOICE_LABELS: Record<VoiceId, string> = {
  flute: msg('Flauta'), sax: msg('Sax'), trumpet: msg('Trompete'), guitar: msg('Violão'), violin: msg('Violino'), keys: msg('Teclado'), harp: msg('Harpa de Lira'), bells: msg('Sinos'), chip: msg('Chip (alien)'), hum: msg('Coro (zumbi)'), bird: msg('Passarinho'), guzheng: msg('Guzheng'), bass: msg('Baixo'), ebass: msg('Baixo elétrico'), ebassSlap: msg('Slap de baixo'), ebassPop: msg('Pop de baixo'), ebassMute: msg('Baixo abafado'), pizz: msg('Violino pizzicato'),
  hang: msg('Hang clássico'), handpan: msg('Handpan nitretado'), hangSteel: msg('Handpan inox'), hangSlap: msg('Hang (batida entre notas)'), nativeFlute: msg('Flauta nativa'), marimbula: msg('Marimbula (madeira)'), horn: msg('Trompa'), balalaika: msg('Balalaika'),
  tubaC: msg('Tuba em Dó'), tubaEb: msg('Tuba em Mi♭'), cimbasso: msg('Cimbasso'), trombone: msg('Trombone'), bassTrombone: msg('Trombone baixo'), vuvuzela: msg('Vuvuzela'), bassoon: msg('Fagote'), oboe: msg('Oboé'), clarinet: msg('Clarinete'), harmonica: msg('Harmônica'), harpejji: msg('Harpejji'),
  didgeridoo: msg('Didgeridoo'), didgeToot: msg('Didgeridoo (toot)'), didgeBark: msg('Didgeridoo (latido)'), handSynth: msg('Synth'),
  pedalHarp: msg('Harpa'), harpHarmonic: msg('Harpa (harmônico)'), kit: msg('Bateria acústica'), grandPiano: msg('Piano de cauda'), harpsichord: msg('Cravo'),
}
// the hangdrum's kinds of sound (its "Tipo de som"): each one a voice below
export const HANG_VOICES: VoiceId[] = ['hang', 'handpan', 'hangSteel']
export const isHangVoice = (v: VoiceId) => v === 'hang' || v === 'handpan' || v === 'hangSteel' || v === 'hangSlap'

// (24 since the Harpa: its strings ring for seconds, and a sweep over them is many notes at once)
const MAX_VOICES = 24
let bus: GainNode | null = null, amb: GainNode | null = null, comp: DynamicsCompressorNode | null = null
let noteVol = 0.7, ambVol = 0.35
let zoneLp: BiquadFilterNode | null = null, zoneGate: GainNode | null = null
// the voices of the zones' background still sounding or about to (what a record stop slows down)
type ZoneVoice = AudioScheduledSourceNode & { detune: AudioParam }
const zoneVoices = new Set<ZoneVoice>()
function zoneVoice(v: ZoneVoice) { if (preview) return; zoneVoices.add(v); v.addEventListener('ended', () => zoneVoices.delete(v)) }
type Live = { end: number; kill: (t: number) => void }
const gameVoices: Live[] = []

// Only nodes created synchronously by a preview tick go through its faders. They still follow
// the main mixer, but stopping the preview also silences scheduled hits and long releases.
type PreviewOutput = { external: boolean; notes: GainNode; backing: GainNode; live: Live[] }
let preview: PreviewOutput | null = null
export function createPreviewOutput(to?: AudioNode) {
  const a = ctx()
  if (!a || !bus || !amb) return null
  const out: PreviewOutput = { external: !!to, notes: a.createGain(), backing: a.createGain(), live: [] }
  out.notes.connect(to ?? bus)
  out.backing.connect(to ?? amb)
  return {
    clock: a,
    schedule(play: () => void) {
      const previous = preview
      preview = out
      try { play() } finally { preview = previous }
    },
    stop() {
      for (const node of [out.notes, out.backing]) {
        node.gain.setValueAtTime(1, a.currentTime)
        node.gain.linearRampToValueAtTime(0, a.currentTime + 0.02)
      }
    },
  }
}

function ctx() {
  const a = audio()
  if (!a) return null
  if (!bus) {
    comp = a.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(a.destination)
    bus = a.createGain(); bus.gain.value = noteVol; bus.connect(comp)
    amb = a.createGain(); amb.gain.value = ambVol; amb.connect(comp)
    // the zones' own background (beat, bass, drone) goes through a filter and a gate of its own into the ambience,
    // so the zone's music switch can stop it at once (stopZoneAmbience)
    zoneLp = a.createBiquadFilter(); zoneLp.type = 'lowpass'; zoneLp.frequency.value = 20000; zoneLp.Q.value = 0.7
    zoneGate = a.createGain(); zoneGate.gain.value = 1; zoneLp.connect(zoneGate); zoneGate.connect(amb)
  }
  return a
}

export function setMusicVolumes(notes: number, ambience: number) {
  noteVol = notes; ambVol = ambience
  if (bus) bus.gain.value = notes
  if (amb) amb.gain.value = ambience
}
export const audioTime = () => ctx()?.currentTime ?? 0
/** The notes' bus, for the voices written outside this file (lib/pigchicken/drum-synth.ts); null: no sound now. */
export function noteBus() {
  const a = ctx()
  return a && bus && noteVol > 0 ? { a, bus: preview?.notes ?? bus, noise: () => noise(a), admit: (v: Live) => admit(a, v) } : null
}

/** The ambience's bus, for the voices written outside this file (lib/pigchicken/kit-player.ts); null: no sound now. */
export function ambienceBus() {
  const a = ctx()
  return a && amb && zoneLp && ambVol > 0 ? { a, amb: preview?.backing ?? amb, zone: preview?.backing ?? zoneLp, voice: zoneVoice } : null
}

// the zone's music switched off: everything of the zones' background that sounds or is scheduled stops now, like a
// record when the turntable is switched off (the speed falls to nothing in RECORD_STOP seconds, the sound darkening
// and fading with it); then the gate opens again for what comes next
export function stopZoneAmbience() {
  const a = ctx()
  if (!a || !zoneLp || !zoneGate) return
  const now = a.currentTime, end = now + RECORD_STOP, curve = recordStopCurve()
  zoneVoices.forEach(v => {
    try { v.detune.cancelScheduledValues(now); v.detune.setValueCurveAtTime(curve, now, RECORD_STOP); v.stop(end + 0.02) } catch { /* already over */ }
  })
  zoneVoices.clear()
  const g = zoneGate.gain, f = zoneLp.frequency
  g.cancelScheduledValues(now); g.setValueAtTime(g.value, now); g.linearRampToValueAtTime(0.0001, end); g.setValueAtTime(1, end + 0.05)
  f.cancelScheduledValues(now); f.setValueAtTime(9000, now); f.exponentialRampToValueAtTime(250, end); f.setValueAtTime(20000, end + 0.05)
}

// keeps the number of voices down: the oldest one fades out fast
function admit(a: AudioContext, v: Live) {
  const live = preview?.live ?? gameVoices
  const now = a.currentTime
  for (let i = live.length - 1; i >= 0; i--) if (live[i].end < now) live.splice(i, 1)
  while (live.length >= MAX_VOICES) { const old = live.shift()!; old.kill(now) }
  live.push(v)
}

function env(a: AudioContext, g: GainNode, t: number, peak: number, attack: number, hold: number, release: number) {
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(peak, t + attack)
  if (hold > 0) g.gain.setValueAtTime(peak, t + attack + hold)
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release)
  return t + attack + hold + release
}
function osc(a: AudioContext, type: OscillatorType, f: number, t: number) { const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); return o }
// A note's vibrato, said outright (the items' "Vibrato natural"): how far the pitch sways each way (cents), how
// many times a second, and how long after the start it begins to come in (it takes 0.15 s more to be whole).
// A note played with one (playNote's opts.vib) uses exactly it on any voice; without one, the voice's own below.
// synth: with it comes the patch of a note of the Synth (lib/pigchicken/hand-synth.ts); without one, SYNTH_PATCH
// air: the volume of the air in a wind's note (the item's Sopro junto com a nota); without one, NOTE_AIR
export type Vibrato = { depth: number; rate: number; delay: number; synth?: SynthPatch; air?: number }
// the voices' own vibrato, for notes that bring none (ambience, songs, previews): silent when the note brings its own
let ownVibrato = true
function vibrato(a: AudioContext, targets: AudioParam[], f: number, depth: number, t: number, delay: number) {
  const lfo = osc(a, 'sine', 5.5, t), g = a.createGain()
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(ownVibrato ? f * depth : 0, t + delay + 0.15)
  lfo.connect(g); targets.forEach(p => g.connect(p))
  return lfo
}
let noiseBuf: AudioBuffer | null = null
function noise(a: AudioContext) {
  if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1 }
  const s = a.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s
}

// ---------- the hangdrum ----------
// A tone field of a hang / handpan is a dent in the steel shell tuned on three modes: the fundamental, its octave and
// the compound fifth (the 12th, 3 × f). The finger's strike is short and soft, so the attack is a quick "ping" (a few
// untuned high modes and a little thump that die in milliseconds); then the octave swells a hair after the
// fundamental (the energy moving between the tuned modes, the instrument's "bloom") and everything rings long, lower
// notes longer. Each mode is a pair of slightly mistuned sines, which gives the slow shimmer of real steel.
// hang: the classic (PANArt, nitrided steel): warm, round, a soft fifth; handpan: a modern nitrided pan, brighter,
// a clearer octave and a little pitch drop at the strike; hangSteel: a stainless pan, the purest and longest ring
type HangShape = { oct: number; fifth: number; ping: number; click: number; ring: number; beat: number; glide: number; attack: number }
const HANG_SHAPES: Record<'hang' | 'handpan' | 'hangSteel', HangShape> = {
  hang: { oct: 0.34, fifth: 0.15, ping: 0.05, click: 0.06, ring: 1, beat: 0.0007, glide: 0.002, attack: 0.004 },
  handpan: { oct: 0.48, fifth: 0.2, ping: 0.09, click: 0.08, ring: 1.25, beat: 0.0009, glide: 0.005, attack: 0.003 },
  hangSteel: { oct: 0.26, fifth: 0.07, ping: 0.035, click: 0.03, ring: 1.7, beat: 0.0013, glide: 0.001, attack: 0.008 },
}
// seconds a hang note takes to die away completely: low notes longer (about 6.5 s at A3), `dur` (the item's Duração
// da nota, 1.5 s by default) stretching or shortening it
function hangRing(f: number, dur: number, ring: number) {
  return Math.max(0.8, Math.min(12, 6.5 * Math.pow(220 / f, 0.35) * ring * Math.max(0.35, Math.min(2.5, dur / 1.5))))
}

// seconds a harp string takes to die away: low strings longer (about 4 s at A3), `dur` (the item's Duração da nota,
// 1.5 s by default) stretching or shortening it
function harpRing(f: number, dur: number) {
  return Math.max(0.6, Math.min(9, 4.2 * Math.pow(220 / f, 0.5) * Math.max(0.35, Math.min(2.5, dur / 1.5))))
}

// seconds a Marimbula's wooden tongue takes to die away: short, wood does not ring (about 0.7 s at A3, a little
// longer low), `dur` (the item's Duração da nota, 0.8 s on the Marimbula) stretching or shortening it
function woodRing(f: number, dur: number) {
  return Math.max(0.15, Math.min(1.6, 0.7 * Math.pow(220 / f, 0.5) * Math.max(0.35, Math.min(2.5, dur / 0.8))))
}

// seconds a piano string takes to die away (with the dampers up): low notes much longer (about 7 s at A3, 14 s at the
// bottom, under 1 s at the top), `dur` (the item's Duração da nota, 1.5 s by default) stretching or shortening it
function pianoRing(f: number, dur: number) {
  return Math.max(0.5, Math.min(14, 7 * Math.pow(220 / f, 0.55) * Math.max(0.35, Math.min(2.5, dur / 1.5))))
}

// seconds a Harpejji's string takes to die away: an electric string rings long (about 6 s at A3, low strings longer),
// `dur` (the item's Duração da nota, 1.5 s on the Harpejji) stretching or shortening it
function tapRing(f: number, dur: number) {
  return Math.max(0.8, Math.min(12, 6 * Math.pow(220 / f, 0.4) * Math.max(0.35, Math.min(2.5, dur / 1.5))))
}

// stop: fades the note out (in `fade` s; 0.25 by default); setVolume: its loudness over the one it started with (1),
// up to HELD_VOLUME_MAX (a note started pianississimo that swells to fortississimo: lib/pigchicken/stance-dynamics.ts)
// setPatch: a note of the Synth glides to another patch while it sounds (her stance changed)
// setVibrato: a held note's own vibrato grows, shrinks or changes speed while it sounds (her stance changed)
export const HELD_VOLUME_MAX = 8
// the breath through a wind voice that sounds with its notes (the flutes' air, a reed's or a mouthpiece's puff), over
// the level each voice was made with: 30% (it came out too loud), before the item's own (Sopro junto com a nota)
const WIND_AIR = 0.3
// setMouth: the mouth over a held drone (the Didgeridoo's voices only: lib/pigchicken/drone-mouth.ts)
// setPitch: `secs` how long the pitch takes to get there (0.06 s when missing; the trombone's fall takes longer)
// setMute: the plunger mute over the bell, 0 open … 1 shut (the trombones' voices only: MUTED_VOICES)
export type Held = { setPitch: (midi: number, secs?: number) => void; setVolume?: (v: number) => void; setMouth?: (m: Mouth) => void; setPatch?: (p: SynthPatch) => void; setVibrato?: (v: Vibrato) => void; setMute?: (m: number) => void; stop: (fade?: number) => void }
// the voices with a plunger mute (the Trombone de vara's Surdina desentupidor)
export const MUTED_VOICES: ReadonlySet<VoiceId> = new Set<VoiceId>(['trombone', 'bassTrombone'])
/** The mute's low-pass for how shut it is (0 open … 1 shut): its cutoff (Hz) and resonance (the “uá” as it opens). */
export const muteFilter = (m: number) => { const k = Math.max(0, Math.min(1, m)); return { hz: 9000 * (650 / 9000) ** k, q: 0.7 + 5 * k } }

// plays one note; `at` is a delay in seconds (to land on the grid), `dur` how long it is held; `fade` (seconds)
// adds a gentle fade-in on top of the voice's own attack, so even plucked voices start without a click; `legato`: the
// note is tied to the one before it (no attack: a recorded wind starts on its sustain, the others fade in LEGATO_FADE)
export function playNote(voice: VoiceId, midi: number, opts: { at?: number; dur?: number; vel?: number; sustain?: boolean; dampAfter?: number; fade?: number; vib?: Vibrato; legato?: boolean } = {}): Held | null {
  // the Bateria: the note's number is the piece's on the General MIDI drum map
  if (voice === 'kit') return playKit(pieceOfMidi(midi), { at: opts.at, vel: opts.vel })
  const a = ctx()
  if (!a || !bus || (noteVol <= 0 && !preview?.external)) return null
  // a recorded wind (the Trompa): its recordings once the files are ready (lib/pigchicken/wind-play.ts); the voice
  // below until then
  const bank = windBankOf(voice)
  if (bank) { const h = playWindSample(bank, midi, opts); if (h) return h }
  // the Violão, the Harpejji, the Baixo elétrico and the Clavemusicum's harpsichord: their recordings, once the files are ready (lib/pigchicken/guitar-play.ts)
  if (voice === 'guitar' || voice === 'harpejji' || voice === 'ebass' || voice === 'ebassSlap' || voice === 'ebassPop' || voice === 'ebassMute' || voice === 'harpsichord') { const h = playStringSample(voice, midi, opts); if (h) return h }
  // the Didgeridoo's bark: its recording, once the files are ready
  if (voice === 'didgeBark') { const h = playWindShot('didgeridoo', 'bark', midi, opts); if (h) return h }
  ownVibrato = !opts.vib
  const breath = WIND_AIR * Math.max(0.01, opts.vib?.air ?? NOTE_AIR)
  const t = a.currentTime + Math.max(0, opts.at ?? 0)
  const vel = Math.max(0.05, Math.min(1, opts.vel ?? 0.8))
  // (a held note with no length of its own lasts until it is stopped: the voices with no sustain of their own hold it)
  const dur = opts.dur ?? (opts.sustain ? 30 : 0.3)
  const f = midiHz(midi)
  const out = a.createGain()
  // a held note's loudness on top of its envelope (setVolume: the aim's distance on the violin's beam)
  const level = a.createGain()
  // (the trombones' plunger mute between the voice and its loudness: setMute)
  const mute = MUTED_VOICES.has(voice) ? a.createBiquadFilter() : null
  if (mute) { mute.type = 'lowpass'; const mf = muteFilter(0); mute.frequency.value = mf.hz; mute.Q.value = mf.q; out.connect(mute); mute.connect(level) } else out.connect(level)
  const fade = Math.max(opts.legato ? LEGATO_FADE : 0, opts.fade ?? 0)
  if (fade > 0) {
    const fg = a.createGain(); fg.gain.setValueAtTime(0, t); fg.gain.linearRampToValueAtTime(1, t + fade)
    level.connect(fg); fg.connect(preview?.notes ?? bus)
  } else level.connect(preview?.notes ?? bus)
  const sources: AudioScheduledSourceNode[] = []
  const freqs: AudioParam[] = [] // pitched params that follow setPitch (each with its ratio)
  const ratios: number[] = []
  const track = (p: AudioParam, r: number) => { freqs.push(p); ratios.push(r) }
  let end = t + dur
  const sustain = !!opts.sustain
  // (a held note given its own fade-in, the Início suave: that is its attack, and with none it starts at full strength)
  const ownAttack = (s: number) => (opts.fade === undefined || opts.legato ? s : Math.min(s, 0.015))
  let setMouth: Held['setMouth']
  let patchTo: ((p: SynthPatch, at: number) => void) | null = null

  switch (voice) {
    case 'flute': {
      const o1 = osc(a, 'sine', f, t), o2 = osc(a, 'triangle', f * 2, t), g2 = a.createGain(); g2.gain.value = 0.12
      o1.connect(out); o2.connect(g2); g2.connect(out); track(o1.frequency, 1); track(o2.frequency, 2)
      const br = noise(a), bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = f * 2; bf.Q.value = 2
      const bg = a.createGain(); env(a, bg, t, 0.06 * breath * vel, 0.02, 0, 0.15); br.connect(bf); bf.connect(bg); bg.connect(out)
      sources.push(o1, o2, br, vibrato(a, [o1.frequency, o2.frequency], f, 0.006, t, 0.12))
      end = env(a, out, t, 0.32 * vel, 0.04, Math.max(0, dur - 0.04), 0.14); break
    }
    case 'nativeFlute': {
      // a wooden drone flute's pipe: a round fundamental with a soft octave and twelfth, the breath through the
      // block all along (louder in the attack's chiff), and the note sliding up from a little under at the start
      const o1 = osc(a, 'sine', f, t), o2 = osc(a, 'sine', f * 2, t), o3 = osc(a, 'sine', f * 3, t)
      const g2 = a.createGain(), g3 = a.createGain(); g2.gain.value = 0.2; g3.gain.value = 0.07
      for (const [o, r] of [[o1, 1], [o2, 2], [o3, 3]] as const) { o.frequency.setValueAtTime(f * r * 0.985, t); o.frequency.exponentialRampToValueAtTime(f * r, t + 0.07) }
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, f * 5); lp.Q.value = 0.5
      o1.connect(lp); o2.connect(g2); g2.connect(lp); o3.connect(g3); g3.connect(lp); lp.connect(out)
      track(o1.frequency, 1); track(o2.frequency, 2); track(o3.frequency, 3)
      const br = noise(a), bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = Math.min(6000, f * 1.6); bf.Q.value = 1.1
      const bg = a.createGain(); bg.gain.setValueAtTime(0.0001, t); bg.gain.exponentialRampToValueAtTime(0.09 * breath * vel, t + 0.03); bg.gain.exponentialRampToValueAtTime(0.03 * breath * vel, t + 0.16)
      br.connect(bf); bf.connect(bg); bg.connect(out)
      sources.push(o1, o2, o3, br, vibrato(a, [o1.frequency, o2.frequency, o3.frequency], f, 0.005, t, 0.3))
      end = env(a, out, t, 0.3 * vel, 0.07, Math.max(0, dur - 0.07), 0.22); break
    }
    // the Marimbula: a wooden tongue struck by the thumb over a box. A dry, short note: the fundamental (a little sharp
    // at the strike, dropping into tune), a soft octave that dies sooner, the tongue's first bending mode (6.27 × f,
    // out of tune with the note) clicking for a moment, the thumb's knock on the wood and the box's air thumping under
    // it. The wood keeps it percussive: low tongues ring a little longer, none for long
    case 'marimbula': {
      const ring = woodRing(f, dur)
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7
      lp.frequency.setValueAtTime(Math.min(12000, f * 6), t); lp.frequency.exponentialRampToValueAtTime(Math.min(9000, f * 2.2), t + 0.08)
      lp.connect(out)
      for (const [r, wave, peak, part] of [[1, 'triangle', 0.55, 1], [2, 'sine', 0.1, 0.35], [6.27, 'sine', 0.09, 0.07]] as const) {
        if (f * r > 16000) continue
        const o = osc(a, wave, f * r * 1.012, t), g = a.createGain()
        o.frequency.exponentialRampToValueAtTime(f * r, t + 0.03)
        env(a, g, t, peak * vel, 0.002, 0, Math.max(0.03, ring * part))
        o.connect(g); g.connect(r < 6 ? lp : out); track(o.frequency, r); sources.push(o)
      }
      const knock = noise(a), bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = Math.min(2400, 700 + f * 1.5); bp.Q.value = 1.2
      const kg = a.createGain(); env(a, kg, t, 0.22 * vel, 0.001, 0, 0.03); knock.connect(bp); bp.connect(kg); kg.connect(out)
      const box = osc(a, 'sine', 150, t); box.frequency.exponentialRampToValueAtTime(96, t + 0.09)
      const bg = a.createGain(); env(a, bg, t, 0.2 * vel, 0.003, 0, 0.16); box.connect(bg); bg.connect(out)
      sources.push(knock, box)
      out.gain.setValueAtTime(0.6, t)
      end = t + 0.002 + ring; break
    }
    // the Trompa, synthesized (until its recorded notes arrive): a horn's round, dark brass. Two saws a hair apart and a
    // triangle under them, darkened (the bell turned back, the hand in it) by a low-pass that opens with the lips' buzz
    // at the attack, more on a loud note; a body around 450 Hz; the note scooping up into tune and a breath at the start
    case 'horn': {
      const bright = 0.4 + 0.6 * vel
      const o1 = osc(a, 'sawtooth', f * 0.97, t), o2 = osc(a, 'sawtooth', f * 1.003 * 0.97, t), o3 = osc(a, 'triangle', f * 0.97, t)
      for (const [o, r] of [[o1, 1], [o2, 1.003], [o3, 1]] as const) { o.frequency.exponentialRampToValueAtTime(f * r, t + 0.06); track(o.frequency, r) }
      const g3 = a.createGain(); g3.gain.value = 0.6
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.9
      lp.frequency.setValueAtTime(f * 1.1, t); lp.frequency.exponentialRampToValueAtTime(Math.min(3200, f * (2.5 + 3 * bright)), t + 0.08); lp.frequency.exponentialRampToValueAtTime(Math.min(2200, f * (1.8 + 2 * bright)), t + 0.35)
      const pk = a.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 450; pk.gain.value = 5; pk.Q.value = 1
      o1.connect(lp); o2.connect(lp); o3.connect(g3); g3.connect(lp); lp.connect(pk); pk.connect(out)
      const br = noise(a), bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = Math.min(5000, f * 2.5); bf.Q.value = 1
      const bg = a.createGain(); env(a, bg, t, 0.04 * breath * vel, 0.02, 0, 0.12); br.connect(bf); bf.connect(bg); bg.connect(out)
      sources.push(o1, o2, o3, br, vibrato(a, [o1.frequency, o2.frequency, o3.frequency], f, 0.003, t, 0.4))
      end = env(a, out, t, 0.08 * vel, 0.05, Math.max(0, dur - 0.05), 0.18); break
    }
    // the woodwinds, synthesized (until their recorded notes arrive). The Fagote: a double reed's buzz low down, a saw
    // and a square a hair apart through the bassoon's two formants (about 500 Hz and 1150 Hz), darker when soft; the
    // reed's little puff at the start
    case 'bassoon': {
      const o1 = osc(a, 'sawtooth', f, t), o2 = osc(a, 'square', f * 1.002, t), g2 = a.createGain(); g2.gain.value = 0.35
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.7; lp.frequency.value = Math.min(4000, 900 + 2200 * vel)
      const f1 = a.createBiquadFilter(); f1.type = 'peaking'; f1.frequency.value = 500; f1.gain.value = 8; f1.Q.value = 1.4
      const f2 = a.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 1150; f2.gain.value = 5; f2.Q.value = 2
      o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(f1); f1.connect(f2); f2.connect(out); track(o1.frequency, 1); track(o2.frequency, 1.002)
      const br = noise(a), bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 1200; bf.Q.value = 1.2
      const bg = a.createGain(); env(a, bg, t, 0.03 * breath * vel, 0.015, 0, 0.08); br.connect(bf); bf.connect(bg); bg.connect(out)
      sources.push(o1, o2, br, vibrato(a, [o1.frequency, o2.frequency], f, 0.003, t, 0.3))
      end = env(a, out, t, 0.11 * vel, 0.035, Math.max(0, dur - 0.035), 0.12); break
    }
    // the Oboé: a bright, nasal double reed, a saw through a strong formant around 1.4 kHz and a narrow one near 3 kHz
    case 'oboe': {
      const o1 = osc(a, 'sawtooth', f, t)
      const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = Math.max(200, f * 0.8); hp.Q.value = 0.5
      const f1 = a.createBiquadFilter(); f1.type = 'peaking'; f1.frequency.value = 1400; f1.gain.value = 10; f1.Q.value = 1.6
      const f2 = a.createBiquadFilter(); f2.type = 'peaking'; f2.frequency.value = 3000; f2.gain.value = 5; f2.Q.value = 3
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, 3500 + 3500 * vel); lp.Q.value = 0.5
      o1.connect(hp); hp.connect(f1); f1.connect(f2); f2.connect(lp); lp.connect(out); track(o1.frequency, 1)
      sources.push(o1, vibrato(a, [o1.frequency], f, 0.006, t, 0.4))
      end = env(a, out, t, 0.08 * vel, 0.03, Math.max(0, dur - 0.03), 0.1); break
    }
    // the Clarinete: a cylinder closed at the reed, so its odd harmonics: a square (and a triangle under it) darkened by
    // a low-pass that opens with the note's strength, the breath around the reed all along, quietly
    case 'clarinet': {
      const o1 = osc(a, 'square', f, t), o2 = osc(a, 'triangle', f, t), g2 = a.createGain(); g2.gain.value = 0.8
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8; lp.frequency.value = Math.min(6000, f * (2 + 5 * vel))
      o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(out); track(o1.frequency, 1); track(o2.frequency, 1)
      const br = noise(a), bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = Math.min(6000, f * 3); bf.Q.value = 1
      const bg = a.createGain(); bg.gain.value = 0.012 * breath * vel; br.connect(bf); bf.connect(bg); bg.connect(out)
      sources.push(o1, o2, br)
      end = env(a, out, t, 0.1 * vel, 0.04, Math.max(0, dur - 0.04), 0.1); break
    }
    // the Harmônica, synthesized (until its recorded notes arrive): a free metal reed, buzzy and bright: a saw and a
    // square through the cupped hands (a low-pass that opens with the note's strength) and the reed plate's nasal body
    // around 1.6 kHz; the reed takes a moment to speak, with a little breath at the start
    case 'harmonica': {
      const o1 = osc(a, 'sawtooth', f, t), o2 = osc(a, 'square', f * 1.001, t), g2 = a.createGain(); g2.gain.value = 0.4
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.9; lp.frequency.value = Math.min(7000, 1400 + 3600 * vel)
      const pk = a.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1600; pk.gain.value = 6; pk.Q.value = 1.3
      o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(pk); pk.connect(out); track(o1.frequency, 1); track(o2.frequency, 1.001)
      const br = noise(a), bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 2500; bf.Q.value = 0.9
      const bg = a.createGain(); env(a, bg, t, 0.02 * breath * vel, 0.03, 0, 0.1); br.connect(bf); bf.connect(bg); bg.connect(out)
      sources.push(o1, o2, br)
      end = env(a, out, t, 0.07 * vel, 0.05, Math.max(0, dur - 0.05), 0.12); break
    }
    // the tubas and the Cimbasso, synthesized (until their recorded notes arrive): low brass. Two saws a hair apart and
    // a sine on the fundamental (the tuba's weight), the note scooping up into tune, a low-pass that opens with the
    // lips' buzz at the attack and settles, and a body: the Tuba em Dó dark and round, the Tuba em Mi♭ a little
    // brighter, the Cimbasso's narrow bore and forward bell bright and edgy (a strong body in the upper mids)
    // the trombones (the reserve of their recordings) on the same lips and tube, brighter: the tenor sings, the bass
    // tears like the Cimbasso
    case 'tubaC': case 'tubaEb': case 'cimbasso': case 'trombone': case 'bassTrombone': {
      const edge = voice === 'cimbasso' || voice === 'bassTrombone' ? 1 : voice === 'trombone' ? 0.8 : voice === 'tubaEb' ? 0.45 : 0.2, bright = edge * (0.5 + 0.5 * vel)
      const o1 = osc(a, 'sawtooth', f * 0.96, t), o2 = osc(a, 'sawtooth', f * 1.002 * 0.96, t), o3 = osc(a, 'sine', f * 0.96, t)
      for (const [o, r] of [[o1, 1], [o2, 1.002], [o3, 1]] as const) { o.frequency.exponentialRampToValueAtTime(f * r, t + 0.07); track(o.frequency, r) }
      const g3 = a.createGain(); g3.gain.value = 1.2 - 0.6 * edge
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8 + edge
      lp.frequency.setValueAtTime(Math.max(120, f * 1.5), t); lp.frequency.exponentialRampToValueAtTime(Math.min(4500, f * (4 + 10 * bright)), t + 0.07); lp.frequency.exponentialRampToValueAtTime(Math.min(3000, f * (3 + 6 * bright)), t + 0.4)
      const pk = a.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 250 + 550 * edge; pk.gain.value = 4 + 3 * edge; pk.Q.value = 1.1
      o1.connect(lp); o2.connect(lp); o3.connect(g3); g3.connect(lp); lp.connect(pk); pk.connect(out)
      const br = noise(a), bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = Math.min(3000, f * 4); bf.Q.value = 0.9
      const bg = a.createGain(); env(a, bg, t, 0.035 * breath * vel, 0.03, 0, 0.14); br.connect(bf); bf.connect(bg); bg.connect(out)
      sources.push(o1, o2, o3, br, vibrato(a, [o1.frequency, o2.frequency, o3.frequency], f, 0.002, t, 0.45))
      end = env(a, out, t, 0.11 * vel, 0.06, Math.max(0, dur - 0.06), 0.2); break
    }
    // the Vuvuzela: a plastic stadium horn of one note. The lips buzz hard into a straight cone: a square and a saw a
    // hair apart (rough, all harmonics), the note scooping up from a little flat as the buzz catches, two nasal
    // bumps in the mids (the cone's resonances), the low end cut and the breath rasping through it all along, with
    // the lips' small wobble
    case 'vuvuzela': {
      const o1 = osc(a, 'square', f * 0.94, t), o2 = osc(a, 'sawtooth', f * 1.004 * 0.94, t), g2 = a.createGain(); g2.gain.value = 0.8
      for (const [o, r] of [[o1, 1], [o2, 1.004]] as const) { o.frequency.exponentialRampToValueAtTime(f * r, t + 0.09); track(o.frequency, r) }
      const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = Math.max(80, f * 0.7); hp.Q.value = 0.7
      const p1 = a.createBiquadFilter(); p1.type = 'peaking'; p1.frequency.value = 1100; p1.gain.value = 9; p1.Q.value = 2
      const p2 = a.createBiquadFilter(); p2.type = 'peaking'; p2.frequency.value = 2600; p2.gain.value = 6; p2.Q.value = 2.5
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 6000; lp.Q.value = 0.5
      o1.connect(hp); o2.connect(g2); g2.connect(hp); hp.connect(p1); p1.connect(p2); p2.connect(lp); lp.connect(out)
      const br = noise(a), bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 1800; bf.Q.value = 0.8
      const bg = a.createGain(); bg.gain.setValueAtTime(0.0001, t); bg.gain.exponentialRampToValueAtTime(0.05 * breath * vel, t + 0.05); bg.gain.exponentialRampToValueAtTime(0.02 * breath * vel, t + 0.3)
      br.connect(bf); bf.connect(bg); bg.connect(out)
      const wob = osc(a, 'sine', 6.5, t), wg = a.createGain(); wg.gain.value = f * 0.004; wob.connect(wg); wg.connect(o1.frequency); wg.connect(o2.frequency)
      sources.push(o1, o2, br, wob)
      end = env(a, out, t, 0.09 * vel, 0.05, Math.max(0, dur - 0.05), 0.12); break
    }
    // the Didgeridoo (the reserve of its recorded drone): the lips buzzing on the tube's lowest resonance, shut for
    // part of each cycle (a wave rich in harmonics), sliding up into the note; the tube's and the throat's own
    // resonances, the breath all along, a slow drift in its colour, and the mouth over it all (setMouth). A held one
    // does not end by itself: the Respiração circular keeps it for as long as Atirar is held
    case 'didgeridoo': {
      const o1 = osc(a, 'sawtooth', f * 0.96, t), o2 = osc(a, 'square', f * 0.96 * 1.003, t), g2 = a.createGain(); g2.gain.value = 0.45
      for (const [o, r] of [[o1, 1], [o2, 1.003]] as const) { o.frequency.exponentialRampToValueAtTime(f * r, t + 0.1); track(o.frequency, r) }
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.6
      lp.frequency.setValueAtTime(Math.min(3000, f * 10), t); lp.frequency.exponentialRampToValueAtTime(Math.min(5200, f * 36), t + 0.12)
      const b1 = a.createBiquadFilter(); b1.type = 'peaking'; b1.frequency.value = 380; b1.gain.value = 7; b1.Q.value = 1.4
      const b2 = a.createBiquadFilter(); b2.type = 'peaking'; b2.frequency.value = 1500; b2.gain.value = 5; b2.Q.value = 1.2
      const mouth = mouthChain(a, t)
      o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(b1); b1.connect(b2); b2.connect(mouth.input); mouth.output.connect(out)
      const br = noise(a), bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 700; bf.Q.value = 0.7
      const bg = a.createGain(); bg.gain.setValueAtTime(0.0001, t); bg.gain.exponentialRampToValueAtTime(0.05 * breath * vel, t + 0.04); bg.gain.exponentialRampToValueAtTime(0.02 * breath * vel, t + 0.3)
      br.connect(bf); bf.connect(bg); bg.connect(out)
      const drift = osc(a, 'sine', 0.6, t), dg = a.createGain(); dg.gain.value = f * 5; drift.connect(dg); dg.connect(lp.frequency)
      sources.push(o1, o2, br, drift, ...mouth.sources)
      setMouth = mouth.set
      if (sustain && opts.dur === undefined) { out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.2 * vel, t + ownAttack(0.06)); end = t + 600 }
      else end = env(a, out, t, 0.2 * vel, 0.06, Math.max(0, dur - 0.06), 0.18)
      break
    }
    // the Didgeridoo blown harder (the toot): the lips jump to the tube's next resonance, a hard, narrow trumpet
    // note with a rough edge, sliding up into it, a puff of breath at its start
    case 'didgeToot': {
      const o1 = osc(a, 'sawtooth', f * 0.9, t), o2 = osc(a, 'square', f * 0.9 * 1.002, t), g2 = a.createGain(); g2.gain.value = 0.3
      for (const [o, r] of [[o1, 1], [o2, 1.002]] as const) { o.frequency.exponentialRampToValueAtTime(f * r, t + 0.04); track(o.frequency, r) }
      const pk = a.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = Math.min(4000, f * 3); pk.gain.value = 8; pk.Q.value = 2
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2
      lp.frequency.setValueAtTime(Math.min(6000, f * 3), t); lp.frequency.exponentialRampToValueAtTime(Math.min(8000, f * 8), t + 0.03)
      o1.connect(pk); o2.connect(g2); g2.connect(pk); pk.connect(lp); lp.connect(out)
      const br = noise(a), bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = Math.min(5000, f * 2); bf.Q.value = 0.9
      const bg = a.createGain(); bg.gain.setValueAtTime(0.0001, t); bg.gain.exponentialRampToValueAtTime(0.07 * breath * vel, t + 0.015); bg.gain.exponentialRampToValueAtTime(0.012 * breath * vel, t + 0.12)
      br.connect(bf); bf.connect(bg); bg.connect(out)
      sources.push(o1, o2, br)
      end = env(a, out, t, 0.14 * vel, 0.02, Math.max(0, dur - 0.02), 0.1); break
    }
    // the Didgeridoo's bark (the reserve of its recorded one): a shout into the tube, her voice over an octave above
    // the note falling fast and shaking a buzz on the tube's note, through the tube's resonances; short
    case 'didgeBark': {
      const o1 = osc(a, 'sawtooth', f * 2.7, t); o1.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.16)
      const o2 = osc(a, 'square', f, t), shake = a.createGain(), sg = a.createGain(); shake.gain.value = 0.6; sg.gain.value = 0.5
      o1.connect(sg); sg.connect(shake.gain); o2.connect(shake)
      const g1 = a.createGain(); g1.gain.value = 0.5
      const b1 = a.createBiquadFilter(); b1.type = 'peaking'; b1.frequency.value = 650; b1.gain.value = 10; b1.Q.value = 1.6
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 0.7
      o1.connect(g1); g1.connect(b1); shake.connect(b1); b1.connect(lp); lp.connect(out)
      track(o2.frequency, 1)
      sources.push(o1, o2)
      end = env(a, out, t, 0.26 * vel, 0.008, 0.05, 0.22); break
    }
    // the Synth de mão (lib/pigchicken/hand-synth-voice.ts): two sawtooths and a lower square through a drive and a
    // resonant filter with its envelope and LFO, and an echo; the patch comes with the note (her stance's)
    case 'handSynth': {
      const hs = buildHandSynth(a, { out, tap: level, dest: preview?.notes ?? bus }, f, t, opts.vib?.synth ?? SYNTH_PATCH)
      hs.pitched.forEach(([p, r]) => track(p, r)); sources.push(...hs.sources); patchTo = hs.setPatch
      end = env(a, out, t, 0.85 * vel, 0.008, Math.max(0, dur - 0.008), 0.14); break
    }
    case 'sax': {
      const o1 = osc(a, 'sawtooth', f, t), o2 = osc(a, 'square', f, t), g2 = a.createGain(); g2.gain.value = 0.25
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 4
      lp.frequency.setValueAtTime(f * 2, t); lp.frequency.exponentialRampToValueAtTime(f * 7, t + 0.04); lp.frequency.exponentialRampToValueAtTime(f * 3.5, t + 0.2)
      o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(out); track(o1.frequency, 1); track(o2.frequency, 1)
      sources.push(o1, o2, vibrato(a, [o1.frequency, o2.frequency], f, 0.008, t, 0.1))
      end = env(a, out, t, 0.16 * vel, 0.025, Math.max(0, dur - 0.03), 0.1); break
    }
    case 'trumpet': {
      const o1 = osc(a, 'sawtooth', f * 0.985, t); o1.frequency.exponentialRampToValueAtTime(f, t + 0.05)
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2
      lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.exponentialRampToValueAtTime(f * 7, t + 0.06); lp.frequency.exponentialRampToValueAtTime(f * 4, t + 0.25)
      o1.connect(lp); lp.connect(out); track(o1.frequency, 1)
      sources.push(o1, vibrato(a, [o1.frequency], f, 0.005, t, 0.2))
      end = env(a, out, t, 0.2 * vel, 0.02, Math.max(0, dur - 0.02), 0.09); break
    }
    case 'guitar': {
      const o1 = osc(a, 'sawtooth', f, t), o2 = osc(a, 'triangle', f * 1.003, t)
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.5
      lp.frequency.setValueAtTime(f * 10, t); lp.frequency.exponentialRampToValueAtTime(f * 1.2, t + 0.9)
      o1.connect(lp); o2.connect(lp); lp.connect(out); track(o1.frequency, 1); track(o2.frequency, 1.003)
      sources.push(o1, o2)
      end = env(a, out, t, 0.22 * vel, 0.003, 0, Math.max(0.6, dur * 3)); break
    }
    // the Balalaika, made from the Violão's voice: a gut string struck by the fingernail over a small triangular box.
    // Each string a hair out of tune of its own (the two strings tuned alike beat a little), a bright saw and a
    // triangle whose low-pass closes fast (the short sustain of a small body), the box's resonance high in the mids
    // and the nail's click at the attack. Shorter than the guitar's note: the tremolo strikes the strings again
    case 'balalaika': {
      const off = 1 + (Math.random() - 0.5) * 0.004
      const o1 = osc(a, 'sawtooth', f * off, t), o2 = osc(a, 'triangle', f * off * 1.004, t)
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2
      lp.frequency.setValueAtTime(Math.min(14000, f * 14), t); lp.frequency.exponentialRampToValueAtTime(Math.min(4000, f * 1.6), t + 0.35)
      const pk = a.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 900; pk.gain.value = 5; pk.Q.value = 1.4
      o1.connect(lp); o2.connect(lp); lp.connect(pk); pk.connect(out); track(o1.frequency, off); track(o2.frequency, off * 1.004)
      const nail = noise(a), bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 1.5
      const ng = a.createGain(); env(a, ng, t, 0.08 * vel, 0.001, 0, 0.018); nail.connect(bp); bp.connect(ng); ng.connect(out)
      sources.push(o1, o2, nail)
      end = env(a, out, t, 0.2 * vel, 0.002, 0, Math.max(0.35, dur * 1.6)); break
    }
    // the Harpejji: an electric string tapped onto a fret, heard clean through its pickup. No pluck: the finger's tap
    // is a short knock of the string on the fret, then the note blooms a hair late and rings for seconds, round and a
    // little glassy (a strong fundamental, two of them a hair apart for the slow shimmer, and soft overtones a stiff
    // string keeps a little sharp, each gone sooner than the one under it). A harder tap is brighter. Held, it rings
    // on like the real one (a note with no length of its own takes the item's 1.5 s as its measure)
    case 'harpejji': {
      const ring = tapRing(f, opts.dur ?? 1.5), bright = 0.4 + 0.6 * vel
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.6
      const open = Math.min(12000, f * (4 + 9 * vel))
      lp.frequency.setValueAtTime(open, t); lp.frequency.exponentialRampToValueAtTime(Math.max(f * 1.6, Math.min(open, f * 3.5)), t + ring * 0.5)
      lp.connect(out)
      const B = 0.00012
      for (const [r, peak, part] of [[1, 0.5, 1], [2, 0.2, 0.6], [3, 0.11, 0.4], [4, 0.05, 0.25], [5, 0.025, 0.16]] as const) {
        if (f * r > 16000) continue
        const fr = f * r * Math.sqrt(1 + B * r * r), k = r === 1 ? 1 : bright ** (r - 1)
        const g = a.createGain()
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak * k * 0.7, t + 0.004); g.gain.exponentialRampToValueAtTime(peak * k, t + 0.03)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03 + ring * part)
        g.connect(lp)
        for (const d of r === 1 ? [0.9994, 1.0006] : [1]) {
          const o = osc(a, r === 1 ? 'triangle' : 'sine', fr * d, t)
          o.connect(g); track(o.frequency, r * Math.sqrt(1 + B * r * r) * d); sources.push(o)
        }
      }
      const tap = noise(a), bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = Math.min(4200, 1200 + f * 2.5); bp.Q.value = 1.1
      const tg = a.createGain(); env(a, tg, t, 0.09 * vel, 0.001, 0, 0.022); tap.connect(bp); bp.connect(tg); tg.connect(out)
      const knock = osc(a, 'sine', f * 5.4, t), kg = a.createGain(); env(a, kg, t, 0.03 * vel, 0.001, 0, 0.03); knock.connect(kg); kg.connect(out)
      sources.push(tap, knock)
      out.gain.setValueAtTime(0.4 * vel, t)
      end = t + 0.03 + ring; break
    }
    case 'violin': {
      const o1 = osc(a, 'sawtooth', f * 1.002, t), o2 = osc(a, 'sawtooth', f * 0.998, t)
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 0.7
      const pk = a.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 1100; pk.gain.value = 6; pk.Q.value = 1.2
      o1.connect(lp); o2.connect(lp); lp.connect(pk); pk.connect(out); track(o1.frequency, 1.002); track(o2.frequency, 0.998)
      sources.push(o1, o2, vibrato(a, [o1.frequency, o2.frequency], f, 0.007, t, 0.25))
      if (sustain) { out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.13 * vel, t + ownAttack(0.09)); end = t + 60 }
      else end = env(a, out, t, 0.13 * vel, 0.08, Math.max(0, dur - 0.08), 0.25)
      break
    }
    // the violin plucked: a bright snap that dies fast, a little body underneath
    case 'pizz': {
      const o1 = osc(a, 'sawtooth', f, t), o2 = osc(a, 'triangle', f, t), g2 = a.createGain(); g2.gain.value = 0.5
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2
      lp.frequency.setValueAtTime(f * 8, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.12)
      o1.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(out); track(o1.frequency, 1); track(o2.frequency, 1)
      sources.push(o1, o2)
      end = env(a, out, t, 0.2 * vel, 0.002, 0, 0.22 + Math.min(0.2, dur)); break
    }
    case 'keys': {
      const c = osc(a, 'sine', f, t), m = osc(a, 'sine', f, t), mg = a.createGain()
      mg.gain.setValueAtTime(f * 1.8, t); mg.gain.exponentialRampToValueAtTime(f * 0.15, t + 0.6)
      m.connect(mg); mg.connect(c.frequency); c.connect(out); track(c.frequency, 1); track(m.frequency, 1)
      const tine = osc(a, 'sine', f * 4, t), tg = a.createGain(); env(a, tg, t, 0.05 * vel, 0.002, 0, 0.12); tine.connect(tg); tg.connect(out)
      sources.push(c, m, tine)
      end = env(a, out, t, 0.26 * vel, 0.004, 0, Math.max(0.8, dur * 3)); break
    }
    case 'harp': {
      const o1 = osc(a, 'triangle', f, t), o2 = osc(a, 'sine', f * 2, t), g2 = a.createGain(); g2.gain.value = 0.2
      o1.connect(out); o2.connect(g2); g2.connect(out); track(o1.frequency, 1); track(o2.frequency, 2)
      sources.push(o1, o2)
      end = env(a, out, t, 0.3 * vel, 0.004, 0, Math.max(0.9, dur * 3)); break
    }
    // the pedal harp: a string plucked with the finger's pad. A round fundamental that rings long (lower strings
    // longer), the overtones bright at the pluck and gone much sooner, and the soft brush of the finger leaving it
    case 'pedalHarp': {
      const ring = harpRing(f, dur)
      for (const [r, peak, part] of [[1, 0.3, 1], [2, 0.12, 0.5], [3, 0.06, 0.3], [4, 0.03, 0.18]] as const) {
        const o = osc(a, r === 1 ? 'triangle' : 'sine', f * r, t), g = a.createGain(); env(a, g, t, peak * vel, 0.004, 0, ring * part)
        o.connect(g); g.connect(out); track(o.frequency, r); sources.push(o)
      }
      const br = noise(a), bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = Math.min(3600, f * 3); bf.Q.value = 0.8
      const bg = a.createGain(); env(a, bg, t, 0.04 * vel, 0.002, 0, 0.04); br.connect(bf); bf.connect(bg); bg.connect(out)
      sources.push(br)
      out.gain.setValueAtTime(1, t)
      end = t + 0.004 + ring; break
    }
    // a harp's harmonic (the string touched in its middle as it is plucked): almost a pure tone, an octave up (the
    // note that comes is already that octave), a softer start and a long, bell-like ring
    case 'harpHarmonic': {
      const ring = harpRing(f / 2, dur)
      for (const [r, peak, part] of [[1, 0.3, 1], [2, 0.035, 0.3]] as const) {
        const o = osc(a, 'sine', f * r, t), g = a.createGain(); env(a, g, t, peak * vel, 0.012, 0, ring * part)
        o.connect(g); g.connect(out); track(o.frequency, r); sources.push(o)
      }
      out.gain.setValueAtTime(1, t)
      end = t + 0.012 + ring; break
    }
    // the grand piano: a hammered string. The fundamental is two strings a hair apart (the slow beating of a unison),
    // the overtones a little sharp (a stiff string's inharmonicity) and shorter, a hard hit opens the tone (more
    // overtones, a brighter filter) and the hammer's felt thumps at the start. The sound has two parts: a quick drop
    // right after the hit, then the long, darkening ring
    // a harpsichord's string plucked by its quill (the partials of the recorded one, until its files are ready)
    case 'harpsichord': {
      const ring = Math.min(6, nylonRing(dur)) * Math.min(1.4, Math.max(0.35, (220 / f) ** 0.4))
      for (const [r, peak] of [[1, 0.16], [2, 0.2], [3, 0.17], [4, 0.12], [5, 0.1], [6, 0.07], [7, 0.05], [9, 0.035]] as const) {
        if (f * r > 14000) continue
        const o = osc(a, 'sine', f * r, t), g = a.createGain()
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak * vel, t + 0.002)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.002 + ring / (1 + 0.18 * (r - 1)))
        o.connect(g); g.connect(out); track(o.frequency, r); sources.push(o)
      }
      const th = noise(a), tf = a.createBiquadFilter(); tf.type = 'highpass'; tf.frequency.value = 2500
      const tg = a.createGain(); env(a, tg, t, 0.1 * vel, 0.001, 0, 0.012); th.connect(tf); tf.connect(tg); tg.connect(out)
      sources.push(th)
      end = t + ring + 0.05
      break
    }
    case 'grandPiano': {
      const ring = pianoRing(f, dur), bright = 0.35 + 0.65 * vel
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.5
      const open = Math.min(18000, f * (3 + 14 * vel))
      lp.frequency.setValueAtTime(open, t); lp.frequency.exponentialRampToValueAtTime(Math.max(f * 1.5, Math.min(open, f * 3)), t + ring * 0.6)
      lp.connect(out)
      const B = 0.00035
      for (const [r, peak, part] of [[1, 0.5, 1], [2, 0.3, 0.7], [3, 0.16, 0.45], [4, 0.09, 0.3], [5, 0.05, 0.2]] as const) {
        if (f * r > 16000) continue
        const fr = f * r * Math.sqrt(1 + B * r * r), k = r === 1 ? 1 : bright ** (r - 1)
        const g = a.createGain()
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak * k, t + 0.003)
        g.gain.exponentialRampToValueAtTime(peak * k * 0.45, t + 0.003 + 0.12 * part + 0.05)
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.003 + ring * part)
        g.connect(lp)
        for (const d of r === 1 ? [0.9995, 1.0005] : [1]) {
          const o = osc(a, r === 1 ? 'triangle' : 'sine', fr * d, t)
          o.connect(g); track(o.frequency, r * Math.sqrt(1 + B * r * r) * d); sources.push(o)
        }
      }
      const th = noise(a), tf = a.createBiquadFilter(); tf.type = 'lowpass'; tf.frequency.value = Math.min(2600, 500 + f * 2)
      const tg = a.createGain(); env(a, tg, t, 0.12 * vel, 0.001, 0, 0.035); th.connect(tf); tf.connect(tg); tg.connect(out)
      sources.push(th)
      out.gain.setValueAtTime(0.42 * vel, t)
      end = t + 0.003 + ring
      // A written key release drops the damper. Free play retains its natural decay.
      if (opts.dampAfter !== undefined && opts.dampAfter < ring) {
        out.gain.setTargetAtTime(0, t + opts.dampAfter, 0.045)
        end = Math.min(end, t + opts.dampAfter + 0.25)
      }
      break
    }
    case 'bells': {
      const c = osc(a, 'sine', f * 2, t), m = osc(a, 'sine', f * 2 * 3.5, t), mg = a.createGain()
      mg.gain.setValueAtTime(f * 3, t); mg.gain.exponentialRampToValueAtTime(f * 0.2, t + 0.5)
      m.connect(mg); mg.connect(c.frequency); c.connect(out); track(c.frequency, 2); track(m.frequency, 7)
      sources.push(c, m)
      end = env(a, out, t, 0.18 * vel, 0.002, 0, Math.max(0.6, dur * 2.5)); break
    }
    case 'chip': {
      const o1 = osc(a, 'square', f, t); o1.frequency.setValueAtTime(f * 1.5, t); o1.frequency.setValueAtTime(f, t + 0.03)
      o1.connect(out); track(o1.frequency, 1); sources.push(o1)
      end = env(a, out, t, 0.09 * vel, 0.004, Math.max(0, dur - 0.05), 0.08); break
    }
    case 'hum': {
      const o1 = osc(a, 'sawtooth', f, t)
      const f1 = a.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = 550; f1.Q.value = 5
      const f2 = a.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = 1000; f2.Q.value = 6
      const g2 = a.createGain(); g2.gain.value = 0.6
      o1.connect(f1); o1.connect(f2); f1.connect(out); f2.connect(g2); g2.connect(out); track(o1.frequency, 1)
      sources.push(o1, vibrato(a, [o1.frequency], f, 0.012, t, 0.05))
      end = env(a, out, t, 0.5 * vel, 0.07, Math.max(0, dur - 0.07), 0.2); break
    }
    case 'guzheng': {
      // a plucked zither: bright attack that slides down into the note, a short shimmer and a long ring
      const o1 = osc(a, 'triangle', f * 1.02, t), o2 = osc(a, 'sawtooth', f, t)
      o1.frequency.exponentialRampToValueAtTime(f, t + 0.05); o2.frequency.setValueAtTime(f * 1.02, t); o2.frequency.exponentialRampToValueAtTime(f, t + 0.05)
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3
      lp.frequency.setValueAtTime(f * 12, t); lp.frequency.exponentialRampToValueAtTime(f * 2, t + 0.5)
      const g2 = a.createGain(); g2.gain.value = 0.35
      o1.connect(out); o2.connect(g2); g2.connect(lp); lp.connect(out); track(o1.frequency, 1); track(o2.frequency, 1)
      sources.push(o1, o2, vibrato(a, [o1.frequency], f, 0.01, t, 0.25))
      end = env(a, out, t, 0.3 * vel, 0.002, 0, Math.max(0.9, dur * 3)); break
    }
    // (the Baixo elétrico's too, until its recordings are ready)
    case 'bass': case 'ebass': case 'ebassSlap': case 'ebassPop': case 'ebassMute': {
      const o1 = osc(a, 'sine', f, t), o2 = osc(a, 'sawtooth', f, t)
      const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2
      lp.frequency.setValueAtTime(f * 6, t); lp.frequency.exponentialRampToValueAtTime(f * 1.5, t + 0.2)
      const g2 = a.createGain(); g2.gain.value = 0.3
      o1.connect(out); o2.connect(g2); g2.connect(lp); lp.connect(out); track(o1.frequency, 1); track(o2.frequency, 1)
      sources.push(o1, o2)
      end = env(a, out, t, 0.45 * vel, 0.006, voice === 'ebassMute' ? 0.03 : Math.max(0, dur - 0.05), 0.12); break
    }
    case 'hang': case 'handpan': case 'hangSteel': {
      const sh = HANG_SHAPES[voice], dec = hangRing(f, dur, sh.ring)
      // a mode: two sines a hair apart (the shimmer), with its own swell and ring
      const mode = (ratio: number, peak: number, swell: number, ring: number) => {
        const g = a.createGain()
        g.gain.setValueAtTime(0.0001, t)
        if (swell > 0) { g.gain.exponentialRampToValueAtTime(peak * 0.45, t + sh.attack); g.gain.exponentialRampToValueAtTime(peak, t + swell) }
        else g.gain.exponentialRampToValueAtTime(peak, t + sh.attack)
        g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(swell, sh.attack) + ring)
        g.connect(out)
        for (const d of [1 - sh.beat, 1 + sh.beat]) {
          const o = osc(a, 'sine', f * ratio * d * (1 + sh.glide), t)
          o.frequency.exponentialRampToValueAtTime(f * ratio * d, t + 0.05)
          o.connect(g); track(o.frequency, ratio * d); sources.push(o)
        }
      }
      mode(1, 0.5, 0, dec)
      mode(2, sh.oct, 0.09, dec * 0.62)
      mode(3, sh.fifth, 0.04, dec * 0.45)
      // the strike: two untuned high modes and the finger's thump
      for (const [r, k] of [[4.27, 1], [6.14, 0.6]] as const) {
        const o = osc(a, 'sine', f * r, t), g = a.createGain(); env(a, g, t, sh.ping * k, 0.002, 0, 0.09)
        o.connect(g); g.connect(out); sources.push(o)
      }
      if (sh.click > 0) {
        const n = noise(a), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(4000, f * 6)
        const g = a.createGain(); env(a, g, t, sh.click, 0.001, 0, 0.02); n.connect(lp); lp.connect(g); g.connect(out); sources.push(n)
      }
      out.gain.setValueAtTime(0.42 * vel, t)
      end = t + dec + 0.1; break
    }
    // a hand between the notes: a dry "tak" of the skin on the steel, the shell's knock, the air inside booming
    // (the Helmholtz resonance of the body, the "Gu") and the nearest note ringing faintly in sympathy (`midi`)
    case 'hangSlap': {
      const tak = noise(a), bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2300; bp.Q.value = 0.9
      const tg = a.createGain(); env(a, tg, t, 0.5 * vel, 0.001, 0, 0.045); tak.connect(bp); bp.connect(tg); tg.connect(out)
      const knock = osc(a, 'sine', 210, t); knock.frequency.exponentialRampToValueAtTime(130, t + 0.06)
      const kg = a.createGain(); env(a, kg, t, 0.32 * vel, 0.002, 0, 0.13); knock.connect(kg); kg.connect(out)
      const gu = osc(a, 'sine', 92, t); gu.frequency.exponentialRampToValueAtTime(86, t + 0.3)
      const gg = a.createGain(); env(a, gg, t, 0.3 * vel, 0.006, 0, 0.42); gu.connect(gg); gg.connect(out)
      sources.push(tak, knock, gu)
      for (const [r, peak, dec] of [[1, 0.07, 0.9], [2, 0.03, 0.5], [2.71, 0.035, 0.12], [4.13, 0.025, 0.08]] as const) {
        const o = osc(a, 'sine', f * r, t), g = a.createGain(); env(a, g, t, peak * vel, 0.003, 0, dec)
        o.connect(g); g.connect(out); track(o.frequency, r); sources.push(o)
      }
      out.gain.setValueAtTime(1.6, t)
      end = t + 0.95; break
    }
    case 'bird': {
      const o1 = osc(a, 'sine', f * 2, t); o1.frequency.exponentialRampToValueAtTime(f * 3, t + 0.05); o1.frequency.exponentialRampToValueAtTime(f * 2, t + 0.1)
      o1.connect(out); track(o1.frequency, 2); sources.push(o1)
      end = env(a, out, t, 0.12 * vel, 0.005, 0, 0.12); break
    }
  }
  // the note's own vibrato: one LFO on every pitched part, each by its own share of the sway
  // (a held note has it even at 0, for setVibrato)
  let setVibrato: Held['setVibrato']
  if (opts.vib && (opts.vib.depth > 0 || sustain) && freqs.length) {
    const swayOf = (depth: number) => 2 ** (Math.min(200, Math.max(0, depth)) / 1200) - 1
    const sway = swayOf(opts.vib.depth), delay = Math.max(0, opts.vib.delay)
    const lfo = osc(a, 'sine', Math.max(0.1, Math.min(20, opts.vib.rate)), t)
    const depths = freqs.map((p, i) => {
      const g = a.createGain()
      g.gain.setValueAtTime(0, t); g.gain.setValueAtTime(0, t + delay); g.gain.linearRampToValueAtTime(f * ratios[i] * sway, t + delay + 0.15)
      lfo.connect(g); g.connect(p)
      return g.gain
    })
    if (sustain) setVibrato = v => {
      const now = a.currentTime
      lfo.frequency.setTargetAtTime(Math.max(0.1, Math.min(20, v.rate)), now, 0.05)
      depths.forEach((g, i) => { g.cancelScheduledValues(now); g.setTargetAtTime(f * ratios[i] * swayOf(v.depth), now, 0.08) })
    }
    sources.push(lfo)
  }
  sources.forEach(s => { s.start(t); if (!sustain) s.stop(end + 0.05) })
  const kill = (at: number) => {
    out.gain.cancelScheduledValues(at); out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), at); out.gain.exponentialRampToValueAtTime(0.0001, at + 0.06)
    sources.forEach(s => { try { s.stop(at + 0.08) } catch { /* already stopped */ } })
  }
  const v: Live = { end, kill }
  admit(a, v)
  return {
    setPitch(m: number, secs = 0.06) {
      const now = a.currentTime, nf = midiHz(m)
      freqs.forEach((p, i) => { p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); p.exponentialRampToValueAtTime(nf * ratios[i], now + Math.max(0.01, secs)) })
    },
    ...(mute ? { setMute: (x: number) => { const mf = muteFilter(x), now = a.currentTime; mute.frequency.setTargetAtTime(mf.hz, now, 0.02); mute.Q.setTargetAtTime(mf.q, now, 0.02) } } : null),
    setVolume(x: number) { level.gain.setTargetAtTime(Math.max(0, Math.min(HELD_VOLUME_MAX, x)), a.currentTime, 0.03) },
    setMouth,
    ...(setVibrato ? { setVibrato } : null),
    ...(patchTo ? { setPatch: (p: SynthPatch) => patchTo!(p, a.currentTime) } : null),
    // (it holds the loudness the envelope has now and fades from there: reading `gain.value` instead gives the last
    // value set by hand on some browsers, a jump that sounds like a second attack)
    stop(fade = 0.25) {
      const now = a.currentTime, d = Math.max(0.02, fade), g = out.gain
      v.end = now
      if (typeof g.cancelAndHoldAtTime === 'function') g.cancelAndHoldAtTime(now)
      else { g.cancelScheduledValues(now); g.setValueAtTime(Math.max(0.0001, g.value), now) }
      g.exponentialRampToValueAtTime(0.0001, now + d)
      sources.forEach(s => { try { s.stop(now + d + 0.05) } catch { /* ok */ } })
    },
  }
}

// ---------- ambience: percussion and drone from the scenery ----------
export type Drum = 'kick' | 'snare' | 'hat' | 'openHat' | 'shaker' | 'jingle' | 'clap' | 'taiko' | 'wood' | 'crash'
// zone: one of a zone's background (it goes through the zones' gate)
export function playDrum(kind: Drum, at = 0, vel = 1, zone = false) {
  const a = ctx()
  if (!a || !amb || ambVol <= 0) return
  const t = a.currentTime + Math.max(0, at)
  const g = a.createGain(); g.connect(kind === 'jingle' ? preview?.notes ?? bus! : preview?.backing ?? (zone && zoneLp ? zoneLp : amb))
  const hit = (filter: BiquadFilterType, fq: number, q: number, peak: number, dec: number, start = 0) => {
    const n = noise(a), bf = a.createBiquadFilter(); bf.type = filter; bf.frequency.value = fq; bf.Q.value = q
    const ng = a.createGain(); env(a, ng, t + start, peak * vel, 0.002, 0, dec); n.connect(bf); bf.connect(ng); ng.connect(g)
    n.start(t + start, Math.random() * 0.5); n.stop(t + start + dec + 0.05)
  }
  g.gain.value = 1
  switch (kind) {
    case 'kick': {
      const o = osc(a, 'sine', 140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12)
      const og = a.createGain(); env(a, og, t, 0.9 * vel, 0.003, 0, 0.32); o.connect(og); og.connect(g); o.start(t); o.stop(t + 0.4); break
    }
    case 'snare': hit('bandpass', 1800, 0.8, 0.5, 0.16); { const o = osc(a, 'triangle', 190, t); const og = a.createGain(); env(a, og, t, 0.3 * vel, 0.002, 0, 0.1); o.connect(og); og.connect(g); o.start(t); o.stop(t + 0.15) } break
    case 'clap': [0, 0.012, 0.024].forEach(s => hit('bandpass', 1300, 1.2, 0.35, 0.08, s)); break
    case 'hat': hit('highpass', 8000, 0.7, 0.22, 0.035); break
    case 'openHat': hit('highpass', 7000, 0.7, 0.18, 0.22); break
    case 'shaker': hit('bandpass', 5500, 1.5, 0.14, 0.07); break
    case 'taiko': {
      // a big temple drum: a deep skin that drops in pitch, with the stick's slap on top
      const o = osc(a, 'sine', 110, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.25)
      const og = a.createGain(); env(a, og, t, 1.0 * vel, 0.004, 0, 0.6); o.connect(og); og.connect(g); o.start(t); o.stop(t + 0.7)
      hit('lowpass', 900, 0.7, 0.35, 0.09); break
    }
    case 'wood': {
      // woodblock: a hollow knock, two short tuned partials
      const o = osc(a, 'sine', 1050, t), o2 = osc(a, 'sine', 1720, t)
      const og = a.createGain(); env(a, og, t, 0.28 * vel, 0.001, 0, 0.07); o.connect(og); o2.connect(og); og.connect(g); o.start(t); o.stop(t + 0.1); o2.start(t); o2.stop(t + 0.1)
      hit('bandpass', 2500, 2, 0.1, 0.02); break
    }
    case 'crash': hit('highpass', 4500, 0.5, 0.22, 1.3); hit('bandpass', 9000, 1, 0.1, 0.8); break
    case 'jingle': [0, 0.018, 0.04, 0.07].forEach((s, i) => hit('bandpass', 6500 + i * 900, 6, 0.16, 0.12, s)); break
  }
}

// one note of a zone's bass line or synth figure (zone-ambience.ts), on the ambience's bus and outside the cap on
// voices (short notes that never pile up). sub: a round sine; pluck: a saw and a square closing fast; square: a
// thin chip voice; saw: a resonant saw that squelches
export function playBass(tone: BassTone, midi: number, at = 0, dur = 0.2, vel = 1) {
  const a = ctx()
  if (!a || !amb || ambVol <= 0) return
  const t = a.currentTime + Math.max(0, at), f = midiHz(midi)
  const g = a.createGain(); g.connect(preview?.backing ?? zoneLp ?? amb)
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.connect(g)
  if (tone === 'keys') {
    // a soft electric piano, a little out of tune like an old one: two sines a hair apart and an octave above
    // them, a quick bell of the tine on the attack, the body fading while it is held and a gentle release
    const tine = osc(a, 'sine', f * 4.02, t), tg = a.createGain()
    tg.gain.setValueAtTime(0.0001, t); tg.gain.exponentialRampToValueAtTime(0.035 * vel, t + 0.004); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.35)
    tine.connect(tg); tg.connect(lp)
    const body = [osc(a, 'sine', f * 0.9985, t), osc(a, 'sine', f * 1.0015, t), osc(a, 'triangle', f * 2, t)]
    const bg = a.createGain(); bg.gain.value = 1; body.forEach(x => x.connect(bg)); bg.connect(lp)
    lp.frequency.setValueAtTime(2600, t); lp.frequency.exponentialRampToValueAtTime(900, t + Math.max(0.3, dur))
    const peak = 0.06 * vel, hold = Math.max(0.05, dur), end = t + 0.012 + hold + 0.45
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.012)
    g.gain.exponentialRampToValueAtTime(peak * 0.45, t + 0.012 + hold); g.gain.exponentialRampToValueAtTime(0.0001, end)
    ;[tine, ...body].forEach(x => { x.start(t); x.stop(end + 0.05); zoneVoice(x) })
    return
  }
  const sweep = (from: number, to: number, time: number) => { lp.frequency.setValueAtTime(from, t); lp.frequency.exponentialRampToValueAtTime(to, t + Math.max(0.03, Math.min(dur, time))) }
  let o: OscillatorNode[], peak: number
  switch (tone) {
    case 'sub': o = [osc(a, 'sine', f, t), osc(a, 'triangle', f, t)]; lp.frequency.value = 520; peak = 0.4; break
    case 'pluck': o = [osc(a, 'sawtooth', f, t), osc(a, 'square', f * 1.004, t)]; lp.Q.value = 4; sweep(1800, 240, 0.25); peak = 0.18; break
    case 'square': o = [osc(a, 'square', f, t)]; lp.frequency.value = 2400; peak = 0.1; break
    case 'saw': o = [osc(a, 'sawtooth', f, t)]; lp.Q.value = 9; sweep(2600, 300, 0.18); peak = 0.15; break
  }
  const end = env(a, g, t, peak * vel, 0.006, Math.max(0, dur - 0.06), 0.08)
  o.forEach(x => { x.connect(lp); x.start(t); x.stop(end + 0.05); zoneVoice(x) })
}

// the drone: soft voices on the chord's root, fifth and third, sustained and changing note with the chord.
// Timbres: saw (two soft saws: the classic), dark (sines, closed and deep), pad (an octave up, open and airy); the
// recorded ones (harmonium, organ) play lib/pigchicken/drone-play.ts, and the pad until their files are ready
const DRONES: Record<SynthDroneTone, { waves: OscillatorType[]; up: number; cutoff: number; sweep: number; gain: number }> = {
  saw: { waves: ['sawtooth', 'sawtooth', 'sawtooth', 'triangle'], up: 1, cutoff: 420, sweep: 160, gain: 0.09 },
  dark: { waves: ['sine', 'triangle', 'sine', 'sine'], up: 1, cutoff: 260, sweep: 60, gain: 0.16 },
  pad: { waves: ['triangle', 'sawtooth', 'triangle', 'triangle'], up: 2, cutoff: 1100, sweep: 400, gain: 0.06 },
}
export function createDrone() {
  let nodes: { o: OscillatorNode[]; g: GainNode; lp: BiquadFilterNode; tone: SynthDroneTone } | null = null
  const recorded = createRecordedDrone()
  return {
    // root: MIDI (played two octaves down); fifth: semitones above it; third: semitones above it, sounded an octave
    // higher (major 4 or minor 3: the chord's type); tone: its timbre; vol: 0..1
    set(root: number | null, fifth = 7, third = 4, drone: DroneTone = 'saw', vol = 1) {
      // a recorded timbre: its recordings play, and the synthesized voices fade out (the pad holds the chord
      // while they load)
      const rec = isRecordedDrone(drone) && recorded.set(root, fifth, third, drone, vol)
      if (!isRecordedDrone(drone)) recorded.set(null)
      if (rec) root = null
      const tone: SynthDroneTone = isRecordedDrone(drone) ? 'pad' : drone
      const a = ctx()
      if (!a || !amb) return
      const now = a.currentTime
      // silence, or another timbre: this one fades out
      if (nodes && (root === null || nodes.tone !== tone)) { const n = nodes; n.g.gain.setTargetAtTime(0.0001, now, 0.3); n.o.forEach(o => o.stop(now + 2)); nodes = null }
      if (root === null) return
      const d = DRONES[tone]
      const r = midiHz(root - 24) * d.up, f5 = Math.pow(2, fifth / 12), f3 = Math.pow(2, (12 + third) / 12)
      if (!nodes) {
        const g = a.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.setTargetAtTime(d.gain * vol, now, 0.8)
        const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = d.cutoff; lp.Q.value = 0.8
        const lfo = osc(a, 'sine', 0.13, now), lg = a.createGain(); lg.gain.value = d.sweep; lfo.connect(lg); lg.connect(lp.frequency)
        const o = [osc(a, d.waves[0], r, now), osc(a, d.waves[1], r * 1.004, now), osc(a, d.waves[2], r * f5, now), osc(a, d.waves[3], r * f3, now), lfo]
        o.slice(0, 4).forEach(x => x.connect(lp)); lp.connect(g); g.connect(preview?.backing ?? zoneLp ?? amb); o.forEach(x => { x.start(now); zoneVoice(x) })
        nodes = { o, g, lp, tone }
      } else {
        const [a1, a2, a3, a4] = nodes.o
        // a quick change of note, not a slide (a slow glide between the bars' roots sounded like a moan)
        a1.frequency.setTargetAtTime(r, now, 0.015); a2.frequency.setTargetAtTime(r * 1.004, now, 0.015); a3.frequency.setTargetAtTime(r * f5, now, 0.015); a4.frequency.setTargetAtTime(r * f3, now, 0.015)
        nodes.g.gain.setTargetAtTime(d.gain * vol, now, 0.3)
      }
    },
  }
}

// a struck gong: inharmonic partials with long tails, a slight pitch sag ("wah") and a soft noise swell.
// `vel` 0..1; `midi` sets its size (lower = bigger gong). It plays on the notes' bus, or the ambience's.
export function playGong(midi: number, vel = 1, at = 0, onAmbience = false) {
  const a = ctx()
  const target = onAmbience ? preview?.backing ?? amb : preview?.notes ?? bus
  if (!a || !target || (onAmbience ? ambVol : noteVol) <= 0) return
  const t = a.currentTime + Math.max(0, at), f = midiHz(midi)
  const out = a.createGain(); out.gain.value = 1; out.connect(target)
  const partials: [number, number, number][] = [[1, 0.5, 3.6], [1.52, 0.32, 2.6], [2.03, 0.22, 2.0], [2.74, 0.16, 1.5], [3.31, 0.12, 1.1], [4.18, 0.08, 0.8], [5.4, 0.05, 0.5]]
  partials.forEach(([r, g0, dec]) => {
    const o = osc(a, 'sine', f * r * 1.012, t); o.frequency.exponentialRampToValueAtTime(f * r, t + 0.35)
    const g = a.createGain(); env(a, g, t, g0 * vel, 0.004 + r * 0.004, 0, dec * (0.6 + 0.4 * vel)); o.connect(g); g.connect(out)
    o.start(t); o.stop(t + dec + 0.1)
  })
  const n = noise(a), bf = a.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = f * 3; bf.Q.value = 1.5
  const ng = a.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(0.05 * vel, t + 0.25); ng.gain.exponentialRampToValueAtTime(0.0001, t + 2.2)
  n.connect(bf); bf.connect(ng); ng.connect(out); n.start(t, Math.random() * 0.5); n.stop(t + 2.3)
}
