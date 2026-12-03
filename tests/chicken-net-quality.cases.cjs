// The connection icon of the online Pátio (lib/chicken/net-quality.ts): ping, jitter, loss, snapshot rate and arcs.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const Q = loadTs('lib/chicken/net-quality.ts')

const probes = rtts => rtts.map((rtt, i) => ({ at: i * 1000, rtt }))

test('arcs: 3 up to 100 ms, 2 up to 200 ms, 1 above; loss takes arcs away', () => {
  assert.equal(Q.signalBars(40, 0), 3)
  assert.equal(Q.signalBars(100, 0), 3)
  assert.equal(Q.signalBars(101, 0), 2)
  assert.equal(Q.signalBars(200, 0), 2)
  assert.equal(Q.signalBars(350, 0), 1)
  assert.equal(Q.signalBars(40, 0.05), 2)
  assert.equal(Q.signalBars(150, 0.05), 1)
  assert.equal(Q.signalBars(40, 0.15), 1)
})

test('nothing measured yet: no numbers and no arcs', () => {
  assert.deepEqual(Q.netQuality([], [], 0), { ping: null, jitter: null, loss: null, rate: null, bars: 0 })
})

test('ping is the mean of the last 5 answers, jitter the mean step between answers, loss over the kept probes', () => {
  const q = Q.netQuality(probes([500, 40, 50, 40, 60, 50]), [], 6000)
  assert.equal(q.ping, 48)
  assert.equal(q.jitter, Math.round((460 + 10 + 10 + 20 + 10) / 5))
  assert.equal(q.loss, 0)
  assert.equal(q.bars, 3)
  const lossy = Q.netQuality(probes([40, null, 40, 40, 40, 40, 40, 40, 40, 40]), [], 10000)
  assert.equal(lossy.loss, 0.1)
  assert.equal(lossy.ping, 40)
  assert.equal(lossy.bars, 2)
})

test('the latest ping lost leaves one arc', () => {
  assert.equal(Q.netQuality(probes([30, 30, 30, null]), [], 4000).bars, 1)
})

test('only the last 30 probes count for the loss', () => {
  const list = probes([...Array(10).fill(null), ...Array(30).fill(20)])
  assert.equal(Q.netQuality(list, [], 40000).loss, 0)
})

test('snapshot rate counts the arrivals of the last 2 seconds', () => {
  const at = Array.from({ length: 60 }, (_, i) => 1000 + i * 50) // 20 a second for 3 s
  assert.equal(Q.netQuality([], at, 4000).rate, 20)
  assert.equal(Q.netQuality([], at, 9000).rate, null)
})

test('the meter pings one at a time, counts a ping without answer as lost and forgets everything on stop', () => {
  let now = 0
  const asked = []
  const meter = Q.createNetMeter(() => now)
  let seen = 0
  meter.subscribe(() => seen++)
  const realSet = global.setInterval, realClear = global.clearInterval
  let tick = null
  global.setInterval = fn => { tick = fn; return 1 }
  global.clearInterval = () => { tick = null }
  try {
    meter.start(answer => asked.push(answer))
    assert.equal(asked.length, 1)
    now = 35; asked[0](35)
    assert.equal(meter.read().ping, 35)
    now = 1000; tick()
    assert.equal(asked.length, 2)
    // no answer: the next ticks wait, then the ping counts as lost and another goes out
    now = 2000; tick()
    assert.equal(asked.length, 2)
    now = 4100; tick()
    assert.equal(asked.length, 3)
    assert.equal(meter.read().loss, 0.5)
    assert.equal(meter.read().bars, 1)
    // the late answer of the lost ping is not taken for the new one
    asked[1](3000)
    assert.equal(meter.read().ping, 35)
    meter.snapshot(4100)
    assert.ok(seen > 0)
    meter.stop()
    assert.deepEqual(meter.read(), { ping: null, jitter: null, loss: null, rate: null, bars: 0 })
    assert.equal(tick, null)
    // an answer after stop changes nothing
    asked[2](20)
    assert.equal(meter.read().ping, null)
  } finally {
    global.setInterval = realSet
    global.clearInterval = realClear
  }
})
