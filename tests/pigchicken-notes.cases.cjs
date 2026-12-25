const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS } = loadTs('lib/pigchicken/items.ts')
const swing = loadTs('lib/pigchicken/swing.ts')
const fan = loadTs('lib/pigchicken/fan.ts')
const shots = loadTs('lib/pigchicken/note-shots.ts')
const stageLib = loadTs('lib/pigchicken/note-stage.ts')
const music = loadTs('lib/pigchicken/music.ts')

const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
function step(c, input = {}, angle = 0, dt = 0.016) {
  c.step(dt, body, { x: 0, y: 0 }, { x: 0, y: 0 }, angle,
    { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...input },
    [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
}
const run = (c, s, angle = 0) => { for (let t = 0; t < s; t += 0.016) step(c, {}, angle) }
const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps
const DEG = Math.PI / 180

// ---------- the fan ----------
test("the songs' fan: two octaves of the scale over the upper half circle, low on her left, high on her right", () => {
  const f = fan.songFan(62, 'majorPenta')
  const notes = fan.fanNotes(f)
  assert.deepEqual(notes, [62, 64, 66, 69, 71, 74, 76, 78, 81, 83])
  assert.equal(fan.fanLaneAt(f, -179 * DEG), 0)
  assert.equal(fan.fanLaneAt(f, -1 * DEG), 9)
  assert.equal(fan.fanLaneAt(f, -100 * DEG), 4)
  assert.equal(fan.fanNoteAt(f, 90 * DEG), null, 'below her is outside the fan')
  // each note comes from its own lane and plays itself back
  notes.forEach(m => assert.equal(fan.fanNoteAt(f, fan.fanAngleOf(f, m)), m))
  assert.equal(fan.fanLanes(f, () => 0).length, 10)
})

test('a fan can be mirrored, open to 360°, have given notes, silent lanes and wider lanes', () => {
  const mirrored = { open: 180, start: 90, dir: -1, mirrored: true, centerY: 0, content: { kind: 'notes', notes: [60, 62, 64, 65] } }
  // only the height counts: up-left and up-right are the same lane
  assert.equal(fan.fanLaneAt(mirrored, -30 * DEG), fan.fanLaneAt(mirrored, -150 * DEG))
  assert.equal(fan.fanNoteAt(mirrored, 80 * DEG), 60)
  assert.equal(fan.fanNoteAt(mirrored, -80 * DEG), 65)
  const circle = { open: 360, start: 0, dir: 1, mirrored: false, centerY: 0, content: { kind: 'notes', notes: [60, null, 67, 72] }, widths: [3, 1, 1, 1] }
  for (let a = -180; a < 180; a += 7) assert.ok(fan.fanLaneAt(circle, a * DEG) >= 0)
  assert.equal(fan.fanLaneAt(circle, 100 * DEG), 0, 'the first lane is three times as wide')
  assert.equal(fan.fanNoteAt(circle, 200 * DEG), null, 'a silent lane')
  const lanes = fan.fanLanes(circle)
  assert.ok(near(Math.abs(lanes[0].a1 - lanes[0].a0), Math.PI))
})

// ---------- note shots ----------
test('a rebate is judged against the arrival time with the temple windows', () => {
  assert.equal(shots.judgeNote(0.05), 'perfect')
  assert.equal(shots.judgeNote(-0.1), 'good')
  assert.equal(shots.judgeNote(0.2), 'fora')
  assert.ok(shots.inSector(0, 0, 0, Math.PI / 2, 100, 80, 10, 5))
  assert.ok(!shots.inSector(0, 0, 0, Math.PI / 2, 100, -80, 10, 5), 'not behind')
  assert.ok(!shots.inSector(0, 0, 0, Math.PI / 2, 100, 140, 0, 5), 'not out of reach')
  const v = shots.aimShot(0, 0, 300, 400, 2)
  assert.ok(near(v.vx * 2, 300) && near(v.vy * 2, 400), 'it gets there in the time asked')
})

// a note coming at her from the right that should arrive `late` s after the blow lands
function noteAtTheBlow(c, late) {
  const d = DEFAULT_ITEMS.wing
  const hit = c.music.time + 0.016 + d.meleeTime * swing.SWING_PHASES.prep
  return c.fireNoteShot({ x: 60, y: 0, vx: 0, vy: 0, midi: 62, color: '#fff', size: 8, glow: 0.5, arriveAt: hit + late, source: 'test' })
}

test('any melee blow rebates a note in its arc: judged, played and sent off where she aims', () => {
  for (const [late, grade] of [[0.02, 'perfect'], [0.1, 'good'], [0.25, 'fora']]) {
    const c = createCombat()
    const n = noteAtTheBlow(c, late)
    step(c, { melee: true })
    run(c, 0.2, -Math.PI / 2)
    const ev = c.noteEvents.find(e => e.kind === 'rebate')
    assert.ok(ev, `rebated (${grade})`)
    assert.equal(ev.grade, grade)
    assert.equal(n.state, 'rebated')
    assert.ok(n.vy < 0 && Math.abs(n.vx) < 1, 'it flies where she aims now (up)')
  }
})

test('the ambience can set the note a rebate plays; without one it plays the note sequenced', () => {
  const c = createCombat()
  c.setNoteEnv(() => ({ base: 74, rule: 'ambiente-taco' }))
  noteAtTheBlow(c, 0)
  step(c, { melee: true }); run(c, 0.2)
  assert.equal(c.noteEvents.find(e => e.kind === 'rebate').midi, 74)
  const d = createCombat()
  noteAtTheBlow(d, 0)
  step(d, { melee: true }); run(d, 0.2)
  assert.equal(d.noteEvents.find(e => e.kind === 'rebate').midi, 62)
})

test("the rebate's timbre: an instrument in hand plays its own, a weapon, the taco or the wing the alien's (else bells)", () => {
  const timbreOf = (setup, timbre) => {
    const c = createCombat(); setup(c)
    const n = noteAtTheBlow(c, 0); if (timbre) n.timbre = timbre
    step(c, { melee: true }); run(c, 0.3)
    assert.equal(n.state, 'rebated')
    return n.voice
  }
  assert.equal(timbreOf(() => {}, 'sax'), 'sax', 'the wing: the alien\'s')
  assert.equal(timbreOf(() => {}, undefined), 'bells', 'no timbre: bells')
  assert.equal(timbreOf(c => c.give('bat'), 'trumpet'), 'trumpet', 'the taco: the alien\'s')
  assert.equal(timbreOf(c => c.give('flute'), 'sax'), DEFAULT_ITEMS.flute.voice, 'an instrument: its own')
})

test('a note nobody rebates is missed; the peck only cancels it', () => {
  const c = createCombat()
  const n = c.fireNoteShot({ x: 400, y: -400, vx: 0, vy: 0, midi: 62, color: '#fff', size: 8, glow: 0.5, arriveAt: c.music.time + 0.1, source: 'test' })
  run(c, 0.1 + shots.NOTE_LATE + 0.05)
  assert.equal(n.state, 'missed')
  assert.deepEqual(c.noteEvents.map(e => e.kind), ['miss'])
  run(c, 0.7)
  assert.equal(c.noteShots.length, 0, 'it fades away')

  const p = createCombat()
  step(p, { fire: true, firePressed: true })
  for (let i = 0; i < 8; i++) step(p, { fire: true })
  step(p); step(p)
  p.fireNoteShot({ x: 60, y: 0, vx: 0, vy: 0, midi: 62, color: '#fff', size: 8, glow: 0.5, arriveAt: p.music.time + 0.05, source: 'test' })
  step(p)
  assert.deepEqual(p.noteEvents.map(e => e.kind), ['parry'])
  assert.equal(p.noteShots.length, 0)
})

test("the Filhote's piu cancels a note like the peck", () => {
  const c = createCombat()
  c.fireNoteShot({ x: 400, y: -400, vx: 0, vy: 0, midi: 62, color: '#fff', size: 8, glow: 0.5, arriveAt: c.music.time + 1, source: 'test' })
  c.bullets.push({ x: 402, y: -400, vx: 0, vy: 0, dist: 0, damage: 0, pierce: 0, hits: new Set(), size: 4, drop: 0, range: 9999, item: 'piu', t: 0, explode: 0, explodeDamage: 0, explodePush: 0, fuse: 0, bounce: 0, ring: 0, ghost: true, by: 'p2' })
  step(c)
  assert.deepEqual(c.noteEvents.map(e => [e.kind, e.player]), [['parry', 'p2']])
  assert.equal(c.noteShots.length, 0)
  assert.ok(!c.bullets.some(b => b.item === 'piu'), 'the piu stops there')
})

test('a rebated note that hits an alien fills its harmony: four of them turn it into a bird', () => {
  const c = createCombat()
  c.targets.push({ id: 99, kind: 'alien', home: 0, x: 400, y: 20, w: 48, h: 40, hp: 30, maxHp: 30, flash: 0, wobble: 0, vx: 0, deadT: 0, face: 1, state: 'fly', animT: 0, data: { kind: 'temple', species: 'jelly', color: '#c77dff' } })
  const a = c.targets[0]
  for (let k = 0; k < 4; k++) {
    assert.notEqual(a.state, 'converted')
    noteAtTheBlow(c, 0)
    step(c, { melee: true }); run(c, 1.2)
  }
  assert.equal(a.state, 'converted')
})

// ---------- fused balls (lib/pigchicken/note-fuse.ts) ----------
const fuse = loadTs('lib/pigchicken/note-fuse.ts')
const netStages = loadTs('lib/pigchicken/net-stages.ts')
// a note still coming (it arrives far in the future) and one already rebated, flying at (vx, vy)
const coming = (c, x, y, vx = 0, vy = 0, midi = 62, extra = {}) => c.fireNoteShot({ x, y, vx, vy, midi, color: '#4cc9f0', size: 10, glow: 0.5, arriveAt: c.music.time + 99, source: 'test', ...extra })
const rebated = (c, x, y, vx, vy, midi = 66, extra = {}) => Object.assign(coming(c, x, y, vx, vy, midi, extra), { state: 'rebated', by: 'p1', voice: 'bells', color: '#ffd166' })
const bullet = (x, y, vx, vy, extra = {}) => ({ x, y, vx, vy, dist: 0, damage: 10, pierce: 0, hits: new Set(), size: 4, drop: 0, range: 9999, item: 'pistol', t: 0, explode: 0, explodeDamage: 0, explodePush: 0, fuse: 0, bounce: 0, by: 'p1', ...extra })

test('fused balls: areas add up, the ball drifts along the sum of the two velocities, slower the bigger it is', () => {
  assert.ok(near(fuse.fuseRadius(10, 10), Math.hypot(10, 10)))
  assert.equal(fuse.fuseRadius(80, 80), fuse.FUSE_MAX_R, 'never bigger than the limit')
  assert.ok(fuse.fuseSpeed(2) === fuse.FUSE_SPEED && fuse.fuseSpeed(8) < fuse.fuseSpeed(3) && fuse.fuseSpeed(500) === fuse.FUSE_MIN_SPEED)
  // one going right and one going up at the same speed: the ball goes up and right, at the drift speed
  const v = fuse.fuseVelocity({ vx: 600, vy: 0 }, { vx: 0, vy: -600 }, 2)
  assert.ok(near(v.vx, -v.vy) && v.vx > 0)
  assert.ok(near(Math.hypot(v.vx, v.vy), fuse.FUSE_SPEED))
  // head-on at the same speed they cancel out; nearly so, the ball barely moves
  assert.deepEqual(fuse.fuseVelocity({ vx: 300, vy: 0 }, { vx: -300, vy: 0 }, 2), { vx: 0, vy: 0 })
  const slow = fuse.fuseVelocity({ vx: 300, vy: 0 }, { vx: -270, vy: 0 }, 2)
  assert.ok(slow.vx > 0 && slow.vx < fuse.FUSE_SPEED * 0.2)
  // a popped ball lets its notes out evenly round, the first along the shot; a single note goes along it
  assert.deepEqual(fuse.popAngles(1, 0.7), [0.7])
  const round = fuse.popAngles(4, 0)
  assert.ok(near(round[1], Math.PI / 2) && near(round[2], Math.PI) && near(round[3], Math.PI * 1.5))
  assert.equal(fuse.popGap(1, 0.5), 0)
  assert.ok(near(fuse.popGap(4, 0.5), 0.125) && near(fuse.popGap(40, 0.5), 0.025), 'semiquavers, squeezed into two beats when many')
  // the jelly settles and the ball fades at the end of its life
  assert.ok(fuse.jellyStretch(0) > 1.2 && fuse.jellyStretch(fuse.FUSE_WOBBLE) === 1)
  assert.ok(fuse.gulpAt(0) === 0 && fuse.gulpAt(fuse.FUSE_GULP) === 1)
  assert.ok(fuse.fuseAlpha(0) === 1 && fuse.fuseAlpha(fuse.FUSE_LIFE) === 0)
})

test('a rebated note that meets another note shot sticks to it: one bigger, slower ball with the notes of both', () => {
  const c = createCombat()
  const a = rebated(c, 300, -300, 600, 0)
  const b = coming(c, 340, -300, 0, 240, 62)
  run(c, 0.1)
  assert.equal(c.noteShots.length, 1)
  const ball = c.noteShots[0]
  assert.equal(ball.state, 'fused')
  assert.ok(ball === a || ball === b)
  assert.ok(near(ball.size, Math.hypot(10, 10)))
  assert.deepEqual(ball.parts.map(p => p.midi).sort(), [62, 66])
  // along the sum of the two (right and down), slowly
  assert.ok(ball.vx > 0 && ball.vy > 0 && ball.vx > ball.vy)
  assert.ok(Math.hypot(ball.vx, ball.vy) <= fuse.FUSE_SPEED + 1e-6)
  const kinds = c.noteEvents.map(e => e.kind)
  assert.deepEqual(kinds, ['parry', 'fuse'], 'the incoming one counts as cancelled, by who rebated the other')
  assert.equal(c.noteEvents[0].player, 'p1')
  assert.equal(c.noteEvents[1].into, ball)
})

test('fusing is cumulative: every rebated note that reaches the ball makes it bigger and adds its note', () => {
  const c = createCombat()
  rebated(c, 300, -300, 600, 0, 66)
  coming(c, 340, -300, 0, 0, 62)
  run(c, 0.1)
  const ball = c.noteShots[0]
  let size = ball.size
  for (const midi of [69, 71, 74]) {
    rebated(c, ball.x - 60, ball.y, 600, 0, midi)
    run(c, 0.2)
    assert.equal(c.noteShots.length, 1, 'still one ball')
    assert.ok(ball.size > size, 'bigger')
    size = ball.size
  }
  assert.deepEqual(ball.parts.map(p => p.midi).slice(2), [69, 71, 74], 'in the order they came')
  assert.deepEqual(ball.parts.map(p => p.midi).sort(), [62, 66, 69, 71, 74])
  assert.ok(Math.hypot(ball.vx, ball.vy) <= fuse.fuseSpeed(5) + 1e-6, 'slower as it grows')
  // full (5 by default), it lets the next one through
  const late = rebated(c, ball.x - 60, ball.y, 600, 0, 76)
  run(c, 0.2)
  assert.equal(ball.parts.length, 5); assert.ok(c.noteShots.includes(late) && late.state === 'rebated')
  run(c, 1.6)
  // two balls that meet become one, if both fit in it
  c.setNoteLoad(24)
  const other = Object.assign(coming(c, ball.x + 200, ball.y, 0, 0, 60), { state: 'fused', size: 14, parts: [{ midi: 60, color: '#fff', size: 10, glow: 0.5, source: 'test' }, { midi: 64, color: '#fff', size: 10, glow: 0.5, source: 'test' }] })
  other.x = ball.x + ball.size + 10; other.y = ball.y
  run(c, 0.05)
  assert.equal(c.noteShots.length, 1)
  assert.equal(c.noteShots[0].parts.length, 7)
})

test('two notes one blow sent off side by side do not fuse; a missed note sticks to nothing', () => {
  const c = createCombat()
  rebated(c, 300, -300, 600, 0)
  rebated(c, 305, -300, 600, 0)
  Object.assign(coming(c, 420, -300), { state: 'missed' })
  run(c, 0.3)
  assert.ok(c.noteShots.every(n => n.state !== 'fused'))
})

test('a ball floats off the ground and fades a while after the last note it swallowed', () => {
  const c = createCombat()
  rebated(c, 300, 960, 0, 600)
  coming(c, 300, 985, 0, 0)
  run(c, 0.1)
  const ball = c.noteShots[0]
  assert.equal(ball.state, 'fused')
  run(c, 1)
  assert.ok(ball.y + ball.size <= 1000 + 1e-6 && ball.vy <= 0, 'it does not sink into the ground')
  run(c, fuse.FUSE_LIFE)
  assert.equal(c.noteShots.length, 0)
})

test('a shot of a physical weapon pops a ball: its notes sound and fly out all round, and never stick again', () => {
  const c = createCombat()
  const heard = []
  c.setMusicOut({ note: (voice, midi, at) => heard.push([midi, at]), drum: () => {} })
  rebated(c, 300, -300, 600, 0, 66)
  coming(c, 340, -300, 0, 0, 62)
  run(c, 0.1)
  const ball = c.noteShots[0]
  rebated(c, ball.x - 60, ball.y, 600, 0, 69)
  run(c, 0.2)
  assert.equal(ball.parts.length, 3)
  heard.length = 0; c.noteEvents.length = 0
  c.bullets.push(bullet(ball.x - 40, ball.y, 900, 0))
  run(c, 0.05)
  assert.ok(!c.noteShots.includes(ball), 'the ball is gone')
  assert.equal(c.bullets.length, 0, 'the shot stops there')
  const freed = c.noteShots
  assert.equal(freed.length, 3)
  assert.ok(freed.every(n => n.state === 'rebated' && n.freed && n.size === 10))
  assert.deepEqual(freed.map(n => n.midi).sort(), [62, 66, 69])
  // the first flies the way the shot went, the others evenly round
  const angles = freed.map(n => Math.atan2(n.vy, n.vx)).map(a => Math.round(((a + Math.PI * 2) % (Math.PI * 2)) / DEG) % 360).sort((x, y) => x - y)
  assert.deepEqual(angles, [0, 120, 240])
  assert.deepEqual(heard.map(h => h[0]).sort(), [62, 66, 69], 'each note it kept is heard')
  assert.ok(new Set(heard.map(h => h[1])).size === 3, 'one after the other')
  const pop = c.noteEvents.find(e => e.kind === 'pop')
  assert.ok(pop && pop.player === 'p1' && pop.notes.length === 3)
  // freed notes cross each other and anything coming without sticking
  coming(c, freed[0].x + 20, freed[0].y, 0, 0)
  run(c, 0.2)
  assert.ok(c.noteShots.every(n => n.state !== 'fused'))
})

test('a bullet cancels a single note without playing it or sending it to an alien', () => {
  const c = createCombat()
  c.setMusicOut({ note: () => assert.fail('no musical rebate'), drum: () => {} })
  coming(c, 300, -300, -200, 0, 62, { timbre: 'sax' })
  c.bullets.push(bullet(260, -300, 900, 0, { by: 'p2' }))
  run(c, 0.05)
  assert.deepEqual(c.noteEvents.map(e => [e.kind, e.player]), [['parry', 'p2'], ['pop', 'p2']])
  assert.equal(c.noteShots.length, 0)
  assert.equal(c.bullets.length, 0)
})

test('a melee swing sends the whole ball back once, heavier as its radius grows', () => {
  const speed = count => {
    const c = createCombat(), heard = []
    c.setNoteLoad(24)
    c.give('flute')
    rebated(c, 70, 0, 0, 0)
    for (let i = 1; i < count; i++) coming(c, 70, 0)
    step(c)
    const [ball] = c.noteShots
    assert.equal(ball.parts.length, count)
    c.noteEvents.length = 0
    c.setMusicOut({ note: (v, m) => heard.push([v, m]), drum: () => {} })
    step(c, { melee: true }); run(c, 0.18, -Math.PI / 2)
    assert.equal(ball.state, 'fused')
    assert.equal(ball.parts.length, count)
    assert.ok(ball.vy < 0 && Math.abs(ball.vx) < 1)
    assert.equal(heard.length, 1); assert.equal(heard[0][0], DEFAULT_ITEMS.flute.voice)
    assert.deepEqual(c.noteEvents, [])
    return -ball.vy
  }
  assert.ok(speed(2) > speed(9))
})

test('a note hitting a second player counts once, even late, and a chick is not a player', () => {
  for (const late of [true, false]) {
    const c = createCombat()
    const box = { l: 40, r: 50, t: -20, b: 20 }
    c.setBlastActors([{ box, push() {} }, { id: 'p2', box: { ...box, l: 80, r: 90 }, push() {} }])
    coming(c, 0, 0, 1000, 0, 62, { arriveAt: late ? -1 : 10 })
    run(c, 0.2)
    assert.deepEqual(c.noteEvents.map(e => e.kind), ['miss', 'damage'])
    assert.ok(c.noteEvents[1].shot.x >= 70)
    assert.equal(c.noteShots.length, 0)
  }
})

const flying = (x, y, vx, vy, midi, extra = {}) => bullet(x, y, vx, vy, { item: 'flute', note: { midi, color: '#ff8fab', sym: '♪', wave: 0, phase: 0, voice: 'flute' }, ghost: true, ...extra })

test("an instrument's notes go inside a nota de defesa, up to the Pátio's limit; a shot lets only them out", () => {
  const c = createCombat()
  c.setNoteLoad(2)
  const n = coming(c, 300, -300, 0, 0, 62, { source: 'entity:0' })
  c.bullets.push(flying(260, -300, 900, 0, 67)); run(c, 0.1)
  assert.equal(n.state, 'fused'); assert.deepEqual(n.parts.map(p => p.midi), [67]); assert.equal(c.bullets.length, 0)
  assert.deepEqual(c.noteEvents.map(e => e.kind), ['parry', 'fuse'], 'it no longer comes to her')
  c.bullets.push(flying(n.x - 60, n.y, 900, 0, 69)); run(c, 0.1)
  assert.deepEqual(n.parts.map(p => p.midi), [67, 69])
  c.bullets.push(flying(n.x - 60, n.y, 900, 0, 71)); run(c, 0.1)
  assert.equal(n.parts.length, 2); assert.equal(c.bullets.length, 1, 'full: it flies through')
  c.bullets.length = 0
  c.bullets.push(bullet(n.x - 60, n.y, 900, 0)); run(c, 0.1)
  assert.deepEqual(c.noteShots.map(s => s.midi).sort(), [67, 69], 'not the shell')
  assert.ok(c.noteShots.every(s => s.attack && s.freed && s.voice === 'flute' && s.source === 'entity:0'))
})

test('with 0 nothing goes in, and a blast or a shot turns an empty one sent back by a weapon to dust', () => {
  const c = createCombat()
  c.setNoteLoad(0)
  const n = coming(c, 300, -300)
  c.bullets.push(flying(260, -300, 900, 0, 67)); run(c, 0.1)
  assert.equal(n.state, 'incoming'); assert.equal(c.bullets.length, 1)
  const d = createCombat()
  rebated(d, 300, -300, 100, 0)
  d.bullets.push(bullet(260, -300, 900, 0)); run(d, 0.1)
  assert.equal(d.noteShots.length, 0); assert.deepEqual(d.noteEvents.map(e => e.kind), ['pop'], 'it was already sent back: no cancel')
})

test('a note an instrument rebated goes inside the next one coming, and two of them cross', () => {
  const c = createCombat()
  const a = rebated(c, 300, -300, 600, 0, 66, { attack: true }), b = coming(c, 340, -300, 0, 0, 62)
  run(c, 0.1)
  assert.deepEqual(c.noteShots, [b]); assert.deepEqual(b.parts.map(p => [p.midi, p.attack]), [[66, true]]); assert.notEqual(a.state, 'fused')
  const d = createCombat()
  rebated(d, 300, -300, 600, 0, 66, { attack: true }); rebated(d, 360, -300, -600, 0, 67, { attack: true })
  run(d, 0.2)
  assert.equal(d.noteShots.length, 2)
})

test("another browser's shots pop and load nothing; a shot goes with the note it pops, one that pierces too", () => {
  const c = createCombat()
  coming(c, 300, -300)
  c.bullets.push(flying(280, -300, 900, 0, 60, { remote: true }))
  c.bullets.push(bullet(280, -300, 900, 0, { remote: true }))
  run(c, 0.05)
  assert.equal(c.noteShots[0].state, 'incoming')
  assert.equal(c.noteEvents.length, 0)
  const d = createCombat()
  coming(d, 300, -300); coming(d, 360, -300)
  d.bullets.push(bullet(280, -300, 900, 0, { pierce: 3 }))
  run(d, 0.05)
  assert.equal(d.noteEvents.filter(e => e.kind === 'pop').length, 1); assert.equal(d.bullets.length, 0)
  // its smoke: little clouds, each one smaller, further on the way it was going
  const [, ...trail] = d.puffs
  assert.equal(trail.length, 4)
  assert.ok(trail.every((p, i) => p.size < 0.5 && p.x > (i ? trail[i - 1].x : 280) && (!i || p.size < trail[i - 1].size)))
})

test('a blast cancels only the incoming notes within reach', () => {
  const c = createCombat()
  coming(c, 300, -300); coming(c, 900, -300)
  c.boom(260, -300, 120, 40, 0)
  assert.equal(c.noteEvents.filter(e => e.kind === 'pop').length, 1)
  assert.equal(c.noteShots.length, 1)
  assert.ok(c.noteShots.some(n => n.state === 'incoming'), 'the one out of reach is still coming')
})

test('a note let out of a popped ball fills the harmony of the alien it hits, like a rebated one', () => {
  const c = createCombat()
  c.targets.push({ id: 99, kind: 'alien', home: 0, x: 400, y: -280, w: 48, h: 40, hp: 30, maxHp: 30, flash: 0, wobble: 0, vx: 0, deadT: 0, face: 1, state: 'fly', animT: 0, data: { kind: 'temple', species: 'jelly', color: '#c77dff' } })
  rebated(c, 300, -300, 0, 0)
  coming(c, 300, -300)
  step(c)
  c.bullets.push(bullet(280, -300, 900, 0))
  run(c, 0.3)
  assert.ok(near(c.targets[0].harmony, 33))
})

test('online, a fused ball goes to the other browsers as a state of its own, with its size', () => {
  const st = { zone: 'z', song: { name: 's', music: { zone: { color: '#fff' } } }, request: null, source: 'stage:1', state: { score: 0, combo: 0, hearts: 0, afina: 0, center: { x: 0, y: 0 }, aliens: [] } }
  const act = netStages.stageAct(st, 0, [], [{ id: 5, x: 10, y: 20, vx: 30, vy: 0, color: '#ffd166', size: 70, state: 'fused', midi: 62, source: 'stage:1' }])
  assert.equal(act.q[0][7], 3)
  const clean = netStages.cleanStageAct(JSON.parse(JSON.stringify(act)))
  assert.equal(clean.q[0][7], 3)
  assert.equal(clean.q[0][6], 70)
})

// ---------- the note stage ----------
const { createNoteStage, TEST_SONG, pathAt, spawnBeat, CONTACT_R, ARRIVE_R, noteCount, accuracy } = stageLib

test('the five movements: in to touch her, across, round her, in waves, or still', () => {
  const base = { theta: -Math.PI / 2, r0: 400, ts: 0, tEnd: 4, tMid: 2, zig: { amp: 50, period: 2 }, turn: Math.PI / 2, pass: 200, side: 1 }
  const r = p => Math.hypot(p.dx, p.dy)
  const straight = { ...base, mode: 'straight' }
  assert.ok(near(r(pathAt(straight, 0, 0.5)), 400))
  assert.ok(near(r(pathAt(straight, 4, 0.5)), CONTACT_R))
  assert.ok(near(pathAt(straight, 2, 0.5).dx, 0), 'straight in')
  const spiral = pathAt({ ...base, mode: 'spiral' }, 4, 0.5)
  assert.ok(near(Math.atan2(spiral.dy, spiral.dx), 0), 'a quarter turn round her')
  const zig = pathAt({ ...base, mode: 'zigzag' }, 0.25, 0.5)
  assert.ok(Math.abs(zig.dx) > 30, 'off to the side')
  const pass = { ...base, mode: 'pass' }
  assert.ok(near(r(pathAt(pass, 2, 0.5)), 200), 'closest halfway')
  assert.ok(r(pathAt(pass, 0, 0.5)) > 300 && r(pathAt(pass, 4, 0.5)) > 300)
  const still = { ...base, mode: 'still' }
  assert.ok(Math.abs(r(pathAt(still, 3, 0.5)) - 400) < 8)
  assert.ok(pathAt(still, 5, 0.5).dy < -500, 'and off it goes when its notes are done')
})

const stageReq = (over = {}) => ({ song: TEST_SONG, owner: 'p1', zone: 'z', zoneName: 'Z', by: 'jukebox', goal: stageLib.GOAL_DEFAULT, record: true, again: '', ...over })
function stageRig(over = {}, req = {}) {
  const st = createNoteStage()
  const conductor = music.createConductor()
  const targets = [], fired = [], sounds = [], events = []
  const io = (extra = {}) => ({
    targets, music: conductor, sceneL: 1920, sceneW: 1920, groundY: 930, inside: true, center: { x: 2900, y: 860 },
    resetHit: false, events: events.splice(0), fire: n => fired.push(n), clearShots() {},
    incoming: 0, fx: { burst() {}, text() {} }, push() {}, sound: s => sounds.push(s), ...over, ...extra,
  })
  const tick = (dt = 1 / 60, extra = {}) => {
    conductor.step(dt)
    st.step(dt, io(extra))
  }
  const begin = (r = {}) => st.start(io(), stageReq({ ...req, ...r }))
  return { st, conductor, targets, fired, sounds, events, tick, begin, io }
}

test('the disc plays the song: its clock starts after the intro, aliens come in and fire their notes in time', () => {
  const { st, conductor, targets, fired, tick, begin } = stageRig()
  begin(); tick()
  assert.equal(st.state.phase, 'playing')
  for (let i = 0; i < 60 * 6 && Number.isNaN(st.state.t0); i++) tick()
  assert.equal(st.clock.zone.id, TEST_SONG.music.zone.id)
  const spb = 60 / TEST_SONG.music.zone.bpm
  // beat 0 is a bar line, after the intro bars
  while (conductor.time < st.state.t0) tick()
  const into = st.clock.beat % 4
  assert.ok(into < (1 / 60) / spb + 1e-6 || 4 - into < 1e-6, `on the bar line (${into})`)
  // run the song; every note it fires should reach the ring in its lane when the song wants it
  const first = TEST_SONG.aliens[0]
  while (conductor.time < st.state.t0 + spawnBeat(first) * spb) tick()
  tick()
  assert.equal(st.state.aliens.length, 1)
  assert.ok(targets.some(t => t.data?.note))
  while (conductor.time < st.state.t0 + 8 * spb) tick()
  // (the next alien's first notes leave before this one's last: the notes fly at SHOT_PACE of their speed)
  const lastBeat = Math.max(...first.notes.map(n => n.beat))
  const firstNotes = fired.filter(n => n.arriveAt <= st.state.t0 + lastBeat * spb + 1e-6)
  assert.equal(firstNotes.length, first.notes.length)
  firstNotes.forEach((n, i) => {
    assert.ok(near(n.arriveAt, st.state.t0 + first.notes[i].beat * spb, 1e-9))
    assert.equal(n.midi, first.notes[i].midi)
  })
})

test("a note's flight takes it to the ring, in the lane of its pitch, at its time", () => {
  const firedAt = []
  const rig = stageRig({ fire: n => { firedAt.push(rig.conductor.time); rig.fired.push(n) } })
  rig.begin(); rig.tick()
  while (rig.fired.length < 6) rig.tick()
  rig.fired.forEach((n, i) => {
    const t = n.arriveAt - firedAt[i]
    const x = n.x + n.vx * t, y = n.y + n.vy * t
    const c = { x: 2900, y: 860 }
    assert.ok(near(Math.hypot(x - c.x, y - c.y), ARRIVE_R, 1.5), `on the ring (${Math.hypot(x - c.x, y - c.y)})`)
    assert.equal(fan.fanNoteAt(TEST_SONG.fan, Math.atan2(y - c.y, x - c.x)), n.midi)
  })
})

test('rebates score with the combo, misses lower the afinação, an alien that comes in touches her', () => {
  const { st, conductor, targets, fired, events, tick, begin } = stageRig({}, { goal: { ...stageLib.GOAL_DEFAULT, loss: 'miss' } })
  begin(); tick()
  while (fired.length < 3) tick()
  const shot = n => ({ ...n, id: 0, state: 'incoming', t: 0 })
  events.push({ kind: 'rebate', shot: shot(fired[0]), grade: 'perfect', off: 0, player: 'p1', midi: fired[0].midi })
  events.push({ kind: 'rebate', shot: shot(fired[1]), grade: 'good', off: 0.1, player: 'p1', midi: fired[1].midi })
  tick()
  assert.equal(st.state.score, 300 + 150)
  assert.equal(st.state.combo, 2)
  events.push({ kind: 'miss', shot: shot(fired[2]) })
  tick()
  assert.equal(st.state.combo, 0)
  assert.ok(near(st.state.afina, 1 - stageLib.AFINA_MISS))
  // the first alien reaches her two beats after its last note
  const spb = 60 / TEST_SONG.music.zone.bpm
  const id = st.state.aliens[0].id
  while (conductor.time < st.state.t0 + (6 + stageLib.AFTER_BEATS) * spb + 0.05) tick()
  assert.ok(!targets.some(t => t.id === id), 'gone after touching her')
  assert.equal(st.state.judge?.grade ?? 'contact', 'contact')
})

test('aliens shot down or turned into birds score and fire no more; the song ends when they are all gone', () => {
  const { st, conductor, targets, fired, tick, begin } = stageRig()
  begin(); tick()
  const spb = 60 / TEST_SONG.music.zone.bpm
  while (st.state.aliens.length === 0) tick()
  const a = targets.find(t => t.id === st.state.aliens[0].id)
  a.state = 'converted'; a.deadT = 0.001
  tick()
  assert.equal(st.state.counts.birds, 1)
  assert.ok(st.state.score >= stageLib.BIRD_POINTS)
  const before = fired.length
  // let the whole song play with every alien turned into a bird as soon as it comes in
  for (let i = 0; i < 60 * 40 && st.state.phase === 'playing'; i++) {
    targets.forEach(t => { if (t.data?.note && t.state !== 'converted') { t.state = 'converted'; t.deadT = 0.001 } })
    tick()
  }
  assert.equal(st.state.phase, 'done')
  assert.equal(st.state.counts.birds, TEST_SONG.aliens.length)
  assert.ok(fired.length - before < noteCount(TEST_SONG))
  assert.ok(conductor.time > st.state.t0 + 30 * spb)
})

test('notes that get through can lose the song; the reset stone stops it', () => {
  const { st, fired, events, tick, begin } = stageRig({}, { goal: { ...stageLib.GOAL_DEFAULT, loss: 'miss' } })
  begin(); tick()
  while (fired.length < 1) tick()
  for (let k = 0; k < Math.ceil(1 / stageLib.AFINA_MISS); k++) events.push({ kind: 'miss', shot: { ...fired[0], id: 0, state: 'missed', t: 0 } })
  tick()
  assert.equal(st.state.phase, 'failed')
  assert.equal(st.takeResult().end, 'afina')
  const b = stageRig()
  b.begin(); b.tick()
  for (let k = 0; k < stageLib.RESET_NEED; k++) b.tick(1 / 60, { resetHit: true })
  assert.equal(b.st.state.phase, 'idle')
  const r = b.st.takeResult()
  assert.equal(r.end, 'stopped'); assert.equal(r.ok, false)
  assert.equal(b.st.takeResult(), null, 'handed over once')
})

test('the hearts of the goal: a touch takes one (then none for a moment); none left loses the song', () => {
  const { st, conductor, tick, begin, sounds } = stageRig({}, { goal: { minAccuracy: 0, hearts: 3 } })
  begin(); tick()
  assert.equal(st.state.hearts, 3)
  const spb = 60 / TEST_SONG.music.zone.bpm
  while (Number.isNaN(st.state.t0)) tick()
  while (conductor.time < st.state.t0 + (6 + stageLib.AFTER_BEATS) * spb + 0.05) tick()
  assert.equal(st.state.hearts, 2)
  assert.ok(st.state.invuln > 0)
  assert.ok(sounds.some(s => s.kind === 'hurt'))

  const one = stageRig({}, { goal: { minAccuracy: 0, hearts: 1 } })
  one.begin(); one.tick()
  for (let i = 0; i < 60 * 30 && one.st.state.phase === 'playing'; i++) one.tick()
  assert.equal(one.st.state.phase, 'failed')
  const r = one.st.takeResult()
  assert.equal(r.end, 'hearts'); assert.equal(r.ok, false)
  assert.equal(one.st.state.banner.sub, 'Os aliens te derrubaram.')
})

test('the least accuracy of the goal: a song played to the end below it is lost', () => {
  const play = goal => {
    const rig = stageRig({}, { goal })
    rig.begin(); rig.tick()
    for (let i = 0; i < 60 * 40 && rig.st.state.phase === 'playing'; i++) {
      rig.targets.forEach(t => { if (t.data?.note && t.state !== 'converted') { t.state = 'converted'; t.deadT = 0.001 } })
      rig.tick()
    }
    return rig.st.takeResult()
  }
  const easy = play({ minAccuracy: 0, hearts: 3 })
  assert.equal(easy.ok, true); assert.equal(easy.end, 'done')
  const hard = play({ minAccuracy: 0.5, hearts: 3 })
  assert.equal(hard.ok, false); assert.equal(hard.end, 'accuracy')
})

test('leaving the zone of the song for a while loses it; coming back in time keeps it', () => {
  const { st, tick, begin } = stageRig()
  begin(); tick()
  for (let t = 0; t < 2; t += 1 / 60) tick(1 / 60, { inside: false })
  tick()
  assert.equal(st.state.phase, 'playing', 'back in time')
  for (let t = 0; t < 2.6; t += 1 / 60) tick(1 / 60, { inside: false })
  assert.equal(st.state.phase, 'failed')
  assert.equal(st.takeResult().end, 'left')
})

test("a stage keeps its own zone's clock, on the Pátio's time", () => {
  const { st, conductor, tick, begin } = stageRig()
  const zoneBefore = conductor.zone.id
  begin()
  for (let i = 0; i < 60 * 8 && Number.isNaN(st.state.t0); i++) tick()
  assert.equal(conductor.zone.id, zoneBefore, "the Pátio's clock is left alone")
  assert.equal(st.clock.zone.id, TEST_SONG.music.zone.id)
  assert.ok(near(st.clock.time, conductor.time, 1e-9))
  // a snapshot carries the beat over
  const c2 = music.createConductor()
  c2.restore(st.clock.snapshot())
  assert.equal(c2.zone.id, st.clock.zone.id)
  assert.ok(near(c2.beat, st.clock.beat, 1e-9))
})

const { createNoteStages } = loadTs('lib/pigchicken/note-stages.ts')
function stagesRig() {
  const stages = createNoteStages()
  const conductor = music.createConductor()
  const targets = []
  const ioOf = () => ({
    targets, music: conductor, sceneL: 1920, sceneW: 1920, groundY: 930, inside: true, center: { x: 2900, y: 860 },
    resetHit: false, events: [], fire() {}, clearShots() {}, incoming: 0, fx: { burst() {}, text() {} }, push() {}, sound() {},
  })
  const tick = (dt = 1 / 60) => { conductor.step(dt); stages.step(dt, ioOf) }
  return { stages, tick }
}

test('one stage per zone, several zones at once; a draft takes the place of a draft; halts by zone or device, never a bomb', () => {
  const { stages, tick } = stagesRig()
  assert.equal(stages.request(stageReq({ zone: 'a', device: 'jukebox:1' })), 'ok')
  assert.equal(stages.request(stageReq({ zone: 'a', device: 'vitrola:2' })), 'busy', 'queued there already')
  tick()
  assert.equal(stages.request(stageReq({ zone: 'a' })), 'busy', 'playing there')
  assert.equal(stages.request(stageReq({ zone: 'b', owner: 'p2', by: 'vitrola', device: 'vitrola:2' })), 'ok')
  assert.equal(stages.request(stageReq({ zone: 'c', by: 'bomba' }), true), 'busy', 'blocked')
  tick()
  assert.equal(stages.playing.length, 2)
  assert.notEqual(stages.at('a').source, stages.at('b').source)
  assert.equal(stages.ownedBy('p2'), stages.at('b'))
  assert.equal(stages.bySource(stages.at('a').source), stages.at('a'))
  // halt by device
  stages.halt({ device: 'jukebox:1' }); tick()
  assert.equal(stages.at('a'), null)
  const res = stages.takeResults()
  assert.equal(res.length, 1); assert.equal(res[0].end, 'stopped'); assert.equal(res[0].request.zone, 'a')
  // a bomb's song is never stopped from outside
  assert.equal(stages.request(stageReq({ zone: 'c', by: 'bomba' })), 'ok'); tick()
  stages.halt({ zone: 'c' }); tick()
  assert.ok(stages.at('c'), 'still playing')
  // the editor's draft takes the place of its own draft
  assert.equal(stages.request(stageReq({ zone: 'd', by: 'editor', draft: true, record: false })), 'ok'); tick()
  const first = stages.at('d')
  assert.equal(stages.request(stageReq({ zone: 'd', by: 'editor', draft: true, record: false, from: 8 })), 'ok'); tick()
  assert.notEqual(stages.at('d'), first)
  assert.equal(stages.at('d').state.from, 8)
  stages.halt({ draft: true }); tick()
  assert.equal(stages.at('d'), null)
})

test("the stage's note rule: the fan by where the note is around her, or the note sequenced", () => {
  const { st, tick, begin } = stageRig()
  begin(); tick()
  const c = st.state.center
  const ang = fan.fanAngleOf(TEST_SONG.fan, 81)
  const shot = { x: c.x + Math.cos(ang) * 70, y: c.y + Math.sin(ang) * 70, midi: 62, source: st.source }
  assert.equal(st.noteFor(shot), 81)
  assert.equal(st.noteFor({ ...shot, source: 'other' }), null)
  assert.equal(accuracy({ perfect: 2, good: 1, fora: 1, miss: 1 }, 5), (2 + 0.6 + 0.2) / 5)
})

test('stage loss mode counts damage or misses independently', () => {
  for (const loss of ['damage', 'miss']) {
    const { st, fired, events, tick, begin } = stageRig({}, { goal: { ...stageLib.GOAL_DEFAULT, loss } })
    begin(); tick(); while (!fired.length) tick()
    const shot = { ...fired[0], id: 0, state: 'incoming', t: 0 }
    events.push({ kind: 'miss', shot }); tick()
    assert.ok(near(st.state.afina, 1 - (loss === 'miss' ? stageLib.AFINA_MISS : 0)))
    events.push({ kind: 'damage', shot }); tick()
    assert.ok(near(st.state.afina, 1 - stageLib.AFINA_MISS))
  }
})

test('the default loses only on damage and counts a remote player once', () => {
  const c = createCombat()
  c.setNoteRemoteBoxes([{ l: 30, r: 45, t: -20, b: 0 }])
  coming(c, 0, -10, 4000)
  step(c)
  assert.deepEqual(c.noteEvents.map(e => e.kind), ['miss', 'damage'])
  const { st, fired, events, tick, begin } = stageRig()
  begin(); tick(); while (!fired.length) tick()
  const shot = { ...fired[0], id: 0, state: 'missed', t: 0 }
  for (let k = 0; k < 20; k++) events.push({ kind: 'miss', shot })
  tick()
  assert.equal(st.state.afina, 1)
  for (let k = 0; k < Math.ceil(1 / stageLib.AFINA_MISS); k++) events.push({ kind: 'damage', shot })
  tick()
  assert.equal(st.takeResult().end, 'afina')
})

test('Baião follows its own A G D A progression after the count-in, including mid-song starts', () => {
  const song = loadTs('lib/pigchicken/example-songs.ts').EXAMPLE_SONGS.find(s => s.id === 'exemplo-baiao')
  const progression = [0, 6, 3, 0]
  for (const [wait, from] of [[0, 0], [3.75, 0], [7.3, 20]]) {
    const { st, conductor, begin, tick } = stageRig()
    conductor.step(wait)
    begin({ song, from })
    for (let i = 0; i < 1500 && (Number.isNaN(st.state.t0) || conductor.time < st.state.t0 + (from + 16) * 60 / 118); i++) {
      tick()
      const beat = st.beatAt(conductor.time, 60 / 118)
      if (beat >= from && beat % 4 > 0.02) assert.equal(st.clock.degree, progression[Math.floor(beat / 4) % 4])
    }
    assert.ok(st.state.fired > 8)
    assert.deepEqual(song.music.zone.progression, progression)
  }
})

test('a custom area can cross scenes without moving the sequencer, blocking a second song there or changing other listeners', () => {
  const { stages, tick } = stagesRig()
  const bounds = { left: 1400, right: 2400, top: 300, bottom: 930 }
  stages.request(stageReq({ zone: 'a', bounds }))
  stages.request(stageReq({ zone: 'b', owner: 'p2' }))
  tick()
  assert.equal(stages.audibleAt('p1', 'b', 2300, 800), stages.at('a'))
  assert.equal(stages.audibleAt('p2', 'b', 2300, 800), stages.at('b'))
  assert.equal(stages.audibleAt('p1', 'a', 1300, 800), null)
  assert.equal(stages.audibleAt('p1', 'a', 1400, 300), stages.at('a'))
  assert.equal(stages.request(stageReq({ zone: 'a' })), 'busy')
})

test('Baião plays through all 196 arrivals and ends on the tonic when aliens convert after their phrase', () => {
  const song = loadTs('lib/pigchicken/example-songs.ts').EXAMPLE_SONGS.find(s => s.id === 'exemplo-baiao')
  const { begin, tick, st, fired, targets, events, conductor } = stageRig()
  begin({ song })
  const pending = []
  for (let frame = 0; frame < 7200 && st.active; frame++) {
    const before = fired.length
    tick(1 / 60, { incoming: pending.length })
    pending.push(...fired.slice(before))
    for (const a of st.state.aliens) {
      if (a.next === a.notes.length) targets.find(t => t.id === a.id).state = 'converted'
    }
    for (let i = pending.length - 1; i >= 0; i--) {
      if (pending[i].arriveAt > conductor.time) continue
      events.push({ kind: 'rebate', shot: pending.splice(i, 1)[0], player: 'p1', grade: 'perfect' })
    }
  }
  assert.equal(fired.length, 196)
  assert.equal(st.state.counts.perfect, 196)
  assert.equal(st.takeResult()?.end, 'done')
  const ordered = fired.sort((a, b) => a.arriveAt - b.arriveAt)
  assert.deepEqual(ordered.map(n => n.midi), song.aliens.flatMap(a => a.notes).sort((a, b) => a.beat - b.beat).map(n => n.midi))
})

test('infinite area stays audible and running far beyond the leave timeout, and can still be stopped', () => {
  const { areaContains } = loadTs('lib/pigchicken/stage-area.ts')
  const { st, tick, begin } = stageRig()
  begin({ bounds: 'infinite' })
  for (let i = 0; i < 240; i++) tick(1 / 60, { inside: areaContains(st.request.bounds, 50000, -9000) })
  assert.equal(st.state.phase, 'playing')
  assert.equal(st.state.outsideT, 0)
  const rig = stagesRig()
  rig.stages.request(stageReq({ bounds: 'infinite', device: 'vitrola:2' }))
  rig.tick()
  assert.equal(rig.stages.audibleAt('p1', 'another', 50000, -9000), rig.stages.at('z'))
  rig.stages.halt({ device: 'vitrola:2' })
  rig.tick()
  assert.equal(rig.stages.audibleAt('p1', 'another', 50000, -9000), null)
})
