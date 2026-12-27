// Tempo e clima of a Pátio: the day, the drawn events, the rain's layers and angle, the wind by weight, the hurricane and the lightning
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs, freshTs } = require('./helpers/music.cjs')
const W = loadTs('lib/pigchicken/weather.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { normalizePatioSettings, patioSettingsAtDefault, patioSettingsDefaultsFile } = loadTs('lib/pigchicken/patio-settings.ts')
const { defaultParams, normalizeElement } = loadTs('lib/pigchicken/layout.ts')

const params = (o = {}) => ({ ...W.WEATHER_DEFAULT, ...o })
const event = (o = {}) => ({ kind: 'gale', t: 40, left: 40, power: 1, seed: 7, ...o })
const NOW = 1_800_000_000

test('without anything chosen a Pátio keeps no weather and nothing happens in it', () => {
  assert.equal(W.normalizeWeather(undefined), undefined)
  assert.equal(W.normalizeWeather({}), undefined)
  assert.equal(W.normalizeWeather({ ...W.WEATHER_DEFAULT }), undefined)
  for (let i = 0; i < 500; i++) assert.deepEqual(W.drawnEvents(params(), 5, NOW + i * 10), [])
  assert.equal(W.WEATHER_DEFAULT.day, 15)
  assert.equal(W.WEATHER_DEFAULT.boltHit, 3)
})

test('what is saved is cleaned and stays in the Pátio and in the defaults file; Reverter takes it out', () => {
  const s = normalizePatioSettings({ weather: { rain: true, kind: 'hail', boltHit: 400, day: 'x', angle: -500 } })
  assert.equal(s.weather.rain, true)
  assert.equal(s.weather.kind, 'hail')
  assert.equal(s.weather.boltHit, 100)
  assert.equal(s.weather.day, 15)
  assert.equal(s.weather.angle, -60)
  assert.deepEqual(patioSettingsDefaultsFile(s, 3).weather, s.weather)
  assert.equal(patioSettingsAtDefault(s, 3)?.weather, undefined)
})

test('a day of 15 minutes goes from 0 to 24 h and starts again', () => {
  const start = Math.floor(NOW / 900) * 900
  assert.equal(W.dayHour(start, 15), 0)
  assert.ok(Math.abs(W.dayHour(start + 450, 15) - 12) < 1e-6)
  assert.ok(W.dayHour(start + 899, 15) > 23.9)
  assert.equal(W.dayHour(start + 900, 15), 0)
  assert.ok(W.hourStep(15, 8) > 0.2 && W.hourStep(15, 8) < 0.22)
  assert.equal(W.hourStep(1, 8), 0.5)
})

test('the draws are the same for everyone, follow the chance and vary with the randomness', () => {
  const p = params({ rain: true, rainChance: 40, every: 1, lasts: 20, random: 100 })
  let on = 0
  const lengths = new Set()
  for (let slot = 0; slot < 2000; slot++) {
    let seen = null
    for (let s = 0; s < 60; s += 6) seen ??= W.drawnEvents(p, 9, (30_000_000 + slot) * 60 + s)[0] ?? null
    if (seen) { on++; lengths.add(Math.round(seen.t + seen.left)) }
  }
  assert.ok(on / 2000 > 0.33 && on / 2000 < 0.45, `came ${on} of 2000`)
  assert.ok(lengths.size > 8)
  assert.deepEqual(W.drawnEvents(p, 9, NOW), W.drawnEvents(p, 9, NOW))
  const always = params({ rain: true, rainChance: 100, every: 1, lasts: 20, random: 0 })
  assert.equal(W.drawnEvents(always, 3, 30_000_000 * 60 + 5).length, 1)
  assert.equal(W.drawnEvents(always, 3, 30_000_000 * 60 + 25).length, 0)
})

test('of two rains, or two winds, only the stronger comes', () => {
  const kinds = list => W.strongest(list.map(kind => event({ kind }))).map(e => e.kind)
  assert.deepEqual(kinds(['rain', 'storm', 'gale']), ['storm', 'gale'])
  assert.deepEqual(kinds(['rain', 'gale', 'hurricane']), ['rain', 'hurricane'])
})

test('the rain starts in the farthest plane, comes forward one by one and leaves the front first', () => {
  const early = W.rainPlanes(5, 100, 4)
  assert.equal(early[0], 1)
  assert.ok(early[1] > 0 && early[1] < 1)
  assert.deepEqual(early.slice(2), [0, 0, 0])
  assert.deepEqual(W.rainPlanes(50, 50, 4), [1, 1, 1, 1, 1])
  const end = W.rainPlanes(100, 5, 4)
  assert.equal(end[4], 0)
  assert.equal(end[0], 1)
})

test('the wind leans the rain, as much as chosen', () => {
  const p = params({ angle: 0, angleRandom: 0 })
  assert.equal(W.rainAngle(p, 1, NOW, 0), 0)
  assert.ok(W.rainAngle(p, 1, NOW, 700) > 0.7)
  assert.ok(W.rainAngle(p, 1, NOW, -700) < -0.7)
  assert.equal(W.rainAngle(params({ angle: 0, angleRandom: 0, angleWind: 0 }), 1, NOW, 700), 0)
  const wild = params({ angle: 0, angleRandom: 100 })
  assert.notEqual(W.rainAngle(wild, 1, NOW, 0), W.rainAngle(wild, 2, NOW, 0))
})

test('each kind of rain brings its effect; a drawn one is never of eggs', () => {
  for (const kind of W.RAIN_KINDS) assert.equal(W.fxIdOf(W.RAIN_FX[W.KIND_FX[kind]].fx), W.KIND_FX[kind])
  const seen = new Set()
  for (let i = 0; i < 400; i++) seen.add(W.rainKindOf(params({ kind: 'random' }), i))
  assert.deepEqual([...seen].sort(), ['acid', 'hail', 'notes', 'water'])
  assert.equal(W.rainKindOf(params({ kind: 'eggs' }), 1), 'eggs')
})

test('a gust is strongest in its middle, and the lighter the thing the more it goes', () => {
  const g = { x: 1000, y: 500, rx: 500, ry: 200, vx: 700, vy: 0, level: 1, seed: 1 }
  const at = x => W.windFrom([g], 0, x, 500).x
  assert.equal(at(1000), 700)
  assert.ok(at(1300) < 700 && at(1300) > at(1600))
  assert.equal(at(4000), 0)
  const pushed = grip => { const b = { vx: 0, vy: 0 }; for (let i = 0; i < 30; i++) W.blow(b, { x: 700, y: 0 }, grip, 1 / 60); return b.vx }
  const G = W.WIND_GRIP, order = [G.heavy, G.thrown, G.bullet, G.alienNote, G.note].map(pushed)
  for (let i = 1; i < order.length; i++) assert.ok(order[i] > order[i - 1])
  // never faster than the wind, and what already flies faster is left alone
  assert.ok(pushed(1000) <= 700)
  const fast = { vx: 900, vy: 0 }; W.blow(fast, { x: 700, y: 0 }, 5, 0.1); assert.equal(fast.vx, 900)
})

test('the gusts of a gale vary with the randomness and blow mostly to one side', () => {
  let left = 0, right = 0
  const speeds = new Set()
  for (let i = 0; i < 200; i++) for (const g of W.gustsAt(params({ gale: true }), event(), NOW + i * 3, 5000)) { if (g.vx < 0) left++; else right++; speeds.add(Math.round(Math.abs(g.vx))) }
  assert.ok(left + right > 100)
  assert.ok(Math.max(left, right) > 2 * Math.min(left, right))
  assert.ok(speeds.size > 20)
  assert.ok(Math.max(...speeds) <= W.GUST_SPEED)
})

test('the hurricane turns what it catches round its axis, lifts it and flings it out', () => {
  const spin = { x: 1000, r: 320, h: 960, w: 4.2, level: 1, force: 1 }, s = W.createSpinner()
  const o = { x: 1080, y: W.EGG_TOP + 1450 }, key = {}
  assert.equal(s.step({}, 3000, o.y, spin, 1 / 60), null)
  let sides = 0, was = 0, flung = false, top = o.y
  for (let i = 0; i < 60 * 6 && !flung; i++) {
    const pull = s.step(key, o.x, o.y, spin, 1 / 60)
    if (!pull) break
    o.x += pull.vx / 60; o.y += pull.vy / 60; top = Math.min(top, o.y)
    const side = Math.sign(o.x - spin.x); if (side !== was) { sides++; was = side }
    flung = !!pull.flung
  }
  assert.ok(sides >= 2, 'it crossed from side to side')
  assert.ok(top < W.EGG_TOP + 1200, 'it went up')
  assert.ok(flung)
  assert.equal(s.step(key, o.x, o.y, spin, 1 / 60), null)
  assert.ok(W.spinInflow(spin, 500, 700) > 0 && W.spinInflow(spin, 1500, 700) < 0)
})

test('3% of the lightning goes for a boneco by default; 0 none, 100 every one', () => {
  const share = p => { let n = 0, hit = 0; for (let i = 0; i < 60000; i++) { const s = W.strikeOf(p, 4, i, 5000); if (s) { n++; if (s.hit) hit++ } } return { n, k: hit / n } }
  const usual = share(params())
  assert.ok(Math.abs(usual.n / 1000 - 10) < 1, `${usual.n} in 1000 minutes`)
  assert.ok(usual.k > 0.02 && usual.k < 0.04, String(usual.k))
  assert.equal(share(params({ boltHit: 0 })).k, 0)
  assert.equal(share(params({ boltHit: 100 })).k, 1)
  assert.equal(share(params({ bolts: false })).n, 0)
  assert.equal(W.strikeTarget({ x: 500 }, [{ x: 100 }, { x: 450 }, { x: 900 }]).x, 450)
})

test('a roof keeps the rain and the lightning away', () => {
  const roof = [{ l: 0, r: 200, t: 100, b: 120 }]
  assert.equal(W.sheltered(roof, 100, 300), true)
  assert.equal(W.sheltered(roof, 300, 300), false)
  assert.equal(W.sheltered(roof, 100, 50), false)
})

const body = { x: 0, y: 100, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const input = { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0 }
const tick = c => c.step(0.016, body, body, body, 0, input, [], 1000, () => {})
const shot = o => ({ x: 30, y: 60, vx: 0, vy: 0, dist: 0, damage: 12, pierce: 0, hits: new Set(), size: 2, drop: 0, range: 10000,
  item: 'pistol', t: 0, explode: 0, explodeDamage: 0, fuse: 0, bounce: 0, by: 'p1', ...o })
const air = { wind: () => ({ x: 700, y: 0 }), pull: () => null, push: { notes: 1, aliens: 1, shots: 1, bodies: 1 } }

test('in combat the wind pushes a note more than a bullet and a bullet more than a rocket; no wind, no push', () => {
  const run = (o, hooks) => { const c = createCombat(); c.setAir(hooks); c.bullets.push(shot(o)); for (let i = 0; i < 12; i++) tick(c); return c.bullets[0].vx }
  const note = { midi: 60, color: '#fff', sym: '♪', wave: 0, phase: 0, voice: 'guitar' }
  const n = run({ note }, air), b = run({}, air), r = run({ explode: 100 }, air)
  assert.ok(n > b && b > r && r > 0, `${n} ${b} ${r}`)
  assert.equal(run({}, null), 0)
})

test('hail breaks notes in the open only', () => {
  const c = createCombat()
  const note = { midi: 60, color: '#fff', sym: '♪', wave: 0, phase: 0, voice: 'guitar' }
  c.bullets.push(shot({ note, x: 100 }), shot({ note, x: 900 }), shot({ x: 100 }))
  assert.equal(c.breakNotes(1, x => x < 500), 1)
})

test('the Entidade of a Fogueira da Miração brings rain unless its Fogueira says otherwise', () => {
  const el = params => normalizeElement({ id: 'm', kind: 'miracao', x: 100, y: 100, w: 150, h: 250, params })?.params.weather
  assert.equal(defaultParams('miracao').weather, 'rain')
  assert.equal(el({}), 'rain')
  assert.equal(el({ weather: 'none' }), 'none')
  assert.equal(el({ weather: 'hurricane' }), 'hurricane')
  assert.equal(el({ weather: 'snow' }), 'rain')
})

test('an event the game calls comes, stays while its cause lasts and leaves after it; the closed Pátio has none', () => {
  const live = loadTs('lib/pigchicken/weather-live.ts'), real = Date.now
  let now = NOW * 1000
  Date.now = () => now
  try {
    live.setWeatherWorld({ params: undefined, seed: 1, worldW: 5000 })
    assert.equal(live.weatherNow().rain, null)
    live.callWeather('entity:a', 'rain', { x: 900 })
    now += 60_000
    live.callWeather('entity:a', 'rain', { x: 900 })
    assert.equal(live.weatherNow().rain.kind, 'water')
    assert.equal(live.weatherNow().rain.level, 1)
    live.callWeather('entity:a', null)
    now += 5_000
    assert.ok(live.weatherNow().rain.level < 1)
    now += 10_000
    assert.equal(live.weatherNow().rain, null)
    live.callWeather('test', 'hurricane', { seconds: 40, x: 2000 })
    now += 10_000
    assert.ok(Math.abs(live.weatherNow().spin.x - 2000) < 700)
    live.setWeatherWorld(null)
    assert.equal(live.weatherNow().spin, null)
  } finally { Date.now = real }
})

test('the tests of the events run together, each stops alone, and online everyone has the same ones', () => {
  const real = Date.now, wire = v => JSON.parse(JSON.stringify(v))
  let now = NOW * 1000
  Date.now = () => now
  try {
    // (each browser has its own copy of the module)
    const browser = role => { const live = freshTs('lib/pigchicken/weather-live.ts'); live.setWeatherWorld({ params: undefined, seed: 1, worldW: 5000 }); live.setWeatherRole(role); return live }
    const owner = browser('owner'), other = browser('follower')
    assert.notEqual(owner, other)
    const ask = () => { const m = other.weatherNetOut(false); if (m) owner.receiveWeatherNet(wire(m), false) }
    const tell = full => { const m = owner.weatherNetOut(full); if (m) other.receiveWeatherNet(wire(m), true); return m }
    assert.equal(owner.weatherNetOut(true), null, 'nothing tested: nothing said')
    owner.toggleWeatherTest('storm', 900); owner.toggleWeatherTest('gale', 900)
    assert.equal(owner.weatherTests(), 'storm,gale')
    tell(false); other.weatherNow()
    assert.equal(other.weatherTests(), 'storm,gale')
    now += 15_000
    for (const b of [owner, other]) { const w = b.weatherNow(); assert.ok(w.rain && w.breeze) }
    assert.equal(owner.weatherNow().breeze, other.weatherNow().breeze)
    // stopping one leaves the other, and the follower's word reaches the owner; an older list does not undo it
    const old = owner.weatherNetOut(true)
    other.toggleWeatherTest('storm', 0)
    assert.equal(other.weatherNow().rain, null)
    other.receiveWeatherNet(wire(old), true); other.weatherNow()
    assert.equal(other.weatherTests(), 'gale')
    ask(); owner.weatherNow()
    assert.equal(owner.weatherTests(), 'gale')
    other.toggleWeatherTest('rain', 700); ask(); owner.weatherNow()
    assert.equal(owner.weatherTests(), 'gale,rain')
    now += 2_000
    owner.toggleWeatherTest('gale', 0); tell(false); other.weatherNow()
    assert.equal(other.weatherTests(), 'rain')
    // it ends by itself, everywhere; junk and a list that is not the owner's change nothing
    other.receiveWeatherNet({ l: [] }, false); other.receiveWeatherNet({ l: [['snow', 1, 1, 1, 1], ['gale', 'x', 0, 0, 9], 7, ['rain', 1]] }, false)
    assert.equal(other.weatherTests(), 'rain')
    now += 41_000; owner.weatherNow(); other.weatherNow()
    assert.equal(owner.weatherTests() + other.weatherTests(), '')
  } finally { Date.now = real }
})
