const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const L = loadTs('lib/chicken/lobby.ts')
const B = loadTs('lib/chicken/bot-brain.ts')
const S = loadTs('lib/pigchicken/bot-sense.ts')
const { DEFAULT_ITEMS } = loadTs('lib/pigchicken/items.ts')

const start = (devices = ['kb1', 'kb2', 'mouse', 'pad0']) => L.createLobby({ name: 'Titi' }, devices, 1000)
const ok = r => { assert.equal(r.ok, true, r.reason); return r.state }
// a fixed "random": always the middle of every range
const mid = () => 0.5
const body = (x, y = 500, extra = {}) => ({ x, y, vx: 0, grounded: true, ...extra })
const sense = (extra = {}) => ({ me: body(0), leader: body(0), ground: 500, items: [], foes: [], armed: false, empty: false, origin: { x: 0, y: 440 }, range: 1000, minHold: 0, ...extra })
// runs the brain for a while and gathers what it pressed
function run(mode, level, s, seconds, rand = mid, brain = B.createBotBrain(rand), params) {
  const dt = 1 / 60, seen = { left: 0, right: 0, run: 0, jump: 0, fire: 0, grab: 0, reload: 0, crouch: 0, presses: 0 }, aims = []
  let was = false, lost = false
  for (let t = 0; t < seconds; t += dt) {
    const out = B.botStep(brain, typeof s === 'function' ? s(t) : s, mode, level, dt, rand, params)
    for (const k of Object.keys(seen)) if (out.actions[k]) seen[k]++
    if (out.actions.fire && !was) { seen.presses++; aims.push(out.aim) }
    was = !!out.actions.fire
    lost = lost || out.lost
  }
  return { seen, aims, lost, brain }
}

test('Add bot brings a local player that is a bot: following, at the starting level, with no device', () => {
  let s = start()
  const r = L.addBotPlayer(s, 2000); s = ok(r)
  assert.equal(r.player.kind, 'local')
  assert.equal(r.player.name, 'Bot 1')
  assert.deepEqual(r.player.inputs, [])
  assert.deepEqual(L.activeBot(r.player), { mode: 'follow', level: L.BOT_LEVEL_START })
  // the first player keeps every device, and still owns the lobby
  assert.deepEqual(s.players[0].inputs, ['kb1', 'kb2', 'mouse', 'pad0'])
  assert.equal(s.ownerId, s.players[0].id)
  // bots count among the local players of this computer
  s = ok(L.addBotPlayer(s, 3000)); s = ok(L.addBotPlayer(s, 4000))
  assert.equal(L.localPlayers(s).length, L.LOCAL_MAX)
  assert.equal(L.addBotPlayer(s, 5000).ok, false)
  assert.equal(L.addLocalPlayer(s, 5000).ok, false)
  assert.deepEqual(L.localPlayers(s).slice(1).map(p => p.name), ['Bot 1', 'Bot 2', 'Bot 3'])
})

test('the Bot column cycles a local player: off, follow, musical, damage, off; its devices go back to the first player', () => {
  let s = start()
  const r = L.addLocalPlayer(s, 2000); s = ok(r)
  const id = r.player.id
  assert.deepEqual(r.player.inputs, ['pad0'])
  assert.equal(L.activeBot(r.player), null)
  s = ok(L.setEditor(s, s.ownerId, id, true))
  const modes = []
  for (let i = 0; i < 4; i++) { s = ok(L.cycleBot(s, id)); modes.push(L.activeBot(s.players[1])?.mode ?? 'off') }
  assert.deepEqual(modes, ['follow', 'musical', 'damage', 'off'])
  // as a bot it gave its gamepad back and lost Edit mode; off again it has none until one is given
  assert.deepEqual(s.players[1].inputs, [])
  assert.deepEqual(s.players[0].inputs, ['kb1', 'kb2', 'mouse', 'pad0'])
  assert.equal(L.canEditPatio(s, id), false)
  s = ok(L.assignDevice(s, 'pad0', id))
  assert.deepEqual(s.players[1].inputs, ['pad0'])
  // the first player is never a bot
  assert.equal(L.cycleBot(s, s.players[0].id).ok, false)
})

test('a bot takes no device and no Edit mode, and a new device never goes to it', () => {
  let s = start(['kb1', 'mouse'])
  const r = L.addBotPlayer(s, 2000); s = ok(r)
  const id = r.player.id
  assert.equal(L.assignDevice(s, 'mouse', id).ok, false)
  assert.equal(L.setEditor(s, s.ownerId, id, true).ok, false)
  s = L.adoptDevices(s, ['kb1', 'mouse', 'pad0'])
  assert.deepEqual(s.players[1].inputs, [])
  assert.ok(s.players[0].inputs.includes('pad0'))
  // the owner removes it like any player
  s = ok(L.removePlayer(s, s.ownerId, id))
  assert.equal(s.players.length, 1)
})

test('the level beside the icon goes 1 to 5 and round, and is kept while the bot is off', () => {
  let s = start()
  const r = L.addBotPlayer(s, 2000); s = ok(r)
  const id = r.player.id, seen = []
  for (let i = 0; i < 5; i++) { s = L.cycleBotLevel(s, id); seen.push(L.activeBot(s.players[1]).level) }
  assert.deepEqual(seen, [4, 5, 1, 2, 3])
  s = L.cycleBotLevel(s, id)
  for (let i = 0; i < 3; i++) s = ok(L.cycleBot(s, id)) // musical, damage, off
  assert.equal(L.activeBot(s.players[1]), null)
  // off: the number does nothing
  assert.equal(L.cycleBotLevel(s, id).players[1].bot.level, 4)
  s = ok(L.cycleBot(s, id))
  assert.deepEqual(L.activeBot(s.players[1]), { mode: 'follow', level: 4 })
})

test('which items each mode goes for: instruments for the musical one, firearms for the damaging one', () => {
  const kind = id => S.botItemKind(id, DEFAULT_ITEMS[id])
  const firearms = Object.keys(DEFAULT_ITEMS).filter(id => kind(id) === 'firearm').sort()
  assert.deepEqual(firearms, ['launcher', 'pistol', 'pump', 'rifle', 'smg', 'sniper'])
  for (const id of ['flute', 'sax', 'trumpet', 'guitar', 'violin', 'hangdrum', 'harmonica']) assert.equal(kind(id), 'instrument', id)
  for (const id of ['bat', 'passagua', 'bow', 'grenade', 'cage', 'key', 'mjolnir', 'boomerang', 'cardsRed', 'cardsBlue', 'hook', 'maryjane', 'peck']) assert.equal(kind(id), null, id)
  assert.equal(S.botWants('follow'), null)
  assert.equal(S.botWants('musical'), 'instrument')
  assert.equal(S.botWants('damage'), 'firearm')
})

test('the enemies a bot shoots: aliens, zombies and the undead that got up; never dummies, the dead or the converted', () => {
  const t = (kind, extra = {}) => ({ kind, deadT: 0, state: 'walk', hp: 10, ...extra })
  assert.equal(S.botFoe(t('alien')), true)
  assert.equal(S.botFoe(t('zombie')), true)
  assert.equal(S.botFoe(t('undead', { data: { phase: 'walk' } })), true)
  assert.equal(S.botFoe(t('undead', { data: { phase: 'down' } })), false)
  assert.equal(S.botFoe(t('dummy')), false)
  assert.equal(S.botFoe(t('button')), false)
  assert.equal(S.botFoe(t('alien', { deadT: 0.2 })), false)
  assert.equal(S.botFoe(t('alien', { state: 'converted' })), false)
  assert.equal(S.botFoe(t('alien', { shield: 1 })), false)
})

test('a wall between the bot and an enemy stops its shots; a note only stops at what stops notes', () => {
  const wall = { l: 90, r: 110, t: 0, b: 200 }
  assert.equal(S.shotBlocked([wall], 0, 100, 300, 100, false), true)
  assert.equal(S.shotBlocked([wall], 0, 100, 80, 100, false), false)
  assert.equal(S.shotBlocked([wall], 0, 300, 300, 300, false), false)
  assert.equal(S.shotBlocked([{ ...wall, shots: false }], 0, 100, 300, 100, false), false)
  assert.equal(S.shotBlocked([wall], 0, 100, 300, 100, true), false)
  assert.equal(S.shotBlocked([{ ...wall, notes: true }], 0, 100, 300, 100, true), true)
  // straight up through a floor
  assert.equal(S.shotBlocked([{ l: -50, r: 50, t: 40, b: 60 }], 0, 100, 0, 0, false), true)
})

test('following: it rests near the player, goes after them once they leave its gap, and keeps more distance than a chick', () => {
  assert.ok(B.BOT_FOLLOW.gap[0] > 100 && B.BOT_FOLLOW.offset > 70)
  // beside the player: no walking toward anything (a step of its own does not count as running)
  const near = run('follow', 3, sense({ leader: body(60) }), 3)
  assert.equal(near.seen.run, 0)
  // the player far to the right: it walks right, and runs (far beyond level 3's running distance)
  const far = run('follow', 3, sense({ leader: body(1200) }), 3)
  assert.ok(far.seen.right > 60 && far.seen.left === 0)
  assert.ok(far.seen.run > 60)
  assert.equal(far.seen.fire + far.seen.grab, 0)
  // level 1 takes it easy: at the same distance it only walks
  const calm = run('follow', 1, sense({ leader: body(700) }), 3)
  const quick = run('follow', 5, sense({ leader: body(700) }), 3)
  assert.equal(calm.seen.run, 0)
  assert.ok(quick.seen.run > 60)
})

test('following: it jumps, again and again in the air, to get up to where the player is, and drops through the floor to get down', () => {
  let grounded = true
  // the player on a platform above: jumps (presses with gaps between them: each one a new jump or wing beat)
  const up = run('follow', 4, t => sense({ me: body(0, 500, { grounded: t < 0.5 || (grounded = false) }), leader: body(120, 200) }), 4)
  assert.ok(up.seen.jump > 30)
  // the player below, the bot on a floating floor: Agachar + Pular with no direction
  const down = run('follow', 4, sense({ me: body(0, 200), leader: body(60, 500) }), 5)
  assert.ok(down.seen.crouch > 0 && down.seen.jump > 0)
  // on the main ground there is nothing to drop through
  const flat = run('follow', 4, sense({ me: body(0, 500), leader: body(60, 700) }), 5)
  assert.equal(flat.seen.crouch, 0)
})

test('lost: far away for a while, the caller drops it beside the player', () => {
  assert.equal(run('follow', 3, sense({ leader: body(4000) }), 2).lost, false)
  assert.equal(run('follow', 3, sense({ leader: body(4000) }), 4).lost, true)
})

test('musical: it goes for an instrument on the ground, takes it once offered, and then plays phrases of notes', () => {
  // an instrument to the left, the player to the right: the instrument first
  const go = run('musical', 3, sense({ leader: body(900), items: [{ x: -300, y: 500, offered: false }] }), 1.5)
  assert.ok(go.seen.left > 60 && go.seen.right === 0 && go.seen.grab === 0)
  // standing on it: Pegar, in presses
  const take = run('musical', 3, sense({ items: [{ x: 2, y: 500, offered: true }] }), 1.5)
  assert.ok(take.seen.grab > 0 && take.seen.grab < 60)
  // on the table over it (the item just below, out of reach): it gets down; under the one it lies on: it jumps up
  const over = run('musical', 3, sense({ me: body(0, 444), items: [{ x: 2, y: 500, offered: false }] }), 4)
  assert.ok(over.seen.crouch > 0 && over.seen.grab === 0)
  const under = run('musical', 3, sense({ items: [{ x: 2, y: 444, offered: false }] }), 4)
  assert.ok(under.seen.jump > 0)
  // too far for its level: it stays with the player
  const ignore = run('musical', 1, sense({ leader: body(900), items: [{ x: -600, y: 500, offered: false }] }), 3)
  assert.ok(ignore.seen.right > 0 && ignore.seen.left === 0)
  // a follow bot never goes for items
  assert.equal(run('follow', 5, sense({ items: [{ x: 2, y: 500, offered: true }] }), 2).seen.grab, 0)
  // with the instrument in the hand and nobody in sight: not a note
  assert.equal(run('musical', 5, sense({ armed: true }), 20).seen.fire, 0)
  // an enemy out of its level's sight or behind something that stops notes: still quiet
  assert.equal(run('musical', 1, sense({ armed: true, foes: [{ id: 7, x: 700, y: 440, clear: true }] }), 10).seen.fire, 0)
  assert.equal(run('musical', 3, sense({ armed: true, foes: [{ id: 7, x: 400, y: 440, clear: false }] }), 10).seen.fire, 0)
  // playing for nothing (Musical toca sem inimigo): notes, aimed in the upper half, each one a step away from the last
  let n = 0
  const rand = () => (n = (n * 9301 + 49297) % 233280) / 233280
  const idle = B.botParamsOver({ idleNotes: true })
  const play = run('musical', 3, sense({ armed: true }), 20, rand, B.createBotBrain(rand), idle)
  assert.ok(play.seen.presses >= 10)
  assert.ok(play.aims.every(a => a !== null && a <= 0.31 && a >= -Math.PI - 0.31 || a > Math.PI - 0.31))
  assert.ok(new Set(play.aims.map(a => a.toFixed(2))).size > 5)
  // with an enemy in sight the notes go at it, once the reaction of its level is over; gone, the notes stop
  const foe = { id: 7, x: 400, y: 440, clear: true }
  const at = run('musical', 3, sense({ armed: true, foes: [foe] }), 10)
  assert.ok(at.aims.length > 3 && at.aims.every(a => Math.abs(a) < 0.3))
  const first = level => { const b = B.createBotBrain(mid); for (let i = 0; i < 600; i++) if (B.botStep(b, sense({ armed: true, foes: [foe] }), 'musical', level, 1 / 60, mid).actions.fire) return i / 60; return Infinity }
  assert.ok(first(1) > first(3) && first(3) > first(5) && first(1) >= B.BOT_LEVELS[0].notice[0], `${first(1)} ${first(3)} ${first(5)}`)
  const gone = run('musical', 5, t => sense({ armed: true, foes: t < 3 ? [foe] : [] }), 8)
  const late = run('musical', 5, t => sense({ armed: true, foes: t < 3 ? [foe] : [] }), 3)
  assert.ok(late.seen.presses > 3 && gone.seen.presses <= late.seen.presses + 1, `${late.seen.presses} ${gone.seen.presses}`)
})

test('damage: it goes for a firearm, and with it shoots the nearest enemy it can hit', () => {
  const take = run('damage', 3, sense({ items: [{ x: 2, y: 500, offered: true }] }), 1.5)
  assert.ok(take.seen.grab > 0)
  // nothing to shoot at: not a shot
  assert.equal(run('damage', 5, sense({ armed: true }), 5).seen.fire, 0)
  // an enemy to the left, at the height of its item: the aim turns there, then shots
  const foe = { id: 3, x: -500, y: 440, clear: true }
  const shoot = run('damage', 3, sense({ armed: true, foes: [foe] }), 6)
  assert.ok(shoot.seen.presses >= 3)
  assert.ok(shoot.aims.every(a => Math.abs(Math.abs(a) - Math.PI) < 0.2))
  // behind a wall, out of its sight or beyond the item's range: no shot
  assert.equal(run('damage', 3, sense({ armed: true, foes: [{ ...foe, clear: false }] }), 6).seen.fire, 0)
  assert.equal(run('damage', 1, sense({ armed: true, foes: [{ ...foe, x: -900 }] }), 6).seen.fire, 0)
  assert.equal(run('damage', 5, sense({ armed: true, range: 300, foes: [foe] }), 6).seen.fire, 0)
  // a weapon that shoots once per press: taps, many more of them than the long holds of an automatic one
  const taps = run('damage', 5, sense({ armed: true, auto: false, foes: [foe] }), 6), holds = run('damage', 5, sense({ armed: true, auto: true, foes: [foe] }), 6)
  assert.ok(taps.seen.presses > holds.seen.presses * 2 && taps.seen.presses > 25, `${taps.seen.presses} ${holds.seen.presses}`)
  // out of shots: Recarregar, no firing
  const dry = run('damage', 3, sense({ armed: true, empty: true, foes: [foe] }), 3)
  assert.ok(dry.seen.reload >= 1 && dry.seen.fire === 0)
  // a follow bot never shoots
  assert.equal(run('follow', 5, sense({ armed: true, foes: [foe] }), 5).seen.fire, 0)
})

test('the levels: each one reacts sooner, shoots more and aims better than the one before', () => {
  const foe = { id: 3, x: 400, y: 440, clear: true }
  const shots = [1, 2, 3, 4, 5].map(level => run('damage', level, sense({ armed: true, foes: [foe] }), 12).seen.fire)
  for (let i = 1; i < shots.length; i++) assert.ok(shots[i] > shots[i - 1], `level ${i + 1}: ${shots}`)
  const notes = [1, 2, 3, 4, 5].map(level => run('musical', level, sense({ armed: true, foes: [{ ...foe, x: 300 }] }), 20).seen.presses)
  for (let i = 1; i < notes.length; i++) assert.ok(notes[i] > notes[i - 1], `level ${i + 1}: ${notes}`)
  // level 1 gives few shots; level 5 is on the trigger most of the time
  assert.ok(shots[0] < 12 * 60 * 0.08 && shots[4] > 12 * 60 * 0.7, String(shots))
  const levels = B.BOT_LEVELS
  assert.equal(levels.length, L.BOT_LEVEL_MAX)
  for (let i = 1; i < levels.length; i++) {
    assert.ok(levels[i].react[1] < levels[i - 1].react[1] && levels[i].runFar < levels[i - 1].runFar)
    assert.ok(levels[i].aimErr < levels[i - 1].aimErr && levels[i].sight > levels[i - 1].sight && levels[i].seek > levels[i - 1].seek)
    assert.ok(levels[i].shotRest[1] < levels[i - 1].shotRest[1] && levels[i].noteRest[1] < levels[i - 1].noteRest[1])
  }
})

test('the bots trail the player a fifth slower than at first (20/12): the reaction before going after them', () => {
  const before = [[0.9, 2], [0.6, 1.4], [0.35, 0.9], [0.15, 0.5], [0.03, 0.12]]
  B.BOT_LEVELS.forEach((l, i) => before[i].forEach((v, k) => assert.ok(Math.abs(l.react[k] - v * 1.2) < 1e-9, `level ${i + 1}`)))
  // the player walks away: the bot starts later than the old reaction would have
  // (it went after them once and caught up: it rests with its level's reaction; then they walk away again)
  const startAt = level => {
    const b = B.createBotBrain(mid)
    for (let i = 0; i < 120; i++) B.botStep(b, sense({ leader: body(900) }), 'follow', level, 1 / 60, mid)
    B.botStep(b, sense(), 'follow', level, 1 / 60, mid)
    for (let i = 0; i < 600; i++) if (B.botStep(b, sense({ leader: body(900) }), 'follow', level, 1 / 60, mid).actions.right) return i / 60
    return Infinity
  }
  const mean = l => (l.react[0] + l.react[1]) / 2
  ;[1, 3, 5].forEach(level => assert.ok(Math.abs(startAt(level) - mean(B.BOT_LEVELS[level - 1])) < 0.03, `level ${level}: ${startAt(level)}`))
  assert.ok(startAt(3) > (0.35 + 0.9) / 2 + 0.1)
})

test('Bots editor: the code\'s numbers with a saved set over them; anything broken stays the code\'s; the brain uses them', () => {
  const C = B.CODE_BOT_PARAMS
  assert.deepEqual(B.botParamsOver(null), C)
  assert.deepEqual(C.levels['3'].react, B.BOT_LEVELS[2].react)
  assert.equal(C.showAim, false); assert.equal(C.idleNotes, false)
  const p = B.botParamsOver({ levels: { 2: { sight: 777, react: [3, 1], turn: 'x' } }, follow: { gap: [10, 'y'], lostTime: 999 }, showAim: true, nope: 1 })
  assert.equal(p.levels['2'].sight, 777)
  assert.deepEqual(p.levels['2'].react, [1, 3]) // the two points in order
  assert.equal(p.levels['2'].turn, C.levels['2'].turn)
  assert.deepEqual(p.follow.gap, [20, C.follow.gap[1]]) // clamped to the editor's limits; a broken point stays
  assert.equal(p.follow.lostTime, 20)
  assert.equal(p.showAim, true); assert.equal('nope' in p, false)
  // every number of a level and of the following has its field in the editor
  const shown = B.BOT_LEVEL_META.flatMap(g => g.fields.map(f => f.key))
  for (const k of ['react', 'runFar', 'hopCool', 'seek', 'sight', 'notice', 'aimErr', 'turn', 'shotHold', 'shotRest', 'phrase', 'noteRest', 'phraseRest', 'dodge']) assert.ok(shown.includes(k), k)
  // a blind bot (sight 0) never fires; one that sees far does
  const foe = { id: 3, x: 400, y: 440, clear: true }
  const blind = B.botParamsOver({ levels: { 5: { sight: 0 } } })
  assert.equal(run('damage', 5, sense({ armed: true, foes: [foe] }), 4, mid, undefined, blind).seen.fire, 0)
  assert.ok(run('damage', 5, sense({ armed: true, foes: [foe] }), 4, mid, undefined, C).seen.fire > 0)
})

test('only an Objeto duro is in a bot\'s way up or down: its whole stretch, side by side pieces joined', () => {
  const boxes = [
    { l: 100, r: 300, t: 300, b: 320, hard: true }, { l: 300, r: 520, t: 300, b: 320, hard: true },
    { l: 600, r: 800, t: 300, b: 320, solid: true }, // a floor that lets her through
    { l: 0, r: 2000, t: 100, b: 120, hard: true }, // above where it is going
  ]
  assert.deepEqual(S.roofOver(boxes, 200, 440, 300), { l: 100, r: 520 })
  assert.equal(S.roofOver(boxes, 700, 440, 300), null)
  assert.equal(S.roofOver(boxes, 60, 440, 300), null)
  // the one over the place it goes to is not in the way
  assert.equal(S.roofOver(boxes, 200, 280, 200), null)
  assert.deepEqual(S.floorUnder(boxes, 400, 300), { l: 100, r: 520 })
  assert.equal(S.floorUnder(boxes, 700, 300), null)
  assert.equal(S.floorUnder(boxes, 400, 500), null)
})

test('in the air it beats its wings as it starts to fall, in short presses', () => {
  const up = vy => run('follow', 4, sense({ me: body(0, 400, { grounded: false, vy }), leader: body(100, 100) }), 0.8).seen.jump
  // still going up fast: a beat now would only cut the jump short
  assert.equal(up(-400), 0)
  const falling = up(60)
  assert.ok(falling > 8 && falling < 40, String(falling))
})

test('under an Objeto duro it walks past its nearer end, goes straight up there and only then over to the place', () => {
  const roof = { l: -200, r: 600 }
  const brain = B.createBotBrain(mid)
  const base = { leader: body(100, 200), roofOver: (x, from, to) => (x >= roof.l && x <= roof.r && to <= 300 && from >= 300 ? roof : null) }
  // under it: toward the left end (the nearer one), no jumping on the way
  const a = run('follow', 4, sense({ ...base, me: body(0) }), 1, mid, brain)
  assert.ok(a.seen.left > 40 && a.seen.right === 0 && a.seen.jump === 0)
  assert.equal(brain.route.x, roof.l - B.BOT_FOLLOW.edge)
  // past the end: up, with no walking back under it
  const b = run('follow', 4, sense({ ...base, me: body(roof.l - B.BOT_FOLLOW.edge) }), 1, mid, brain)
  assert.ok(brain.rise && b.seen.jump > 0 && b.seen.right === 0)
  // above the place: over to it
  const c = run('follow', 4, sense({ ...base, me: body(roof.l - B.BOT_FOLLOW.edge, 150, { grounded: false, vy: 50 }) }), 1, mid, brain)
  assert.ok(!brain.rise && c.seen.right > 0)
})

test('jumping from the same height again and again, it walks aside before the next try', () => {
  const brain = B.createBotBrain(mid)
  const out = run('follow', 5, sense({ leader: body(100, 200) }), 6, mid, brain)
  // (level 5 jumps at once each time it lands: after the tries, a walk aside)
  assert.ok(out.seen.jump > 0 && out.seen.left + out.seen.right > 20)
  assert.ok(brain.search.n >= 1)
})

test('its owner on a toy: the bot goes to the free seat and presses Pegar there; the time to get on is drawn from 0 to Entra no brinquedo, and its last stop turns it off', () => {
  // the seat to the left, its owner to the right: the seat first, even for a follow bot
  const go = run('follow', 3, sense({ leader: body(900), ride: { x: -300, y: 500, near: false } }), 1.5)
  assert.ok(go.seen.left > 60 && go.seen.right === 0 && go.seen.grab === 0)
  const take = run('follow', 3, sense({ ride: { x: 2, y: 500, near: true } }), 1)
  assert.ok(take.seen.grab > 0)
  // before an item it wanted
  const both = run('musical', 3, sense({ items: [{ x: 300, y: 500, offered: false }], ride: { x: -300, y: 500, near: false } }), 1)
  assert.ok(both.seen.left > 30 && both.seen.right === 0)
  const f = B.CODE_BOT_PARAMS.follow
  assert.equal(f.rideDelay, 10)
  assert.equal(B.botRideDelay(f, () => 0), 0)
  assert.equal(B.botRideDelay(f, () => 0.999), 9.99)
  assert.equal(B.botRideDelay({ ...f, rideDelay: B.RIDE_OFF }, () => 0.5), null)
  assert.equal(B.botParamsOver({ follow: { rideDelay: 99 } }).follow.rideDelay, B.RIDE_OFF)
  assert.ok(B.BOT_FOLLOW_META.find(m => m.key === 'rideDelay').off === B.RIDE_OFF)
})

// ---------- the NPCs (lib/pigchicken/npc.ts): an element of the layout with the bots' brain and its own AI ----------
const N = loadTs('lib/pigchicken/npc.ts')
const LAY = loadTs('lib/pigchicken/layout.ts')

test('an NPC keeps only what it knows: its name, look, routine, level and the AI fields changed on it', () => {
  assert.deepEqual(N.normalizeNpc(null), N.defaultNpc())
  const n = N.normalizeNpc({ name: '  Dona Cocó  ', breed: 'nada', face: -1, routine: 'dance', radius: 99999, level: 9,
    ai: { level: { react: [3, 1], runFar: 'x', sight: 5000, nope: 1, seek: [1, 2] }, follow: { gap: [50, 60], offset: [1, 2], other: 3 } } })
  assert.equal(n.name, 'Dona Cocó')
  assert.equal(n.breed, N.DEFAULT_NPC_BREED)
  assert.equal(n.face, -1)
  assert.equal(n.routine, 'wander')
  assert.equal(n.radius, N.NPC_RADIUS.max)
  assert.equal(n.level, 5)
  // (ranges in order, inside their limits; a range where a number goes, or the other way round, is dropped)
  assert.deepEqual(n.ai, { level: { react: [1, 3], sight: 2500 }, follow: { gap: [50, 60] } })
  const el = LAY.normalizeElement({ id: 'npc-1', kind: 'npc', x: 10, y: 20, w: 5, h: 5, params: { npc: { name: 'Zé', routine: 'follow' } } })
  assert.equal(el.kind, 'npc')
  assert.deepEqual([el.w, el.h], [N.NPC_BOX.w, N.NPC_BOX.h])
  assert.equal(el.params.npc.routine, 'follow')
  assert.deepEqual(LAY.defaultParams('npc'), { npc: N.defaultNpc() })
})

test("an NPC's numbers are the bots' of its level with its own changes; Parado stays at its spot", () => {
  const base = B.CODE_BOT_PARAMS
  const p = N.npcBotParams(N.normalizeNpc({ level: 2, ai: { level: { react: [0.1, 0.2] }, follow: { hopRate: 0.5 } } }), base)
  assert.deepEqual(p.levels['2'].react, [0.1, 0.2])
  assert.deepEqual(p.levels['3'].react, base.levels['3'].react)
  assert.equal(p.levels['2'].runFar, base.levels['2'].runFar)
  assert.equal(p.follow.hopRate, 0.5)
  const stay = N.npcBotParams(N.normalizeNpc({ routine: 'stay', ai: { follow: { hopRate: 0.5 } } }), base)
  assert.deepEqual([stay.follow.offset, stay.follow.wanderRate, stay.follow.hopRate], [0, 0, 0])
  assert.ok(stay.follow.gap[1] <= 30)
})

test('an NPC follows the nearest player within its radius of home, else goes back home', () => {
  const home = { x: 1000, y: 500 }
  const follow = N.normalizeNpc({ routine: 'follow', radius: 600 })
  const near = body(1300), nearer = body(900), far = body(2100)
  assert.deepEqual(N.npcLeader(follow, home, [far, near, nearer]), { ...nearer, player: true })
  const back = N.npcLeader(follow, home, [far])
  assert.equal(back.player, false)
  assert.deepEqual([back.x, back.y], [1000, 500])
  assert.equal(N.npcLeader(N.normalizeNpc({ routine: 'wander' }), home, [nearer]).player, false)
  // driven by the brain, it walks to the one it follows
  const brain = B.createBotBrain(mid)
  let me = body(1000), right = 0
  for (let t = 0; t < 4; t += 1 / 60) {
    const out = B.botStep(brain, sense({ me, leader: N.npcLeader(follow, home, [body(1550)]) }), 'follow', 3, 1 / 60, mid, N.npcBotParams(follow, B.CODE_BOT_PARAMS))
    if (out.actions.right) right++
  }
  assert.ok(right > 0)
})

test("an NPC's talk keeps its lines, answers and ways in their limits, and goes line by line", () => {
  const long = 'a'.repeat(300)
  const n = N.normalizeNpc({ first: 'b', barks: ['  Oi  ', '', long, 3],
    lines: [
      { id: 'a', who: 'npc', text: '  Olá,   tudo bem? ', to: 'zz' },
      { id: 'b', who: 'player', text: long, to: 'end' },
      { id: 'a', text: 'pergunta', choices: [{ text: 'Sim', to: 'a' }, { text: 'Não', to: 'end' }, { text: 'x' }, { text: 'y' }, { text: 'z' }] },
      'nada',
    ] })
  assert.equal(n.lines.length, 3)
  assert.deepEqual(n.lines.map(l => l.id), ['a', 'b', 'l3'])
  assert.equal(n.lines[0].text, 'Olá, tudo bem?')
  assert.equal(n.lines[0].to, 'next') // (a way to a line that is not there goes on to the next one)
  assert.equal(n.lines[1].who, 'player')
  assert.equal(n.lines[1].text.length, N.NPC_LINE_MAX)
  assert.equal(n.lines[2].who, 'npc')
  assert.equal(n.lines[2].choices.length, N.NPC_CHOICES_MAX)
  assert.equal(n.lines[2].choices[2].to, 'next')
  assert.equal(n.first, 'b')
  assert.deepEqual(n.barks, ['Oi', 'a'.repeat(N.NPC_BARK_MAX)])
  assert.equal(N.normalizeNpc({ first: 'nope', lines: [{ id: 'a', text: 'x' }] }).first, '')
  // the first talk starts at `first`, the others at the first line; nothing to say: no talk
  assert.equal(N.npcTalkStart(n, false), 'b')
  assert.equal(N.npcTalkStart(n, true), 'a')
  assert.equal(N.npcTalkStart(N.defaultNpc(), false), null)
  // next, end, a line by its id, an answer
  assert.equal(N.npcTalkNext(n, 'a'), 'b')
  assert.equal(N.npcTalkNext(n, 'b'), null)
  assert.equal(N.npcTalkNext(n, 'l3', 0), 'a')
  assert.equal(N.npcTalkNext(n, 'l3', 1), null)
  assert.equal(N.npcTalkNext(n, 'l3', 2), null) // (next after the last line: the end)
  assert.equal(N.newNpcLineId(n.lines), 'l4')
})

// ---------- the challenger: an NPC that invites whoever gets ready at a Mesa de chickenchess ----------
test("a challenger's invitation: every way through its talk ends in a match, a goodbye or the line of a taken table", () => {
  const say = { id: 'l1', who: 'npc', text: 'Oi', to: 'end', choices: [] }
  const raw = { routine: 'chess', ...N.npcChallenge([say]) }, n = N.normalizeNpc(raw)
  assert.deepEqual(n.lines, raw.lines); assert.deepEqual(n.chess, raw.chess)
  // the answers picked, in order: what it says on the way and how it ends
  const walk = (from, picks) => {
    const said = []
    for (let id = from; ;) {
      said.push(id)
      const line = n.lines.find(l => l.id === id), pick = line.choices.length ? line.choices.findIndex(c => c.text === picks[0]) : 0
      if (line.choices.length) picks = picks.slice(1)
      const way = N.npcTalkWay(n, id, pick), next = N.npcTalkNext(n, id, pick)
      if (!next) return [said, way]
      id = next
    }
  }
  assert.deepEqual(walk('offer', ['Sim', 'Sim']), [['offer', 'ask', 'luck'], 'play'])
  assert.deepEqual(walk('offer', ['Sim', 'Não']), [['offer', 'ask', 'luck', 'bye', 'call'], 'end'])
  assert.deepEqual(walk('l1', ['Não', 'Sim']), [['l1', 'ask', 'cards', 'freeze', 'shield', 'plan', 'ah', 'charm', 'notes', 'wild', 'match'], 'play'])
  assert.deepEqual(walk('other', []), [['other', 'go'], 'end'])
  assert.deepEqual(walk('full', []), [['full', 'wait'], 'end'])
  // its wait is kept in order and in its limits; a line that is not there is no line
  assert.deepEqual(N.normalizeNpc({ chess: { wait: [90, 2], approach: 'zz' } }).chess, { game: 'chess', bot: 'easy', wait: [2, 60], approach: '', other: '', full: '', nokey: '' })
  // the other ready-made ones: plain chess with something on the table, and ChickenChess for who brings a Chave
  const talk = (talk, picks, hasKey) => {
    const m = N.normalizeNpc({ routine: 'chess', ...talk }), said = []
    for (let id = m.lines[0].id; ;) {
      said.push(id)
      const line = m.lines.find(l => l.id === id), pick = line.choices.length ? line.choices.findIndex(c => c.text === picks[0]) : 0
      if (line.choices.length) picks = picks.slice(1)
      const way = N.npcTalkWay(m, id, pick), next = N.npcTalkNext(m, id, pick, hasKey)
      if (!next) return [said, way]
      id = next
    }
  }
  const bet = N.npcChessChallenge([say], { yes: 'Valendo.', no: 'Mesmo?' })
  assert.deepEqual(talk(bet, ['Sim', 'Opa, bora']), [['l1', 'ask', 'yes'], 'play'])
  assert.deepEqual(talk(bet, ['Não', 'Então bora.']), [['l1', 'ask', 'no'], 'play'])
  assert.deepEqual(talk(bet, ['Não', 'Não quero mesmo, valeu']), [['l1', 'ask', 'no'], 'end'])
  assert.deepEqual(talk(N.npcKeyChallenge(), ['Sim', 'Entregar a Chave'], true), [['ask', 'know', 'hand'], 'play'])
  assert.deepEqual(talk(N.npcKeyChallenge(), ['Bora'], false), [['ask', 'nokey'], 'chess'])
  assert.deepEqual(talk(N.npcKeyChallenge(), ['Agora não'], false), [['ask', 'nokey', 'bye'], 'end'])
})

test('an NPC line that gives an item: kept only when the item exists, and skipped by who already has it', () => {
  const N = loadTs('lib/pigchicken/npc.ts')
  const n = N.normalizeNpc({ lines: [{ id: 'a', text: 'Oi' }, { id: 'b', text: 'Tome', give: 'sticks' }, { id: 'c', text: 'Vai', give: 'nope' }] })
  assert.equal(n.lines[1].give, 'sticks'); assert.equal(n.lines[2].give, undefined)
  assert.equal(N.npcTalkSaid(n, 'b', () => false), 'b')
  assert.equal(N.npcTalkSaid(n, 'b', i => i === 'sticks'), 'c')
  assert.equal(N.npcTalkSaid({ ...n, lines: n.lines.slice(0, 2) }, 'b', () => true), null)
})

test('an NPC talk left in the middle still hands over what was to come, once', () => {
  const N = loadTs('lib/pigchicken/npc.ts')
  const n = N.normalizeNpc({ lines: [{ id: 'a', text: 'Oi' }, { id: 'b', text: 'Escuta' }, { id: 'c', text: 'Tome', give: 'sticks', to: 'end' }] })
  assert.equal(N.npcGiftAhead(n, 'a', () => false).id, 'c'); assert.equal(N.npcGiftAhead(n, 'b', () => false).id, 'c')
  assert.equal(N.npcGiftAhead(n, 'a', () => true), null, 'she already has it')
  assert.equal(N.npcGiftAhead(n, 'c', () => false), null, 'it was handed over on its own line')
  const asks = N.normalizeNpc({ lines: [{ id: 'a', text: 'Quer?', choices: [{ text: 'Sim', to: 'b' }, { text: 'Não', to: 'end' }] }, { id: 'b', text: 'Tome', give: 'sticks' }] })
  assert.equal(N.npcGiftAhead(asks, 'a', () => false), null, 'nobody answered')
})
