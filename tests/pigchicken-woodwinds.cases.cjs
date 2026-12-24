// The Fagote, the Oboé and the Clarinete: the Registros scale (the register key: the leque of one octave, bands by the
// aim's reach, each band's jump counted in the zone's degrees), the items as the plan set them, their recorded banks in
// pp, mf and ff, and a register jump in the hands (tied with the Ligadura). docs/mechanics/patio/woodwinds.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadTs } = require('./helpers/music.cjs')
const { DEFAULT_ITEMS, INSTRUMENT_IDS, INSTRUMENT_WEAPON, registersOf } = loadTs('lib/pigchicken/items.ts')
const { INSTRUMENT_SCALES, REGISTER_FROM_DEFAULT, cleanRegisters, registerSteps } = loadTs('lib/pigchicken/instrument-scales.ts')
const { BASSOON_BANK } = loadTs('lib/pigchicken/bassoon-samples.ts')
const { OBOE_BANK } = loadTs('lib/pigchicken/oboe-samples.ts')
const { CLARINET_BANK } = loadTs('lib/pigchicken/clarinet-samples.ts')
const { WIND_LAYERS, windFiles, windPick } = loadTs('lib/pigchicken/wind-samples.ts')
const { VOICE_LABELS } = loadTs('lib/pigchicken/synth.ts')
const { shotClass } = loadTs('lib/pigchicken/souls.ts')
const { slideBend } = loadTs('lib/pigchicken/sustain-note.ts')
const { DEFAULT_SCALES } = loadTs('lib/pigchicken/scale-params.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const ROOT = path.join(__dirname, '..')
const UP = -Math.PI / 2, DOWN = Math.PI / 2
const cMajor = { zone: { root: 60, scale: 'major' }, degreeOf: () => 0, walk: m => m }
const q = (angle, reach, registers, octave = 0) => ({ angle, reach, set: 'scale', octave, span: 2, registers })

test('a register jump counted in the zone\'s degrees: an octave is the scale\'s notes, a fifth and a sixth the nearest', () => {
  assert.equal(registerSteps(12, 7), 7)
  assert.equal(registerSteps(19, 7), 11, 'an octave and a fifth')
  assert.equal(registerSteps(9, 7), 5, 'a sixth')
  assert.equal(registerSteps(12, 5), 5)
  assert.equal(registerSteps(7, 5), 3, 'a fifth on the pentatonic')
  assert.equal(registerSteps(9, 5), 4, 'a sixth on the pentatonic')
  assert.deepEqual(cleanRegisters({ bands: 9, jump: 0, jump2: 99 }), { bands: 3, jump: 1, jump2: 24 })
  assert.deepEqual(cleanRegisters(undefined), { bands: 2, jump: 12, jump2: 12 })
})

test('Registros: one octave of the zone\'s scale, in bands by the aim\'s reach; the note stays in key', () => {
  const s = INSTRUMENT_SCALES.registers
  assert.equal(s.label, 'Registros')
  assert.deepEqual({ registerFrom: s.shape.registerFrom, registerFrom2: s.shape.registerFrom2 }, REGISTER_FROM_DEFAULT)
  assert.equal(DEFAULT_SCALES.registers.registerFrom, 0.45)
  // the Fagote's and the Oboé's: two bands an octave apart (C major, octave 0: G3 to F4, then G4 to F5)
  const oct = { bands: 2, jump: 12, jump2: 12 }
  const lay = s.layout(cMajor, { octave: 0, registers: oct })
  assert.equal(lay.lanes, 7)
  assert.deepEqual(lay.bands[0].notes, [55, 57, 59, 60, 62, 64, 65])
  assert.deepEqual(lay.bands[1].notes, [67, 69, 71, 72, 74, 76, 77])
  // how high the aim points picks the leaf; its reach the band
  assert.equal(s.noteFor(cMajor, q(DOWN, 0.2, oct)), 55)
  assert.equal(s.noteFor(cMajor, q(UP, 0.2, oct)), 65)
  assert.equal(s.noteFor(cMajor, q(UP, 0.8, oct)), 77)
  assert.equal(s.noteFor(cMajor, q(0, 0.44, oct)), 60)
  assert.equal(s.noteFor(cMajor, q(0, 0.46, oct)), 72)
  assert.equal(s.cellAt(cMajor, q(0, 0.2, oct)), 'g3:0')
  assert.equal(s.cellAt(cMajor, q(0, 0.9, oct)), 'g3:1')
  // the Clarinete's: an octave and a fifth, then a sixth more (its odd harmonics: 1, 3 and 5)
  const cl = { bands: 3, jump: 19, jump2: 9 }
  const three = s.layout(cMajor, { octave: 0, registers: cl })
  assert.deepEqual(three.bands.map(b => b.notes[0]), [55, 74, 83], 'G3, D5, B5')
  assert.deepEqual(three.bands.map(b => b.notes[3]), [60, 79, 88], 'C4, G5, E6')
  // B3 an octave and a fifth up in degrees is F♯… no: F5, in C major (the diminished fifth keeps it in key)
  assert.equal(three.bands[1].notes[2], 77)
  assert.deepEqual([0.2, 0.6, 0.9].map(r => s.bandAt(r, 3)), [0, 1, 2])
  assert.deepEqual(s.bandEdges(1, 3), [0.45, 0.75])
  assert.deepEqual(s.bandEdges(1, 2), [0.45, 1])
  assert.deepEqual(s.reachSpan(cMajor, q(0, 0.2, cl)), [0, 0.45])
  // a pentatonic zone: an octave is 5 degrees, the fifth 3
  const penta = { zone: { root: 60, scale: 'majorPenta' }, degreeOf: () => 0 }
  const p = s.layout(penta, { octave: 0, registers: cl })
  assert.deepEqual(p.bands[0].notes, [55, 57, 60, 62, 64])
  assert.deepEqual(p.bands[1].notes.slice(0, 2), [74, 76])
  // one band: the leque of one octave alone
  assert.equal(s.layout(cMajor, { octave: 0, registers: { bands: 1, jump: 12, jump2: 12 } }).bands.length, 1)
})

test('a held note slides inside its band: the band\'s edges are the slide\'s ends', () => {
  assert.equal(slideBend(0.2, 0.45, 3, 0, 0.45), 3)
  assert.ok(Math.abs(slideBend(0.2, 0, 3, 0, 0.45) + 3) < 1e-9)
  assert.ok(Math.abs(slideBend(0.6, 0.675, 3, 0.45, 0.75) - 1.5) < 1e-9)
  // past its edges it stays at the end; the whole radius by default, as before
  assert.equal(slideBend(0.2, 0.9, 3, 0, 0.45), 3)
  assert.equal(slideBend(0.5, 1, 2), 2)
  assert.equal(slideBend(0.5, 0.75, 2), 1)
})

test('the three items as the plan set them: Nota sustentada, Ligadura, Fôlego, Slide máximo, Recuo, register key', () => {
  const want = {
    bassoon: { name: 'Fagote', octave: -1, breath: 12, slideMax: 0.5, recoilPush: 180, bands: 2, jump: 12 },
    oboe: { name: 'Oboé', octave: 1, breath: 20, slideMax: 0.5, recoilPush: 120, bands: 2, jump: 12 },
    clarinet: { name: 'Clarinete', octave: 0, breath: 16, slideMax: 3, recoilPush: 140, bands: 3, jump: 19 },
  }
  for (const [id, w] of Object.entries(want)) {
    const d = DEFAULT_ITEMS[id]
    assert.ok(INSTRUMENT_IDS.includes(id))
    assert.equal(d.name, w.name)
    assert.equal(d.voice, id)
    assert.equal(VOICE_LABELS[id], w.name)
    assert.equal(INSTRUMENT_WEAPON[id], 'rifle')
    assert.equal(d.instrument && d.sustain && d.legato, true)
    assert.deepEqual(d.scales, ['registers'])
    assert.equal(d.octave, w.octave)
    assert.equal(d.breath, w.breath)
    assert.equal(d.slideMax, w.slideMax)
    assert.equal(d.recoilPush, w.recoilPush)
    assert.equal(registersOf(d).bands, w.bands)
    assert.equal(registersOf(d).jump, w.jump)
    assert.equal(d.pivotAt, 'mouth')
    assert.equal(shotClass(id), 'wind')
    assert.equal(shotClass(null, id), 'wind')
  }
  assert.equal(DEFAULT_ITEMS.clarinet.registerJump2, 9)
  // the Oboé: a late vibrato that grows
  assert.deepEqual([DEFAULT_ITEMS.oboe.vibratoDepth, DEFAULT_ITEMS.oboe.vibratoDelay], [12, 0.4])
  // brooding each goes down to its low register, gliding it sways wide and slow
  for (const [id, octave] of [['oboe', 0], ['bassoon', -2], ['clarinet', -1]]) {
    const d = DEFAULT_ITEMS[id]
    assert.equal(d.octave - octave, 1, id)
    assert.deepEqual(d.stances.brood.set, [{ key: 'octave', value: octave }], id)
    assert.deepEqual(d.stances.glide.set, [{ key: 'vibratoDepth', value: 28 }, { key: 'vibratoRate', value: 4 }], id)
  }
  // any other instrument can play on the Registros: it gets two bands an octave apart
  assert.deepEqual(registersOf(DEFAULT_ITEMS.flute), { bands: 2, jump: 12, jump2: 12 })
})

test('recorded banks: pp, mf and ff, one recording every minor third, loops inside each file, about 1 MB each', () => {
  for (const [bank, id, lo, hi] of [[BASSOON_BANK, 'bassoon', 34, 73], [OBOE_BANK, 'oboe', 58, 91], [CLARINET_BANK, 'clarinet', 50, 95]]) {
    const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/samples', bank.folder, 'manifest.json'), 'utf8'))
    const byFile = new Map(manifest.recordings.map(r => [r.file, r]))
    for (const layer of WIND_LAYERS) {
      const list = bank.layers[layer]
      assert.ok(list.length >= 10, `${id} ${layer}`)
      list.forEach(s => {
        assert.ok(s.midi >= lo && s.midi <= hi && (s.midi - lo) % 3 === 0, `${id} ${layer} ${s.midi}`)
        const r = byFile.get(`${id}-${layer}-${s.midi}.wav`)
        assert.ok(r, `${id}-${layer}-${s.midi} in the manifest`)
        assert.equal(r.cents, s.cents)
        assert.equal(r.loop_start, s.loopStart)
        assert.equal(r.loop_end, s.loopEnd)
        assert.ok(Math.abs(s.cents) < 60)
        assert.ok(s.loopStart >= 0.35 && s.loopEnd - s.loopStart >= 0.25 && s.loopEnd < r.seconds - 0.1, `loop of ${id} ${layer} ${s.midi}`)
      })
    }
    let bytes = 0
    for (const file of windFiles(bank)) for (const ext of ['ogg', 'm4a']) {
      const at = path.join(ROOT, 'public/samples', `${file}.${ext}`)
      assert.ok(fs.existsSync(at), `${file}.${ext}`)
      if (ext === 'ogg') bytes += fs.statSync(at).size
    }
    assert.ok(bytes < 1.1e6, `about 1 MB for the ${id} (${(bytes / 1e6).toFixed(2)} MB)`)
    // a soft note plays the pp recording, a loud one the ff, inside the instrument's register
    const mid = bank.layers.ff[Math.floor(bank.layers.ff.length / 2)].midi
    assert.deepEqual(windPick(bank, mid, 0.1).parts.map(p => p.layer), ['pp'])
    assert.deepEqual(windPick(bank, mid, 1).parts.map(p => p.layer), ['ff'])
  }
})

test('the Clarinete in the hands: Atirar held, the aim going out jumps register, tied (no new attack)', () => {
  const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
  const c = createCombat()
  c.setItems({ ...DEFAULT_ITEMS, clarinet: { ...DEFAULT_ITEMS.clarinet, quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, aimAssist: 0, tremolo: 0 } })
  const held = []
  c.setMusicOut({
    note() {},
    hold: (voice, midi, vib, vel, legato) => { const h = { voice, midi, legato: !!legato, stopped: null }; held.push(h); return { setPitch() {}, setVolume() {}, stop: f => { h.stopped = f ?? 0.25 } } },
    drum() {},
  })
  c.give('clarinet')
  const step = (fire, pressed) => c.step(0.016, body, { x: 0, y: -40 }, { x: 20, y: -40 }, 0, { fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  c.setAimReach(0.2, 'point')
  step(true, true)
  for (let i = 0; i < 5; i++) step(true, false)
  c.setAimReach(0.6, 'point')
  for (let i = 0; i < 5; i++) step(true, false)
  assert.equal(held.length, 2)
  assert.equal(held[0].voice, 'clarinet')
  // (the first zone, C major pentatonic: C4 in the chalumeau, then an octave and a fifth up in its degrees, G5)
  assert.deepEqual(held.map(h => h.midi - held[0].midi), [0, 19])
  assert.equal(held[0].legato, false)
  assert.equal(held[1].legato, true)
  assert.ok(held[0].stopped !== null)
})
