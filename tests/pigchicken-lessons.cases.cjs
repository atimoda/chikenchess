// The Jogos musicais (lib/pigchicken/lessons/): each one can be won, lost and played over the network, whatever is set.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs, freshTs } = require('./helpers/music.cjs')

const { LESSONS, defaultLesson, normalizeLesson } = loadTs('lib/pigchicken/lessons/index.ts')
const core = loadTs('lib/pigchicken/lessons/core.ts')
const store = loadTs('lib/pigchicken/lesson-store.ts')
const { rhythmPress, rhythmTick, rhythmStart } = loadTs('lib/pigchicken/lessons/rhythm.ts')
const DT = 1 / 60
const rand = (seed = 7) => core.seeded(seed)

/** Plays a game right until `stop` says so: what happened. */
function play(g, v, { stop = s => s.phase === 'won' && s.t > 2, seconds = 400, people = 1, wrong = () => false, seed = 7 } = {}) {
  const s = core.newLesson(), r = rand(seed), seen = [], notes = []
  let wait = 0, tries = 0
  for (let t = 0; t < seconds; t += DT) {
    const before = s.phase
    seen.push(...core.stepLesson(g, v, s, DT, people, true, 0, r))
    const now = core.playingOf(g, v, s)
    if (now) { for (const c of now.cues) assert.ok(Number.isFinite(c.at) && c.at >= 0, `${g.id}: a cue with no time`); notes.push(now.key) }
    if (s.phase !== before) wait = 0
    if (stop(s)) return { s, seen, notes }
    if (s.phase !== 'play' || (wait -= DT) > 0) continue
    const c = core.ctxOf(g, v, s), next = g.solve(c)
    if (!next || (next.at !== undefined && next.at > s.t)) continue
    assert.ok(g.spots(c).some(o => o.i === next.i || (o.hold === 'swell' && o.i + 1 === next.i)), `${g.id}: ${next.i} can be pressed`)
    let i = next.i, x = next.at === undefined ? next.x : s.t
    if (wrong(s)) {
      // (in time, nobody goes on after the first press; else any other target, or the farthest strength)
      if (next.at !== undefined) { if (s.at[0]) continue } else {
        const all = g.spots(c).filter(o => o.i !== i)
        if (all.length) i = all[tries++ % all.length].i; else x = next.x > 0.5 ? 0 : 1
      }
    }
    seen.push(...core.pressLesson(g, v, s, i, x))
    wait = next.at === undefined ? 0.2 : 0
  }
  return { s, seen, notes }
}
const count = (seen, kind) => seen.filter(e => e.kind === kind).length

for (const [id, g] of Object.entries(LESSONS)) {
  const { v } = defaultLesson(id)
  test(`${id}: played right it is won with no mistake, one round after another`, () => {
    const { s, seen } = play(g, v)
    assert.equal(s.phase, 'won', JSON.stringify({ ...s, rang: 0 })); assert.equal(count(seen, 'miss') + count(seen, 'soft') + count(seen, 'break'), 0)
    assert.equal(count(seen, 'clear'), core.roundsOf(g, v)); assert.equal(count(seen, 'win'), 1); assert.equal(count(seen, 'prize'), 1)
  })
  test(`${id}: every number at its ends still makes a game that can be won`, () => {
    for (const end of ['min', 'max']) {
      const raw = Object.fromEntries(core.fieldsOf(g).map(f => [f.key, f.kind === 'range' ? f[end] : f.kind === 'check' ? end === 'max' : f.kind === 'select' ? Object.keys(f.options)[end === 'min' ? 0 : Object.keys(f.options).length - 1] : f.value]))
      const val = core.normalizeValues(g, { ...raw, rounds: 2, laps: 1, demo: Math.min(raw.demo ?? 1, 1) })
      const { s } = play(g, val, { stop: x => x.phase === 'won' && x.t > 1.6 })
      assert.equal(s.phase, 'won', `${end}: ${JSON.stringify(val)}`)
    }
    for (const f of core.fieldsOf(g)) if (f.kind === 'select') for (const o of Object.keys(f.options)) {
      const { s } = play(g, core.normalizeValues(g, { rounds: 2, laps: 1, demo: 1, [f.key]: o }), { stop: x => x.phase === 'won' })
      assert.equal(s.phase, 'won', `${f.key}: ${o}`)
    }
  })
  test(`${id}: too many mistakes break it, and the button starts it again`, () => {
    const { s, seen } = play(g, { ...v, missesIn: 'game', misses: 3 }, { stop: x => x.phase === 'broken' && x.t > 1.6, wrong: () => true, seconds: 300 })
    assert.equal(s.phase, 'broken', JSON.stringify({ ...s, rang: 0 })); assert.equal(count(seen, 'break'), 1); assert.equal(s.misses, 3)
    assert.equal(core.spoilt(v, s), 1)
    const back = core.pressLessonButton(g, v, s, 1, rand(3))
    assert.deepEqual(back, [{ kind: 'mend' }])
    for (let k = 0; k < 90; k++) core.stepLesson(g, v, s, DT, 1, true, 0, rand(5))
    assert.ok(s.phase === 'show' || s.phase === 'play'); assert.equal(s.misses, 0); assert.equal(s.round, 0)
  })
  test(`${id}: what is saved is read back the same, and nonsense gives the standard`, () => {
    const d = defaultLesson(id)
    assert.deepEqual(normalizeLesson(JSON.parse(JSON.stringify(d))), d)
    assert.deepEqual(normalizeLesson({ game: id, v: Object.fromEntries(Object.keys(d.v).map(k => [k, { no: 1 }])) }).v, d.v)
    const keys = core.fieldsOf(g).map(f => f.key); assert.equal(new Set(keys).size, keys.length)
  })
  test(`${id}: its targets are inside it, and the question is the same in every browser`, () => {
    const s = { ...core.newLesson(), phase: 'play', seed: 5 }
    s.at = g.start?.(core.ctxOf(g, v, s)) ?? [0]
    for (const o of g.spots(core.ctxOf(g, v, s))) assert.ok(o.x - o.w / 2 >= 0 && o.x + o.w / 2 <= g.size.w && o.y - o.h / 2 >= 0 && o.y + o.h / 2 <= g.size.h, `${o.i}`)
    for (let round = 0; round < 4; round++) assert.deepEqual(g.question(v, round, core.seeded(99)), g.question(v, round, core.seeded(99)))
  })
}

test('who goes away leaves a game that waits; won, it stays won', () => {
  const g = LESSONS.staff, { v } = defaultLesson('staff'), s = core.newLesson()
  core.stepLesson(g, v, s, DT, 1, true); assert.equal(s.phase, 'show')
  for (let t = 0; t < 7; t += DT) core.stepLesson(g, v, s, DT, 0, true)
  assert.equal(s.phase, 'idle')
})
test('in time: a press a little off is one mistake, not two; before the first press nothing counts', () => {
  const p = { steps: 4, step: 0.5, hits: [[0, 2]] }, v = { window: 0.1, laps: 2 }
  const c = { v, q: [], lit: true, s: { t: 0, at: rhythmStart(p) } }
  c.s.t = 3.5; assert.equal(rhythmTick(c, p, 0), 'none')
  c.s.t = 4.02; assert.equal(rhythmPress(c, p, 0, 4.02), 'ok')
  assert.equal(rhythmPress(c, p, 0, 4.05), 'none', 'the same stroke again')
  c.s.t = 5.16; assert.equal(rhythmPress(c, p, 0, 5.16), 'miss')
  c.s.t = 5.4; assert.equal(rhythmTick(c, p, 0), 'none', 'that stroke is spent')
  c.s.t = 6.3; assert.equal(rhythmTick(c, p, 0.3), 'none', 'it may still be on its way')
  c.s.t = 6.5; assert.equal(rhythmTick(c, p, 0.3), 'miss')
  c.s.t = 7; assert.equal(rhythmPress(c, p, 0, 7), 'done')
})
test('two halves: with two players near each one has a side', () => {
  const g = LESSONS.hocket, { v } = defaultLesson('hocket')
  const { s, seen } = play(g, v, { people: 2 })
  assert.equal(s.phase, 'won'); assert.deepEqual([...new Set(seen.filter(e => e.kind === 'press').map(e => e.i))].sort(), [0, 1])
})
test('the flute answers the sheep, in any octave; another instrument does not', () => {
  const g = LESSONS.staff, { v } = defaultLesson('staff'), { placeMidi } = loadTs('lib/pigchicken/lessons/staff.ts')
  const s = { ...core.newLesson(), phase: 'play', seed: 5, at: [0] }, c = core.ctxOf(g, v, s)
  assert.equal(g.hear(c, 'flute', placeMidi(v, c.q[0]) + 12), c.q[0]); assert.equal(g.hear(c, 'sax', placeMidi(v, c.q[0])), -1)
})
test('chords: the voices that go out are the only windows that close the chord, and a wrong one costs a mistake', () => {
  const g = LESSONS.chords, { v } = defaultLesson('chords'), { chordOf, staying, outOf } = loadTs('lib/pigchicken/lessons/chords.ts')
  for (let round = 0; round < core.roundsOf(g, v); round++) {
    const s = { ...core.newLesson(), phase: 'play', seed: 9, round, at: [] }, c = core.ctxOf(g, v, s), all = chordOf(c).slice().sort((a, b) => a - b)
    assert.deepEqual(all.slice(1).map((h, k) => h - all[k]), all.slice(1).map(() => 2), 'one house between two voices')
    assert.equal(outOf(c).length, round < 2 ? 1 : 2); assert.equal(g.press(c, staying(c)[0], 0), 'none')
    assert.equal(g.press(c, all[0] + 1, 0), 'miss')
    assert.deepEqual(outOf(c).map(h => g.press(c, h, 0)), outOf(c).map((_, k, l) => k === l.length - 1 ? 'done' : 'ok'))
  }
})
test('interval: the bridge is as long as the two notes are apart, and only that length gets across', () => {
  const g = LESSONS.interval, { v } = defaultLesson('interval'), { stonesAt, STONES } = loadTs('lib/pigchicken/lessons/interval.ts')
  assert.equal(stonesAt(0), 1); assert.equal(stonesAt(1), STONES)
  for (let seed = 1; seed < 9; seed++) for (const off of [-1, 0, 1]) {
    const s = { ...core.newLesson(), phase: 'play', seed, at: [] }, c = core.ctxOf(g, v, s), { i, x } = g.solve(c), n = stonesAt(x) + off
    if (n < 1 || n > STONES) continue
    assert.equal(g.press(c, i, (n - 0.5) / STONES), off ? 'miss' : 'done', `${n} stones`)
  }
})
test('dynamics: holding grows, letting go fades; a pass with a dark lantern is one mistake', () => {
  const g = LESSONS.dynamics, { v } = defaultLesson('dynamics'), { strengthAt, passTime } = loadTs('lib/pigchicken/lessons/dynamics.ts')
  const s = { ...core.newLesson(), phase: 'play', seed: 3, at: g.start(core.ctxOf(g, v, { ...core.newLesson(), phase: 'play', seed: 3 })) }, i = g.spots(core.ctxOf(g, v, s))[0].i
  s.t = 0.2; core.pressLesson(g, v, s, i, 0.2); s.t = 1
  const c = core.ctxOf(g, v, s), up = strengthAt(c, 1).level; assert.ok(up > strengthAt(c, 0.5).level && up > 0.3)
  core.pressLesson(g, v, s, i + 1, 1); assert.ok(strengthAt(core.ctxOf(g, v, s), 1.3).level < up)
  const long = passTime(c); while (s.t < long * 1.9) core.stepLesson(g, v, s, DT, 1, true, 0, rand())
  assert.equal(s.phase, 'play'); assert.equal(s.misses, 1)
})
test('contour: no two buses have the same line, and one of them is the drum’s', () => {
  const g = LESSONS.contour, { v } = defaultLesson('contour'), { busLine, busCount } = loadTs('lib/pigchicken/lessons/contour.ts')
  for (let seed = 1; seed < 30; seed++) for (let round = 0; round < v.rounds; round++) {
    const s = { ...core.newLesson(), phase: 'play', seed, round, at: [0] }, c = core.ctxOf(g, v, s), n = busCount(c)
    const shapes = Array.from({ length: n }, (_, b) => busLine(c, b).slice(1).map((l, k) => Math.sign(l - busLine(c, b)[k])).join())
    assert.equal(new Set(shapes).size, n, `seed ${seed}, round ${round}`); assert.ok(g.solve(c).i < n)
  }
})
test('timbre: one sound at first, then more, and one jar at least is silent', () => {
  const g = LESSONS.timbre, { v } = defaultLesson('timbre')
  const many = Array.from({ length: v.rounds }, (_, round) => core.ctxOf(g, v, { ...core.newLesson(), seed: 4, round }).q.length)
  assert.deepEqual(many, [1, 1, 2, 2, 3])
})
test('Uma escala é uma escada: every stair adds up to the octave', () => {
  for (const [k, { steps }] of Object.entries(loadTs('lib/pigchicken/lessons/scale.ts').STAIRS)) assert.equal(steps.reduce((a, b) => a + b, 0), 12, k)
})

test('online: the owner decides, a follower hears its own press at once and sees the same game', () => {
  // (two copies of the store: two browsers)
  const mine = freshTs('lib/pigchicken/lesson-store.ts')
  const home = [{ id: 'a', x: 0, y: 0, params: defaultLesson('scale') }], by = [{ x: 500, y: 600 }]
  store.setLessonRole('owner'); store.setLessons(home)
  for (let t = 0; t < 8; t += DT) store.stepLessons(DT, by, false)
  const sent = JSON.parse(JSON.stringify(store.lessonNetOut()))
  assert.equal(sent.b[0][0], 'a')
  mine.setLessonRole('follower'); mine.setLessons(home); mine.receiveLessonNet(sent, true)
  const [a] = store.lessonsSeen(), [b] = mine.lessonsSeen()
  assert.equal(b.state.phase, 'play'); assert.equal(b.state.seed, a.state.seed)
  mine.pressSpot('a', 2)
  assert.equal(mine.takeLessonNews().length, 1)
  store.takeLessonNews(); store.receiveLessonNet(JSON.parse(JSON.stringify(mine.lessonNetOut())), false)
  assert.equal(a.state.at[0], 1)
  mine.receiveLessonNet(JSON.parse(JSON.stringify(store.lessonNetOut())), true)
  assert.equal(b.state.at[0], 1); assert.equal(mine.takeLessonNews().filter(n => n.event.kind === 'press').length, 0, 'heard once')
  // nonsense changes nothing
  for (const bad of [null, 3, { b: 3 }, { b: [['a', 99]] }, { b: [['a', 2, NaN, 1, 1, 1, 1, [], []]] }]) mine.receiveLessonNet(bad, true)
  assert.equal(b.state.phase, 'play')
})

/** The clave at the start of her turn: everything heard, `x` s in. */
function claveAt(x, extra = {}) {
  const g = LESSONS.clave, v = core.normalizeValues(g, { ...defaultLesson('clave').v, ...extra }), s = core.newLesson(), r = rand(), seen = []
  while (s.phase !== 'play') seen.push(...core.stepLesson(g, v, s, DT, 1, true, 0, r))
  while (s.t < x) seen.push(...core.stepLesson(g, v, s, DT, 1, true, 0, r))
  return { g, v, s, seen, press: at => core.pressLesson(g, v, s, 0, at) }
}
test('clave: a right stroke lights its lamp green, a wrong one the lamp it fell on red, and costs a couple at once', () => {
  const step = 30 / 132
  const { s, press } = claveAt(3 * step)
  assert.deepEqual(press(3 * step).at(-1), { kind: 'ok', mark: 3 }); assert.deepEqual(s.marks.get(3), { t: 0, good: true })
  const off = claveAt(8 * step)
  assert.deepEqual(off.press(8 * step).at(-1), { kind: 'miss', mark: 8 }); assert.equal(off.s.misses, 1); assert.equal(off.s.marks.get(8).good, false)
})
test('clave: each mistake is one of "Erros até quebrar", and the last of them breaks it', () => {
  const step = 30 / 132, { s, press } = claveAt(8 * step, { misses: 10 })
  for (let i = 1; i <= 10; i++) { assert.equal(s.phase, 'play'); press(s.t); assert.equal(s.misses, i) }
  assert.equal(s.phase, 'broken')
})
test('clave: a hair before her turn begins, the first stroke already counts', () => {
  const g = LESSONS.clave, { v } = defaultLesson('clave'), s = core.newLesson(), r = rand(), long = () => g.demoTime(core.ctxOf(g, v, s))
  core.stepLesson(g, v, s, DT, 1, true, 0, r)
  while (s.t < long() - 0.5) core.stepLesson(g, v, s, DT, 1, true, 0, r)
  assert.equal(core.pressLesson(g, v, s, 0, core.pressTime(g, v, s)).length, 0, 'too early: still listening')
  while (s.t < long() - 0.05) core.stepLesson(g, v, s, DT, 1, true, 0, r)
  assert.ok(core.takesPress(g, v, s)); core.pressLesson(g, v, s, 0, core.pressTime(g, v, s))
  const seen = []; while (s.phase !== 'play') seen.push(...core.stepLesson(g, v, s, DT, 1, true, 0, r))
  assert.ok(seen.some(e => e.kind === 'ok' && e.mark === 0)); assert.equal(s.misses, 0)
})
test('in time: the last stroke missed is a mistake and still ends the round', () => {
  const p = { steps: 4, step: 0.5, hits: [[0]] }, c = { v: { window: 0.1, laps: 1 }, q: [], lit: true, s: { t: 0, at: [1, 0, 1] } }
  c.s.t = 0.5; assert.equal(rhythmTick(c, p, 0), 'last')
})
test('a press outside her turn is never a mistake, in any game, up to the very turn of the phase', () => {
  for (const [id, g] of Object.entries(LESSONS)) for (const opt of id === 'clave' ? ['son32', 'son23', 'rumba23', 'own'] : [null]) {
    // (own: a clave with no stroke near the start)
    const v = core.normalizeValues(g, { ...defaultLesson(id).v, ...(opt ? { pattern: opt, steps: 0b1000100000 } : {}) })
    for (const every of [1, 7]) {
      const s = core.newLesson(), r = rand(), seen = []
      core.stepLesson(g, v, s, DT, 1, true, 0, r)
      for (let n = 0; s.phase === 'show'; n++) {
        if (n % every === 0) for (const o of g.spots(core.ctxOf(g, v, s))) seen.push(...core.pressLesson(g, v, s, o.i, core.pressTime(g, v, s)))
        seen.push(...core.stepLesson(g, v, s, DT, 1, true, 0, r))
      }
      assert.equal(s.misses, 0, `${id} ${opt}`); assert.equal(count(seen, 'miss') + count(seen, 'soft') + count(seen, 'break'), 0, `${id} ${opt}`)
      // the round won: nothing more counts until the next one
      core.stepLesson(g, v, Object.assign(s, { phase: 'clear', t: 0 }), DT, 1, true, 0, r)
      for (const o of g.spots(core.ctxOf(g, v, s))) core.pressLesson(g, v, s, o.i, s.t)
      assert.equal(s.misses, 0, id)
    }
  }
})

test('blues: the last bar on the wrong track is a mistake and still ends the round', () => {
  const g = LESSONS.blues
  for (const form of ['twelve', 'turn', 'quick', 'eight']) {
    const v = { ...defaultLesson('blues').v, form }, s = core.newLesson(), r = rand(), seen = []
    for (let t = 0; t < 90 && s.round < 1; t += DT) {
      seen.push(...core.stepLesson(g, v, s, DT, 1, true, 0, r))
      if (s.phase !== 'play' || s.round) continue
      const c = core.ctxOf(g, v, s), last = s.at[1] === c.q.length - 1, next = last ? { i: c.q.at(-1) === 1 ? 4 : 1 } : g.solve(c)
      if (next && s.at[0] !== next.i) core.pressLesson(g, v, s, next.i, 0)
    }
    assert.equal(s.round, 1, form); assert.equal(count(seen, 'miss'), 1, form)
  }
})
test('what a press sounds is the note of the moment it was pressed, not of the next one', () => {
  const g = LESSONS.scale, { v } = defaultLesson('scale'), s = { ...core.newLesson(), phase: 'play', seed: 5, at: [0] }, c = core.ctxOf(g, v, s)
  const stair = g.reward(c).map(q => q.s.m).slice(1, c.q.length + 1)
  assert.deepEqual(c.q.map(i => core.pressLesson(g, v, s, i, 0)[0].s[0].m), stair)
  const h = LESSONS.hocket, hv = defaultLesson('hocket').v, { hocketNote } = loadTs('lib/pigchicken/lessons/hocket.ts')
  const { s: end, seen } = play(h, hv, { stop: x => x.phase === 'clear' }), strokes = hv.laps * 2
  // (the slow round has two strokes of hers in each lap, on 0 and 4)
  assert.equal(end.at[1], strokes); assert.equal(seen.filter(e => e.kind === 'press').at(-1).s[0].m, hocketNote(4, hv.laps - 1) + 12, 'the last stroke of the round too')
})
test('a stroke nobody played shows red on its own stone, with the wait for the net too', () => {
  for (const id of ['meter', 'hocket']) for (const grace of [0, 0.3]) {
    const g = LESSONS[id], { v } = defaultLesson(id), s = core.newLesson(), r = rand()
    while (s.phase !== 'play') core.stepLesson(g, v, s, DT, 1, true, grace, r)
    let want = null
    for (let n = 0; n < 2000 && want === null; n++) { core.stepLesson(g, v, s, DT, 1, true, grace, r); const next = g.solve(core.ctxOf(g, v, s)); if (next.at <= s.t) { core.pressLesson(g, v, s, next.i, s.t); const miss = g.solve(core.ctxOf(g, v, s)); want = g.mark(core.ctxOf(g, v, s), miss.i, miss.at, true) } }
    let seen = []
    while (!seen.some(e => e.kind === 'miss')) seen = core.stepLesson(g, v, s, DT, 1, true, grace, r)
    assert.equal(seen.find(e => e.kind === 'miss').mark, want, `${id}, ${grace}`)
  }
})
test('the flute: a note that is not on the staff is never the right place', () => {
  const g = LESSONS.staff
  for (const clef of ['treble', 'bass']) for (let midi = 48; midi < 90; midi++) for (let place = 0; place < 9; place++) {
    if ([0, 2, 4, 5, 7, 9, 11].includes(midi % 12)) continue
    const c = { v: { ...defaultLesson('staff').v, clef }, q: [place], lit: true, s: { at: [0] } }, i = g.hear(c, 'flute', midi)
    assert.ok(i >= 0 && i < 9 && i !== place, `${clef} ${midi} ${place}`)
  }
})
