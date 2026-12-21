const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const D = loadTs('lib/chicken/dexterity.ts')
const Roles = loadTs('lib/chicken/roles.ts')
const Pick = loadTs('lib/chicken/character-pick.ts')
const { CHICKEN_PARAMS } = loadTs('lib/chicken/params.ts')
const { speciesParams } = loadTs('lib/chicken/species.ts')

const sum = xs => xs.reduce((s, x) => s + x, 0)
const label = share => D.DEX_LEVELS[D.dexLevel(share)].label

test('Destreza levels: under 3% is Desastre, Iniciante from 3%, Virtuoso only at 50%', () => {
  assert.equal(label(0), 'Desastre')
  assert.equal(label(2), 'Desastre')
  assert.equal(label(3), 'Iniciante')
  assert.equal(label(12), 'Intermediário')
  assert.equal(label(22), 'Avançado')
  assert.equal(label(31), 'Especialista')
  assert.equal(label(49), 'Mestre')
  assert.equal(label(50), 'Virtuoso')
})

test('shares always add up to 100, none over 50, and an even start', () => {
  assert.deepEqual(D.evenShares(4), [25, 25, 25, 25])
  assert.equal(sum(D.evenShares(3)), 100)
  assert.ok(D.evenShares(3).every(x => x === 33 || x === 34))
  for (const [n, k, v] of [[4, 0, 50], [4, 2, 0], [3, 1, 50], [3, 0, 7], [4, 3, 31]]) {
    const out = D.setShare(D.evenShares(n), k, v)
    assert.equal(sum(out), 100, `${n} ${k} ${v}`)
    assert.ok(out.every(x => x >= 0 && x <= 50))
    assert.equal(out[k], v)
  }
})

test('a category moved to the centre is Virtuoso and the others lose in proportion', () => {
  const out = D.setShare([10, 20, 30, 40], 0, 50)
  assert.equal(out[0], 50)
  // the 50 left keep the proportion 20:30:40
  assert.deepEqual(out.slice(1), [11, 17, 22])
  // a category that goes out gives back in proportion
  const back = D.setShare([40, 20, 20, 20], 0, 10)
  assert.deepEqual(back, [10, 30, 30, 30])
})

test('two Virtuosos leave the others as Desastre; going out of the centre gives the rest back', () => {
  let s = D.setShare(D.evenShares(4), 0, 50)
  s = D.setShare(s, 1, 50)
  assert.deepEqual(s, [50, 50, 0, 0])
  assert.deepEqual(s.slice(2).map(label), ['Desastre', 'Desastre'])
  // the other Virtuoso is full: what the first gives back goes to the empty ones evenly
  assert.deepEqual(D.setShare(s, 0, 40), [40, 50, 5, 5])
  // with nobody else to take from, a third one takes from the Virtuosos in proportion
  assert.deepEqual(D.setShare(s, 2, 20), [40, 40, 20, 0])
})

test('the distance from the centre is the share, snapping into the centre at the end', () => {
  const r0 = 16, R = 86
  assert.equal(D.shareAtDistance(R, r0, R), 0)
  assert.equal(D.shareAtDistance(999, r0, R), 0)
  assert.equal(D.shareAtDistance(r0, r0, R), 50)
  assert.equal(D.shareAtDistance(r0 + 2, r0, R), 50)
  for (const share of [0, 3, 12, 25, 47]) assert.equal(D.shareAtDistance(D.distanceOfShare(share, r0, R), r0, R), share)
})

test('saved shares are made safe', () => {
  assert.deepEqual(D.normalizeShares([50, 50, 0, 0], 4), [50, 50, 0, 0])
  assert.deepEqual(D.normalizeShares([1, 1, 1, 1], 4), [25, 25, 25, 25])
  assert.deepEqual(D.normalizeShares('x', 3), D.evenShares(3))
  assert.deepEqual(D.normalizeShares([100, 0, 0], 3), [50, 25, 25])
})

test('abilities: a Pig Tank has more health, is bigger, heavier and slower than the Pig base', () => {
  const pig = speciesParams('pig', { ...CHICKEN_PARAMS })
  const tank = Roles.roleParams(pig, Roles.rolesOf([0, 0, 50, 50]))
  const onlyTank = Roles.roleParams(pig, Roles.rolesOf([17, 17, 50, 16]))
  assert.ok(onlyTank.maxHp > pig.maxHp && onlyTank.scale > pig.scale && onlyTank.weight > pig.weight)
  assert.ok(onlyTank.walkSpeed < pig.walkSpeed && onlyTank.knockbackTaken < pig.knockbackTaken)
  // Chi base × Pig factor × the ability's percentage
  const f = Roles.roleFactors(Roles.rolesOf([0, 0, 50, 0]))
  assert.equal(f.maxHp, 1.5)
  assert.equal(Roles.roleParams(pig, Roles.rolesOf([0, 0, 50, 0])).maxHp, Math.round(pig.maxHp * 1.5))
  assert.ok(tank.maxHp > 0 && tank.guardBlock <= 95)
  // a Healer has less health than the Pig base, and gets it back faster
  const healer = Roles.roleParams(pig, Roles.rolesOf([50, 17, 17, 16]))
  assert.ok(healer.maxHp < pig.maxHp && healer.regenRate > pig.regenRate)
  // a Fragger is faster
  const chi = { ...CHICKEN_PARAMS }
  assert.ok(Roles.roleParams(chi, Roles.rolesOf([17, 16, 17, 50])).walkSpeed > chi.walkSpeed)
  // nothing chosen: the class as it is
  assert.equal(Roles.roleParams(pig, null), pig)
})

test('an even split stays close to the class', () => {
  const f = Roles.roleFactors(Roles.rolesOf([25, 25, 25, 25]))
  for (const k of ['maxHp', 'scale', 'walkSpeed', 'weight']) assert.ok(Math.abs(f[k] - 1) <= 0.1, `${k} ${f[k]}`)
})

test('the abilities go online in the look and come back out of it', () => {
  const look = { torso: 'porco-rosa' }
  const sent = Roles.withNetRoles(look, Roles.rolesOf([10, 20, 50, 20]))
  assert.equal(sent.netRoles, '10-20-50-20')
  const got = Roles.readNetRoles(sent)
  assert.deepEqual(got.look, look)
  assert.deepEqual(got.roles, { healer: 10, control: 20, tank: 50, fragger: 20 })
  assert.deepEqual(Roles.readNetRoles(look), { look, roles: null })
  assert.equal(Roles.withNetRoles(look, null), look)
  // a value the server would refuse never goes: only digits and dashes
  assert.match(sent.netRoles, /^[\w-]{1,40}$/)
})

test('classes with their base race first; a pick is made safe', () => {
  assert.deepEqual(Pick.CHAR_CLASSES.map(c => c.label), ['Chi', 'Pig', 'Ken', 'Muié', 'Homi'])
  for (const c of Pick.CHAR_CLASSES) {
    const races = Pick.classRaces(c.id)
    assert.equal(races[0].id, c.base)
    assert.ok(races.every(r => Pick.classOfBreed(r.id) === c.id))
  }
  assert.ok(Pick.classRaces('chi').some(r => r.id === 'onagadori'))
  // the people split in two classes: Muié (women and girls) and Homi (men and boys), every person in one of them
  assert.deepEqual(Pick.classRaces('homi').map(r => r.id).sort(), ['humano-homem', 'humano-homem-zumbi', 'humano-menino', 'humano-menino-zumbi'])
  assert.deepEqual(Pick.classRaces('muie').map(r => r.id).sort(), ['humano-menina', 'humano-menina-zumbi', 'humano-mulher', 'humano-mulher-zumbi'])
  // in the selection the grown-up zombies are just Zumbi, the children's Minina-zumbi and Minino-zumbi
  const title = id => Pick.raceTitle(Pick.classRaces(Pick.classOfBreed(id)).find(r => r.id === id))
  assert.deepEqual(['humano-mulher-zumbi', 'humano-homem-zumbi', 'humano-menina-zumbi', 'humano-menino-zumbi'].map(title), ['Zumbi', 'Zumbi', 'Minina-zumbi', 'Minino-zumbi'])
  assert.equal(title('caipira'), 'Chi Caipira')
  const p = Pick.normalizePick({ breed: 'nope', dex: { roles: [50, 50, 0, 0], weapons: [1] } })
  assert.equal(p.breed, 'caipira')
  assert.deepEqual(p.dex.roles, [50, 50, 0, 0])
  assert.equal(sum(p.dex.weapons), 100)
  assert.equal(p.dex.instruments.length, 4)
})

test('each class starts from its Especialidade de fábrica', () => {
  const lead = (shares, ids) => ids.filter((_, i) => shares[i] === Math.max(...shares))
  const ids = Roles.ROLE_IDS
  assert.deepEqual(lead(Pick.CLASS_DEX.chi.roles, ids), ['healer', 'fragger'])
  assert.deepEqual(lead(Pick.CLASS_DEX.pig.roles, ids), ['control', 'tank'])
  assert.deepEqual(lead(Pick.CLASS_DEX.ken.roles, ids), ['fragger'])
  for (const c of Pick.CHAR_CLASSES) for (const s of Pick.SPECIALTIES) {
    const v = Pick.CLASS_DEX[c.id][s.id]
    assert.equal(v.length, s.cats.length)
    assert.equal(sum(v), 100, `${c.id} ${s.id}`)
    assert.ok(v.every(x => x >= 0 && x <= 50))
  }
  // a copy: changing it never changes the factory
  const d = Pick.classDex('pig')
  d.roles[0] = 99
  assert.equal(Pick.CLASS_DEX.pig.roles[0], 3)
})

const Skill = loadTs('lib/pigchicken/instrument-skill.ts')

test('instrument skill: Avançado plays as configured, Desastre worse and out of tune, Virtuoso better', () => {
  const d = { rate: 4, speed: 1000, range: 800, damage: 10, explodeDamage: 0, spreadBase: 2, spreadShot: 1, spreadMax: 8, reloadTime: 1, chargeTime: 0.5, meleeCooldown: 0.4, meleeTime: 0.2, meleeDamage: 20 }
  assert.equal(Skill.skilledDef(d, 3), d)
  const bad = Skill.skilledDef(d, 0), best = Skill.skilledDef(d, 6)
  assert.ok(bad.rate < d.rate && bad.damage < d.damage && bad.meleeCooldown > d.meleeCooldown && bad.meleeTime > d.meleeTime && bad.spreadMax > d.spreadMax)
  assert.ok(best.rate > d.rate && best.damage > d.damage && best.meleeCooldown < d.meleeCooldown && best.spreadMax < d.spreadMax)
  // every level is a step: rate and damage grow, the blow's wait shrinks
  for (let i = 1; i < Skill.SKILL_LEVELS.length; i++) {
    const a = Skill.SKILL_LEVELS[i - 1], b = Skill.SKILL_LEVELS[i]
    assert.ok(b.rate > a.rate && b.damage > a.damage && b.meleeCool < a.meleeCool && b.detune <= a.detune && b.miss <= a.miss, `level ${i}`)
  }
  // out of tune only below Avançado, drifting within its amount
  const drift = [0, 0.37, 1.1, 2.9, 7.4].map(t => Skill.skillDetune(0, t, 3))
  assert.ok(drift.every(x => Math.abs(x) <= Skill.SKILL_LEVELS[0].detune + 1e-9) && drift.some(x => Math.abs(x) > 0.1))
  assert.equal(Skill.skillDetune(3, 1.5), 0)
  assert.equal(Skill.skillDetune(null, 1.5), 0)
  // Desastre fails some notes, Intermediário and above never
  assert.ok(Skill.skillMisses(0, 0.1) && !Skill.skillMisses(0, 0.9))
  assert.ok(!Skill.skillMisses(2, 0) && !Skill.skillMisses(null, 0))
  // the level of the instrument in hand: its category's share
  assert.equal(Skill.skillLevel([0, 25, 50, 25], 'wind'), 0)
  assert.equal(Skill.skillLevel([0, 25, 50, 25], 'keys'), 6)
  assert.equal(Skill.skillLevel([0, 25, 50, 25], 'rebate'), null)
  assert.equal(Skill.skillLevel(null, 'wind'), null)
})

test('the classes\' Especialidade saved in the game: read whole, the code\'s where missing or broken', () => {
  // nothing saved: the code's
  assert.deepEqual(Pick.classDexOver(null), Pick.CODE_CLASS_DEX)
  // one class saved, another broken: the saved one counts, the broken diagram falls back to the code's
  const out = Pick.classDexOver({ pig: { roles: [10, 40, 40, 10] }, ken: { weapons: [1, 2] } })
  assert.deepEqual(out.pig.roles, [10, 40, 40, 10])
  assert.deepEqual(out.pig.instruments, Pick.CODE_CLASS_DEX.pig.instruments)
  assert.deepEqual(out.ken.weapons, Pick.CODE_CLASS_DEX.ken.weapons)
  // shares that do not add up are made to
  assert.equal(sum(Pick.classDexOver({ chi: { roles: [1, 1, 1, 1] } }).chi.roles), 100)
  // saving one class keeps the others as they are
  const next = Pick.classDexWith(Pick.CODE_CLASS_DEX, 'ken', { instruments: [25, 25, 25, 25], weapons: [40, 30, 30], roles: [10, 20, 20, 50] })
  assert.deepEqual(next.ken.weapons, [40, 30, 30])
  assert.deepEqual(next.chi, Pick.CODE_CLASS_DEX.chi)
})

const Race = loadTs('lib/chicken/race-dex.ts')

test('every race but the base ones has a light nudge, each diagram adding up to 0', () => {
  for (const c of Pick.CHAR_CLASSES) for (const r of Pick.classRaces(c.id)) {
    if (r.id === c.base) { assert.equal(Race.CODE_RACE_NUDGES[r.id], undefined, r.id); continue }
    const n = Race.CODE_RACE_NUDGES[r.id]
    assert.ok(n, `${r.id} has a nudge`)
    for (const [s, v] of Object.entries(n)) {
      assert.equal(sum(v), 0, `${r.id} ${s}`)
      assert.ok(v.every(x => Math.abs(x) <= 8), `${r.id} ${s} is light`)
    }
  }
})

test('a race\'s Especialidade: its class\'s with the nudge, whole and within the limits', () => {
  assert.deepEqual(Race.raceDex('caipira'), Pick.classDex('chi'))
  assert.deepEqual(Race.raceDex('porco-rosa'), Pick.classDex('pig'))
  for (const b of Object.keys(Race.CODE_RACE_NUDGES)) {
    const d = Race.raceDex(b)
    for (const s of Pick.SPECIALTIES) {
      assert.equal(sum(d[s.id]), 100, `${b} ${s.id}`)
      assert.ok(d[s.id].every(x => x >= 0 && x <= 50))
    }
  }
  // a category already at Virtuoso keeps it, the rest of the nudge stays with the others
  assert.deepEqual(Race.nudged([47, 3, 3, 47], [-6, 3, 0, 3]), [41, 6, 3, 50])
  assert.deepEqual(Race.nudged([50, 13, 37], [5, -5, 0]).reduce((s, x) => s + x, 0), 100)
})

test('a race saved in the game: kept as its nudge, only where it differs from the code\'s, and classes kept', () => {
  const dex = Race.raceDex('angola')
  // saving the race as it is changes nothing: no `races` key
  assert.equal(Race.classDexWithRace(null, 'angola', dex).races, undefined)
  const mine = { ...dex, roles: [40, 10, 0, 50] }
  const saved = Race.classDexWithRace(null, 'angola', mine)
  assert.deepEqual(Object.keys(saved.races), ['angola'])
  assert.deepEqual(saved.chi, Pick.CODE_CLASS_DEX.chi)
  // read back: the race gets exactly those diagrams; the others keep the code's
  const nudges = Race.raceNudgesOver(saved)
  assert.deepEqual(Race.nudged(Pick.classDex('chi').roles, nudges.angola.roles), [40, 10, 0, 50])
  assert.deepEqual(nudges.sedosa.roles, Race.CODE_RACE_NUDGES.sedosa.roles)
  // the read form (for the confirmation) and back to the file
  assert.deepEqual(Race.classDexFile(Race.classDexRead(saved), Race.classDexRead(saved).races), saved)
})

test('the races fit under the classes like a honeycomb: between two classes, near the one picked', () => {
  const centres = (n, c) => Array.from({ length: n }, (_, i) => c + i - (n - 1) / 2)
  for (const n of [1, 2, 3, 6, 9, 12]) for (const at of [-2, -1, 0, 1, 2]) {
    const c = Pick.raceRowShift(n, at, 5)
    // every race centre halfway between two class centres (those at -2..2)
    assert.ok(centres(n, c).every(x => Math.abs(Math.abs(x % 1) - 0.5) < 1e-9), `${n} ${at}`)
    // a row narrower than the classes' does not go past them by more than half a tile
    if (n <= 6) assert.ok(centres(n, c).every(x => Math.abs(x) <= 2.5 + 1e-9), `${n} ${at}`)
  }
  // the Pig's three races sit under it, toward the middle; the Homi's to its side
  assert.equal(Pick.raceRowShift(3, -1, 5), -0.5)
  assert.equal(Pick.raceRowShift(3, 2, 5), 1.5)
})
