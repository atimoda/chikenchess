const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const K = loadTs('lib/pigchicken/portal-look.ts')
const L = loadTs('lib/pigchicken/layout.ts')
const P = loadTs('lib/chicken/portal.ts')
const S = loadTs('components/pigchicken/draw/portal-shade.ts')

test('a portal that says nothing is an egg of lightning, and only what differs from that is kept', () => {
  assert.deepEqual(K.portalLook(undefined), { shape: 'egg', style: 'bolt', hue: 0, glow: 100 })
  assert.deepEqual(K.portalLook({ shape: 'square', style: 'none', hue: 'x', glow: NaN }), K.portalLook())
  assert.deepEqual(K.portalLook({ hue: 900, glow: 1 }), { shape: 'egg', style: 'bolt', hue: K.PORTAL_HUE_MAX, glow: K.PORTAL_GLOW.min })
  assert.equal(K.storedPortalLook({ shape: 'egg', glow: 100 }), undefined)
  assert.deepEqual(K.storedPortalLook({ shape: 'round', style: 'fire', hue: 0 }), { shape: 'round', style: 'fire' })
})

test('every kind of portal keeps its look in the layout, and the ones saved before have none', () => {
  for (const kind of ['portal', 'entry', 'spawn']) {
    const el = { ...L.createElement(kind, 500, 500), params: { ...L.createElement(kind, 500, 500).params, portalLook: { style: 'hole', shape: 'egg', hue: 40 } } }
    assert.deepEqual(L.normalizeElement(el).params.portalLook, { style: 'hole', hue: 40 }, kind)
    assert.equal('portalLook' in L.normalizeElement(L.createElement(kind, 500, 500)).params, false, kind)
    assert.equal(L.ELEMENT_DEFS[kind].editable, true, `${kind} has an Editar`)
  }
  const [a] = L.createPortalPair(500, 500)
  assert.equal(a.w, 150); assert.equal(a.h, 150)
})

test('an egg is reached over its whole height, and its lower half is the ring', () => {
  const ring = { x: 0, y: 0, r: 75 }, egg = { ...ring, top: K.EGG_TOP }
  assert.equal(P.portalReach(0, -75 * K.EGG_TOP, K.EGG_TOP), 75)
  assert.equal(P.portalReach(0, 75, K.EGG_TOP), 75)
  assert.ok(Math.abs(K.portalRise('egg', 150) - 45) < 1e-9); assert.equal(K.portalRise('round', 150), 0)
  // her middle flying near the tip: in the egg, over the ring
  const high = { x: 0, y: -95 + 80 * 0.55, scale: 0.55, state: 'fly' }
  assert.equal(P.touchesPortal(high, ring, false), false)
  assert.equal(P.touchesPortal(high, egg, false), true)
  // and she has only left the egg once all of her is out of it
  const above = { x: 0, y: -85 - 16 * 0.55, scale: 0.55, state: 'fly' }
  assert.equal(P.overlapsPortal(above, ring), false)
  assert.equal(P.overlapsPortal(above, egg), true)
})

test('every style paints inside its canvas, in both shapes, and stronger with more glow', () => {
  const sum = (style, top, glow, turn = 0) => {
    let all = 0
    for (let y = -2.05; y <= 1.45; y += 0.07) for (let x = -1.45; x <= 1.45; x += 0.07) {
      S.shade(style, x, y, top, 3, turn, glow)
      for (const v of [S.R, S.G, S.B]) assert.ok(v >= 0 && v <= S.A + 1e-9, `style ${style}`)
      assert.ok(S.A <= 1 + 1e-9)
      all += S.R + S.G + S.B
    }
    for (const [x, y] of [[1.44, 0], [-1.44, 0], [0, 1.44], [0, -top - 0.44]]) { S.shade(style, x, y, top, 3, turn, glow); assert.ok(S.A < 0.01, `style ${style} is cut at ${x}, ${y}`) }
    return all
  }
  for (const { id } of K.PORTAL_STYLES.slice(1)) for (const shape of K.PORTAL_SHAPES) {
    const n = S.shadeOf(id), top = K.portalTop(shape), rest = sum(n, top, 1)
    assert.ok(rest > 20, `${id} shows`)
    assert.ok(sum(n, top, 0.3) < rest && rest < sum(n, top, 2), `${id} follows its strength`)
  }
})

test('the WebGL shader is the one of the current code', async () => {
  const { isCurrent } = await import('../scripts/portal-shader.mjs')
  assert.ok(await isCurrent(), 'run node scripts/portal-shader.mjs')
})
