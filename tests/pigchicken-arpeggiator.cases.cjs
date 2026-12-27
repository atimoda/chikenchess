// The arpeggiator (lib/pigchicken/items.ts, combat.ts): Nota única, Slide, Repetir and the patterns; while Atirar is
// held it plays on its beats of the zone's music (Velocidade do arpejo, notes a beat; Correr doubles), whatever the
// fire mode, and walks the chord one note at a time when the stance plays more than one.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const I = loadTs('lib/pigchicken/items.ts')
const S = loadTs('lib/pigchicken/stance-dynamics.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS } = I

const QUIET = { quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, spreadMove: 0, spreadAir: 0, aimAssist: 0, tremolo: 0, mag: 999, sustain: false }
function rig(item, patch = {}) {
  const c = createCombat(), played = []
  c.setItems({ ...DEFAULT_ITEMS, [item]: { ...DEFAULT_ITEMS[item], ...QUIET, ...patch } })
  c.give(item)
  c.setMusicOut({ note: (voice, midi, at) => { played.push({ voice, midi, at, beat: c.music.beat }); return { setPitch() {}, stop() {} } }, hold: () => ({ stop() {}, setPitch() {}, setVolume() {} }), drum() {} })
  c.setAimReach(0.6, 'point')
  const step = (fire, pressed, moves, body = {}) => c.step(0.016, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0, ...body }, { x: 0, y: -40 }, { x: 20, y: -40 }, 0,
    { fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...(moves ? { moves } : {}) }, [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  // Atirar held for `frames` frames: the notes that sounded (then let go)
  const hold = (frames, moves, body) => {
    played.length = 0
    for (let k = 0; k < frames; k++) step(true, k === 0, moves, body)
    const out = played.slice()
    for (let k = 0; k < 40; k++) step(false, false, moves, body)
    return out
  }
  return { c, played, hold }
}
const beatSec = r => 60 / r.c.music.zone.bpm

test('the options, in the order a click on the glyph goes round them: Nota única, Slide, Repetir, the patterns', () => {
  assert.deepEqual(I.ARPS.map(a => a.value), ['off', 'slide', 'repeat', 'up', 'down', 'updown', 'random', 'phrase'])
  assert.equal(I.nextArp('phrase'), 'off')
  assert.equal(I.nextArp('off'), 'slide')
  // which ones keep playing while Atirar is held
  const g = DEFAULT_ITEMS.guitar
  assert.equal(I.arpHolds({ ...g, arp: 'off' }), false)
  assert.equal(I.arpHolds({ ...g, arp: 'slide' }), false)
  for (const arp of ['repeat', 'up', 'down', 'updown', 'random', 'phrase']) assert.equal(I.arpHolds({ ...g, arp }), true, arp)
  assert.equal(I.arpHolds({ ...g, arp: 'off', strumRoll: true }), true, 'the Tremolo de rasgueado repeats the strum')
  assert.equal(I.arpHolds({ ...DEFAULT_ITEMS.pistol, arp: 'up' }), false, 'only instruments')
  // the defaults: the Violão one note a press, the violin in the Slide
  assert.equal(g.arp, 'off')
  assert.equal(DEFAULT_ITEMS.violin.arp, 'slide')
})

test('the speed: notes a beat of the zone\'s music, twice as many with Correr held; named by the note values', () => {
  assert.equal(I.arpGapBeats({ arpBeat: 4 }), 0.25)
  assert.equal(I.arpGapBeats({ arpBeat: 4 }, true), 0.125)
  assert.equal(I.arpGapBeats({ arpBeat: 3 }), 1 / 3)
  assert.equal(I.arpGapBeats({ arpBeat: 0 }), 1)
  assert.deepEqual(I.ARP_BEATS.map(a => a.value), [1, 2, 3, 4, 5, 6, 7, 8])
  assert.equal(I.arpBeatName(4), 'Semicolcheia')
  assert.equal(I.arpBeatName(8), 'Fusa')
  assert.equal(DEFAULT_ITEMS.guitar.arpBeat, 4)
  assert.ok(S.STANCE_PARAMS.includes('arpBeat'))
  assert.ok(!S.STANCE_PARAMS.includes('arpRate'))
})

test('a pattern over a chord: Subindo from the bass, Descendo from the top, Sobe e desce back and forth', () => {
  const seq = arp => Array.from({ length: 8 }, (_, k) => I.arpIndex(arp, k, 4))
  assert.deepEqual(seq('up'), [0, 1, 2, 3, 0, 1, 2, 3])
  assert.deepEqual(seq('down'), [3, 2, 1, 0, 3, 2, 1, 0])
  assert.deepEqual(seq('updown'), [0, 1, 2, 3, 2, 1, 0, 1])
  assert.equal(I.arpIndex('random', 5, 4, () => 0.99), 3)
  assert.equal(I.arpIndex('up', 7, 1), 0)
})

test('combat: a pattern held on the Violão plays on its sixteenths of the zone\'s beat, faster running, slower at a crotchet', () => {
  const r = rig('guitar', { arp: 'up', arpBeat: 4 })
  const frames = Math.round(2 * beatSec(r) / 0.016) // two beats
  const notes = r.hold(frames)
  assert.ok(Math.abs(notes.length - 8) <= 1, `${notes.length} notes in two beats`)
  // after the first, every note lands on a sixteenth of the beat
  for (const n of notes.slice(1)) assert.ok(Math.abs(n.beat * 4 - Math.round(n.beat * 4)) < 0.2, `on the grid: ${n.beat}`)
  // they walk: not all the same note
  assert.ok(new Set(notes.map(n => n.midi)).size > 1)
  const running = r.hold(frames, { ...S.NO_MOVES, run: true })
  assert.ok(running.length > notes.length * 1.6, `running doubles (${running.length} > ${notes.length})`)
  const slow = rig('guitar', { arp: 'up', arpBeat: 1 }).hold(frames)
  assert.ok(Math.abs(slow.length - 2) <= 1, `${slow.length} notes at a crotchet`)
})

test('combat: Repetir plays the aim\'s note again and again; the Nota única one note a press, held or not', () => {
  const r = rig('guitar', { arp: 'repeat', arpBeat: 4 })
  const notes = r.hold(Math.round(beatSec(r) / 0.016))
  assert.ok(notes.length >= 3)
  assert.equal(new Set(notes.map(n => n.midi)).size, 1)
  // a chord's stance too: one note at a time, always the same
  for (const id of ['guitar', 'balalaika', 'marimbula']) {
    const c = rig(id, { arp: 'repeat', arpBeat: 4, pellets: 3, fireMode: 'semi' }).hold(Math.round(beatSec(r) / 0.016))
    assert.ok(c.length >= 3 && c.length <= 6, `${id}: ${c.length}`)
    assert.equal(new Set(c.map(n => n.midi)).size, 1, id)
  }
  assert.equal(rig('guitar', { arp: 'off' }).hold(80).length, 1)
})

test('combat: the arpeggiator does not depend on the fire mode, nor on the Tremolo de rasgueado', () => {
  for (const fireMode of ['semi', 'auto', 'burst']) {
    const r = rig('guitar', { arp: 'up', arpBeat: 4, fireMode, strumRoll: false })
    assert.ok(r.hold(Math.round(beatSec(r) / 0.016)).length >= 3, fireMode)
  }
})

test('combat: with more than one note a stance plays, a pattern walks the chord one note at a time', () => {
  const chord = rig('guitar', { arp: 'off', pellets: 3 }).hold(1)
  assert.equal(chord.length, 3)
  const low = chord.map(n => n.midi).sort((a, b) => a - b)
  const r = rig('guitar', { arp: 'up', pellets: 3, arpBeat: 4 })
  const notes = r.hold(Math.round(1.6 * beatSec(r) / 0.016))
  assert.ok(notes.length >= 5)
  // one note at a time (each on its own beat), up the chord and round again
  assert.deepEqual(notes.slice(0, 5).map(n => n.midi), [low[0], low[1], low[2], low[0], low[1]])
  const down = rig('guitar', { arp: 'down', pellets: 3, arpBeat: 4 }).hold(Math.round(beatSec(r) / 0.016))
  assert.deepEqual(down.slice(0, 3).map(n => n.midi), [low[2], low[1], low[0]])
})

test('a save from before the Slide: the beam with the arpeggiator off is the Slide; the old speed in notes per second goes', () => {
  const file = I.itemsDefaultsFile(DEFAULT_ITEMS)
  assert.equal('beam' in file.violin, false, 'the bow is the code\'s, not saved')
  assert.equal('arpRate' in file.violin, false)
  assert.equal(file.violin.arp, 'slide')
  const back = I.itemsOver({ violin: { arp: 'off', beam: true, arpRate: 12 }, guitar: { beam: true, tuning: 0 }, flute: { arp: 'up', beam: true }, sax: { beam: false } })
  assert.equal(back.violin.arp, 'slide')
  assert.equal(back.violin.arpBeat, DEFAULT_ITEMS.violin.arpBeat)
  assert.equal(back.guitar.arp, 'slide', 'the Violão with the beam on')
  assert.equal(back.flute.arp, 'up')
  assert.equal(back.sax.arp, I.itemsOver({}).sax.arp, 'the bow off on another instrument: its arpeggiator as it was')
  // the violin saved with its bow off played one note a press: the Nota única
  assert.equal(I.itemsOver({ violin: { beam: false } }).violin.arp, 'off')
  // a save from now: what it says
  assert.equal(I.itemsOver({ violin: { arp: 'off' } }).violin.arp, 'off')
})
