const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')

const gong = loadTs('lib/pigchicken/gong.ts')
const layout = loadTs('lib/pigchicken/layout.ts')
const sync = loadTs('lib/pigchicken/layout-sync.ts')

test('a Gongo saved comes back the same; odd values are cleaned and clamped', () => {
  const g = { hits: 7, lamps: false, forget: 6, temple: true }
  assert.deepEqual(gong.normalizeGong(JSON.parse(JSON.stringify(g))), g)
  assert.deepEqual(gong.normalizeGong(null), gong.defaultGong())
  const odd = gong.normalizeGong({ song: 'Não Vale!', hits: 99, title: 'x', lamps: 'sim', forget: -3, stopHits: 40 })
  assert.ok(!('song' in odd) && !('title' in odd) && !('stopHits' in odd), 'an old song, title or stopping strikes are left out')
  assert.equal(odd.hits, gong.GONG_HITS.max)
  assert.equal(odd.lamps, true)
  assert.equal(odd.forget, 0)
})

test("the sequencers' goal: no least accuracy, 3 hearts, no item prize and 100 Piks by default, clamped", () => {
  const fw = gong.defaultPlayer().fireworks
  assert.deepEqual(gong.defaultPlayer(), { minAccuracy: 0, hearts: 3, prize: [], piks: 100, fireworks: fw })
  assert.deepEqual(gong.normalizePlayer({ minAccuracy: 70, hearts: 5 }), { minAccuracy: 70, hearts: 5, prize: [], piks: 100, fireworks: fw })
  assert.deepEqual(gong.normalizePlayer({ minAccuracy: 140, hearts: 0 }), { minAccuracy: 100, hearts: 1, prize: [], piks: 100, fireworks: fw })
  // the prize for a won song: lines like a Baú's (unknown items leave, chances clamped, at most 12 lines)
  assert.deepEqual(gong.normalizePlayer({ prize: [{ pick: 'key', chance: 100 }, { pick: 'nope', chance: 50 }, { pick: 'magic', chance: 150 }] }).prize, [{ pick: 'key', chance: 100 }, { pick: 'magic', chance: 100 }])
  assert.equal(gong.normalizePlayer({ prize: Array.from({ length: 20 }, () => ({ pick: 'any', chance: 50 })) }).prize.length, 12)
  assert.deepEqual(gong.normalizePlayer('x'), gong.defaultPlayer())
  for (const kind of ['jukebox', 'vitrola']) {
    const e = layout.normalizeElement(JSON.parse(JSON.stringify(layout.createElement(kind, 0, 0))))
    assert.deepEqual(e.params.player, gong.defaultPlayer(), kind)
  }
})

test('strikes: the count starts the song; while a song plays in its zone they are dull and count nothing', () => {
  const p = { ...gong.defaultGong(), hits: 3 }
  const run = gong.newGongRun()
  assert.equal(gong.strikeGong(run, p, false), 'count')
  assert.equal(gong.strikeGong(run, p, false), 'count')
  assert.equal(gong.strikeGong(run, p, false), 'start')
  assert.equal(run.hits, 0)
  for (let i = 0; i < 5; i++) assert.equal(gong.strikeGong(run, p, true), 'dull')
  assert.equal(run.hits, 0, 'the dull strikes leave the count alone')
  assert.equal(gong.strikeGong(run, p, false), 'count', 'the song over, they count again')
})

test('Gongos require melee and sequencers are selected with Usar', () => {
  for (const label of ['gong', 'gong:a1']) assert.equal(gong.meleeOnlyLabel(label), true, label)
  for (const label of ['jukebox', 'jukebox:b2', 'vitrola:c3']) {
    assert.equal(gong.isSequencerLabel(label), true, label)
    assert.equal(gong.meleeOnlyLabel(label), false, label)
  }
  for (const label of ['reset', 'aliens', 'zombies', 'pattern', 'zcount', '', undefined]) assert.equal(gong.meleeOnlyLabel(label), false, String(label))
})

test('time: a count left too long is forgotten (or never, with 0)', () => {
  const run = gong.newGongRun()
  const p = { ...gong.defaultGong(), hits: 5, forget: 2 }
  gong.strikeGong(run, p, false); gong.strikeGong(run, p, false)
  gong.stepGong(run, { ...p, forget: 0 }, 10)
  assert.equal(run.hits, 2)
  run.since = 0
  gong.stepGong(run, p, 1.5); assert.equal(run.hits, 2)
  gong.stepGong(run, p, 1); assert.equal(run.hits, 0)
})

test('in the layout: Gongo, Jukebox and Vitrola keep their size, stand where dropped and become the game\'s buttons', () => {
  const g = layout.createElement('gong', 500, 600)
  assert.deepEqual([g.w, g.h], [gong.GONG_BOX.w, gong.GONG_BOX.h])
  assert.deepEqual(g.params.gong, gong.defaultGong())
  const j = layout.normalizeElement({ ...layout.createElement('jukebox', 900, 600), w: 999, h: 5, solid: true })
  assert.deepEqual([j.w, j.h, j.solid], [gong.JUKEBOX_BOX.w, gong.JUKEBOX_BOX.h, false])
  const v = layout.normalizeElement({ ...layout.createElement('vitrola', 1400, 600), w: 999, h: 5 })
  assert.deepEqual([v.w, v.h], [gong.VITROLA_BOX.w, gong.VITROLA_BOX.h])
  const targets = []
  const combat = { targets, racks: [], addButton(x, y, label, w, h) { targets.push({ id: targets.length, kind: 'button', x, home: x, y, w, h, label, vx: 0 }) } }
  const s = sync.createLayoutSync(combat)
  s.sync([g, j, v], 8)
  assert.deepEqual(targets.map(t => t.label), [`gong:${g.id}`, `jukebox:${j.id}`, `vitrola:${v.id}`])
  assert.ok(targets.slice(1).every(t => sync.isSequencerLabel(t.label)) && !sync.isSequencerLabel(targets[0].label))
  assert.equal(targets[0].x, g.x + g.w / 2)
  assert.equal(targets[0].y, g.y + g.h - 40, 'the gong\'s art stands on the box\'s bottom')
  s.sync([j, v], 8)
  assert.deepEqual(targets.map(t => t.label), [`jukebox:${j.id}`, `vitrola:${v.id}`], 'deleted: its button goes')
})

test('Usar finds a Jukebox or Vitrola only in the player’s dome or when both are outside', () => {
  const dome = layout.normalizeElement({ ...layout.createElement('dome', 900, 600), id: 'dome', x: 450, y: 350, w: 900, h: 550 })
  const jukebox = layout.createElement('jukebox', 750, 900 - gong.JUKEBOX_BOX.h / 2)
  const vitrola = layout.createElement('vitrola', 1050, 900 - gong.VITROLA_BOX.h / 2)
  const outsideX = 1600
  const outside = { ...jukebox, id: 'outside', x: outsideX - jukebox.w / 2 }
  const targets = []
  const combat = { targets, addButton(x, y, label, w, h) { targets.push({ kind: 'button', x, home: x, y, w, h, label, vx: 0 }) } }
  const s = sync.createLayoutSync(combat)
  s.sync([dome, jukebox, vitrola, outside], 8)

  const body = { y: 900, scale: 1, grounded: true }
  const find = (x, room, available = () => true) => gong.sequencerAt(targets, { ...body, x, room }, available)
  for (const [i, x] of [[0, 750], [1, 1050]]) {
    assert.equal(find(x, dome.id), targets[i])
    assert.equal(find(x, null), undefined, 'passing in front of the dome')
    assert.equal(find(x, 'another-dome'), undefined)
    assert.equal(find(x, dome.id, () => false), undefined, 'the zone is already playing')
    assert.equal(gong.sequencerAt(targets, { ...body, x, room: dome.id, grounded: false }, () => true), undefined)
  }
  assert.equal(find(outsideX, null), targets[2])
  assert.equal(find(outsideX, dome.id), undefined)

  s.sync([jukebox, vitrola, outside], 8)
  assert.equal(find(750, dome.id), undefined, 'the dome was removed from the layout')
  assert.equal(find(750, null), targets[0])
})
