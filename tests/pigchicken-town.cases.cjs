// The German street: the front of its houses (lib/pigchicken/town-front.ts), its two flat grounds, the trees without
// leaves and the city behind everything (lib/pigchicken/cityscape.ts).
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const H = loadTs('lib/pigchicken/houses.ts')
const T = loadTs('lib/pigchicken/town-front.ts')
const S = loadTs('lib/pigchicken/surfaces.ts')
const W = loadTs('lib/pigchicken/trees.ts')
const K = loadTs('lib/pigchicken/skyline.ts')

const town = extra => H.normalizeHouse({ ...H.housePreset('town', 7), ...extra })

test('a shop has its board and its window at the foot of the house, and the name of its trade until one is written', () => {
  for (const shop of Object.keys(T.HOUSE_SHOPS)) {
    const house = town({ shop, sign: undefined, neon: undefined }), f = T.townFront(house)
    assert.equal(!!f.board, shop !== 'none')
    for (const o of f.panes) assert.ok(o.y >= f.ground && o.y + o.h <= 100, `${shop}: a window of the ground floor stays on it`)
    if (shop !== 'none') assert.deepEqual([house.sign, house.neon], [...T.SHOP_SIGNS[shop]])
  }
  assert.equal(town({ shop: 'hats', sign: 'x'.repeat(40) }).sign.length, T.SIGN_MAX)
  assert.equal(town({ shop: 'bank' }).shop in T.HOUSE_SHOPS, true, 'a shop that does not exist becomes one that does')
})

test('every sill, the balcony and the board are floors, and they all stay on the wall', () => {
  const house = town({ shop: 'none', balcony: true, floors: 3, windows: 3, roof: 'hip' }), ids = T.townFloors(house).map(f => f.id)
  for (const id of ['cornice', 'balcony', 'lintel', 'base', 'sill-0-0']) assert.ok(ids.includes(id), id)
  assert.ok(!ids.includes('sill-1-1'), 'the balcony takes the place of the sill behind it')
  assert.ok(T.townFloors(town({ shop: 'music' })).some(f => f.id === 'board'))
  for (const { id, points } of T.townFloors(house)) for (const [x, y] of points) assert.ok(x >= -5 && x <= 105 && y > 0 && y <= 100, id)
  assert.equal(H.houseSurfaces(house, 400, 600).length > 5, true)
})

test('only a house of this style with lit windows throws light', () => {
  const el = house => ({ kind: 'house', params: { house } })
  assert.equal(T.shiningHouse(el(town({ glass: 'warm' }))), true)
  assert.equal(T.shiningHouse(el(town({ glass: 'dark' }))), false)
  assert.equal(T.shiningHouse(el(H.housePreset('cliff', 7))), false)
})

test('the cobbles and the paving are flat, and only the cobbles keep their rails', () => {
  for (const style of S.STREET_BIOMES) assert.deepEqual(S.defaultSurface('ground', style).points, [[0, 0], [100, 0], [100, 100], [0, 100]])
  assert.equal(S.normalizeSurface('ground', { style: 'cobbles', rails: true }).rails, true)
  assert.equal(S.normalizeSurface('ground', { style: 'paving', rails: true }).rails, undefined)
})

test('a tree without leaves has only branches, inside its box and the same for the same seed', () => {
  const tree = W.treePreset('plane', 12), draw = () => W.bareBranches(tree, W.treeGeometry(tree))
  assert.equal(tree.crown, 'bare')
  const twigs = draw()
  assert.ok(twigs.length > 30)
  for (const { points } of twigs) for (const [x, y] of points) assert.ok(x >= 0 && x <= 100 && y >= 0 && y <= 100)
  assert.deepEqual(draw(), twigs)
})

test('the city behind is kept with or without rows of buildings, and one that does not exist is dropped', () => {
  assert.deepEqual(K.normalizeSkyline({ rows: [], city: 'dortmund' }), { rows: [], city: 'dortmund' })
  assert.equal(K.normalizeSkyline({ rows: [], city: 'atlantis' }), undefined)
  assert.equal(K.normalizeSkyline({ rows: [{}] }).city, undefined)
})
