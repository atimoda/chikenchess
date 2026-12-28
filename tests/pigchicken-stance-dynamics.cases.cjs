// Dinâmica pelo estado do boneco (lib/pigchicken/stance-dynamics.ts): her stance from the engine's state, the
// dynamics, each instrument's table (its saving and its limits) and what the combat does with them.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const S = loadTs('lib/pigchicken/stance-dynamics.ts')
const I = loadTs('lib/pigchicken/items.ts')
const { deepDiff, deepOver } = loadTs('lib/pigchicken/patio-tuning.ts')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS } = I

const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, msg ?? `${a} ≈ ${b}`)

test('the dynamics: eight of them, louder each, Forte the loudness an instrument had before', () => {
  assert.deepEqual([...S.DYNAMICS], ['ppp', 'pp', 'p', 'mp', 'mf', 'f', 'ff', 'fff'])
  const v = S.DYNAMICS.map(d => S.DYNAMIC_VEL[d])
  assert.ok(v.every((x, i) => i === 0 || x > v[i - 1]))
  assert.equal(S.DYNAMIC_VEL.fff, 1)
  assert.equal(S.dynamicGain('f'), 1)
  assert.ok(S.dynamicGain('mp') < 1 && S.dynamicGain('fff') > 1)
  assert.equal(S.DYNAMIC_NAMES.ppp, 'Pianississimo')
  assert.equal(S.DYNAMIC_NAMES.fff, 'Fortississimo')
  assert.ok(S.isDynamic('mf') && !S.isDynamic('sfz'))
})

test('her stance: from the engine\'s state, her speed and Correr held', () => {
  const of = (state, vx = 0, vy = 0, run = false) => S.stanceOf({ state, vx, vy }, run)
  assert.equal(of('brood'), 'brood')
  assert.equal(of('brood', 80), 'brood')
  assert.equal(of('shockingPrepare'), 'brood')
  assert.equal(of('crouch'), 'crouch')
  // Correr held standing still crouches her (lib/chicken/motion-state.ts): still crouched, not running
  assert.equal(of('crouch', 0, 0, true), 'crouch')
  assert.equal(of('crouch', 60), 'crouchWalk')
  assert.equal(of('crouch', -60, 0, true), 'crouchRun')
  assert.equal(of('slide', 400), 'slide')
  assert.equal(of('idle'), 'idle')
  assert.equal(of('lookUp'), 'idle')
  assert.equal(of('cling'), 'idle')
  assert.equal(of('walk', 100), 'walk')
  assert.equal(of('run', 300, 0, true), 'run')
  assert.equal(of('jump', 0, -200), 'jump')
  assert.equal(of('fastFall', 0, 600), 'jump')
  // Pular held in the air: flying on the way up, gliding on the way down
  assert.equal(of('fly', 0, -200), 'fly')
  assert.equal(of('fly', 0, 0), 'fly')
  assert.equal(of('fly', 0, 80), 'glide')
  assert.equal(S.stanceOf({ state: 'fly', vx: 0 }), 'fly', 'no vertical speed given counts as going up')
})

test('sitting, the binds say the stance as if she moved', () => {
  const b = o => ({ ...S.NO_MOVES, ...o })
  assert.equal(S.bindStance(b({}), 0), 'idle')
  assert.equal(S.bindStance(b({ walk: true }), 0), 'walk')
  assert.equal(S.bindStance(b({ run: true }), 0), 'run')
  assert.equal(S.bindStance(b({ brood: true }), 0), 'brood')
  assert.equal(S.bindStance(b({ brood: true, walk: true }), 0), 'brood')
  assert.equal(S.bindStance(b({ crouch: true }), 0), 'crouch')
  assert.equal(S.bindStance(b({ crouch: true, brood: true }), 0), 'crouch')
  assert.equal(S.bindStance(b({ crouch: true, walk: true }), 0), 'crouchWalk')
  assert.equal(S.bindStance(b({ crouch: true, walk: true, run: true }), 0), 'crouchRun')
  assert.equal(S.bindStance(b({ jump: true }), 0.1), 'jump')
  assert.equal(S.bindStance(b({ jump: true, brood: true }), S.SEATED_FLY_AFTER), 'fly')
})

test('every stance is as loud: the general rule is Forte in all of them; the Violão plays more notes brooding and crouched', () => {
  for (const s of S.STANCES) assert.equal(S.DEFAULT_STANCE_DYNAMICS[s], 'f', s)
  // (the winds with no volume by distance and a stronger recorded layer stay between the two: Mezzo-forte, all of them)
  const even = { trombone: 'mf', basstrombone: 'mf', didgeridoo: 'mf' }
  for (const id of [...I.INSTRUMENT_IDS, ...I.FIXED_IDS]) for (const s of S.STANCES) assert.equal(DEFAULT_ITEMS[id].stances[s].dyn, even[id] ?? 'f', `${id} ${s}`)
  assert.deepEqual(DEFAULT_ITEMS.guitar.stances.brood.set, [{ key: 'pellets', value: 3 }, { key: 'int2', value: 4 }, { key: 'int3', value: 9 }, { key: 'chordType', value: 11 }])
  assert.deepEqual(DEFAULT_ITEMS.guitar.stances.crouch.set, [{ key: 'pellets', value: 2 }, { key: 'int2', value: 9 }, { key: 'chordType', value: 3 }])
  assert.deepEqual(DEFAULT_ITEMS.flute.stances.brood.set, [])
  // each item has a table of its own
  assert.notEqual(DEFAULT_ITEMS.flute.stances, DEFAULT_ITEMS.sax.stances)
  assert.notEqual(DEFAULT_ITEMS.flute.stances.idle, DEFAULT_ITEMS.sax.stances.idle)
  // every number a stance may change is one of the Itens panel's
  for (const k of S.STANCE_PARAMS) assert.ok(I.stanceParamMeta(k), k)
})

test('a stance\'s numbers go over the instrument\'s own', () => {
  const g = DEFAULT_ITEMS.guitar
  assert.equal(S.stanceItem(g, 'idle'), g, 'none: the item itself')
  assert.equal(S.stanceItem(g, 'brood').pellets, 3)
  assert.equal(S.stanceItem(g, 'brood').strum, g.strum)
  let set = S.withStanceSet([], 'noteLen', 0.2)
  set = S.withStanceSet(set, 'pellets', 3)
  assert.deepEqual(set, [{ key: 'pellets', value: 3 }, { key: 'noteLen', value: 0.2 }], 'in the order of STANCE_PARAMS')
  assert.deepEqual(S.withStanceSet(set, 'pellets', 5), [{ key: 'pellets', value: 5 }, { key: 'noteLen', value: 0.2 }])
  assert.deepEqual(S.withStanceSet(set, 'pellets', undefined), [{ key: 'noteLen', value: 0.2 }])
})

test('a saved table is checked: unknown dynamics and numbers are dropped, the others clamped', () => {
  const file = I.itemsDefaultsFile(DEFAULT_ITEMS)
  assert.equal(I.itemsFileProblem(file), null)
  const stances = structuredClone(file.flute.stances)
  stances.idle = { dyn: 'fff', set: [{ key: 'pellets', value: 99 }, { key: 'mag', value: 3 }, { key: 'noteLen', value: 0.5 }, { key: 'noteLen', value: 0.2 }] }
  stances.run = { dyn: 'sfz', set: 'nope' }
  const out = I.itemsOver({ flute: { stances } }).flute.stances
  assert.equal(out.idle.dyn, 'fff')
  assert.deepEqual(out.idle.set, [{ key: 'pellets', value: 16 }, { key: 'noteLen', value: 0.2 }])
  assert.equal(out.run.dyn, 'f', 'an unknown dynamic keeps the default')
  assert.deepEqual(out.run.set, [])
  assert.match(I.itemsFileProblem({ flute: { stances } }), /flute\.stances/)
  // what the file gives is valid as it is
  assert.equal(I.itemsFileProblem(I.itemsDefaultsFile(I.itemsOver({ flute: { stances } }))), null)
  // an item saved before the dynamics takes the code's table
  assert.deepEqual(I.itemsOver({ guitar: { pellets: 2 } }).guitar.stances, DEFAULT_ITEMS.guitar.stances)
})

test('the panels\' saved levels keep a number added to a stance and one taken out of it', () => {
  const base = I.itemsDefaultsFile(DEFAULT_ITEMS)
  const mine = structuredClone(base)
  mine.flute.stances.jump.set = [{ key: 'pellets', value: 3 }]
  mine.flute.stances.jump.dyn = 'fff'
  mine.guitar.stances.brood.set = []
  const diff = deepDiff(base, mine)
  assert.deepEqual(Object.keys(diff).sort(), ['flute', 'guitar'])
  const back = I.itemsOver(deepOver(base, diff))
  assert.deepEqual(back.flute.stances.jump, { dyn: 'fff', set: [{ key: 'pellets', value: 3 }] })
  assert.deepEqual(back.guitar.stances.brood.set, [])
  assert.deepEqual(back.guitar.stances.crouch.set, DEFAULT_ITEMS.guitar.stances.crouch.set)
})

test('a sheet saved when the stances set the loudness takes the new table where nobody changed it', () => {
  const old = (id, sets = {}, dyns = {}) => ({ [id]: { ...I.itemsDefaultsFile(DEFAULT_ITEMS)[id], stances: Object.fromEntries(S.STANCES.map(s => [s, { dyn: dyns[s] ?? S.OLD_STANCE_DYNAMICS[s], set: sets[s] ?? [] }])) } })
  assert.deepEqual(I.itemsOver(old('sax')).sax.stances, DEFAULT_ITEMS.sax.stances)
  assert.deepEqual(I.itemsOver(old('oboe', {}, { brood: 'pp' })).oboe.stances, DEFAULT_ITEMS.oboe.stances)
  const pair = [{ key: 'pellets', value: 2 }, { key: 'int2', value: 5 }], shell = [{ key: 'pellets', value: 3 }, { key: 'int2', value: 2 }, { key: 'int3', value: 6 }]
  assert.deepEqual(I.itemsOver(old('harpejji', { brood: shell, crouch: pair })).harpejji.stances, DEFAULT_ITEMS.harpejji.stances)
  // what someone changed stays: a dynamic, or the numbers of a stance
  const mine = I.itemsOver(old('sax', { brood: [{ key: 'pellets', value: 3 }] }, { slide: 'pp' })).sax.stances
  assert.equal(mine.slide.dyn, 'pp')
  assert.deepEqual(mine.brood, { dyn: 'f', set: [{ key: 'pellets', value: 3 }] })
  assert.deepEqual(mine.glide, DEFAULT_ITEMS.sax.stances.glide)
  // and one saved since is kept as it is, its softer stances too
  const now = I.itemsDefaultsFile(DEFAULT_ITEMS)
  now.sax.stances.brood = { dyn: 'ppp', set: [] }
  assert.deepEqual(I.itemsOver({ sax: now.sax }).sax.stances.brood, { dyn: 'ppp', set: [] })
})

test('what each class plays by the stance: two notes crouched, the low register brooding, a wide vibrato gliding', () => {
  const val = (id, s, k) => DEFAULT_ITEMS[id].stances[s].set.find(e => e.key === k)?.value
  for (const id of ['harp', 'keys', 'hangdrum', 'marimbula', 'harpejji', 'guitar']) {
    const ints = ['crouch', 'crouchWalk', 'crouchRun'].map(s => { assert.equal(val(id, s, 'pellets'), 2, `${id} ${s}`); return val(id, s, 'int2') })
    assert.equal(new Set(ints).size, 3, `${id}: another interval still, walking and running`)
  }
  for (const id of ['sax', 'clarinet', 'oboe', 'bassoon', 'trumpet', 'horn', 'cimbasso']) assert.equal(val(id, 'brood', 'octave'), DEFAULT_ITEMS[id].octave - 1, id)
  for (const id of ['flute', 'tripleflute', 'sax', 'clarinet', 'oboe', 'bassoon', 'harmonica', 'violin']) assert.ok(val(id, 'glide', 'vibratoDepth') > DEFAULT_ITEMS[id].vibratoDepth, id)
  // getting around changes nothing (but the Violão's Acorde, which only its horizontal scale plays, and the Baixo elétrico's Galope running)
  for (const id of I.INSTRUMENT_IDS.filter(id => id !== 'handsynth')) for (const s of ['idle', 'walk', 'run']) assert.deepEqual(DEFAULT_ITEMS[id].stances[s].set.filter(e => e.key !== 'chordType' && !(id === 'ebass' && s === 'run' && e.key === 'gallop')), [], `${id} ${s}`)
  // the winds play one note in every stance (but the Harmônica, whose holes are chords)
  for (const id of ['flute', 'sax', 'clarinet', 'oboe', 'bassoon', 'trumpet', 'horn', 'trombone', 'iberian']) for (const s of S.STANCES) assert.equal(val(id, s, 'pellets'), undefined, `${id} ${s}`)
})

test('the debug line: only what the stance changes on the instrument, and what Correr and Agachar do by themselves', () => {
  const L = loadTs('lib/pigchicken/stance-labels.ts')
  const t = (text, v = {}) => text.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? k)
  const now = o => ({ run: false, mute: 0, valve: 0, toot: false, dynamic: 'f', ...o })
  const { guitar, sax, balalaika, flute } = DEFAULT_ITEMS
  assert.deepEqual(L.stanceModifiers(guitar, 'idle', now(), t), [])
  assert.equal(L.stanceModifiers(guitar, 'crouch', now(), t).length, 2)
  assert.match(L.stanceModifiers(sax, 'brood', now(), t).join(), /-1/)
  assert.deepEqual(L.stanceModifiers(flute, 'run', now({ run: true }), t), [])
  assert.deepEqual(L.stanceModifiers(balalaika, 'run', now({ run: true }), t), ['arpejo em dobro'])
  assert.deepEqual(L.stanceModifiers(flute, 'crouch', now({ mute: 1, valve: 5, toot: true, dynamic: 'pp' }), t), ['surdina fechada', 'válvula: 5 semitons abaixo', 'Toot', 'Dinâmica: pp'])
  // a stance that repeats the instrument's own number changes nothing
  assert.deepEqual(L.stanceModifiers({ ...sax, octave: -1 }, 'brood', now(), t), [])
})

// ---------- in the combat ----------
// a table with a dynamic of its own in each stance (by default they are all as loud)
const LOUDER = Object.fromEntries(S.STANCES.map(s => [s, { dyn: S.OLD_STANCE_DYNAMICS[s], set: [] }]))
const input = (fire, pressed = fire, extra = {}) => ({ fire, firePressed: pressed, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...extra })
const QUIET = { quantize: false, spreadBase: 0, spreadMax: 0, spreadShot: 0, spreadMove: 0, spreadAir: 0, aimAssist: 0, tremolo: 0, rate: 20 }
// an instrument in hand (patch: its numbers), the notes it plays and the sounds it holds
function rig(item, patch = {}) {
  const c = createCombat(), played = [], held = []
  c.setItems({ ...DEFAULT_ITEMS, [item]: { ...DEFAULT_ITEMS[item], ...QUIET, ...patch } })
  c.give(item)
  c.setMusicOut({
    note: (voice, midi, at, len, vel) => { played.push({ voice, midi, vel }) },
    hold: (voice, midi, vib, vel) => {
      const h = { voice, midi, vel, vib, volumes: [], vibratos: [] }
      held.push(h)
      return { setPitch() {}, setVolume: v => h.volumes.push(v), setVibrato: v => h.vibratos.push(v), stop() {} }
    },
    drum: () => {},
  })
  c.setAimReach(1, 'point')
  const step = (body, fire, pressed = fire, extra) => c.step(0.016, { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0, ...body }, { x: 0, y: -40 }, { x: 20, y: -40 }, 0, input(fire, pressed, extra), [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
  // one note in a stance: Atirar pressed, then let go for long enough to play again
  const shot = (body, extra) => {
    played.length = 0
    step(body, true, true, extra)
    const out = played.slice()
    for (let k = 0; k < 30; k++) step(body, false, false, extra)
    return out
  }
  return { c, played, held, step, shot }
}

test('combat: the stance\'s dynamic sets how loud the note is', () => {
  const { c, shot } = rig('flute', { sustain: false, volMin: 1, volMax: 1, stances: LOUDER })
  const vel = (body, extra) => { const n = shot(body, extra); assert.equal(n.length, 1); return n[0].vel }
  const of = d => 0.75 * S.dynamicGain(d)
  near(vel({ state: 'idle' }), of('mp'))
  assert.equal(c.stance, 'idle')
  assert.equal(c.dynamic, 'mp')
  near(vel({ state: 'walk', vx: 100 }), of('mp'))
  near(vel({ state: 'run', vx: 300 }), of('mf'))
  near(vel({ state: 'brood' }), of('ppp'))
  near(vel({ state: 'crouch' }), of('pp'))
  near(vel({ state: 'crouch', vx: 60 }), of('mp'))
  near(vel({ state: 'crouch', vx: 60 }, { moves: { ...S.NO_MOVES, run: true } }), of('pp'))
  near(vel({ state: 'jump', grounded: false, vy: -100 }), of('f'))
  near(vel({ state: 'fly', grounded: false, vy: -100 }), of('ff'))
  near(vel({ state: 'fly', grounded: false, vy: 60 }), of('p'))
  near(vel({ state: 'slide', vx: 400 }), of('fff'))
  assert.equal(c.dynamic, 'fff')
})

test('combat: the dynamic adds to the Volume pela distância, it does not replace it', () => {
  const { c, shot } = rig('flute', { sustain: false, volMin: 0.4, volMax: 1, stances: LOUDER })
  const at = (reach, body) => { c.setAimReach(reach, 'point'); return shot(body)[0].vel }
  const farIdle = at(1, { state: 'idle' }), nearIdle = at(0, { state: 'idle' })
  const farSlide = at(1, { state: 'slide', vx: 400 }), nearSlide = at(0, { state: 'slide', vx: 400 })
  near(nearIdle / farIdle, 0.4, 'the aim\'s distance still counts, at any dynamic')
  near(nearSlide / farSlide, 0.4)
  near(farSlide / farIdle, S.dynamicGain('fff') / S.dynamicGain('mp'), 'and the stance at any distance')
  near(farIdle, 0.75 * S.dynamicGain('mp'))
})

test('combat: an instrument\'s own table, and the numbers a stance changes', () => {
  const stances = structuredClone(DEFAULT_ITEMS.flute.stances)
  stances.idle.dyn = 'fff'
  stances.run = { dyn: 'ppp', set: [{ key: 'pellets', value: 3 }] }
  const flute = rig('flute', { sustain: false, volMin: 1, volMax: 1, stances })
  const still = flute.shot({ state: 'idle' })
  assert.equal(still.length, 1)
  near(still[0].vel, 0.75 * S.dynamicGain('fff'))
  const running = flute.shot({ state: 'run', vx: 300 })
  assert.equal(running.length, 3, 'three notes at once running')
  near(running[0].vel, 0.75 * S.dynamicGain('ppp'))
  assert.equal(flute.c.def().pellets, 3, 'the item she holds is the stance\'s')
  // the Violão of the game, plucked: one note standing, two crouched, three brooding (tests/pigchicken-guitar.cases.cjs)
  const guitar = rig('guitar', { sustain: false })
  assert.equal(guitar.shot({ state: 'idle' }).length, 1)
  assert.equal(guitar.shot({ state: 'crouch' }).length, 2)
  assert.equal(guitar.shot({ state: 'brood' }).length, 3)
  // a weapon has no dynamics
  const pistol = rig('pistol')
  pistol.step({ state: 'slide', vx: 400 }, true)
  assert.equal(pistol.c.dynamic, null)
})

test('combat: a held note swells and fades with her stance while it rings', () => {
  const { held, step } = rig('trumpet', { volMin: 1, volMax: 1, stances: LOUDER })
  step({ state: 'idle' }, true, true)
  assert.equal(held.length, 1)
  near(held[0].vel, 0.75 * S.dynamicGain('mp'))
  step({ state: 'idle' }, true, false)
  assert.deepEqual(held[0].volumes, [], 'nothing changes while she stays as she is')
  step({ state: 'jump', grounded: false, vy: -100 }, true, false)
  near(held[0].volumes.at(-1), S.dynamicGain('f') / S.dynamicGain('mp'))
  step({ state: 'slide', vx: 400 }, true, false)
  near(held[0].volumes.at(-1), S.dynamicGain('fff') / S.dynamicGain('mp'))
  step({ state: 'idle' }, true, false)
  near(held[0].volumes.at(-1), 1)
  assert.equal(held.length, 1, 'the same note all along')
})

test('combat: the violin\'s bow follows the stance too', () => {
  const { held, step } = rig('violin', { volMin: 1, volMax: 1, arp: 'slide', stances: LOUDER })
  step({ state: 'idle' }, true, true)
  assert.equal(held.length, 1)
  near(held[0].volumes.at(-1), S.dynamicGain('mp'))
  step({ state: 'slide', vx: 400 }, true, false)
  near(held[0].volumes.at(-1), S.dynamicGain('fff'))
})

test('combat: a held note takes on the vibrato of her stance, and lets it go; its loudness and pitch stay', () => {
  const { held, step } = rig('clarinet', { volMin: 1, volMax: 1, volumeGrow: 0 })
  const own = DEFAULT_ITEMS.clarinet.vibratoDepth
  step({ state: 'fly', grounded: false, vy: -100 }, true, true)
  assert.equal(held[0].vib.depth, own)
  for (let k = 0; k < 5; k++) step({ state: 'fly', grounded: false, vy: 60 }, true, false)
  assert.deepEqual(held[0].vibratos.map(v => [v.depth, v.rate]), [[28, 4]], 'once, when she starts to come down')
  for (let k = 0; k < 5; k++) step({ state: 'idle' }, true, false)
  assert.equal(held[0].vibratos.at(-1).depth, own)
  assert.equal(held.length, 1, 'the same note all along')
  assert.ok(held[0].volumes.every(v => Math.abs(v - 1) < 1e-9))
})

test('combat: the notes of a Teclado\'s chord share one burst\'s harmony', () => {
  // (one blast against a bird at the end of the line: its size does not grow with the chord)
  const burst = state => {
    const { c, step } = rig('keys', { explodeDamage: 45 })
    step({ state }, true, true)
    return { lines: c.tracers.length, blasts: c.shakes?.length, ring: c.def().ringNotes }
  }
  assert.equal(burst('idle').lines, 1)
  assert.equal(burst('crouch').lines, 2)
  assert.equal(burst('brood').lines, 3)
})
