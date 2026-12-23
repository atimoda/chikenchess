// Loops of noise for the weather's sounds, a few seconds each, made once.
const made = new Map<number, AudioBuffer>()
export function sfxNoise(a: AudioContext, seed: number): AudioBuffer {
  const was = made.get(seed)
  if (was && was.sampleRate === a.sampleRate) return was
  const n = Math.floor(a.sampleRate * (2 + seed * 0.7)), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0)
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1
  made.set(seed, buf)
  return buf
}
