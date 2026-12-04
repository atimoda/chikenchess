const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { LOOK_ART } = loadTs('lib/chicken/look-art.ts')
const H = loadTs('lib/chicken/humanoid.ts')
const { variantClass } = loadTs('lib/chicken/beast-art.ts')

const ids = ['humano-mulher', 'humano-homem', 'humano-mulher-zumbi', 'humano-homem-zumbi', 'humano-menina', 'humano-menino', 'humano-menina-zumbi', 'humano-menino-zumbi']
const near = (a, b, eps = 0.05) => Math.abs(a - b) <= eps

test('the eight people are Vestiário breeds of class Humano with a rarity', () => {
  const { BREED_RARITY } = loadTs('lib/chicken/rarity.ts')
  assert.deepEqual(H.HUMAN_BREEDS.map(b => b.id), ids)
  assert.deepEqual(H.HUMAN_BREEDS.map(b => b.cat), ['humanos', 'humanos', 'zumbis', 'zumbis', 'criancas', 'criancas', 'zumbis', 'zumbis'])
  for (const id of ids) {
    assert.equal(variantClass(id), 'humano')
    assert.ok(LOOK_ART.BREEDS.some(b => b.id === id && b.klass === 'humano'), id)
    assert.ok(BREED_RARITY[id], `${id} rarity`)
    const look = LOOK_ART.breedLook(id)
    // a person has hair, a face, clothes, sleeves and legs; the chicken's other parts are not hers
    for (const s of ['comb', 'face', 'torso', 'wing', 'legs']) assert.equal(look[s], id, `${id} ${s}`)
    for (const s of ['beak', 'wattle', 'neck', 'tail']) assert.notEqual(variantClass(look[s]), 'humano')
    const who = LOOK_ART.person(look)
    assert.equal(who.skel, /menin/.test(id) ? 'child' : 'adult')
    assert.equal(who.zombiePose, id.endsWith('-zumbi')); assert.equal(who.zombieFace, id.endsWith('-zumbi'))
    const svg = LOOK_ART.compose(look)
    assert.ok(svg.length > 1500, id)
    // nothing of the chicken is drawn, and the same look gives the same markup every time
    assert.ok(!svg.includes('chk-wingClip') && !svg.includes('#f2522f'), id)
    assert.equal(LOOK_ART.compose(look), svg)
    assert.ok(LOOK_ART.headSvg(look).includes('scale(25)'))
    assert.deepEqual(LOOK_ART.layers(look), { body: svg, wing: '' })
  }
  assert.equal(LOOK_ART.person(LOOK_ART.breedLook('caipira')), null)
  assert.equal(LOOK_ART.person(LOOK_ART.breedLook('porco-rosa')), null)
})

test('the skeleton: the adult stands 239 units tall and the child 167, feet on the ground', () => {
  assert.ok(near(H.humanHeight(H.HUMAN_SKEL.adult), 239.24)); assert.ok(near(H.humanHeight(H.HUMAN_SKEL.child), 167.3))
  for (const id of ['adult', 'child']) {
    const sk = H.HUMAN_SKEL[id], J = H.humanSolve(sk, H.humanIdle({ skel: id, zombiePose: false }, 0))
    assert.ok(near(J.ankleF[1], -sk.ankle) && near(J.ankleB[1], -sk.ankle))
    // each bone keeps its length
    const len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
    for (const k of ['F', 'B']) {
      assert.ok(near(len(J['hip' + k], J['knee' + k]), sk.thigh, 0.1)); assert.ok(near(len(J['knee' + k], J['ankle' + k]), sk.shin, 0.1))
      assert.ok(near(len(J['shoulder' + k], J['elbow' + k]), sk.upper, 0.1)); assert.ok(near(len(J['elbow' + k], J['wrist' + k]), sk.fore, 0.1))
    }
    // the knee points forward, the head is above the neck
    assert.ok(J.kneeF[0] >= J.hipF[0] - 0.5); assert.ok(J.head[1] < J.neck[1])
  }
})

test('a hand goes to a point by bending the elbow backwards, and stops at the arm\'s reach', () => {
  const sk = H.HUMAN_SKEL.adult, base = H.humanIdle({ skel: 'adult', zombiePose: false }, 0)
  const J = H.humanSolve(sk, { ...base, armF: { a: 0, b: 0, to: [40, -150] } })
  assert.ok(near(J.wristF[0], 40) && near(J.wristF[1], -150))
  assert.ok(J.elbowF[0] < 40)
  const far = H.humanSolve(sk, { ...base, armF: { a: 0, b: 0, to: [400, -150] } })
  assert.ok(Math.hypot(far.wristF[0] - far.shoulderF[0], far.wristF[1] - far.shoulderF[1]) <= sk.upper + sk.fore)
})

test('the walks: each foot stays on the ground for its share of the cycle and moves back as far as she goes', () => {
  const v = { skel: 'adult', zombiePose: false }, sk = H.HUMAN_SKEL.adult
  for (const id of ['walk', 'run', 'crouch', 'brood']) {
    const G = H.HUMAN_GAITS[id], dist = H.humanGaitDistance(id, sk)
    assert.ok(near(dist, G.stride / G.duty, 1e-6))
    let ground = 0
    const N = 200
    for (let i = 0; i < N; i++) {
      const a = H.humanGait(id, i / N, v), b = H.humanGait(id, (i + 1) / N, v)
      if (a.footF.y === 0 && b.footF.y === 0) { ground++; assert.ok(near(a.footF.x - b.footF.x, dist / N, 0.02), `${id} foot slides at ${i}`) }
      // the legs always reach the ground: the hips come down to a planted foot
      const J = H.humanSolve(sk, a)
      for (const k of ['F', 'B']) if (a['foot' + k].y === 0) assert.ok(near(J['ankle' + k][0], a['foot' + k].x, 0.1) && near(J['ankle' + k][1], -sk.ankle, 0.1), `${id} leg too short at ${i}`)
    }
    assert.ok(near(ground / N, G.duty, 0.02), id)
  }
  // running, both feet are in the air for a moment; walking, never
  const air = id => Array.from({ length: 100 }, (_, i) => H.humanGait(id, i / 100, v)).some(p => p.footF.y > 0 && p.footB.y > 0)
  assert.equal(air('run'), true); assert.equal(air('walk'), false)
  // a child's steps are shorter, with its legs
  assert.ok(near(H.humanGaitDistance('walk', H.HUMAN_SKEL.child) / H.humanGaitDistance('walk', sk), 0.6, 1e-6))
})

test('the engine\'s states: a zombie walks its own way, the others are held poses, and a change blends', () => {
  const person = { skel: 'adult', zombiePose: false }, zombie = { skel: 'adult', zombiePose: true }
  assert.equal(H.humanGaitOf(person, 'walk', true), 'walk'); assert.equal(H.humanGaitOf(zombie, 'walk', true), 'zombie')
  assert.equal(H.humanGaitOf(person, 'run', true), 'run'); assert.equal(H.humanGaitOf(person, 'crouch', true), 'crouch')
  assert.equal(H.humanGaitOf(person, 'brood', true), 'brood'); assert.equal(H.humanGaitOf(person, 'crouch', false), null)
  assert.equal(H.humanGaitOf(person, 'idle', false), null); assert.equal(H.humanGaitOf(person, 'jump', true), null)
  const m = { moving: false, vy: 0, tilt: 0, p: 0, t: 0 }
  const idle = H.humanStatePose(person, { ...m, state: 'idle' })
  for (const state of ['lookUp', 'crouch', 'brood', 'shock', 'slide', 'seat', 'cling', 'held', 'fastFall', 'jump', 'fly']) {
    const p = H.humanStatePose(person, { ...m, state })
    assert.notDeepEqual(p, idle, state)
    const J = H.humanSolve(H.HUMAN_SKEL.adult, p)
    for (const k of Object.keys(J)) for (const n of [].concat(J[k])) assert.ok(Number.isFinite(n), `${state} ${k}`)
  }
  // crouched, the hips are lower; the zombie stands hunched with the arms out
  const hips = p => H.humanSolve(H.HUMAN_SKEL.adult, p).pelvis[1]
  assert.ok(hips(H.humanStatePose(person, { ...m, state: 'crouch' })) > hips(idle) + 20)
  const z = H.humanIdle(zombie, 0)
  assert.ok(z.lean > 10 && z.armF.a > 60)
  const mid = H.humanBlend(idle, H.humanStatePose(person, { ...m, state: 'crouch' }), 0.5)
  assert.ok(mid.hipDrop > idle.hipDrop && mid.hipDrop < 38)
  assert.deepEqual(H.humanBlend(idle, idle, 0.3), idle)
})

test('the face: mood, blink and talk are separate dials', () => {
  const v = LOOK_ART.person(LOOK_ART.breedLook('humano-mulher'))
  assert.deepEqual(Object.keys(H.HUMAN_MOODS), ['neutral', 'happy', 'angry', 'scared', 'smug', 'shocked', 'sad', 'determined'])
  const faces = Object.keys(H.HUMAN_MOODS).map(mood => H.humanFaceArt(v, { mood }))
  assert.equal(new Set(faces).size, 8)
  assert.notEqual(H.humanFaceArt(v, { blink: 1 }), H.humanFaceArt(v)); assert.notEqual(H.humanFaceArt(v, { talk: 1 }), H.humanFaceArt(v))
  assert.notEqual(H.humanFaceArt(v, { mood: 'angry', blink: 1 }), H.humanFaceArt(v, { mood: 'happy', blink: 1 }))
})

test('a person\'s class, body frame and Kid', () => {
  const { speciesParams, CLASS_IDS, defaultClasses } = loadTs('lib/chicken/species.ts')
  const { CHICKEN_PARAMS } = loadTs('lib/chicken/params.ts')
  const { frameClassOf, defaultFrames, normalizeFrames } = loadTs('lib/chicken/body-frame.ts')
  const B = loadTs('lib/chicken/baby.ts')
  assert.ok(CLASS_IDS.includes('human'))
  const hum = speciesParams('human', { ...CHICKEN_PARAMS })
  // taller than the chicken, no wings: no flaps, one jump in the air
  assert.ok(near(hum.scale, CHICKEN_PARAMS.scale * 1.2, 1e-6)); assert.equal(hum.jumpFlaps, 0); assert.equal(hum.airJumps, 1); assert.equal(hum.toeCurl, 0)
  assert.equal(defaultClasses().human.factors.scale, 1.2)
  assert.equal(frameClassOf('human'), 'hum')
  assert.deepEqual(defaultFrames().hum, { w: 70, h: 236, x: 0, y: 0, bar: 276 })
  // a configuration saved before the people existed gets their frame
  assert.deepEqual(normalizeFrames({ chi: { w: 100 } }).hum, defaultFrames().hum)
  const woman = LOOK_ART.breedLook('humano-mulher'), zombie = LOOK_ART.breedLook('humano-homem-zumbi'), boy = LOOK_ART.breedLook('humano-menino')
  assert.equal(B.babyClassOf(woman), 'humano')
  assert.deepEqual(B.babySkins('humano').map(s => s.id), ['humano-menina', 'humano-menino', 'humano-menina-zumbi', 'humano-menino-zumbi'])
  assert.equal(B.defaultBabySkin(woman), 'humano-menina'); assert.equal(B.defaultBabySkin(zombie), 'humano-menino-zumbi'); assert.equal(B.defaultBabySkin(boy), 'humano-menino')
  const kid = B.babyArt(woman, null)
  assert.equal(H.humanSpec(kid).skel, 'child')
  assert.equal(LOOK_ART.composeSet(kid), LOOK_ART.compose(LOOK_ART.breedLook('humano-menina')))
  assert.equal(H.humanSpec(B.babyArt(woman, 'sem-esta-skin')).skel, 'child')
})

test('the running leap: the front leg kicked out rising, the legs split at the top, a foot reaching down falling', () => {
  const v = { skel: 'adult', zombiePose: false }
  const up = H.humanLeap(v, -600), top = H.humanLeap(v, 0), down = H.humanLeap(v, 600)
  assert.deepEqual(up, H.humanLeapPose(v, 'kick')); assert.deepEqual(top, H.humanLeapPose(v, 'fly')); assert.deepEqual(down, H.humanLeapPose(v, 'land'))
  assert.ok(up.footF.x > 60 && up.footF.y > 40 && up.footB.y === 0)
  assert.ok(top.footF.x - top.footB.x > 120, 'split')
  assert.ok(down.footF.y === 0 && down.footB.y > 30)
  // between two speeds it is between two poses, and it is the jump's pose only when the jump left from a run
  const mid = H.humanLeap(v, 210)
  assert.ok(mid.footB.y > top.footB.y && mid.footB.y < down.footB.y)
  const m = { state: 'jump', moving: true, vy: -600, tilt: 0, p: 0, t: 0 }
  assert.deepEqual(H.humanStatePose(v, { ...m, leap: true }), up)
  assert.notDeepEqual(H.humanStatePose(v, m), up)
  // landing she gathers: the hips come down
  assert.ok(H.humanLeapPose(v, 'absorb').hipDrop > 35)
  // a child's leap is shorter with its legs; a zombie keeps its arms out
  assert.ok(near(H.humanLeapPose({ skel: 'child', zombiePose: false }, 'fly').footF.x, top.footF.x * 0.6, 1e-6))
  assert.ok(H.humanLeapPose({ skel: 'adult', zombiePose: true }, 'fly').armF.a > 60)
  for (const key of ['kick', 'fly', 'land', 'absorb']) for (const n of Object.values(H.humanSolve(H.HUMAN_SKEL.adult, H.humanLeapPose(v, key))).flat()) assert.ok(Number.isFinite(n), key)
})

test('a person holds items by her own Pontos (Hum); with none, by Chi\'s', () => {
  const I = loadTs('lib/pigchicken/items.ts')
  assert.equal(I.pointClassOf('human'), 'hum'); assert.equal(I.pointClassOf('chick'), 'chi')
  assert.deepEqual([...I.POINT_CLASSES], ['pig', 'fox', 'hum'])
  const pistol = I.DEFAULT_ITEMS.pistol
  assert.equal(I.classItem(pistol, 'hum'), pistol)
  // Pig's Pontos are not a person's (her arms are others): she keeps Chi's until she has her own
  const withPig = { ...pistol, classPoints: { pig: { ...I.pointsOf(pistol), handX: 33 } } }
  assert.equal(I.classItem(withPig, 'hum').handX, pistol.handX); assert.equal(I.classItem(withPig, 'fox').handX, 33)
  const withHum = { ...withPig, classPoints: { ...withPig.classPoints, hum: { ...I.pointsOf(pistol), handX: 4, handOn: true } } }
  assert.equal(I.classItem(withHum, 'hum').handX, 4); assert.equal(I.classItem(withHum, 'pig').handX, 33); assert.equal(I.classItem(withHum, 'chi').handX, pistol.handX)
  // the Soco is hers alone: a blow like the chain's and the tail's, never an item to carry
  assert.ok(I.ITEM_IDS.includes('punchBlow')); assert.equal(I.DEFAULT_ITEMS.punchBlow.mag, 0)
})
