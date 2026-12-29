// The campaign's playgrounds (lib/campaign-playgrounds.ts): each one is an example Pátio with its city's table.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')

const pg = loadTs('lib/campaign-playgrounds.ts')
const layout = loadTs('lib/pigchicken/layout.ts')
const { EXAMPLE_PATIOS } = loadTs('lib/pigchicken/example-seed.ts')
const { getCityById } = loadTs('lib/cities-data.ts')

test('each campaign playground is an example Pátio with a table set to its city and a way back', () => {
  for (const [city, id] of Object.entries(pg.CAMPAIGN_PLAYGROUNDS)) {
    assert.ok(getCityById(city), city)
    const ex = EXAMPLE_PATIOS.find(e => e.id === id)
    assert.ok(ex, city)
    const l = ex.layout(), of = kind => l.elements.filter(e => e.kind === kind)
    assert.deepEqual(layout.normalizeLayout(JSON.parse(JSON.stringify(l))).elements, l.elements, 'nothing is lost or changed when it is read back')
    assert.deepEqual(of('chesstable').map(e => e.params.chessTable.city), [city])
    // the phase's city goes without saying: no photo over the table, no options to change on it
    assert.ok(of('chesstable').every(e => !e.params.chessTable.photo && !e.params.chessTable.tags))
    assert.equal(of('entry').length, 1)
    assert.ok(of('portal').some(e => e.params.portalTarget === layout.DEFAULT_PATIO_TARGET))
    const end = layout.worldEnd(l.settings.screens)
    for (const e of l.elements) if (e.kind !== 'zone' && !e.depth && !(e.kind === 'ground' && !e.solid && !e.hard)) // (a painted road goes on past the edge)
      assert.ok(e.x >= 0 && e.x + e.w <= end, `${e.id} inside the world`)
    assert.equal(new Set(l.elements.map(e => e.id)).size, l.elements.length)
  }
})

test('a phase is titled "year city - game", within the database\'s 60 characters', () => {
  for (const id of Object.values(pg.CAMPAIGN_PLAYGROUNDS)) {
    const { name } = EXAMPLE_PATIOS.find(e => e.id === id)
    assert.match(name, /^(1[0-9]|20)\d\d \S.* - \S.*$/)
    assert.ok(name.length <= 60, name)
  }
})

test('only the playground of a city counts as its campaign match', () => {
  const id = pg.cityPlayground('paris-1913')
  assert.equal(pg.isCampaignTable(id, 'paris-1913'), true)
  assert.equal(pg.isCampaignTable(id, 'vienna-1825'), false)
  assert.equal(pg.isCampaignTable(null, 'paris-1913'), false)
  assert.equal(pg.isCampaignTable('5e7a0c11-0008-4e5a-9c0d-ec5a3b1e0008', 'paris-1913'), false)
  assert.equal(pg.cityPlayground('constructor'), null)
})

test('Paris 1913: swords to duel with, and the players hurt each other', () => {
  const l = EXAMPLE_PATIOS.find(e => e.id === pg.cityPlayground('paris-1913')).layout()
  assert.equal(l.settings.pvp, true)
  assert.ok(l.elements.filter(e => e.kind === 'rack' && e.params.item === 'epee').length >= 2)
  // the master's answers all lead to a line that exists
  const { lines } = l.elements.find(e => e.kind === 'npc').params.npc
  const ids = new Set(lines.map(x => x.id))
  for (const x of lines) for (const to of [x.to, ...x.choices.map(c => c.to)]) assert.ok(to === 'next' || to === 'end' || ids.has(to), to)
})

test('Dortmund 1966: a pistol on the street, the baton on the opera\'s stage, and no name written over it', () => {
  const l = EXAMPLE_PATIOS.find(e => e.id === pg.cityPlayground('dortmund-1966')).layout()
  const opera = l.elements.find(e => e.kind === 'opera'), rack = l.elements.find(e => e.kind === 'rack' && e.params.item === 'baton')
  assert.equal(l.elements.filter(e => e.kind === 'loose' && e.params.item === 'pistol').length, 1)
  assert.equal(rack.params.hideName, true)
  // what falls there lands on the stage
  const floor = layout.layoutFloorBelow(l.elements, rack.x + rack.w / 2, rack.y)
  assert.equal(floor, opera.y + opera.h - 84)
  assert.equal(l.elements.find(e => e.kind === 'entry').x < 1500, true, 'she is born by the tractor')
})

test('a phase\'s cutscene plays every time its playground opens', async () => {
  const { PHASE_CUTSCENES, phaseOpening } = loadTs('lib/cutscene/phases.ts'), id = pg.cityPlayground('dortmund-1966')
  for (const patio of Object.keys(PHASE_CUTSCENES)) assert.ok(pg.isPlaygroundPatio(patio))
  // by its address, or coming from the globe, which already played it
  assert.equal(phaseOpening.before(null), null)
  assert.equal(phaseOpening.before(pg.cityPlayground('paris-1913')), null)
  assert.equal(phaseOpening.before(id), id)
  phaseOpening.over(id)
  assert.equal(phaseOpening.before(id), null)
  phaseOpening.leave()
  assert.equal(phaseOpening.before(id), id, 'back on the globe, the next time plays it again')
  // from inside another Pátio: that one waits for the end, each time
  await phaseOpening.play(null)
  await phaseOpening.play(pg.cityPlayground('paris-1913'))
  for (let i = 0; i < 2; i++) {
    let left = false
    const wait = phaseOpening.play(id).then(() => { left = true })
    await Promise.resolve()
    assert.equal(phaseOpening.playing(), id); assert.equal(left, false)
    phaseOpening.over(id); await wait
    assert.equal(phaseOpening.playing(), null); assert.equal(phaseOpening.before(id), null)
  }
})

test('Düsseldorf 1970: the drummer waits by the table and asks for the Chave the factory gives', () => {
  const l = EXAMPLE_PATIOS.find(e => e.id === pg.cityPlayground('dusseldorf')).layout(), npcs = l.elements.filter(e => e.kind === 'npc')
  assert.equal(npcs.length, 1)
  const { npc } = npcs[0].params, N = loadTs('lib/pigchicken/npc.ts'), table = l.elements.find(e => e.kind === 'chesstable')
  assert.deepEqual([npc.breed, npc.routine, npc.chess.game, npc.chess.bot], ['humano-baterista', 'chess', 'key', 'medium'])
  assert.ok(Math.abs(npcs[0].x + npcs[0].w / 2 - (table.x + table.w / 2)) < npc.radius, 'the table is in sight of him')
  assert.ok(npcs[0].x + npcs[0].w < table.x)
  // who comes to talk hears of the factory first; then the Chave decides
  assert.equal(N.npcTalkNext(npc, 'l2'), 'ask')
  assert.equal(N.npcTalkNext(npc, 'ask', 0, false), 'nokey'); assert.equal(N.npcTalkNext(npc, 'ask', 0, true), 'know')
  assert.equal(N.npcTalkWay(npc, 'nokey', 0), 'chess'); assert.equal(N.npcTalkWay(npc, 'hand', 0), 'play')
})
