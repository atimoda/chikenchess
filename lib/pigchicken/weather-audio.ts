// What the weather sounds like: the rain (heard far off first, opening as its layers come to the front; each kind its
// own), the wind (it follows the gust where the player is), the thunder and the small sounds of the drops that play or
// break something. All synthesized. Through the bus (lib/audio-bus.ts) the rain also changes the whole game's sound;
// its own sound does not go through it.
import { setAudioBusFx, skipAudioBus } from '../audio-bus'
import { mixGain } from './mixer'
import { audio } from './sfx'
import { sfxNoise } from './weather-noise'
import type { RainKind } from './weather'
import type { WeatherNow } from './weather-live'

// each kind's hiss: its colour (Hz), how sharp and how loud; pops: small knocks per second at full rain
const VOICE: Record<RainKind, { freq: number; q: number; gain: number; low: number; pops: number; pop: [number, number] }> = {
  water: { freq: 5200, q: 0.35, gain: 0.2, low: 0.16, pops: 0, pop: [0, 0] },
  acid: { freq: 7600, q: 0.8, gain: 0.17, low: 0.08, pops: 5, pop: [2200, 5200] },
  notes: { freq: 6400, q: 0.5, gain: 0.07, low: 0.05, pops: 0, pop: [0, 0] },
  hail: { freq: 3600, q: 0.6, gain: 0.13, low: 0.12, pops: 16, pop: [900, 3200] },
  eggs: { freq: 2600, q: 0.5, gain: 0.09, low: 0.08, pops: 2, pop: [240, 620] },
}
type Bed = { hiss: GainNode; colour: BiquadFilterNode; open: BiquadFilterNode; low: GainNode; wind: GainNode; tone: BiquadFilterNode }
let bed: Bed | null = null, silent = true

function makeBed(a: AudioContext): Bed {
  const loop = (seed: number) => { const s = a.createBufferSource(); s.buffer = sfxNoise(a, seed); s.loop = true; s.start(); return s }
  const filter = (type: BiquadFilterType, f: number, q = 0.7) => { const b = a.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b }
  const out = () => { const g = skipAudioBus(a.createGain()); g.gain.value = 0; g.connect(a.destination); return g }
  const colour = filter('bandpass', 5000, 0.4), open = filter('lowpass', 600), hiss = out(), low = out(), wind = out(), tone = filter('bandpass', 400, 1.1)
  loop(1).connect(colour); colour.connect(open); open.connect(hiss)
  loop(2).connect(filter('lowpass', 420)).connect(low)
  loop(3).connect(tone); tone.connect(wind)
  return { hiss, colour, open, low, wind, tone }
}

/** Once per frame: w, the weather; here: the wind's speed where the player is (px/s); indoors: under a house's roof. */
export function playWeather(w: WeatherNow, here: number, indoors: boolean, dt: number) {
  const volume = mixGain('effects') * w.p.volume / 100
  const rain = w.rain, windy = Math.min(1.4, here / 700)
  if (!rain && !w.gusts.length && !w.breeze && !w.spin) {
    if (!silent) stopWeatherSound()
    return
  }
  setAudioBusFx(rain ? {
    muffle: rain.fx.muffle / 100 * rain.level, echo: rain.fx.echo / 100 * rain.level, reverb: rain.fx.reverb / 100 * rain.level,
    drive: rain.fx.drive / 100 * rain.level, wobble: rain.fx.wobble / 100 * rain.level,
  } : null)
  const a = audio()
  if (!a) return
  silent = false
  bed ??= makeBed(a)
  const at = a.currentTime, to = (p: AudioParam, v: number, k = 0.15) => p.setTargetAtTime(v, at, k)
  const house = indoors ? 0.4 : 1
  if (rain) {
    const v = VOICE[rain.kind], strong = rain.level * (0.55 + 0.6 * rain.heavy) * volume * house
    to(bed.colour.frequency, v.freq); to(bed.colour.Q, v.q)
    // far off it is only a rumble; it opens as it reaches the front
    to(bed.open.frequency, (indoors ? 900 : 500 + 11000 * rain.level ** 2))
    to(bed.hiss.gain, v.gain * strong); to(bed.low.gain, v.low * strong * (1 + rain.heavy))
    if (v.pops && Math.random() < v.pops * rain.level * (0.6 + 0.6 * rain.heavy) * dt) knock(a, v.pop[0] + Math.random() * (v.pop[1] - v.pop[0]), 0.05 * volume * house)
  } else { to(bed.hiss.gain, 0); to(bed.low.gain, 0) }
  const turning = w.spin ? w.spin.level * 0.55 : 0
  to(bed.wind.gain, (windy ** 1.3 * 0.5 + turning * 0.35) * volume * house, 0.1)
  to(bed.tone.frequency, 220 + 620 * windy + 160 * turning, 0.12)
}
function knock(a: AudioContext, freq: number, gain: number) {
  if (gain <= 0) return
  const t = a.currentTime, o = a.createOscillator(), g = skipAudioBus(a.createGain())
  o.type = 'triangle'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * 0.45, t + 0.05)
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06)
  o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.07)
}
/** A thunder `far` away (0 right here, 1 beyond the mountains): later, duller and longer. */
export function playThunder(far: number, volume: number) {
  const a = audio()
  if (!a || volume <= 0) return
  const t = a.currentTime + far * 1.6
  const roll = (at: number, gain: number, attack: number, decay: number, freq: number) => {
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = skipAudioBus(a.createGain())
    s.buffer = sfxNoise(a, 2); s.loop = true
    f.type = 'lowpass'; f.frequency.setValueAtTime(freq, at); f.frequency.exponentialRampToValueAtTime(50, at + attack + decay)
    g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(gain, at + attack); g.gain.exponentialRampToValueAtTime(0.0001, at + attack + decay)
    s.connect(f); f.connect(g); g.connect(a.destination); s.start(at, Math.random()); s.stop(at + attack + decay + 0.05)
  }
  const k = volume * (1 - far * 0.45)
  if (far < 0.3) roll(t, 0.7 * k, 0.003, 0.22, 6000)
  roll(t + 0.02, 0.8 * k, 0.02 + far * 0.25, 1.5 + far, 900 - far * 600)
  roll(t + 0.6, 0.45 * k, 0.3, 1.9 + far, 280)
}
export function stopWeatherSound() {
  setAudioBusFx(null)
  silent = true
  if (!bed) return
  const at = bed.hiss.context.currentTime
  for (const g of [bed.hiss, bed.low, bed.wind]) { g.gain.cancelScheduledValues(at); g.gain.setTargetAtTime(0, at, 0.2) }
}
