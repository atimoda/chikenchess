const test = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')

const D = loadTs('lib/pigchicken/depth-look.ts')
const L = loadTs('lib/pigchicken/layout.ts')
const { normalizeSky, skyLook, SKY_DEFAULT } = loadTs('lib/pigchicken/sky.ts')
const { editorHitOrder } = loadTs('lib/pigchicken/editor-elements.ts')
const { defaultPoleLamp } = loadTs('lib/pigchicken/street-lamp.ts')

const el = (kind, id, more = {}) => L.normalizeElement({ ...L.createElement(kind, 500, 500), id, layer: 'back', ...more })
const ids = els => els.map(e => e.id)

test('the deeper the scenery, the less contrast and light it has, and it never turns see-through', () => {
  const fade = skyLook({ ...SKY_DEFAULT }).depth
  assert.deepEqual(D.depthLook(0, fade), { contrast: 1, brightness: 1 })
  const at = (c, d) => { const { contrast, brightness } = D.depthLook(d, fade); return Math.max(0, Math.min(1, ((c - .5) * contrast + .5) * brightness)) }
  let span = 1, white = 1
  for (const d of [.1, .22, .4, .6, .8, .95]) {
    assert.ok(at(1, d) - at(0, d) < span, `contrast at ${d}`); assert.ok(at(1, d) < white, `light at ${d}`)
    span = at(1, d) - at(0, d); white = at(1, d)
  }
  assert.ok(at(1, .22) - at(0, .22) < .85, 'a row right behind the street already gives way to it')
  assert.ok(span > .15, 'the farthest still reads as something')
  // nothing taken: as if it stood on the ground
  const { contrast, brightness } = D.depthLook(.8, { contrast: 1, light: 1, grey: .4 })
  assert.ok(Math.abs(contrast - 1) < 1e-9 && Math.abs(brightness - 1) < 1e-9)
  assert.equal(D.depthFilter(0), undefined)
  assert.doesNotMatch(D.depthFilter(.5), /opacity/)
})

test('Contraste ao longe and Luz ao longe are part of the sky and an old Pátio gets the usual ones', () => {
  const old = normalizeSky({ hour: 12 })
  assert.equal(old.depthContrast, SKY_DEFAULT.depthContrast); assert.equal(old.depthLight, SKY_DEFAULT.depthLight)
  const own = normalizeSky({ depthContrast: 130, depthLight: -4 })
  assert.equal(own.depthContrast, 100); assert.equal(own.depthLight, 0)
  assert.deepEqual([skyLook(own).depth.contrast, skyLook(own).depth.light], [1, 0])
  assert.equal(skyLook(undefined).depth.contrast, SKY_DEFAULT.depthContrast / 100, 'the classic sky too')
  assert.equal(D.depthVars(skyLook(own).depth)['--patio-depth-light'], '1.000')
})

test('in a layer the deeper is drawn behind the nearer, whatever the order they were placed in', () => {
  const near = el('house', 'near'), far = el('house', 'far', { depth: .6 }), mid = el('house', 'mid', { depth: .3 }), mid2 = el('house', 'mid2', { depth: .3 })
  assert.deepEqual(ids(D.byDepth([near, mid, far, mid2])), ['far', 'mid', 'mid2', 'near'])
  const flat = [near, el('house', 'other')]
  assert.equal(D.byDepth(flat), flat)
  assert.deepEqual(D.depthRuns([near, mid, far, mid2]).map(r => [r.depth, ids(r.elements)]), [[.6, ['far']], [.3, ['mid', 'mid2']], [0, ['near']]])
  // the editor takes what is in front first
  assert.deepEqual(ids(editorHitOrder([near, mid, far, mid2])), ['far', 'mid', 'mid2', 'near'])
})

test('a layer is one light filter unless something with its own light stands deep in it', () => {
  const house = el('house', 'house'), deep = el('house', 'deep', { depth: .5 }), pole = el('pole', 'pole'), lamp = el('streetlamp', 'lamp')
  const passes = els => D.layerPasses(els, 'back').map(p => [p.what, ...ids(p.elements)])
  assert.deepEqual(passes([pole, house, lamp, deep]), [['scenery', 'deep', 'house', 'lamp'], ['power', 'pole'], ['light', 'lamp']])
  const farPole = el('pole', 'farPole', { depth: .7 }), farLamp = el('streetlamp', 'farLamp', { depth: .6 })
  assert.deepEqual(passes([house, farPole, farLamp, deep]), [['power', 'farPole'], ['scenery', 'farLamp'], ['light', 'farLamp'], ['scenery', 'deep', 'house']])
  // the Luminária of a Poste shines too; what is not scenery is not here
  const litPole = el('pole', 'litPole', { params: { power: { ...pole.params.power, lamp: defaultPoleLamp() } } })
  assert.deepEqual(passes([litPole, el('rack', 'rack')]), [['power', 'litPole'], ['light', 'litPole']])
  assert.deepEqual(D.layerPasses([house], 'front'), [])
})
