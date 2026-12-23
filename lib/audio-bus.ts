// Effects over everything the game plays, whichever Web Audio context it comes from (the match's music, the
// instruments, weapons, the chicken…): the Pátio's rain muffles it, echoes it, distorts it. Whatever connects to a
// context's destination goes through that context's bus instead: a plain wire while there is no effect, so the sound is
// untouched. AudioNode.connect is wrapped once (installAudioBus, from audio-focus.ts) and no other code changes.

// 0 to 1 each. muffle: closes a low-pass; echo and reverb: how much comes back; drive: distortion; wobble: the pitch sways
export type BusFx = { muffle: number; echo: number; reverb: number; drive: number; wobble: number }
type Bus = {
  ctx: AudioContext; input: GainNode; dry: GainNode
  // built the first time there is an effect
  fx?: { gate: GainNode; low: BiquadFilterNode; shape: GainNode; clean: GainNode; sway: GainNode; echo: GainNode; verb: GainNode }
}
const buses = new Map<BaseAudioContext, Bus>()
// what goes straight to the speakers (the bus's own nodes, the rain's own sound)
const straight = new WeakSet<AudioNode>()
let current: BusFx | null = null, installed = false

export function installAudioBus() {
  const proto = typeof AudioNode === 'undefined' ? null : AudioNode.prototype
  if (installed || !proto) return
  installed = true
  type Wire = (this: AudioNode, ...args: unknown[]) => unknown
  const connect = proto.connect as unknown as Wire, disconnect = proto.disconnect as unknown as Wire
  const inputOf = (node: AudioNode, dest: unknown) =>
    typeof AudioDestinationNode !== 'undefined' && dest instanceof AudioDestinationNode && !straight.has(node) ? buses.get(dest.context)?.input : undefined
  const wrapped = proto as unknown as { connect: Wire; disconnect: Wire }
  wrapped.connect = function (dest, ...rest) {
    const input = inputOf(this, dest)
    if (!input) return connect.call(this, dest, ...rest)
    connect.call(this, input, ...rest)
    return dest
  }
  wrapped.disconnect = function (...args) {
    const input = args.length ? inputOf(this, args[0]) : undefined
    return input ? disconnect.call(this, input, ...args.slice(1)) : disconnect.apply(this, args)
  }
}
/** Lets a node reach the speakers without the effects. */
export function skipAudioBus<T extends AudioNode>(node: T): T { straight.add(node); return node }

export function joinAudioBus(ctx: AudioContext) {
  if (!installed || typeof ctx.createGain !== 'function') return
  const input = ctx.createGain(), dry = skipAudioBus(ctx.createGain())
  input.connect(dry); dry.connect(ctx.destination)
  const bus: Bus = { ctx, input, dry }
  buses.set(ctx, bus)
  if (current) apply(bus, current)
}

/** The low-pass's cutoff (Hz) for a muffle of 0 to 1. */
export const muffleCutoff = (muffle: number, top = 20000) => Math.min(top, 20000 * Math.pow(0.016, Math.max(0, Math.min(1, muffle))))

// a room's answer: noise dying away
function room(ctx: AudioContext, seconds: number) {
  const n = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(2, n, ctx.sampleRate)
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6) }
  return buf
}
function build(bus: Bus) {
  const { ctx } = bus, gain = (v: number) => { const g = ctx.createGain(); g.gain.value = v; return g }
  const gate = gain(0), low = ctx.createBiquadFilter(), out = skipAudioBus(gain(1))
  low.type = 'lowpass'; low.Q.value = 0.5; low.frequency.value = ctx.sampleRate / 2
  bus.input.connect(gate)
  // the distortion, beside the clean sound
  const clean = gain(1), shape = gain(0), shaper = ctx.createWaveShaper(), curve = new Float32Array(1025)
  for (let i = 0; i < curve.length; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 7) * 0.5 }
  shaper.curve = curve
  gate.connect(clean); clean.connect(low); gate.connect(shaper); shaper.connect(shape); shape.connect(low)
  // the sway: a short delay whose length goes up and down
  const delay = ctx.createDelay(0.1), sway = gain(0), lfo = ctx.createOscillator()
  delay.delayTime.value = 0.012; lfo.frequency.value = 0.9
  lfo.connect(sway); sway.connect(delay.delayTime); lfo.start()
  low.connect(delay); delay.connect(out)
  const back = ctx.createDelay(1), again = gain(0.42), echo = gain(0)
  back.delayTime.value = 0.31
  delay.connect(back); back.connect(again); again.connect(back); back.connect(echo); echo.connect(out)
  const conv = ctx.createConvolver(), verb = gain(0)
  conv.buffer = room(ctx, 2.2)
  delay.connect(conv); conv.connect(verb); verb.connect(out)
  out.connect(ctx.destination)
  return { gate, low, shape, clean, sway, echo, verb }
}
function apply(bus: Bus, fx: BusFx | null) {
  const { ctx } = bus, at = ctx.currentTime
  if (ctx.state === 'closed') { buses.delete(ctx); return }
  if (!fx && !bus.fx) return
  const f = bus.fx ??= build(bus)
  const to = (p: AudioParam, v: number, k = 0.12) => { p.cancelScheduledValues(at); p.setTargetAtTime(v, at, k) }
  const v = fx ?? { muffle: 0, echo: 0, reverb: 0, drive: 0, wobble: 0 }
  to(f.low.frequency, muffleCutoff(v.muffle, ctx.sampleRate / 2)); to(f.clean.gain, 1 - v.drive * 0.75); to(f.shape.gain, v.drive * 0.7)
  to(f.sway.gain, v.wobble * 0.004); to(f.echo.gain, v.echo * 0.55); to(f.verb.gain, v.reverb * 0.5)
  to(bus.dry.gain, fx ? 0 : 1); to(f.gate.gain, fx ? 1 : 0)
}
/** The effects over the whole game (null: none). */
export function setAudioBusFx(fx: BusFx | null) {
  if (!fx && !current) return
  if (fx && current && (Object.keys(fx) as (keyof BusFx)[]).every(k => Math.abs(fx[k] - current![k]) < 0.004)) return
  current = fx && { ...fx }
  buses.forEach(b => apply(b, current))
}
