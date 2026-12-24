const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const P = loadTs('lib/pigchicken/palette.ts')
const PS = loadTs('lib/pigchicken/patio-settings.ts')

const hex = c => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
const usual = p => ({ ...p, contrast: 100, brightness: 0, split: 100, amount: 100 })
const near = (a, b, msg) => a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 0.02, `${msg}: ${a} / ${b}`))
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255)

test('palette: saved only when it names one, each value cleaned and limited', () => {
  assert.equal(P.normalizePalette(null), undefined)
  assert.equal(P.normalizePalette({ id: 'nope' }), undefined)
  const p = P.normalizePalette({ id: 'neon', dark: '#ABCDEF', warm: 'red', amount: 0, contrast: 999, brightness: 'x' })
  const base = P.paletteOf('neon').params
  assert.deepEqual(p, { ...base, dark: '#abcdef', amount: 5, contrast: 200 })
  assert.equal(new Set(P.PALETTES.map(x => x.params.id)).size, P.PALETTES.length)
  for (const x of P.PALETTES) assert.deepEqual(P.normalizePalette(x.params), x.params)
})

test('palette: black, white, a warm and a cool colour become its four inks', () => {
  for (const { params } of P.PALETTES) {
    const p = usual(params)
    assert.equal(hex(P.paletteColor(p, [0, 0, 0])), p.dark)
    assert.equal(hex(P.paletteColor(p, [1, 1, 1])), p.light)
    near(P.paletteColor(p, [1, 0.475, 0.18]), rgb(p.warm), `${p.id} warm`)
    near(P.paletteColor(p, [0.2, 0.55, 0.96]), rgb(p.cool), `${p.id} cool`)
  }
})

test('palette: amount mixes the scene back in, split 0 leaves only shadows and highlights', () => {
  const p = usual(P.PALETTES[0].params), c = [0.8, 0.3, 0.1]
  const full = P.paletteColor(p, c), half = P.paletteColor({ ...p, amount: 50 }, c)
  near(half, full.map((v, i) => (v + c[i]) / 2), 'half')
  const flat = { ...p, split: 0 }, grey = 0.3 * 0.8 + 0.59 * 0.3 + 0.11 * 0.1
  near(P.paletteColor(flat, c), P.paletteColor(flat, [grey, grey, grey]), 'split 0')
})

test('palette: kept with the Pátio and in the game defaults; Sem filtro keeps nothing', () => {
  const palette = P.PALETTES[0].params
  assert.deepEqual(PS.normalizePatioSettings({ palette }).palette, palette)
  assert.equal(PS.normalizePatioSettings({ screens: 3, palette: {} }).palette, undefined)
  assert.deepEqual(PS.patioSettingsDefaultsFile({ palette }, 3).palette, palette)
  assert.deepEqual(PS.patioSettingsOver({ palette }).palette, palette)
  assert.equal(PS.patioSettingsAtDefault({ palette }, 3).palette, PS.DEFAULT_PATIO_SETTINGS.palette)
})
