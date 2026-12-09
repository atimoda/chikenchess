// The Synth de mão's voice (lib/pigchicken/hand-synth.ts has its numbers): plain Web Audio, on any audio context.
// One note: two sawtooths `detune` cents either side of the note and a square an octave under it, into a drive
// (tanh), a resonant low-pass (its cutoff over the note, opened at the start by the envelope and swayed by the LFO
// through the filter's detune) and a level that makes up for the resonance. What comes out of the note's own
// envelope is also sent to the echo, one for the whole context: a delay with feedback through a soft low-pass.
// A note that is still sounding takes a new patch (setPatch): every number glides to it, so a held note follows
// what her body does.
import { DRIVE_IN, DRIVE_K, cutoffHz, driveLevel, resoLevel, type SynthPatch } from './hand-synth'

export const PATCH_GLIDE = 0.045 // s: the time constant a sounding note takes to reach a new patch
const ENV_FALL = 0.07 // s: the time constant of the filter's envelope closing
const SAW_LEVEL = 0.5 // each sawtooth
const SUB_LEVEL = 0.55 // the square at 100%
const ECHO_FEEDBACK = 0.42
const ECHO_TONE = 3200 // Hz: each repeat darker

let curve: Float32Array<ArrayBuffer> | null = null
function driveCurve() {
  if (!curve) { curve = new Float32Array(1025); for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(DRIVE_K * (i / 512 - 1)) }
  return curve
}

type Echo = { input: GainNode; delay: DelayNode; time: number }
const echoes = new WeakMap<BaseAudioContext, Echo>()
// the context's echo, sounding into `dest` (made at the first note that asks for it)
function echoOf(a: BaseAudioContext, dest: AudioNode, time: number): Echo {
  let e = echoes.get(a)
  if (!e) {
    const input = a.createGain(), delay = a.createDelay(2), fb = a.createGain(), tone = a.createBiquadFilter()
    fb.gain.value = ECHO_FEEDBACK; tone.type = 'lowpass'; tone.frequency.value = ECHO_TONE; tone.Q.value = 0.5
    delay.delayTime.value = time
    input.connect(delay); delay.connect(tone); tone.connect(fb); fb.connect(delay); tone.connect(dest)
    echoes.set(a, e = { input, delay, time })
  }
  return e
}
// the echo's time follows the tempo of the last patch (a change glides: what is inside it bends for a moment)
function echoTime(a: BaseAudioContext, e: Echo, time: number, at: number) {
  if (Math.abs(time - e.time) < 0.002) return
  e.time = time
  e.delay.delayTime.setTargetAtTime(time, at, 0.08)
}

export type HandSynthNote = {
  sources: AudioScheduledSourceNode[]
  // the pitched parts, each with its ratio to the note's frequency (what a slide or a vibrato moves)
  pitched: [AudioParam, number][]
  setPatch: (p: SynthPatch, at: number) => void
}

/**
 * One note of `f` Hz starting at `t`, into `out` (the note's envelope, not made here). `tap`: where the note is
 * heard after its envelope and loudness (what is sent to the echo); `dest`: where the echo sounds. Nothing is
 * started: the caller starts and stops the `sources`.
 */
export function buildHandSynth(a: BaseAudioContext, io: { out: AudioNode; tap: AudioNode; dest: AudioNode }, f: number, t: number, p: SynthPatch): HandSynthNote {
  const saw = (cents: number) => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); o.detune.setValueAtTime(cents, t); return o }
  const o1 = saw(-p.detune), o2 = saw(p.detune)
  const sub = a.createOscillator(); sub.type = 'square'; sub.frequency.setValueAtTime(f / 2, t)
  const saws = a.createGain(); saws.gain.value = SAW_LEVEL
  const subG = a.createGain(); subG.gain.setValueAtTime(SUB_LEVEL * p.sub, t)
  const pre = a.createGain(); pre.gain.setValueAtTime(DRIVE_IN * p.drive, t)
  const shaper = a.createWaveShaper(); shaper.curve = driveCurve()
  const post = a.createGain(); post.gain.setValueAtTime(driveLevel(p.drive), t)
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'
  lp.frequency.setValueAtTime(cutoffHz(f, p.cutoff), t); lp.Q.setValueAtTime(p.q, t)
  // the envelope: the filter starts `env` octaves open and closes onto the cutoff
  if (p.env > 0) { lp.detune.setValueAtTime(1200 * p.env, t); lp.detune.setTargetAtTime(0, t, ENV_FALL) }
  const level = a.createGain(); level.gain.setValueAtTime(resoLevel(p.q), t)
  const lfo = a.createOscillator(); lfo.type = 'sine'; lfo.frequency.setValueAtTime(p.lfoHz, t)
  const lfoG = a.createGain(); lfoG.gain.setValueAtTime(p.lfoCents, t)
  lfo.connect(lfoG); lfoG.connect(lp.detune)
  o1.connect(saws); o2.connect(saws); saws.connect(pre); sub.connect(subG); subG.connect(pre)
  pre.connect(shaper); shaper.connect(post); post.connect(lp); lp.connect(level); level.connect(io.out)
  const echo = echoOf(a, io.dest, p.echoTime)
  echoTime(a, echo, p.echoTime, t)
  const send = a.createGain(); send.gain.setValueAtTime(p.echo, t)
  io.tap.connect(send); send.connect(echo.input)
  return {
    sources: [o1, o2, sub, lfo],
    pitched: [[o1.frequency, 1], [o2.frequency, 1], [sub.frequency, 0.5]],
    setPatch(n, at) {
      const to = (param: AudioParam, v: number) => param.setTargetAtTime(v, at, PATCH_GLIDE)
      to(o1.detune, -n.detune); to(o2.detune, n.detune)
      to(subG.gain, SUB_LEVEL * n.sub)
      to(pre.gain, DRIVE_IN * n.drive); to(post.gain, driveLevel(n.drive))
      to(lp.frequency, cutoffHz(f, n.cutoff)); to(lp.Q, n.q); to(level.gain, resoLevel(n.q))
      to(lfo.frequency, n.lfoHz); to(lfoG.gain, n.lfoCents)
      to(send.gain, n.echo)
      echoTime(a, echo, n.echoTime, at)
    },
  }
}
