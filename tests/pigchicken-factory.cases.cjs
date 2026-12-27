const test = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { jumpEngine } = require('./helpers/chicken-engine.cjs')
const F = loadTs('lib/pigchicken/factory.ts')
const S = loadTs('lib/pigchicken/factory-score.ts')
const L = loadTs('lib/pigchicken/layout.ts')

const SPB = 60 / 118, DT = 1 / 60
// a Pátio with nothing but the line: its zombies walk to what they are after and bite it, as in enemies.ts
function line(params = {}) {
  const o = F.createFactory('t', 0, 1000, { ...F.defaultFactory(), ...params })
  let id = 1, time = 0
  const w = { o, zombies: [], fired: [], sounds: [], flat: [], carried: 0, lifted: [], crushed: 0, player: { id: 'p1', x: 500, y: 1000 - 90, scale: 1, up: true, plays: true }, rand: () => 0.5, walk: true }
  const io = {
    get time() { return time }, get beat() { return time / SPB }, spb: SPB, get zombies() { return w.zombies }, get players() { return w.player ? [w.player] : [] },
    spawn: (x, y, body, face) => { w.zombies.push({ id, x, y, body, face }); return id++ },
    move: (zid, x, y) => Object.assign(w.zombies.find(z => z.id === zid), { x, y }),
    flatten: (zid, secs) => w.flat.push([zid, secs]), remove: zid => { w.zombies = w.zombies.filter(z => z.id !== zid) },
    carry: (_, dx) => { w.carried += dx; w.player.x += w.hold ? 0 : dx }, lift: (_, vy) => w.lifted.push(vy), crush: () => { w.crushed++ },
    fire: n => w.fired.push({ ...n, at: time }), clear: () => {}, sound: s => w.sounds.push(s), rand: () => w.rand(),
  }
  w.beat = () => time / SPB
  w.step = (secs, act) => {
    for (let t = 0; t < secs; t += DT) {
      time += DT
      if (w.walk) for (const z of w.zombies) {
        const p = o.prey(z, w.player ? [w.player] : []), to = p === null ? w.player : p === 'stay' ? null : p
        if (!to) continue
        z.face = Math.sign(to.x - z.x) || 1
        if (Math.abs(to.x - z.x) > 40) z.x += z.face * 90 * DT; else if (p) o.bite(z.id, p.machine, io)
      }
      o.step(DT, io); if (act?.() === true) return true
    }
    return false
  }
  /** A note right into a machine's mouth now. */
  w.note = i => { const m = F.FACTORY_MACHINES[i], x = m.x, y = 1000 - F.FACTORY_BELTS[m.floor].high - F.MACHINE.mouth; return o.note(x - 80, y, x + 5, y, io, 'p1') }
  w.off = i => F.nearestOpening(F.FACTORY_MACHINES[i].opens, w.beat()).off
  w.tune = (i, max = 40) => w.step(max, () => { if (Math.abs(w.off(i)) < 0.05) w.note(i); return o.state.machines[i].on })
  w.heard = kind => w.sounds.filter(s => s.kind === kind).length
  return w
}
const at = id => F.FACTORY_MACHINES.findIndex(m => m.id === id)

test('the line starts with an instrument in the hand inside, and Pig goes to the lid by himself', () => {
  const w = line({ time: 60, zombies: 0 })
  w.player.plays = false; w.step(1)
  assert.equal(w.o.state.phase, 'idle')
  w.player.plays = true; w.step(1)
  assert.equal(w.o.state.phase, 'line')
  w.step(30)
  assert.ok(Math.abs(w.o.state.pig - 0.51) < 0.04, String(w.o.state.pig))
  assert.equal(F.pigStage(w.o.state.pig), 3)
  w.step(31)
  assert.equal(w.o.state.phase, 'canned')
  w.step(6)
  assert.equal(w.o.state.phase, 'line', 'it all begins again')
  assert.ok(w.o.state.pig < 0.05)
})

test('a machine takes a note only on its beat, one each time it opens; four teeth put it in time', () => {
  const w = line({ zombies: 0, time: 600 }), i = at('stamp')
  w.step(0.2)
  w.step(5, () => Math.abs(w.off(i)) < 0.05)
  assert.equal(w.note(i).ok, true); assert.equal(w.o.state.machines[i].teeth, 1)
  w.note(i); assert.equal(w.o.state.machines[i].teeth, 1, 'the same opening takes one note')
  // out of time: thrown back, and the next opening is lost
  w.step(5, () => Math.abs(w.off(i)) * SPB > 0.35)
  assert.equal(w.note(i).ok, false)
  assert.equal(w.heard('spit'), 1)
  w.step(5, () => Math.abs(w.off(i)) < 0.05)
  assert.equal(w.note(i).ok, false); assert.equal(w.o.state.machines[i].open, 0)
  w.step(0.6); w.tune(i)
  assert.equal(w.o.state.machines[i].teeth, 4)
  assert.ok(w.o.state.machines[i].on)
  // a note anywhere else goes on its way
  assert.equal(w.o.note(0, 0, 10, 10, { sound() {} }), null)
})

test('two bars without stopping make each note worth two', () => {
  const w = line({ zombies: 0, time: 600 }), i = at('press')
  w.step(4.5, () => { w.player.x += 3 * (w.player.x < 900 ? 1 : -1) })
  w.step(3, () => { w.player.x += 3; return Math.abs(w.off(i)) < 0.05 })
  w.note(i)
  assert.equal(w.o.state.machines[i].teeth, 2)
  w.step(1)
  assert.equal(w.o.flow('p1'), 0, 'standing on a belt that pulls is standing')
})

test('four machines hold Pig, a fifth brings him back, and the eight turn the line round and free him', () => {
  const w = line({ zombies: 0, time: 200 }); w.hold = true
  w.step(1)
  for (let i = 0; i < 4; i++) assert.ok(w.tune(i), `machine ${i}`)
  const held = w.o.state.pig; w.step(6)
  assert.equal(w.o.state.pig, held); assert.equal(w.o.state.way, 0)
  w.tune(4); w.step(4)
  assert.ok(w.o.state.pig < held && w.o.state.way === -1)
  for (const i of [5, 6, 7]) w.tune(i)
  w.step(0.05)
  assert.equal(w.o.state.phase, 'shift')
  w.step(S.FACTORY_BARS * 4 * SPB + 0.2)
  assert.equal(w.o.state.phase, 'done'); assert.equal(w.o.state.pig, 0)
  assert.equal(w.o.state.score.machines, 8)
})

test('each machine in time plays its own voice, in its place of the song', () => {
  const w = line({ zombies: 0, time: 600 })
  w.step(1); w.tune(at('press'))
  w.sounds.length = 0; const from = w.beat(); w.step(8 * SPB)
  const played = w.sounds.filter(s => s.kind === 'play' && !s.call)
  assert.ok(played.length > 10 && played.every(s => s.note.voice === 'kick'))
  assert.ok(Math.abs(played.length - S.partBetween('press', from, from + 8).length) <= 1)
  // E dorian and nothing else, eight bars each
  const dorian = new Set([4, 6, 7, 9, 11, 1, 2])
  for (const m of F.FACTORY_MACHINES) for (const n of S.factoryPart(m.id)) {
    assert.ok(n.beat >= 0 && n.beat < S.FACTORY_BARS * 4 && n.vel > 0 && n.vel <= 1, m.id)
    if (n.midi) assert.ok(dorian.has(n.midi % 12), `${m.id} ${n.midi}`)
  }
  // the mouth of each one opens on beats where its voice sounds
  for (const m of F.FACTORY_MACHINES) for (const o of m.opens) assert.ok(S.factoryPart(m.id).some(n => Math.abs(n.beat % 4 - o) < 1e-6), `${m.id} ${o}`)
})

test('the belts pull on the beat against her way, and carry whoever stands on them', t => {
  const w = line({ zombies: 0 }); w.player.x = 1500
  w.step(4 * SPB); assert.ok(Math.abs(w.carried + 110 * 4 * SPB) < 12, String(w.carried))
  assert.ok(F.beltAt(3.5) === 4 && F.beltAt(3.9) === 4 && F.beltAt(3) === 3)
  // the engine: carried on a floating floor, not on the ground
  const { engine, tick, key } = jumpEngine(t, { width: 3000, height: 1700 }), { groundY } = engine.getMotionState()
  const rect = (left, top, width, height) => ({ left, top, width, height, right: left + width, bottom: top + height })
  t.mock.method(loadTs('lib/chicken/platform-geometry.ts'), 'chickenPlatformRects', () => [{ el: { dataset: { chickenId: 'f:belts', chickenNearby: '', chickenLine: F.factoryLines() } }, rect: rect(50, groundY - F.FACTORY_SIZE.h, F.FACTORY_SIZE.w, F.FACTORY_SIZE.h) }])
  engine.setBounds({ lo: 0, hi: 3000 })
  engine.placeAt(850, groundY - 90, 1); tick(3)
  const x = engine.getMotionState().x
  for (let i = 0; i < 60; i++) { engine.carry(-2); tick() }
  assert.ok(Math.abs(engine.getMotionState().x - x + 120) < 4, String(engine.getMotionState().x - x))
  // walking against it still gains ground
  key('right', true); for (let i = 0; i < 60; i++) { engine.carry(-110 / 60); tick() } key('right', false)
  assert.ok(engine.getMotionState().x > x - 120 + 90)
  // crushed, she does nothing until she springs back
  engine.placeAt(850, groundY - 90, 1); tick(3); const f = engine.getMotionState().x
  engine.flatten(0.5); key('right', true); tick(20); assert.ok(Math.abs(engine.getMotionState().x - f) < 1)
  tick(40); assert.ok(engine.getMotionState().x > f + 20); key('right', false)
  engine.placeAt(100, groundY, 1); tick(3); const g = engine.getMotionState().x
  for (let i = 0; i < 30; i++) { engine.carry(-2); tick() }
  assert.ok(Math.abs(engine.getMotionState().x - g) < 1)
})

test('zombies drop from belt to belt, turn a machine off by its lever, and whoever keeps it is caught first', () => {
  const w = line({ time: 600, zombies: 6 }), i = at('press'), io = { sound: s => w.sounds.push(s) }
  w.step(1); w.walk = false; w.player.x = 2000; w.hold = true
  w.tune(i)
  // nobody to go after: carried to the end of the belt, down to the next one
  w.player.y = 1000 - 420
  w.step(40)
  assert.ok(w.zombies.length > 1)
  assert.ok(w.zombies.every(z => F.FACTORY_BELTS.some(b => Math.abs(1000 - b.high - z.y) < 1) || z.y < 1000 - 90))
  const z = w.zombies.find(q => Math.abs(q.y - 910) < 1 && q.x > 400)
  assert.ok(z, 'one of them came down to the first belt')
  assert.equal(w.o.prey(z, []).machine, i)
  // a person the music brought back walks to the machine and keeps it
  const body = z.body
  assert.equal(w.o.cured(z), true); w.zombies = w.zombies.filter(q => q !== z)
  w.step(14)
  const g = w.o.state.workers.find(q => q.body === body)
  assert.equal(g.state, 'guard'); assert.equal(g.post, i)
  w.zombies.push({ id: 900, x: 2200, y: 910, body, face: 1 })
  w.o.bite(900, i, io); assert.equal(g.state, 'grabbed'); assert.ok(w.o.state.machines[i].on)
  w.step(5.2)
  assert.equal(w.o.state.score.lost, 1)
  w.o.bite(900, i, io)
  assert.equal(w.o.state.machines[i].on, false); assert.equal(w.o.state.machines[i].teeth, 0)
})

test('what the machines give: the rollers push her on, the pump drives the lift, the valve blows, the stamp flattens', () => {
  const w = line({ zombies: 6, time: 600 })
  w.step(1); w.hold = true; w.tune(at('rollers')); w.carried = 0; w.step(4 * SPB)
  assert.ok(w.carried > 100)
  w.tune(at('press')); 
  w.tune(at('valve')); w.player.x = F.FACTORY_JET.x; w.player.y = 1000 - 420; w.step(4 * SPB)
  assert.ok(w.lifted.length > 0 && w.lifted.every(v => v < -1200))
  w.tune(at('stamp')); w.flat.length = 0; w.player.y = 1000 - 750
  w.step(30, () => { const z = w.zombies.find(q => Math.abs(q.y - 910) < 1); if (z) z.x = F.FACTORY_MACHINES[at('stamp')].x; return w.flat.length > 0 })
  assert.ok(w.flat.length > 0)
})

test('with five machines in time the cabin throws notes that reach her on the beat', () => {
  const w = line({ zombies: 0, time: 600 }); w.hold = true
  w.step(1); for (let i = 0; i < 5; i++) w.tune(i)
  w.fired.length = 0; w.step(8)
  assert.ok(w.fired.length >= 2)
  for (const n of w.fired) { const b = n.arriveAt / SPB; assert.ok(Math.abs(b - Math.round(b)) < 0.05, String(b)) }
})

test('the press cans a cabbage each bar in front of Pig, and stops for as long as his belt does', () => {
  const w = line({ zombies: 0, time: 200 }), s = w.o.state; w.hold = true
  w.player.plays = false; w.step(9 * SPB)
  assert.equal(s.phase, 'idle'); assert.ok(w.heard('slam') >= 1, 'it is at work before the line begins')
  w.player.plays = true; w.step(1); w.sounds.length = 0
  let deepest = 0; w.step(16 * SPB, () => { deepest = Math.max(deepest, s.lid) })
  assert.equal(w.heard('slam'), 4); assert.equal(deepest, 1)
  assert.equal(w.crushed, 0)
  Object.assign(w.player, { x: F.FACTORY_LID, y: 1000 - 750 }); w.step(4 * SPB)
  assert.equal(w.crushed, 1)
  for (let i = 0; i < 4; i++) w.tune(i)
  w.step(8 * SPB); w.sounds.length = 0; w.step(12 * SPB)
  assert.equal(w.heard('slam'), 0); assert.equal(s.lid, 0); assert.equal(s.packs.length, 0)
  // it waits for him, up
  s.machines.forEach(m => { m.on = false; m.teeth = 0 }); s.pig = 0.9; w.step(8 * SPB)
  assert.equal(s.lid, 0)
})

test('Pig and the zombies come out of the room at the start of the upper belts, and Pig calls for help', () => {
  const w = line({ time: 600 }), s = w.o.state
  assert.equal(s.tucked, 1)
  w.step(1); assert.ok(s.tucked > 0.4 && s.tucked < 1); assert.equal(w.heard('help'), 0)
  w.step(2); assert.equal(s.tucked, 0); assert.equal(w.heard('help'), 1)
  const born = new Map()
  w.step(20, () => { for (const z of w.zombies) if (!born.has(z.id)) born.set(z.id, [z.x, z.y]) })
  assert.ok(born.size >= 2)
  for (const [x, y] of born.values()) { assert.ok(x < F.FACTORY_ROOM.r, String(x)); assert.ok(y < 1000 - 400, 'by one of the two upper belts') }
})

test('people who dance alone never hold both arms ahead, as a zombie does', () => {
  const { guestFrame, hordePerson, rollHordeBody } = loadTs('lib/chicken/humanoid-horde.ts'), v = hordePerson(rollHordeBody(() => 0.3))
  for (const look of ['robot', 'tend']) for (let b = 0; b < 8; b += 0.05) {
    const { armF, armB } = guestFrame(v, look, b, b).pose
    assert.ok(Math.min(armF.a, armB.a) < 25, `${look} ${b.toFixed(2)}: ${armF.a} ${armB.a}`)
  }
})

test('the lift takes whoever steps on it to the other belt, and comes to who waits for it', () => {
  const { l, r, low, top } = F.FACTORY_LIFT, w = line({ zombies: 0, time: 600 }), s = w.o.state, at = h => { w.player.y = 1000 - h }
  w.hold = true; w.step(1); assert.equal(s.lift, low)
  w.player.x = (l + r) / 2
  const ride = () => { let t = 0; const from = s.lift > 200 ? low : top; w.step(6, () => { t += DT; at(s.lift); return Math.abs(s.lift - from) < 1 }); return t }
  const slow = ride(); assert.ok(s.lift > top - 1)
  w.step(2, () => at(s.lift)); assert.ok(s.lift > top - 1, 'it waits for her to get off')
  // from the other belt, near it, she calls it
  Object.assign(w.player, { x: l - 60, y: 1000 - low }); w.step(4); assert.ok(s.lift < low + 1)
  w.tune(5 - 3); w.player.x = (l + r) / 2
  const fast = ride(); assert.ok(fast < slow * 0.75, `${fast} ${slow}`)
})

test('the press cans the zombies under it, and Pig: down on him, a can, and back into the room', () => {
  const w = line({ zombies: 0, time: 600 }), s = w.o.state; w.hold = true; w.step(1); w.walk = false
  w.o.setParams({ ...F.defaultFactory(), zombies: 4, time: 600 }); Object.assign(w.player, { x: 1500, y: 1000 - 750 })
  w.step(30, () => w.zombies.some(z => Math.abs(z.y - 250) < 1))
  const z = w.zombies.find(q => Math.abs(q.y - 250) < 1); assert.ok(z)
  w.step(6, () => { z.x = F.FACTORY_LID; return !w.zombies.includes(z) })
  assert.ok(!w.zombies.includes(z)); assert.equal(s.cans.length, 1); assert.equal(w.heard('crunch'), 1)
  w.player.x = 1500
  s.pig = 0.9999; w.step(20, () => { s.pig = Math.max(s.pig, 0.9999); s.machines.forEach(m => { m.on = false }); return s.phase === 'canned' })
  assert.equal(s.phase, 'canned')
  w.step(0.1); assert.equal(s.lid, 0)
  w.step(F.CANNING.down + 0.1); assert.equal(s.lid, 1); assert.equal(s.pig, 1)
  w.step(F.CANNING.roll); assert.equal(s.lid, 0); w.step(7.3 - s.t)
  assert.equal(s.pig, 0); assert.ok(s.tucked > 0.95)
})

test('leaving it alone puts the line to rest; as a Filhote she can still come back while Pig is on his way', () => {
  const w = line({ zombies: 4 })
  w.step(8); w.player.x = -500; w.step(6.5)
  assert.equal(w.o.state.phase, 'idle'); assert.equal(w.zombies.length, 0)
  w.player.x = 600; w.step(1); w.player.up = false; w.step(8)
  assert.equal(w.o.state.phase, 'line')
})

test('the element keeps its settings inside their limits, has one size, and what falls stays on its belts', () => {
  const e = L.normalizeElement({ id: 'f', kind: 'factory', x: 0, y: 0, w: 10, h: 10, params: { factory: { time: 1, pull: 999, zombies: 3.4 } } })
  assert.deepEqual(e.params.factory, { time: 40, pull: 300, zombies: 3, piks: 1500 })
  assert.deepEqual([e.w, e.h], [F.FACTORY_SIZE.w, F.FACTORY_SIZE.h])
  const el = { ...e, y: 930 - F.FACTORY_SIZE.h }
  assert.equal(L.layoutFloorBelow([el], 1000, 0), 930 - 750)
  assert.equal(L.layoutFloorBelow([el], 1000, 300), 930 - 420)
})
