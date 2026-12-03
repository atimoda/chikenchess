const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { MOVING_SPEED, RUN_SPEED_SHARE, runCrouches, motionState } = loadTs('lib/chicken/motion-state.ts')

const still = { run: true, dir: 0, speed: 0, grounded: true, brooding: false, sliding: false }
const base = { grounded: true, air: null, brooding: false, crouchKey: false, sliding: false, crouching: false, run: false, up: false, speed: 0, walkSpeed: 200 }

test('Correr held standing still crouches her', () => {
  assert.equal(runCrouches(still), true)
  // without Correr she just stands
  assert.equal(runCrouches({ ...still, run: false }), false)
  // (what little she drifts standing does not count as moving)
  assert.equal(runCrouches({ ...still, speed: MOVING_SPEED }), true)
  assert.equal(runCrouches({ ...still, speed: -MOVING_SPEED }), true)
})

test('a direction gets her up into the run, whatever her speed still is', () => {
  assert.equal(runCrouches({ ...still, dir: 1 }), false)
  assert.equal(runCrouches({ ...still, dir: -1 }), false)
  // the first frame of the run, before she has moved at all
  assert.equal(runCrouches({ ...still, dir: 1, speed: 0 }), false)
})

test('still moving (braking from a run, pushed) she does not crouch yet', () => {
  assert.equal(runCrouches({ ...still, speed: MOVING_SPEED + 1 }), false)
  assert.equal(runCrouches({ ...still, speed: -300 }), false)
})

test('in the air, brooding and sliding keep their own pose', () => {
  assert.equal(runCrouches({ ...still, grounded: false }), false)
  assert.equal(runCrouches({ ...still, brooding: true }), false)
  assert.equal(runCrouches({ ...still, sliding: true }), false)
})

test('her state: Correr standing still is crouched, moving it is running', () => {
  const crouching = runCrouches(still)
  assert.equal(motionState({ ...base, run: true, crouching }), 'crouch')
  // she got going: over the run's share of the walk she is running, under it still walking
  const fast = base.walkSpeed * RUN_SPEED_SHARE + 1
  assert.equal(motionState({ ...base, run: true, crouching: runCrouches({ ...still, dir: 1, speed: fast }), speed: fast }), 'run')
  assert.equal(motionState({ ...base, run: true, speed: 60 }), 'walk')
  // Agachar held with Correr and a direction: crouched all the way (the crouched run)
  assert.equal(motionState({ ...base, run: true, crouchKey: true, crouching: true, speed: fast }), 'crouch')
})

test('her state keeps the order it always had', () => {
  assert.equal(motionState(base), 'idle')
  assert.equal(motionState({ ...base, up: true }), 'lookUp')
  assert.equal(motionState({ ...base, speed: 100 }), 'walk')
  // fast without Correr (a boost, a push) is still a walk
  assert.equal(motionState({ ...base, speed: 900 }), 'walk')
  assert.equal(motionState({ ...base, crouching: true, crouchKey: true }), 'crouch')
  assert.equal(motionState({ ...base, sliding: true, crouchKey: true, speed: 500 }), 'slide')
  assert.equal(motionState({ ...base, brooding: true }), 'brood')
  // Agachar over the brood shows the crouch
  assert.equal(motionState({ ...base, brooding: true, crouchKey: true, crouching: true }), 'crouch')
  // Correr standing still does not get her out of a brood
  assert.equal(motionState({ ...base, brooding: true, run: true, crouching: runCrouches({ ...still, brooding: true }) }), 'brood')
  // in the air nothing of the ground counts
  assert.equal(motionState({ ...base, grounded: false, crouching: true, brooding: true }), 'jump')
  assert.equal(motionState({ ...base, grounded: false, air: 'fly' }), 'fly')
  assert.equal(motionState({ ...base, grounded: false, air: 'fastFall' }), 'fastFall')
})
