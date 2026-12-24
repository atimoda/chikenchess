// The Trombone de vara and the Trombone baixo: the Vara scale (partials by how high the aim points, the slide by its
// reach), the slide's rules (lib/pigchicken/trombone.ts), the glissando, the tongue, the lips, the valves, the fall,
// the pedal, the plunger and the recorded bank. docs/mechanics/patio/trombone.md
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadTs } = require('./helpers/music.cjs')
const { DEFAULT_ITEMS, INSTRUMENT_IDS, INSTRUMENT_WEAPON } = loadTs('lib/pigchicken/items.ts')
const T = loadTs('lib/pigchicken/trombone.ts')
const { INSTRUMENT_SCALES, SlideScale } = loadTs('lib/pigchicken/instrument-scales.ts')
const { TROMBONE_BANK } = loadTs('lib/pigchicken/trombone-samples.ts')
const { WIND_LAYERS, windFiles, windSampleOf } = loadTs('lib/pigchicken/wind-samples.ts')
const { windBankOf } = loadTs('lib/pigchicken/wind-play.ts')
const { VOICE_LABELS, MUTED_VOICES, muteFilter } = loadTs('lib/pigchicken/synth.ts')
const { shotClass } = loadTs('lib/pigchicken/souls.ts')
const { defaultLayout } = loadTs('lib/pigchicken/layout.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { tromboneSvg, SLIDE_EXT, ITEM_SVG } = loadTs('lib/pigchicken/art.ts')
const { EXAMPLE_PATIOS } = loadTs('lib/pigchicken/example-seed.ts')

const ROOT = path.join(__dirname, '..')
const IDS = ['trombone', 'basstrombone']
const DEG = Math.PI / 180
const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const NO_MOVES = { run: false, crouch: false, brood: false, jump: false, walk: false }
const input = (fire, pressed, moves = NO_MOVES, melee = false) => ({ fire, firePressed: pressed, melee, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, moves })
const go = (c, fire, pressed, angle = 0, moves, melee) => c.step(0.016, body, { x: 0, y: -40 }, { x: 20, y: -40 }, angle, input(fire, pressed, moves, melee), [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })

// a trombone in hand (patch: its numbers); every sound it holds, with the pitches it was taken to
function inHand(id = 'trombone', patch = {}) {
  const c = createCombat(), held = [], notes = []
  c.setItems({ ...DEFAULT_ITEMS, [id]: { ...DEFAULT_ITEMS[id], quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, spreadMove: 0, spreadAir: 0, aimAssist: 0, tremolo: 0, ...patch } })
  c.give(id)
  c.setMusicOut({
    note: (voice, midi, at, dur, vel, fade, vib) => { notes.push({ voice, midi, at, dur, vib }) },
    hold: (voice, midi, vib, vel, legato) => {
      const h = { voice, midi, legato: !!legato, stopped: null, pitches: [], mutes: [] }
      held.push(h)
      return { setPitch: (m, secs) => { h.pitches.push({ m, secs }) }, setVolume() {}, setMute: x => { h.mutes.push(x) }, stop: f => { h.stopped = f ?? 0.25 } }
    },
    drum: () => {},
  })
  return { c, held, notes }
}
// the slide still at `reach` (a few frames for it to get there)
const settle = (c, reach, frames = 30, fire = false, angle = 0, moves) => { c.setAimReach(reach, 'point'); for (let k = 0; k < frames; k++) go(c, fire, false, angle, moves) }
const last = h => h.pitches[h.pitches.length - 1]?.m

test('the slide: seven positions half a tone apart, spreading out toward the 7th; the valves shorten it', () => {
  assert.equal(T.slideSemis(0), 0)
  assert.ok(Math.abs(T.slideSemis(1) - 6) < 1e-9, 'the 7th a tritone under the 1st')
  const at = [0, 1, 2, 3, 4, 5, 6].map(s => T.slideFor(s))
  assert.equal(at[0], 0); assert.ok(Math.abs(at[6] - 1) < 1e-9)
  for (let k = 2; k < at.length; k++) assert.ok(at[k] - at[k - 1] > at[k - 1] - at[k - 2], `position ${k + 1} farther from the one before`)
  for (let s = 0; s <= 6; s++) assert.ok(Math.abs(T.slideSemis(T.slideFor(s)) - s) < 1e-9)
  // the F valve: the same slide lowers it less, under five semitones; the 6th position on F is past the 7th
  assert.ok(T.slideSemis(1, 5) < 5 && T.slideSemis(1, 5) > 4.5)
  assert.ok(T.slideFor(5, 5) > 1)
  // the reach: the 1st position near her, the 7th near the edge
  assert.equal(T.slideOfReach(0), 0); assert.equal(T.slideOfReach(T.SLIDE_FROM), 0); assert.equal(T.slideOfReach(1), 1)
  assert.ok(Math.abs(T.reachOfSlide(T.slideOfReach(0.6)) - 0.6) < 1e-9)
  // Correr the F valve; crouched too, both
  assert.equal(T.valveSemis(false, false, 5, 3), 0)
  assert.equal(T.valveSemis(true, false, 5, 3), 5)
  assert.equal(T.valveSemis(true, true, 5, 3), 8)
  assert.equal(T.valveSemis(true, true, 0, 3), 0)
})

test('the partials: the 2nd on the zone\'s tonic (or B♭ with Si♭ fixo), the pedal only to the 4th position', () => {
  const lay = T.slideLayout(0, 48, { valve: 0, fixed: false, pedal: true })
  assert.equal(lay.second, 48)
  assert.deepEqual(lay.bands.map(b => b.partial), [1, 2, 3, 4, 5, 6, 8])
  assert.deepEqual(lay.bands.map(b => b.open), [36, 48, 55, 60, 64, 67, 72])
  assert.equal(lay.bands[0].marks.length, 4, 'pedal: positions 1 to 4')
  assert.equal(lay.bands[1].marks.length, 7)
  assert.deepEqual(lay.bands[1].marks.map(m => m.midi), [48, 47, 46, 45, 44, 43, 42])
  // Si♭ fixo: B♭2 whatever the zone
  assert.equal(T.slideLayout(0, 48, { valve: 0, fixed: true, pedal: true }).second, 46)
  // the F valve: every band a fourth lower, the slide a semitone short
  const f = T.slideLayout(0, 48, { valve: 5, fixed: false, pedal: true })
  assert.equal(f.bands[1].open, 43)
  assert.equal(f.bands[1].marks.length, 5)
  // the alternate positions: F3 on the 1st position of the 3rd partial and the 6th of the 4th in B♭
  const bb = T.slideLayout(10, 48, { valve: 0, fixed: false, pedal: true })
  const alt = T.alternatePositions(bb, 53).map(a => [bb.bands[a.band].partial, a.pos])
  assert.deepEqual(alt, [[3, 1], [4, 6]])
  // where the aim points: on her right the pedal down, the 8th up
  assert.equal(T.slideBandAt(Math.PI / 2 - 0.01, 7), 0)
  assert.equal(T.slideBandAt(-Math.PI / 2 + 0.01, 7), 6)
  assert.equal(T.slideBandAt(0, 7), 3)
  // on her left the mirror: the pedal up, the 8th down
  assert.equal(T.slideBandAt(-Math.PI / 2 - 0.01, 7), 0)
  assert.equal(T.slideBandAt(Math.PI / 2 + 0.01, 7), 6)
  assert.equal(T.slideBandAt(Math.PI, 7), 3)
  assert.equal(T.slideBandAt(Math.PI + 40 * DEG, 7), T.slideBandAt(40 * DEG, 7), 'up-left as down-right')
})

test('the Encaixe pulls a still slide in tune, a moving one glides free; the slide is a little late and never too fast', () => {
  assert.equal(T.snapPitch(47.7, [48, 47], 1, 0), 48)
  assert.ok(Math.abs(T.snapPitch(47.7, [48, 47], 0.5, 0) - 47.85) < 1e-9)
  assert.equal(T.snapPitch(47.7, [48, 47], 1, T.SNAP_FREE), 47.7, 'moving: no pull')
  assert.equal(T.snapPitch(47.7, [48, 47], 0, 0), 47.7, 'Encaixe 0: free')
  assert.equal(T.snapPitch(45.5, [48], 1, 0), 45.5, 'too far from a note in tune')
  let st = { x: 0, v: 0 }
  st = T.stepSlide(st, 1, 0.016)
  assert.ok(st.x <= T.SLIDE_SPEED * 0.016 + 1e-9 && st.x > 0)
  for (let k = 0; k < 120; k++) st = T.stepSlide(st, 1, 0.016)
  assert.ok(st.x > 0.999 && Math.abs(st.v) < 0.1)
  // the tongue, the fall and the doit by the slide's speed
  assert.equal(T.tongued(2, 12), true); assert.equal(T.tongued(1, 12), false); assert.equal(T.tongued(9, 0), false)
  assert.equal(T.fallOf(T.FALL_SPEED), -T.FALL_SEMIS); assert.equal(T.fallOf(-T.FALL_SPEED), T.DOIT_SEMIS); assert.equal(T.fallOf(0.5), 0)
  // the plunger closes faster than it opens; shut, the low-pass closes and rings
  let m = 0
  for (let k = 0; k < 10; k++) m = T.stepMute(m, true, 0.016)
  let o = m
  for (let k = 0; k < 10; k++) o = T.stepMute(o, false, 0.016)
  assert.ok(m > 0.9 && o > 1 - m)
  assert.ok(muteFilter(1).hz < 1000 && muteFilter(0).hz > 5000 && muteFilter(1).q > muteFilter(0).q)
  // the sad “uá-uá-uá-uáaa”: four notes down a semitone, the last long
  const sad = T.sadWah(53, 0.5)
  assert.deepEqual(sad.map(n => n.midi), [53, 52, 51, 50])
  assert.ok(sad[3].dur > sad[0].dur * 2)
})

test('the two trombones: brass on the rifle\'s sheet, the Vara their only scale, the note held and tied, the zone\'s notes', () => {
  for (const id of IDS) {
    const d = DEFAULT_ITEMS[id]
    assert.ok(INSTRUMENT_IDS.includes(id), id)
    assert.equal(d.family, 'Metais')
    assert.equal(INSTRUMENT_WEAPON[id], 'rifle')
    assert.deepEqual(d.scales, ['slide'])
    assert.equal(d.sustain, true); assert.equal(d.legato, true)
    assert.equal(d.chromatic, 0, 'only the zone\'s notes by default')
    assert.equal(d.volMin, 1); assert.equal(d.volMax, 1)
    assert.ok(d.breath > 0)
    assert.equal(d.valve1, 5)
    assert.ok(windBankOf(d.voice)?.glide, `${id} glides between recordings`)
    assert.ok(MUTED_VOICES.has(d.voice))
    assert.ok(VOICE_LABELS[d.voice])
    assert.equal(shotClass(id), 'wind'); assert.equal(shotClass(null, d.voice), 'wind')
    assert.ok(ITEM_SVG[id])
  }
  assert.equal(DEFAULT_ITEMS.trombone.plunger, true)
  assert.equal(DEFAULT_ITEMS.basstrombone.plunger, false, 'its crouch is the 2nd valve')
  assert.equal(DEFAULT_ITEMS.basstrombone.valve2, 3)
  assert.ok(INSTRUMENT_SCALES.slide instanceof SlideScale)
  const racks = defaultLayout().elements.filter(e => e.kind === 'rack').map(e => e.params?.item)
  for (const id of IDS) assert.ok(!racks.includes(id), `${id} off the Pátio padrão's shelf`)
})

test('the art: the slide drawn out as far as it is, the plunger over the bell when shut', () => {
  const xs = svg => Math.max(...[...svg.matchAll(/[ML](-?\d+(?:\.\d+)?) /g)].map(m => Number(m[1])))
  assert.ok(xs(tromboneSvg(SLIDE_EXT)) - xs(tromboneSvg(0)) > SLIDE_EXT * 0.9)
  assert.ok(!tromboneSvg(0).includes('#7a3b22'))
  assert.ok(tromboneSvg(0, true).includes('#7a3b22'))
  assert.ok(tromboneSvg(0, false, true).length > tromboneSvg(0).length, 'the bass\'s valves')
})

test('the recorded tenor trombone: every file there, a recording every whole tone, the slide never far from one', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/samples/chicken-trombone-v1/manifest.json'), 'utf8'))
  const all = WIND_LAYERS.flatMap(layer => (TROMBONE_BANK.layers[layer] ?? []).map(s => ({ layer, s })))
  assert.equal(manifest.recordings.length, all.length)
  all.forEach(({ layer, s }, i) => {
    const r = manifest.recordings[i]
    assert.equal(r.file, `trombone-${layer}-${s.midi}.wav`)
    assert.equal(r.cents, s.cents); assert.equal(r.loop_start, s.loopStart); assert.equal(r.loop_end, s.loopEnd)
    assert.ok(Math.abs(s.cents) < 50)
    assert.ok(s.loopStart >= 0.5 && s.loopEnd - s.loopStart >= 0.4 && s.loopEnd < r.seconds - 0.1, `loop of ${layer} ${s.midi}`)
  })
  for (const file of windFiles(TROMBONE_BANK)) for (const ext of ['ogg', 'm4a']) assert.ok(fs.existsSync(path.join(ROOT, 'public/samples', `${file}.${ext}`)), `${file}.${ext}`)
  for (let m = 40; m <= 70; m++) assert.ok(Math.abs(windSampleOf(TROMBONE_BANK, 'mf', m).sample.midi - m) <= 1, `mf ${m}`)
})

test('in the hands: the slide out glides the held note with no new note, in tune where it stops', () => {
  const { c, held } = inHand()
  settle(c, T.reachOfSlide(0))
  go(c, true, true, 0)
  assert.equal(held.length, 1)
  const start = held[0].midi
  // slowly out to the 3rd position: the same note, its pitch going down to two semitones under
  for (let k = 0; k < 90; k++) { c.setAimReach(T.reachOfSlide(T.slideFor(2) * (k / 89)), 'point'); go(c, true, false, 0) }
  for (let k = 0; k < 20; k++) go(c, true, false, 0)
  assert.equal(held.length, 1, 'a glissando, not new notes')
  const pitches = held[0].pitches.map(p => p.m)
  assert.ok(pitches.some(p => Math.abs(p - Math.round(p)) > 0.2), 'it passes through the pitches between')
  assert.ok(Math.abs(last(held[0]) - (start - 2)) < 0.15, `in tune at the 3rd position (${last(held[0])})`)
  // its note in flight does not curve with it: it flies where she aims
  const b = c.bullets.find(x => x.note && x.hold?.on)
  assert.ok(b && Math.abs(Math.atan2(b.vy, b.vx)) < 1e-6)
})

test('the note flies where she aims, the slide still between two notes in tune too (no bend off the aim)', () => {
  // between the 1st and the 2nd position, a semitone from both notes in tune: the note sounds off tune, not off aim
  for (const angle of [0, -20 * DEG, 200 * DEG]) {
    const { c, held } = inHand('trombone', { slideSnap: 0 })
    settle(c, T.reachOfSlide(T.slideFor(1)), 30, false, angle)
    go(c, true, true, angle)
    for (let k = 0; k < 20; k++) go(c, true, false, angle)
    assert.equal(held.length, 1)
    const b = c.bullets.find(x => x.note && x.hold?.on)
    const off = Math.atan2(Math.sin(Math.atan2(b.vy, b.vx) - angle), Math.cos(Math.atan2(b.vy, b.vx) - angle))
    assert.ok(Math.abs(off) < 1e-6, `${off / DEG}° off the aim`)
  }
})

test('in the hands: the slide moved fast tongues the note (a new one, tied, where it stops); another band is the lips', () => {
  const { c, held } = inHand('trombone', { chromatic: 1 })
  settle(c, T.reachOfSlide(0))
  go(c, true, true, 0)
  c.setAimReach(T.reachOfSlide(T.slideFor(4)), 'point')
  for (let k = 0; k < 40; k++) go(c, true, false, 0)
  assert.equal(held.length, 2, 'the tongue: a new note where the slide stopped')
  assert.equal(held[1].legato, true)
  assert.equal(held[1].midi, held[0].midi - 4)
  // up a band: the lips, tied, flipping in from over the new note
  let a = 0
  while (held.length < 3 && a > -80) { a -= 2; go(c, true, false, a * DEG) }
  assert.equal(held.length, 3)
  assert.equal(held[2].legato, true)
  assert.ok(held[2].midi > held[1].midi)
  assert.ok(held[2].pitches[0]?.m > held[2].midi, 'the lip flip')
})

test('in the hands: Correr is the F valve, crouching the plunger; letting go fast makes it fall', () => {
  const { c, held } = inHand('trombone', { chromatic: 1 })
  settle(c, T.reachOfSlide(0))
  go(c, true, true, 0)
  const open = held[0].midi
  for (let k = 0; k < 5; k++) go(c, true, false, 0, { ...NO_MOVES, run: true })
  assert.equal(held.length, 2, 'another tube: a new note, tied')
  assert.equal(held[1].midi, open - 5)
  assert.equal(c.slide.valve, 5)
  // crouching shuts the plunger over the held note
  for (let k = 0; k < 20; k++) go(c, true, false, 0, { ...NO_MOVES, run: true, crouch: true })
  assert.ok(c.slide.mute > 0.8)
  assert.ok(held[held.length - 1].mutes.some(m => m > 0.5))
  // the fall: the slide thrown out and let go at once
  const f = inHand('trombone')
  settle(f.c, T.reachOfSlide(0))
  go(f.c, true, true, 0)
  f.c.setAimReach(1, 'point')
  go(f.c, true, false, 0); go(f.c, true, false, 0)
  go(f.c, false, false, 0)
  const h = f.held[f.held.length - 1], fell = h.pitches[h.pitches.length - 1]
  assert.ok(fell.secs >= T.FALL_TIME - 1e-9 && fell.m < h.midi - 2, 'it falls')
  assert.ok(h.stopped > 0.25, 'and rings while it falls')
})

test('the pedal: a big note pushing harder; the Golpe throws the slide out with a “uá”; falling, the sad trombone', () => {
  const { c, held } = inHand()
  settle(c, T.reachOfSlide(0), 30, false, 89 * DEG)
  go(c, true, true, 89 * DEG)
  const pedal = c.bullets.find(b => b.note)
  assert.ok(pedal.size >= DEFAULT_ITEMS.trombone.size * T.PEDAL_SIZE - 1e-9)
  go(c, false, false, 89 * DEG)
  const g = inHand()
  settle(g.c, T.reachOfSlide(0))
  go(g.c, false, false, 0, NO_MOVES, true)
  const wah = g.held[g.held.length - 1]
  assert.ok(wah && wah.pitches[0].m < wah.midi - 4 && wah.stopped > 0)
  assert.equal(g.c.slide.x, 1, 'the slide all the way out while the blow lasts')
  // falling with it: four notes going down
  const s = inHand()
  s.c.sadTrombone()
  assert.equal(s.notes.length, 4)
  assert.deepEqual(s.notes.map(n => n.midi - s.notes[0].midi), [0, -1, -2, -3])
  assert.ok(s.notes[3].vib.depth > 0)
  assert.ok(held.length >= 1)
})

test('the keys (no reach): the direction goes through the slide\'s notes and the slide goes to play them', () => {
  const { c, held } = inHand()
  c.setAimReach(1, 'none')
  for (let k = 0; k < 40; k++) go(c, false, false, 0)
  const x0 = c.slide.x
  for (let k = 0; k < 40; k++) go(c, false, false, -60 * DEG)
  assert.notEqual(c.slide.x, x0)
  go(c, true, true, -60 * DEG)
  assert.equal(held.length, 1)
})

test('the example Pátio with the trombones', () => {
  const ex = EXAMPLE_PATIOS.find(e => e.name === 'Coreto dos trombones')
  assert.ok(ex)
  const items = ex.layout().elements.filter(e => e.kind === 'rack').map(e => e.params?.item)
  for (const id of IDS) assert.ok(items.includes(id), id)
  assert.equal(new Set(EXAMPLE_PATIOS.map(e => e.id)).size, EXAMPLE_PATIOS.length)
})
