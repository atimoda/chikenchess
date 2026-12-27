// The Brazilian sítio (lib/pigchicken/farm.ts, praca-sitio.ts): the Galinheiro and its birds, how they keep their
// distance, the "Praça dos Portais" with the sítio before it and the court after it, and the Quadra as a room that is
// seen through.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const farm = loadTs('lib/pigchicken/farm.ts')
const hens = loadTs('lib/chicken/farm-hens.ts')
const follow = loadTs('lib/chicken/chick-follow.ts')
const layout = loadTs('lib/pigchicken/layout.ts')
const praca = loadTs('lib/pigchicken/praca-sitio.ts')
const menu = loadTs('lib/pigchicken/example-menu.ts')
const { worldScenes, SCENE_W, WORLD_GROUND_Y } = loadTs('lib/pigchicken/world.ts')
const { houseRooms, elementRoom } = loadTs('lib/pigchicken/house-rooms.ts')
const rooms = loadTs('lib/pigchicken/house-rooms-store.ts')

test('what is saved of a Galinheiro and of a Peça de sítio is cleaned', () => {
  assert.deepEqual(farm.normalizeCoop({ hens: 99, roosters: -4, keep: 'x', flip: 1 }), { hens: farm.COOP_HENS.max, roosters: 0, keep: farm.COOP_KEEP.default, flip: false })
  assert.deepEqual(farm.normalizeFarmProp({ style: 'castle', flip: true }), { style: 'fence', flip: true })
  for (const kind of ['court', 'ball', 'coop', 'farmprop']) {
    const el = layout.normalizeElement(layout.createElement(kind, 500, 500))
    assert.deepEqual(layout.normalizeElement(JSON.parse(JSON.stringify(el))), el, kind)
  }
})

test('every bird of a full Galinheiro has a drawing and a place in its run, also turned around', () => {
  for (let n = 0; n < farm.COOP_HENS.max; n++) assert.ok(hens.farmBird(hens.farmHen(n)), hens.farmHen(n))
  assert.ok(hens.farmBird(hens.FARM_ROOSTER))
  const el = { x: 1000, y: 600, ...farm.COOP_SIZE }
  for (const flip of [false, true]) for (let n = 0; n < 10; n++) {
    const p = farm.coopSpot(el, flip, n, 10)
    assert.ok(p.x > el.x && p.x < el.x + el.w && p.y === el.y + el.h)
    assert.ok(Math.abs(p.x + farm.coopSpot(el, !flip, n, 10).x - (2 * el.x + el.w)) < 1e-6)
  }
})

test('the birds follow from a distance: they walk up when she is far, stop before her and step away when she comes', () => {
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const walk = (from, seconds, keep = 230) => {
    const W = follow.flockWays(keep), b = follow.createFollowBrain(rand, W), me = { x: from, y: 0, vx: 0, grounded: true }, her = { x: 2000, y: 0, vx: 0, grounded: true }
    for (let t = 0; t < seconds; t += 1 / 60) {
      const { actions } = follow.followStep(b, me, her, 1 / 60, rand, W)
      me.vx = actions.right ? 300 : actions.left ? -300 : 0; me.x += me.vx / 60
    }
    return Math.abs(her.x - me.x)
  }
  for (let i = 0; i < 12; i++) {
    const far = walk(600, 14)
    assert.ok(far > 90 && far < 900, `came to ${far}`)
    assert.ok(walk(1990, 14) > 90, 'stays on top of her')
  }
  // the chicks go on as they were
  assert.equal(follow.FOLLOW.shy, 0)
})

test('the Praça: born in the Galinheiro, a walk, the square with all it had, and the court with its ball', () => {
  const l = menu.menuLayout(), entry = l.elements.filter(e => e.kind === 'entry'), coop = l.elements.find(e => e.kind === 'coop'), court = l.elements.find(e => e.kind === 'court')
  assert.equal(entry.length, 1)
  assert.ok(entry[0].x > coop.x && entry[0].x + entry[0].w < coop.x + coop.w)
  const portals = l.elements.filter(e => e.kind === 'portal')
  assert.ok(Math.min(...portals.map(e => e.x)) > coop.x + coop.w + 1500 && Math.max(...portals.map(e => e.x + e.w)) < court.x)
  const width = worldScenes(l.settings.screens) * SCENE_W
  for (const e of l.elements) if (!e.depth && e.kind !== 'tree') assert.ok(e.x >= 0 && e.x + e.w <= width, `${e.id} is out of the Pátio`)
  assert.equal(court.y + court.h, WORLD_GROUND_Y)
  const ball = l.elements.find(e => e.kind === 'ball')
  assert.equal(elementRoom(houseRooms(l.elements), ball), court.id)
  assert.equal(new Set(l.elements.map(e => e.id)).size, l.elements.length)
  assert.deepEqual(layout.normalizeLayout(JSON.parse(JSON.stringify(l))).elements.map(e => e.id), l.elements.map(e => e.id))
})

test('the sítio goes round any square: what is there only slides, less the deeper it is', () => {
  const tree = depth => layout.normalizeElement({ ...layout.createElement('tree', 1000, 500), depth })
  const near = tree(0), deep = { ...tree(0.4), id: 'deep' }
  const l = praca.withSitio({ v: layout.LAYOUT_VERSION, elements: [near, deep], settings: { screens: 1 } }, 9000, 4)
  assert.equal(l.elements.find(e => e.id === near.id).x, near.x + praca.SITIO_SHIFT)
  assert.equal(l.elements.find(e => e.id === 'deep').x, deep.x + praca.SITIO_SHIFT * 0.6)
  assert.equal(l.settings.screens, 4)
})

test('a Quadra is a room for the doors and seen through: who is in it hides nothing and is not hidden', () => {
  const s = rooms.houseRoomsStore
  rooms.setVisibleDomes(['quadra'], ['quadra'])
  rooms.setHouseRoom('p1', 'quadra')
  assert.equal(s.roomOf('p1'), 'quadra')
  assert.equal(s.shutRoomOf('p1'), null)
  assert.equal(s.indoors, false)
  assert.equal(s.localHidden('p2'), false)
  assert.equal(s.sameRoom('p1', 'p2'), true)
  assert.ok(s.occupied.has('quadra'))
  assert.equal(s.showsFoe('p2', 'quadra') && s.showsFoe('p1', null), true)
  // a house still hides
  rooms.setHouseRoom('p1', 'casa')
  assert.equal(s.indoors && s.localHidden('p2') && !s.showsFoe('p1', null), true)
  rooms.clearHouseRooms(); rooms.setVisibleDomes([])
})
