// The inside of the houses (lib/pigchicken/house-rooms.ts): the room, its door and its storeys, going in and out
// with Usar, and what is fired inside staying in the room (lib/pigchicken/combat.ts).
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { houseInterior, houseRoom, houseRooms, atDoor, doorAt, withinRoom, createDoorGate, roomShotWalls, roomFloorSlab, cleanNetHouses, HOUSE_DUSK, houseDuskFilter } = loadTs('lib/pigchicken/house-rooms.ts')
const { housePreset, houseRoof, HOUSE_STYLES, HOUSE_ROOFS } = loadTs('lib/pigchicken/houses.ts')
const { normalizeElement } = loadTs('lib/pigchicken/layout.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')

const house = (extra = {}, el = {}) => normalizeElement({ id: 'house-1', kind: 'house', x: 1000, y: 380, w: 400, h: 550, params: { house: { ...housePreset('cliff', 5), ...extra } }, ...el })

test('the room of every style and roof stays under the roof, between the walls, with the door on its floor', () => {
  for (const style of Object.keys(HOUSE_STYLES)) for (const roof of Object.keys(HOUSE_ROOFS)) for (const floors of [1, 2, 4]) {
    const p = { ...housePreset(style, 7), roof, floors }
    const inside = houseInterior(p)
    assert.ok(inside, `${style} ${roof}`)
    const { room, door } = inside
    for (const [, y] of houseRoof(p)) assert.ok(room.t > y, `${style} ${roof}: the ceiling is under the roof`)
    assert.ok(room.l >= 0 && room.r <= 100 && room.b === 100 && room.b - room.t > 40)
    assert.ok(door.l >= room.l && door.r <= room.r && door.b === room.b && door.t > room.t)
    // one floor for each storey above the ground one, from the top down, never crowded
    assert.ok(inside.floors.length <= floors - 1)
    let last = room.t
    for (const y of inside.floors) { assert.ok(y - last >= 9 && room.b - y >= 9); last = y }
  }
  assert.equal(houseInterior({ ...housePreset('cliff', 5), floors: 2 }).floors.length, 1)
  assert.equal(houseInterior({ ...housePreset('cliff', 5), door: false }), null, 'no door, no way in')
})

test('a house of the layout: its room in the world, and the ones nobody can go into', () => {
  const el = house({ floors: 2 }), room = houseRoom(el)
  const inside = houseInterior(el.params.house)
  assert.equal(room.id, 'house-1')
  assert.equal(room.room.l, 1000 + inside.room.l * 4); assert.equal(room.room.b, 380 + 550)
  assert.equal(room.door.b, 930); assert.equal(room.floors.length, 1)
  assert.ok(room.floors[0] > room.room.t && room.floors[0] < room.room.b)
  assert.equal(houseRoom(house({ door: false })), null)
  assert.equal(houseRoom(house({}, { layer: 'front' })), null, 'in front of the characters')
  assert.equal(houseRoom(house({}, { hidden: true })), null)
  assert.equal(houseRoom({ ...house(), solid: false }), null, 'without its floors')
  assert.equal(houseRoom(house({}, { depth: 0.4 })), null, 'part of the scenery far away')
  assert.equal(houseRooms([el, house({ door: false }, { id: 'house-2' })]).length, 1)
})

test('standing at the door, the nearest door, and still being in the room', () => {
  const room = houseRoom(house()), mid = (room.door.l + room.door.r) / 2
  const body = (x, y) => ({ x, y, scale: 0.5 })
  assert.ok(atDoor(room, body(mid, 930)))
  assert.ok(atDoor(room, body(room.door.l, 930 - 10)), 'a step above')
  assert.ok(!atDoor(room, body(room.door.l - 30, 930)), 'beside it')
  assert.ok(!atDoor(room, body(mid, 930 - 80)), 'in the air or on the floor above')
  const other = { ...room, id: 'house-2', door: { ...room.door, l: room.door.l + 30, r: room.door.r + 30 } }
  assert.equal(doorAt([room, other], body(room.door.l + 5, 930)).id, 'house-1')
  assert.equal(doorAt([room, other], body(other.door.r - 5, 930)).id, 'house-2')
  assert.equal(doorAt([room, other], body(0, 930)), null)
  assert.ok(withinRoom(room, body(room.room.l, room.room.t)))
  assert.ok(!withinRoom(room, body(room.room.l - 400, 930)), 'a portal took her away')
})

test('Usar at the door: one press that began there, never a key held on the way', () => {
  const gate = createDoorGate()
  // held since before she got to the door: nothing
  assert.equal(gate.update(null, true), false)
  assert.equal(gate.update('a', true), false)
  assert.equal(gate.update('a', true), false)
  // let go and pressed at the door: once
  assert.equal(gate.update('a', false), false)
  assert.equal(gate.update('a', true), true)
  assert.equal(gate.update('a', true), false, 'still held')
  // again, to go out
  assert.equal(gate.update('a', false), false)
  assert.equal(gate.update('a', true), true)
  // pressed away from any door
  assert.equal(gate.update(null, false), false)
  assert.equal(gate.update(null, true), false)
  // let go at one door, pressed at another one in the same frame she got there
  assert.equal(gate.update('a', false), false)
  assert.equal(gate.update('b', true), false)
})

test('the walls for what is fired inside and the ground floor under her', () => {
  const room = houseRoom(house()), { boxes, groundY } = roomShotWalls(room), { l, t, r, b } = room.room
  assert.equal(groundY, b)
  const inWall = (x, y) => boxes.some(k => x >= k.l && x <= k.r && y >= k.t && y <= k.b)
  assert.ok(!inWall((l + r) / 2, (t + b) / 2), 'the room itself is free')
  assert.ok(inWall(l - 5, (t + b) / 2) && inWall(r + 5, (t + b) / 2) && inWall((l + r) / 2, t - 5))
  assert.ok(inWall(l - 5, t - 5) && inWall(r + 5, t - 5), 'the corners are closed')
  for (const k of boxes) assert.ok(k.shots === true && k.notes === true && k.solid === true)
  const slab = roomFloorSlab(room)
  assert.equal(slab.t, b); assert.ok(slab.l < l && slab.r > r && slab.b > b)
})

const body = { x: 1200, y: 930, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const input = { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }
const bullet = (x, y, vx, extra = {}) => ({ x, y, vx, vy: 0, dist: 0, damage: 10, pierce: 0, hits: new Set(), size: 4, drop: 0, range: 5000, item: 'pistol', t: 0, explode: 0, explodeDamage: 0, fuse: 0, bounce: 0, ...extra })

test('a shot fired inside stops at the wall and touches no enemy outside; outside it is as before', () => {
  const room = houseRoom(house()), shot = { id: room.id, ...roomShotWalls(room) }
  const run = inRoom => {
    const c = createCombat()
    // an enemy in front of the façade, and one beyond the wall
    c.addTarget((room.room.l + room.room.r) / 2 + 60, 930); c.addTarget(room.room.r + 200, 930)
    const hp = c.targets.map(t => t.hp)
    c.bullets.push(bullet((room.room.l + room.room.r) / 2, 880, 900, inRoom ? { room: shot } : {}))
    let lastX = 0
    for (let i = 0; i < 120 && c.bullets.length; i++) { lastX = c.bullets[0].x; c.step(0.016, body, body, body, 0, input, [], 2000, () => {}) }
    return { c, hp, lastX }
  }
  const inside = run(true)
  assert.equal(inside.c.bullets.length, 0, 'it ended')
  assert.ok(inside.lastX <= room.room.r + 20, 'at the wall')
  assert.deepEqual(inside.c.targets.map(t => t.hp), inside.hp, 'nobody outside was hit')
  const outside = run(false)
  assert.ok(outside.c.targets[0].hp < outside.hp[0], 'the same shot outside hits the enemy in front of the house')
})

test('a rocket bursting inside hurts and pushes no enemy outside', () => {
  const room = houseRoom(house()), shot = { id: room.id, ...roomShotWalls(room) }
  for (const inRoom of [true, false]) {
    const c = createCombat()
    c.addTarget(room.room.r + 40, 930)
    const hp = c.targets[0].hp
    c.bullets.push(bullet(room.room.r - 60, 880, 900, { item: 'launcher', explode: 150, explodeDamage: 40, explodePush: 800, ...(inRoom ? { room: shot } : {}) }))
    for (let i = 0; i < 60 && c.bullets.length; i++) c.step(0.016, body, body, body, 0, input, [], 2000, () => {})
    assert.equal(c.bullets.length, 0)
    if (inRoom) { assert.equal(c.targets[0].hp, hp); assert.equal(c.targets[0].blast, undefined) }
    else assert.ok(c.targets[0].hp < hp)
  }
})

test('what a player inside fires and throws carries her room, and nothing does once she is out', () => {
  const room = houseRoom(house()), shot = { id: room.id, ...roomShotWalls(room) }
  const c = createCombat()
  c.give('pistol')
  const fire = { ...input, fire: true, firePressed: true }
  const at = { x: (room.room.l + room.room.r) / 2, y: 880 }
  c.setPlayerRoom('p1', shot)
  c.step(0.016, { ...body, x: at.x }, at, at, 0, fire, [], 2000, () => {})
  assert.ok(c.bullets.length > 0, 'she fired')
  assert.ok(c.bullets.every(b => b.room === shot))
  c.bullets.length = 0
  c.setPlayerRoom('p1', null)
  for (let i = 0; i < 80; i++) c.step(0.016, { ...body, x: at.x }, at, at, 0, input, [], 2000, () => {})
  c.step(0.016, { ...body, x: at.x }, at, at, 0, fire, [], 2000, () => {})
  assert.ok(c.bullets.length > 0 && c.bullets.every(b => b.room === undefined))
})

test("another browser's shots: hidden in a closed house, kept in the room of an open one", () => {
  const room = houseRoom(house()), shot = { id: room.id, ...roomShotWalls(room) }
  const packet = { k: 'b', i: 'pistol', x: 1200, y: 880, vx: 900, vy: 0, sz: 4, dr: 0, rg: 5000, fu: 0, bo: 0, ex: 0, ep: 0, pi: 0 }
  const c = createCombat()
  c.addRemoteShots([packet], () => 'hidden')
  assert.equal(c.bullets.length, 0)
  c.addRemoteShots([packet], () => shot)
  assert.equal(c.bullets.length, 1); assert.equal(c.bullets[0].room, shot)
  c.addRemoteShots([packet], () => null); c.addRemoteShots([packet])
  assert.equal(c.bullets.length, 3); assert.equal(c.bullets[2].room, undefined)
})

test('what a browser says of its players in the houses', () => {
  assert.deepEqual(cleanNetHouses(['house-3', '']), ['house-3', ''])
  assert.deepEqual(cleanNetHouses([]), [])
  assert.equal(cleanNetHouses(['', '', '', '', '']), null)
  assert.equal(cleanNetHouses('x'), null); assert.equal(cleanNetHouses([1]), null); assert.equal(cleanNetHouses(['x'.repeat(81)]), null)
})

test('who is where: a house opens with one of this screen inside, and hides the others in a closed one', () => {
  const { houseRoomsStore, setHouseRoom, setHouseDoors, clearHouseRooms, setNetHouseRooms, clearNetHouseRooms } = loadTs('lib/pigchicken/house-rooms-store.ts')
  let told = 0
  const off = houseRoomsStore.subscribe(() => told++)
  setHouseRoom('p1', 'a')
  assert.equal(houseRoomsStore.roomOf('p1'), 'a'); assert.ok(houseRoomsStore.isOpen('a')); assert.equal(told, 1)
  setHouseRoom('p1', 'a'); assert.equal(told, 1, 'nothing new')
  setNetHouseRooms(7, ['a', 'b'])
  assert.equal(houseRoomsStore.netHidden(7, 0), false, 'in the house that is open here')
  assert.equal(houseRoomsStore.netHidden(7, 1), true, 'in a closed one')
  assert.equal(houseRoomsStore.netHidden(7, 2), true, 'outside, while the first player of this screen is inside')
  assert.ok(houseRoomsStore.indoors); assert.equal(houseRoomsStore.localHidden('p1'), false)
  assert.equal(houseRoomsStore.localHidden('p2'), true, 'another player of this screen, left outside')
  setHouseRoom('p2', 'b'); assert.equal(houseRoomsStore.netHidden(7, 1), false); assert.equal(houseRoomsStore.localHidden('p2'), false, 'in a house of her own, open here')
  setHouseRoom('p1', null); assert.equal(houseRoomsStore.netHidden(7, 0), true); assert.ok(!houseRoomsStore.isOpen('a'))
  assert.ok(!houseRoomsStore.indoors, 'the first player is outside: the screen shows the outside again')
  assert.equal(houseRoomsStore.netHidden(7, 2), false, 'outside'); assert.equal(houseRoomsStore.localHidden('p3'), false)
  assert.equal(houseRoomsStore.netHidden(7, 1), false, 'in the house another player of this screen keeps open')
  setNetHouseRooms(7, ['', '']); assert.equal(houseRoomsStore.netRoom(7, 0), null)
  setNetHouseRooms(7, ['a']); setNetHouseRooms(7, null); assert.equal(houseRoomsStore.netHidden(7, 0), false)
  setHouseDoors(new Map([['p1', 'a']])); assert.ok(houseRoomsStore.atDoor('a'))
  assert.equal(houseRoomsStore.doorOf('p1'), 'a', 'her door: what the on-screen Usar button offers'); assert.equal(houseRoomsStore.doorOf('p2'), null)
  const before = told
  setHouseDoors(new Map([['p1', 'a']])); assert.equal(told, before, 'the same doors')
  setHouseDoors(new Map([['p2', 'a']])); assert.equal(told, before + 1, 'another player at the same door')
  assert.equal(houseRoomsStore.doorOf('p1'), null); assert.ok(houseRoomsStore.atDoor('a'))
  clearHouseRooms(); clearNetHouseRooms()
  assert.equal(houseRoomsStore.roomOf('p2'), null); assert.ok(!houseRoomsStore.atDoor('a')); assert.equal(houseRoomsStore.doorOf('p2'), null); assert.equal(houseRoomsStore.open.size, 0)
  off()
})

test('the scenery outside goes dark while someone is inside: the layer keeps its own filter and loses light', () => {
  assert.ok(HOUSE_DUSK > 0 && HOUSE_DUSK < 1)
  assert.equal(houseDuskFilter('none', false), 'none')
  assert.equal(houseDuskFilter('sepia(0.2)', false), 'sepia(0.2)')
  assert.equal(houseDuskFilter('none', true), `brightness(${HOUSE_DUSK})`)
  assert.equal(houseDuskFilter('sepia(0.2)', true), `sepia(0.2) brightness(${HOUSE_DUSK})`)
})

// ---------- what of the layout is inside a house (02/12): racks, loose items, Baús and portals ----------
const { createLayoutSync } = loadTs('lib/pigchicken/layout-sync.ts')
const { elementRoom, ROOM_KINDS, roomShotWalls: walls } = loadTs('lib/pigchicken/house-rooms.ts')
const { roomLanding } = loadTs('lib/pigchicken/combat.ts')
const { exportItems, cleanItems, importItems, dropOut, cleanDrops } = loadTs('lib/pigchicken/net-items.ts')
const { DEFAULT_ITEMS } = loadTs('lib/pigchicken/items.ts')
const at = (kind, cx, bottom, extra = {}) => { const d = { rack: [76, 62], loose: [64, 62], chest: [92, 70], portal: [150, 150], dummy: [46, 112], chalkboard: [200, 120], text: [200, 120] }[kind] ?? [80, 80]; return normalizeElement({ id: `${kind}-${cx}`, kind, x: cx - d[0] / 2, y: bottom - d[1], w: d[0], h: d[1], ...extra }) }

test('a rack, a loose item, a Baú, a portal, a Quadro de lousa or a Texto wholly between the walls belongs to the room; the rest stays outside', () => {
  const room = houseRoom(house()), rooms = [room]
  assert.equal(elementRoom(rooms, at('rack', 1200, room.room.t - 10)), null, 'on the roof')
  // a Texto saved as an element of its own comes back as a Quadro de lousa with Exibir quadro off
  assert.equal(at('text', 1200, 930).kind, 'chalkboard')
  for (const kind of ['rack', 'loose', 'chest', 'portal', 'chalkboard', 'text']) {
    assert.ok(ROOM_KINDS.includes(kind === 'text' ? 'chalkboard' : kind))
    assert.equal(elementRoom(rooms, at(kind, 1200, 930)), 'house-1', kind)
    assert.equal(elementRoom(rooms, at(kind, 1700, 930)), null, `${kind} beside it`)
  }
  assert.equal(elementRoom(rooms, at('chalkboard', 1200, 930, { depth: 0.4 })), null, 'parallax chalkboard stays outside')
  assert.equal(elementRoom(rooms, at('text', 1200, 930, { depth: 0.4 })), null, 'parallax text stays outside')
  assert.equal(elementRoom(rooms, at('chalkboard', 1200, 930, { x: 1200 - 210, w: 420 })), 'house-1', 'default-width chalkboard centered in the room belongs to it')
  assert.equal(elementRoom(rooms, at('text', 1200, 930, { x: 1200 - 210, w: 420 })), 'house-1', 'default-width text centered in the room belongs to it')
  assert.equal(elementRoom(rooms, at('text', room.room.l - 20, 930)), null, 'text centered outside the wall stays outside')
  assert.equal(elementRoom(rooms, at('dummy', 1200, 930)), null, 'a dummy is not part of the inside')
  assert.equal(elementRoom(rooms, at('rack', room.room.l + 20, 930)), null, 'across the wall: outside')
  assert.equal(elementRoom(rooms, at('rack', room.room.l + 40, 930)), 'house-1', 'just inside the wall')
  assert.equal(elementRoom(rooms, house()), null)
})

test('an item in a room rests on its floors: the storey it falls onto, else the ground floor', () => {
  const room = houseRoom(house({ floors: 2 })), shot = { id: room.id, ...walls(room) }
  const f = room.floors[0]
  assert.deepEqual(shot.floors, room.floors)
  assert.equal(roomLanding(shot, f - 20, f - 5), null, 'still falling')
  assert.equal(roomLanding(shot, f - 5, f + 10), f, 'onto the storey')
  assert.equal(roomLanding(shot, f + 5, 931), shot.groundY, 'below it, onto the ground floor')
  const c = createCombat()
  c.setHouseRooms(new Map([[room.id, shot]]))
  c.addPickup(1200, 'pistol', f - 60, undefined, room.id)
  c.addPickup(1200, 'pistol', f - 60)
  for (let i = 0; i < 120; i++) c.step(0.016, { ...body, x: 3000 }, body, body, 0, input, [], 2000, () => {}, { world: true })
  assert.equal(c.pickups[0].y, f, 'inside: on the storey')
  assert.equal(c.pickups[1].y, 2000, 'outside the house the storey is not there')
  // the house is gone: it lies outside again
  c.setHouseRooms(new Map())
  assert.equal(c.pickups[0].room, undefined); assert.equal(c.pickups[0].resting, false)
})

test('only whoever is in the room is offered its items and opens its Baú; inside, the ones outside are not hers', () => {
  const room = houseRoom(house()), shot = { id: room.id, ...walls(room) }
  const her = { ...body, x: 1200, y: 930 }
  const make = () => {
    const c = createCombat(), sync = createLayoutSync(c)
    c.setHouseRooms(new Map([[room.id, shot]]))
    sync.sync([house(), at('loose', 1200, 930), at('chest', 1260, 930, { params: { chest: { rarity: 'simple', lock: 'free', souls: 5, reopen: 0, loot: [{ pick: 'cok', chance: 100 }] } } })], 8)
    for (let i = 0; i < 60; i++) c.step(0.016, { ...body, x: 3000 }, body, body, 0, input, [], 930, () => {}, { world: true })
    return c
  }
  const out = make()
  assert.equal(out.pickups[0].room, 'house-1'); assert.equal(out.chests[0].room, 'house-1')
  out.step(0.016, her, her, her, 0, input, [], 930, () => {}, { world: true })
  assert.equal(out.hover, null, 'from outside, in front of the façade: nothing offered')
  assert.equal(out.chestNear, null)
  out.step(0.016, her, her, her, 0, { ...input, grab: true }, [], 930, () => {}, { world: true })
  assert.equal(out.chests[0].open, false)
  const inside = make()
  inside.setPlayerRoom('p1', shot)
  inside.step(0.016, her, her, her, 0, input, [], 930, () => {}, { world: true })
  assert.equal(inside.hover, inside.pickups[0], 'inside: offered')
  // an item outside, right beside her: not hers while she is inside
  const c = createCombat()
  c.addPickup(1200, 'pistol', 930)
  c.setPlayerRoom('p1', shot)
  for (let i = 0; i < 30; i++) c.step(0.016, her, her, her, 0, input, [], 930, () => {}, { world: true })
  assert.equal(c.hover, null)
})

test("a rack inside puts its item in the room; a Baú inside drops its loot in it; the room's items go online with it", () => {
  const room = houseRoom(house()), shot = { id: room.id, ...walls(room) }
  const c = createCombat(), sync = createLayoutSync(c)
  c.setHouseRooms(new Map([[room.id, shot]]))
  const rack = (cx) => at('rack', cx, 930, { params: { item: 'pistol', respawnDelay: 0 } })
  sync.sync([house(), rack(1200), rack(1700), at('chest', 1300, 930, { params: { chest: { rarity: 'simple', lock: 'free', souls: 5, reopen: 0, loot: [{ pick: 'cok', chance: 100 }] } } })], 8)
  assert.deepEqual(c.racks.map(r => r.room), ['house-1', undefined])
  c.step(0.016, { ...body, x: 3000 }, body, body, 0, input, [], 930, () => {}, { world: true })
  const byX = x => c.pickups.find(p => p.x === x)
  assert.equal(byX(1200).room, 'house-1'); assert.equal(byX(1700).room, undefined)
  c.setPlayerRoom('p1', shot)
  const her = { ...body, x: 1300, y: 930 }
  c.step(0.016, her, her, her, 0, { ...input, grab: true }, [], 930, () => {}, { world: true })
  assert.equal(c.chests[0].open, true)
  const loot = c.pickups.filter(p => p.owned.item === 'cok')
  assert.ok(loot.length && loot.every(p => p.room === 'house-1'))
  // the rack taken out of the house: its item waiting there goes out with it
  sync.sync([house(), { ...rack(1600), id: 'rack-1200' }, rack(1700)], 8)
  c.step(0.016, { ...body, x: 3000 }, body, body, 0, input, [], 930, () => {}, { world: true })
  assert.equal(c.racks[0].room, undefined); assert.equal(c.pickups.find(p => p.owned.item === c.racks[0].item && Math.abs(p.x - 1600) < 1).room, undefined)
  // online: the owner's list and a follower's drops carry the room
  const list = exportItems([{ id: 4, owned: { item: 'pistol', ammo: 1, durability: 1 }, x: 1, y: 2, vy: 0, resting: true, noPick: 0, room: 'house-1' }, { id: 5, owned: { item: 'pistol', ammo: 1, durability: 1 }, x: 1, y: 2, vy: 0, resting: true, noPick: 0 }])
  assert.equal(list[0][7], 'house-1'); assert.equal(list[1].length, 7)
  const clean = cleanItems(JSON.parse(JSON.stringify(list)), DEFAULT_ITEMS)
  assert.equal(clean[0].room, 'house-1'); assert.equal(clean[1].room, undefined)
  const mirrors = []
  let id = 0
  importItems(mirrors, clean, new Set(), () => ++id, raw => ({ item: raw.i, ammo: raw.a, durability: raw.d }))
  assert.equal(mirrors[0].room, 'house-1'); assert.equal(mirrors[1].room, undefined)
  const drop = dropOut({ id: 1, owned: { item: 'pistol', ammo: 1, durability: 1 }, x: 1, y: 2, vy: 3, resting: false, noPick: 0.5, room: 'house-1' })
  assert.equal(drop[5], 'house-1')
  assert.equal(cleanDrops([drop], DEFAULT_ITEMS, () => 1)[0].room, 'house-1')
  assert.equal(cleanDrops([[...drop.slice(0, 5), 'x'.repeat(200)]], DEFAULT_ITEMS, () => 1)[0].room, undefined)
})

test('what lies in a room shows while its house is open here or in the Modo editor, and is used by whoever is in it', () => {
  const { houseRoomsStore, setHouseRoom, setHouseEditing, clearHouseRooms } = loadTs('lib/pigchicken/house-rooms-store.ts')
  assert.ok(houseRoomsStore.shows(null) && houseRoomsStore.shows(undefined))
  assert.ok(!houseRoomsStore.shows('a'))
  assert.ok(houseRoomsStore.inRoom('p1', null) && !houseRoomsStore.inRoom('p1', 'a'))
  setHouseRoom('p2', 'a')
  assert.ok(houseRoomsStore.shows('a'), 'open: another player of this screen is inside')
  assert.ok(houseRoomsStore.inRoom('p2', 'a') && !houseRoomsStore.inRoom('p2', null) && houseRoomsStore.inRoom('p1', null))
  clearHouseRooms()
  setHouseEditing(true); assert.ok(houseRoomsStore.shows('a')); assert.ok(houseRoomsStore.editing)
  setHouseEditing(false); assert.ok(!houseRoomsStore.shows('a'))
})

test('a saved dome preserves the two side doors and the window selection across reloads', () => {
  const { DOME_CELLS, defaultDome, domeWindows } = loadTs('lib/pigchicken/dome.ts')
  const { createElement } = loadTs('lib/pigchicken/layout.ts')
  const dome = createElement('dome', 800, 440, {
    dome: { ...defaultDome(), doors: 2, frame: 'metal', cover: 'metal', windowPercent: 37, transparency: -1, zoom: 1000 },
  })
  const saved = normalizeElement(JSON.parse(JSON.stringify(dome)))
  assert.deepEqual(saved, dome)
  assert.equal(saved.params.dome.transparency, 0)
  assert.equal(saved.params.dome.zoom, 800)
  const { lockZoom: _ignored, ...legacy } = saved.params.dome
  assert.equal(normalizeElement({ ...saved, params: { dome: legacy } }).params.dome.lockZoom, false)
  assert.equal(normalizeElement({ ...saved, params: { dome: { ...legacy, lockZoom: true } } }).params.dome.lockZoom, true)
  const room = houseRoom(saved)
  const left = { x: (room.door.l + room.door.r) / 2, y: room.room.b, scale: 1 }
  const right = { x: (room.secondDoor.l + room.secondDoor.r) / 2, y: room.room.b, scale: 1 }
  assert.equal(doorAt([room], left), room)
  assert.equal(doorAt([room], right), room)
  assert.equal(doorAt([room], { ...left, x: 800 }), null)
  const single = houseRoom({ ...saved, params: { dome: { ...saved.params.dome, doors: 1 } } })
  assert.equal(doorAt([single], right), null)
  assert.equal(houseRoom({ ...saved, hidden: true }), null)
  const windows = domeWindows(dome.id, 37)
  assert.equal(windows.size, Math.round(DOME_CELLS.length * 0.37))
  assert.deepEqual(domeWindows(saved.id, 37), windows)
  assert.equal(domeWindows(dome.id, 0).size, 0)
  assert.equal(domeWindows(dome.id, 100).size, DOME_CELLS.length)
})

test('dome front editing shares only the boundary with the rear and both faces of the physical shell', () => {
  const { defaultDome, domeMesh, domeDoors, moveDomeVertex } = loadTs('lib/pigchicken/dome.ts')
  const { shapeEdges, blockHardWalls } = loadTs('lib/chicken/hard-shapes.ts')
  const { boxContains } = loadTs('lib/pigchicken/combat.ts')
  const el = normalizeElement({
    id: 'custom-dome', kind: 'dome', x: 600, y: 350, w: 1000, h: 580,
    params: { dome: { ...defaultDome(), doors: 2, doorLeft: 36, doorRight: 63, windows: [2, 11, 2, 1000], color2: '#aaccee' } },
  })
  assert.deepEqual(el.params.dome.windows, [2, 11])
  assert.equal(el.params.dome.color2, '#aaccee')
  const original = domeMesh(el.params.dome)
  const inner = original.handles.findIndex(([x, y]) => x === 50 && y === 23)
  const adjusted = moveDomeVertex(el.params.dome, inner, 28)
  assert.equal(domeMesh(adjusted).handles[inner][1], 28)
  assert.equal(domeMesh(adjusted, true).handles[inner][1], 23)
  const boundary = moveDomeVertex(adjusted, 0, 14)
  const saved = normalizeElement({ ...el, params: { dome: boundary } })
  assert.deepEqual(saved.params.dome, boundary)
  const front = domeMesh(boundary)
  assert.notDeepEqual(front.outline, original.outline)
  assert.deepEqual(front.outline, domeMesh(boundary, true).outline)
  const room = houseRoom(saved)
  assert.deepEqual(room.outline, front.outline.map(([x, y]) => [600 + x * 10, 350 + y * 5.8]))
  const [door, second] = domeDoors(boundary)
  assert.ok(atDoor(room, { x: 600 + (door.l + door.r) * 5, y: 930, scale: 0.5 }))
  assert.ok(atDoor(room, { x: 600 + (second.l + second.r) * 5, y: 930, scale: 0.5 }))
  assert.equal(atDoor(room, { x: 835, y: 930, scale: 0.5 }), false, 'the old door position stopped working')

  const outside = shapeEdges(room.outline), inside = shapeEdges(room.outline, true)
  assert.ok(outside.some(edge => edge.kind === 'wall'))
  assert.ok(outside.some(edge => edge.kind === 'floor' && inside[edge.i].kind === 'ceil'))
  for (const [i, edge] of outside.entries()) {
    assert.deepEqual(inside[i].a, edge.a)
    assert.deepEqual(inside[i].b, edge.b)
    inside[i].n.forEach((n, axis) => assert.equal(n + edge.n[axis], 0))
  }
  const walls = inside.map(({ a, b, kind, n }) => ({ ax: a[0], ay: a[1], bx: b[0], by: b[1], wall: kind === 'wall', hardN: n }))
  assert.ok(blockHardWalls(walls, 750, 610, 780, 860, 8) > 620, 'the interior wall stops sideways movement')
  const [shell] = roomShotWalls(room).boxes
  assert.equal(boxContains(shell, 1100, 540), false, 'a shot inside the crown keeps going')
  assert.equal(boxContains(shell, 610, 540), true, 'a shot reaching the slant hits the shell')
})

test('closed domes collect only non-open visible domes and detect outside projectile overlap cleanly', () => {
  const { closedDomeRects, pointOverlapsDomes, boxOverlapsDomes } = loadTs('lib/pigchicken/dome.ts')
  const els = [
    { id: 'd1', kind: 'dome', x: 500, y: 300, w: 400, h: 300, hidden: false },
    { id: 'd2', kind: 'dome', x: 1200, y: 300, w: 400, h: 300, hidden: false },
    { id: 'd3', kind: 'dome', x: 1800, y: 300, w: 400, h: 300, hidden: true },
    { id: 'h1', kind: 'house', x: 100, y: 300, w: 300, h: 300, hidden: false },
  ]
  const open = new Set(['d2'])
  const closed = closedDomeRects(els, false, id => open.has(id))
  assert.deepEqual(closed.map(d => d.id), ['d1'], 'open and hidden domes are excluded when not editing')
  assert.deepEqual(closedDomeRects(els, true, id => open.has(id)).map(d => d.id), ['d1', 'd3'], 'hidden domes appear while editing')

  assert.equal(pointOverlapsDomes(700, 450, closed, 0), true, 'bullet passing across closed dome overlaps')
  assert.equal(pointOverlapsDomes(1350, 450, closed, 0), false, 'bullet over open dome stays on normal pass')
  assert.equal(pointOverlapsDomes(460, 450, closed, 48), true, 'padding catches long bullet trails near edge')
  assert.equal(boxOverlapsDomes(400, 450, 1000, 450, closed, 0), true, 'horizontal tracer crossing dome overlaps')
  assert.equal(boxOverlapsDomes(100, 450, 400, 450, closed, 0), false, 'tracer left of dome does not overlap')
})
