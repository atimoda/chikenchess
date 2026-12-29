const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const D = loadTs('lib/chicken/dexterity.ts')
const Roles = loadTs('lib/chicken/roles.ts')
const Pick = loadTs('lib/chicken/character-pick.ts')
const { CHICKEN_PARAMS } = loadTs('lib/chicken/params.ts')
const { speciesParams } = loadTs('lib/chicken/species.ts')

const sum = xs => xs.reduce((s, x) => s + x, 0)
const label = level => D.DEX_LEVELS[level]
const VIRTUOSO = 6, INICIANTE = 1

test('a diagram holds one Virtuoso and two Iniciantes\' worth of levels', () => {
  assert.deepEqual([...D.DEX_LEVELS], ['Desastre', 'Iniciante', 'Intermediário', 'Avançado', 'Especialista', 'Mestre', 'Virtuoso'])
  assert.equal(label(VIRTUOSO), 'Virtuoso')
  assert.equal(label(INICIANTE), 'Iniciante')
  assert.equal(D.DEX_TOTAL, VIRTUOSO + 2 * INICIANTE)
  assert.deepEqual(D.evenLevels(4), [2, 2, 2, 2])
  assert.deepEqual(D.evenLevels(3), [3, 3, 2])
  assert.deepEqual(D.setLevel(D.evenLevels(3), 0, 6), [6, 1, 1])
})

// every diagram of n categories
const all = n => { const out = []; const go = (row, left) => { if (row.length === n) { if (!left) out.push(row) } else for (let x = 0; x <= Math.min(6, left); x++) go([...row, x], left - x) }; go([], D.DEX_TOTAL); return out }

test('each level one category moves, one other moves the opposite way by one level', () => {
  for (const n of [3, 4]) for (const from of all(n)) for (let k = 0; k < n; k++) for (const dir of [1, -1]) {
    let was = from
    for (let v = from[k] + dir; v >= 0 && v <= 6; v += dir) {
      const now = D.setLevel(from, k, v), moved = now.map((x, i) => x - was[i])
      assert.equal(now[k], v, `${from} ${k} ${v}`)
      assert.equal(sum(now), D.DEX_TOTAL)
      assert.ok(now.every(x => Number.isInteger(x) && x >= 0 && x <= 6))
      assert.deepEqual(moved.filter((x, i) => i !== k && x), [-dir], `${from} ${k} ${v}`)
      was = now
    }
    // back where it began: every one has its own again
    assert.deepEqual(D.setLevel(from, k, from[k]), from)
  }
})

test('the others give and get in proportion, sparing a Virtuoso while someone else has levels', () => {
  assert.deepEqual(D.setLevel([2, 2, 2, 2], 0, 6), [6, 1, 1, 0])
  assert.deepEqual(D.setLevel([1, 4, 2, 1], 0, 4), [4, 2, 1, 1])
  assert.deepEqual(D.setLevel([6, 1, 1, 0], 3, 2), [6, 0, 0, 2])
  assert.deepEqual(D.setLevel([6, 1, 1, 0], 3, 3), [5, 0, 0, 3])
  // what a Virtuoso loses goes to those who had something
  assert.deepEqual(D.setLevel([6, 1, 1, 0], 0, 4), [4, 2, 2, 0])
  // out of the limits: held at them
  assert.deepEqual(D.setLevel([2, 2, 2, 2], 0, 99), [6, 1, 1, 0])
  assert.equal(D.setLevel([3, 3, 2], 0, -5)[0], 0)
})

test('the distance from the centre snaps to the levels, evenly spaced', () => {
  const r0 = 58, R = 150
  assert.equal(D.levelAtDistance(R, r0, R), 0)
  assert.equal(D.levelAtDistance(999, r0, R), 0)
  assert.equal(D.levelAtDistance(0, r0, R), 6)
  const step = (R - r0) / 6
  for (let l = 0; l <= 6; l++) {
    const d = D.distanceOfLevel(l, r0, R)
    assert.ok(Math.abs(d - (R - l * step)) < 1e-9)
    for (const off of [-0.45, 0, 0.45]) assert.equal(D.levelAtDistance(d + off * step, r0, R), l)
  }
})

test('what was saved as percentages is read as levels: less plenty, the same strongest one', () => {
  // the case that asked for it: a Virtuoso and two Avançados
  assert.deepEqual(D.levelsOfShares([50, 25, 25]), [6, 1, 1])
  assert.deepEqual(D.levelsOfShares([25, 25, 25, 25]), [2, 2, 2, 2])
  assert.deepEqual(D.levelsOfShares([47, 3, 3, 47]), [4, 0, 0, 4])
  const old = share => [3, 12, 22, 31, 41, 50].filter(min => share >= min).length
  for (let a = 0; a <= 50; a++) for (let b = 0; b <= 50; b++) for (let c = 0; c <= 50; c++) {
    const d = 100 - a - b - c
    if (d < 0 || d > 50) continue
    const from = [a, b, c, d], to = D.levelsOfShares(from)
    if (sum(to) !== D.DEX_TOTAL || to[from.indexOf(Math.max(...from))] !== Math.max(...to) || to.some((x, i) => x > old(from[i]))) assert.fail(`${from} ${to}`)
  }
})

test('saved diagrams are made safe', () => {
  assert.deepEqual(D.normalizeLevels([6, 1, 1, 0], 4), [6, 1, 1, 0])
  assert.deepEqual(D.normalizeLevels([50, 25, 25], 3), [6, 1, 1])
  assert.deepEqual(D.normalizeLevels('x', 3), D.evenLevels(3))
  assert.deepEqual(D.normalizeLevels([0, 0, 0], 3), D.evenLevels(3))
  assert.equal(sum(D.normalizeLevels([9, 0, 0], 3)), D.DEX_TOTAL)
})

test('abilities: a Pig Tank has more health, is bigger, heavier and slower than the Pig base', () => {
  const pig = speciesParams('pig', { ...CHICKEN_PARAMS })
  const tank = Roles.roleParams(pig, Roles.rolesOf([1, 0, 6, 1]))
  assert.ok(tank.maxHp > pig.maxHp && tank.scale > pig.scale && tank.weight > pig.weight)
  assert.ok(tank.walkSpeed < pig.walkSpeed && tank.knockbackTaken < pig.knockbackTaken && tank.guardBlock <= 95)
  // Chi base × Pig factor × the ability's percentage: whole at Virtuoso, half at Avançado
  assert.equal(Roles.roleFactors(Roles.rolesOf([0, 0, 6, 0])).maxHp, 1.5)
  assert.equal(Roles.roleFactors(Roles.rolesOf([0, 0, 3, 0])).maxHp, 1.25)
  assert.equal(Roles.roleParams(pig, Roles.rolesOf([0, 0, 6, 0])).maxHp, Math.round(pig.maxHp * 1.5))
  // a Healer has less health than the Pig base, and gets it back faster
  const healer = Roles.roleParams(pig, Roles.rolesOf([6, 1, 0, 1]))
  assert.ok(healer.maxHp < pig.maxHp && healer.regenRate > pig.regenRate)
  // a Fragger is faster
  const chi = { ...CHICKEN_PARAMS }
  assert.ok(Roles.roleParams(chi, Roles.rolesOf([1, 1, 0, 6])).walkSpeed > chi.walkSpeed)
  // nothing chosen: the class as it is
  assert.equal(Roles.roleParams(pig, null), pig)
})

test('an even split stays close to the class', () => {
  const f = Roles.roleFactors(Roles.rolesOf([2, 2, 2, 2]))
  for (const k of ['maxHp', 'scale', 'walkSpeed', 'weight']) assert.ok(Math.abs(f[k] - 1) <= 0.1, `${k} ${f[k]}`)
})

test('the abilities go online in the look and come back out of it', () => {
  const look = { torso: 'porco-rosa' }
  const sent = Roles.withNetRoles(look, Roles.rolesOf([1, 1, 6, 0]))
  assert.equal(sent.netRoles, '1-1-6-0')
  const got = Roles.readNetRoles(sent)
  assert.deepEqual(got.look, look)
  assert.deepEqual(got.roles, { healer: 1, control: 1, tank: 6, fragger: 0 })
  // a browser not updated yet still sends percentages
  assert.deepEqual(Roles.readNetRoles({ ...look, netRoles: '3-47-47-3' }).roles, { healer: 0, control: 4, tank: 4, fragger: 0 })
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
  const p = Pick.normalizePick({ breed: 'nope', dex: { roles: [6, 2, 0, 0], instruments: [0, 25, 50, 25], weapons: [1] } })
  assert.equal(p.breed, 'caipira')
  assert.deepEqual(p.dex.roles, [6, 2, 0, 0])
  assert.deepEqual(p.dex.weapons, D.evenLevels(3))
  // (kept before 29/12/2026, in percentages)
  assert.deepEqual(p.dex.instruments, [0, 1, 6, 1])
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
    assert.ok(D.isLevels(v, s.cats.length), `${c.id} ${s.id}`)
  }
  // a copy: changing it never changes the factory
  const d = Pick.classDex('pig')
  d.roles[0] = 99
  assert.equal(Pick.CLASS_DEX.pig.roles[0], 0)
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
  // the level of the instrument in hand: its category's
  assert.equal(Skill.skillLevel([0, 1, 6, 1], 'wind'), 0)
  assert.equal(Skill.skillLevel([0, 1, 6, 1], 'keys'), 6)
  assert.equal(Skill.skillLevel([0, 1, 6, 1], 'rebate'), null)
  assert.equal(Skill.skillLevel(null, 'wind'), null)
})

test('the classes\' Especialidade saved in the game: read whole, the code\'s where missing or broken', () => {
  // nothing saved: the code's
  assert.deepEqual(Pick.classDexOver(null), Pick.CODE_CLASS_DEX)
  // one class saved, another broken: the saved one counts, the broken diagram falls back to the code's
  const out = Pick.classDexOver({ pig: { roles: [1, 3, 3, 1] }, ken: { weapons: [1, 2] } })
  assert.deepEqual(out.pig.roles, [1, 3, 3, 1])
  assert.deepEqual(out.pig.instruments, Pick.CODE_CLASS_DEX.pig.instruments)
  assert.deepEqual(out.ken.weapons, Pick.CODE_CLASS_DEX.ken.weapons)
  // saving one class keeps the others as they are
  const next = Pick.classDexWith(Pick.CODE_CLASS_DEX, 'ken', { instruments: [2, 2, 2, 2], weapons: [4, 2, 2], roles: [0, 1, 1, 6] })
  assert.deepEqual(next.ken.weapons, [4, 2, 2])
  assert.deepEqual(next.chi, Pick.CODE_CLASS_DEX.chi)
})

const Race = loadTs('lib/chicken/race-dex.ts')

test('every race but the base ones has a nudge, each diagram adding up to 0', () => {
  for (const c of Pick.CHAR_CLASSES) for (const r of Pick.classRaces(c.id)) {
    if (r.id === c.base) { assert.equal(Race.CODE_RACE_NUDGES[r.id], undefined, r.id); continue }
    const n = Race.CODE_RACE_NUDGES[r.id]
    assert.ok(n, `${r.id} has a nudge`)
    for (const [s, v] of Object.entries(n)) {
      assert.equal(sum(v), 0, `${r.id} ${s}`)
      assert.ok(v.some(x => x), `${r.id} ${s}: a diagram like the class's is left out`)
    }
  }
})

test('a race\'s Especialidade: its class\'s with the nudge, whole and within the limits', () => {
  assert.deepEqual(Race.raceDex('caipira'), Pick.classDex('chi'))
  assert.deepEqual(Race.raceDex('porco-rosa'), Pick.classDex('pig'))
  for (const b of Object.keys(Race.CODE_RACE_NUDGES)) {
    const d = Race.raceDex(b)
    for (const s of Pick.SPECIALTIES) {
      assert.ok(D.isLevels(d[s.id], s.cats.length), `${b} ${s.id}`)
    }
  }
  // a category already at Virtuoso keeps it, the rest of the nudge stays with the others
  assert.deepEqual(Race.nudged([4, 0, 0, 4], [-1, 0, 0, 1]), [3, 0, 0, 5])
  assert.equal(sum(Race.nudged([6, 1, 1], [1, -1, 0])), D.DEX_TOTAL)
  assert.equal(Race.nudged([6, 1, 1], [1, -1, 0])[0], 6)
})

test('a race saved in the game: kept as its nudge, only where it differs from the code\'s, and classes kept', () => {
  const dex = Race.raceDex('angola')
  // saving the race as it is changes nothing: no `races` key
  assert.equal(Race.classDexWithRace(null, 'angola', dex).races, undefined)
  const mine = { ...dex, roles: [2, 1, 0, 5] }
  const saved = Race.classDexWithRace(null, 'angola', mine)
  assert.deepEqual(Object.keys(saved.races), ['angola'])
  assert.deepEqual(saved.chi, Pick.CODE_CLASS_DEX.chi)
  // read back: the race gets exactly those diagrams; the others keep the code's
  const nudges = Race.raceNudgesOver(saved)
  assert.deepEqual(Race.nudged(Pick.classDex('chi').roles, nudges.angola.roles), [2, 1, 0, 5])
  assert.deepEqual(nudges.sedosa.roles, Race.CODE_RACE_NUDGES.sedosa.roles)
  // the read form (for the confirmation) and back to the file
  assert.deepEqual(Race.classDexFile(Race.classDexRead(saved), Race.classDexRead(saved).races), saved)
})

test('the game as it was saved in percentages (28/12/2026) reads as the code\'s levels, the admin\'s races included', () => {
  const live = {
    chi: { roles: [47, 3, 3, 47], weapons: [50, 13, 37], instruments: [10, 33, 16, 41] },
    ken: { roles: [17, 16, 32, 35], weapons: [33, 23, 44], instruments: [38, 37, 14, 11] },
    pig: { roles: [3, 47, 47, 3], weapons: [20, 50, 30], instruments: [46, 6, 31, 17] },
    homi: { roles: [25, 25, 25, 25], weapons: [34, 33, 33], instruments: [17, 30, 3, 50] },
    muie: { roles: [25, 25, 25, 25], weapons: [34, 33, 33], instruments: [0, 25, 50, 25] },
    races: {
      'humano-menina': { roles: [0, 0, -5, 5], weapons: [-5, -12, 17], instruments: [45, -22, 0, -23] },
      'humano-homem-zumbi': { roles: [25, -20, 17, -22], weapons: [-12, -5, 17], instruments: [-17, 20, 1, -4] },
      'humano-menina-zumbi': { roles: [-12, -6, -7, 25], weapons: [-17, 0, 17], instruments: [50, -18, -18, -14] },
      'humano-menino-zumbi': { roles: [25, -2, -20, -3], weapons: [16, -6, -10], instruments: [-10, 20, 4, -14] },
      'humano-mulher-zumbi': { roles: [-11, 25, -3, -11], weapons: [-19, 17, 2], instruments: [0, -4, 0, 4] },
    },
  }
  assert.deepEqual(Pick.classDexOver(live), Pick.CODE_CLASS_DEX)
  assert.deepEqual(Race.raceNudgesOver(live), Race.raceNudgesOver(null))
  // saving anything over it writes the whole part in levels
  const saved = Race.classDexWithRace(live, 'angola', { ...Race.raceDex('angola'), roles: [2, 1, 0, 5] })
  assert.deepEqual(Object.keys(saved.races), ['angola'])
  assert.deepEqual(Race.classDexRead(saved).races['humano-menina'], Race.raceNudgesOver(live)['humano-menina'])
  // a race the admin changes in an old part keeps what it had
  const other = Race.raceNudgesOver({ ...live, races: { angola: { roles: [3, 0, 0, -3], weapons: [0, 0, 0], instruments: [0, 0, 0, 0] } } })
  assert.deepEqual(Race.nudged(Pick.CODE_CLASS_DEX.chi.roles, other.angola.roles), D.levelsOfShares([50, 3, 3, 44]))
  assert.deepEqual(other.angola.instruments, [0, 0, 0, 0])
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
