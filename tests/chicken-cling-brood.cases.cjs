const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { clingAnim, clingSpeedLimit } = loadTs('lib/chicken/cling-brood.ts')
const { CHICKEN_PARAMS } = loadTs('lib/chicken/params.ts')
const { CHICKEN_PARAM_META } = loadTs('lib/chicken/param-meta.ts')
const { speciesParams } = loadTs('lib/chicken/species.ts')

test('brooding and inverted crouching on a grab limit movement speed appropriately', () => {
  assert.equal(clingSpeedLimit(500, 0.4, false, false), 500)
  assert.equal(clingSpeedLimit(500, 0.4, false, true), 750)
  assert.equal(clingSpeedLimit(500, 0.4, true, false), 200)
  assert.equal(clingSpeedLimit(500, 0.4, true, true), 200)
  // a brooding walk of 0 keeps her still, as on the ground
  assert.equal(clingSpeedLimit(500, 0, true, true), 0)
  assert.equal(clingSpeedLimit(500, -1, true, false), 0)
  // inverted crouch under a ceiling uses crouchSpeed and crouchRunSpeed
  assert.equal(clingSpeedLimit(500, 0.4, false, false, true, 0.35, 1.6), 175)
  assert.equal(clingSpeedLimit(500, 0.4, false, true, true, 0.35, 1.6), 280)
})

test('Brood wins over every other pose, and inverted crouch (Up while hanging) stays crouched even when walking', () => {
  // a wall
  assert.equal(clingAnim(false, 0, 500, false, false, false), 'cling')
  assert.equal(clingAnim(false, 300, 500, true, false, false), 'cling')
  assert.equal(clingAnim(false, 0, 500, false, false, true), 'brood')
  assert.equal(clingAnim(false, 200, 500, false, true, true), 'brood')
  // hanging: Up crouches both still and moving; without Up she walks/runs/looks/idles
  assert.equal(clingAnim(true, 0, 500, false, false, false), 'idle')
  assert.equal(clingAnim(true, 0, 500, true, false, false), 'crouch')
  assert.equal(clingAnim(true, 200, 500, true, false, false), 'crouch')
  assert.equal(clingAnim(true, 0, 500, false, true, false), 'lookUp')
  assert.equal(clingAnim(true, 300, 500, false, false, false), 'walk')
  assert.equal(clingAnim(true, 700, 500, false, false, false), 'run')
  assert.equal(clingAnim(true, 450, 500, true, false, false, true), 'slide')
  assert.equal(clingAnim(true, 0, 500, true, true, true), 'brood')
  assert.equal(clingAnim(true, 200, 500, false, false, true), 'brood')
  assert.equal(clingAnim(true, 450, 500, true, false, true, true), 'brood')
})

test('the wing beats of the shocking jump\'s charge in the air: 4/s for the chicken, 8/s for the chick, 0 to 15', () => {
  assert.equal(CHICKEN_PARAMS.shockingAirFlapRate, 4)
  assert.equal(speciesParams('chick', CHICKEN_PARAMS).shockingAirFlapRate, 8)
  assert.equal(speciesParams('chicken', CHICKEN_PARAMS).shockingAirFlapRate, 4)
  const meta = CHICKEN_PARAM_META.find(m => m.key === 'shockingAirFlapRate')
  assert.equal(meta.group, 'Combinações'); assert.equal(meta.min, 0); assert.equal(meta.max, 15); assert.equal(meta.unit, '/s')
  // off stays off, and the chick never beats past the setting's top
  assert.equal(speciesParams('chick', { ...CHICKEN_PARAMS, shockingAirFlapRate: 0 }).shockingAirFlapRate, 0)
  assert.equal(speciesParams('chick', { ...CHICKEN_PARAMS, shockingAirFlapRate: 12 }).shockingAirFlapRate, 15)
})
