const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const B = loadTs('lib/pigchicken/button-chain.ts')
const L = loadTs('lib/pigchicken/layout.ts')
const H = loadTs('lib/pigchicken/horde-aliens.ts')
const N = loadTs('lib/pigchicken/net-world.ts')
const { copyEditorElements } = loadTs('lib/pigchicken/editor-elements.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { createLayoutSync } = loadTs('lib/pigchicken/layout-sync.ts')
const C = loadTs('lib/pigchicken/example-climb.ts')
const W = loadTs('lib/pigchicken/world.ts')

const body = { x: 400, y: 1000, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const input = { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }
const step = (c, dt = 1 / 60) => c.step(dt, body, { x: 0, y: 0 }, { x: 0, y: 0 }, 0, input, [], 1000, () => {}, { world: true })
const button = (id, params = {}, x = 100) => ({ ...L.createElement('button', x, 900, { action: 'aliens', ...params }), id })
function world(elements) {
  const c = createCombat(), sync = createLayoutSync(c)
  sync.sync(elements, 1)
  const of = id => c.targets.find(t => t.key === id)
  elements.forEach((e, i) => { of(e.id).net = 900 + i })
  const hit = id => { const t = of(id); c.applyNetHit({ id: t.net, d: 1, px: 0, x: t.x, y: t.y }); return c.pressed.splice(0).length }
  const rest = () => { for (let i = 0; i < 40; i++) step(c) }
  return { c, sync, of, hit, rest }
}

test('the layout keeps needs and needsWin; a missing button, itself or a circle locks nothing', () => {
  const el = L.normalizeElement({ id: 'b', kind: 'button', params: { action: 'aliens', needs: 'a', needsWin: true } })
  assert.equal(el.params.needs, 'a'); assert.equal(el.params.needsWin, true)
  assert.equal(L.normalizeElement({ kind: 'button', params: { action: 'aliens', needsWin: true } }).params.needsWin, undefined)
  const a = button('a'), b = button('b', { needs: 'a', needsWin: true })
  assert.deepEqual(B.buttonNeed(b, [a, b]), { id: 'a', win: true })
  assert.equal(B.buttonNeed(b, [b]), undefined)
  assert.equal(B.buttonNeed(button('x', { needs: 'x' }), [button('x', { needs: 'x' })]), undefined)
  const ring = [button('a', { needs: 'c' }), button('b', { needs: 'a' }), button('c', { needs: 'b' })]
  for (const e of ring) assert.equal(B.buttonNeed(e, ring), undefined)
  // a button that calls nobody is done by pressing it
  assert.deepEqual(B.buttonNeed(b, [{ ...a, params: { action: 'pattern' } }, b]), { id: 'a', win: false })
})

test('a locked button ignores hits until the other one is pressed, and starts locked again on reset', () => {
  const els = [button('a'), button('b', { needs: 'a' }, 300)]
  const w = world(els)
  assert.ok(w.c.buttonLocked(w.of('b')))
  assert.equal(w.hit('b'), 0); assert.ok(w.of('b').deny > 0)
  assert.equal(w.hit('a'), 1); w.rest()
  assert.ok(!w.c.buttonLocked(w.of('b'))); assert.equal(w.hit('b'), 1)
  w.sync.reset(); w.sync.sync(els, 1)
  assert.ok(w.c.buttonLocked(w.of('b')))
})

test('with needsWin it opens only when every creature the other one called is gone', () => {
  const w = world([button('a', { alienHorde: { count: 2, pattern: 'row' } }), button('b', { needs: 'a', needsWin: true }, 300)])
  w.hit('a')
  const p = w.c.pressedAliens.shift()
  assert.equal(p.b, 'a')
  w.c.spawnAliens(1000, 400, { l: 0, r: 1920 }, undefined, undefined, p.cfg, p.y, p.b)
  // creatures of another origin do not count
  w.c.spawnZombies(1000, 400, 1, { l: 0, r: 1920 })
  const wave = w.c.targets.filter(t => t.wave === 'a')
  assert.equal(wave.length, 2)
  step(w.c); assert.ok(w.c.buttonLocked(w.of('b')))
  wave[0].deadT = 0.1; step(w.c); assert.ok(w.c.buttonLocked(w.of('b')))
  wave[1].state = 'converted'; step(w.c); assert.ok(!w.c.buttonLocked(w.of('b')))
})

test('taking the enemies away is not a win; zombies carry their button too', () => {
  const w = world([button('a', { action: 'zombies' }), button('b', { needs: 'a', needsWin: true }, 300)])
  w.hit('a')
  w.c.spawnZombies(1000, 400, 3, { l: 0, r: 1920 }, w.c.pressedZombies.shift().b)
  step(w.c); w.c.clearEnemies(); step(w.c)
  assert.ok(w.c.buttonLocked(w.of('b')))
})

test('online: what was done is joined, never undone, and junk is dropped; a spawn carries its button', () => {
  const one = B.createButtonChain(), two = B.createButtonChain()
  one.press('a'); two.press('b'); two.join(one.export())
  assert.deepEqual(two.export().p.sort(), ['a', 'b'])
  const v = two.version; two.join(one.export()); two.join({ p: [3, '', 'x'.repeat(99)], w: 'no' }); two.join(null)
  assert.equal(two.version, v)
  assert.equal(N.cleanSpawn({ what: 'aliens', x: 0, y: 0, l: 0, r: 1920, b: 'a' }).b, 'a')
  assert.equal(N.cleanSpawn({ what: 'aliens', x: 0, y: 0, l: 0, r: 1920, b: 7 }).b, undefined)
})

test('copying a chain wires the copies among themselves; one alone keeps waiting for the original', () => {
  const els = [button('a'), button('b', { needs: 'a' }, 300)]
  const [a, b] = copyEditorElements(els, els)
  assert.equal(b.params.needs, a.id)
  assert.equal(copyEditorElements([els[1]], els)[0].params.needs, 'a')
})

test('a horde with notes fires them at the player in time, one without fires none, and the lobby gets the rate', () => {
  assert.deepEqual(H.cleanAlienHorde({ notes: 99 }), { notes: 8 }); assert.equal(H.cleanAlienHorde({ notes: 0 }), undefined)
  const run = notes => {
    const c = createCombat()
    c.setBlastActors?.([{ id: 'p1', box: { l: 360, r: 440, t: 850, b: 1000 }, push() {} }])
    c.spawnAliens(1000, 400, { l: 0, r: 900 }, undefined, undefined, { count: 1, pattern: 'row', shape: 'grid', move: 'still', height: 400, notes }, 900)
    const seen = new Map()
    for (let i = 0; i < 600; i++) { c.music.tick?.(1 / 60); step(c); c.noteShots.forEach(n => seen.set(n.id, n)) }
    return { c, seen: [...seen.values()] }
  }
  const { c, seen } = run(4)
  assert.ok(seen.length >= 4, `fired ${seen.length}`)
  assert.ok(seen.every(n => n.source === 'horde'))
  assert.equal(run(0).seen.length, 0)
  const net = N.exportFoes(c.targets, 1, N.newFoeCache(), true), mirrors = []
  N.importFoes(mirrors, JSON.parse(JSON.stringify(net)), new Map())
  assert.equal(mirrors[0].data.f.notes, 4)
})

test('Subida das Ilhas: 1, 2, then 10 aliens; each button waits for the one below; every step is within a jump', () => {
  const lay = C.climbLayout(), S = C.CLIMB_STAGES
  assert.deepEqual(L.normalizeLayout(JSON.parse(JSON.stringify(lay))).elements, lay.elements)
  assert.deepEqual(S.slice(0, 3).map(s => s.horde.count), [1, 2, 10])
  const buttons = S.map((_, i) => lay.elements.find(e => e.id === C.climbButtonId(i)))
  buttons.forEach((b, i) => {
    assert.deepEqual(B.buttonNeed(b, lay.elements), i ? { id: C.climbButtonId(i - 1), win: S[i].win } : undefined)
    assert.ok(i === 0 || b.y < buttons[i - 1].y)
    // the horde keeps to the scene she is in: the whole tower stands in the same one
    assert.equal(W.sceneAt(b.x), W.sceneAt(buttons[0].x))
  })
  assert.deepEqual(S.map(s => s.win), [false, false, false, true, true, true, true, true])
  const steps = lay.elements.filter(e => e.kind === 'platform').map(e => e.y)
  const floors = [...steps, ...S.map((_, i) => C.climbFloor(i))].sort((a, b) => b - a)
  floors.slice(1).forEach((y, i) => assert.ok(floors[i] - y < 125, `${floors[i]} → ${y}`))
  assert.ok(buttons.at(-1).y > W.WORLD_GROUND_Y - lay.settings.height + 700)
})
