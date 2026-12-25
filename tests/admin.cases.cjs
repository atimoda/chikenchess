const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const fsp = require('node:fs/promises')
const os = require('node:os')
const path = require('node:path')
const { loadTs } = require('./helpers/music.cjs')

const { isAdminUser } = loadTs('lib/admin/access.ts')
const { ADMIN_ENTRIES } = loadTs('lib/admin/catalog.ts')
const { validateAdminValue } = loadTs('lib/admin/validation.ts')

const root = path.resolve(__dirname, '..')
const json = name => JSON.parse(fs.readFileSync(path.join(root, 'data/ui', `${name}.json`), 'utf8'))
const entry = id => ADMIN_ENTRIES.find(item => item.id === id)

test('admin access requires application metadata and rejects spoofed profile fields', () => {
  assert.equal(isAdminUser({ app_metadata: { access_level: 'admin' }, is_anonymous: false }), true)
  for (const user of [null, undefined, { is_anonymous: true, app_metadata: { access_level: 'admin' } }, { is_anonymous: false, app_metadata: { access_level: 'user' } }, { is_anonymous: false, app_metadata: {}, user_metadata: { access_level: 'admin' } }, { is_anonymous: false, user_metadata: { access_level: 'admin' } }]) assert.equal(isAdminUser(user), false)
})

test('all admin catalog files validate against their current authoritative data', () => {
  for (const item of ADMIN_ENTRIES) {
    const value = JSON.parse(fs.readFileSync(path.join(root, item.path), 'utf8'))
    validateAdminValue(item, value)
  }
})

test('catalog validation rejects structural and stable-contract edits', () => {
  const openings = json('opening-phrases'); assert.throws(() => validateAdminValue(entry('opening-phrases'), []))
  const moves = json('move-messages'); const empty = { ...moves, BEST_MOVE_MESSAGES: [] }; assert.throws(() => validateAdminValue(entry('move-messages'), empty))
  const campaigns = json('campaigns'); const removed = campaigns.slice(0, -1); assert.throws(() => validateAdminValue(entry('campaigns'), removed))
  const intros = json('city-intros'); const unknownCity = { ...intros, '__unknown-city__': intros[Object.keys(intros)[0]] }; assert.throws(() => validateAdminValue(entry('city-intros'), unknownCity))
  const ranks = json('rank-titles'); const changed = ranks.map(item => ({ ...item })); changed[0].minPoints = 1; assert.throws(() => validateAdminValue(entry('rank-titles'), changed))
  const names = json('baptism-names'); const duplicate = structuredClone(names); duplicate.title.push(duplicate.title[0]); assert.throws(() => validateAdminValue(entry('baptism-names'), duplicate))
  const oversized = structuredClone(names); oversized.title = ['T'.repeat(12)]; oversized.noun = ['N'.repeat(12)]; oversized.adjective = ['A'.repeat(12)]; oversized.epithet = ['E'.repeat(12)]; assert.throws(() => validateAdminValue(entry('baptism-names'), oversized))
  const rewards = json('egg-rewards')
  assert.throws(() => validateAdminValue(entry('egg-rewards'), { ...rewards, rankedMovesByLegalMoves: rewards.rankedMovesByLegalMoves.filter(tier => tier.minLegalMoves > 0) }), /minLegalMoves 0/)
  assert.throws(() => validateAdminValue(entry('egg-rewards'), { ...rewards, maxMatchEggs: 0 }))
  assert.throws(() => validateAdminValue(entry('egg-rewards'), { ...rewards, squareEggsFadeSeconds: -1 }))
  assert.ok(openings.length > 0)
})

test('music profile and preset validation rejects invalid sample, notation, and ownership', () => {
  const { STYLE_PROFILES } = loadTs('lib/music/kit-profiles/catalog.ts')
  const cityId = Object.keys(STYLE_PROFILES)[0]
  const profileEntry = entry(`profile:${cityId}`)
  const profile = structuredClone(STYLE_PROFILES[cityId])
  assert.throws(() => validateAdminValue(profileEntry, { ...profile, parts: profile.parts.map((part, i) => i ? part : { ...part, source: { kind: 'sample', bank: 'unknown', asset: 'x', variant: 0, pitched: false } }) }))
  assert.throws(() => validateAdminValue(profileEntry, { ...profile, parts: profile.parts.map((part, i) => i ? part : { ...part, patterns: ['bad-notes'] }) }))
  const presetEntry = ADMIN_ENTRIES.find(item => item.kind === 'music-preset' && item.cityId)
  assert.ok(presetEntry)
  const file = JSON.parse(fs.readFileSync(path.join(root, presetEntry.path), 'utf8'))
  assert.throws(() => validateAdminValue(presetEntry, { ...file, cityId: '__unknown_city__' }))
})

test('edited style profile is consumed without mutating the source profile', () => {
  const { STYLE_PROFILES } = loadTs('lib/music/kit-profiles/catalog.ts')
  const { cities } = loadTs('lib/cities-data.ts')
  const { createStyledCityKit } = loadTs('lib/music/styled-kits.ts')
  const cityId = Object.keys(STYLE_PROFILES)[0]; const city = cities.find(item => item.id === cityId)
  const source = structuredClone(STYLE_PROFILES[cityId]); const edited = structuredClone(source); edited.name = `${source.name} edited`; edited.bpm = source.bpm + 1
  const kit = createStyledCityKit(city, edited)
  assert.equal(kit.name, edited.name); assert.equal(kit.bpm, edited.bpm); assert.deepEqual(STYLE_PROFILES[cityId], source)
})

test('names migration is digest-idempotent, escapes SQL, and preserves source files', async t => {
  const { generateNamesMigration, namesDigest } = await import('../scripts/admin/names-migration.mjs')
  const temp = await fsp.mkdtemp(path.join(os.tmpdir(), 'chicken-admin-')); t.after(async () => fsp.rm(temp, { recursive: true, force: true })); await fsp.mkdir(path.join(temp, 'data/ui'), { recursive: true }); await fsp.mkdir(path.join(temp, 'supabase/migrations'), { recursive: true })
  const value = { title: ["O'Reilly"], adjective: ['Bright'], noun: ['Hen'], epithet: ['The Bold'] }
  const source = path.join(temp, 'data/ui/baptism-names.json'); await fsp.writeFile(source, JSON.stringify(value) + '\n'); const before = await fsp.readFile(source, 'utf8')
  const validate = v => { if (!v.title?.length) throw new Error('invalid') }
  const first = await generateNamesMigration(temp, validate); const sql = await fsp.readFile(path.join(temp, first.path), 'utf8')
  assert.match(sql, /O''Reilly/); assert.match(sql, new RegExp(`source-sha256: ${namesDigest(value)}`))
  const second = await generateNamesMigration(temp, validate); assert.equal(second.unchanged, true); assert.equal(second.path, first.path)
  value.noun.push('Rooster'); await fsp.writeFile(source, JSON.stringify(value) + '\n'); const third = await generateNamesMigration(temp, validate); assert.notEqual(third.path, first.path); assert.equal(await fsp.readFile(source, 'utf8'), JSON.stringify(value) + '\n'); assert.equal(before.includes("O'Reilly"), true)
})

test('Save DB normalizes an official city kit and writes it with a regenerated index', async t => {
  const { validateOfficialKit } = loadTs('lib/admin/validation.ts')
  const { createRandomCityKit } = loadTs('lib/music/random-kit.ts')
  const { cities } = loadTs('lib/cities-data.ts')
  const city = cities.find(item => item.id === 'berlin')
  const edited = createRandomCityKit(city, 'official-test')
  edited.pieces = edited.pieces.map(piece => ({ ...piece, active: piece.color === 'b' }))
  const kit = validateOfficialKit('berlin', { ...edited, cityId: 'tokyo' }, 'official:berlin:test')
  assert.equal(kit.cityId, 'berlin')
  assert.equal(kit.catalogRevision, 'official:berlin:test')
  assert.ok(kit.pieces.every(piece => piece.square === piece.origin && piece.active === (piece.color === 'w')))
  assert.throws(() => validateOfficialKit('atlantis', edited, 'x'))
  assert.throws(() => validateOfficialKit('berlin', { ...edited, bpm: 999 }, 'x'))

  const { saveOfficialKit } = await import(path.join(root, 'scripts/admin/official-kits.mjs'))
  const temp = await fsp.mkdtemp(path.join(os.tmpdir(), 'official-kits-'))
  t.after(() => fsp.rm(temp, { recursive: true, force: true }))
  await fsp.mkdir(path.join(temp, 'lib/music'), { recursive: true })
  const saved = await saveOfficialKit(temp, 'berlin', kit)
  assert.equal(saved.path, 'data/music/kits/berlin.json')
  assert.deepEqual(JSON.parse(await fsp.readFile(path.join(temp, saved.path), 'utf8')), kit)
  await saveOfficialKit(temp, 'acapulco-1960', kit)
  const index = await fsp.readFile(path.join(temp, 'lib/music/official-kits.js'), 'utf8')
  assert.match(index, /import kit0 from '..\/..\/data\/music\/kits\/acapulco-1960.json'/)
  assert.match(index, /'berlin': kit1,/)
  await assert.rejects(saveOfficialKit(temp, '../escape', kit), /invalid city/)
})

test('chicken default controls: the file validates, feeds the defaults and round-trips what the panel writes', () => {
  const controls = loadTs('lib/chicken/controls.ts')
  const entry = ADMIN_ENTRIES.find(item => item.id === 'chicken-controls')
  assert.equal(entry.path, 'data/chicken/default-controls.json')
  const file = JSON.parse(fs.readFileSync(path.join(__dirname, '..', entry.path), 'utf8'))
  validateAdminValue(entry, file)
  const defaults = controls.defaultChickenControls()
  assert.deepEqual(controls.chickenControlsDefaultsFile(defaults), file)
  const edited = structuredClone(defaults); edited.keys.jump = ['Key:KeyJ', null, null]; edited.touch = 'on'
  validateAdminValue(entry, controls.chickenControlsDefaultsFile(edited))
  const wrongDevice = structuredClone(file); wrongDevice.pad.jump[0] = 'Key:Space'
  assert.throws(() => validateAdminValue(entry, wrongDevice))
  const missing = structuredClone(file); delete missing.keys2.fire
  assert.throws(() => validateAdminValue(entry, missing))
})

test('item defaults: the file validates, feeds DEFAULT_ITEMS and round-trips what the Itens panel writes', () => {
  const items = loadTs('lib/pigchicken/items.ts')
  const entry = ADMIN_ENTRIES.find(item => item.id === 'pigchicken-items')
  assert.equal(entry.path, 'data/pigchicken/default-items.json')
  const file = JSON.parse(fs.readFileSync(path.join(__dirname, '..', entry.path), 'utf8'))
  validateAdminValue(entry, file)
  // the file may lack items and fields added to the code after the last Salvar no game: what it has is what the game uses
  const full = items.itemsDefaultsFile(items.DEFAULT_ITEMS)
  for (const [id, fields] of Object.entries(file)) for (const [key, value] of Object.entries(fields)) assert.deepEqual(full[id][key], value, `${id}.${key}`)
  const edited = structuredClone(items.DEFAULT_ITEMS); edited.pistol.rate = 7; edited.flute.arp = 'up'
  validateAdminValue(entry, items.itemsDefaultsFile(edited))
  assert.throws(() => validateAdminValue(entry, { ...file, pistol: { ...file.pistol, rate: 999 } }))
  assert.throws(() => validateAdminValue(entry, { ...file, pistol: { ...file.pistol, nope: 1 } }))
  assert.throws(() => validateAdminValue(entry, { ...file, laser: {} }))
})

test('scale defaults: the file validates, feeds DEFAULT_SCALES and round-trips what the Escalas panel writes', () => {
  const scales = loadTs('lib/pigchicken/scale-params.ts')
  const entry = ADMIN_ENTRIES.find(item => item.id === 'pigchicken-scales')
  assert.equal(entry.path, 'data/pigchicken/default-scales.json')
  const file = JSON.parse(fs.readFileSync(path.join(__dirname, '..', entry.path), 'utf8'))
  validateAdminValue(entry, file)
  assert.deepEqual(scales.scalesDefaultsFile(scales.DEFAULT_SCALES), file)
  const edited = structuredClone(scales.DEFAULT_SCALES); edited.spiral.fadeTime = 3; edited.tension.ringSplit = 0.45
  validateAdminValue(entry, scales.scalesDefaultsFile(edited))
  assert.throws(() => validateAdminValue(entry, { ...file, primary: { ...file.primary, standbyAfter: 9 } }))
})

test('Pátio defaults: the file validates, feeds new empty Pátios, Camadas and Câmera de Mira, and round-trips what the panels write', () => {
  const PS = loadTs('lib/pigchicken/patio-settings.ts')
  const layers = loadTs('lib/pigchicken/patio-layers.ts')
  const camera = loadTs('lib/pigchicken/settings.ts')
  const layout = loadTs('lib/pigchicken/layout.ts')
  const sky = loadTs('lib/pigchicken/sky.ts')
  const mixer = loadTs('lib/pigchicken/mixer.ts')
  const entry = ADMIN_ENTRIES.find(item => item.id === 'pigchicken-patio')
  assert.equal(entry.path, 'data/pigchicken/default-patio.json')
  const file = JSON.parse(fs.readFileSync(path.join(__dirname, '..', entry.path), 'utf8'))
  validateAdminValue(entry, file)
  // each part is what the game uses
  assert.deepEqual(layout.emptyLayout().settings ?? {}, file.settings)
  assert.deepEqual(PS.DEFAULT_PATIO_SETTINGS, file.settings)
  assert.deepEqual(layers.LAYERS_DEFAULT, file.layers)
  assert.deepEqual(camera.parquinhoDefaultsFile(camera.DEFAULT_PARQUINHO), file.camera)
  assert.deepEqual(mixer.DEFAULT_MIX, file.volume)
  // the Grade de blocos: every setting but Ligar, what a Pátio that saved no grid shows; Reverter para o padrão
  // takes a grid back to it and keeps it on or off
  const mine = loadTs('lib/pigchicken/mine-grid.ts')
  assert.deepEqual(mine.mineGridDefaultsFile(mine.defaultMineGrid()), file.mineGrid)
  assert.equal(mine.defaultMineGrid().on, false)
  const changed = { ...mine.defaultMineGrid(), on: true, cell: 400, pass: false, turn: 'first' }
  assert.equal(mine.mineGridIsDefault(changed), false)
  assert.equal(mine.mineGridIsDefault(mine.mineGridAtDefault(changed)), true)
  assert.equal(mine.mineGridAtDefault(changed).on, true)
  assert.throws(() => validateAdminValue(entry, { ...file, mineGrid: { ...file.mineGrid, cell: 99999 } }), /mineGrid/)
  assert.throws(() => validateAdminValue(entry, { ...file, mineGrid: { ...file.mineGrid, on: true } }), /mineGrid/)
  // Mute silences every layer and keeps the volumes, which still change while it is on
  mixer.setMix({ master: 1, notes: 0.7 })
  assert.equal(mixer.mixGain('notes'), 0.7)
  mixer.setMuted(true)
  assert.equal(mixer.isMuted(), true)
  mixer.MIX_LAYERS.forEach(l => assert.equal(mixer.mixGain(l.key), 0))
  mixer.setMix({ notes: 0.4 })
  assert.equal(mixer.getMix().notes, 0.4)
  mixer.setMuted(false)
  assert.equal(mixer.mixGain('notes'), 0.4)
  mixer.setMix(mixer.DEFAULT_MIX)
  // the matches at the Mesas de chickenchess have their own layer, right under the master, which scales it too
  assert.equal(mixer.MIX_LAYERS[0].key, 'chess')
  assert.equal(mixer.DEFAULT_MIX.chess, 1)
  mixer.setMix({ chess: 0.4 })
  assert.equal(mixer.mixGain('chess'), mixer.getMix().master * 0.4)
  mixer.setMix(mixer.DEFAULT_MIX)
  // what each panel writes is accepted
  const settings = PS.patioSettingsDefaultsFile({ ground: 160, temple: false, sky: sky.SKY_DEFAULT, sceneZones: { 0: {} }, layers: file.layers }, 3)
  assert.deepEqual(Object.keys(settings).sort(), ['ground', 'height', 'inventory', 'screens', 'sky', 'temple'])
  assert.equal(settings.ground, 160); assert.equal(settings.screens, 3)
  validateAdminValue(entry, { ...file, settings })
  validateAdminValue(entry, { ...file, layers: { ...file.layers, zones: 0, hitboxes: true } })
  validateAdminValue(entry, { ...file, camera: camera.parquinhoDefaultsFile({ ...camera.DEFAULT_PARQUINHO, aimRelease: Infinity, lag: 12 }) })
  validateAdminValue(entry, { ...file, volume: mixer.mixDefaultsFile({ ...mixer.DEFAULT_MIX, master: 0.5, ambience: 0 }) })
  assert.throws(() => validateAdminValue(entry, { ...file, volume: { ...file.volume, master: 2 } }))
  assert.throws(() => validateAdminValue(entry, { ...file, volume: { ...file.volume, clucks: true } }))
  assert.equal(camera.parquinhoOver({ aimRelease: null }).aimRelease, Infinity)
  assert.equal(camera.parquinhoOver({ screens: 7, debug: true }).screens, 4)
  // and what the game would change is refused
  assert.throws(() => validateAdminValue(entry, { ...file, settings: { ground: 5 } }))
  assert.throws(() => validateAdminValue(entry, { ...file, settings: { layers: file.layers } }))
  assert.throws(() => validateAdminValue(entry, { ...file, layers: { ...file.layers, zones: 500 } }))
  assert.throws(() => validateAdminValue(entry, { ...file, camera: { ...file.camera, lag: 99 } }))
  assert.throws(() => validateAdminValue(entry, { ...file, camera: { ...file.camera, debug: true } }))
  assert.throws(() => validateAdminValue(entry, { settings: {}, layers: file.layers, camera: file.camera }))
  assert.throws(() => validateAdminValue(entry, { ...file, extra: 1 }))
})

test('soul sheets: the file validates, feeds the catalogue and round-trips what the library editor writes', () => {
  const souls = loadTs('lib/pigchicken/soul-library.ts')
  const entry = ADMIN_ENTRIES.find(item => item.id === 'pigchicken-souls')
  assert.equal(entry.path, 'data/pigchicken/default-souls.json')
  const file = JSON.parse(fs.readFileSync(path.join(__dirname, '..', entry.path), 'utf8'))
  validateAdminValue(entry, file)
  assert.deepEqual(souls.soulsFile(souls.SOUL_ENTRIES), file)
  assert.deepEqual(souls.soulsFile(souls.soulEntriesOver(file)), file)
  const edited = souls.addRare(souls.changeEntry(souls.SOUL_ENTRIES, 'chick', e => ({ ...e, name: 'Piu', follow: { dist: 100 } }))).entries
  validateAdminValue(entry, souls.soulsFile(edited))
  assert.throws(() => validateAdminValue(entry, { sheets: { chick: { look: { pixel: 99 } } } }))
  assert.throws(() => validateAdminValue(entry, { sheets: { 'not.a.soul': { name: 'x' } } }))
  assert.throws(() => validateAdminValue(entry, { extra: 1 }))
  assert.throws(() => validateAdminValue(entry, []))
})

test('Salvar no game lists what changes: leaf by leaf, arrays whole, and nothing when equal', () => {
  const { diffValues, showValue } = loadTs('lib/admin/save-diff.ts')
  assert.deepEqual(diffValues({ a: 1, b: { c: [1, 2] } }, { a: 1, b: { c: [1, 2] } }), [])
  const ch = diffValues({ a: 1, b: { c: [1, 2], d: true } }, { a: 2, b: { c: [1, 3], d: true }, e: { f: 'x' } })
  assert.deepEqual(ch.map(c => c.label), ['a', 'b › c', 'e › f'])
  assert.equal(ch[2].before, undefined)
  assert.equal(showValue(undefined), '—'); assert.equal(showValue(true), 'sim'); assert.equal(showValue(0.12345), '0.123')
  // the items: compared as the game reads them, so a file that lacks a key with the default is no change
  const { itemsDefaultsFile, itemsOver, DEFAULT_ITEMS } = loadTs('lib/pigchicken/items.ts')
  const now = itemsDefaultsFile(DEFAULT_ITEMS)
  const sparse = { bat: { gripX: now.bat.gripX } }
  assert.deepEqual(diffValues(itemsDefaultsFile(itemsOver(sparse)), itemsDefaultsFile(itemsOver(sparse))), [])
  const next = itemsDefaultsFile({ ...DEFAULT_ITEMS, bat: { ...DEFAULT_ITEMS.bat, gripX: DEFAULT_ITEMS.bat.gripX + 3 } })
  assert.deepEqual(diffValues(itemsDefaultsFile(itemsOver(now)), next).map(c => c.path.join('.')), ['bat.gripX'])
})

// the confirmation's checkboxes: only the ticked changes are written, the rest stays as the game has it
test('Salvar no game with some changes left out writes only the ticked ones', () => {
  const { diffValues, applyChanges } = loadTs('lib/admin/save-diff.ts')
  const before = { a: 1, b: { c: [1, 2], d: true }, gone: 5 }
  const after = { a: 2, b: { c: [1, 3], d: true }, e: { f: 'x' } }
  const ch = diffValues(before, after)
  assert.deepEqual(applyChanges(before, ch), after)
  assert.deepEqual(applyChanges(before, []), before)
  const some = ch.filter(c => c.label !== 'a')
  assert.deepEqual(applyChanges(before, some), { a: 1, b: { c: [1, 3], d: true }, e: { f: 'x' } })
  assert.deepEqual(before, { a: 1, b: { c: [1, 2], d: true }, gone: 5 }, 'the base is not touched')
  // Personagem: a hit-area pose left as the standing one keeps following it
  const cfg = loadTs('lib/chicken/config.ts'), frames = loadTs('lib/chicken/body-frame.ts')
  const saved = cfg.defaultChickenConfig()
  const seen = c => { const n = cfg.normalizeChickenConfig(c); return { ...n, frames: frames.effectiveFrames(n.frames) } }
  const draft = cfg.normalizeChickenConfig(saved)
  draft.frames.pig.w = 120
  draft.frames.ken.poses = { air: { ...draft.frames.ken, poses: undefined, h: 150 } }
  delete draft.frames.ken.poses.air.poses
  const changes = diffValues(seen(saved), seen(draft))
  const onlyKen = changes.filter(c => c.path[1] === 'ken')
  assert.ok(onlyKen.length && onlyKen.length < changes.length)
  const partial = cfg.partialChickenConfig(seen(saved), onlyKen)
  assert.equal(partial.frames.pig.w, saved.frames.pig.w)
  assert.equal(partial.frames.pig.poses, undefined)
  assert.equal(partial.frames.ken.poses.air.h, 150)
  assert.deepEqual(Object.keys(partial.frames.ken.poses), ['air'])
})

// Reverter para o padrão (every panel with Salvar no game): after it, Salvar no game has nothing to write, whatever
// the panel had. A field added to a panel without its revert breaks one of these.
test('reverter para o padrão: each panel goes back to exactly what its Salvar no game compares with', () => {
  const PS = loadTs('lib/pigchicken/patio-settings.ts')
  const camera = loadTs('lib/pigchicken/settings.ts')
  const sky = loadTs('lib/pigchicken/sky.ts')
  const file = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/pigchicken/default-patio.json'), 'utf8'))
  // Configurações do Pátio: a Pátio with every field of the panel changed, plus what the panel does not edit
  const changed = { screens: 7, height: 3000, ground: 250, inventory: 3, noteLoad: 12, noteAttack: 50, noteDefense: 10, sceneMusic: false, temple: true, sky: { ...sky.SKY_DEFAULT, hour: 3 }, palette: { id: 'neon' },
    mountains: { show: false }, forest: { far: { show: false } }, skyline: {}, clouds: {}, snowfall: {}, seagulls: { amount: 25 }, fireflies: { amount: 40, lightRadius: 150 }, weather: { rain: true, day: 30 }, aurora: {}, zoom: { min: 1, max: 2 },
    itemGlow: { amount: 50 }, pvp: true, piks: { chance: 50, min: 2, max: 10, converted: true, mineTitle: 200 }, sceneZones: { 0: {} }, layers: file.layers }
  for (const k of PS.PATIO_DEFAULT_KEYS) assert.ok(k in changed, `the test changes ${k}`)
  const screens = PS.DEFAULT_PATIO_SETTINGS.screens ?? camera.DEFAULT_PARQUINHO.screens
  const reverted = PS.patioSettingsAtDefault(PS.normalizePatioSettings(changed), screens)
  assert.deepEqual(PS.patioSettingsDefaultsFile(reverted, PS.patioScreens(reverted, 4)), PS.patioSettingsDefaultsFile(PS.DEFAULT_PATIO_SETTINGS, screens))
  // and keeps what is not the panel's
  assert.deepEqual(reverted.sceneZones, PS.normalizePatioSettings(changed).sceneZones)
  // Personagem: the code's configuration, every class (Chi, Pig, Ken, Kids) included
  const C = loadTs('lib/chicken/config.ts')
  const { CLASS_IDS } = loadTs('lib/chicken/species.ts')
  const def = C.defaultChickenConfig()
  assert.deepEqual(Object.keys(def.classes).sort(), [...CLASS_IDS].sort())
  assert.ok(C.sameChickenConfig(def, C.normalizeChickenConfig(JSON.parse(JSON.stringify(def)))))
})
