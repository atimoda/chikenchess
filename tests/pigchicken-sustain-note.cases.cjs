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
const speedOf = b => Math.hypot(b.vx, b.vy)

// the Trompete in hand (patch: its numbers), the sounds it holds and the notes it plays
function trumpet(patch = {}) {
  const c = createCombat(), held = [], played = []
  c.setItems({ ...DEFAULT_ITEMS, trumpet: { ...DEFAULT_ITEMS.trumpet, quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, spreadMove: 0, spreadAir: 0, aimAssist: 0, tremolo: 0, ...patch } })
  c.give('trumpet')
  c.setMusicOut({
    note: (voice, midi, at, len, vel) => { played.push({ voice, midi, vel }) },
    hold: (voice, midi, vib, vel) => {
      const h = { voice, midi, vel, pitches: [], stopped: null, volumes: [] }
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
  for (const id of ['flute', 'sax', 'guitar', 'violin', 'keys', 'harp', 'hangdrum']) assert.equal(DEFAULT_ITEMS[id].sustain, false, id)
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
