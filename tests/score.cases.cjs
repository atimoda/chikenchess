// Partituras (lib/score/): the file format, how a piece is performed, the instruments' reach and the globe's spot.
const test = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { loadTs } = require('./helpers/music.cjs')
const { buildScore, scoreText } = require('../scripts/score-from-midi.cjs')
const { perform, secondsAt, scoreProblems, ROLL_STEP, ROLL_MAX, REPEAT_GAP, TRILL_STEP } = loadTs('lib/score/score.ts')
const { SCORE_INSTRUMENTS, SCORE_INSTRUMENT_IDS } = loadTs('lib/score/instruments.ts')
const { FIXTURES, handsOf, outlineShape, pipeOf } = loadTs('lib/score/fixtures.ts')
const { shapeEdges } = loadTs('lib/chicken/hard-shapes.ts')
const { performerSpot } = loadTs('lib/score/globe-spot.ts')
const { STAGES } = loadTs('lib/score/performers.ts')
const { windSampleOf } = loadTs('lib/pigchicken/wind-samples.ts')

const DIR = path.join(__dirname, '../data/scores')
const load = id => JSON.parse(fs.readFileSync(path.join(DIR, `${id}.json`), 'utf8'))
const bach = load('bach-bwv853')
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`)
const piece = part => ({ id: 'x', title: '', composer: '', source: '', meter: 4, beats: 16, tempo: [[0, 60]], parts: [{ id: 'p', instrument: 'organ', notes: [], ...part }] })

test('every score file is sound and is what its recipe writes', () => {
  const recipes = fs.readdirSync(path.join(DIR, 'source')).filter(f => f.endsWith('.recipe.json'))
  assert.deepEqual(recipes.map(f => f.replace('.recipe', '')).sort(), fs.readdirSync(DIR).filter(f => f.endsWith('.json')).sort())
  for (const f of recipes) {
    const score = buildScore(path.join(DIR, 'source', f))
    assert.equal(fs.readFileSync(path.join(DIR, `${score.id}.json`), 'utf8'), scoreText(score))
    assert.deepEqual(scoreProblems(score, SCORE_INSTRUMENT_IDS), [])
  }
})

test('scoreProblems names what is wrong', () => {
  const bad = piece({ instrument: 'kazoo', notes: [[0, 1, 60], [15, 3, 60]], rolls: [0], trills: [[4, 60, 62, 'prall']] })
  assert.equal(scoreProblems(bad, SCORE_INSTRUMENT_IDS).length, 4)
})

test('tempo: constant, then a straight line between two marks', () => {
  near(secondsAt({ tempo: [[0, 60]] }, 8), 8)
  near(secondsAt({ tempo: [[0, 120], [4, 120], [8, 60]] }, 4), 2)
  const t = { tempo: [[0, 120], [4, 60]] }
  near(secondsAt(t, 4), 60 * 4 * Math.log(2) / 60)
  near(secondsAt(t, 6) - secondsAt(t, 4), 2)
})

test('a rolled chord goes up from its lowest note and ends together, whatever its size', () => {
  const small = perform(piece({ notes: [[0, 2, 67], [0, 2, 60], [0, 2, 64]], rolls: [0] })).notes
  assert.deepEqual(small.map(n => n.midi), [60, 64, 67])
  small.forEach((n, i) => { near(n.at, i * ROLL_STEP); near(n.at + n.dur, 2) })
  const big = perform(piece({ notes: Array.from({ length: 9 }, (_, i) => [0, 2, 50 + i * 3]), rolls: [0] })).notes
  near(big[8].at, ROLL_MAX)
})

test('a trill starts on the upper note and settles on the written one', () => {
  for (const kind of ['prall', 'trill']) {
    const notes = perform(piece({ notes: [[0, 2, 70]], trills: [[0, 70, 72, kind]] })).notes
    assert.equal(notes[0].midi, 72)
    const last = notes.at(-1)
    assert.equal(last.midi, 70)
    near(last.at + last.dur, 2)
    assert.ok(kind === 'prall' ? notes.length === 4 : notes.length > 8, `${kind}: ${notes.length}`)
    notes.slice(0, -1).forEach((n, i) => near(n.at, i * TRILL_STEP))
  }
})

test('a repeated key goes up first, and two voices on one key are one note', () => {
  const again = perform(piece({ notes: [[0, 1, 60], [1, 1, 60]] })).notes
  near(again[0].at + again[0].dur, 1 - REPEAT_GAP)
  const both = perform(piece({ notes: [[0, 1, 60], [0, 3, 60]] })).notes
  assert.equal(both.length, 1)
  near(both[0].dur, 3)
})

test('dynamics: a straight line between marks', () => {
  const notes = perform(piece({ notes: [[0, 1, 60], [2, 1, 62], [6, 1, 64]], dynamics: [[0, 0.2], [4, 1]] })).notes
  near(notes[0].vel, 0.2); near(notes[1].vel, 0.6); near(notes[2].vel, 1)
})

test('the parts of a piece play on one clock, each note with its part', () => {
  const s = piece({ notes: [[0, 1, 60], [2, 1, 60]] })
  s.parts.push({ id: 'q', instrument: 'violin', notes: [[0, 4, 60], [1, 1, 72]] })
  assert.deepEqual(perform(s).notes.map(n => [n.part, n.at]), [['p', 0], ['q', 0], ['q', 1], ['p', 2]])
})

test('Bach: the whole prelude, with the note the MIDI lost, no key pressed twice at once', () => {
  assert.equal(bach.beats, 40 * 6 + 1.5)
  assert.ok(bach.parts[0].notes.some(n => n[0] === 3 * 6 + 1.75 && n[2] === 63))
  const { notes, seconds } = perform(bach)
  assert.ok(seconds > 180 && seconds < 200, String(seconds))
  const end = new Map()
  for (const n of notes) {
    assert.ok(n.dur > 0.02 && n.at >= (end.get(n.midi) ?? 0), JSON.stringify(n))
    end.set(n.midi, n.at + n.dur)
  }
})

test('every note of a score is close to a recording of its instrument', () => {
  for (const part of bach.parts) {
    const { sound } = SCORE_INSTRUMENTS[part.instrument]
    if (sound.kind !== 'banks') continue
    for (const bank of sound.banks) for (const s of bank.layers.mf) for (const ext of ['ogg', 'm4a']) assert.ok(fs.existsSync(path.join(__dirname, `../public/samples/${bank.folder}/${bank.prefix}-mf-${s.midi}.${ext}`)), `${bank.folder} ${s.midi} ${ext}`)
    for (const n of perform(bach).notes) {
      const off = Math.min(...sound.banks.map(b => Math.abs(windSampleOf(b, 'mf', n.midi).sample.midi - n.midi)))
      assert.ok(off <= 3, `${n.midi} is ${off} semitones from a recording`)
    }
  }
})

test('the stages name parts their scores have', () => {
  for (const s of Object.values(STAGES)) for (const p of s.performers) assert.ok(load(s.score).parts.some(x => x.id === p.part), p.id)
})

test('the hands and the pipes follow the keys', () => {
  assert.deepEqual(handsOf([40, 58, 60, 75], 60), { left: [40, 58], right: [60, 75] })
  assert.equal(pipeOf(36, 36, 84, 13), 0)
  assert.equal(pipeOf(84, 36, 84, 13), 12)
})

test('the outline of an instrument is stood on where it is drawn: the organ goes down from the longest pipe', () => {
  const organ = FIXTURES.organ
  for (const [x, y] of organ.outline) assert.ok(x >= organ.from && x <= organ.from + organ.body && y >= organ.h - organ.deck && y <= organ.h)
  for (const size of [1, 0.4]) {
    const shape = outlineShape(organ, size).split(' ').map(p => p.split(',').map(Number))
    const floors = shapeEdges(shape).filter(e => e.kind === 'floor')
    const [a, b] = floors.map(e => [e.a, e.b]).sort((p, q) => (q[1][0] - q[0][0]) - (p[1][0] - p[0][0]))[0]
    assert.ok(b[0] - a[0] > organ.body * size * 0.7 && b[1] - a[1] > 40 * size, 'one long slope')
    near(Math.max(...shape.map(p => p[1])), organ.deck * size, 0.01)
  }
})

test('on the globe the set stays between the Cofre and the portal at every width', () => {
  // the Cofre's right edge and the portal's left one (safeLayout, portalLayout)
  for (let vw = 320; vw <= 2560; vw += 8) {
    const after = vw < 768 ? 88 : 417, before = vw < 768 ? vw - 141 : vw - 235
    const { left, k } = performerSpot(140, after, before)
    assert.ok(left > after && k > 0 && k <= 1 && left + 140 * k <= before + 0.01, `${vw}: ${left} ${k}`)
  }
  assert.equal(performerSpot(140, 417, 1045).k, 1)
})
