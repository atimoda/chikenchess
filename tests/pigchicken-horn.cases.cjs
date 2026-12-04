// The Trompa: the item (Metais, Nota sustentada no clique on), its recorded horn in pp, mf and ff (which recordings a
// note plays: the Sopro gravado em camadas, the loops) and a held note in the hands. docs/mechanics/patio/horn.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadTs } = require('./helpers/music.cjs')
const { DEFAULT_ITEMS, INSTRUMENT_IDS, INSTRUMENT_WEAPON } = loadTs('lib/pigchicken/items.ts')
const { HORN_BANK } = loadTs('lib/pigchicken/horn-samples.ts')
const { LAYER_AT, LAYER_REACH, WIND_LAYERS, windCutoff, windFiles, windPick, windSampleOf } = loadTs('lib/pigchicken/wind-samples.ts')
const { VOICE_LABELS } = loadTs('lib/pigchicken/synth.ts')
const { shotClass } = loadTs('lib/pigchicken/souls.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const ROOT = path.join(__dirname, '..')

test('the Trompa: a brass instrument on the rifle\'s sheet, its own voice, the note held while Atirar is', () => {
  const d = DEFAULT_ITEMS.horn
  assert.ok(INSTRUMENT_IDS.includes('horn'))
  assert.equal(d.instrument, true)
  assert.equal(d.voice, 'horn')
  assert.equal(VOICE_LABELS.horn, 'Trompa')
  assert.equal(d.sustain, true)
  assert.equal(d.arp, 'off')
  assert.equal(INSTRUMENT_WEAPON.horn, 'rifle')
  assert.deepEqual(d.scales, ['primary', 'fifths', 'tension', 'spiral', 'harmonic'])
  // held at the mouth, like the Trompete; the shot leaves from the bell
  assert.equal(d.pivotAt, 'mouth')
  assert.ok(d.muzzleX > 50)
  assert.equal(shotClass('horn'), 'wind')
  assert.equal(shotClass(null, 'horn'), 'wind')
})

test('recorded horn: in each layer a note plays the nearest recording, tuned (the ff layer at most a semitone and a half away)', () => {
  for (let m = 36; m <= 75; m++) {
    const { sample, detune } = windSampleOf(HORN_BANK, 'ff', m)
    assert.ok(Math.abs(sample.midi - m) <= 1.5, `${m} → ${sample.midi}`)
    assert.ok(Math.abs(detune - ((m - sample.midi) * 100 - sample.cents)) < 1e-9)
  }
  // a recording's own note is played as it is, only its player's tuning put right
  const c3 = windSampleOf(HORN_BANK, 'ff', 48)
  assert.equal(c3.sample.midi, 48)
  assert.equal(c3.detune, -c3.sample.cents)
  assert.equal(c3.file, 'chicken-horn-v1/horn-ff-48')
  // past the ends, the lowest or the highest
  assert.equal(windSampleOf(HORN_BANK, 'ff', 20).sample.midi, 36)
  assert.equal(windSampleOf(HORN_BANK, 'ff', 100).sample.midi, 75)
  assert.equal(windSampleOf(HORN_BANK, 'pp', 40).sample.midi, 60, 'pp starts at C4')
})

test('Sopro gravado em camadas: the note\'s loudness picks the layer, two neighbours crossfaded in between', () => {
  const at = LAYER_AT
  assert.ok(at.pp < at.mf && at.mf < at.ff)
  const layers = p => p.parts.map(x => x.layer).join('+')
  // C4 has the three layers
  assert.equal(layers(windPick(HORN_BANK, 60, 0.1)), 'pp')
  assert.equal(layers(windPick(HORN_BANK, 60, at.pp)), 'pp')
  assert.equal(layers(windPick(HORN_BANK, 60, at.mf)), 'mf')
  assert.equal(layers(windPick(HORN_BANK, 60, 1)), 'ff')
  const mid = windPick(HORN_BANK, 60, (at.mf + at.ff) / 2)
  assert.equal(layers(mid), 'mf+ff')
  const power = mid.parts.reduce((s, p) => s + p.gain * p.gain, 0)
  assert.ok(Math.abs(power - 1) < 1e-9, 'equal power')
  assert.ok(Math.abs(mid.parts[0].gain - mid.parts[1].gain) < 1e-9, 'half way: as much of each')
  // louder means more of the louder layer
  const lo = windPick(HORN_BANK, 60, at.mf + 0.05), hi = windPick(HORN_BANK, 60, at.ff - 0.05)
  assert.ok(lo.parts[0].gain > hi.parts[0].gain)
  // the layer as recorded from its own loudness up; softer than the softest layer playing, darker
  assert.equal(windPick(HORN_BANK, 60, at.pp).tone, 1)
  assert.ok(windPick(HORN_BANK, 60, at.pp / 2).tone < 1)
  assert.ok(windCutoff(0.5) < windCutoff(1))
})

test('Sopro gravado em camadas: a layer with no recording near the note gives way to the ones that have it', () => {
  // E3 … Bb3: neither pp nor mf has a recording within reach, the ff plays alone (darker when soft)
  for (const m of [50, 52, 54, 56]) {
    const soft = windPick(HORN_BANK, m, 0.1)
    assert.deepEqual(soft.parts.map(p => p.layer), ['ff'], `${m}`)
    assert.ok(soft.tone < 0.2, 'a soft note on the ff layer is darker')
    assert.ok(windPick(HORN_BANK, m, 1).tone === 1)
  }
  // C2 … A2: mf and ff (no pp): soft plays mf
  assert.deepEqual(windPick(HORN_BANK, 40, 0.1).parts.map(p => p.layer), ['mf'])
  // every part is a recording within reach (or, with none within reach, the nearest one)
  for (let m = 30; m <= 80; m++) for (const v of [0.05, 0.3, 0.6, 0.9]) {
    const pick = windPick(HORN_BANK, m, v)
    assert.ok(pick.parts.length >= 1 && pick.parts.length <= 2)
    if (pick.parts.length === 2) pick.parts.forEach(p => assert.ok(Math.abs(p.sample.midi - m) <= LAYER_REACH))
  }
})

test('recorded horn: each file is there (Opus and the AAC twin), its loop inside the sustain and listed in the manifest', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/samples/chicken-horn-v1/manifest.json'), 'utf8'))
  const all = WIND_LAYERS.flatMap(layer => (HORN_BANK.layers[layer] ?? []).map(s => ({ layer, s })))
  assert.equal(manifest.recordings.length, all.length)
  assert.deepEqual(manifest.layers, ['pp', 'mf', 'ff'])
  all.forEach(({ layer, s }, i) => {
    const r = manifest.recordings[i]
    assert.equal(r.layer, layer)
    assert.equal(r.file, `horn-${layer}-${s.midi}.wav`)
    assert.equal(r.midi, s.midi)
    assert.equal(r.cents, s.cents)
    assert.equal(r.loop_start, s.loopStart)
    assert.equal(r.loop_end, s.loopEnd)
    assert.ok(Math.abs(s.cents) < 50)
    assert.ok(s.loopStart >= 0.5 && s.loopEnd - s.loopStart >= 0.4 && s.loopEnd < r.seconds - 0.1, `loop of ${layer} ${s.midi}`)
  })
  // one every minor third in each layer
  for (const layer of WIND_LAYERS) {
    const list = HORN_BANK.layers[layer]
    list.slice(1).forEach((s, i) => assert.equal((s.midi - list[i].midi) % 3, 0))
  }
  assert.equal(HORN_BANK.layers.ff.length, 14)
  let bytes = 0
  for (const file of windFiles(HORN_BANK)) for (const ext of ['ogg', 'm4a']) {
    const at = path.join(ROOT, 'public/samples', `${file}.${ext}`)
    assert.ok(fs.existsSync(at), `${file}.${ext}`)
    if (ext === 'ogg') bytes += fs.statSync(at).size
  }
  assert.ok(bytes < 1.1e6, `about 1 MB for the instrument (${(bytes / 1e6).toFixed(2)} MB)`)
})

test('the Trompa in the hands: a press holds one horn note until Atirar is let go', () => {
  const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
  const c = createCombat()
  c.setItems({ ...DEFAULT_ITEMS, horn: { ...DEFAULT_ITEMS.horn, quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, aimAssist: 0, tremolo: 0 } })
  const held = [], played = []
  c.setMusicOut({
    note: (voice, midi) => played.push({ voice, midi }),
    hold: (voice, midi) => { const h = { voice, midi, stopped: null }; held.push(h); return { setPitch() {}, setVolume() {}, stop: f => { h.stopped = f ?? 0.25 } } },
    drum() {},
  })
  c.give('horn'); c.setAimReach(0.5, 'point')
  const step = (fire, pressed) => c.step(0.016, body, { x: 0, y: -40 }, { x: 20, y: -40 }, 0, { fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  step(true, true)
  // (the notes taking it out play as it comes to the hand; holding adds none)
  const before = played.length
  for (let i = 0; i < 20; i++) step(true, false)
  assert.equal(held.length, 1)
  assert.equal(held[0].voice, 'horn')
  assert.equal(held[0].stopped, null)
  assert.equal(played.length, before)
  step(false, false)
  assert.ok(held[0].stopped !== null)
  assert.equal(held.length, 1)
})
