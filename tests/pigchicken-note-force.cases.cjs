'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const { createCombat } = loadTs('lib/pigchicken/combat.ts')
const { DEFAULT_ITEMS, itemsOver } = loadTs('lib/pigchicken/items.ts')
const F = loadTs('lib/pigchicken/note-force.ts')
const PS = loadTs('lib/pigchicken/patio-settings.ts')
const swing = loadTs('lib/pigchicken/swing.ts')

const body = { x: 0, y: 0, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
function step(c, input = {}, dt = 0.016) {
  c.step(dt, body, { x: 0, y: 0 }, { x: 0, y: 0 }, 0,
    { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...input },
    [], 1000, () => {}, { peckOrigin: { x: 0, y: 0 } })
}
const run = (c, s) => { for (let t = 0; t < s; t += 0.016) step(c) }
const alien = (c, hp = 30, x = 400) => { const t = { id: 1, kind: 'alien', home: 0, x, y: 30, w: 60, h: 60, hp, maxHp: hp, flash: 0, wobble: 0, vx: 0, deadT: 0, face: 1, state: 'fly', animT: 0, data: { kind: 'temple', species: 'jelly', color: '#fff' } }; c.targets.push(t); return t }
const note = (c, item, x = 340) => c.bullets.push({ x, y: 0, vx: 900, vy: 0, dist: 0, damage: 1, pierce: 0, hits: new Set(), size: 4, drop: 0, range: 2000, item, t: 0, explode: 0, explodeDamage: 0, fuse: 0, bounce: 0, ghost: true, note: { midi: 60, color: '#fff', sym: '♪', wave: 0, phase: 0, voice: 'flute' } })

test('every note does 33 of a bar of 100, whatever plays it and whoever it hits: the fourth one turns it', () => {
  for (const item of ['flute', 'sax', 'harp', 'trombone']) for (const hp of [15, 400]) {
    const c = createCombat(), t = alien(c, hp)
    for (let i = 1; i <= 3; i++) { note(c, item); run(c, 0.2); assert.equal(t.harmony, 33 * i, item); assert.notEqual(t.state, 'converted') }
    note(c, item); run(c, 0.2)
    assert.equal(c.converted.birds, 1, `${item} ${hp}`)
  }
})

test("the Pátio's forces: attack fills the enemies', defense empties hers", () => {
  const c = createCombat(), t = alien(c)
  c.setNoteForces({ attack: 50, defense: 20 })
  note(c, 'flute'); run(c, 0.2)
  assert.equal(t.harmony, 50)
  // one sent back without becoming a nota de ataque does what a nota de defesa does
  const back = attack => { const n = c.fireNoteShot({ x: 340, y: 0, vx: 600, vy: 0, midi: 62, color: '#fff', size: 8, glow: 0.5, arriveAt: 9, source: 'x' }); n.state = 'rebated'; if (attack) n.attack = true; run(c, 0.2) }
  back(false); assert.equal(t.harmony, 70)
  back(true); assert.equal(c.converted.birds, 1, 'and 50 more fills it')
})

test('each item says what a note it rebates becomes, and the sheet keeps it', () => {
  assert.ok(Object.values(DEFAULT_ITEMS).every(d => d.rebateAs === (d.instrument || d.conducts ? 'attack' : 'defense')))
  const rebate = (item, as) => {
    const c = createCombat({ items: undefined })
    const items = structuredClone(DEFAULT_ITEMS); items[item].rebateAs = as; c.setItems(items)
    c.give(item); step(c, { slot: 1 }); run(c, 0.6)
    const d = items[item]
    const n = c.fireNoteShot({ x: 60, y: 0, vx: 0, vy: 0, midi: 64, color: '#fff', size: 8, glow: 0.5, arriveAt: c.music.time + d.meleeTime * swing.SWING_PHASES.prep, source: 'x' })
    step(c, { melee: true }); run(c, 0.3)
    return n
  }
  for (const item of ['pistol', 'flute']) for (const as of F.REBATE_KINDS) {
    const n = rebate(item, as)
    assert.equal(n.state, 'rebated', item); assert.equal(!!n.attack, as === 'attack', `${item} ${as}`)
  }
  assert.equal(itemsOver({ pistol: { rebateAs: 'attack' } }).pistol.rebateAs, 'attack')
  assert.equal(itemsOver({ pistol: { rebateAs: 'other' } }).pistol.rebateAs, 'defense')
})

test('the settings: 33 by default, whole numbers from 0 to 100, back to the default', () => {
  assert.deepEqual(PS.patioNoteForces(undefined), { attack: 33, defense: 33 })
  const s = PS.normalizePatioSettings({ noteAttack: 240, noteDefense: 12.4 })
  assert.deepEqual(PS.patioNoteForces(s), { attack: 100, defense: 12 })
  assert.deepEqual(PS.patioNoteForces(PS.patioSettingsAtDefault(s, 4)), { attack: 33, defense: 33 })
})
