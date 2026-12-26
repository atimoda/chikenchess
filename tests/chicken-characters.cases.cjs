const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { LOOK_ART } = loadTs('lib/chicken/look-art.ts')
const { BEAST_BREEDS, variantClass, PIG_STYLES, FOX_STYLES } = loadTs('lib/chicken/beast-art.ts')

test('Pig has 4 styles and Ken 10 fox species, each a Vestiário breed with every part', () => {
  assert.equal(PIG_STYLES.length, 4)
  assert.equal(FOX_STYLES.length, 10)
  assert.equal(BEAST_BREEDS.length, 14)
  for (const b of BEAST_BREEDS) {
    assert.ok(LOOK_ART.BREEDS.some(x => x.id === b.id && x.klass === b.klass), b.id)
    const look = LOOK_ART.breedLook(b.id)
    for (const s of LOOK_ART.SLOTS) assert.equal(look[s.id], b.id, `${b.id} ${s.id}`)
    assert.equal(LOOK_ART.art.face[b.id].ownEyes, true)
    assert.ok(Array.isArray(LOOK_ART.art.wing[b.id].hand))
    assert.ok(LOOK_ART.art.legs[b.id].shape.thigh > 6)
    assert.ok(LOOK_ART.compose(look).length > 1000)
  }
})

test('the Porco capitalista comes dressed as a banker, and his clothes fit every pig', () => {
  const { BREED_RARITY } = loadTs('lib/chicken/rarity.ts')
  const { defaultBabySkin } = loadTs('lib/chicken/baby.ts')
  const id = 'porco-capitalista', art = LOOK_ART.art, banker = PIG_STYLES.find(s => s.id === 'capitalista')
  assert.equal(LOOK_ART.BREEDS.find(b => b.id === id).cat, 'porcos')
  assert.equal(variantClass(id), 'porco')
  assert.equal(BREED_RARITY[id], 'lendaria')
  assert.equal(defaultBabySkin(LOOK_ART.breedLook(id)), 'rosa')
  // a hat over the head, a monocle and a cigar, where the other pigs have nothing
  assert.ok(art.comb[id].over.length > 100 && !art.comb[id].svg)
  assert.ok(art.wattle[id].svg.length > 100 && art.beak[id].svg.length > 100)
  assert.deepEqual(art.beak[id].mouth, art.beak['porco-rosa'].mouth)
  for (const other of ['porco-rosa', 'porco-hampshire', 'porco-mangalica']) for (const slot of ['comb', 'wattle', 'beak']) assert.ok(!art[slot][other].svg && !art[slot][other].over, `${other} ${slot}`)
  // the clothes show no skin, so they go on a pig of any colour
  const skin = c => String(c).toLowerCase() === banker.skin
  assert.ok(!art.torso[id].svg.toLowerCase().includes(banker.skin))
  assert.ok(!skin(art.wing[id].arms.front.color) && !skin(art.wing[id].arms.back.color))
  assert.ok(!skin(art.legs[id].front.drum) && !skin(art.legs[id].front.shank) && !skin(art.legs[id].back.drum))
  assert.ok(art.wing[id].arms.front.hang && !art.wing[id].arms.back.hang, 'the near hoof holds the pocket watch')
  // only his head and his tail are his own skin
  assert.ok(art.face[id].svg.toLowerCase().includes(banker.skin) && art.tail[id].svg.toLowerCase().includes(banker.skin))
  // on another pig: its head, his clothes
  const mixed = { ...LOOK_ART.breedLook('porco-hampshire'), comb: id, torso: id, wing: id, legs: id }
  const whole = LOOK_ART.compose(mixed)
  assert.ok(whole.includes(art.comb[id].over) && whole.includes(art.torso[id].svg) && whole.includes(art.face['porco-hampshire'].svg))
  // the hat is drawn after the rest of the head
  const head = LOOK_ART.headSvg(LOOK_ART.breedLook(id))
  assert.ok(head.endsWith(art.comb[id].over) && head.indexOf(art.face[id].svg) < head.indexOf(art.comb[id].over))
})

test('the avatar frames a pig\'s and a fox\'s head where it is drawn, with room for a hat', () => {
  assert.equal(LOOK_ART.headView(LOOK_ART.breedLook('caipira')), '12 -232 70 70')
  const pig = LOOK_ART.headView(LOOK_ART.breedLook('porco-rosa')), hat = LOOK_ART.headView(LOOK_ART.breedLook('porco-capitalista')), fox = LOOK_ART.headView(LOOK_ART.breedLook('raposa-vermelha'))
  const box = v => v.split(' ').map(Number)
  // (the pig's head is left of the chicken's, around x -77..28 and y -215..-127)
  assert.ok(box(pig)[0] <= -77 && box(pig)[0] + box(pig)[2] >= 28 && box(pig)[1] <= -215)
  assert.ok(box(hat)[1] < box(pig)[1], 'more room above for the hat')
  assert.ok(box(fox)[0] <= -50 && box(fox)[0] + box(fox)[2] >= 40)
  assert.equal(LOOK_ART.headView({ ...LOOK_ART.breedLook('porco-rosa'), comb: 'porco-capitalista' }), hat)
})

test('the species class of breeds and part variants', () => {
  assert.equal(variantClass('caipira'), 'galinha')
  assert.equal(variantClass('none'), 'galinha')
  assert.equal(variantClass('porco-mangalica'), 'porco')
  assert.equal(variantClass('raposa-feneco'), 'raposa')
  assert.ok(LOOK_ART.BREEDS.filter(b => b.klass === 'galinha').length >= 3)
})

test('additional chicken breeds have every part, a rarity and a chick', () => {
  const { HEN_BREEDS } = loadTs('lib/chicken/hen-breeds.ts')
  const { BREED_RARITY } = loadTs('lib/chicken/rarity.ts')
  const { defaultBabySkin } = loadTs('lib/chicken/baby.ts')
  assert.deepEqual(HEN_BREEDS.map(b => b.id), ['sedosa', 'polonesa', 'sebright', 'cemani', 'riso', 'chi-tech', 'chiridescense', 'chy-gradients', 'asian-chic', 'chigzhel', 'chi-estreia', 'chi-valsa'])
  for (const b of HEN_BREEDS) {
    assert.ok(LOOK_ART.BREEDS.some(x => x.id === b.id && x.klass === 'galinha'), b.id)
    assert.equal(variantClass(b.id), 'galinha')
    assert.ok(BREED_RARITY[b.id], `${b.id} rarity`)
    const look = LOOK_ART.breedLook(b.id)
    for (const s of LOOK_ART.SLOTS) assert.equal(look[s.id], b.id, `${b.id} ${s.id}`)
    assert.ok(LOOK_ART.art.legs[b.id].front.shank && LOOK_ART.art.wing[b.id].back, b.id)
    assert.ok(LOOK_ART.compose(look).length > 1000)
  }
  assert.equal(defaultBabySkin(LOOK_ART.breedLook('cemani')), 'preto')
  assert.equal(defaultBabySkin(LOOK_ART.breedLook('caipira')), 'amarelo')
  assert.equal(defaultBabySkin(LOOK_ART.breedLook('riso')), 'amarelo')
  // Chisograph: self-contained SVG (no external clipPath/pattern url(#...)) and custom riso ink eye colors
  const risoLook = LOOK_ART.breedLook('riso')
  const risoWhole = LOOK_ART.compose(risoLook), risoHead = LOOK_ART.headSvg(risoLook)
  assert.equal(LOOK_ART.BREEDS.find(b => b.id === 'riso').label, 'Chisograph')
  assert.ok(!risoWhole.includes('url(#'), 'Chisograph art should not depend on external SVG defs')
  assert.ok(risoHead.includes(LOOK_ART.art.face.riso.eye) && risoHead.includes(LOOK_ART.art.face.riso.pupil), 'headSvg uses riso eye/pupil colors')
  assert.ok(LOOK_ART.art.wing.riso.backSvg && LOOK_ART.art.wing.riso.back, 'Chisograph defines both back color and backSvg')
  assert.equal(BREED_RARITY.riso, 'epica')
})

test('Chi art skins keep their colors and paints as individual pieces, avatars and full looks', () => {
  const { normalizeChickenConfig } = loadTs('lib/chicken/config.ts')
  const { defaultBabySkin } = loadTs('lib/chicken/baby.ts')
  const { breedRarity } = loadTs('lib/chicken/rarity.ts')
  for (const [id, name, baby] of [
    ['chi-tech', 'Chi Tech', 'creme'],
    ['chiridescense', 'Chiridescense', 'prata'],
    ['chy-gradients', 'Chy Gradients', 'caramelo'],
    ['asian-chic', 'Asian Chic', 'preto'],
    ['chigzhel', 'Chigzhel', 'creme'],
  ]) {
    assert.ok(LOOK_ART.BREEDS.some(b => b.id === id && b.cat === 'galinhas' && b.label === name))
    assert.equal(breedRarity(id), 'epica')
    const look = LOOK_ART.breedLook(id)
    assert.equal(defaultBabySkin(look), baby)
    assert.deepEqual(normalizeChickenConfig({ look }).look, look)
    const head = LOOK_ART.headSvg(look), face = LOOK_ART.art.face[id]
    assert.ok(head.includes(face.eye) && head.includes(face.pupil))
    const { body, wing } = LOOK_ART.layers(look)
    assert.equal(body + wing, LOOK_ART.compose(look))
    assert.ok(body.includes(LOOK_ART.art.wing[id].backSvg))
    for (const { id: slot } of LOOK_ART.SLOTS) {
      const mixed = { ...LOOK_ART.breedLook('caipira'), [slot]: id }
      assert.deepEqual(normalizeChickenConfig({ look: mixed }).look, mixed)
      const part = LOOK_ART.art[slot][id]
      const svg = part.svg ?? ''
      assert.ok(LOOK_ART.compose(mixed).includes(part.front?.shank ?? svg))
      for (const [, paint] of svg.matchAll(/url\(#([^)]+)\)/g)) {
        assert.ok(svg.includes(`id="${paint}"`), `${id} ${slot} must carry its own ${paint}`)
      }
      if (part.backSvg) {
        for (const [, paint] of part.backSvg.matchAll(/url\(#([^)]+)\)/g)) {
          assert.ok(part.backSvg.includes(`id="${paint}"`), `${id} ${slot}.backSvg must carry its own ${paint}`)
        }
      }
    }
  }
})

test('the chickens keep their own eyes, wing tip and bird legs', () => {
  for (const id of ['caipira', 'angola', 'onagadori', 'sedosa', 'polonesa', 'sebright', 'cemani', 'riso', 'chi-tech', 'chiridescense', 'chy-gradients', 'asian-chic', 'chigzhel']) {
    assert.ok(!LOOK_ART.art.face[id].ownEyes)
    assert.equal(LOOK_ART.art.wing[id].hand, undefined)
    assert.equal(LOOK_ART.art.legs[id].shape, undefined)
  }
})

const { CHICKEN_PARAMS, SCALE_BASE } = loadTs('lib/chicken/params.ts')
const { speciesParams } = loadTs('lib/chicken/species.ts')

test('one movement per species class: Pig is slow, heavy and stays on the ground; Ken is quick with one air jump', () => {
  const base = { ...CHICKEN_PARAMS }
  const pig = speciesParams('pig', base), fox = speciesParams('fox', base)
  assert.ok(pig.walkSpeed < fox.walkSpeed && fox.walkSpeed < base.walkSpeed)
  assert.ok(pig.walkSpeed * pig.runMultiplier < fox.walkSpeed * fox.runMultiplier && fox.walkSpeed * fox.runMultiplier < base.walkSpeed * base.runMultiplier)
  assert.ok(fox.acceleration > base.acceleration && fox.airControl > base.airControl)
  assert.equal(pig.airJumps, 0); assert.equal(pig.clingEnabled, false); assert.ok(pig.climbSpeed > 0); assert.equal(pig.flyFallDivisor, 1)
  assert.equal(fox.airJumps, 1); assert.equal(fox.clingEnabled, true); assert.ok(fox.flyFallDivisor > base.flyFallDivisor)
  assert.equal(base.clingEnabled, true); assert.equal(base.throwEnabled, true); assert.equal(pig.throwEnabled, true); assert.equal(fox.throwEnabled, true)
  assert.ok(pig.scale > fox.scale && fox.scale > base.scale)
  assert.equal(base.airJumps, 99)
})

test('Pig and Ken tuning is saved with the central config: factors over the chicken, jumps in the air set outright', () => {
  const { normalizeChickenConfig, defaultChickenConfig } = loadTs('lib/chicken/config.ts')
  const { defaultClasses, CLASS_FACTOR_KEYS } = loadTs('lib/chicken/species.ts')
  const d = defaultClasses()
  assert.equal(d.pig.factors.scale, 1.15); assert.equal(d.fox.factors.maxHp, 2); assert.equal(d.pig.airJumps, 0)
  assert.ok(!CLASS_FACTOR_KEYS.includes('airJumps') && CLASS_FACTOR_KEYS.includes('walkSpeed'))
  assert.deepEqual(normalizeChickenConfig({ params: {} }).classes, d, 'a config saved before has the code tuning')
  const c = normalizeChickenConfig({ params: {}, classes: { fox: { factors: { walkSpeed: 2, gravity: 99, bogus: 3 }, airJumps: 3.4 } } })
  assert.equal(c.classes.fox.factors.walkSpeed, 2); assert.equal(c.classes.fox.factors.gravity, 5); assert.equal(c.classes.fox.airJumps, 3)
  assert.equal(c.classes.fox.factors.bogus, undefined)
  const base = { ...CHICKEN_PARAMS }
  const fox = speciesParams('fox', base, c.classes)
  assert.equal(fox.walkSpeed, base.walkSpeed * 2); assert.equal(fox.airJumps, 3)
  assert.equal(speciesParams('pig', base, defaultChickenConfig().classes).maxHp, 300)
})

test('the size setting is rebased: 1 is the usual size, and a config saved before reads the same size', () => {
  assert.equal(SCALE_BASE, 0.5)
  assert.equal(CHICKEN_PARAMS.scale, 1)
  const { normalizeChickenConfig } = loadTs('lib/chicken/config.ts')
  assert.equal(normalizeChickenConfig({ params: { scale: 0.5 } }).params.scale, 1)
  assert.equal(normalizeChickenConfig({ params: { scale: 0.75 } }).params.scale, 1.5)
  assert.equal(normalizeChickenConfig({ params: { scale: 1.2, scaleBase: 0.5 } }).params.scale, 1.2)
})

test('the Filhote: a baby of each class with its own skins, and a music bar that makes it an adult again', () => {
  const store = {}
  global.window = { localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v } } }
  const B = loadTs('lib/chicken/baby.ts')
  const pig = LOOK_ART.breedLook('porco-hampshire'), ken = LOOK_ART.breedLook('raposa-feneco'), chi = LOOK_ART.breedLook('caipira')
  assert.equal(B.babyClassOf(pig), 'porco'); assert.equal(B.babyClassOf(ken), 'raposa'); assert.equal(B.babyClassOf(chi), 'galinha')
  assert.equal(B.babySkins('porco').length, 7); assert.equal(B.babySkins('raposa').length, 10)
  assert.equal(B.defaultBabySkin(pig), 'preto'); assert.equal(B.defaultBabySkin(ken), 'feneco'); assert.equal(B.defaultBabySkin(chi), 'amarelo')
  for (const look of [pig, ken, chi]) assert.ok(LOOK_ART.composeSet(B.babyArt(look, null)).length > 500)
  B.setBaby({ on: true, skin: 'malhado', bar: 0 })
  assert.equal(B.getBaby().on, true)
  assert.equal(B.feedBaby(4), false); assert.equal(B.getBaby().bar, 0.25)
  B.feedBaby(4); B.feedBaby(4)
  assert.equal(B.feedBaby(4), true, 'the 4th note makes it an adult')
  assert.equal(B.getBaby().on, false)
  assert.ok(JSON.parse(store['chickenchess:baby:v1']).on === false)
  delete global.window
})

test('Pig and Ken arms bend at the elbow to reach a hand point, never stretching; items say which hand holds', () => {
  const { reach } = loadTs('lib/chicken/arm-rig.ts')
  const { DEFAULT_ITEMS } = loadTs('lib/pigchicken/items.ts')
  const { staffPose } = loadTs('lib/pigchicken/staff-pose.ts')
  for (const id of ['porco-rosa', 'raposa-vermelha']) {
    const arms = LOOK_ART.art.wing[id].arms
    assert.ok(arms && arms.front && arms.back, id)
    for (const a of [arms.front, arms.back]) {
      const near = reach(a, a.rest[0], a.rest[1])
      assert.ok(Math.hypot(near.wrist[0] - a.rest[0], near.wrist[1] - a.rest[1]) < 0.5, `${id} reaches its rest`)
      const far = reach(a, a.shoulder[0] + 500, a.shoulder[1])
      assert.ok(Math.hypot(far.wrist[0] - a.shoulder[0], far.wrist[1] - a.shoulder[1]) <= a.upper + a.fore, `${id} does not stretch`)
    }
  }
  const bat = DEFAULT_ITEMS.bat
  assert.equal(bat.swapHands, false); assert.equal(bat.grip2On, false)
  assert.equal(staffPose(bat).grip2, null)
  assert.deepEqual(staffPose({ ...bat, grip2On: true, grip2X: 30, grip2Y: 2 }).grip2, { x: 30, y: 2 })
})

test('items have Pontos per class: Pig and Ken use their own set when they have one, else Chi\'s', () => {
  const I = loadTs('lib/pigchicken/items.ts')
  const bat = I.DEFAULT_ITEMS.bat
  assert.deepEqual(bat.classPoints, {})
  assert.equal(I.classItem(bat, 'pig'), bat)
  const own = { ...I.pointsOf(bat), gripX: 33, swapHands: true }
  const withPig = { ...bat, classPoints: { pig: own } }
  assert.equal(I.classItem(withPig, 'pig').gripX, 33); assert.equal(I.classItem(withPig, 'pig').swapHands, true)
  assert.equal(I.classItem(withPig, 'fox').gripX, 33, 'Ken without his own takes Pig\'s'); assert.equal(I.classItem(withPig, 'chi').gripX, bat.gripX)
  const both = { ...bat, classPoints: { pig: own, fox: { ...own, gripX: 7 } } }
  assert.equal(I.classItem(both, 'fox').gripX, 7); assert.equal(I.classItem(both, 'pig').gripX, 33)
  assert.equal(I.pointClassOf('pig'), 'pig'); assert.equal(I.pointClassOf('fox'), 'fox'); assert.equal(I.pointClassOf('chicken'), 'chi')
  // saved and read back (the defaults file too), clamped to the panel's range
  const file = I.itemsDefaultsFile({ ...I.DEFAULT_ITEMS, bat: { ...withPig, classPoints: { pig: { ...own, gripY: 9999 } } } })
  assert.equal(file.bat.classPoints.pig.gripY, 9999)
  const problem = I.itemsFileProblem(file)
  assert.match(problem, /bat\.classPoints/)
  const ok = I.itemsDefaultsFile({ ...I.DEFAULT_ITEMS, bat: withPig })
  assert.equal(I.itemsFileProblem(ok), null)
})

test('each class has its own hit-area: saved with the central config, the box follows the facing and the scale', () => {
  const { defaultFrames, normalizeFrames, bodyBox, frameClassOf } = loadTs('lib/chicken/body-frame.ts')
  const { normalizeChickenConfig } = loadTs('lib/chicken/config.ts')
  // the boxes the game always used
  assert.deepEqual(bodyBox(defaultFrames(), 'chicken', 100, 500, 1, 1), { l: 55, r: 145, t: 300, b: 500 })
  assert.equal(frameClassOf('pig'), 'pig'); assert.equal(frameClassOf('fox'), 'ken'); assert.equal(frameClassOf('chick'), 'baby'); assert.equal(frameClassOf(undefined), 'chi')
  // broken values fall back, out-of-range ones are clamped
  const f = normalizeFrames({ pig: { w: 160, h: 'x', x: 20, y: 10, bar: 9999 } })
  assert.deepEqual(f.pig, { w: 160, h: 200, x: 20, y: 10, bar: 600 })
  assert.deepEqual(f.chi, defaultFrames().chi)
  // forward shift flips with the facing; everything scales
  assert.deepEqual(bodyBox(f, 'pig', 0, 0, 2, 1), { l: -120, r: 200, t: -420, b: -20 })
  assert.deepEqual(bodyBox(f, 'pig', 0, 0, 2, -1), { l: -200, r: 120, t: -420, b: -20 })
  // old saved configs have none: the defaults
  assert.deepEqual(normalizeChickenConfig({ params: {}, look: {} }).frames, defaultFrames())
})

test('the inventory limits per category are counts of each class (Personagem → Inventário)', () => {
  const { speciesParams, defaultClasses, CLASS_FACTOR_KEYS } = loadTs('lib/chicken/species.ts')
  const { CHICKEN_PARAMS } = loadTs('lib/chicken/params.ts')
  const { normalizeChickenConfig } = loadTs('lib/chicken/config.ts')
  assert.deepEqual([CHICKEN_PARAMS.invInstruments, CHICKEN_PARAMS.invWeapons, CHICKEN_PARAMS.invUtilities], [30, 30, 30])
  for (const k of ['invInstruments', 'invWeapons', 'invUtilities']) assert.ok(!CLASS_FACTOR_KEYS.includes(k), k)
  const d = defaultClasses()
  assert.equal(d.pig.invWeapons, 30); assert.equal(d.fox.invInstruments, 30); assert.equal(d.pig.airJumps, 0)
  const c = normalizeChickenConfig({ params: { invWeapons: 4 }, classes: { pig: { factors: {}, invInstruments: 2.6, invUtilities: 99 }, fox: { airJumps: 1 } } })
  assert.equal(c.classes.pig.invInstruments, 3); assert.equal(c.classes.pig.invUtilities, 30); assert.equal(c.classes.pig.invWeapons, 30)
  const base = { ...CHICKEN_PARAMS, ...c.params }
  assert.equal(speciesParams('chicken', base, c.classes).invWeapons, 4)
  const pig = speciesParams('pig', base, c.classes)
  assert.deepEqual([pig.invInstruments, pig.invWeapons, pig.invUtilities], [3, 30, 30])
})

test('the Filhote has its own column (the chick class): factors, one of each inventory category, and its limits', () => {
  const { speciesParams, defaultClasses, CHICK_FACTORS, CLASS_IDS } = loadTs('lib/chicken/species.ts')
  const { CHICKEN_PARAMS } = loadTs('lib/chicken/params.ts')
  const { normalizeChickenConfig } = loadTs('lib/chicken/config.ts')
  assert.deepEqual(CLASS_IDS, ['pig', 'fox', 'human', 'chick'])
  const d = defaultClasses()
  assert.equal(d.chick.factors.scale, CHICK_FACTORS.scale); assert.equal(d.chick.factors.maxHp, 1)
  assert.deepEqual([d.chick.invInstruments, d.chick.invWeapons, d.chick.invUtilities], [3, 3, 3])
  const chick = speciesParams('chick', CHICKEN_PARAMS)
  assert.equal(chick.walkSpeed, CHICKEN_PARAMS.walkSpeed * CHICK_FACTORS.walkSpeed); assert.equal(chick.invWeapons, 3); assert.equal(chick.volume, 0)
  // an older saved configuration (no Filhote column) gets the code's
  const c = normalizeChickenConfig({ params: { babyMute: false }, classes: { pig: { factors: {} } } })
  assert.equal(c.classes.chick.factors.jumpHeight, CHICK_FACTORS.jumpHeight)
  c.classes.chick.factors.walkSpeed = 2
  const base = { ...CHICKEN_PARAMS, ...c.params, volume: 0.5 }
  const tuned = speciesParams('chick', base, c.classes)
  assert.equal(tuned.walkSpeed, base.walkSpeed * 2); assert.equal(tuned.volume, 0.5, 'clucks with Sem cacarejo off')
  // the limits' defaults: all on but the quick blow (it came back) and the staffs (24/11: Kids take any item); throwing moved to Arremesso → Habilidade ativada (on for all species)
  assert.deepEqual(['babyImmortal', 'babyDropItems', 'babyNoStaffs', 'babyOneCage', 'babyNoMelee', 'babyPiu', 'babyMute', 'babyMineHands'].map(k => CHICKEN_PARAMS[k]), [true, true, false, true, false, true, true, true])
  assert.equal(chick.throwEnabled, true); assert.equal(chick.clingEnabled, true)
  // legacy saved Pig config with climbSpeed = 0 and no clingEnabled keeps Agarrar off and restores Pig's climbSpeed factor so enabling Agarrar works right away
  const legacyPig = normalizeChickenConfig({ params: {}, classes: { pig: { factors: { climbSpeed: 0 } } } })
  assert.equal(legacyPig.classes.pig.clingEnabled, false)
  assert.ok(legacyPig.classes.pig.factors.climbSpeed > 0)
})

test('how far back the head stays walking is a parameter; the Kids lean back much less', () => {
  const { speciesParams } = loadTs('lib/chicken/species.ts')
  const { CHICKEN_PARAMS } = loadTs('lib/chicken/params.ts')
  assert.equal(CHICKEN_PARAMS.headLag, 0.7)
  const kid = speciesParams('chick', CHICKEN_PARAMS)
  assert.ok(Math.abs(kid.headLag - 0.7 * 0.26) < 1e-9)
  assert.ok(Math.asin(kid.headLag) * 180 / Math.PI < 20, 'under 20° back')
})

test('the hit-area per pose: a pose without its own frame is the standing one; on a wall the frame turns', () => {
  const { defaultFrames, normalizeFrames, bodyBox, frameFor, withFrame, poseOf, effectiveFrames, barPoint } = loadTs('lib/chicken/body-frame.ts')
  assert.equal(poseOf('crouch', true), 'crouch'); assert.equal(poseOf('slide', true), 'crouch')
  assert.equal(poseOf('brood', true), 'brood'); assert.equal(poseOf('shockingPrepare', true), 'brood')
  assert.equal(poseOf('jump', false), 'air'); assert.equal(poseOf('seat', true), 'seat')
  assert.equal(poseOf('cling', true, 0), 'cling'); assert.equal(poseOf('brood', true, Math.PI / 2), 'cling'); assert.equal(poseOf('idle', true), 'stand')
  let f = defaultFrames()
  assert.deepEqual(frameFor(f, 'pig', 'brood'), frameFor(f, 'pig', 'stand'))
  f = withFrame(f, 'pig', 'brood', { w: 120, h: 110, x: 5, y: 0, bar: 160 })
  assert.deepEqual(bodyBox(f, 'pig', 0, 0, 1, 1, 'brood'), { l: -55, r: 65, t: -110, b: 0 })
  assert.deepEqual(bodyBox(f, 'pig', 0, 0, 1, 1, 'stand'), { l: -45, r: 45, t: -200, b: 0 })
  // saved and read back; "Igual a Em pé" removes it
  const back = normalizeFrames(JSON.parse(JSON.stringify(f)))
  assert.deepEqual(back.pig.poses.brood, { w: 120, h: 110, x: 5, y: 0, bar: 160 })
  assert.equal(withFrame(back, 'pig', 'brood', null).pig.poses, undefined)
  // the confirmation compares what the game uses
  assert.deepEqual(effectiveFrames(defaultFrames()).chi.poses.air, frameFor(defaultFrames(), 'chi', 'stand'))
  // on a wall to her right (angle -90°) the frame lies along the wall's normal: away from it, to the left
  const wall = bodyBox(defaultFrames(), 'chicken', 100, 100, 1, 1, 'cling', -Math.PI / 2)
  assert.ok(Math.abs(wall.r - 100) < 1e-9 && Math.abs(wall.l + 100) < 1e-9 && Math.abs(wall.t - 55) < 1e-9 && Math.abs(wall.b - 145) < 1e-9, JSON.stringify(wall))
  const bar = barPoint(defaultFrames(), 'chicken', 0, 0, 1, 'stand')
  assert.deepEqual(bar, { x: 0, y: -240 })
})

test('the body is as tall as the box of the pose she is in: crouching or brooding smaller lets her through narrow passages', () => {
  const { defaultFrames, withFrame, bodyHeight } = loadTs('lib/chicken/body-frame.ts')
  const base = defaultFrames()
  // without boxes of their own every pose is the standing one, 200 tall
  for (const st of ['idle', 'crouch', 'brood', 'jump']) assert.equal(bodyHeight(base, 'chicken', st, st !== 'jump'), 200)
  const small = withFrame(withFrame(base, 'chi', 'crouch', { w: 90, h: 24, x: 0, y: 0, bar: 120 }), 'chi', 'brood', { w: 90, h: 40, x: 0, y: 6, bar: 120 })
  assert.equal(bodyHeight(small, 'chicken', 'crouch', true), 24)
  assert.equal(bodyHeight(small, 'chicken', 'slide', true), 24)
  // the top of the box: its lift plus its height
  assert.equal(bodyHeight(small, 'chicken', 'brood', true), 46)
  assert.equal(bodyHeight(small, 'chicken', 'walk', true), 200)
  // in the air she is no longer crouching; another class keeps its own boxes
  assert.equal(bodyHeight(small, 'chicken', 'crouch', false), 200)
  assert.equal(bodyHeight(small, 'pig', 'crouch', true), 200)
})

test('the Vestiário shop sells up to Épica, a breed for the sum of its missing parts, and keeps what was bought', () => {
  const { SKIN_PRICE, shopPrice, shopKey, buySkins, getBought } = loadTs('lib/chicken/skin-shop.ts')
  assert.equal(SKIN_PRICE.lendaria, null)
  for (const r of ['comum', 'incomum', 'rara', 'epica']) assert.ok(SKIN_PRICE[r] > 0, r)
  assert.ok(SKIN_PRICE.comum < SKIN_PRICE.incomum && SKIN_PRICE.incomum < SKIN_PRICE.rara && SKIN_PRICE.rara < SKIN_PRICE.epica)
  assert.equal(shopPrice([{ slot: 'legs', variant: 'angola', rarity: 'incomum' }, { slot: 'comb', variant: 'angola', rarity: 'rara' }]), SKIN_PRICE.incomum + SKIN_PRICE.rara)
  assert.equal(shopPrice([{ slot: 'comb', variant: 'angola', rarity: 'rara' }, { slot: 'beak', variant: 'onagadori', rarity: 'lendaria' }]), null)
  assert.equal(shopPrice([]), null)
  // one part at a time: buying the Angola's legs does not unlock its comb
  buySkins([shopKey('legs', 'angola')])
  assert.ok(getBought().has('legs:angola'))
  assert.ok(!getBought().has('comb:angola'))
})

test('the people keep their Brazilian names in every language', () => {
  const names = { 'humano-mulher': 'Muié', 'humano-homem': 'Homi', 'humano-menina': 'Minina', 'humano-menino': 'Minino' }
  const messages = require('../lib/locales/messages/chicken.json')
  for (const [id, name] of Object.entries(names)) {
    assert.equal(LOOK_ART.BREEDS.find(b => b.id === id).label, name)
    assert.equal(LOOK_ART.BREEDS.find(b => b.id === `${id}-zumbi`).label, `${name} zumbi`)
    for (const key of [name, `${name} zumbi`]) for (const v of Object.values(messages[key])) assert.equal(v, key)
  }
})

test('wardrobe choices survive breed changes and older saves default to no accessories', () => {
  const { accessoriesOf, toggleAccessory, wornAccessory } = loadTs('lib/chicken/accessories.ts')
  const { normalizeChickenConfig } = loadTs('lib/chicken/config.ts')
  const { lookOwned } = loadTs('lib/chicken/unlocks.ts')
  const plain = LOOK_ART.breedLook('caipira')
  assert.deepEqual(normalizeChickenConfig({ look: { hat: 1, glasses: 'invalid', shoes: '__proto__' } }).look, plain)
  const chosen = { hat: 'chef', glasses: 'itu', shoes: 'rain' }
  const dressed = { ...plain, ...chosen }
  assert.deepEqual(normalizeChickenConfig({ look: dressed }).look, dressed)
  assert.deepEqual(accessoriesOf(LOOK_ART.breedLook('raposa-vermelha', dressed)), chosen)
  assert.ok(lookOwned(dressed, false, new Set()))
  assert.deepEqual(toggleAccessory(dressed, 'shoes', 'rain'), { ...dressed, shoes: 'none' })
  const pig = LOOK_ART.breedLook('porco-capitalista')
  assert.equal(wornAccessory(pig, 'hat'), 'topHat')
  assert.equal(wornAccessory(pig, 'glasses'), 'monocle')
  const shades = toggleAccessory(pig, 'glasses', 'matrix')
  assert.equal(LOOK_ART.resolve(shades).wattle.svg, '')
  assert.equal(wornAccessory(toggleAccessory(shades, 'glasses', 'matrix'), 'glasses'), 'none')
  assert.equal(wornAccessory(pig, 'hat', true), 'none')
})

test('all 24 accessories render on every breed and its Kids without mutating the base art', () => {
  const { ACCESSORIES } = loadTs('lib/chicken/accessories.ts')
  const { babyArt } = loadTs('lib/chicken/baby.ts')
  assert.deepEqual([ACCESSORIES.hat.length, ACCESSORIES.glasses.length, ACCESSORIES.shoes.length], [10, 8, 6])
  for (const { id } of LOOK_ART.BREEDS) {
    const plain = LOOK_ART.breedLook(id)
    const before = LOOK_ART.compose(plain)
    for (const [key, items] of Object.entries(ACCESSORIES)) {
      for (const item of items) {
        const look = { ...plain, [key]: item.id }
        for (const parts of [LOOK_ART.resolve(look), babyArt(look, null)]) {
          const svg = LOOK_ART.composeSet(parts)
          assert.doesNotMatch(svg, /NaN|undefined|Infinity/, id + ' ' + item.id)
          const piece = key === 'shoes' ? parts.outfit.shoes.F.foot : parts.outfit.head
          assert.ok(piece.length > 0 && svg.includes(piece), id + ' ' + item.id)
        }
      }
    }
    assert.equal(LOOK_ART.compose(plain), before)
  }
})

test('only the tall boots grow 25% above the sole, except on Pig and piglets', () => {
  const { babyArt } = loadTs('lib/chicken/baby.ts')
  const { ACCESSORIES, dressArt } = loadTs('lib/chicken/accessories.ts')
  const { playerChickArt } = loadTs('lib/chicken/chick-art.ts')
  for (const id of ['caipira', 'raposa-vermelha', 'humano-homem', 'humano-mulher', 'porco-rosa']) {
    for (const { id: shoes } of ACCESSORIES.shoes) {
      const look = { ...LOOK_ART.breedLook(id), shoes }
      const chick = dressArt(playerChickArt('#123456'), look, true)
      for (const art of [LOOK_ART.resolve(look), babyArt(look, null), chick]) {
        const grow = (id !== 'porco-rosa' || art === chick) && ['work', 'rain'].includes(shoes)
        for (const { shaft, foot } of Object.values(art.outfit.shoes)) {
          const [width, height] = shaft.match(/scale\(([^)]+)\)/)[1].split(' ').map(Number)
          assert.equal(height, width * (grow ? 1.25 : 1))
          assert.ok(foot.includes('scale(' + width + ')'))
        }
      }
    }
  }
})
