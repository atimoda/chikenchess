// Synth de mão (lib/pigchicken/hand-synth.ts, hand-synth-voice.ts, combat.ts): the Synth's numbers and the patch the
// voice plays from them, the item and its table of stances (which shape the sound, not its loudness), the patch that
// goes with each note in the combat, and a held note following her from one stance to the next.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const H = loadTs('lib/pigchicken/hand-synth.ts')
const V = loadTs('lib/pigchicken/hand-synth-voice.ts')
const S = loadTs('lib/pigchicken/stance-dynamics.ts')
const I = loadTs('lib/pigchicken/items.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS } = I

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, msg ?? `${a} ≈ ${b}`)

test('the patch: each number in the units of the sound', () => {
  const p = H.synthPatch(H.SYNTH_DEFAULT, 0.5)
  near(p.cutoff, H.CUTOFF_OCTAVES * 0.55)
  near(p.env, H.ENV_OCTAVES * 0.3)
  assert.equal(p.lfoCents, 0, 'no LFO standing still')
  assert.equal(p.detune, 8)
  near(p.sub, 0.2)
  assert.equal(p.drive, 1, 'no drive: the oscillators reach it as they are')
  near(p.echo, 0.15)
  assert.deepEqual(H.SYNTH_PATCH, p, 'a note with no patch of its own plays the default sound')
  // the ends of every slider
  const lo = H.synthPatch({ synthCutoff: 0, synthReso: 0, synthEnv: 0, synthLfoDepth: 0, synthLfoRate: 0.25, synthDetune: 0, synthSub: 0, synthDrive: 0, synthDelay: 0 }, 0.5)
  const hi = H.synthPatch({ synthCutoff: 100, synthReso: 100, synthEnv: 100, synthLfoDepth: 100, synthLfoRate: 8, synthDetune: 50, synthSub: 100, synthDrive: 100, synthDelay: 100 }, 0.5)
  assert.deepEqual([lo.cutoff, lo.q, lo.env, lo.lfoCents, lo.detune, lo.sub, lo.drive, lo.echo], [0, H.RESO_Q_MIN, 0, 0, 0, 0, 1, 0])
  assert.deepEqual([hi.cutoff, hi.q, hi.env, hi.lfoCents, hi.detune, hi.sub, hi.drive, hi.echo], [H.CUTOFF_OCTAVES, H.RESO_Q_MAX, H.ENV_OCTAVES, 1200 * H.LFO_OCTAVES, 50, 1, H.DRIVE_MAX, 1])
  // numbers out of range or broken stay inside
  const odd = H.synthPatch({ ...H.SYNTH_DEFAULT, synthCutoff: 900, synthReso: -5, synthDelay: NaN, synthDetune: 999 }, 0.5)
  assert.deepEqual([odd.cutoff, odd.q, odd.echo, odd.detune], [H.CUTOFF_OCTAVES, H.RESO_Q_MIN, 0, 100])
})

test('the resonance grows faster near the top of its slider', () => {
  const q = r => H.synthPatch({ ...H.SYNTH_DEFAULT, synthReso: r }, 0.5).q
  for (let r = 10; r <= 100; r += 10) assert.ok(q(r) > q(r - 10), `${r}%`)
  assert.ok(q(50) - q(0) < q(100) - q(50))
})

test('the LFO and the echo keep the zone\'s time', () => {
  // 120 BPM: a beat is half a second
  const at = (rate, spb) => H.synthPatch({ ...H.SYNTH_DEFAULT, synthLfoRate: rate }, spb)
  near(at(1, 0.5).lfoHz, 2)
  near(at(4, 0.5).lfoHz, 8, 'sixteenths at 120 BPM')
  near(at(4, 0.6).lfoHz, 4 / 0.6, 'slower at 100 BPM')
  near(at(2, 0.5).echoTime, H.ECHO_BEATS * 0.5, 'the echo: a dotted eighth')
  near(at(2, 0.6).echoTime, H.ECHO_BEATS * 0.6)
  assert.equal(at(2, 9).echoTime, H.ECHO_MAX)
  assert.equal(at(2, 0.01).echoTime, H.ECHO_MIN)
  // no tempo given: 120 BPM
  near(at(2, 0).lfoHz, 4)
  near(at(2, NaN).echoTime, H.ECHO_BEATS * 0.5)
})

test('the filter\'s cutoff sits over the note, whatever the note', () => {
  near(H.cutoffHz(220, 0), 220, 'shut: the note\'s fundamental')
  near(H.cutoffHz(220, 1), 440)
  near(H.cutoffHz(440, 3), 3520)
  assert.equal(H.cutoffHz(880, H.CUTOFF_OCTAVES), H.CUTOFF_MAX, 'never over the top')
  assert.equal(H.cutoffHz(20, 0), H.CUTOFF_MIN)
  assert.equal(H.synthOpen({ synthCutoff: 55 }), 0.55)
  assert.equal(H.synthOpen({ synthCutoff: 400 }), 1)
})

test('the levels after the resonance and the drive keep the note where it was', () => {
  assert.equal(H.resoLevel(H.RESO_Q_MIN), 1)
  assert.ok(H.resoLevel(H.RESO_Q_MAX) < 0.7 && H.resoLevel(H.RESO_Q_MAX) > 0.5)
  assert.equal(H.driveLevel(1), 1)
  // the peak out of the drive, times its level, never goes over the one with no drive (a little under: a driven
  // wave is fuller)
  const peak = drive => Math.tanh(Math.min(H.DRIVE_K, H.DRIVE_K * H.DRIVE_IN * drive)) * H.driveLevel(drive)
  for (const d of [2, 5, H.DRIVE_MAX]) assert.ok(peak(d) < peak(1) && peak(d) > 0.7 * peak(1), `drive ${d}`)
})

test('the item: Sintetizadores on the pistol\'s sheet, a held note, every stance Forte', () => {
  const d = DEFAULT_ITEMS.handsynth
  assert.ok(I.INSTRUMENT_IDS.includes('handsynth'))
  assert.ok(I.RACK_ITEM_IDS.includes('handsynth'))
  assert.equal(I.INSTRUMENT_WEAPON.handsynth, 'pistol')
  assert.equal(d.instrument, true)
  assert.equal(d.voice, H.SYNTH_VOICE)
  assert.equal(d.family, 'Sintetizadores')
  assert.equal(d.sustain, true)
  assert.equal(d.legato, true)
  assert.equal(d.breath, 0, 'no breath to spend')
  assert.deepEqual([d.volMin, d.volMax], [1, 1], 'the aim\'s distance does not change its loudness either')
  assert.ok(d.handOn && d.backOn, 'held in both wings')
  // its own sound is the default one
  for (const k of H.SYNTH_KEYS) assert.equal(d[k], H.SYNTH_DEFAULT[k], k)
  // the stances: all Forte (the loudness the instrument has without the dynamics), and only the Synth's numbers
  for (const s of S.STANCES) {
    assert.equal(d.stances[s].dyn, 'f', s)
    assert.equal(S.dynamicGain(d.stances[s].dyn), 1)
    for (const e of d.stances[s].set) {
      assert.ok(H.isSynthKey(e.key), `${s}.${e.key}`)
      const m = I.stanceParamMeta(e.key)
      assert.ok(e.value >= m.min && e.value <= m.max, `${s}.${e.key} inside the panel's limits`)
    }
  }
  assert.deepEqual(d.stances.idle.set, [], 'standing still: the item\'s own sound')
  for (const s of S.STANCES.filter(s => s !== 'idle')) assert.ok(d.stances[s].set.length > 0, `${s} changes the sound`)
})

test('the table: shut brooding, opening as she moves, everything open in the slide', () => {
  const d = DEFAULT_ITEMS.handsynth
  const at = (s, k) => S.stanceItem(d, s)[k]
  const open = ['brood', 'crouch', 'glide', 'idle', 'walk', 'run', 'jump', 'fly', 'slide'].map(s => at(s, 'synthCutoff'))
  assert.ok(open.every((v, i) => i === 0 || v > open[i - 1]), `the filter opens stance by stance: ${open}`)
  assert.equal(at('slide', 'synthCutoff'), 100)
  assert.ok(at('brood', 'synthSub') > at('idle', 'synthSub'), 'brooding: the lower square')
  // the LFO comes in moving, faster running
  assert.equal(at('crouch', 'synthLfoDepth'), 0)
  assert.ok(at('crouchWalk', 'synthLfoDepth') > 0 && at('crouchRun', 'synthLfoDepth') > at('crouchWalk', 'synthLfoDepth'))
  assert.ok(at('crouchRun', 'synthLfoRate') > at('crouchWalk', 'synthLfoRate'))
  assert.ok(at('run', 'synthLfoRate') > at('walk', 'synthLfoRate'))
  assert.ok(at('jump', 'synthEnv') > at('idle', 'synthEnv'), 'jumping snaps')
  for (const s of ['glide', 'fly']) {
    assert.ok(at(s, 'synthDetune') > at('idle', 'synthDetune'), `${s}: the oscillators apart`)
    assert.ok(at(s, 'synthDelay') > at('idle', 'synthDelay'), `${s}: into the echo`)
  }
  assert.ok(at('slide', 'synthDrive') > 0 && at('idle', 'synthDrive') === 0, 'the drive only in the slide')
  // a stance leaves the rest of the item alone
  assert.equal(at('slide', 'noteLen'), d.noteLen)
  assert.equal(at('slide', 'pellets'), d.pellets)
})

test('every instrument has the Synth\'s numbers, and a stance may change them', () => {
  for (const k of H.SYNTH_KEYS) {
    assert.ok(S.STANCE_PARAMS.includes(k), k)
    const m = I.stanceParamMeta(k)
    assert.equal(m.group, 'Synth')
    assert.ok(H.SYNTH_DEFAULT[k] >= m.min && H.SYNTH_DEFAULT[k] <= m.max)
    for (const id of [...I.WEAPON_IDS, ...I.INSTRUMENT_IDS]) assert.equal(DEFAULT_ITEMS[id][k], H.SYNTH_DEFAULT[k], `${id}.${k}`)
  }
  // the other instruments' tables do not touch them
  for (const id of I.INSTRUMENT_IDS.filter(id => id !== 'handsynth')) for (const s of S.STANCES) assert.ok(!DEFAULT_ITEMS[id].stances[s].set.some(e => H.isSynthKey(e.key)), `${id} ${s}`)
})

test('the defaults file keeps the Synth\'s numbers and its table, and a save of them comes back inside the limits', () => {
  const file = I.itemsDefaultsFile(DEFAULT_ITEMS)
  assert.equal(file.handsynth.synthCutoff, 55)
  assert.equal(file.handsynth.voice, 'handSynth')
  assert.deepEqual(file.handsynth.stances, DEFAULT_ITEMS.handsynth.stances)
  assert.equal(I.itemsFileProblem(file), null)
  const stances = structuredClone(file.handsynth.stances)
  stances.idle = { dyn: 'mp', set: [{ key: 'synthCutoff', value: 500 }, { key: 'synthLfoRate', value: 0 }, { key: 'synthNope', value: 3 }] }
  const back = I.itemsOver({ ...file, handsynth: { ...file.handsynth, synthReso: 80, synthDetune: 999, stances }, flute: { ...file.flute, voice: 'handSynth', synthDrive: 40 } })
  assert.equal(back.handsynth.synthReso, 80)
  assert.equal(back.handsynth.synthDetune, 50, 'clamped to the panel\'s limit')
  assert.equal(back.handsynth.stances.idle.dyn, 'mp', 'a stance of the Synth can still change the loudness')
  assert.deepEqual(back.handsynth.stances.idle.set, [{ key: 'synthCutoff', value: 100 }, { key: 'synthLfoRate', value: 0.25 }])
  assert.equal(back.flute.voice, 'handSynth', 'any instrument can play through the Synth')
  assert.equal(back.flute.synthDrive, 40)
})

// ---------- in the combat ----------
const input = (fire, pressed = fire) => ({ fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 })
const QUIET = { quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, spreadMove: 0, spreadAir: 0, aimAssist: 0, tremolo: 0, mag: 999 }
function rig(item, patch = {}) {
  const c = createCombat(), played = [], held = []
  c.setItems({ ...DEFAULT_ITEMS, [item]: { ...DEFAULT_ITEMS[item], ...QUIET, ...patch } })
  c.give(item)
  c.setMusicOut({
    note: (voice, midi, at, len, vel, fade, vib) => { played.push({ voice, midi, vel, vib }) },
    hold: (voice, midi, vib, vel, legato) => {
      const h = { voice, midi, vel, vib, legato: !!legato, patches: [], volumes: [], stopped: false }
      held.push(h)
      return { setPitch() {}, setVolume: v => h.volumes.push(v), setPatch: p => h.patches.push(p), stop() { h.stopped = true } }
    },
    drum: () => {},
  })
  c.setAimReach(0.5, 'point')
  const step = (body, fire, pressed = fire) => c.step(0.016, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0, ...body }, { x: 0, y: -40 }, { x: 20, y: -40 }, 0, input(fire, pressed), [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  const rest = body => { for (let k = 0; k < 40; k++) step(body, false, false) }
  return { c, played, held, step, rest }
}
const patchIn = (c, stance) => H.synthPatch(S.stanceItem(DEFAULT_ITEMS.handsynth, stance), c.music.secondsPerBeat())

test('combat: a note brings the patch of her stance, at the same loudness in every stance', () => {
  const r = rig('handsynth')
  const bodies = { idle: { state: 'idle' }, brood: { state: 'brood' }, crouch: { state: 'crouch' }, crouchRun: { state: 'crouch', vx: 80, run: true }, run: { state: 'run', vx: 300 }, jump: { state: 'jump', vy: -200 }, fly: { state: 'fly', vy: -200 }, glide: { state: 'fly', vy: 80 }, slide: { state: 'slide', vx: 400 } }
  const vels = []
  for (const [stance, body] of Object.entries(bodies)) {
    const n = r.held.length
    // (Correr held is a bind, not part of the body)
    const { run, ...b } = body
    r.c.step(0.016, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0, ...b }, { x: 0, y: -40 }, { x: 20, y: -40 }, 0, { ...input(true, true), moves: { ...S.NO_MOVES, run: !!run } }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
    assert.equal(r.c.stance, stance)
    assert.equal(r.held.length, n + 1, `${stance}: one held note`)
    const h = r.held[n]
    assert.equal(h.voice, 'handSynth')
    assert.deepEqual(h.vib.synth, patchIn(r.c, stance), stance)
    vels.push(h.vel)
    assert.equal(r.c.dynamic, 'f')
    near(r.c.synthOpen, S.stanceItem(DEFAULT_ITEMS.handsynth, stance).synthCutoff / 100)
    r.rest(b)
  }
  assert.ok(vels.every(v => Math.abs(v - vels[0]) < 1e-9), `the same loudness: ${vels}`)
  // shut brooding, open in the slide
  const cut = Object.keys(bodies).map(s => patchIn(r.c, s).cutoff)
  assert.ok(cut[1] < cut[0] && cut[0] < cut[cut.length - 1])
})

test('combat: a held note follows her from one stance to the next, its loudness unchanged', () => {
  const r = rig('handsynth')
  r.step({ state: 'idle' }, true, true)
  assert.equal(r.held.length, 1)
  const h = r.held[0]
  for (let k = 0; k < 10; k++) r.step({ state: 'idle' }, true, false)
  assert.ok(h.patches.every(p => JSON.stringify(p) === JSON.stringify(patchIn(r.c, 'idle'))), 'standing still: its own patch, nothing new')
  const before = h.patches.length
  // she crouches with the note held: it glides to the crouched sound, once
  for (let k = 0; k < 10; k++) r.step({ state: 'crouch' }, true, false)
  assert.equal(h.patches.length, before + 1)
  assert.deepEqual(h.patches.at(-1), patchIn(r.c, 'crouch'))
  // then jumps, flies and slides
  r.step({ state: 'jump', vy: -300 }, true, false)
  assert.deepEqual(h.patches.at(-1), patchIn(r.c, 'jump'))
  r.step({ state: 'fly', vy: -100 }, true, false)
  assert.deepEqual(h.patches.at(-1), patchIn(r.c, 'fly'))
  r.step({ state: 'slide', vx: 400 }, true, false)
  assert.deepEqual(h.patches.at(-1), patchIn(r.c, 'slide'))
  assert.equal(r.held.length, 1, 'still the same note')
  assert.equal(h.stopped, false)
  assert.deepEqual(h.volumes, [], 'the stances did not touch its loudness')
  r.step({ state: 'slide', vx: 400 }, false, false)
  assert.equal(h.stopped, true)
})

test('combat: a stance set in the panel changes the note, and one with a dynamic changes the loudness too', () => {
  const stances = structuredClone(DEFAULT_ITEMS.handsynth.stances)
  stances.idle = { dyn: 'f', set: [{ key: 'synthCutoff', value: 5 }, { key: 'synthDrive', value: 100 }] }
  stances.crouch = { dyn: 'pp', set: [] }
  const r = rig('handsynth', { stances })
  r.step({ state: 'idle' }, true, true)
  const p = r.held[0].vib.synth
  near(p.cutoff, H.CUTOFF_OCTAVES * 0.05)
  assert.equal(p.drive, H.DRIVE_MAX)
  r.rest({ state: 'idle' })
  r.step({ state: 'crouch' }, true, true)
  near(r.held[1].vel / r.held[0].vel, S.dynamicGain('pp'))
  assert.equal(r.c.dynamic, 'pp')
  assert.deepEqual(r.held[1].vib.synth, H.synthPatch(DEFAULT_ITEMS.handsynth, r.c.music.secondsPerBeat()), 'no number set: the item\'s own sound')
})

test('combat: without the held note it plays a note per press, each with the patch of her stance', () => {
  const r = rig('handsynth', { sustain: false })
  r.step({ state: 'idle' }, true, true)
  r.rest({ state: 'idle' })
  r.step({ state: 'slide', vx: 400 }, true, true)
  assert.equal(r.held.length, 0)
  assert.equal(r.played.length, 2)
  assert.deepEqual(r.played[0].vib.synth, patchIn(r.c, 'idle'))
  assert.deepEqual(r.played[1].vib.synth, patchIn(r.c, 'slide'))
  near(r.played[0].vel, r.played[1].vel)
})

test('combat: the other instruments bring no patch; one whose Som is the Synth brings its own numbers', () => {
  const f = rig('flute')
  f.step({ state: 'idle' }, true, true)
  assert.equal(f.held[0].vib.synth, undefined)
  assert.equal(f.c.synthOpen, null)
  const s = rig('flute', { voice: 'handSynth', synthCutoff: 80 })
  s.step({ state: 'idle' }, true, true)
  assert.equal(s.held[0].voice, 'handSynth')
  near(s.held[0].vib.synth.cutoff, H.CUTOFF_OCTAVES * 0.8)
  near(s.c.synthOpen, 0.8)
  assert.equal(s.c.dynamic, 'f', 'and keeps the dynamics of its own table')
})

// ---------- the voice ----------
// a stand-in for the Web Audio nodes the voice makes: every parameter keeps what was set on it and when
function fakeAudio() {
  const made = []
  const param = (name, value = 0) => ({ name, value, sets: [], targets: [], setValueAtTime(v, t) { this.value = v; this.sets.push([v, t]) }, setTargetAtTime(v, t, c) { this.targets.push([v, t, c]) } })
  const node = (kind, params) => { const n = { kind, to: [], connect(x) { n.to.push(x) }, ...Object.fromEntries(params.map(p => [p, param(`${kind}.${p}`)])) }; made.push(n); return n }
  return {
    made,
    createOscillator: () => node('osc', ['frequency', 'detune']),
    createGain: () => node('gain', ['gain']),
    createBiquadFilter: () => node('filter', ['frequency', 'detune', 'Q']),
    createWaveShaper: () => node('shaper', []),
    createDelay: () => node('delay', ['delayTime']),
  }
}

test('the voice: two sawtooths apart, the lower square, the filter over the note, and one echo for the context', () => {
  const a = fakeAudio(), out = { kind: 'out' }, tap = { kind: 'tap', to: [], connect(x) { this.to.push(x) } }, dest = { kind: 'dest' }
  const p = H.synthPatch({ ...H.SYNTH_DEFAULT, synthDetune: 12, synthLfoDepth: 40, synthLfoRate: 4 }, 0.5)
  const n = V.buildHandSynth(a, { out, tap, dest }, 220, 1, p)
  assert.equal(n.sources.length, 4, 'two sawtooths, the square and the LFO')
  const oscs = a.made.filter(x => x.kind === 'osc')
  assert.deepEqual(oscs.map(o => o.type), ['sawtooth', 'sawtooth', 'square', 'sine'])
  assert.deepEqual(oscs.slice(0, 2).map(o => o.detune.value), [-12, 12])
  assert.deepEqual(oscs.slice(0, 3).map(o => o.frequency.value), [220, 220, 110])
  near(oscs[3].frequency.value, 8)
  assert.deepEqual(n.pitched.map(([, r]) => r), [1, 1, 0.5], 'a slide moves the three of them')
  const filters = a.made.filter(x => x.kind === 'filter')
  const lp = filters[0]
  assert.equal(lp.type, 'lowpass')
  near(lp.frequency.value, H.cutoffHz(220, p.cutoff))
  near(lp.Q.value, p.q)
  // the envelope: open at the start, closing onto the cutoff
  near(lp.detune.value, 1200 * p.env)
  assert.deepEqual(lp.detune.targets.map(t => t[0]), [0])
  // the echo: made once, fed from after the note's envelope, sounding into the destination
  const delays = a.made.filter(x => x.kind === 'delay')
  assert.equal(delays.length, 1)
  near(delays[0].delayTime.value, p.echoTime)
  assert.equal(tap.to.length, 1)
  near(tap.to[0].gain.value, p.echo)
  assert.ok(a.made.some(x => x.to.includes(dest)))
  V.buildHandSynth(a, { out, tap, dest }, 330, 2, p)
  assert.equal(a.made.filter(x => x.kind === 'delay').length, 1, 'the second note shares it')
})

test('the voice: a sounding note glides to another patch, the envelope left alone', () => {
  const a = fakeAudio(), tap = { to: [], connect(x) { this.to.push(x) } }
  const from = H.synthPatch(H.SYNTH_DEFAULT, 0.5), to = H.synthPatch({ ...H.SYNTH_DEFAULT, synthCutoff: 100, synthReso: 80, synthLfoDepth: 50, synthLfoRate: 8, synthDetune: 35, synthSub: 90, synthDrive: 70, synthDelay: 60 }, 0.5)
  const n = V.buildHandSynth(a, { out: {}, tap, dest: {} }, 220, 0, from)
  const [o1, o2, , lfo] = a.made.filter(x => x.kind === 'osc'), lp = a.made.find(x => x.kind === 'filter' && x.type === 'lowpass' && x.Q.sets.length)
  const envTargets = lp.detune.targets.length
  n.setPatch(to, 3)
  const last = prm => prm.targets.at(-1)
  assert.deepEqual(last(o1.detune), [-35, 3, V.PATCH_GLIDE])
  assert.deepEqual(last(o2.detune), [35, 3, V.PATCH_GLIDE])
  near(last(lp.frequency)[0], H.cutoffHz(220, to.cutoff))
  near(last(lp.Q)[0], to.q)
  near(last(lfo.frequency)[0], 16)
  near(last(tap.to[0].gain)[0], 0.6)
  assert.equal(lp.detune.targets.length, envTargets, 'the envelope is the note\'s start only')
  // every gain that depends on the patch moved
  const moved = a.made.filter(x => x.kind === 'gain' && x.gain.targets.length).length
  assert.equal(moved, 6, 'the square, the drive in and out, the resonance\'s level, the LFO\'s depth and the echo\'s send')
})

test('a zombie answers a note played out of tune (a low level of the keys) with a note there is', t => {
  const { createConductor } = loadTs('lib/pigchicken/music.ts')
  const m = createConductor()
  assert.equal(m.walk(63.7, 2, 'chord'), m.walk(64, 2, 'chord')); assert.equal(m.walk(63.7, 2, 'scale'), m.walk(64, 2, 'scale'))
  // (the drift of a low level follows the clock of the page)
  let now = 1000; t.mock.method(performance, 'now', () => now)
  const c = createCombat(), sung = [], played = []
  c.setMusicOut({ note: (voice, midi) => (voice === 'hum' ? sung : played).push(midi), hold: (_, midi) => { played.push(midi); return { stop() {}, setPitch() {}, setVel() {}, setPatch() {} } }, drum() {} })
  c.setInstrumentDex('p1', [0, 0, 0, 0]); c.give('handsynth'); c.addTrainingZombie(260, 50)
  const body = { x: 0, y: 50, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }, at = { x: 20, y: 0 }
  for (let i = 0; i < 400 && !sung.length; i++) {
    now += 16; const on = i % 20 < 4
    c.step(0.016, body, at, at, 0, { fire: on, firePressed: i % 20 === 0, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 50, () => {}, { peckOrigin: at })
  }
  assert.ok(played.some(n => Number.isFinite(n) && n % 1), 'the notes are out of tune')
  assert.ok(sung.length > 0 && sung.every(Number.isInteger), String(sung))
})

test('every press sounds, at any level of the instrument: fast clicks never lock it', () => {
  const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }, at = { x: 20, y: -40 }
  for (const id of ['handsynth', 'trumpet', 'ebass']) for (const level of [0, 5]) {
    const c = createCombat()
    let played = 0
    const held = () => { played++; return { stop() {}, setPitch() {}, setVolume() {}, setPatch() {} } }
    c.setMusicOut({ note: held, hold: held, drum() {} })
    c.setInstrumentDex('p1', [level, level, level, level]); c.give(id)
    for (let i = 0; i < 30; i++) {
      const before = played
      for (let f = 0; f < 9; f++) c.step(1 / 60, body, at, at, 0, { fire: f < 4, firePressed: f === 0, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: at })
      assert.ok(played > before, `${id}, level ${level}, press ${i + 1}`)
    }
  }
})

test('Níveis de habilidade: a number changed in the editor counts at the next notes', () => {
  const P = loadTs('lib/pigchicken/skill-params.ts')
  const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }, at = { x: 20, y: -40 }
  const c = createCombat()
  let notes = []
  const note = (_, midi) => { notes.push(midi); return { stop() {}, setPitch() {}, setVolume() {}, setPatch() {} } }
  c.setMusicOut({ note, hold: note, drum() {} })
  c.setInstrumentDex('p1', [3, 3, 3, 3]); c.give('handsynth')
  const clicks = () => { notes = []; for (let f = 0; f < 60; f++) c.step(1 / 60, body, at, at, 0, { fire: f % 10 < 4, firePressed: f % 10 === 0, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: at }); return notes }
  const inTune = clicks()
  assert.ok(inTune.length && inTune.every(Number.isInteger))
  const next = structuredClone(P.skillParams()); next.instruments['3'].detune = 2
  P.setSkillParams(next)
  assert.ok(clicks().some(n => n % 1), 'Avançado is out of tune now')
  P.setSkillParams(P.DEFAULT_SKILLS)
  assert.ok(clicks().every(Number.isInteger))
})
