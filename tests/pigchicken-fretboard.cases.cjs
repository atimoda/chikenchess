// The Braço do violão (lib/pigchicken/fretboard.ts, fretboard-store.ts): the notes of the neck, a whole game, the neck
// that breaks and is mended, and the same game in two browsers.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { jumpEngine } = require('./helpers/chicken-engine.cjs')
const { loadTs, freshTs } = require('./helpers/music.cjs')

const F = loadTs('lib/pigchicken/fretboard.ts')
const seeded = (s = 7) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
const params = (o = {}) => ({ ...F.defaultFretboard(), ...o })
/** runs the clock with somebody near until `done`, and gives what happened */
function run(s, p, done, { near = true, rand = seeded(), max = 60 } = {}) {
  const out = []
  for (let t = 0; t < max && !done(s, out); t += 1 / 30) out.push(...F.stepFretboard(s, p, 1 / 30, near, true, rand))
  assert.ok(done(s, out), `stuck in ${s.phase}`)
  return out
}
const playing = s => s.phase === 'play'
const wrongNote = s => F.BOARD_NOTES.findIndex(n => n.degree !== F.degreeNow(s))
const finishRound = (s, p) => F.SAME[F.degreeNow(s)].flatMap(i => F.pressNote(s, p, i))

test('the neck has every note of F major from the open strings to the 13th fret, in the reference\'s blocks', () => {
  const row = f => [0, 1, 2, 3, 4, 5].map(s => F.BOARD_NOTES.find(n => n.fret === f && n.string === s)?.degree ?? 0)
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(row), [
    [7, 3, 6, 2, 0, 7], [1, 4, 0, 0, 5, 1], [0, 0, 7, 3, 0, 0], [2, 5, 1, 4, 6, 2], [0, 0, 0, 0, 0, 0], [3, 6, 2, 5, 7, 3], [4, 0, 0, 0, 1, 4],
    [0, 7, 3, 6, 0, 0], [5, 1, 4, 0, 2, 5], [0, 0, 0, 7, 0, 0], [6, 2, 5, 1, 3, 6], [0, 0, 0, 0, 4, 0], [7, 3, 6, 2, 0, 7], [1, 4, 0, 0, 5, 1],
  ])
  const frets = g => [...new Set(F.BOARD_NOTES.filter(n => n.group === g).map(n => n.fret))].sort((a, b) => a - b)
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(frets), [[0, 1], [2, 3], [5, 6], [7, 8], [9, 10, 11], [12, 13]])
  // the same degree is the same note of the scale, in any octave
  for (const same of Object.values(F.SAME)) { assert.ok(same.length >= 7); assert.equal(new Set(same.map(i => F.BOARD_NOTES[i].midi % 12)).size, 1) }
})

test('the presentation plucks them block by block, from the sixth string to the first, with a rest between two blocks', () => {
  const s = F.newFretboard(), heard = []
  assert.deepEqual(F.stepFretboard(s, params(), 1, false, true), [], 'it waits for somebody')
  assert.equal(s.phase, 'idle')
  const out = run(s, params(), playing)
  for (const e of out) if (e.kind === 'note') heard.push(e.i)
  assert.deepEqual(heard.slice(0, -1), F.BOARD_NOTES.map((_, i) => i), 'all of them, once, and then the round\'s own')
  F.BOARD_NOTES.forEach((n, i) => {
    const was = F.BOARD_NOTES[i - 1]
    if (!was) return
    if (n.group === was.group) assert.ok(n.string >= was.string); else assert.ok(F.showAt(i) - F.showAt(i - 1) > 0.5)
  })
})

test('a round: its note is lit, the others of the degree light as they are played, and then all go off', () => {
  const s = F.newFretboard(), p = params(); run(s, p, playing)
  const same = F.SAME[F.degreeNow(s)], other = same.find(i => i !== s.start)
  assert.deepEqual([...s.lit], [s.start]); assert.ok(s.hintT < F.HINT_TIME, 'the glint shows them')
  assert.deepEqual(F.pressNote(s, p, other), [{ kind: 'note', i: other, vel: 0.9 }])
  assert.ok(F.isLit(s, other))
  // again: it sounds, and stays lit
  assert.equal(F.pressNote(s, p, other)[0].kind, 'note'); assert.ok(F.isLit(s, other)); assert.equal(s.lit.size, 2); assert.equal(s.misses, 0)
  finishRound(s, p); assert.equal(s.phase, 'clear')
  assert.ok(F.isLit(s, other))
  run(s, p, playing)
  assert.equal(s.round, 1); assert.equal(F.isLit(s, other), false)
})

test('nobody plays for a while: the note and its glint come again', () => {
  const s = F.newFretboard(), p = params(); run(s, p, playing)
  const out = run(s, p, (_, o) => o.length > 0)
  assert.deepEqual(out, [{ kind: 'note', i: s.start, vel: 0.8 }]); assert.equal(s.hintT, 0)
})

test('each wrong note sounds and opens a crack; the tenth breaks the neck, and the button puts it back', () => {
  const s = F.newFretboard(), p = params(); run(s, p, playing)
  const cracks = () => F.CRACKS.filter((_, c) => F.crackOpen(c, s.misses, p.misses) > 0).length
  for (let k = 1; k <= 9; k++) {
    assert.deepEqual(F.pressNote(s, p, wrongNote(s)).map(e => e.kind), ['note', 'miss'])
    assert.equal(cracks(), k)
    assert.equal(s.phase, 'play')
  }
  assert.deepEqual(F.pressNote(s, p, wrongNote(s)).map(e => e.kind), ['note', 'break'])
  assert.equal(s.phase, 'broken'); assert.equal(F.neckStands(s), false)
  assert.deepEqual(F.pressNote(s, p, 0), [], 'a neck in pieces plays nothing')
  assert.deepEqual(F.pressButton(s), [], 'the button takes a moment')
  run(s, p, F.buttonShown)
  // every piece ends on the ground, not under it
  s.t = 9
  for (let i = 0; i < F.PIECES; i++) {
    const b = F.pieceBox(i), pose = F.piecePose(s, p, i)
    for (const x of [F.NECK.l, F.NECK.r]) for (const y of [b.t, b.b]) assert.ok(F.onPiece(pose, i, x, y).y <= F.FRETBOARD_SIZE.h + 12, `piece ${i}`)
  }
  const at = F.buttonAt(s); assert.ok(F.onButton(s, at.x, at.y))
  assert.deepEqual(F.pressButton(s).map(e => e.kind), ['mend'])
  const out = run(s, p, playing)
  assert.equal(s.misses, 0); assert.equal(s.round, 0); assert.equal(cracks(), 0)
  assert.equal(out.filter(e => e.kind === 'note').length, 1, 'straight to the game, without the presentation')
  const back = F.piecePose({ ...s, missT: 9 }, p, 4); assert.ok(!back.dx && !back.dy && !back.a)
})

test('all the rounds done give one key, and a new game only at the button', () => {
  const s = F.newFretboard(), p = params(); run(s, p, playing)
  const degrees = []
  while (s.phase !== 'won') { degrees.push(F.degreeNow(s)); finishRound(s, p); run(s, p, o => o.phase !== 'clear') }
  assert.deepEqual([...degrees].sort(), [1, 2, 3, 4, 5, 6, 7], 'each degree once')
  const out = run(s, p, o => o.t > 8)
  assert.equal(out.filter(e => e.kind === 'key').length, 1)
  // the notes can still be played, right or wrong
  assert.deepEqual(F.pressNote(s, p, 3).map(e => e.kind), ['note'])
  F.pressButton(s); assert.equal(s.phase, 'play'); assert.equal(s.round, 0)
  // shorter, as the Modo editor sets it
  const two = F.newFretboard(), q = params({ rounds: 2, misses: 1 }); run(two, q, playing); finishRound(two, q); run(two, q, playing); finishRound(two, q)
  run(two, q, o => o.phase === 'won')
})

test('everybody gone, the neck rests; a game won stays won', () => {
  const s = F.newFretboard(), p = params(); run(s, p, playing); F.pressNote(s, p, wrongNote(s))
  run(s, p, o => o.phase === 'idle', { near: false }); assert.equal(s.misses, 0); assert.equal(s.shown, 0)
  F.enter(s, 'won'); run(s, p, o => o.t > 15, { near: false }); assert.equal(s.phase, 'won')
})

test('a press finds the nearest note, and only near one', () => {
  F.BOARD_NOTES.forEach((n, i) => assert.equal(F.noteAt(F.stringX(n.string) + 12, F.fretY(n.fret) - 14), i))
  assert.equal(F.noteAt(F.stringX(4), F.fretY(0)), -1)
  assert.deepEqual(F.normalizeFretboard({ rounds: 99, misses: 0 }), { rounds: 7, misses: 1 }); assert.deepEqual(F.normalizeFretboard(null), F.defaultFretboard())
})

test('the frets are a ladder: a jump from the ground reaches the last one, and each jump goes higher, up to the nut', t => {
  const { engine, tick, key } = jumpEngine(t, { width: 1400, height: 1500 }), { groundY } = engine.getMotionState()
  const top = groundY - F.FRETBOARD_SIZE.h, left = 400, w = F.NECK.r - F.NECK.l, h = F.NECK.end - F.NECK.nut
  const rect = { left: left + F.NECK.l, top: top + F.NECK.nut, width: w, height: h, right: left + F.NECK.r, bottom: top + F.NECK.end }
  t.mock.method(loadTs('lib/chicken/platform-geometry.ts'), 'chickenPlatformRects', () => [{ el: { dataset: { chickenId: 'g:frets', chickenNearby: '', chickenLine: F.fretLines() } }, rect }])
  engine.setBounds({ lo: 0, hi: 1400 }); engine.placeAt(left + F.NECK.mid, groundY, 1); tick(5)
  const y = () => engine.getMotionState().y - top, jump = () => { key('jump', true); tick(20); key('jump', false); tick(70) }
  jump()
  assert.ok(Math.abs(y() - F.fretWire(F.FRETS)) < 2, `on the last fret (${y() | 0})`)
  let at = y()
  for (let i = 0; i < 12 && at > F.NECK.nut + 2; i++) { jump(); assert.ok(y() < at - 40, `higher (${at | 0} to ${y() | 0})`); at = y() }
  assert.ok(Math.abs(at - F.NECK.nut) < 2)
  // standing on any fret there is a note within reach of her chest, on most strings
  const reach = f => [0, 1, 2, 3, 4, 5].filter(k => F.noteAt(F.stringX(k), F.fretWire(f) - 62, 46) >= 0).length
  for (let f = 1; f <= 14; f++) assert.ok(reach(f) >= 3, `fret ${f}: ${reach(f)}`)
})

test('online: the owner decides, the other browser follows, and its player\'s notes count', () => {
  // two browsers, each with a store of its own
  const own = freshTs('lib/pigchicken/fretboard-store.ts'), fol = freshTs('lib/pigchicken/fretboard-store.ts')
  const home = [{ id: 'g', x: 0, y: 0, params: params({ misses: 3 }) }], there = [{ x: 260, y: 1090 }]
  own.setFretboardRole('owner'); fol.setFretboardRole('follower'); own.setFretboards(home); fol.setFretboards(home)
  const a = () => own.fretboardsSeen()[0].state, b = () => fol.fretboardsSeen()[0].state, heard = { own: [], fol: [] }
  let n = 0
  const tick = () => {
    own.stepFretboards(1 / 30, there, false); fol.stepFretboards(1 / 30, there, false)
    if (++n % 3 === 0) {
      const p = fol.fretboardNetOut(); if (p) own.receiveFretboardNet(JSON.parse(JSON.stringify(p)), false)
      const m = own.fretboardNetOut(); if (m) fol.receiveFretboardNet(JSON.parse(JSON.stringify(m)), true)
    }
    heard.own.push(...own.takeFretboardNews().map(x => x.event)); heard.fol.push(...fol.takeFretboardNews().map(x => x.event))
  }
  const until = f => { for (let i = 0; i < 1200 && !f(); i++) tick(); assert.ok(f()) }
  until(() => b().phase === 'play')
  assert.deepEqual(heard.fol.filter(e => e.kind === 'note').map(e => e.i), heard.own.filter(e => e.kind === 'note').map(e => e.i), 'the same presentation')
  assert.deepEqual([...b().lit], [...a().lit]); assert.deepEqual(b().order, a().order)
  // the follower's note: heard once there, lit in both
  heard.own = []; heard.fol = []
  const i = F.SAME[F.degreeNow(a())].find(k => k !== a().start)
  fol.playFretboard('g', i); until(() => b().lit.has(i)); for (let k = 0; k < 10; k++) tick()
  assert.equal(heard.fol.filter(e => e.kind === 'note' && e.i === i).length, 1); assert.equal(heard.own.filter(e => e.i === i).length, 1)
  // wrong notes of both break one neck, and either of them mends it
  const bad = wrongNote(a())
  fol.playFretboard('g', bad); for (let k = 0; k < 6; k++) tick(); own.playFretboard('g', bad); for (let k = 0; k < 6; k++) tick(); fol.playFretboard('g', bad)
  until(() => b().phase === 'broken'); assert.equal(b().misses, 3)
  assert.equal(heard.fol.filter(e => e.kind === 'break').length, 1)
  until(() => F.buttonShown(b())); fol.pushFretboardButton('g'); until(() => b().phase === 'play'); assert.equal(b().misses, 0)
  // the key comes out of the owner's browser only
  while (a().phase !== 'won') { for (const k of F.SAME[F.degreeNow(a())]) own.playFretboard('g', k); until(() => a().phase !== 'clear') }
  for (let k = 0; k < 90; k++) tick()
  assert.equal(heard.own.filter(e => e.kind === 'key').length, 1); assert.equal(heard.fol.filter(e => e.kind === 'key').length, 0)
  // what makes no sense is left alone
  for (const junk of [null, {}, { b: [null, ['g', 99]] }, { b: [['g', 2, 1, 0, 999, 0, [], [], []]] }]) fol.receiveFretboardNet(junk, true)
  assert.equal(b().phase, 'won')
})
