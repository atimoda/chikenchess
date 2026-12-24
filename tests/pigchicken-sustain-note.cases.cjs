const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const sn = loadTs('lib/pigchicken/sustain-note.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS } = loadTs('lib/pigchicken/items.ts')

const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
const input = (fire, pressed = fire, extra = {}) => ({ fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...extra })
const go = (c, fire, pressed, angle = 0, extra) => c.step(0.016, body, { x: 0, y: -40 }, { x: 20, y: -40 }, angle, input(fire, pressed, extra), [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
const press = (c, angle = 0) => go(c, true, true, angle)
const hold = (c, angle = 0) => go(c, true, false, angle)
const letGo = (c, angle = 0) => go(c, false, false, angle)
const DEG = Math.PI / 180
const wait = (c, seconds, angle = 0) => { for (let k = 0; k < Math.round(seconds / 0.016); k++) hold(c, angle) }
const speedOf = b => Math.hypot(b.vx, b.vy)

const trumpet = patch => wind('trumpet', { quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, spreadMove: 0, spreadAir: 0, aimAssist: 0, tremolo: 0, ...patch })
function wind(item, patch = {}) {
  const c = createCombat(), held = [], played = []
  c.setItems({ ...DEFAULT_ITEMS, [item]: { ...DEFAULT_ITEMS[item], ...patch } })
  c.give(item)
  c.setMusicOut({
    note: (voice, midi, at, len, vel) => { played.push({ voice, midi, vel }) },
    hold: (voice, midi, vib, vel, legato, fade) => {
      const h = { voice, midi, vel, fade, legato: !!legato, pitches: [], stopped: null, volumes: [] }
      held.push(h)
      return { setPitch: m => h.pitches.push(m), setVolume: v => h.volumes.push(v), stop: f => { h.stopped = f ?? 0.25 } }
    },
    drum: () => {},
  })
  c.setAimReach(0.5, 'point')
  return { c, held, played }
}
const notes = c => c.bullets.filter(b => b.note)

test('the slide: up to a tone towards the edge, down to a tone towards her, from where the note started', () => {
  assert.equal(sn.slideBend(0.5, 0.5), 0)
  assert.equal(sn.slideBend(0.5, 1), sn.SUSTAIN_BEND)
  assert.equal(sn.slideBend(0.5, 0), -sn.SUSTAIN_BEND)
  assert.equal(sn.slideBend(0.5, 0.75), sn.SUSTAIN_BEND / 2)
  assert.equal(sn.slideBend(0.2, 0.1), -sn.SUSTAIN_BEND / 2)
  assert.equal(sn.slideBend(0.5, 9), sn.SUSTAIN_BEND, 'past the edge counts as the edge')
  assert.equal(sn.slideBend(1, 1), 0)
  assert.equal(sn.slideBend(0, 0), 0)
  assert.equal(sn.SUSTAIN_BEND, 2, 'a whole tone')
})

test('the trail: a point every few px, the oldest going once it is full', () => {
  const tr = [0, 0]
  sn.pushTrail(tr, 3, 0)
  assert.equal(tr.length, 2, 'too close to the last point')
  sn.pushTrail(tr, sn.TRAIL_GAP, 0)
  assert.deepEqual(tr, [0, 0, sn.TRAIL_GAP, 0])
  for (let k = 2; k < sn.TRAIL_MAX + 20; k++) sn.pushTrail(tr, k * sn.TRAIL_GAP, 0)
  assert.equal(tr.length, sn.TRAIL_MAX * 2)
  assert.equal(tr[tr.length - 2], (sn.TRAIL_MAX + 19) * sn.TRAIL_GAP, 'the newest is kept')
  const v = sn.releaseVelocity(3, 4, 100)
  assert.ok(Math.abs(v.vx - 60) < 1e-9 && Math.abs(v.vy - 80) < 1e-9)
})

test('only instruments that ask for it sustain, and never the violin\'s beam', () => {
  assert.equal(DEFAULT_ITEMS.trumpet.sustain, true)
  assert.ok(sn.sustainOn(DEFAULT_ITEMS.trumpet))
  assert.ok(sn.sustainOn(DEFAULT_ITEMS.flute))
  assert.equal(DEFAULT_ITEMS.flute.slideMax, 2)
  for (const id of ['sax', 'violin', 'keys', 'harp', 'hangdrum']) assert.equal(DEFAULT_ITEMS[id].sustain, false, id)
  // the Violão's Nota única is a plucked note like its others (Nota sustentada is still in its panel)
  assert.equal(DEFAULT_ITEMS.guitar.sustain, false)
  assert.ok(sn.sustainOn({ ...DEFAULT_ITEMS.guitar, sustain: true }))
  assert.equal(sn.sustainOn({ sustain: true, instrument: true, beam: true }), false)
  assert.equal(sn.sustainOn({ sustain: true, instrument: false }), false)
})

test('a press starts one held note that flies slowly and draws its trail while Atirar is held', () => {
  const { c, held, played } = trumpet()
  press(c)
  assert.equal(held.length, 1, 'one held sound')
  assert.equal(played.length, 0, 'no short notes')
  assert.equal(held[0].voice, 'trumpet')
  const [b] = notes(c)
  assert.ok(b.hold?.on, 'the note is held')
  const slow = DEFAULT_ITEMS.trumpet.speed * sn.SUSTAIN_SPEED
  assert.ok(Math.abs(speedOf(b) - slow) < 1, `slow (${speedOf(b)})`)
  for (let k = 0; k < 60; k++) hold(c)
  assert.equal(held.length, 1, 'still the same note')
  assert.equal(held[0].stopped, null, 'still sounding')
  assert.ok(b.hold.trail.length >= 8, `the trail grew (${b.hold.trail.length / 2} points)`)
  assert.ok(Math.abs(speedOf(b) - slow) < 1, 'still slow')
})

test('letting go: the sound stops, the trail stops and fades, the note flies off at the item\'s speed', () => {
  const { c, held } = trumpet()
  press(c)
  for (let k = 0; k < 30; k++) hold(c)
  const [b] = notes(c), n = b.hold.trail.length
  letGo(c)
  assert.ok(held[0].stopped > 0 && held[0].stopped <= 0.2, 'a short fade')
  assert.equal(b.hold.on, false)
  assert.ok(Math.abs(speedOf(b) - DEFAULT_ITEMS.trumpet.speed) < 1, `fast (${speedOf(b)})`)
  assert.ok(b.dist < DEFAULT_ITEMS.trumpet.speed * 0.02, 'its whole range ahead')
  for (let k = 0; k < 10; k++) letGo(c)
  assert.equal(b.hold.trail.length, n, 'the trail stopped growing')
  assert.ok(b.hold.fade < sn.TRAIL_FADE, 'and fades')
})

test('where the note starts sets its loudness; the slide changes its pitch only', () => {
  const near = trumpet(), far = trumpet()
  near.c.setAimReach(0.1, 'point'); press(near.c)
  far.c.setAimReach(1, 'point'); press(far.c)
  assert.ok(near.held[0].vel < far.held[0].vel, `softer near her (${near.held[0].vel} < ${far.held[0].vel})`)
  const { c, held } = trumpet()
  c.setAimReach(0.5, 'point'); press(c)
  const base = held[0].midi
  c.setAimReach(1, 'point'); hold(c)
  assert.ok(Math.abs(held[0].pitches.at(-1) - (base + 2)) < 1e-6, 'a tone up at the edge')
  c.setAimReach(0, 'point'); hold(c)
  assert.ok(Math.abs(held[0].pitches.at(-1) - (base - 2)) < 1e-6, 'a tone down on her')
  c.setAimReach(0.75, 'point'); hold(c)
  assert.ok(Math.abs(held[0].pitches.at(-1) - (base + 1)) < 1e-6, 'half way: a semitone')
  assert.equal(held.length, 1, 'the same note all along')
  assert.equal(held[0].volumes.length, 0, 'its loudness untouched')
})

test('the aim going into another cell lets the note go and starts the next one', () => {
  const { c, held } = trumpet()
  press(c, 0)
  for (let k = 0; k < 10; k++) hold(c, 0)
  const first = notes(c)[0]
  let a = 0
  while (held.length < 2 && a > -170) { a -= 2; hold(c, a * DEG) }
  assert.equal(held.length, 2, 'a new note in the new cell')
  assert.ok(held[0].stopped > 0, 'the first one stopped sounding')
  assert.notEqual(held[1].midi, held[0].midi)
  assert.equal(first.hold.on, false, 'and was let go')
  assert.ok(Math.abs(speedOf(first) - DEFAULT_ITEMS.trumpet.speed) < 1)
  const second = notes(c).find(b => b !== first)
  assert.ok(second.hold.on, 'the new one is held')
  assert.equal(held[1].stopped, null)
})

test('called off, a blow or another item: the held note never keeps sounding', () => {
  const cancel = trumpet()
  press(cancel.c)
  for (let k = 0; k < 5; k++) hold(cancel.c)
  go(cancel.c, true, false, 0, { cancelFire: true })
  assert.ok(cancel.held[0].stopped > 0)
  assert.equal(notes(cancel.c).length, 0, 'cancelled: the note is gone')

  const swap = trumpet()
  swap.c.give('flute')
  go(swap.c, false, false, 0, { slot: 1 })
  press(swap.c)
  assert.equal(swap.held.length, 1)
  go(swap.c, true, false, 0, { slot: 2 })
  hold(swap.c)
  assert.ok(swap.held[0].stopped > 0, 'another item in the wing lets it go')
})

test('with Nota sustentada no clique off the Trompete plays its notes as before', () => {
  const { c, held, played } = trumpet({ sustain: false })
  press(c)
  for (let k = 0; k < 30; k++) hold(c)
  assert.equal(held.length, 0)
  assert.ok(played.length >= 1)
  assert.ok(notes(c).every(b => !b.hold))
})

test('the shot goes to the other browsers only when it is let go', () => {
  const { c } = trumpet()
  c.setNetOn(true)
  press(c)
  for (let k = 0; k < 5; k++) hold(c)
  assert.equal(c.netShots.filter(s => s.k === 'b').length, 0, 'nothing while held')
  letGo(c)
  const sent = c.netShots.filter(s => s.k === 'b')
  assert.equal(sent.length, 1)
  assert.ok(Math.abs(Math.hypot(sent[0].vx, sent[0].vy) - DEFAULT_ITEMS.trumpet.speed) < 1, 'at its full speed')
})

test('the scale\'s cell goes by the shoulder → reticle angle, even when the item aims through its muzzle', () => {
  // (the page says how far the item's own angle is from the shoulder's: the Trompete's muzzle line)
  const shoulder = trumpet(), muzzle = trumpet()
  press(shoulder.c, -40 * DEG)
  muzzle.c.setScaleAimOffset(-40 * DEG)
  press(muzzle.c, 0)
  assert.equal(muzzle.held[0].midi, shoulder.held[0].midi, 'the note under the reticle as drawn')
  assert.ok(Math.abs(muzzle.c.noteAngle - -40 * DEG) < 1e-9)
  assert.ok(Math.abs(Math.atan2(notes(muzzle.c)[0].vy, notes(muzzle.c)[0].vx)) < 1e-6, 'the note still leaves along the item\'s aim')
  muzzle.c.setScaleAimOffset(0)
  assert.equal(muzzle.c.noteAngle, muzzle.c.aimAngle)
})

test('letting go plays no second note: not here, not on the other browsers', () => {
  const { c, held, played } = trumpet()
  c.setNetOn(true)
  press(c)
  for (let k = 0; k < 10; k++) hold(c)
  letGo(c)
  for (let k = 0; k < 30; k++) letGo(c)
  assert.equal(played.length, 0, 'no short note here')
  assert.equal(held.length, 1)
  const sent = c.netShots.filter(s => s.k === 'b')
  assert.equal(sent[0].sl, 1, 'it goes marked as silent')
  const { cleanShot } = loadTs('lib/pigchicken/net-world.ts')
  const clean = cleanShot(JSON.parse(JSON.stringify(sent[0])), DEFAULT_ITEMS)
  assert.equal(clean.sl, 1, 'the check keeps the mark')
  // over there: the same shot without the mark sounds, with it it flies silent
  const there = trumpet()
  there.c.addRemoteShots([{ ...clean, sl: undefined }], undefined, 2)
  const heard = there.played.length
  assert.equal(heard, 1, 'an ordinary note from there sounds here')
  there.c.addRemoteShots([clean], undefined, 2)
  assert.equal(there.played.length, heard, 'the sustained note let go makes no sound over there')
  assert.equal(there.c.bullets.filter(b => b.remote).length, 2, 'but it flies')
})

test('Slide máximo: the item says how far the slide goes (the Trompete and the Trompa a tone)', () => {
  assert.equal(DEFAULT_ITEMS.trumpet.slideMax, 2)
  assert.equal(DEFAULT_ITEMS.horn.slideMax, 2)
  assert.equal(sn.slideBend(0.5, 1, 3), 3)
  assert.equal(sn.slideBend(0.5, 0, 0.5), -0.5)
  for (const [max, up] of [[1, 1], [3, 3], [0, 0]]) {
    const { c, held } = trumpet({ slideMax: max })
    press(c)
    const base = held[0].midi
    c.setAimReach(1, 'point'); hold(c)
    const last = held[0].pitches.at(-1) ?? base
    assert.ok(Math.abs(last - (base + up)) < 1e-6, `Slide máximo ${max}: up ${last - base}`)
  }
})

// the aim turned until a new note starts in another cell (or nothing changes for a while)
function nextCell(c, held, angle = 0) {
  let a = angle
  while (held.length < 2 && a > -170) { a -= 2; hold(c, a * DEG) }
  return a
}

test('Ligadura: Atirar held, the next cell\'s note is tied to the one before it (no attack); pressed again, it attacks', () => {
  assert.equal(DEFAULT_ITEMS.trumpet.legato, true)
  assert.equal(DEFAULT_ITEMS.horn.legato, true)
  assert.equal(DEFAULT_ITEMS.flute.legato, false)
  const { c, held } = trumpet()
  press(c)
  assert.equal(held[0].legato, false, 'the first note attacks')
  for (let k = 0; k < 5; k++) hold(c)
  const a = nextCell(c, held)
  assert.equal(held.length, 2)
  assert.equal(held[1].legato, true, 'tied: no attack')
  assert.equal(held[0].stopped, sn.LEGATO_FADE, 'the one before fades as long as the tied one comes in')
  assert.equal(notes(c).length, 2, 'each cell still its own note in the air')
  letGo(c, a * DEG)
  press(c, a * DEG)
  assert.equal(held.length, 3)
  assert.equal(held[2].legato, false, 'let go and pressed again: an attack')

  const off = trumpet({ legato: false })
  press(off.c)
  for (let k = 0; k < 5; k++) hold(off.c)
  nextCell(off.c, off.held)
  assert.equal(off.held[1].legato, false, 'without the Ligadura every note attacks')
  assert.equal(off.held[0].stopped, sn.SUSTAIN_RELEASE)
})

test('Fôlego: the cost of breath by dynamic (Forte 1×, Fortississimo 1.3×)', () => {
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`)
  assert.equal(sn.breathCost('f'), 1)
  near(sn.breathCost('fff'), 1.3)
  near(sn.breathCost('ppp'), 0.25)
  near(sn.breathCost('mf'), 0.85)
  assert.equal(sn.breathCost(null), 1)
  assert.equal(sn.breathSpend(24, 6, 'f', 1), 4)
  near(sn.breathSpend(24, 6, 'fff', 1), 5.2)
  assert.equal(sn.breathSpend(24, 0, 'fff', 1), 0, '0 = off')
  assert.equal(DEFAULT_ITEMS.trumpet.breath, 12)
  assert.equal(DEFAULT_ITEMS.horn.breath, 14)
  assert.equal(DEFAULT_ITEMS.flute.breath, 0)
  assert.ok(sn.breathOn(DEFAULT_ITEMS.trumpet))
  assert.ok(!sn.breathOn({ ...DEFAULT_ITEMS.trumpet, sustain: false }), 'only on a sustained note')
})

test('Fôlego: the note held spends the magazine as seconds of breath; starting one costs nothing more', () => {
  const { mag, breath } = DEFAULT_ITEMS.trumpet
  const { c } = trumpet({ refillTime: 0 })
  press(c)
  assert.equal(c.held.ammo, mag, 'the attack spends no note')
  wait(c, 1.5)
  // every stance is Forte: its breath spends the magazine at mag / breath a second
  const spent = mag - c.held.ammo
  assert.ok(Math.abs(spent - mag / breath * 1.5) < mag / breath * 0.1, `spent ${spent}`)
  const loud = trumpet({ refillTime: 0, stances: { ...DEFAULT_ITEMS.trumpet.stances, idle: { ...DEFAULT_ITEMS.trumpet.stances.idle, dyn: 'fff' } } })
  press(loud.c); wait(loud.c, 1.5)
  assert.ok(Math.abs((mag - loud.c.held.ammo) - 1.3 * spent) < mag * 0.02, 'Fortississimo spends 30% faster')
})

test('Fôlego: out of breath the note dies and she breathes in; Atirar has to be pressed again', () => {
  const { c, held } = trumpet({ refillTime: 0, breath: 1 })
  press(c)
  c.sounds.length = 0
  wait(c, 1.2)
  assert.ok(held[0].stopped > 0, 'the note died')
  assert.equal(notes(c)[0].hold.on, false, 'and flew off')
  assert.ok(c.reloading > 0, 'she is breathing in')
  assert.ok(c.sounds.some(s => s.kind === 'breath'), 'with the sound of breathing in')
  wait(c, 1)
  assert.equal(held.length, 1, 'holding on starts no note')
  assert.equal(c.held.ammo, DEFAULT_ITEMS.trumpet.mag, 'breath back')
  letGo(c); press(c)
  assert.equal(held.length, 2, 'a new press blows again')
  assert.equal(held[1].legato, false)
})

test('Fôlego off (0): the magazine counts notes, one per note started', () => {
  const { c } = trumpet({ refillTime: 0, breath: 0 })
  press(c)
  wait(c, 1)
  assert.equal(c.held.ammo, DEFAULT_ITEMS.trumpet.mag - 1)
})

test('bendVelocity: bending up curves upward on both sides, down curves downward, keeping speed and capping angle', () => {
  const same = sn.bendVelocity(150, 0, 0)
  assert.deepEqual(same, { vx: 150, vy: 0 })
  // shooting right: +bend curves up (vy < 0), -bend curves down (vy > 0)
  const rUp = sn.bendVelocity(150, 0, 2)
  assert.ok(rUp.vy < -50 && Math.abs(Math.hypot(rUp.vx, rUp.vy) - 150) < 1e-6)
  const rDown = sn.bendVelocity(150, 0, -2)
  assert.ok(rDown.vy > 50 && Math.abs(Math.hypot(rDown.vx, rDown.vy) - 150) < 1e-6)
  // shooting left: +bend still curves up (vy < 0), -bend curves down (vy > 0)
  const lUp = sn.bendVelocity(-150, 0, 2)
  assert.ok(lUp.vy < -50 && lUp.vx < 0 && Math.abs(Math.hypot(lUp.vx, lUp.vy) - 150) < 1e-6)
  const lDown = sn.bendVelocity(-150, 0, -2)
  assert.ok(lDown.vy > 50 && lDown.vx < 0 && Math.abs(Math.hypot(lDown.vx, lDown.vy) - 150) < 1e-6)
  // extreme bend is capped at BEND_MAX_DEG
  const cap = sn.bendVelocity(150, 0, 10)
  const deg = Math.abs(Math.atan2(cap.vy, cap.vx) * 180 / Math.PI)
  assert.ok(Math.abs(deg - sn.BEND_MAX_DEG) < 1e-6)
})

test('bend steers the held note projectile inside the same cell, then moves to the new note on cell change', () => {
  const { c, held } = trumpet({ spreadBase: 0 })
  c.setAimReach(0.5, 'point')
  press(c, 0)
  const [first] = notes(c)
  const vy0 = first.vy
  // bend pitch up inside the same cell -> projectile curves upward
  c.setAimReach(1, 'point')
  hold(c, 0)
  assert.ok(first.vy < vy0 - 20, `bending up curves trajectory up (vy ${first.vy} vs ${vy0})`)
  // bend pitch down inside the same cell -> projectile curves downward
  c.setAimReach(0, 'point')
  hold(c, 0)
  assert.ok(first.vy > vy0 + 20, `bending down curves trajectory down (vy ${first.vy} vs ${vy0})`)
  const dirBeforeSwitch = Math.atan2(first.vy, first.vx)

  // enter another cell while bent down: first note is released keeping its bent direction, and a second note starts
  let ang = 0
  while (held.length < 2 && ang > -1.4) { ang -= 0.08; hold(c, ang) }
  assert.equal(held.length, 2, 'entered a new cell')
  assert.equal(first.hold.on, false, 'first note was released')
  const releasedDir = Math.atan2(first.vy, first.vx)
  assert.ok(Math.abs(releasedDir - dirBeforeSwitch) < 0.05, 'first note kept its bent trajectory on release')

  const second = notes(c).find(b => b !== first)
  assert.ok(second?.hold?.on, 'second note is held')
  const secondVy0 = second.vy
  // bending now steers ONLY the second note, leaving the first note's velocity untouched
  const firstVx = first.vx, firstVy = first.vy
  c.setAimReach(1, 'point')
  hold(c, ang)
  assert.equal(first.vx, firstVx)
  assert.equal(first.vy, firstVy)
  assert.ok(second.vy < secondVy0 - 20, `bend now curves the new note (vy ${second.vy} vs ${secondVy0})`)
})

test('Flauta bends by a tone in one cell, then releases the shot and attacks a new pitch', () => {
  const { c, held } = wind('flute')
  press(c)
  c.setAimReach(1, 'point'); hold(c)
  assert.equal(held[0].pitches.at(-1), held[0].midi + 2)
  assert.equal(held.length, 1)
  hold(c, -Math.PI / 3)
  assert.equal(held.length, 2)
  assert.notEqual(held[1].midi, held[0].midi)
  assert.ok(held[0].stopped > 0)
  assert.deepEqual(notes(c).map(b => b.hold.on), [false, true])
})

test('Fôlego: breathing in waits a moment, fills fast and slows down at the end', () => {
  const { breathFill, BREATH_FILL_DELAY } = sn
  assert.equal(breathFill(0), 0)
  assert.equal(breathFill(BREATH_FILL_DELAY), 0, 'nothing comes in at first')
  assert.equal(breathFill(1), 1)
  const at = k => breathFill(BREATH_FILL_DELAY + (1 - BREATH_FILL_DELAY) * k)
  assert.ok(at(0.5) > 0.75, 'most of it in the first half of the air')
  assert.ok(at(0.1) - at(0) > at(1) - at(0.9), 'faster at the start than at the end')
  for (let p = 0; p < 1; p += 0.05) assert.ok(breathFill(p + 0.05) >= breathFill(p), 'never going back')

  const { c } = trumpet({ refillTime: 0, breath: 1, reloadTime: 1 })
  press(c); wait(c, 1.05)
  assert.ok(c.reloading > 0 && c.reloading < 0.05, 'the reload shows as started, hardly filled')
  wait(c, 0.5)
  assert.ok(c.reloading > 0.7, 'more than linear half way through')
})

test('Fôlego: the recorded breaths in are all there, a different one each time', () => {
  const fs = require('node:fs'), path = require('node:path')
  const { BREATH_TAKES, pickBreath } = loadTs('lib/pigchicken/sfx.ts')
  for (let i = 1; i <= BREATH_TAKES; i++) for (const ext of ['ogg', 'm4a']) {
    assert.ok(fs.existsSync(path.join(__dirname, '..', 'public', 'samples', 'chicken-breath-v1', `breath-${i}.${ext}`)), `breath-${i}.${ext}`)
  }
  assert.equal(pickBreath([0, 1, 2], 1, () => 0.6), 2, 'never the last one again')
  assert.equal(pickBreath([3], 3, () => 0.5), 3, 'unless it is the only one')
  assert.equal(pickBreath([], -1), -1)
})

// ---------- Início suave ----------
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≈ ${b}`)

test('the start: softest at the near end of the cell, at full strength at its far end', () => {
  assert.equal(sn.startForce(0), 0)
  assert.equal(sn.startForce(1), 1)
  near(sn.startForce(0.6, 0.5, 0.7), 0.5)
  near(sn.softFade(0, 0.6), 0.6); near(sn.softFade(0.5, 0.6), 0.3); assert.equal(sn.softFade(1, 0.6), 0)
  near(sn.beamRise(0, 0.8), 0.8); near(sn.beamRise(1, 0.8), 0.2); assert.equal(sn.beamRise(0, 0), 0)
  const [lo, hi] = sn.cellReach(r => (r < 0.4 ? 'a' : r < 0.7 ? 'b' : 'c'), 0.5)
  assert.ok(lo >= 0.4 && lo < 0.42 && hi > 0.68 && hi < 0.71, `${lo} … ${hi}`)
})

test('Início suave: on in every instrument, for the held notes and the Slide', () => {
  for (const [id, d] of Object.entries(DEFAULT_ITEMS)) if (d.instrument) assert.equal(d.softStart, true, id)
  assert.ok(sn.continuousOn(DEFAULT_ITEMS.violin) && sn.continuousOn(DEFAULT_ITEMS.trumpet))
  assert.equal(sn.continuousOn({ instrument: true, sustain: true, arp: 'up' }), false)
})

test('a held note fades in by where the aim starts it; tied notes, keys and the option off do not', () => {
  const fadeAt = (reach, kind = 'point', patch = {}) => { const { c, held } = trumpet({ softTime: 1, ...patch }); c.setAimReach(reach, kind); press(c); return held[0].fade }
  near(fadeAt(0), 1); near(fadeAt(0.5), 0.5); near(fadeAt(1), 0)
  assert.equal(fadeAt(1, 'none'), 0, 'keys have no distance')
  assert.equal(fadeAt(0, 'point', { softStart: false }), undefined)
  const { c, held } = trumpet({ softTime: 1 })
  c.setAimReach(0.2, 'point'); press(c); hold(c, 80 * DEG)
  assert.equal(held.length, 2)
  assert.equal(held[1].legato, true); assert.equal(held[1].fade, undefined, 'tied: no start of its own')
  // near and far are the cell's own: on a chart, the outer ring starts soft again just past the inner one
  const ring = reach => fadeAt(reach, 'point', { scales: ['fifths'] })
  assert.ok(ring(0.02) > 0.9 && ring(0.57) < 0.1 && ring(0.62) > 0.85 && ring(1) === 0, [0.02, 0.57, 0.62, 1].map(ring).join(' '))
})

test('the Slide\'s beam leaves her gradually, slower the softer the start, and only acts once it arrives', () => {
  const play = (reach, patch = {}) => { const w = wind('violin', { beamTime: 0.8, softTime: 0.8, aimAssist: 0, ...patch }); w.c.setAimReach(reach, 'point'); return w }
  const len = c => Math.hypot(c.beam.x2 - c.beam.x1, c.beam.y2 - c.beam.y1)
  const soft = play(0); press(soft.c)
  near(soft.held[0].fade, 0.8)
  const first = len(soft.c); wait(soft.c, 0.4); const half = len(soft.c); wait(soft.c, 0.5); const full = len(soft.c)
  assert.ok(first < full * 0.05 && half > full * 0.2 && half < full * 0.35, `${first} ${half} ${full}`)
  const hard = play(1); press(hard.c); wait(hard.c, 0.2)
  near(len(hard.c), full, 7)
  assert.equal(hard.held[0].fade, 0)
  // the aim moving afterwards does not send it back; a new press starts it again
  soft.c.setAimReach(0.1, 'point'); hold(soft.c); near(len(soft.c), full, 7)
  letGo(soft.c); press(soft.c); assert.ok(len(soft.c) < full * 0.05)
  const now = play(0, { beamTime: 0 }); press(now.c); near(len(now.c), full, 7)
})
