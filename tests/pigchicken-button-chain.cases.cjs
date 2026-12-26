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

test('the layout keeps needs and needsBy; a missing button, itself or a circle locks nothing', () => {
  const el = L.normalizeElement({ id: 'b', kind: 'button', params: { action: 'aliens', needs: 'a', needsBy: 'win' } })
  assert.equal(el.params.needs, 'a'); assert.equal(el.params.needsBy, 'win')
  assert.equal(L.normalizeElement({ kind: 'button', params: { action: 'aliens', needsBy: 'win' } }).params.needsBy, undefined)
  const a = button('a'), b = button('b', { needs: 'a', needsBy: 'win' })
  assert.deepEqual(B.buttonNeed(b, [a, b]), { id: 'a', by: 'win', n: 5, self: 'b' })
  assert.equal(B.buttonNeed(b, [b]), undefined)
  assert.equal(B.buttonNeed(button('x', { needs: 'x' }), [button('x', { needs: 'x' })]), undefined)
  const ring = [button('a', { needs: 'c' }), button('b', { needs: 'a' }), button('c', { needs: 'b' })]
  for (const e of ring) assert.equal(B.buttonNeed(e, ring), undefined)
  // a button that calls nobody is done by pressing it
  assert.deepEqual(B.buttonNeed(b, [{ ...a, params: { action: 'pattern' } }, b]), { id: 'a', by: 'press', n: 5, self: 'b' })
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

test('with needsBy win it opens only when every creature the other one called is gone', () => {
  const w = world([button('a', { alienHorde: { count: 2, pattern: 'row' } }), button('b', { needs: 'a', needsBy: 'win' }, 300)])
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
  const w = world([button('a', { action: 'zombies' }), button('b', { needs: 'a', needsBy: 'win' }, 300)])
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
  assert.deepEqual(H.cleanAlienHorde({ notes: 99 }), { notes: 8 }); assert.equal(H.cleanAlienHorde({ notes: 2 }), undefined)
  // 2 by default; a button set to none keeps its 0, saved and sent
  assert.equal(H.alienHordeRules(undefined).notes, 2); assert.deepEqual(H.cleanAlienHorde({ notes: 0 }), { notes: 0 })
  assert.equal(L.normalizeElement(button('z', { alienHorde: { notes: 0 } })).params.alienHorde.notes, 0)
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
  assert.ok(run(undefined).seen.length >= 2)
  const net = N.exportFoes(c.targets, 1, N.newFoeCache(), true), mirrors = []
  N.importFoes(mirrors, JSON.parse(JSON.stringify(net)), new Map())
  assert.equal(mirrors[0].data.f.notes, 4)
})

test('a horde high above its button still reaches the player with its notes, on the followers too', () => {
  const run = (height, playerY) => {
    const c = createCombat()
    c.setBlastActors([{ id: 'p1', box: { l: 360, r: 440, t: playerY - 150, b: playerY }, push() {} }])
    c.spawnAliens(1000, 400, { l: 0, r: 900 }, undefined, undefined, { count: 1, pattern: 'row', shape: 'grid', move: 'still', height, notes: 4 }, 954)
    const seen = new Set()
    for (let i = 0; i < 1200; i++) { c.music.tick?.(1 / 60); step(c); c.noteShots.forEach(n => seen.add(n.id)) }
    return { c, shots: seen.size }
  }
  const high = run(2000, 1000)
  assert.ok(high.shots >= 4, `fired ${high.shots}`)
  // far below its button (another island), it leaves the players alone
  assert.equal(run(400, 2600).shots, 0)
  const mirrors = []
  N.importFoes(mirrors, JSON.parse(JSON.stringify(N.exportFoes(high.c.targets, 1, N.newFoeCache(), true))), new Map())
  assert.equal(mirrors[0].data.f.reach, 2350)
})

test('Subida das Ilhas: 1, 2, then 10 aliens; each button waits for the one below; every step is within a jump', () => {
  const lay = C.climbLayout(), S = C.CLIMB_STAGES
  assert.deepEqual(L.normalizeLayout(JSON.parse(JSON.stringify(lay))).elements, lay.elements)
  assert.deepEqual(S.slice(0, 3).map(s => s.horde.count), [1, 2, 10])
  const buttons = S.map((_, i) => lay.elements.find(e => e.id === C.climbButtonId(i)))
  buttons.forEach((b, i) => {
    assert.deepEqual(B.buttonNeed(b, lay.elements), i ? { id: C.climbButtonId(i - 1), by: S[i].open.by, n: S[i].open.n ?? 5, self: b.id } : undefined)
    assert.ok(i === 0 || b.y < buttons[i - 1].y)
    // the horde keeps to the scene she is in: the whole tower stands in the same one
    assert.equal(W.sceneAt(b.x), W.sceneAt(buttons[0].x))
  })
  assert.deepEqual(S.map(s => s.open?.by), [undefined, 'rebate', 'cancel', 'win', 'win', 'win', 'win', 'win'])
  const chest = lay.elements.find(e => e.kind === 'chest')
  assert.deepEqual(B.buttonNeed(chest, lay.elements), { id: C.climbButtonId(7), by: 'win', n: 5, self: chest.id })
  // where the way up is platforms, each is a jump from the one below; where it is wires, they join both islands
  const steps = lay.elements.filter(e => e.kind === 'platform').map(e => e.y)
  S.forEach((s, i) => {
    if (!i) return
    const lo = C.climbFloor(i - 1), hi = C.climbFloor(i)
    if (s.wires) { assert.ok(lay.elements.some(e => e.params.power?.model === s.wires && e.params.power.links.length === 1)); return }
    const floors = [lo, ...steps.filter(y => y < lo && y > hi), hi].sort((a, b) => b - a)
    floors.slice(1).forEach((y, k) => assert.ok(floors[k] - y < 125, `${floors[k]} → ${y}`))
  })
  assert.ok(buttons.at(-1).y > W.WORLD_GROUND_Y - lay.settings.height + 700)
})

test('missions: only notes after the button was pressed count, up to the number; browsers add up; a Baú waits too', () => {
  const need = { id: 'a', by: 'rebate', n: 3, self: 'b' }
  const one = B.createButtonChain(), two = B.createButtonChain()
  assert.equal(one.note(need, 'rebate'), false)
  one.press('a'); assert.equal(one.note(need, 'cancel'), false)
  assert.ok(one.note(need, 'rebate')); assert.deepEqual(one.progress(need), { done: 1, total: 3 })
  two.join(JSON.parse(JSON.stringify(one.export()))); two.note(need, 'rebate'); two.join(one.export())
  assert.equal(two.progress(need).done, 2); assert.ok(!two.done(need))
  one.join(two.export()); one.join(two.export()); one.note(need, 'rebate')
  assert.ok(one.done(need)); assert.equal(one.note(need, 'rebate'), false)
  two.join({ a: { x: 1, y: ['q', 2] }, c: { b: 7, c: { k: 'z' } } })
  assert.equal(L.normalizeElement({ kind: 'chest', params: { needs: 'a', needsBy: 'cancel', needsCount: 999 } }).params.needsCount, 50)
})

test('beating a horde counts up, here and on the browsers that only see it', () => {
  const need = { id: 'a', by: 'win', n: 5, self: 'b' }, own = B.createButtonChain(), far = B.createButtonChain()
  own.press('a'); own.wave('a', 4); own.step(() => 3); far.join(own.export())
  assert.deepEqual(far.progress(need), { done: 1, total: 4 }); assert.deepEqual(own.progress(need), { done: 1, total: 4 })
  own.step(() => 0); far.join(own.export())
  assert.deepEqual(far.progress(need), { done: 4, total: 4 }); assert.ok(far.done(need))
})

test('a note of the horde takes only music from an adult, never life, and fills the music bar of a Filhote', () => {
  const run = baby => {
    const c = createCombat(); let hurt = 0, fed = 0
    const box = { l: 360, r: 440, t: 850, b: 1000 }
    c.setBlastActors([{ id: 'p1', box, push() {}, hurt: d => { hurt += d } }])
    c.setBabies(baby ? [{ by: 'p1', box, fill: () => { fed++ } }] : [])
    c.spawnAliens(1000, 400, { l: 0, r: 900 }, undefined, undefined, { count: 1, pattern: 'row', shape: 'grid', move: 'still', height: 400, notes: 4 }, 900)
    for (let i = 0; i < 600; i++) { c.music.tick?.(1 / 60); step(c) }
    return { hurt, fed, bar: c.groove('p1').bar }
  }
  const adult = run(false), kid = run(true)
  assert.ok(adult.hurt === 0 && adult.fed === 0 && adult.bar === 0); assert.ok(kid.fed > 0 && kid.hurt === 0)
})
