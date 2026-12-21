const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const nav = loadTs('lib/ui-pad-nav.ts')

const box = (x, y, w = 40, h = 20) => ({ x, y, w, h })

test('spatial pick: the control in the same row wins over a nearer one off to the side', () => {
  const from = box(0, 0)
  const list = [box(120, 0), box(60, 80), box(-100, 0)]
  assert.equal(nav.spatialPick(from, list, 'right'), 0)
  assert.equal(nav.spatialPick(from, list, 'left'), 2)
  assert.equal(nav.spatialPick(from, list, 'down'), 1)
  assert.equal(nav.spatialPick(from, list, 'up'), -1)
})

test('spatial pick: square by square on a board grid', () => {
  const squares = []
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) squares.push(box(c * 50, r * 50, 50, 50))
  const at = (c, r) => r * 8 + c
  const from = squares[at(4, 7)]
  const rest = squares.filter(s => s !== from)
  const pick = dir => squares.indexOf(rest[nav.spatialPick(from, rest, dir)])
  assert.equal(pick('up'), at(4, 6))
  assert.equal(pick('left'), at(3, 7))
  assert.equal(pick('right'), at(5, 7))
  assert.equal(nav.spatialPick(from, rest, 'down'), -1)
})

test('reading order starts at the top left', () => {
  assert.equal(nav.readingFirst([box(100, 50), box(200, 0), box(10, 3)]), 2)
  assert.equal(nav.readingFirst([]), -1)
})

test('hold to repeat: press, then the first repeat after 0.35 s, then every 0.08 s', () => {
  const r = nav.repeater()
  assert.equal(nav.repeatStep(r, true, 0), 'press')
  assert.equal(nav.repeatStep(r, true, 0.2), null)
  assert.equal(nav.repeatStep(r, true, 0.35), 'repeat')
  assert.equal(nav.repeatStep(r, true, 0.4), null)
  assert.equal(nav.repeatStep(r, true, 0.43), 'repeat')
  // a stalled frame gives one repeat, not a burst
  assert.equal(nav.repeatStep(r, true, 2), 'repeat')
  assert.equal(nav.repeatStep(r, true, 2.01), null)
  assert.equal(nav.repeatStep(r, false, 2.1), null)
  assert.equal(nav.repeatStep(r, true, 2.2), 'press')
  // a button that does not repeat only presses
  const once = nav.repeater()
  assert.equal(nav.repeatStep(once, true, 0, false), 'press')
  assert.equal(nav.repeatStep(once, true, 1, false), null)
})

test('Select: a short clean tap toggles, a hold or one spoiled by the right stick does not', () => {
  const s = nav.selectTap()
  assert.equal(nav.selectTapStep(s, true, false, 0), false)
  assert.equal(nav.selectTapStep(s, false, false, 0.2), true)
  nav.selectTapStep(s, true, false, 1)
  assert.equal(nav.selectTapStep(s, false, false, 1 + nav.SELECT_TAP_MAX + 0.1), false)
  nav.selectTapStep(s, true, false, 3)
  nav.selectTapStep(s, true, true, 3.1)
  assert.equal(nav.selectTapStep(s, false, false, 3.2), false)
  assert.equal(nav.selectTapStep(s, false, false, 3.3), false)
})

test('the left stick is a direction past 0.5 and lets go under 0.35', () => {
  assert.equal(nav.stickDir(0.4, 0, null), null)
  assert.equal(nav.stickDir(0.6, 0.1, null), 'right')
  assert.equal(nav.stickDir(0.4, 0, 'right'), 'right')
  assert.equal(nav.stickDir(0.3, 0, 'right'), null)
  assert.equal(nav.stickDir(0, -0.9, null), 'up')
  assert.equal(nav.stickVector(0.1, 0.1), null)
  assert.equal(nav.stickVector(1, 0).mag, 1)
})

test('cycle goes round and bigStep is a tenth of the range in whole steps', () => {
  assert.equal(nav.cycle(0, 3, -1), 2)
  assert.equal(nav.cycle(2, 3, 1), 0)
  assert.equal(nav.cycle(-1, 3, 1), 0)
  assert.equal(nav.cycle(-1, 3, -1), 2)
  assert.equal(nav.bigStep(0, 100, 1), 10)
  assert.equal(nav.bigStep(0, 1, 0.01), 0.1)
  assert.equal(nav.bigStep(0, 4, 1), 1)
})

test('a gamepad in Interface is hidden from the game, and what it held stays hidden until let go', () => {
  const pad = (pressed = []) => ({ id: 'p', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, (_, k) => ({ pressed: pressed.includes(k), touched: false, value: pressed.includes(k) ? 1 : 0 })) })
  nav.setPadCaptured([0])
  assert.equal(nav.isPadCaptured(0), true)
  assert.equal(nav.padForGame(pad([1])), null)
  // back to Jogo with B still down: B reads as up until released
  nav.setPadCaptured([], [pad([1])])
  assert.equal(nav.isPadCaptured(0), false)
  assert.equal(nav.padForGame(pad([1, 0])).buttons[1].pressed, false)
  assert.equal(nav.padForGame(pad([1, 0])).buttons[0].pressed, true)
  const free = pad([])
  assert.equal(nav.padForGame(free), free)
  assert.equal(nav.padForGame(pad([1])).buttons[1].pressed, true)
})

test('the screen with a player chicken is the last one registered', () => {
  assert.equal(nav.padGame(), null)
  const a = { pads: () => null }, b = { pads: () => [1] }
  const offA = nav.registerPadGame(a), offB = nav.registerPadGame(b)
  assert.equal(nav.padGame(), b)
  offB()
  assert.equal(nav.padGame(), a)
  offA()
  assert.equal(nav.padGame(), null)
})
