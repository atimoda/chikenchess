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

test('her face follows the situation: the first cue in priority order, lingering blows, and a neutral face with none', () => {
  const v = { zombieFace: false }
  const face = (sit, clock = {}, dt = 0.016) => H.humanExpression(H.humanCueStep(clock, H.humanCues({ state: 'idle', gait: null, ...sit }), dt), v)
  assert.deepEqual(face({}), { cue: null, mood: 'neutral', talk: 0 })
  // movements
  assert.equal(face({ state: 'run', gait: 'run' }).mood, 'determined')
  assert.equal(face({ state: 'jump', gait: null, leap: true }).mood, 'happy')
  assert.equal(face({ state: 'crouch', gait: 'crouch' }).mood, 'smug'); assert.equal(face({ state: 'brood', gait: 'brood' }).mood, 'smug')
  assert.equal(face({ state: 'fastFall', leap: true, fallT: 2 }).cue, 'dive')
  assert.equal(face({ state: 'jump', fallT: H.HUMAN_FEEL.fallScare - 0.01 }).cue, null); assert.equal(face({ state: 'jump', fallT: H.HUMAN_FEEL.fallScare }).mood, 'scared')
  assert.equal(face({ state: 'shock' }).cue, 'slam')
  // the fight comes before the movement, and damage before all
  assert.deepEqual(face({ state: 'run', gait: 'run', swing: true }), { cue: 'swing', mood: 'angry', talk: 0 })
  assert.deepEqual(face({ swing: true, heavy: true }), { cue: 'heavy', mood: 'angry', talk: 1 })
  assert.equal(face({ charge: 0.4 }).mood, 'determined'); assert.equal(face({ charge: 1 }).mood, 'angry'); assert.equal(face({ charge: null }).cue, null)
  assert.equal(face({ fire: true }).cue, 'fire'); assert.equal(face({ blast: true, fallT: 1 }).cue, 'blast')
  assert.equal(face({ swing: true, heavy: true, hurt: true, hp: 0.1 }).mood, 'shocked')
  assert.equal(face({ hp: H.HUMAN_FEEL.weakHp - 0.01 }).mood, 'sad'); assert.equal(face({ hp: H.HUMAN_FEEL.weakHp }).cue, null)
  assert.equal(face({ eat: true }).talk, 0.8); assert.equal(face({ calm: true }).mood, 'happy'); assert.equal(face({ fizz: true }).mood, 'happy'); assert.equal(face({ seat: true }).mood, 'happy')
  // a blow's face stays a moment after it, then what she is doing shows again
  const clock = {}
  assert.equal(face({ swing: true }, clock).cue, 'swing')
  assert.equal(face({ state: 'run', gait: 'run' }, clock, 0.2).cue, 'swing')
  assert.equal(face({ state: 'run', gait: 'run' }, clock, 0.2).cue, 'run')
  // damage: shocked for a moment, then (low on health) sad
  const hit = {}
  assert.equal(face({ hurt: true, hp: 0.2 }, hit).cue, 'hurt'); assert.equal(face({ hp: 0.2 }, hit, 0.3).cue, 'hurt'); assert.equal(face({ hp: 0.2 }, hit, 0.3).cue, 'weak')
  // every cue has a mood that exists, and the priority list holds them all once
  assert.deepEqual([...H.HUMAN_CUES].sort(), Object.keys(H.HUMAN_EXPRESSIONS).sort())
  for (const c of H.HUMAN_CUES) assert.ok(H.HUMAN_MOODS[H.HUMAN_EXPRESSIONS[c].mood], c)
})

test('a zombie shows only the faces of a fight; speaking opens and closes the mouth in steps', () => {
  const z = { zombieFace: true }
  const face = sit => H.humanExpression(H.humanCueStep({}, H.humanCues({ state: 'idle', gait: null, ...sit }), 0.016), z)
  for (const sit of [{ leap: true }, { hp: 0.1 }, { fallT: 3 }, { blast: true }, { gait: 'brood', state: 'brood' }, { eat: true }]) assert.equal(face(sit).mood, 'neutral')
  assert.equal(face({ swing: true }).mood, 'angry'); assert.equal(face({ hurt: true }).mood, 'shocked'); assert.equal(face({ gait: 'run', state: 'run' }).mood, 'determined')
  // what it does not feel does not hide what comes next in the list
  assert.equal(face({ hp: 0.1, gait: 'run', state: 'run' }).cue, 'run')
  // the mouth of who speaks
  const steps = new Set()
  for (let t = 0; t < 2; t += 1 / 60) steps.add(H.humanTalk(t))
  assert.deepEqual([...steps].sort(), [0, 0.5, 1])
  assert.equal(H.humanTalkTime(1), 0.6); assert.ok(near(H.humanTalkTime(20), 1.4, 1e-9)); assert.equal(H.humanTalkTime(140), 4)
  // each mood, blink and talk draws a face of its own
  const spec = { skin: '#dba06f', ink: '#2b1a14', zombieFace: false }
  const arts = new Set(Object.keys(H.HUMAN_MOODS).flatMap(mood => [H.humanFaceArt(spec, { mood }), H.humanFaceArt(spec, { mood, blink: 1 }), H.humanFaceArt(spec, { mood, talk: 1 })]))
  assert.equal(arts.size, Object.keys(H.HUMAN_MOODS).length * 3)
})

test('the Humanoide editor\'s values: one shape, within range, set in place for everything that draws a person', () => {
  const def = H.defaultHumanTuning()
  // nothing saved, or something broken: the code's values, always in the same shape
  assert.deepEqual(H.normalizeHumanTuning(null), def); assert.deepEqual(H.normalizeHumanTuning({ skel: 3, gaits: [], faces: 'x', feel: null }), def)
  assert.equal(JSON.stringify(H.normalizeHumanTuning(JSON.parse(JSON.stringify(def)))), JSON.stringify(def))
  // every key the editor shows has a default inside its range
  for (const id of ['adult', 'child']) for (const k of H.HUMAN_SKEL_KEYS) assert.ok(def.skel[id][k.key] >= k.min && def.skel[id][k.key] <= k.max, `${id} ${k.key}`)
  for (const id of Object.keys(def.gaits)) for (const k of H.HUMAN_GAIT_KEYS) { const v = def.gaits[id][k.key] ?? 0; assert.ok(v >= k.min && v <= k.max, `${id} ${k.key}`) }
  for (const k of H.HUMAN_FEEL_KEYS) assert.ok(def.feel[k.key] >= k.min && def.feel[k.key] <= k.max, k.key)
  assert.deepEqual(Object.keys(H.HUMAN_CUE_LABEL).sort(), [...H.HUMAN_CUES].sort())
  // out of range is clamped, unknown moods and keys are dropped, a zero that the code does not have is not kept
  const n = H.normalizeHumanTuning({ skel: { adult: { thigh: 999, bogus: 1 } }, gaits: { walk: { stride: -5, wide: 0, flap: 12 } }, faces: { run: { mood: 'sleepy', talk: 2 }, hurt: { mood: 'sad', linger: 0 } }, feel: { weakHp: 5 } })
  assert.equal(n.skel.adult.thigh, 100); assert.ok(!('bogus' in n.skel.adult)); assert.equal(n.skel.child.thigh, def.skel.child.thigh)
  assert.equal(n.gaits.walk.stride, 5); assert.ok(!('wide' in n.gaits.walk)); assert.equal(n.gaits.walk.flap, 12); assert.deepEqual(n.gaits.zombie.legB, def.gaits.zombie.legB)
  assert.deepEqual(n.faces.run, { mood: 'determined', talk: 1 }); assert.deepEqual(n.faces.hurt, { mood: 'sad' }); assert.equal(n.feel.weakHp, 0.9)
  // set in place: the skeleton, the walk and the faces in use follow, and going back to the code's undoes it
  const rev = H.humanTuningRev(), tall = H.humanHeight(H.HUMAN_SKEL.adult), stride = H.humanGaitDistance('walk', H.HUMAN_SKEL.adult)
  assert.equal(H.setHumanTuning(def), false); assert.equal(H.humanTuningRev(), rev)
  const next = H.defaultHumanTuning()
  next.skel.adult.torso += 20; next.gaits.walk.stride = 100; next.faces.run.mood = 'scared'; next.feel.fallScare = 1
  assert.equal(H.setHumanTuning(next), true); assert.equal(H.humanTuningRev(), rev + 1)
  assert.ok(near(H.humanHeight(H.HUMAN_SKEL.adult), tall + 20, 1e-9)); assert.ok(H.humanGaitDistance('walk', H.HUMAN_SKEL.adult) > stride)
  const face = sit => H.humanExpression(H.humanCueStep({}, H.humanCues({ state: 'idle', gait: null, ...sit }), 0.016), { zombieFace: false })
  assert.equal(face({ state: 'run', gait: 'run' }).mood, 'scared'); assert.equal(face({ fallT: 0.8 }).cue, null); assert.equal(face({ fallT: 1 }).cue, 'fall')
  assert.equal(H.setHumanTuning(null), true)
  assert.deepEqual({ skel: H.HUMAN_SKEL, gaits: H.HUMAN_GAITS, faces: H.HUMAN_EXPRESSIONS, feel: H.HUMAN_FEEL }, def)
  // the central configuration carries them: a version saved before they existed gets the code's
  const C = loadTs('lib/chicken/config.ts')
  assert.deepEqual(C.normalizeChickenConfig({ params: {} }).humanoid, def)
  assert.equal(C.normalizeChickenConfig({ humanoid: { feel: { mix: 0.3 } } }).humanoid.feel.mix, 0.3)
  assert.ok(!C.sameChickenConfig(C.normalizeChickenConfig(null), C.normalizeChickenConfig({ humanoid: { gaits: { run: { lean: 20 } } } })))
})

test('more parts for the people, each with its zombie version, and random people drawn from all of them', () => {
  const { itemRarity } = loadTs('lib/chicken/rarity.ts')
  // every extra part is in its slot of the Vestiário's catalogue, of class Humano, and no breed's
  assert.equal(H.HUMAN_EXTRA_PARTS.length, 44)
  for (const p of H.HUMAN_EXTRA_PARTS) {
    assert.equal(LOOK_ART.art[p.slot][p.id], p.variant, p.id); assert.equal(variantClass(p.id), 'humano')
    assert.ok(!LOOK_ART.BREEDS.some(b => b.id === p.id), p.id)
    assert.equal(p.id.endsWith('-zumbi'), p.zombie); assert.equal(itemRarity(p.slot, p.id), p.zombie ? 'incomum' : 'comum')
    for (const other of H.HUMAN_SLOTS) if (other !== p.slot) assert.ok(!LOOK_ART.art[other][p.id], `${p.id} only in ${p.slot}`)
  }
  assert.equal(new Set(H.HUMAN_PARTS.map(p => `${p.slot}:${p.id}`)).size, H.HUMAN_PARTS.length)
  assert.equal(new Set(H.HUMAN_EXTRA_PARTS.map(p => p.variant.label)).size, 44)
  // on a person, each draws something of its own (hair, clothes, sleeves, legs)
  const base = LOOK_ART.breedLook('humano-homem'), plain = LOOK_ART.compose(base)
  for (const p of H.HUMAN_EXTRA_PARTS.filter(x => !x.zombie)) assert.notEqual(LOOK_ART.compose({ ...base, [p.slot]: p.id }), plain, p.id)
  // a zombie version is the same part faded and torn
  const hat = id => LOOK_ART.art.comb[id].human.hair
  assert.equal(hat('humano-cabelo-palha-zumbi').messy, true); assert.notEqual(hat('humano-cabelo-palha-zumbi').cap, hat('humano-cabelo-palha').cap)
  assert.equal(LOOK_ART.art.torso['humano-roupa-tunica-roxa-zumbi'].human.zombiePose, true); assert.equal(LOOK_ART.art.torso['humano-roupa-tunica-rosa'].human.skel, 'child')
  assert.equal(LOOK_ART.art.legs['humano-pernas-botas-zumbi'].human.legs.torn, true); assert.equal(LOOK_ART.art.wing['humano-mangas-sem'].human.sleeve, 0)
  // a random person is of the kind asked, whatever the draw
  for (const kind of [{}, { child: true }, { zombie: true }, { zombie: true, child: true }]) {
    const rand = H.humanRandom(42)
    const seen = new Set()
    for (let i = 0; i < 200; i++) {
      const parts = H.randomHumanLook(rand, kind), v = LOOK_ART.person({ ...base, ...parts })
      assert.ok(v, JSON.stringify(parts))
      assert.equal(v.skel, kind.child ? 'child' : 'adult'); assert.equal(v.zombiePose, !!kind.zombie); assert.equal(v.zombieFace, !!kind.zombie)
      assert.equal(!!v.hair.messy, !!kind.zombie); assert.equal(!!v.legs.torn, !!kind.zombie); assert.equal(v.tornSleeve, !!kind.zombie)
      seen.add(JSON.stringify(parts))
    }
    assert.ok(seen.size > 150, `variety: ${seen.size}`)
  }
  // the same seed draws the same people, another seed others; the ends of the range stay inside the lists
  const draw = seed => { const r = H.humanRandom(seed); return [0, 1, 2].map(() => H.randomHumanLook(r, { zombie: true })) }
  assert.deepEqual(draw(7), draw(7)); assert.notDeepEqual(draw(7), draw(8))
  assert.ok(LOOK_ART.person({ ...base, ...H.randomHumanLook(() => 0) })); assert.ok(LOOK_ART.person({ ...base, ...H.randomHumanLook(() => 1) }))
  // how many different zombies a horde can have
  const count = (zombie, child) => H.HUMAN_SLOTS.reduce((n, slot) => n * H.HUMAN_PARTS.filter(p => p.slot === slot && p.zombie === zombie && (slot !== 'torso' || !!p.child === child)).length, 1)
  assert.equal(count(true, false), 14 * 4 * 5 * 7 * 7); assert.equal(count(true, true), 13720); assert.equal(count(false, false), 13720)
})

// ---------- the horde's zombies (lib/chicken/humanoid-horde.ts) ----------
const Z = loadTs('lib/chicken/humanoid-horde.ts')
const TIMES = { attack: 0.7, bite: 0.45, hurt: 0.35, dead: 1.2 }
const round = v => JSON.parse(JSON.stringify(v, (k, n) => (typeof n === 'number' ? Math.round(n * 1000) / 1000 : n)))

test('a horde zombie is a person drawn by its number: the same everywhere, adult or child, and the person it was', () => {
  const en = loadTs('lib/pigchicken/enemies.ts')
  const targets = []
  for (let i = 0; i < 300; i++) en.spawnZombieAt(targets, i * 10, 500)
  const kids = targets.filter(t => t.data.child)
  assert.ok(kids.length > 40 && kids.length < 110, `about a quarter are children: ${kids.length}`)
  assert.ok(new Set(targets.map(t => t.data.look)).size > 290, 'each has a number of its own')
  for (const t of targets) {
    const b = Z.hordeBody(t.data, t.id), v = Z.hordeZombie(b), size = Z.hordeSize(b.child)
    assert.equal(b.look, t.data.look); assert.equal(b.child, !!t.data.child)
    assert.deepEqual([t.w, t.h], [size.w, size.h])
    assert.equal(v.skel, b.child ? 'child' : 'adult'); assert.ok(v.zombieFace && v.zombiePose)
    // its box is about what it stands, hunched
    const top = -H.humanSolve(H.HUMAN_SKEL[v.skel], H.humanIdle(v, 0)).head[1] * Z.HORDE_SCALE
    assert.ok(Math.abs(top + H.HUMAN_SKEL[v.skel].headR * Z.HORDE_SCALE - t.h) < 16, `${t.h} for ${Math.round(top)}`)
  }
  // children are slower
  const mean = list => list.reduce((n, t) => n + t.data.speed, 0) / list.length
  assert.ok(mean(kids) < mean(targets.filter(t => !t.data.child)) * 0.8)
  // the same number draws the same zombie; the person it becomes wears the same parts, alive
  const b = { look: 123456, child: false }
  assert.deepEqual(Z.hordeLook(b), Z.hordeLook({ ...b })); assert.notDeepEqual(Z.hordeLook(b), Z.hordeLook({ look: 123457, child: false }))
  const z = Z.hordeZombie(b), p = Z.hordePerson(b)
  assert.equal(p.zombieFace, false); assert.equal(p.zombiePose, false); assert.equal(p.skel, z.skel)
  assert.equal(p.hair.style, z.hair.style); assert.equal(p.top.hem, z.top.hem); assert.equal(!!p.top.torn, false); assert.equal(p.legs.type, z.legs.type)
  // one that carries no number (an older owner's) is still someone, by its id; junk is not a number
  assert.deepEqual(Z.hordeBody({ kind: 'zombie' }, 31), Z.hordeBody(undefined, 31)); assert.notEqual(Z.hordeBody(null, 31).look, Z.hordeBody(null, 32).look)
  assert.equal(Z.hordeBody({ look: 'x', child: 'yes' }, 5).child, false); assert.ok(Z.hordeZombie(Z.hordeBody({ look: NaN }, 5)))
})

test('a horde zombie walks with the ground, lunges to bite, recoils and ends on its back', () => {
  for (const body of [{ look: 9, child: false }, { look: 9, child: true }]) {
    const v = Z.hordeZombie(body), sk = H.HUMAN_SKEL[v.skel], J = (state, t, speed = 70) => H.humanSolve(sk, Z.hordeZombieFrame(v, state, t, speed, TIMES).pose)
    const idle = H.humanSolve(sk, H.humanIdle(v, 0))
    // nothing breaks or sinks into the ground in any state
    for (const state of ['walk', 'idle', 'attack', 'hurt', 'dead']) for (let t = 0; t <= 2; t += 0.02) {
      const j = J(state, t)
      for (const k of Object.keys(j)) for (const n of [].concat(j[k])) assert.ok(Number.isFinite(n), `${state} ${t} ${k}`)
      for (const k of ['ankleF', 'ankleB', 'kneeF', 'kneeB', 'pelvis', 'neck']) assert.ok(j[k][1] <= 0.5, `${state} ${t.toFixed(2)} ${k} ${j[k][1]}`)
      assert.ok(j.head[1] + sk.headR <= 2, `${state} ${t.toFixed(2)} head ${j.head[1]}`)
    }
    // the walk: one cycle in the time it takes to go one step's length, whatever its speed
    for (const speed of [40, 85]) {
      const cycle = Z.hordeStep(v) / speed
      assert.deepEqual(round(J('walk', 1, speed)), round(J('walk', 1 + cycle, speed)))
      assert.notDeepEqual(round(J('walk', 1, speed)), round(J('walk', 1 + cycle / 2, speed)))
    }
    assert.ok(Z.hordeStep(v) > H.humanGaitDistance('zombie', sk) * Z.HORDE_SCALE, 'longer steps than the Vestiário walk')
    // the bite: it leans in the most when the bite lands, mouth open on the way and shut on her; then stands again
    const lean = t => Z.hordeZombieFrame(v, 'attack', t, 70, TIMES).pose.lean
    assert.ok(lean(TIMES.bite) > lean(0) + 20); assert.ok(lean(TIMES.bite * 0.5) < lean(0), 'winds up first')
    assert.equal(Z.hordeZombieFrame(v, 'attack', TIMES.bite * 0.7, 70, TIMES).face.talk, 1); assert.equal(Z.hordeZombieFrame(v, 'attack', TIMES.bite + 0.02, 70, TIMES).face.talk, 0)
    assert.ok(near(lean(TIMES.attack), lean(0)))
    // hurt: thrown back at once, standing again at the end
    assert.ok(J('hurt', 0).head[0] < idle.head[0] - 5); assert.ok(near(J('hurt', TIMES.hurt).head[0], idle.head[0]))
    assert.equal(Z.hordeZombieFrame(v, 'hurt', 0.1, 70, TIMES).face.mood, 'shocked')
    // dead: on its back, behind where it stood, and it stays there while it fades
    const down = J('dead', TIMES.dead)
    assert.ok(-down.head[1] < -idle.head[1] * 0.35, `lying: ${down.head[1]}`); assert.ok(down.head[0] < -sk.torso * 0.6)
    assert.deepEqual(J('dead', TIMES.dead + 0.5), down)
    // the person it becomes runs, happy
    const p = Z.hordePerson(body), run = Z.hordePersonFrame(p, 0.3, -260)
    assert.equal(run.face.mood, 'happy'); assert.deepEqual(run.pose, Z.hordePersonFrame(p, 0.3, 260).pose)
  }
})

test('online, the other browsers get the zombie’s number and draw the same one; turned, it leaves as the person it was', () => {
  const { createCombat } = loadTs('lib/pigchicken/combat.ts')
  const N = loadTs('lib/pigchicken/net-world.ts')
  const owner = createCombat(), follower = createCombat()
  for (let i = 0; i < 12; i++) owner.addTrainingZombie(100 + i * 60, 1000)
  N.importFoes(follower.targets, N.exportFoes(owner.targets, 3, N.newFoeCache(), true), new Map())
  const mine = owner.targets.filter(t => t.kind === 'zombie'), theirs = follower.targets.filter(t => t.kind === 'zombie')
  assert.equal(theirs.length, 12)
  mine.forEach((t, i) => {
    assert.deepEqual(Z.hordeBody(theirs[i].data, theirs[i].id), Z.hordeBody(t.data, t.id))
    assert.deepEqual([theirs[i].w, theirs[i].h], [t.w, t.h])
  })
  follower.netChange(theirs[0], 'convert')
  const person = follower.critters.find(c => c.kind === 'person')
  assert.deepEqual(person.look, Z.hordeBody(mine[0].data, mine[0].id))
})

test('super preparation lowers the hips without moving the walking feet, then both legs reach full extension', () => {
  for (const skel of ['adult', 'child']) {
    const sk = H.HUMAN_SKEL[skel], walk = H.humanGait('crouch', .25, { skel })
    const prep = H.humanJumpPose(sk, walk, 'superPrepare')
    assert.ok(prep.hipDrop > walk.hipDrop && prep.hipDrop < walk.hipDrop + sk.thigh / 4)
    const fold = H.humanSolve(sk, H.humanJumpPose(sk, walk, 'fold'))
    const push = H.humanSolve(sk, H.humanJumpPose(sk, walk, 'stretch'))
    for (const side of ['F', 'B']) {
      assert.deepEqual(prep['foot' + side], walk['foot' + side])
      const reach = j => Math.hypot(...j['ankle' + side].map((v, i) => v - j['hip' + side][i])) / (sk.thigh + sk.shin)
      assert.ok(reach(fold) < .5)
      assert.ok(reach(push) > .99)
    }
  }
})

test('look-up pivots preserve the neck, align the mouth and migrate old character configs', () => {
  const { normalizeChickenConfig } = loadTs('lib/chicken/config.ts')
  const { defaultLookUps, lookUpPivot, turnUp } = loadTs('lib/chicken/look-up.ts')
  assert.deepEqual(normalizeChickenConfig({}).lookUp, defaultLookUps())
  const raw = { pig: { angle: 112, x: -200, y: 200 }, ken: { angle: NaN }, baby: { angle: 0 } }
  const tuning = normalizeChickenConfig({ lookUp: raw }).lookUp
  assert.deepEqual(tuning.pig, { angle: 90, x: -90, y: 90 })
  assert.deepEqual(tuning.ken, defaultLookUps().ken)
  assert.equal(tuning.baby.angle, 0)
  for (const skel of ['adult', 'child']) {
    const sk = H.HUMAN_SKEL[skel], pose = H.humanIdle({ skel, zombiePose: false }, 0)
    const neutral = H.humanSolve(sk, pose), lookUp = { angle: 90, x: 8, y: 5 }
    const up = H.humanSolve(sk, { ...pose, lookUp })
    assert.deepEqual(up.neck, neutral.neck)
    assert.deepEqual(up.ankleF, neutral.ankleF)
    const pivot = lookUpPivot('hum', lookUp, neutral.neck)
    assert.deepEqual(pivot, [neutral.neck[0] + 8, neutral.neck[1] - 5])
    assert.deepEqual(up.head, turnUp(neutral.head, pivot, 90))
    assert.ok(near(up.mouth[0] - up.head[0], neutral.mouth[1] - neutral.head[1]))
    assert.ok(near(up.mouth[1] - up.head[1], neutral.head[0] - neutral.mouth[0]))
    assert.equal(up.headDeg, neutral.headDeg - 90)
  }
})
