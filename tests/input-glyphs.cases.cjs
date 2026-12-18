const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const G = loadTs('lib/input-glyphs.ts')
const controls = loadTs('lib/chicken/controls.ts')
const cp = s => s.codePointAt(0)

test('a bind has its drawing: keys by code or by what the layout prints, gamepad buttons by the make', () => {
  assert.equal(cp(G.bindGlyph('Key:KeyA')), 0xff21)
  assert.equal(cp(G.bindGlyph('Key:Digit7')), 0xff17)
  assert.equal(cp(G.bindGlyph('Key:Space')), 0x243a)
  assert.equal(cp(G.bindGlyph('Key:ShiftLeft')), 0x244f)
  assert.equal(cp(G.bindGlyph('Key:ShiftRight')), 0x2450)
  assert.equal(cp(G.bindGlyph('Key:F12')), 0x246b)
  assert.equal(cp(G.bindGlyph('Key:Numpad1')), 0x2474)
  assert.equal(cp(G.bindGlyph('Key:ArrowUp')), 0x23f6)
  // a punctuation key: the US mark, or the one this keyboard prints there (ABNT2: ç where the US has ;)
  assert.equal(cp(G.bindGlyph('Key:Semicolon')), 0xff1b)
  assert.equal(cp(G.bindGlyph('Key:Semicolon', 'xbox', 'ç')), 0xff43)
  assert.equal(cp(G.bindGlyph('Key:BracketRight')), 0xff3d)
  // the same button, each make's own drawing; the sticks and the directional pad are the same for both
  assert.equal(cp(G.bindGlyph('Pad:b0', 'xbox')), 0x21d3)
  assert.equal(cp(G.bindGlyph('Pad:b0', 'playstation')), 0x21e3)
  assert.equal(cp(G.bindGlyph('Pad:b6', 'xbox')), 0x2196)
  assert.equal(cp(G.bindGlyph('Pad:b6', 'playstation')), 0x21b2)
  assert.equal(G.bindGlyph('Pad:b12', 'xbox'), G.bindGlyph('Pad:b12', 'playstation'))
  assert.equal(cp(G.bindGlyph('Pad:a1+')), 0x21c2)
  assert.equal(cp(G.bindGlyph('Pad:a2-')), 0x21bd)
  // every standard button and stick direction has one, in both makes, and no two of a make share it
  for (const style of ['xbox', 'playstation']) {
    const all = [...Array.from({ length: 17 }, (_, i) => `Pad:b${i}`), ...[0, 1, 2, 3].flatMap(i => [`Pad:a${i}-`, `Pad:a${i}+`])].map(t => G.bindGlyph(t, style))
    assert.ok(all.every(Boolean), style)
    assert.equal(new Set(all).size, all.length, style)
  }
  // nothing to draw: its name is shown
  for (const token of [null, 'Pad:b40', 'Pad:a9+', 'Key:IntlRo', 'Move:left']) assert.equal(G.bindGlyph(token), null, String(token))
})

test('the binds of the game all have a drawing, and the panel asks for it by the connected gamepad', () => {
  const c = controls.defaultChickenControls()
  for (const type of ['keys', 'keys2', 'pad']) for (const [action, slots] of Object.entries(c[type])) for (const token of slots) {
    if (token) assert.ok(controls.chickenBindGlyph(token, 'xbox'), `${type} ${action} ${token}`)
  }
  assert.equal(controls.chickenBindGlyph(null), null)
  assert.notEqual(controls.chickenBindGlyph('Pad:b1', 'xbox'), controls.chickenBindGlyph('Pad:b1', 'playstation'))
  assert.equal(cp(controls.chickenBindGlyph('Key:Backquote')), 0xff40)
})

test('the marks of a text become glyphs and whatever is not a known name stays as written', () => {
  assert.deepEqual(G.glyphParts('sem marcas'), ['sem marcas'])
  assert.deepEqual(G.glyphParts(''), [''])
  const parts = G.glyphParts('aperte [E] ou [pad:x] (ver [nada] e [])')
  assert.deepEqual(parts.map(p => typeof p === 'string' ? p : p.mark), ['aperte ', 'E', ' ou ', 'pad:x', ' (ver [nada] e [])'])
  assert.equal(cp(parts[1].glyph), 0xff25)
  assert.equal(cp(parts[3].glyph), 0x21d0)
  // a gamepad mark is written with the Xbox name and drawn after the gamepad in use
  assert.equal(cp(G.glyphParts('[pad:A]', 'playstation')[0].glyph), 0x21e3)
  assert.equal(cp(G.markGlyph('pad:L2')), 0x2196)
  assert.equal(cp(G.markGlyph('pad:LS')), 0x21cb)
  assert.equal(cp(G.markGlyph('pad:LS↓')), 0x21c2)
  assert.equal(cp(G.markGlyph('PAD')), 0x243c)
  assert.equal(cp(G.markGlyph('espaço')), 0x243a)
  assert.equal(cp(G.markGlyph('Space')), 0x243a)
  assert.equal(cp(G.markGlyph('↓')), 0x23f7)
  assert.equal(cp(G.markGlyph('pad:↓')), 0x21a1)
  assert.equal(cp(G.markGlyph('mouse:L')), 0x27f5)
  assert.equal(cp(G.markGlyph('f5')), 0x2464)
  for (const none of ['pad:Q', 'mouse:Z', 'F13', 'AB', 'pad:']) assert.equal(G.markGlyph(none), null, none)
  // the palette of the board's editor only offers marks with a drawing, each one once
  const marks = G.MARK_PALETTE.flatMap(g => g.marks)
  for (const m of marks) assert.ok(G.markGlyph(m), m)
  assert.equal(new Set(marks.map(m => G.markGlyph(m))).size, marks.length)
  const pad = G.MARK_PALETTE.find(group => group.device === 'pad').marks
  for (const [stick, x, y] of [['LS', 0, 1], ['RS', 2, 3]]) {
    for (const [arrow, axis] of [['↑', `a${y}-`], ['↓', `a${y}+`], ['←', `a${x}-`], ['→', `a${x}+`]]) {
      const mark = `pad:${stick}${arrow}`
      assert.ok(pad.includes(mark), mark)
      for (const style of ['xbox', 'playstation']) {
        assert.deepEqual(G.glyphParts(`[${mark}]`, style), [{ mark, glyph: G.bindGlyph(`Pad:${axis}`, style) }])
      }
    }
  }
})
