const test = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const O = loadTs('lib/pigchicken/opera.ts')
const L = loadTs('lib/pigchicken/layout.ts')
const H = loadTs('lib/chicken/humanoid-horde.ts')

// a Pátio with nothing but the zombies: they walk to what they are after and bite it, as in enemies.ts
function hall(params = {}) {
  const o = O.createOpera('t', 0, 1000, { ...O.defaultOpera(), ...params })
  let id = 1, time = 0
  const w = { o, zombies: [], fired: [], sounds: [], removed: [], events: [], player: { x: 3000, y: 916, scale: 1, baton: true, up: true }, rand: () => 0.5 }
  const io = {
    get time() { return time }, get zombies() { return w.zombies }, get events() { return w.events }, get players() { return w.player ? [w.player] : [] },
    spawn: (x, y, body, face) => { w.zombies.push({ id, x, y, body, face }); return id++ },
    move: (zid, x, y) => Object.assign(w.zombies.find(z => z.id === zid), { x, y }),
    remove: zid => { w.zombies = w.zombies.filter(z => z.id !== zid); w.removed.push(zid) },
    fire: n => w.fired.push({ ...n, at: time }), clear: () => {}, sound: s => w.sounds.push(s), rand: () => w.rand(),
  }
  w.cure = z => { w.zombies = w.zombies.filter(q => q !== z); return o.cured(z) }
  w.step = (secs, act) => { for (let t = 0; t < secs; t += 0.05) { time += 0.05; o.step(0.05, io); w.events = []; act?.() } }
  w.heard = kind => w.sounds.filter(s => s.kind === kind).length
  return w
}

test('the concert begins with the Batuta in hand inside, and not before', () => {
  const w = hall()
  w.player.baton = false; w.step(1)
  assert.equal(w.o.state.phase, 'empty')
  w.player.baton = true; w.player.x = -300; w.step(1)
  assert.equal(w.o.state.phase, 'empty')
  w.player.x = 3000; w.step(1)
  assert.equal(w.o.state.phase, 'overture')
  assert.equal(w.zombies.length, 0)
  w.step(6)
  assert.equal(w.o.state.phase, 'concert')
  assert.ok(w.o.state.dark > 0.9 && w.zombies.length > 0)
})

test('the aliens throw the waltz so each note reaches her on its beat, and more of it as the rows fill', () => {
  const w = hall()
  w.step(20)
  assert.ok(w.fired.length > 8)
  for (const n of w.fired) {
    const secs = n.arriveAt - n.at, d = Math.hypot(n.x + n.vx * secs - 3000, n.y + n.vy * secs - 846)
    assert.ok(Math.abs(d - 72) < 1, `reaches the ring around her (${d})`)
  }
  const count = [0, 1, 2, 3].map(rows => O.thrownNotes(0, rows).length)
  assert.deepEqual([...count].sort((a, b) => a - b), count)
  assert.ok(count[0] <= 16 && count[3] > count[0] * 1.8, String(count))
})

test('a zombie turned by the music looks for an empty seat and sits; a full row brings its section back', () => {
  const w = hall({ seats: 2 })
  w.step(8)
  w.step(70, () => { const z = w.zombies[0]; if (z && w.o.state.guests.length < 5) w.cure(z) })
  const seated = w.o.state.guests.filter(g => g.state === 'seated')
  assert.ok(seated.length >= 5)
  assert.equal(new Set(seated.map(g => g.seat)).size, seated.length)
  assert.ok(w.heard('row') >= 1)
  assert.ok(w.sounds.some(s => s.kind === 'play'))
  assert.equal(w.o.cured({ id: 999, x: 0, y: 0, face: 1, body: { look: 1, child: false } }), false, 'a zombie of the horde is not its own')
})

test('some zombies go for the seated: helped in time they stay, or they are zombies again', () => {
  const w = hall()
  w.rand = () => 0.1
  w.step(8)
  w.step(60, () => { const z = w.zombies[0]; if (z && w.o.state.guests.length < 4) w.cure(z) })
  const hunter = w.zombies.find(z => { const p = w.o.prey(z.id, z.x, [3000]); return p && p !== 'stay' })
  assert.ok(hunter, 'one goes for a person')
  const { guest } = w.o.prey(hunter.id, hunter.x, [3000]), io = { sound: s => w.sounds.push(s) }
  const g = w.o.state.guests.find(q => q.id === guest)
  w.o.bite(hunter.id, guest, io)
  assert.equal(g.state, 'grabbed')
  w.cure(hunter); w.step(0.1)
  assert.equal(g.state, 'seated', 'the zombie is gone: back to the seat')
  const other = w.zombies.find(z => z !== hunter)
  w.o.bite(other.id, guest, io); w.step(5.5)
  assert.ok(!w.o.state.guests.some(q => q.id === guest))
  assert.equal(w.o.state.score.lost, 1)
  assert.ok(w.zombies.some(z => z.body.look === g.body.look), 'the same person, a zombie again')
})

test('with every seat taken the finale turns whoever is left, and the score comes after it', () => {
  const w = hall({ seats: 2 })
  w.rand = () => 0.9
  w.step(200, () => { const z = w.zombies.find(q => q); if (z && w.o.state.phase === 'concert' && w.o.state.guests.length < 8) w.cure(z) })
  assert.equal(w.heard('finale'), 1)
  // one that came through the door on the very last note is saved too
  const saved = w.o.state.score.saved
  w.zombies.push({ id: 9999, x: 1500, y: 1000, face: 1, body: { look: 5, child: false, wear: 'gala' } })
  w.step(0.1)
  assert.equal(w.zombies.length, 0); assert.equal(w.o.state.score.saved, saved + 1)
  assert.equal(w.heard('done'), 1)
  assert.equal(w.o.state.phase, 'done')
  assert.equal(w.zombies.length, 0)
  assert.ok(w.o.state.guests.some(g => g.state === 'maestro' && g.x === O.OPERA_PODIUM))
  assert.ok(w.o.state.guests.filter(g => g.state === 'stand').length === 8)
  // it only begins again once she has left
  w.step(10); assert.equal(w.o.state.phase, 'done')
  w.player.x = -4000; w.step(12); assert.equal(w.o.state.phase, 'empty')
})

test('she falls or leaves: the audience flees and the concert goes back to nothing', () => {
  const w = hall()
  w.step(8)
  w.step(20, () => { const z = w.zombies[0]; if (z) w.cure(z) })
  w.player.up = false; w.step(0.2)
  assert.equal(w.o.state.phase, 'fled')
  assert.equal(w.zombies.length, 0)
  w.step(6)
  assert.equal(w.o.state.phase, 'empty'); assert.equal(w.o.state.guests.length, 0)
})

test('the zombies of the street come while someone is there and never step on the square', () => {
  const w = hall({ street: 2600, square: 1500 })
  w.player = { x: -2800, y: 1000, scale: 1, baton: false, up: true }
  w.step(20)
  assert.ok(w.zombies.length >= 2)
  assert.ok(w.zombies.every(z => z.x < -1500 && Math.abs(z.x + 2800) > 1000))
  const z = w.zombies[0]
  assert.equal(w.o.prey(z.id, z.x, [-2800]), null)
  assert.equal(w.o.prey(z.id, z.x, [-700]), 'stay')
  z.x = -900; w.step(0.05); assert.ok(z.x <= -1540)
})

test('the element: fixed size, bounded parameters, its floor up to the stage', () => {
  const e = L.normalizeElement({ id: 'o', kind: 'opera', x: 0, y: 0, w: 10, h: 10, params: { opera: { seats: 99, street: -5, piks: 'x' } } })
  assert.deepEqual([e.w, e.h], [O.OPERA_SIZE.w, O.OPERA_SIZE.h])
  assert.deepEqual(e.params.opera, { seats: 6, street: 0, square: 0, piks: 1000 })
  assert.equal(O.operaFloor(1000), 0); assert.equal(O.operaFloor(3000), O.OPERA_STAGE.h)
  assert.equal(O.operaSeats(6).length, 24)
})

test('the night clothes: the zombie and the person it was wear the same', () => {
  for (let look = 1; look < 40; look++) {
    const b = { look, child: look % 5 === 0, wear: 'gala' }, z = H.hordeZombie(b), p = H.hordePerson(b)
    assert.equal(z.top.hem, p.top.hem); assert.equal(!!z.top.shirt, !!p.top.shirt); assert.ok(z.top.torn && !p.top.torn)
    assert.ok(z.zombieFace && !p.zombieFace)
  }
  assert.deepEqual(H.hordeBody({ look: 3, wear: 'gala' }), { look: 3, child: false, wear: 'gala' })
  assert.deepEqual(H.hordeBody({ look: 3, wear: 'x' }), { look: 3, child: false })
})
