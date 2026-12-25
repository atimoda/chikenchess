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
    assert.equal(of('entry').length, 1)
    assert.ok(of('portal').some(e => e.params.portalTarget === layout.DEFAULT_PATIO_TARGET))
    const end = layout.worldEnd(l.settings.screens)
    for (const e of l.elements) if (e.kind !== 'zone' && !e.depth) assert.ok(e.x >= 0 && e.x + e.w <= end, `${e.id} inside the world`)
    assert.equal(new Set(l.elements.map(e => e.id)).size, l.elements.length)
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

test('a phase\'s cutscene plays before its playground, once per browser', () => {
  const phases = loadTs('lib/cutscene/phases.ts'), id = pg.cityPlayground('dortmund-1966'), kept = new Map()
  const before = globalThis.window
  globalThis.window = { localStorage: { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) } }
  try {
    assert.equal(typeof phases.pendingCutscene(id), 'function')
    assert.equal(phases.pendingCutscene(pg.cityPlayground('paris-1913')), null)
    phases.markCutsceneSeen(id)
    assert.equal(phases.pendingCutscene(id), null)
  } finally { globalThis.window = before }
  for (const patio of Object.keys(phases.PHASE_CUTSCENES)) assert.ok(pg.isPlaygroundPatio(patio))
})
