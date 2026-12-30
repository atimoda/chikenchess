// Plays a score (lib/score/score.ts) with its instruments (lib/score/instruments.ts), one part or several, on the
// game's shared audio context. The notes are scheduled a little ahead of the sound, so a busy page does not make them
// late, and the instruments made of recordings go through their own tuning, tremulant, tone and room. The other ones
// are the voices of the Pátio's instruments.
// The page may not sound yet (the browser waits for a click): the piece only starts once it may.
import { audio } from '../pigchicken/sfx'
import { mixGain, subscribeMix } from '../pigchicken/mixer'
import { createPreviewOutput, playNote } from '../pigchicken/synth'
import { windBuffer } from '../pigchicken/wind-play'
import { windFile, windSampleOf, type WindBank } from '../pigchicken/wind-samples'
import { scoreInstrument, type BankSound, type VoiceSound } from './instruments'
import { scoresHeld, subscribeHold } from './hold'
import { perform, type PlayedNote, type Score } from './score'

const AHEAD = 0.8, TICK = 150, STOP_FADE = 0.4

/** The recording a note plays, among the banks of an instrument: the nearest, and how far to tune it (cents). */
export function bankSample(banks: readonly WindBank[], midi: number) {
  let best: { bank: WindBank; pick: NonNullable<ReturnType<typeof windSampleOf>> } | null = null
  for (const bank of banks) {
    const pick = windSampleOf(bank, 'mf', midi)
    if (pick && (!best || Math.abs(pick.sample.midi - midi) < Math.abs(best.pick.sample.midi - midi))) best = { bank, pick }
  }
  return best
}

// a room's answer in stereo: noise that dies away and loses its brightness first
function roomBuffer(a: BaseAudioContext, seconds: number) {
  const n = Math.floor(a.sampleRate * seconds), buf = a.createBuffer(2, n, a.sampleRate)
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c)
    let low = 0, sum = 0
    for (let i = 0; i < n; i++) {
      const k = i / n, open = 0.32 - 0.24 * k
      low += open * (Math.random() * 2 - 1 - low)
      // (60 dB down at the end; it swells in over the first hundredth of a second)
      d[i] = low * 10 ** (-3 * k) * Math.min(1, i / (a.sampleRate * 0.01))
      sum += d[i] * d[i]
    }
    const level = 1 / Math.sqrt(sum || 1)
    for (let i = 0; i < n; i++) d[i] *= level
  }
  return buf
}

export type Instrument = { ready: () => boolean; note: (n: PlayedNote, at: number) => void; stop: () => void }

/** An instrument made of recordings, on any audio context, into `out`. */
export function bankInstrument(a: BaseAudioContext, sound: BankSound, midis: number[], out: AudioNode): Instrument {
  const files = [...new Map(midis.map(m => { const s = bankSample(sound.banks, m)!; return [s.pick.file, s] as const })).values()]
  const input = a.createGain(), end = a.createGain()
  input.gain.value = sound.level
  let tail: AudioNode = input
  for (const t of sound.tone ?? []) {
    const f = a.createBiquadFilter(); f.type = t.type; f.frequency.value = t.hz; f.Q.value = t.q
    if (t.db !== undefined) f.gain.value = t.db
    tail.connect(f); tail = f
  }
  tail.connect(end)
  if (sound.room) {
    const room = a.createConvolver(), wet = a.createGain()
    room.normalize = false; room.buffer = roomBuffer(a, sound.room.seconds); wet.gain.value = sound.room.wet
    tail.connect(room); room.connect(wet); wet.connect(end)
  }
  end.connect(out)
  // the tremulant shakes the wind of the whole instrument: every pipe together
  const shake = sound.tremulant ? a.createOscillator() : null, sway = a.createGain()
  if (shake && sound.tremulant) {
    const swell = a.createGain()
    shake.frequency.value = sound.tremulant.rate
    sway.gain.value = sound.tremulant.cents
    swell.gain.value = sound.level * (10 ** (sound.tremulant.db / 20) - 1)
    shake.connect(sway); shake.connect(swell); swell.connect(input.gain)
    shake.start()
  }
  const live = new Set<AudioBufferSourceNode>()
  return {
    ready: () => files.map(f => windBuffer(a, f.bank, windFile(f.bank, 'mf', f.pick.sample.midi))).every(Boolean),
    note(n, at) {
      const s = bankSample(sound.banks, n.midi), got = s && windBuffer(a, s.bank, s.pick.file)
      if (!s || !got) return
      const src = a.createBufferSource(), g = a.createGain(), peak = 0.35 + 0.65 * n.vel, off = at + Math.max(sound.attack, n.dur)
      src.buffer = got.buffer; src.loop = true
      src.loopStart = s.pick.sample.loopStart + got.shift; src.loopEnd = s.pick.sample.loopEnd + got.shift
      src.detune.value = s.pick.detune + sound.cents
      if (shake) sway.connect(src.detune)
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + sound.attack)
      g.gain.setValueAtTime(peak, off); g.gain.setTargetAtTime(0, off, sound.release / 4)
      src.connect(g); g.connect(input)
      src.start(at, got.shift); src.stop(off + sound.release * 2)
      live.add(src)
      src.onended = () => { live.delete(src); src.disconnect(); g.disconnect(); if (shake) try { sway.disconnect(src.detune) } catch { /* gone */ } }
    },
    stop() {
      const now = a.currentTime
      end.gain.setValueAtTime(1, now); end.gain.linearRampToValueAtTime(0, now + STOP_FADE)
      live.forEach(s => { try { s.stop(now + STOP_FADE) } catch { /* already over */ } })
      try { shake?.stop(now + STOP_FADE) } catch { /* already over */ }
      setTimeout(() => end.disconnect(), STOP_FADE * 1000 + 100)
    },
  }
}

// a voice of the Pátio's instruments, through a fader of its own (stopping it also silences what was scheduled)
function voiceInstrument(sound: VoiceSound, to: AudioNode): Instrument | null {
  const out = createPreviewOutput(to)
  if (!out) return null
  return {
    ready: () => true,
    note: (n, at) => out.schedule(() => {
      const duration = sound.voice === 'grandPiano' ? { dur: 1.5, dampAfter: n.dur } : { dur: n.dur }
      playNote(sound.voice, n.midi, { at: at - out.clock.currentTime, ...duration, vel: sound.level * n.vel })
    }),
    stop: () => out.stop(),
  }
}

export type ScorePlayer = {
  /** the keys a part has down now (MIDI), as they sound */
  sounding: (part: string) => PlayedNote[]
  playing: () => boolean
  /** seconds from the start of the piece (to go on from there later) */
  position: () => number
  stop: () => void
}

/**
 * Plays a score once. After the rest, hand off to the next piece on the same clock. `parts`: only these (all of
 * them when missing). `volume`: over the game's Ambiente volume. `start`: seconds into the piece to start at.
 */
export function playScore(score: Score, opts: { parts?: string[]; volume?: number; rest?: number; start?: number; onEnded?: () => void } = {}): ScorePlayer {
  const parts = score.parts.filter(p => !opts.parts || opts.parts.includes(p.id)), ids = new Set(parts.map(p => p.id))
  const piece = perform(score), end = piece.seconds + (opts.rest ?? 3)
  const start = Math.min(opts.start ?? 0, end)
  // On resume, include the remaining duration of held keys, even in the last chord.
  const notes = piece.notes.filter(n => ids.has(n.part) && n.at + n.dur > start)
    .map(n => n.at < start ? { ...n, at: start, dur: n.at + n.dur - start } : n)
  let a: AudioContext | null = null, out: GainNode | null = null, instruments: Map<string, Instrument> | null = null
  let from = 0, begun = false, next = 0, over = false, down: PlayedNote[] = []
  const level = () => (scoresHeld() ? 0 : (opts.volume ?? 1) * mixGain('ambience'))
  const relevel = () => { if (a && out) out.gain.setTargetAtTime(level(), a.currentTime, 0.15) }
  const offMix = subscribeMix(relevel), offHold = subscribeHold(relevel)

  const tick = () => {
    if (over) return
    // (before the first click or key the page may not sound: asking would only fill the console with warnings)
    if (!a && navigator.userActivation && !navigator.userActivation.hasBeenActive) return
    const ctx = audio()
    if (!ctx || ctx.state !== 'running') return
    if (!instruments) {
      a = ctx; out = ctx.createGain(); out.gain.value = level(); out.connect(ctx.destination)
      instruments = new Map()
      for (const p of parts) {
        const { sound } = scoreInstrument(p.instrument)
        const made = sound.kind === 'banks' ? bankInstrument(ctx, sound, p.notes.map(n => n[2]), out) : voiceInstrument(sound, out)
        if (made) instruments.set(p.id, made)
      }
    }
    if (!begun) {
      // (every instrument is asked, so all of them load together)
      if ([...instruments.values()].map(i => i.ready()).some(r => !r)) return
      from = ctx.currentTime + 0.3 - start; begun = true
    }
    const now = ctx.currentTime
    down = down.filter(n => from + n.at + n.dur > now)
    if (now >= from + end) { stop(); opts.onEnded?.(); return }
    while (next < notes.length) {
      const n = notes[next], at = from + n.at
      if (at > now + AHEAD) return
      next++
      // (a note whose time has long gone, after the page froze, is left out)
      if (at < now - 0.05) continue
      instruments.get(n.part)?.note(n, Math.max(now, at))
      down.push(n)
    }
  }
  const timer = setInterval(tick, TICK)
  tick()
  function stop() {
    if (over) return
    over = true
    clearInterval(timer); offMix(); offHold()
    instruments?.forEach(i => i.stop())
    const o = out
    if (o) setTimeout(() => o.disconnect(), STOP_FADE * 1000 + 200)
    down = []
  }
  return {
    sounding(part) {
      if (!a) return []
      const now = a.currentTime
      return down.filter(n => n.part === part && from + n.at <= now && from + n.at + n.dur > now)
    },
    playing: () => !over && begun && !!a && a.currentTime < from + piece.seconds,
    position: () => (a && begun ? Math.max(start, Math.min(end, a.currentTime - from)) : start),
    stop,
  }
}
