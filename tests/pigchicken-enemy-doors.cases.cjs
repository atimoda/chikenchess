const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { houseRooms, roomShotWalls, roomWays, elementRoom } = loadTs('lib/pigchicken/house-rooms.ts')
const { housePreset } = loadTs('lib/pigchicken/houses.ts')
const { defaultDome } = loadTs('lib/pigchicken/dome.ts')
const { createElement, layoutBoxes } = loadTs('lib/pigchicken/layout.ts')
const { createLayoutSync } = loadTs('lib/pigchicken/layout-sync.ts')
const { DOOR_GAP, hasPlace } = loadTs('lib/pigchicken/enemy-doors.ts')
const { exportFoes, importFoes, newFoeCache } = loadTs('lib/pigchicken/net-world.ts')
const { houseRoomsStore, setHouseRoom, clearHouseRooms } = loadTs('lib/pigchicken/house-rooms-store.ts')

const G = 930, DT = 1 / 60
const put = (kind, x, w, h, params = {}, more = {}) => ({ ...createElement(kind, 0, 0, params), id: `${kind}-${x}`, x, y: G - h, w, h, ...more })
const house = () => put('house', 1000, 420, 610, { house: { ...housePreset('town', 7), floors: 3, shop: 'none' } })
const dome = () => put('dome', 1000, 1000, 580, { dome: defaultDome() })
const roomsOf = els => new Map(houseRooms(els).map(r => [r.id, { id: r.id, ...roomShotWalls(r), ...roomWays(r) }]))
const input = { fire: false, melee: false, reload: false, next: false, grab: false, throw: false, slot: null }
const stepper = c => (x, secs, y = G) => { for (let t = 0; t < secs; t += DT) c.step(DT, { x, y, vx: 0, vy: 0, face: 1, scale: 0.5, grounded: true, state: 'idle', species: 'galinha' }, { x, y: y - 60 }, { x: x + 20, y: y - 60 }, 0, input, [], G, () => {}, {}) }

test('zombies outside come in one at a time by the door, bite only inside, and go out again after her', () => {
  const c = createCombat(), step = stepper(c), rooms = roomsOf([house()]), [room] = rooms.values()
  const door = (room.doors[0].l + room.doors[0].r) / 2, her = room.rect.r - 60
  c.setHouseRooms(rooms); c.setPlayerRoom('p1', room)
  for (const x of [door - 300, door - 310, door - 320]) c.addTrainingZombie(x, G)
  const zs = c.targets.filter(t => t.kind === 'zombie'), came = new Map()
  zs.forEach(z => { z.data.speed = 70 })
  for (let t = 0; t < 14; t += DT) {
    step(her, DT, room.groundY)
    for (const z of zs) if (z.room && !came.has(z)) { came.set(z, t); assert.ok(Math.abs(z.x - door) < 20, `at the door: ${z.x} ${door}`) }
    for (const z of zs) if (!z.room) assert.notEqual(z.state, 'attack', 'no bite through the wall')
  }
  const times = [...came.values()].sort((a, b) => a - b)
  assert.equal(times.length, 3)
  assert.ok(times[1] - times[0] >= DOOR_GAP - 0.05 && times[2] - times[1] >= DOOR_GAP - 0.05, `one at a time: ${times}`)
  assert.ok(c.kills.bites > 0, 'inside they bite')
  assert.ok(zs.every(z => z.x > room.rect.l && z.x < room.rect.r))
  c.setPlayerRoom('p1', null)
  step(door - 900, 12)
  assert.ok(zs.every(z => !z.room && z.y === G && z.x < door), 'they followed her out')
})

test('she is upstairs: the ones inside wander between the walls, without walking against one', () => {
  const c = createCombat(), step = stepper(c), rooms = roomsOf([house()]), [room] = rooms.values()
  c.setHouseRooms(rooms); c.setPlayerRoom('p1', room)
  c.addTrainingZombie((room.doors[0].l + room.doors[0].r) / 2, G)
  const z = c.targets.at(-1), her = room.rect.r - 40
  step(her, 0.2, room.groundY)
  assert.equal(z.room, room.id)
  let against = 0, most = 0
  for (let t = 0; t < 30; t += DT) {
    const x = z.x
    step(her, DT, room.groundY - 400)
    against = z.state === 'walk' && z.x === x ? against + DT : 0
    most = Math.max(most, against)
  }
  assert.ok(most < 0.3, `walked in place for ${most}`)
})

test('a house that is gone leaves its zombies outside', () => {
  const c = createCombat(), step = stepper(c), rooms = roomsOf([house()]), [room] = rooms.values()
  c.setHouseRooms(rooms); c.setPlayerRoom('p1', room)
  c.addTrainingZombie((room.doors[0].l + room.doors[0].r) / 2, G)
  const z = c.targets.at(-1)
  step(room.rect.r - 60, 0.5, room.groundY)
  assert.equal(z.room, room.id)
  c.setHouseRooms(new Map()); c.setPlayerRoom('p1', null)
  step(400, 0.1)
  assert.equal(z.room, undefined)
})

test('from inside only the enemies that came in are seen; from outside, not those of a closed house', () => {
  clearHouseRooms()
  assert.equal(houseRoomsStore.showsFoe(null, undefined), true)
  assert.equal(houseRoomsStore.showsFoe(null, 'a'), false)
  setHouseRoom('p1', 'a')
  assert.equal(houseRoomsStore.showsFoe(null, undefined), false)
  assert.equal(houseRoomsStore.showsFoe(null, 'a'), true)
  assert.equal(houseRoomsStore.showsFoe('p2', undefined), true, 'the other view, of who is outside')
  assert.equal(houseRoomsStore.showsFoe('p2', 'a'), false)
  clearHouseRooms()
})

test('the songs and Templo aliens have no place: a dome does not hide them', () => {
  assert.equal(hasPlace({ kind: 'alien', data: { kind: 'temple', species: 'x', color: '#fff' } }), false)
  assert.equal(hasPlace({ kind: 'alien', data: { kind: 'alien' } }), true)
  assert.equal(hasPlace({ kind: 'button' }), false)
})

test('what stands in a dome: a shot from outside goes by, one from inside meets it', () => {
  const vitrola = put('vitrola', 1450, 120, 100), dummy = put('dummy', 1640, 46, 112), pillar = put('pillar', 1300, 40, 200)
  const els = [dome(), vitrola, dummy, pillar], rooms = houseRooms(els)
  for (const el of [vitrola, dummy, pillar]) assert.equal(elementRoom(rooms, el), els[0].id, el.kind)
  assert.equal(elementRoom(rooms, put('pillar', 980, 40, 200)), null, 'across the cover: outside')
  assert.equal(elementRoom(rooms, { ...pillar, layer: 'front' }), null)
  assert.equal(layoutBoxes(els).length, 0)
  assert.deepEqual(layoutBoxes(els, els[0].id).map(b => [b.l, b.r]), [[1300, 1340]])
  const c = createCombat(), shots = roomsOf(els)
  createLayoutSync(c).sync(els, 3)
  c.setHouseRooms(shots)
  const d = c.targets.find(t => t.dummy), v = c.targets.find(t => t.label?.startsWith('vitrola:')), before = d.hp
  assert.deepEqual([d.room, v.room], [els[0].id, els[0].id])
  const fly = (room, note) => {
    c.bullets.push({ id: 1, x: 1400, y: G - 50, vx: 900, vy: 0, dist: 0, range: 500, damage: 10, size: 4, pierce: 0, hits: new Set(), item: note ? 'guitar' : 'pistol', t: 0, explode: 0, explodeDamage: 0, fuse: 0, bounce: 0, drop: 0, ghost: false, by: 'p1', room, ...(note ? { note: { midi: 60, color: '#fff', sym: 'x', wave: 0, phase: 0, voice: 'pluck' } } : {}) })
    const b = c.bullets.at(-1)
    let far = b.x
    for (let i = 0; i < 40 && c.bullets.includes(b); i++) { stepper(c)(500, DT); far = b.x }
    return far
  }
  assert.ok(fly(undefined, true) > 1750, 'a note from outside goes past the Vitrola')
  assert.ok(fly(undefined, false) > 1750)
  assert.equal(d.hp, before)
  assert.ok(fly(shots.get(els[0].id), true) < 1600, 'from inside it stops there')
})

test('online, the room of an enemy goes along', () => {
  const c = createCombat()
  c.addTrainingZombie(500, G)
  c.targets[0].room = 'casa'
  const cache = newFoeCache(), there = [], forms = new Map()
  importFoes(there, JSON.parse(JSON.stringify(exportFoes(c.targets, 1, cache, true))), forms)
  assert.equal(there[0].room, 'casa')
  importFoes(there, JSON.parse(JSON.stringify(exportFoes(c.targets, 1, cache, false))), forms)
  assert.equal(there[0].room, 'casa'); assert.ok(there[0].data)
  delete c.targets[0].room
  importFoes(there, JSON.parse(JSON.stringify(exportFoes(c.targets, 1, cache, false))), forms)
  assert.equal(there[0].room, undefined)
})
