// Realistic fireworks simulation & layout integration (lib/pigchicken/fireworks.ts, firework-bus.ts, layout.ts,
// chests.ts, gong.ts, soul-match.ts, chess-table.ts): config normalization, presets, rocket kinematics, all burst
// styles (chrysanthemum, peony, willow, palm, ring, crackle, crossette), quality budgets and event triggers.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')

const Fw = loadTs('lib/pigchicken/fireworks.ts')
const Bus = loadTs('lib/pigchicken/firework-bus.ts')
const Lay = loadTs('lib/pigchicken/layout.ts')
const Ch = loadTs('lib/pigchicken/chests.ts')
const Go = loadTs('lib/pigchicken/gong.ts')
const Sm = loadTs('lib/pigchicken/soul-match.ts')
const Ct = loadTs('lib/pigchicken/chess-table.ts')

// Deterministic PRNG for repeatable physics tests
function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

test('firework config and launcher normalization clamp bounds and preserve valid values', () => {
  const fb = Fw.FIREWORK_PRESETS.boss()
  assert.deepEqual(Fw.normalizeFireworkConfig(null, fb), fb)
  const clamped = Fw.normalizeFireworkConfig({
    style: 'willow', palette: 'gold', shots: 99, duration: 120, height: 5000, scale: 9, sound: false,
  }, fb)
  assert.equal(clamped.style, 'willow')
  assert.equal(clamped.palette, 'gold')
  assert.equal(clamped.shots, 60)
  assert.equal(clamped.duration, 60)
  assert.equal(clamped.height, Fw.FIREWORK_LIMITS.height.max)
  assert.equal(clamped.scale, Fw.FIREWORK_LIMITS.scale.max)
  assert.equal(clamped.sound, false)

  const neg = Fw.normalizeFireworkConfig({ shots: 0, duration: -5 }, fb)
  assert.equal(neg.shots, 1)
  assert.equal(neg.duration, 0)

  const bad = Fw.normalizeFireworkLauncher({ trigger: 'invalid', delay: 99, style: 'nope' })
  assert.equal(bad.trigger, 'hit')
  assert.equal(bad.delay, Fw.FIREWORK_LIMITS.delay.max)
  assert.equal(bad.style, 'auto')
})

test('layout element firework and event elements (chest, miracao, jukebox, matchmanager, chesstable) carry fireworks config', () => {
  const launcher = Lay.createElement('firework', 400, 600)
  assert.equal(launcher.w, Fw.FIREWORK_LAUNCHER_BOX.w)
  assert.equal(launcher.h, Fw.FIREWORK_LAUNCHER_BOX.h)
  assert.equal(launcher.params.firework.trigger, 'hit')
  const normLauncher = Lay.normalizeElement({ ...launcher, params: { firework: { trigger: 'chestOpen', delay: 1.4, style: 'ring' } } })
  assert.equal(normLauncher.params.firework.trigger, 'chestOpen')
  assert.equal(normLauncher.params.firework.delay, 1.4)
  assert.equal(normLauncher.params.firework.style, 'ring')

  const simpleChest = Ch.defaultChest('simple')
  const legendChest = Ch.defaultChest('legendary')
  assert.equal(simpleChest.fireworks.style, 'off')
  assert.equal(legendChest.fireworks.style, 'auto')
  assert.equal(Ch.normalizeChest({ rarity: 'simple', fireworks: { style: 'peony', shots: 4 } }).fireworks.style, 'peony')

  const miracao = Lay.createElement('miracao', 500, 500)
  assert.equal(miracao.params.fireworks.style, 'auto')
  assert.equal(Go.defaultPlayer().fireworks.style, 'auto')
  assert.equal(Sm.defaultMatchRules().fireworks.style, 'auto')
  assert.equal(Ct.defaultChessTable().fireworks.style, 'willow')
})

test('rocket ascends to target apex, emits launch/burst sounds, creates stars and settles to idle', () => {
  const sys = Fw.createFireworkSystem(mulberry32(42))
  assert.equal(sys.active, false)
  sys.launchShow(500, 600, Fw.defaultFireworkConfig('chrysanthemum', { shots: 1, duration: 0, height: 320, scale: 1 }))
  assert.equal(sys.active, true)

  const seen = { launch: 0, burst: 0, maxStars: 0, maxFlashes: 0 }
  for (let i = 0; i < 360; i++) {
    const evs = sys.step(1 / 60)
    for (const e of evs) if (e.kind in seen) seen[e.kind]++
    seen.maxStars = Math.max(seen.maxStars, sys.stars.length)
    seen.maxFlashes = Math.max(seen.maxFlashes, sys.flashes.length)
  }
  assert.equal(seen.launch, 1)
  assert.equal(seen.burst, 1)
  assert.ok(seen.maxStars > 60, `expected >60 chrysanthemum stars, got ${seen.maxStars}`)
  assert.ok(seen.maxFlashes >= 1)
  assert.equal(sys.active, false, 'system should return to idle once all particles burn out')
})

test('all active firework styles burst properly including crossette splits/pops and crackle sub-bursts', () => {
  for (const style of Fw.ACTIVE_FIREWORK_STYLES) {
    const sys = Fw.createFireworkSystem(mulberry32(101))
    sys.launchShow(400, 600, Fw.defaultFireworkConfig(style, { shots: 1, duration: 0, height: 300 }))
    let peakStars = 0, crackles = 0, pops = 0, peakSparks = 0
    for (let i = 0; i < 360; i++) {
      for (const e of sys.step(1 / 60)) {
        if (e.kind === 'crackle') crackles++
        if (e.kind === 'pop') pops++
      }
      peakStars = Math.max(peakStars, sys.stars.length)
      peakSparks = Math.max(peakSparks, sys.sparks.length)
    }
    assert.ok(peakStars >= 10, `${style} should emit stars (got ${peakStars})`)
    assert.ok(peakSparks >= 4, `${style} should emit muzzle/glitter sparks`)
    if (style === 'crackle') assert.ok(crackles >= 1, 'crackle style should emit crackle audio events')
    if (style === 'crossette') assert.ok(pops >= 1, 'crossette style should emit pop audio events on split')
  }
})

test('60-rocket 60-second show queues all 60 rockets with finale choreography', () => {
  const sys = Fw.createFireworkSystem(mulberry32(55))
  sys.launchShow(500, 600, Fw.defaultFireworkConfig('auto', { shots: 60, duration: 60, height: 420 }))
  assert.equal(sys.queued, 60)
  // Step 30s in 50ms chunks: roughly half should have launched, remainder still queued
  for (let i = 0; i < 600; i++) sys.step(0.05)
  assert.ok(sys.queued > 10 && sys.queued < 45, `expected mid-show queue, got ${sys.queued}`)
  // Step past 60s + burnout: queue drains completely
  for (let i = 0; i < 800; i++) sys.step(0.05)
  assert.equal(sys.queued, 0)
})

test('quality budget reduces star count on lower tiers and style=off emits nothing', () => {
  const hi = Fw.createFireworkSystem(mulberry32(7))
  hi.setQuality('high')
  hi.launchShow(0, 500, Fw.defaultFireworkConfig('peony', { shots: 1, duration: 0 }))
  const lo = Fw.createFireworkSystem(mulberry32(7))
  lo.setQuality('lowest')
  lo.launchShow(0, 500, Fw.defaultFireworkConfig('peony', { shots: 1, duration: 0 }))
  let hiPeak = 0, loPeak = 0
  for (let i = 0; i < 90; i++) {
    hi.step(1 / 60); lo.step(1 / 60)
    hiPeak = Math.max(hiPeak, hi.stars.length)
    loPeak = Math.max(loPeak, lo.stars.length)
  }
  assert.ok(loPeak > 0 && loPeak < hiPeak, `lowest (${loPeak}) should emit fewer stars than high (${hiPeak})`)

  const off = Fw.createFireworkSystem(mulberry32(1))
  off.launchShow(0, 500, Fw.defaultFireworkConfig('off', { shots: 10 }))
  assert.equal(off.active, false)
})

test('firework bus queues and drains bursts and named events cleanly', () => {
  Bus.clearFireworkBus()
  Bus.queueFireworkBurst({ x: 10, y: 20, config: Fw.FIREWORK_PRESETS.song() })
  Bus.emitFireworkEvent('bossDone', '#ffd166')
  assert.equal(Bus.takeFireworkBursts().length, 1)
  assert.equal(Bus.takeFireworkBursts().length, 0)
  const evs = Bus.takeFireworkEvents()
  assert.equal(evs.length, 1)
  assert.equal(evs[0].trigger, 'bossDone')
  assert.equal(Bus.takeFireworkEvents().length, 0)
})
