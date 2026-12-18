// Dano entre jogadores (Configurações do Pátio): the players' shots, blows and throws hurt the other players
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS } = loadTs('lib/pigchicken/items.ts')
const { normalizePatioSettings, patioPvp, patioSettingsAtDefault, patioSettingsDefaultsFile } = loadTs('lib/pigchicken/patio-settings.ts')
const body = { x: 0, y: 100, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const input = { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }
const tick = c => c.step(0.016, body, body, body, 0, input, [], 1000, () => {})

// p1 stands at the left, p2 in the way of the shot; each push is recorded with its damage
function world(pvp) {
  const c = createCombat(), got = { p1: [], p2: [] }
  c.setBlastActors([
    { id: 'p1', box: { l: -20, r: 20, t: 0, b: 110 }, push: (x, y, d) => got.p1.push({ x, y, d }) },
    { id: 'p2', box: { l: 120, r: 160, t: 0, b: 110 }, push: (x, y, d) => got.p2.push({ x, y, d }) },
  ])
  c.setPvp(pvp)
  return { c, got }
}
const shot = (o = {}) => ({ x: 30, y: 60, vx: 1500, vy: 0, dist: 0, damage: 12, pierce: 0, hits: new Set(), size: 2, drop: 0, range: 10000,
  item: 'pistol', t: 0, explode: 0, explodeDamage: 0, fuse: 0, bounce: 0, by: 'p1', ...o })

test('off, a shot goes through the other player', () => {
  const { c, got } = world(false)
  c.bullets.push(shot())
  for (let i = 0; i < 10; i++) tick(c)
  assert.equal(got.p2.length, 0)
})

test('on, a shot hurts the other player once, pushes away from the shooter and stops', () => {
  const { c, got } = world(true)
  c.bullets.push(shot())
  for (let i = 0; i < 10; i++) tick(c)
  assert.equal(got.p2.length, 1)
  assert.equal(got.p2[0].d, 12)
  assert.ok(got.p2[0].x > 0 && got.p2[0].y < 0)
  assert.equal(got.p1.length, 0)
  assert.equal(c.bullets.length, 0)
})

test('a shot never hurts the one who fired it', () => {
  const { c, got } = world(true)
  c.bullets.push(shot({ x: -10, vx: 600, by: 'p1' }))
  tick(c)
  assert.equal(got.p1.length, 0)
})

test('another browser\'s shot hurts the players here with its item\'s damage', () => {
  const { c, got } = world(true)
  c.bullets.push(shot({ damage: 0, remote: true, by: undefined }))
  for (let i = 0; i < 10; i++) tick(c)
  assert.equal(got.p2.length, 1)
  assert.equal(got.p2[0].d, DEFAULT_ITEMS.pistol.damage)
})

test('an instrument\'s note never hurts a player', () => {
  const { c, got } = world(true)
  c.bullets.push(shot({ item: 'keys', note: { midi: 60, color: '#fff', sym: '♪', wave: 0, phase: 0, voice: 'keys' } }))
  for (let i = 0; i < 10; i++) tick(c)
  assert.equal(got.p2.length, 0)
})

test('a thrown item hurts the other player, not the one who threw it', () => {
  const { c, got } = world(true)
  c.thrown.push({ x: 0, y: 60, vx: 900, vy: 0, spin: 0, angle: 0, owned: { item: 'pistol', ammo: 1 }, damage: 20, hit: false, by: 'p1' })
  for (let i = 0; i < 12; i++) tick(c)
  assert.equal(got.p1.length, 0)
  assert.equal(got.p2.length, 1)
  assert.equal(got.p2[0].d, 20)
})

test('the Pátio keeps the switch, and Reverter para o padrão turns it off', () => {
  assert.equal(patioPvp(undefined), false)
  assert.deepEqual(normalizePatioSettings({ pvp: true }), { pvp: true })
  assert.equal(normalizePatioSettings({ pvp: 1 }), undefined)
  assert.equal(patioPvp(normalizePatioSettings({ pvp: true })), true)
  assert.equal(patioSettingsDefaultsFile({ pvp: true }, 3).pvp, true)
  assert.equal(patioPvp(patioSettingsAtDefault({ pvp: true }, 3)), false)
})

test('a blow with the wing hurts the other player in its reach, once', () => {
  for (const pvp of [false, true]) {
    const c = createCombat(), got = []
    c.setBlastActors([
      { id: 'p1', box: { l: -20, r: 20, t: 0, b: 110 }, push: () => assert.fail('the one who hit') },
      { id: 'p2', box: { l: 30, r: 70, t: 0, b: 110 }, push: (x, y, d) => got.push({ x, y, d }) },
    ])
    c.setPvp(pvp)
    const at = { x: 0, y: 60 }, press = { ...input, melee: true }
    c.step(0.016, body, at, at, 0, press, [], 1000, () => {})
    for (let i = 0; i < 60; i++) c.step(0.016, body, at, at, 0, input, [], 1000, () => {})
    assert.equal(got.length, pvp ? 1 : 0)
    if (pvp) { assert.ok(got[0].d > 0); assert.ok(got[0].x > 0) }
  }
})

// ---------- the Pátio's match: team mates (combat.setAllies, components/pigchicken/soul-match-play.ts) ----------
test('a team mate\'s shot goes through her, an opponent\'s hurts', () => {
  const { c, got } = world(true)
  c.setAllies((a, b) => a === 'p1' && b === 'p2')
  c.bullets.push(shot())
  for (let i = 0; i < 10; i++) tick(c)
  assert.equal(got.p2.length, 0)
  c.setAllies(() => false)
  c.bullets.push(shot())
  for (let i = 0; i < 10; i++) tick(c)
  assert.equal(got.p2.length, 1)
})

test('a team mate\'s thrown item does not hurt her; another browser\'s team mate neither', () => {
  const item = () => ({ x: 0, y: 60, vx: 900, vy: 0, spin: 0, angle: 0, owned: { item: 'pistol', ammo: 1 }, damage: 20, hit: false, by: 'p1' })
  const { c, got } = world(true)
  c.setAllies(() => true)
  c.thrown.push(item())
  for (let i = 0; i < 12; i++) tick(c)
  assert.equal(got.p2.length, 0)
  // a shot of the browser 7: its players are of p2's team, not of p1's
  const w = world(true)
  w.c.setAllies(() => false, (local, pid) => local === 'p2' && pid === 7)
  w.c.bullets.push(shot({ x: 100, damage: 0, remote: true, by: undefined, pid: 7 }))
  for (let i = 0; i < 10; i++) tick(w.c)
  assert.equal(w.got.p2.length, 0)
  w.c.bullets.push(shot({ x: -60, damage: 0, remote: true, by: undefined, pid: 7 }))
  for (let i = 0; i < 10; i++) tick(w.c)
  assert.equal(w.got.p1.length, 1)
})

test('an instrument guards against a fast bullet, sends it back, and breaks instead of hurting its owner', () => {
  const { c, got } = world(true)
  c.give('flute')
  const at = { x: 0, y: 60 }
  const advance = melee => c.step(0.016, body, at, at, 0, { ...input, melee }, [], 1000, () => {})
  advance(true)
  while (!c.swing.hit) advance(false)
  got.p2.length = 0
  for (const damage of [35, 65]) {
    const b = shot({ by: 'p2', x: 110, vx: -8000, damage })
    c.bullets.push(b)
    advance(false)
    assert.equal(b.by, 'p1')
    assert.ok(b.vx > 0)
    assert.equal(got.p1.length, 0)
    if (damage === 35) assert.equal(c.held.durability, 65)
    else assert.ok(!c.held)
    advance(false)
    assert.equal(got.p2.at(-1).d, damage)
  }
  c.bullets.push(shot({ by: 'p2', x: 110, vx: -8000 }))
  advance(false)
  assert.equal(got.p1.length, 1, 'the broken instrument no longer protects her')
})

test('the second local player can return an online bullet with her own instrument', () => {
  const { c, got } = world(true)
  c.use('p2')
  c.give('flute')
  const at = { x: 140, y: 60 }
  const advance = melee => c.step(0.016, { ...body, x: 140, face: -1 }, at, at, Math.PI, { ...input, melee }, [], 1000, () => {}, { world: false })
  advance(true)
  while (!c.swing.hit) advance(false)
  c.use('p1')
  const b = shot({ x: 80, by: undefined, remote: true, pid: 123, damage: 0 })
  c.bullets.push(b)
  tick(c)
  assert.equal(b.by, 'p2')
  assert.ok(b.vx < 0)
  assert.equal(b.remote, false)
  assert.equal(b.damage, DEFAULT_ITEMS.pistol.damage)
  assert.equal(got.p2.length, 0)
  assert.ok(!c.held, 'p1 is still active')
  c.use('p2')
  assert.equal(c.held.durability, 100 - b.damage)
})

test('a remote instant shot stops at the instrument and goes back online as a bullet', () => {
  const { c, got } = world(true)
  c.setNetOn(true)
  c.give('flute')
  const at = { x: 0, y: 60 }
  for (let i = 0; i < 60 && !c.swing?.hit; i++) {
    c.step(0.016, body, at, at, 0, { ...input, melee: i === 0 }, [], 1000, () => {})
  }
  c.addRemoteShots([{ k: 't', i: 'sniper', x1: 110, y1: 60, x2: 0, y2: 60 }], undefined, 7)
  assert.equal(got.p1.length, 0)
  assert.equal(c.held.durability, 100 - DEFAULT_ITEMS.sniper.damage)
  assert.equal(c.bullets[0].by, 'p1')
  assert.equal(c.netShots.at(-1).k, 'b')
  assert.equal(c.netShots.at(-1).vx, DEFAULT_ITEMS.sniper.speed)
})
