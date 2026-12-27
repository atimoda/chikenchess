const test = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const G = loadTs('lib/pigchicken/grow-notes.ts')

const DT = 1 / 60
function kid(bar = 0, notes = 4) {
  const g = G.createGrowNotes(), w = { g, bar, notes, taken: 0, x: 1000, y: 900 }
  w.step = (secs, act) => { for (let t = 0; t < secs; t += DT) {
    g.step(DT, { on: w.bar < 1, missing: Math.round((1 - w.bar) * notes), x: w.x, y: w.y, scale: 1, l: 0, r: 2000, color: () => '#ffffff', take: () => { w.taken++; w.bar = Math.min(1, w.bar + 1 / notes) } })
    act?.()
  } }
  return w
}

test('what is left of the bar flies out of the Filhote, and touching a note takes it back', () => {
  const w = kid(); w.step(G.GROW_OUT + 0.5)
  assert.equal(w.g.notes.length, 4); assert.equal(w.taken, 0)
  assert.ok(w.g.notes.every(n => Math.abs(n.x - w.x) > 120), 'out of its reach')
  assert.ok(w.g.notes.some(n => n.x < w.x) && w.g.notes.some(n => n.x > w.x))
  const n = w.g.notes[0]; w.x = n.x; w.step(0.1)
  assert.equal(w.taken, 1); assert.equal(w.g.notes.length, 3)
})

test('left alone they come to it by themselves, and with the last one there is none left', () => {
  const w = kid(); w.step(G.GROW_WAIT - 0.5); assert.equal(w.taken, 0)
  w.step(8); assert.equal(w.taken, 4); assert.equal(w.bar, 1); assert.equal(w.g.notes.length, 0)
})

test('a bar already half full wants half of them, one filled in another way loses its note, and none goes off the map', () => {
  const w = kid(0.5); w.x = 40; w.step(1)
  assert.equal(w.g.notes.length, 2); assert.ok(w.g.notes.every(n => n.x > 0))
  w.bar = 0.75; w.step(0.1); assert.equal(w.g.notes.length, 1)
  w.bar = 1; w.step(0.1); assert.equal(w.g.notes.length, 0); assert.equal(w.taken, 0)
})
