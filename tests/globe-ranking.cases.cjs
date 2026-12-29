/* global window */
// The globe's ranking board (lib/chicken/ranking-place.ts) and the header's speaker (lib/pigchicken/mixer.ts).
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')

const store = new Map()
globalThis.window = globalThis.window ?? new EventTarget()
window.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
globalThis.localStorage = window.localStorage

const P = loadTs('lib/chicken/ranking-place.ts')
const mixer = loadTs('lib/pigchicken/mixer.ts')
const PORTAL = { d: 177, right: 58, bottom: 24 }
const whole = (w, h, s) => s.left >= 0 && s.bottom >= 0 && s.left + P.BOARD_W * s.k <= w + 0.01 && s.bottom + P.BOARD_H * s.k <= h + 0.01

test('the board starts centred over the portal and leaves when it does not fit there', () => {
  const s = P.homeSpot(1440, 860, PORTAL)
  assert.equal(s.k, 1)
  assert.equal(s.left + P.BOARD_W / 2, 1440 - PORTAL.right - PORTAL.d / 2)
  assert.equal(P.homeSpot(1440, 420, PORTAL), null)
})

test('a dragged board follows the pointer, is kept, and is whole on any screen', () => {
  const place = P.placeAt(1440, 860, 300, 400), s = P.placedSpot(1440, 860, place)
  assert.ok(Math.abs(s.left - 300) < 0.01 && Math.abs(s.bottom - 400) < 0.01)
  assert.equal(P.loadBoardPlace(), null)
  P.saveBoardPlace(place)
  assert.deepEqual(P.loadBoardPlace(), place)
  for (const [l, b] of [[-900, -900], [9000, 9000], [300, 400]]) for (const [w, h] of [[1440, 860], [390, 844], [844, 390], [320, 480]])
    assert.ok(whole(w, h, P.placedSpot(w, h, P.placeAt(1440, 860, l, b))), `${l},${b} at ${w}x${h}`)
  store.set('chickenchess:globe-ranking-place', '{"x":"a"}')
  assert.equal(P.loadBoardPlace(), null)
})

test('the globe speaker brings the sound back, muted or with the master volume at zero', () => {
  mixer.setMix({ master: 0.6 })
  mixer.toggleSilence()
  assert.equal(mixer.isMuted(), true)
  mixer.toggleSilence()
  assert.equal(mixer.isSilent(), false)
  assert.equal(mixer.getMix().master, 0.6)
  mixer.setMix({ master: 0 }); mixer.setMuted(true)
  mixer.toggleSilence()
  assert.equal(mixer.isSilent(), false)
  assert.ok(mixer.mixGain('ambience') > 0)
  mixer.setMix(mixer.DEFAULT_MIX)
})
