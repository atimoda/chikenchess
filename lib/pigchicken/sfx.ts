// PigChicKen weapon sounds, synthesized with Web Audio (no files, nothing from the ChickenChess music engine).
// Each item has its own shot; equipping, dry fire, aiming, reloading and explosions share a few recipes. Instruments
// equip with their weapon family's draw sound.
import { sampleUrl } from '@/lib/music/sample-format'
import type { ItemId } from './items'
import { MUTE_GAIN, MUTE_TAKES } from './guitar-mute'

export type WeaponSound = 'sticks' | 'ball' | 'crack' | 'neckBreak' | 'goal' | 'equip' | 'draw' | 'shot' | 'dry' | 'aim' | 'charge' | 'reload' | 'reloadDone' | 'breath' | 'shell' | 'pump' | 'explode' | 'bounce' | 'swing' | 'heavySwing' | 'parry' | 'headshot' | 'headKill' | 'helmetHit' | 'hatHit' | 'hatOff' | 'gearBreak' | 'clash' | 'throw' | 'bite' | 'button' | 'alienDie' | 'zombieDie' | 'block' | 'tick' | 'drink' | 'eat' | 'puff' | 'scale' | 'zap' | 'thunder' | 'lightning' | 'catch' | 'chest' | 'chestLegend' | 'locked' | 'splat' | 'piks' | 'tear' | 'safeOpen' | 'safeShut' | 'egg' | 'muteSlap'

let ac: AudioContext | null = null, master: GainNode | null = null, noise: AudioBuffer | null = null
let volume = 0.6

export function setWeaponVolume(v: number) {
  volume = Math.max(0, Math.min(1, v))
  if (master) master.gain.value = volume
}

// While a cutscene plays over the Pátio nothing of it is heard: what was playing stops and nothing new starts.
let hushed = false
export function hushAudio(on: boolean) {
  hushed = on
  if (ac) void (on ? ac.suspend() : ac.resume())
}

// the shared audio context (the instruments' synth plays on it too)
export function audio() {
  if (typeof window === 'undefined' || hushed) return null
  if (!ac) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ac = new Ctor()
    master = ac.createGain(); master.gain.value = volume; master.connect(ac.destination)
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    void loadBreaths(ac)
  }
  if (ac.state === 'suspended') void ac.resume()
  return ac
}

type Env = { at?: number; gain: number; attack?: number; decay: number }
// a burst of filtered noise
function hiss(a: AudioContext, { at = 0, gain, attack = 0.002, decay }: Env, filter: BiquadFilterType, freq: number, to?: number, q = 0.8) {
  const t = a.currentTime + at
  const src = a.createBufferSource(); src.buffer = noise; src.loop = true
  const f = a.createBiquadFilter(); f.type = filter; f.frequency.setValueAtTime(freq, t); f.Q.value = q
  if (to) f.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + attack + decay)
  const g = a.createGain()
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
  src.connect(f); f.connect(g); g.connect(master!)
  src.start(t, Math.random() * 0.5); src.stop(t + attack + decay + 0.05)
}
// a pitched tone that glides
function tone(a: AudioContext, { at = 0, gain, attack = 0.002, decay }: Env, type: OscillatorType, freq: number, to?: number) {
  const t = a.currentTime + at
  const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t)
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + attack + decay)
  const g = a.createGain()
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay)
  o.connect(g); g.connect(master!)
  o.start(t); o.stop(t + attack + decay + 0.05)
}
// a blade of light going by: two close buzzes beating together, the pitch and the brightness rising into the middle of
// the blow and falling after it, with a little air. strong: deeper, louder and longer
function bladeSwing(a: AudioContext, strong: boolean) {
  const t = a.currentTime, T = strong ? 0.62 : 0.34, peak = T * 0.38, base = (strong ? 72 : 90) * (0.96 + Math.random() * 0.08)
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2.5
  lp.frequency.setValueAtTime(380, t); lp.frequency.exponentialRampToValueAtTime(strong ? 1900 : 2400, t + peak); lp.frequency.exponentialRampToValueAtTime(260, t + T)
  const g = a.createGain()
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(strong ? 0.17 : 0.12, t + peak); g.gain.exponentialRampToValueAtTime(0.0001, t + T)
  lp.connect(g); g.connect(master!)
  ;[1, 1.018, 2.01].forEach((k, i) => {
    const o = a.createOscillator(), v = a.createGain(); o.type = i === 1 ? 'square' : 'sawtooth'; v.gain.value = i === 2 ? 0.3 : 0.6
    o.frequency.setValueAtTime(base * k, t); o.frequency.exponentialRampToValueAtTime(base * k * 1.75, t + peak); o.frequency.exponentialRampToValueAtTime(base * k * 0.85, t + T)
    o.connect(v); v.connect(lp); o.start(t); o.stop(t + T + 0.05)
  })
  hiss(a, { gain: strong ? 0.09 : 0.06, attack: peak, decay: T - peak }, 'bandpass', 600, 1500, 1.4)
}
// a wind instrument's Fôlego refilled: one of the recorded breaths in (public/samples/chicken-breath-v1, prepared by
// scripts/prepare-breath-recordings.py), never the same one twice in a row, a little higher or lower each time
export const BREATH_TAKES = 5
const BREATH_FOLDER = '/samples/chicken-breath-v1', BREATH_GAIN = 0.09, BREATH_DETUNE = 80 // cents either way, at most
let breaths: Promise<(AudioBuffer | null)[]> | null = null, lastBreath = -1
const loadBreaths = (a: AudioContext) => breaths ??= Promise.all(Array.from({ length: BREATH_TAKES }, (_, i) =>
  fetch(sampleUrl(`${BREATH_FOLDER}/breath-${i + 1}.ogg`)).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then(data => a.decodeAudioData(data)).catch(() => null)))
/** Which take to play: any of the `ready` ones but `last` (unless it is the only one). */
export function pickBreath(ready: number[], last: number, rnd = Math.random): number {
  const pool = ready.length > 1 ? ready.filter(i => i !== last) : ready
  return pool.length ? pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))] : -1
}
function breathIn(a: AudioContext) {
  void loadBreaths(a).then(bufs => {
    const i = pickBreath(bufs.flatMap((b, k) => (b ? [k] : [])), lastBreath)
    if (i < 0 || !master) return
    lastBreath = i
    const src = a.createBufferSource(), g = a.createGain()
    src.buffer = bufs[i]; src.playbackRate.value = Math.pow(2, (Math.random() * 2 - 1) * BREATH_DETUNE / 1200)
    g.gain.value = BREATH_GAIN
    src.connect(g); g.connect(master)
    src.start()
  })
}
// the Violão reloading: a slap on muted strings (lib/pigchicken/guitar-mute.ts), one of its recordings, never the same
// one twice in a row, a hair higher or lower each time
const MUTE_FOLDER = '/samples/chicken-guitar-mute-v1', MUTE_DETUNE = 25 // cents either way, at most
let mutes: Promise<(AudioBuffer | null)[]> | null = null
let lastMute = -1
const loadMutes = (a: AudioContext) => mutes ??= Promise.all(Array.from({ length: MUTE_TAKES }, (_, i) =>
  fetch(sampleUrl(`${MUTE_FOLDER}/accent-${i + 1}.ogg`)).then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))).then(data => a.decodeAudioData(data)).catch(() => null)))
/** Fetch the Violão's muted slaps ahead (it is in her wing). */
export function preloadMutes() { if (mutes) return; const a = audio(); if (a) void loadMutes(a) }
function muteSlap(a: AudioContext) {
  void loadMutes(a).then(bufs => {
    const i = pickBreath(bufs.flatMap((b, n) => (b ? [n] : [])), lastMute)
    if (i < 0 || !master) return
    lastMute = i
    const src = a.createBufferSource(), g = a.createGain()
    src.buffer = bufs[i]; src.playbackRate.value = Math.pow(2, (Math.random() * 2 - 1) * MUTE_DETUNE / 1200)
    g.gain.value = MUTE_GAIN
    src.connect(g); g.connect(master)
    src.start()
  })
}
const click = (a: AudioContext, at: number, gain: number, freq = 3200) => hiss(a, { at, gain, decay: 0.025 }, 'highpass', freq, undefined, 0.5)

// the shot of each item: noise crack + low thump, tuned per weapon
const SHOTS: Partial<Record<ItemId, (a: AudioContext) => void>> = {
  pistol: a => { hiss(a, { gain: 0.5, decay: 0.12 }, 'lowpass', 3800, 900); tone(a, { gain: 0.35, decay: 0.09 }, 'sine', 180, 60) },
  smg: a => { hiss(a, { gain: 0.32, decay: 0.06 }, 'bandpass', 2600, 1200, 0.9); tone(a, { gain: 0.2, decay: 0.05 }, 'sine', 200, 90) },
  rifle: a => { hiss(a, { gain: 0.55, decay: 0.16 }, 'lowpass', 3200, 600); tone(a, { gain: 0.4, decay: 0.12 }, 'sine', 140, 50); click(a, 0, 0.15, 5000) },
  pump: a => { hiss(a, { gain: 0.85, decay: 0.32 }, 'lowpass', 2200, 300); tone(a, { gain: 0.55, decay: 0.22 }, 'sine', 110, 40) },
  sniper: a => { hiss(a, { gain: 0.8, decay: 0.08 }, 'highpass', 2500); hiss(a, { gain: 0.6, decay: 0.6 }, 'lowpass', 1800, 150); tone(a, { gain: 0.5, decay: 0.3 }, 'sine', 90, 35) },
  launcher: a => { hiss(a, { gain: 0.5, attack: 0.01, decay: 0.55 }, 'bandpass', 600, 2400, 1.2); tone(a, { gain: 0.35, decay: 0.2 }, 'sine', 80, 40) },
  grenade: a => { hiss(a, { gain: 0.25, attack: 0.02, decay: 0.22 }, 'bandpass', 900, 2200, 1) },
  bow: a => { tone(a, { gain: 0.3, decay: 0.25 }, 'triangle', 240, 200); hiss(a, { gain: 0.2, decay: 0.08 }, 'bandpass', 1500, 600, 1.5) },
}

// an instrument equipped: its weapon family being readied. The same kind of clicks and slides as the guns, each
// family with its own gesture, all of them quieter (DRAW_SOFT) and a little duller (DRAW_DULL) than the guns' own
const DRAW_SOFT = 0.6, DRAW_DULL = 0.8
function draw(a: AudioContext, weapon: ItemId | null) {
  const snap = (at: number, gain: number, freq: number) => click(a, at, gain * DRAW_SOFT, freq * DRAW_DULL)
  const slide = (at: number, gain: number, decay: number, from: number, to: number) => hiss(a, { at, gain: gain * DRAW_SOFT, decay }, 'bandpass', from * DRAW_DULL, to * DRAW_DULL, 2)
  const thunk = (at: number, gain: number, freq: number, to: number) => tone(a, { at, gain: gain * DRAW_SOFT, decay: 0.07 }, 'triangle', freq, to)
  switch (weapon) {
    // the string drawn a little (a creak) and the arrow nocked
    case 'bow': tone(a, { gain: 0.08 * DRAW_SOFT, attack: 0.03, decay: 0.15 }, 'sawtooth', 110, 90); snap(0.05, 0.08, 1500); break
    // the pin and the lever: two small bright clicks
    case 'grenade': snap(0, 0.12, 4500); snap(0.05, 0.08, 6000); break
    // the fore-end pulled back and pushed home
    case 'pump': slide(0, 0.18, 0.07, 1200, 700); snap(0.09, 0.14, 1500); slide(0.14, 0.16, 0.06, 800, 1300); snap(0.22, 0.24, 1800); break
    // the bolt: lifted, drawn back, pushed forward and locked down
    case 'sniper': snap(0, 0.16, 2400); slide(0.05, 0.12, 0.13, 1000, 1800); slide(0.23, 0.12, 0.11, 1800, 1000); snap(0.36, 0.26, 1700); thunk(0.36, 0.06, 260, 170); break
    // the heavy tube shouldered and its latch closed
    case 'launcher': thunk(0, 0.14, 170, 90); slide(0.03, 0.12, 0.16, 500, 900); snap(0.22, 0.24, 1300); thunk(0.22, 0.08, 220, 130); break
    // the charging handle pulled all the way and let go
    case 'rifle': snap(0, 0.2, 2200); slide(0.03, 0.13, 0.12, 1100, 2200); slide(0.16, 0.1, 0.05, 2000, 1200); snap(0.21, 0.26, 1800); break
    // a light, quick bolt and the stock snapping open
    case 'smg': snap(0, 0.16, 3200); slide(0.02, 0.1, 0.07, 1700, 2600); snap(0.08, 0.2, 2600); snap(0.13, 0.12, 3400); break
    // the pistol's slide racked
    default: snap(0, 0.2, 2600); slide(0.03, 0.12, 0.08, 1400, 2600); snap(0.1, 0.25, 2000)
  }
}

export function playWeaponSound(kind: WeaponSound, item: ItemId | null) {
  const a = audio()
  if (!a || !master || volume <= 0) return
  switch (kind) {
    // Three round, wet gulps; food has two nasal, softly crunchy chews.
    case 'drink':
      for (let i = 0; i < 3; i++) {
        const at = i * 0.21
        tone(a, { at, gain: 0.18, attack: 0.025, decay: 0.11 }, 'sine', 280, 95)
        tone(a, { at: at + 0.035, gain: 0.07, attack: 0.008, decay: 0.075 }, 'triangle', 520, 170)
        hiss(a, { at: at + 0.05, gain: 0.035, decay: 0.06 }, 'bandpass', 700, 240, 3)
      }
      break
    case 'eat':
      for (let i = 0; i < 2; i++) {
        const at = i * 0.28
        tone(a, { at, gain: 0.075, attack: 0.045, decay: 0.16 }, 'triangle', 210, 125)
        hiss(a, { at: at + 0.08, gain: 0.1, attack: 0.015, decay: 0.1 }, 'bandpass', 1200, 450, 2)
        tone(a, { at: at + 0.12, gain: 0.06, attack: 0.01, decay: 0.08 }, 'sine', 340, 180)
      }
      break
    case 'shot': (SHOTS[item ?? 'pistol'] ?? SHOTS.pistol)!(a); break
    // dry fire: a small, flat click of the hammer
    case 'dry': click(a, 0, 0.12, 2200); tone(a, { gain: 0.05, decay: 0.03 }, 'square', 900, 700); break
    case 'equip':
      // the blade of light switching on: a rising electric hum and a crackle
      // the blade drawn: a thin ring of steel
      if (item === 'epee') { hiss(a, { gain: 0.07, attack: 0.03, decay: 0.16 }, 'bandpass', 2600, 5200, 3); tone(a, { at: 0.08, gain: 0.04, decay: 0.4 }, 'sine', 3136, 3110); tone(a, { at: 0.08, gain: 0.02, decay: 0.25 }, 'sine', 5274, 5240) }
      if (item === 'baton') { hiss(a, { gain: 0.025, attack: 0.04, decay: 0.12 }, 'bandpass', 900, 1600, 0.8); break }
      if (item === 'lightstaff') { tone(a, { gain: 0.09, attack: 0.05, decay: 0.35 }, 'sawtooth', 55, 140); tone(a, { gain: 0.05, attack: 0.04, decay: 0.3 }, 'square', 110, 230); hiss(a, { gain: 0.08, attack: 0.02, decay: 0.25 }, 'bandpass', 900, 3000, 2) }
      else if (item === 'bow') { tone(a, { gain: 0.08, attack: 0.03, decay: 0.15 }, 'sawtooth', 110, 90); click(a, 0.05, 0.08, 1500) }
      else if (item === 'grenade') { click(a, 0, 0.12, 4500); click(a, 0.05, 0.08, 6000) }
      else if (item) { click(a, 0, 0.2, 2600); hiss(a, { at: 0.03, gain: 0.12, decay: 0.08 }, 'bandpass', 1400, 2600, 2); click(a, 0.1, 0.25, 2000) }
      break
    case 'draw': draw(a, item); break
    // aiming in (some weapons): a soft zoom for the sniper, a click for rifles and launchers, a creak for the bow
    case 'aim':
      if (item === 'sniper') { tone(a, { gain: 0.05, attack: 0.03, decay: 0.18 }, 'sine', 500, 1100); click(a, 0.16, 0.06, 4000) }
      else if (item === 'rifle' || item === 'launcher') click(a, 0, 0.09, 3500)
      else if (item === 'bow') tone(a, { gain: 0.05, attack: 0.05, decay: 0.2 }, 'sawtooth', 95, 120)
      break
    case 'charge':
      if (item === 'bow') tone(a, { gain: 0.06, attack: 0.15, decay: 0.5 }, 'sawtooth', 80, 140)
      else if (item === 'grenade') click(a, 0, 0.15, 5000)
      break
    case 'reload': click(a, 0, 0.18, 1800); hiss(a, { at: 0.04, gain: 0.1, decay: 0.12 }, 'bandpass', 900, 2200, 2); break
    case 'reloadDone': click(a, 0, 0.25, 2200); click(a, 0.07, 0.2, 3000); break
    // a wind instrument's Fôlego refilled (its reload, and the Respiração circular's breath in): a recorded breath in
    case 'breath': breathIn(a); break
    // the Violão starting to reload: a slap on muted strings
    case 'muteSlap': muteSlap(a); break
    // an instrument's scale switched: its weapon family reloading a round (item: that weapon). The pump racks a
    // shell, the bow creaks, the grenade's pin clicks; the others drop the magazine in and lock it
    case 'scale':
      if (item === 'pump') { click(a, 0, 0.16, 1600); tone(a, { gain: 0.05, decay: 0.05 }, 'triangle', 600, 400); hiss(a, { at: 0.12, gain: 0.18, decay: 0.07 }, 'bandpass', 1200, 700, 2); click(a, 0.24, 0.22, 1800) }
      else if (item === 'bow') { tone(a, { gain: 0.06, attack: 0.08, decay: 0.25 }, 'sawtooth', 80, 140); click(a, 0.2, 0.08, 1500) }
      else if (item === 'grenade') { click(a, 0, 0.15, 5000); click(a, 0.06, 0.1, 6000) }
      else {
        const late = item === 'sniper' || item === 'launcher' ? 0.26 : item === 'rifle' ? 0.2 : 0.14
        click(a, 0, 0.18, 1800); hiss(a, { at: 0.04, gain: 0.1, decay: 0.12 }, 'bandpass', 900, 2200, 2)
        click(a, late, 0.25, 2200); click(a, late + 0.07, 0.2, 3000)
      }
      break
    case 'shell': click(a, 0, 0.16, 1600); tone(a, { gain: 0.05, decay: 0.05 }, 'triangle', 600, 400); break
    case 'pump': hiss(a, { gain: 0.18, decay: 0.07 }, 'bandpass', 1200, 700, 2); click(a, 0.12, 0.22, 1800); break
    case 'explode': hiss(a, { gain: 0.9, attack: 0.005, decay: 0.9 }, 'lowpass', 1400, 80); tone(a, { gain: 0.7, decay: 0.6 }, 'sine', 70, 28); break
    // a football against a foot or the floor: a dull, short thump
    case 'ball': tone(a, { gain: 0.2, attack: 0.002, decay: 0.09 }, 'sine', 210, 95); click(a, 0, 0.07, 900); break
    // the guitar's neck gives a little: a dry snap and the wood's groan; and it comes apart: many snaps, then the thud
    case 'crack': click(a, 0, 0.3, 1500); click(a, 0.045, 0.18, 2300); hiss(a, { gain: 0.16, attack: 0.002, decay: 0.09 }, 'bandpass', 1100, 500, 1.4); tone(a, { gain: 0.16, decay: 0.16 }, 'triangle', 150, 72); break
    case 'neckBreak': for (const [i, at] of [0, 0.06, 0.1, 0.19, 0.27, 0.41, 0.56].entries()) { click(a, at, 0.34 - i * 0.03, 1200 + (i % 3) * 700); hiss(a, { at, gain: 0.2 - i * 0.02, attack: 0.002, decay: 0.1 }, 'bandpass', 1300, 420, 1.2) } tone(a, { gain: 0.3, decay: 0.35 }, 'triangle', 170, 45); for (const at of [0.62, 0.78, 0.95]) tone(a, { at, gain: 0.24, attack: 0.002, decay: 0.12 }, 'triangle', 190, 80); break
    // a goal: the referee's whistle, two short and a long one
    case 'goal': for (const [at, len] of [[0, 0.09], [0.15, 0.09], [0.3, 0.4]]) { tone(a, { at, gain: 0.05, attack: 0.01, decay: len }, 'square', 2350, 2300); tone(a, { at, gain: 0.05, attack: 0.01, decay: len }, 'square', 2480, 2420) } break
    case 'bounce': tone(a, { gain: 0.08, decay: 0.05 }, 'triangle', 320, 220); break
    // a projectile cancelled by a peck: a soft breath of air
    case 'puff': hiss(a, { gain: 0.16, attack: 0.01, decay: 0.22 }, 'bandpass', 2400, 600, 0.8); break
    // a bird's dropping lands: a small wet plop
    case 'splat': tone(a, { gain: 0.09, decay: 0.07 }, 'sine', 420, 140); hiss(a, { at: 0.01, gain: 0.07, decay: 0.06 }, 'bandpass', 900, 400, 2); break
    // (a blade of light, given as its item: its hum going by)
    case 'heavySwing': bladeSwing(a, true); break
    // the thin blade's short whistle; a parry's flick; and steel on steel
    // a headshot: a dry, sharp crack over whatever the weapon does; and the thump under it when it kills
    case 'headshot':
      hiss(a, { gain: 0.6, attack: 0.0005, decay: 0.022 }, 'highpass', 3200)
      hiss(a, { at: 0.004, gain: 0.34, attack: 0.001, decay: 0.06 }, 'bandpass', 2300, 900, 2.2)
      tone(a, { gain: 0.24, attack: 0.0005, decay: 0.05 }, 'triangle', 1500, 260)
      break
    case 'headKill':
      tone(a, { gain: 0.36, attack: 0.002, decay: 0.2 }, 'sine', 190, 44)
      hiss(a, { at: 0.02, gain: 0.26, attack: 0.004, decay: 0.2 }, 'lowpass', 1500, 260)
      break
    // the shot on a helmet rings, on a hat it is a soft thud; the last one takes it off
    case 'helmetHit':
      hiss(a, { gain: 0.2, attack: 0.0005, decay: 0.02 }, 'highpass', 4000)
      tone(a, { gain: 0.16, attack: 0.001, decay: 0.2 }, 'triangle', 1180, 1090); tone(a, { gain: 0.08, attack: 0.001, decay: 0.28 }, 'sine', 2870, 2790)
      break
    case 'hatHit': hiss(a, { gain: 0.24, attack: 0.001, decay: 0.07 }, 'bandpass', 900, 380, 1.4); break
    case 'hatOff': hiss(a, { gain: 0.26, attack: 0.001, decay: 0.07 }, 'bandpass', 900, 380, 1.4); hiss(a, { at: 0.02, gain: 0.1, attack: 0.05, decay: 0.2 }, 'bandpass', 700, 2400, 1.6); break
    case 'gearBreak':
      hiss(a, { gain: 0.24, attack: 0.001, decay: 0.05 }, 'bandpass', 1500, 600, 1.2)
      ;[0.03, 0.07, 0.12].forEach((at, i) => tone(a, { at, gain: 0.05, attack: 0.001, decay: 0.05 }, 'triangle', 900 - i * 170, 500 - i * 90))
      break
    case 'parry': hiss(a, { gain: 0.07, attack: 0.012, decay: 0.07 }, 'bandpass', 1800, 3600, 3); break
    case 'clash':
      hiss(a, { gain: 0.16, attack: 0.001, decay: 0.03 }, 'highpass', 4500)
      tone(a, { gain: 0.07, attack: 0.001, decay: 0.34 }, 'sine', 2637, 2600); tone(a, { gain: 0.05, attack: 0.001, decay: 0.24 }, 'sine', 4186, 4130); tone(a, { gain: 0.03, attack: 0.001, decay: 0.15 }, 'triangle', 6120, 6000)
      break
    case 'swing':
      if (item === 'lightstaff') { bladeSwing(a, false); break }
      // the Batuta: hardly a breath of air, and only when it is flicked (combat sends it then)
      if (item === 'baton') { hiss(a, { gain: 0.028, attack: 0.05, decay: 0.14 }, 'bandpass', 700, 1500, 0.8); break }
      if (item === 'epee') { hiss(a, { gain: 0.1, attack: 0.018, decay: 0.07 }, 'bandpass', 1600, 4200, 3); break }
      hiss(a, { gain: 0.12, attack: 0.03, decay: 0.12 }, 'bandpass', 500, 1500, 1.2); break
    case 'bite': hiss(a, { gain: 0.3, decay: 0.12 }, 'bandpass', 700, 300, 1.5); tone(a, { gain: 0.2, decay: 0.15 }, 'square', 160, 90); break
    case 'button': tone(a, { gain: 0.12, decay: 0.08 }, 'square', 880); tone(a, { at: 0.08, gain: 0.12, decay: 0.12 }, 'square', 1320); break
    case 'alienDie': tone(a, { gain: 0.15, decay: 0.25 }, 'square', 900, 120); hiss(a, { gain: 0.15, decay: 0.15 }, 'highpass', 2000); break
    case 'zombieDie': tone(a, { gain: 0.18, attack: 0.02, decay: 0.5 }, 'sawtooth', 140, 60); break
    // a hit that glances off a shield: a bright metallic tink
    case 'block': tone(a, { gain: 0.1, decay: 0.12 }, 'triangle', 2400, 2100); tone(a, { gain: 0.06, decay: 0.2 }, 'sine', 3700); click(a, 0, 0.1, 5000); break
    // the inventory wheel: a very soft tick when the pointer passes onto another item
    case 'tick': tone(a, { gain: 0.018, attack: 0.001, decay: 0.018 }, 'sine', 2100, 1700); click(a, 0, 0.025, 4200); break
    case 'throw': hiss(a, { gain: 0.15, attack: 0.03, decay: 0.2 }, 'bandpass', 400, 1200, 1); break
    // a Baú opens: the lid's wooden creak and a little rising chime (the legendary one: brighter, longer, an octave
    // more and a shimmer)
    case 'chest':
    case 'chestLegend': {
      const legend = kind === 'chestLegend'
      hiss(a, { gain: 0.14, attack: 0.02, decay: 0.18 }, 'bandpass', 380, 760, 3)
      click(a, 0.16, 0.18, 1400)
      const notes = legend ? [784, 988, 1175, 1568, 1976] : [659, 784, 988]
      notes.forEach((f, i) => tone(a, { at: 0.2 + i * 0.07, gain: legend ? 0.07 : 0.06, decay: legend ? 0.6 : 0.35 }, 'triangle', f))
      if (legend) hiss(a, { at: 0.22, gain: 0.08, attack: 0.08, decay: 0.9 }, 'highpass', 6000, undefined, 0.5)
      break
    }
    // a Baú that stays shut: the lock rattles
    case 'locked': click(a, 0, 0.2, 1800); click(a, 0.06, 0.16, 1500); tone(a, { gain: 0.05, decay: 0.08 }, 'square', 180, 140); break
    // Piks into the bag: paper rustling and a small bright "cha-ching"
    case 'piks': hiss(a, { gain: 0.07, attack: 0.005, decay: 0.07 }, 'highpass', 3200, undefined, 0.7); tone(a, { at: 0.03, gain: 0.06, decay: 0.09 }, 'triangle', 1568); tone(a, { at: 0.09, gain: 0.07, decay: 0.22 }, 'triangle', 2093); break
    // the globe's Cofre: its heavy door swings open on a dry hinge, and shuts with a deep metal thud and the bolt's click
    case 'safeOpen': click(a, 0, 0.16, 1300); hiss(a, { at: 0.02, gain: 0.05, attack: 0.06, decay: 0.22 }, 'bandpass', 520, 980, 6); tone(a, { at: 0.02, gain: 0.04, attack: 0.04, decay: 0.2 }, 'sawtooth', 190, 240); break
    case 'safeShut': tone(a, { gain: 0.22, decay: 0.2 }, 'sine', 120, 52); hiss(a, { gain: 0.12, decay: 0.09 }, 'lowpass', 900, 260); click(a, 0.07, 0.22, 2300); click(a, 0.12, 0.16, 1900); break
    // an ovo de ouro into the cesto: a soft wooden knock and a bright bell "plim"
    case 'egg': tone(a, { gain: 0.08, decay: 0.05 }, 'sine', 420, 300); tone(a, { at: 0.02, gain: 0.06, decay: 0.28 }, 'sine', 1760); tone(a, { at: 0.02, gain: 0.03, decay: 0.2 }, 'triangle', 2637); break
    // the money bag tears: cloth ripping, then the bills' flutter
    case 'tear': hiss(a, { gain: 0.22, attack: 0.01, decay: 0.3 }, 'bandpass', 900, 2600, 1.4); click(a, 0.02, 0.2, 1200); hiss(a, { at: 0.2, gain: 0.08, attack: 0.1, decay: 0.7 }, 'highpass', 4200, undefined, 0.6); break
    // a thrown staff back in the wing: a short metallic clap
    case 'catch': click(a, 0, 0.22, 1700); tone(a, { gain: 0.1, decay: 0.09 }, 'triangle', 520, 300); break
    // a shock: a short electric crackle (buzzing squares and a few bright snaps)
    case 'zap':
      tone(a, { gain: 0.09, decay: 0.16 }, 'sawtooth', 1900, 240); tone(a, { gain: 0.07, decay: 0.12 }, 'square', 110, 70)
      for (let i = 0; i < 4; i++) click(a, i * 0.03 + Math.random() * 0.015, 0.16, 3500 + Math.random() * 3500)
      hiss(a, { gain: 0.12, decay: 0.14 }, 'highpass', 4200, undefined, 0.6)
      break
    // the staff's special: lightning, a long tearing crackle that runs on
    case 'lightning':
      hiss(a, { gain: 0.5, attack: 0.003, decay: 0.09 }, 'highpass', 2600, undefined, 0.6)
      for (let i = 0; i < 16; i++) click(a, i * 0.045 + Math.random() * 0.03, 0.2 - i * 0.008, 2800 + Math.random() * 5000)
      tone(a, { gain: 0.14, decay: 0.7 }, 'sawtooth', 2400, 160); tone(a, { gain: 0.12, attack: 0.01, decay: 0.75 }, 'square', 120, 60)
      hiss(a, { at: 0.05, gain: 0.3, attack: 0.02, decay: 0.8 }, 'bandpass', 3200, 700, 0.9)
      hiss(a, { at: 0.2, gain: 0.25, attack: 0.05, decay: 1.1 }, 'lowpass', 500, 90)
      break
    // the hammer's special: thunder, a sharp crack and a long low rumble that rolls away
    case 'thunder':
      hiss(a, { gain: 1, attack: 0.002, decay: 0.16 }, 'highpass', 1500, undefined, 0.5); click(a, 0, 0.5, 5000)
      hiss(a, { at: 0.03, gain: 0.95, attack: 0.01, decay: 1.5 }, 'lowpass', 900, 55)
      tone(a, { at: 0.02, gain: 0.8, attack: 0.005, decay: 1.1 }, 'sine', 85, 26)
      hiss(a, { at: 0.5, gain: 0.45, attack: 0.25, decay: 1.6 }, 'lowpass', 300, 50)
      hiss(a, { at: 1.1, gain: 0.25, attack: 0.3, decay: 1.4 }, 'lowpass', 220, 45)
      break
  }
}

// ---------- Realistic stereo fireworks synth (lib/pigchicken/fireworks.ts) ----------
// Uses pink/brown noise buffers, soft-clipping shockwave saturation, a procedural open-air valley stereo reverb,
// stereo panning and a protective bus compressor so 60-rocket finales stay lush and punchy without clipping.
type FireworkAudioBus = {
  dry: GainNode
  wet: GainNode
  pink: AudioBuffer
  brown: AudioBuffer
  shaperCurve: Float32Array<ArrayBuffer>
}
let fwBus: FireworkAudioBus | null = null

function getFireworkBus(a: AudioContext): FireworkAudioBus {
  if (fwBus) return fwBus
  const sr = a.sampleRate
  // Pink-ish noise (Paul Kellet filter) — natural propellant hiss and sky roar
  const pink = a.createBuffer(1, sr * 2, sr)
  const pd = pink.getChannelData(0)
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  for (let i = 0; i < pd.length; i++) {
    const w = Math.random() * 2 - 1
    b0 = 0.99886 * b0 + w * 0.0555179
    b1 = 0.99332 * b1 + w * 0.0750759
    b2 = 0.96900 * b2 + w * 0.1538520
    b3 = 0.86650 * b3 + w * 0.3104856
    b4 = 0.55000 * b4 + w * 0.5329522
    b5 = -0.7616 * b5 - w * 0.0168980
    pd[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11))
    b6 = w * 0.115926
  }
  // Brown noise — deep rolling thunder / gunpowder pressure body
  const brown = a.createBuffer(1, sr * 2, sr)
  const bd = brown.getChannelData(0)
  let last = 0
  for (let i = 0; i < bd.length; i++) {
    last = (last + 0.035 * (Math.random() * 2 - 1)) / 1.035
    bd[i] = Math.max(-1, Math.min(1, last * 4.5))
  }
  // Open-air valley stereo impulse response (~1.9 s, progressively darker as sound travels)
  const irLen = Math.floor(sr * 1.9)
  const ir = a.createBuffer(2, irLen, sr)
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch)
    let lp = 0
    for (let i = 0; i < irLen; i++) {
      const u = i / irLen
      // slight pre-delay (35 ms) + smooth exponential open-sky decay
      const env = u < 0.018 ? u / 0.018 * 0.35 : Math.pow(1 - u, 2.7)
      const cut = 0.05 + 0.25 * (1 - u) * (1 - u)
      lp += cut * ((Math.random() * 2 - 1) - lp)
      // subtle distant hillside slapback echo around 0.24 s and 0.48 s
      const echo = (Math.abs(u - 0.126) < 0.008 ? 0.55 : 0) + (Math.abs(u - 0.25) < 0.012 ? 0.28 : 0)
      d[i] = lp * (env + echo * env)
    }
  }
  const conv = a.createConvolver()
  conv.buffer = ir

  // Soft-clipping curve for crisp shockwave cracks
  const shaperCurve = new Float32Array(256)
  for (let i = 0; i < 256; i++) {
    const x = (i / 127.5) - 1
    shaperCurve[i] = Math.tanh(x * 2.4)
  }

  const comp = a.createDynamicsCompressor()
  comp.threshold.value = -10
  comp.knee.value = 14
  comp.ratio.value = 5
  comp.attack.value = 0.004
  comp.release.value = 0.18

  const dry = a.createGain(); dry.gain.value = 0.92
  const wet = a.createGain(); wet.gain.value = 0.52
  const wetLp = a.createBiquadFilter(); wetLp.type = 'lowpass'; wetLp.frequency.value = 1650

  dry.connect(comp)
  wet.connect(conv); conv.connect(wetLp); wetLp.connect(comp)
  comp.connect(master!)
  fwBus = { dry, wet, pink, brown, shaperCurve }
  return fwBus
}

export function playFireworkSound(
  kind: 'launch' | 'burst' | 'crackle' | 'pop',
  gain = 1,
  power = 1,
  opts?: { pan?: number; whistle?: boolean; heavy?: boolean },
) {
  const a = audio()
  if (!a || !master || volume <= 0 || gain <= 0.01) return
  const bus = getFireworkBus(a)
  const g = Math.max(0, Math.min(1.6, gain))
  const p = Math.max(0.5, Math.min(2, power))
  const pan = Math.max(-0.9, Math.min(0.9, opts?.pan ?? 0))

  // Route through stereo panner into dry + reverb bus
  const route = (wetAmt: number, panOverride?: number): AudioNode => {
    const out = a.createGain(); out.gain.value = 1
    const pv = Math.max(-0.95, Math.min(0.95, panOverride ?? pan))
    let target: AudioNode = out
    if (typeof a.createStereoPanner === 'function') {
      const pn = a.createStereoPanner(); pn.pan.value = pv
      out.connect(pn); target = pn
    }
    target.connect(bus.dry)
    if (wetAmt > 0.01) {
      const wg = a.createGain(); wg.gain.value = wetAmt
      target.connect(wg); wg.connect(bus.wet)
    }
    return out
  }

  const playBuf = (
    buf: AudioBuffer, dest: AudioNode, at: number, dur: number, amp: number,
    ftype: BiquadFilterType, f0: number, f1?: number, q = 0.9, attack = 0.003,
  ) => {
    const t = a.currentTime + at
    const src = a.createBufferSource(); src.buffer = buf; src.loop = true
    const flt = a.createBiquadFilter(); flt.type = ftype; flt.frequency.setValueAtTime(f0, t); flt.Q.value = q
    if (f1) flt.frequency.exponentialRampToValueAtTime(Math.max(25, f1), t + attack + dur)
    const gn = a.createGain()
    gn.gain.setValueAtTime(0.0001, t)
    gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp), t + attack)
    gn.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur)
    src.connect(flt); flt.connect(gn); gn.connect(dest)
    src.start(t, Math.random() * 1.2)
    src.stop(t + attack + dur + 0.06)
  }

  const playOsc = (
    dest: AudioNode, at: number, dur: number, amp: number,
    type: OscillatorType, f0: number, f1: number, attack = 0.003,
  ) => {
    const t = a.currentTime + at
    const o = a.createOscillator(); o.type = type
    o.frequency.setValueAtTime(f0, t)
    o.frequency.exponentialRampToValueAtTime(Math.max(18, f1), t + attack + dur)
    const gn = a.createGain()
    gn.gain.setValueAtTime(0.0001, t)
    gn.gain.exponentialRampToValueAtTime(Math.max(0.0002, amp), t + attack)
    gn.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur)
    o.connect(gn); gn.connect(dest)
    o.start(t); o.stop(t + attack + dur + 0.05)
  }

  if (kind === 'launch') {
    const out = route(0.32)
    // 1. Hollow mortar tube thump ("POOMP!")
    playOsc(out, 0, 0.13, 0.28 * g * Math.min(1.25, p), 'sine', 165, 52, 0.004)
    playBuf(bus.brown, out, 0, 0.12, 0.24 * g, 'bandpass', 240, 110, 1.5, 0.003)
    // 2. Granular rising propellant whoosh
    playBuf(bus.pink, out, 0.01, 0.44 + 0.1 * p, 0.16 * g, 'bandpass', 620, 2500, 1.4, 0.03)
    playBuf(noise!, out, 0.02, 0.36, 0.055 * g, 'highpass', 3800, 5600, 0.7, 0.02)
    // 3. Optional helical screamer/whistle with quick vibrato
    if (opts?.whistle) {
      const t = a.currentTime + 0.02
      const dur = 0.42 + Math.random() * 0.16
      const o = a.createOscillator(); o.type = 'sine'
      const baseF = 1150 + Math.random() * 380
      o.frequency.setValueAtTime(baseF, t)
      o.frequency.exponentialRampToValueAtTime(baseF * 2.1, t + dur * 0.78)
      o.frequency.exponentialRampToValueAtTime(baseF * 1.75, t + dur)
      const lfo = a.createOscillator(); lfo.frequency.value = 26 + Math.random() * 10
      const lfoG = a.createGain(); lfoG.gain.value = 65
      lfo.connect(lfoG); lfoG.connect(o.frequency)
      const gn = a.createGain()
      gn.gain.setValueAtTime(0.0001, t)
      gn.gain.exponentialRampToValueAtTime(0.042 * g, t + 0.06)
      gn.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      o.connect(gn); gn.connect(out)
      o.start(t); lfo.start(t)
      o.stop(t + dur + 0.04); lfo.stop(t + dur + 0.04)
    }
    return
  }

  if (kind === 'burst') {
    const heavy = !!opts?.heavy
    const out = route(heavy ? 0.78 : 0.62)
    const scaleG = g * Math.min(1.38, 0.8 + 0.35 * p)
    // 1. Shockwave crack (saturated crisp snap)
    const crackDest = a.createWaveShaper(); crackDest.curve = bus.shaperCurve
    crackDest.connect(out)
    playBuf(noise!, crackDest, 0, 0.045, 0.38 * scaleG, 'highpass', 1800, 620, 0.65, 0.001)
    playBuf(bus.pink, crackDest, 0, 0.09, 0.42 * scaleG, 'bandpass', 1100, 320, 0.9, 0.001)
    // 2. Deep chest pressure boom (sub-bass pitch drop)
    const pitchBase = (heavy ? 92 : 112) / Math.pow(p, 0.35)
    playOsc(out, 0, (heavy ? 0.44 : 0.32) * Math.sqrt(p), (heavy ? 0.56 : 0.42) * scaleG, 'sine', pitchBase, 24, 0.003)
    playOsc(out, 0.005, 0.26 * Math.sqrt(p), 0.22 * scaleG, 'triangle', pitchBase * 0.72, 22, 0.004)
    // 3. Rolling gunpowder roar (brown + pink noise closing smoothly)
    playBuf(bus.brown, out, 0.006, (heavy ? 1.15 : 0.78) * Math.sqrt(p), (heavy ? 0.78 : 0.58) * scaleG, 'lowpass', 1500, 125, 0.75, 0.008)
    playBuf(bus.pink, out, 0.012, (heavy ? 0.85 : 0.58) * Math.sqrt(p), 0.32 * scaleG, 'lowpass', 2400, 260, 0.8, 0.01)
    // 4. Sparkling star ignition sizzle
    playBuf(noise!, out, 0.03, 0.42, 0.075 * scaleG, 'highpass', 5200, 2800, 0.6, 0.02)
    return
  }

  if (kind === 'pop') {
    // Crisp hollow crossette split pop
    const out = route(0.45)
    playOsc(out, 0, 0.065, 0.22 * g, 'sine', 340 + Math.random() * 90, 88, 0.001)
    playBuf(noise!, out, 0, 0.05, 0.24 * g, 'bandpass', 1800 + Math.random() * 700, 600, 1.3, 0.001)
    return
  }

  // Dragon-egg crackling shower: 14-22 crisp stereo-spread dry snaps in an organic burst envelope
  const snaps = 14 + Math.floor(Math.random() * 9)
  for (let i = 0; i < snaps; i++) {
    // clustered in the middle, tapering cleanly
    const u = (Math.random() + Math.random()) * 0.5
    const at = u * 0.48
    const snapPan = pan + (Math.random() - 0.5) * 0.65
    const out = route(0.28, snapPan)
    const freq = 2400 + Math.random() * 4400
    const amp = (0.09 + Math.random() * 0.13) * g * (1 - u * 0.4)
    playBuf(noise!, out, at, 0.014 + Math.random() * 0.012, amp, 'bandpass', freq, freq * 0.55, 1.6, 0.001)
    if (i % 3 === 0) playOsc(out, at, 0.016, amp * 0.45, 'triangle', 1200 + Math.random() * 900, 280, 0.001)
  }
}

// ---------- the live Golpe desenhado's air ----------
// While the drag is held the blade's air is one sound that follows it: louder and brighter the faster the tip goes
// (level 0..1), so a wide, slow move is a long, soft whoosh and a flick a short, sharp one. A blade of light (hum) also
// hums while it is held, its pitch going up with the swing. Called every frame; it goes quiet and lets go of its nodes
// a moment after it stops
type Sweep = { src: AudioBufferSourceNode; f: BiquadFilterNode; g: GainNode; hum: { o: OscillatorNode[]; g: GainNode; lp: BiquadFilterNode }; idle: number }
let sweep: Sweep | null = null
// gain: how much of it is heard (the Batuta's is hardly any)
export function setLiveSweep(level: number | null, hum: boolean, gain = 1) {
  const a = ac
  if (!a || !master) { if (level !== null && level > 0) audio(); return }
  const on = level !== null
  if (!on && !sweep) return
  if (!sweep) {
    const src = a.createBufferSource(); src.buffer = noise; src.loop = true
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.value = 500
    const g = a.createGain(); g.gain.value = 0.0001
    src.connect(f); f.connect(g); g.connect(master)
    const hg = a.createGain(); hg.gain.value = 0.0001
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 600
    const o = [87, 88.6].map((hz, i) => { const osc = a.createOscillator(); osc.type = i ? 'square' : 'sawtooth'; osc.frequency.value = hz; osc.connect(lp); osc.start(); return osc })
    lp.connect(hg); hg.connect(master)
    src.start(0, Math.random() * 0.5)
    sweep = { src, f, g, hum: { o, g: hg, lp }, idle: 0 }
  }
  const t = a.currentTime, v = on ? Math.max(0, Math.min(1, level!)) : 0
  sweep.g.gain.setTargetAtTime(Math.max(0.0001, (0.16 * v * v + 0.02 * v) * gain), t, 0.025)
  sweep.f.frequency.setTargetAtTime(420 + 1800 * v, t, 0.03)
  const humOn = on && hum
  sweep.hum.g.gain.setTargetAtTime(humOn ? 0.035 + 0.07 * v : 0.0001, t, 0.04)
  sweep.hum.o.forEach((o, i) => o.frequency.setTargetAtTime((i ? 88.6 : 87) * (1 + 0.45 * v), t, 0.04))
  sweep.hum.lp.frequency.setTargetAtTime(500 + 1600 * v, t, 0.04)
  if (on) { sweep.idle = 0; return }
  // quiet for a second: let the nodes go
  if (++sweep.idle > 60) {
    const s = sweep; sweep = null
    try { s.src.stop(); s.hum.o.forEach(o => o.stop()) } catch { /* already stopped */ }
    s.g.disconnect(); s.hum.g.disconnect()
  }
}
