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
  assert.deepEqual(Pick.CHAR_CLASSES.map(c => c.label), ['Chi', 'Pig', 'Ken', 'Humano'])
  for (const c of Pick.CHAR_CLASSES) {
    const races = Pick.classRaces(c.id)
    assert.equal(races[0].id, c.base)
    assert.ok(races.every(r => Pick.classOfBreed(r.id) === c.id))
  }
  assert.ok(Pick.classRaces('chi').some(r => r.id === 'onagadori'))
  const p = Pick.normalizePick({ breed: 'nope', dex: { roles: [50, 50, 0, 0], weapons: [1] } })
  assert.equal(p.breed, 'caipira')
  assert.deepEqual(p.dex.roles, [50, 50, 0, 0])
  assert.equal(sum(p.dex.weapons), 100)
  assert.equal(p.dex.instruments.length, 4)
})
