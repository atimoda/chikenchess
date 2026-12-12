// PigChicKen weapon sounds, synthesized with Web Audio (no files, nothing from the ChickenChess music engine).
// Each item has its own shot; equipping, dry fire, aiming, reloading and explosions share a few recipes. Instruments
// equip with their weapon family's draw sound.
import type { ItemId } from './items'

export type WeaponSound = 'equip' | 'draw' | 'shot' | 'dry' | 'aim' | 'charge' | 'reload' | 'reloadDone' | 'breath' | 'shell' | 'pump' | 'explode' | 'bounce' | 'swing' | 'throw' | 'bite' | 'button' | 'alienDie' | 'zombieDie' | 'block' | 'tick' | 'drink' | 'eat' | 'puff' | 'scale' | 'zap' | 'thunder' | 'lightning' | 'catch' | 'chest' | 'chestLegend' | 'locked' | 'splat' | 'piks' | 'tear'

let ac: AudioContext | null = null, master: GainNode | null = null, noise: AudioBuffer | null = null
let volume = 0.6

export function setWeaponVolume(v: number) {
  volume = Math.max(0, Math.min(1, v))
  if (master) master.gain.value = volume
}

// the shared audio context (the instruments' synth plays on it too)
export function audio() {
  if (typeof window === 'undefined') return null
  if (!ac) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ac = new Ctor()
    master = ac.createGain(); master.gain.value = volume; master.connect(ac.destination)
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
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
      if (item === 'bow') { tone(a, { gain: 0.08, attack: 0.03, decay: 0.15 }, 'sawtooth', 110, 90); click(a, 0.05, 0.08, 1500) }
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
    // a wind instrument's Fôlego refilled (its reload): a breath in through the mouth, air rising and swelling
    case 'breath': hiss(a, { gain: 0.14, attack: 0.16, decay: 0.12 }, 'bandpass', 650, 1500, 1.1); hiss(a, { at: 0.03, gain: 0.05, attack: 0.12, decay: 0.1 }, 'highpass', 3000, undefined, 0.6); break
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
    case 'bounce': tone(a, { gain: 0.08, decay: 0.05 }, 'triangle', 320, 220); break
    // a projectile cancelled by a peck: a soft breath of air
    case 'puff': hiss(a, { gain: 0.16, attack: 0.01, decay: 0.22 }, 'bandpass', 2400, 600, 0.8); break
    // a bird's dropping lands: a small wet plop
    case 'splat': tone(a, { gain: 0.09, decay: 0.07 }, 'sine', 420, 140); hiss(a, { at: 0.01, gain: 0.07, decay: 0.06 }, 'bandpass', 900, 400, 2); break
    case 'swing': hiss(a, { gain: 0.12, attack: 0.03, decay: 0.12 }, 'bandpass', 500, 1500, 1.2); break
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

// Fireworks (lib/pigchicken/fireworks.ts): soft rising hiss/whistle, deep crack-and-boom burst with a distant echo,
// and dry crisp crackles for brocade/crackle shells.
export function playFireworkSound(kind: 'launch' | 'burst' | 'crackle', gain = 1, power = 1) {
  const a = audio()
  if (!a || !master || volume <= 0 || gain <= 0.01) return
  const g = Math.max(0, Math.min(1.5, gain))
  const p = Math.max(0.5, Math.min(2, power))
  if (kind === 'launch') {
    hiss(a, { gain: 0.11 * g, attack: 0.02, decay: 0.38 }, 'bandpass', 720, 2600, 1.8)
    if (p >= 1.05 && Math.random() < 0.45) {
      tone(a, { gain: 0.025 * g, attack: 0.04, decay: 0.32 }, 'sine', 1350 + Math.random() * 350, 2400 + Math.random() * 500)
    }
    return
  }
  if (kind === 'burst') {
    // sharp initial crack + deep gunpowder thump + rolling sky echo
    hiss(a, { gain: 0.26 * g * Math.min(1.3, p), attack: 0.002, decay: 0.07 }, 'highpass', 2100, undefined, 0.55)
    tone(a, { gain: 0.34 * g * Math.min(1.35, p), attack: 0.004, decay: 0.24 + 0.08 * p }, 'sine', 96 / Math.sqrt(p), 28)
    hiss(a, { at: 0.006, gain: 0.42 * g * Math.min(1.3, p), attack: 0.008, decay: 0.48 + 0.16 * p }, 'lowpass', 1450, 170)
    // subtle sky echo
    hiss(a, { at: 0.16, gain: 0.13 * g, attack: 0.05, decay: 0.55 }, 'lowpass', 520, 95)
    return
  }
  // crisp dry crackles scattered over ~0.26 s
  const snaps = 4 + Math.floor(Math.random() * 4)
  for (let i = 0; i < snaps; i++) {
    const at = Math.random() * 0.26
    hiss(a, { at, gain: (0.07 + Math.random() * 0.07) * g, attack: 0.001, decay: 0.022 }, 'bandpass', 3000 + Math.random() * 3600, undefined, 1.4)
  }
}
