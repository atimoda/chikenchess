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
const { SCORES, WORKS, loadScore } = loadTs('lib/score/catalog.ts')
const { followScore } = loadTs('lib/score/notation.ts')
const { STAGES, repertoire, chooseScore } = loadTs('lib/score/performers.ts')
const { windSampleOf } = loadTs('lib/pigchicken/wind-samples.ts')

const DIR = path.join(__dirname, '../data/scores')
const load = id => JSON.parse(fs.readFileSync(path.join(DIR, `${id}.json`), 'utf8'))
const bach = load('bach-bwv853')
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} is not ${b}`)
const piece = part => ({ id: 'x', title: '', composer: '', source: '', meter: 4, beats: 16, tempo: [[0, 60]], parts: [{ id: 'p', instrument: 'organ', notes: [], ...part }] })

test('every score file is sound and is what its recipe writes', () => {
  const recipes = fs.readdirSync(path.join(DIR, 'source')).filter(f => f.endsWith('.recipe.json'))
  assert.deepEqual(recipes.map(f => f.replace('.recipe', '')).sort(), fs.readdirSync(DIR).filter(f => f.endsWith('.json') && f !== 'works.json').sort())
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

test('catalogue connects an arrangement and all its parts to the historical work', async () => {
  for (const [id, entry] of Object.entries(SCORES)) {
    const score = await loadScore(id), work = WORKS[entry.workId]
    assert.equal(score.id, id)
    assert.equal(score.workId, entry.workId)
    assert.equal(work.title, score.title)
    assert.equal(work.composer, score.composer)
    assert.ok(work.year <= (work.edition.year ?? work.edition.yearLatest))
    assert.ok(work.edition.url && work.collection && work.catalogue && work.key && work.timeSignature)
    assert.equal(work.edition.rights, 'Public domain')
    assert.equal(score.source, work.edition.url)
  }
})

test('the stage selects a playable solo, fixed or shuffled without immediate repeats', () => {
  const stage = STAGES.globe, ids = repertoire(stage)
  assert.equal(stage.score, 'random')
  assert.deepEqual(ids.sort(), Object.keys(SCORES).sort())
  for (const id of ids) {
    for (const p of stage.performers) {
      const { part, fixture } = p.parts[id]
      assert.equal(load(id).parts.find(x => x.id === part).instrument, fixture)
      assert.ok(FIXTURES[fixture])
    }
    assert.equal(chooseScore(ids, id, id), id)
    assert.notEqual(chooseScore(ids, 'random', id), id)
    assert.equal(chooseScore([id], 'random', id), id)
  }
  const second = { parts: { 'bach-bwv853': { part: 'second' } } }
  assert.deepEqual(repertoire({ ...stage, performers: [...stage.performers, second] }), ['bach-bwv853'])
})

test('piano solos include pickups, written repeats and closing bars', () => {
  const lengths = {
    'chopin-op28-4': 1 + 25 * 4,
    'burgmuller-op100-2': (2 + 2 * 8 + 2 * 16 + 5) * 2,
    'schumann-op15-1': 2 * (8 + 14) * 2,
    'tchaikovsky-op39-1': 24 * 3,
    'tchaikovsky-op39-16': 0.5 + 32 * 2,
  }
  for (const [id, beats] of Object.entries(lengths)) {
    const score = load(id)
    assert.ok(SCORES[id])
    assert.equal(score.beats, beats)
    assert.deepEqual(score.parts.map(p => p.instrument), ['piano'])
    assert.ok(score.parts[0].notes.some(n => n[0] + n[1] === beats))
  }
})

test('Scriabin: all twelve bars, dynamics, short articulated chords and the final rest', () => {
  const score = load('scriabin-op16-4'), part = score.parts[0]
  assert.equal(part.instrument, 'piano')
  assert.equal(score.meter, 3)
  assert.equal(score.beats, 36)
  assert.equal(part.notes.length, 170)
  const { notes, seconds } = perform(score)
  near(seconds, 36 * 60 / 44)
  assert.ok(notes.at(-1).at + notes.at(-1).dur < seconds)
  assert.ok(notes.at(-1).vel < notes[0].vel)
  assert.ok(Math.max(...notes.map(n => n.vel)) > notes[0].vel)
  assert.equal(notes.filter(n => n.at === secondsAt(score, 6)).length, 7)
})

test('every attack lights its written notehead, including rolls, trills and grace notes', () => {
  for (const id of Object.keys(SCORES)) {
    const score = load(id)
    for (const part of score.parts) {
      const base = path.join(__dirname, '../public/scores', id + '-' + part.id)
      assert.ok(fs.existsSync(base + '.svg'))
      const sheet = JSON.parse(fs.readFileSync(base + '.json'))
      const cursor = followScore(score, sheet)
      for (const n of perform(score).notes.filter(n => n.part === part.id)) {
        const head = cursor.head(n, n.at)
        assert.ok(head, JSON.stringify(n))
        assert.equal(head[1], n.written[2])
        assert.ok(head[2] > 0 && head[2] < sheet.width && head[3] > 0 && head[3] < sheet.height)
        if (n.at === secondsAt(score, n.written[0])) assert.ok(Math.abs(cursor.x(n.at) - head[2]) < 2, JSON.stringify(n))
      }
      const end = cursor.x(secondsAt(score, score.beats))
      near(cursor.x(1000), end)
      assert.ok(cursor.x(0) < end)
    }
  }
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

test('resume keeps a held piano chord, respects the rest and hands off once, never on stop', t => {
  const { playScore } = loadTs('lib/score/player.ts')
  const synth = loadTs('lib/pigchicken/synth.ts')
  const clock = { currentTime: 0, state: 'running', createGain: () => ({ gain: {}, connect() {}, disconnect() {} }) }
  const played = []
  let tick, ended = 0
  t.mock.method(global, 'setInterval', fn => { tick = fn; return 1 })
  t.mock.method(global, 'clearInterval', () => { tick = null })
  t.mock.method(loadTs('lib/pigchicken/sfx.ts'), 'audio', () => clock)
  t.mock.method(synth, 'createPreviewOutput', () => ({ clock, schedule: fn => fn(), stop() {} }))
  t.mock.method(synth, 'playNote', (voice, midi, opts) => played.push({ voice, midi, ...opts }))
  const score = load('scriabin-op16-4'), end = secondsAt(score, score.beats)
  const options = { rest: 12, onEnded: () => ended++ }
  const last = secondsAt(score, 35) + 0.1
  const player = playScore(score, { ...options, start: last })
  near(player.position(), last)
  assert.equal(played.length, 7)
  assert.ok(played.every(n => n.voice === 'grandPiano' && n.dampAfter > 0 && n.dampAfter < 0.5))
  clock.currentTime = 0.35
  assert.equal(player.sounding('piano').length, 7)
  clock.currentTime = end - last + 5.3
  tick()
  assert.equal(player.playing(), false)
  const at = player.position()
  near(at, end + 5)
  player.stop()
  assert.equal(ended, 0)
  assert.equal(tick, null)
  playScore(score, { ...options, start: at })
  assert.equal(played.length, 7)
  clock.currentTime += 7
  tick()
  assert.equal(ended, 0)
  clock.currentTime += 0.4
  tick()
  assert.equal(ended, 1)
  assert.equal(tick, null)
})
