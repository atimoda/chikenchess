// The match's elements in the layout and the Lobbies e bases prontos (lib/pigchicken/match-kits.ts): what each kit
// puts in the Pátio, the room a lobby closes, who is born where once a match has portals of teams, and what the
// layout keeps of each element.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const K = loadTs('lib/pigchicken/match-kits.ts')
const M = loadTs('lib/pigchicken/soul-match.ts')
const L = loadTs('lib/pigchicken/layout.ts')
const P = loadTs('lib/pigchicken/spawn-portals.ts')

const kinds = els => els.map(e => e.kind)
const of = (els, kind) => els.filter(e => e.kind === kind)

test('the layout keeps the match\'s elements and reads clean whatever was stored', () => {
  for (const kind of ['matchmanager', 'matchbutton', 'teamsign', 'soulnest']) {
    assert.ok(L.ELEMENT_KINDS.includes(kind) && L.isMatchElement(kind) && L.ELEMENT_DEFS[kind].group === 'Partida', kind)
    assert.ok(L.ELEMENT_DEFS[kind].editable && !L.ELEMENT_DEFS[kind].resizable, kind)
  }
  assert.equal(L.isMatchElement('spawn'), false)
  const manager = L.createElement('matchmanager', 0, 0)
  assert.deepEqual(manager.params.match, M.MATCH_DEFAULTS)
  assert.deepEqual([manager.w, manager.h], [M.MATCH_MANAGER_BOX.w, M.MATCH_MANAGER_BOX.h])
  const odd = L.normalizeElement({ ...manager, w: 999, params: { match: { format: 'ffa', need: 99, goal: -5, junk: 1 } } })
  assert.deepEqual([odd.w, odd.params.match.format, odd.params.match.need, odd.params.match.goal, odd.params.match.junk], [M.MATCH_MANAGER_BOX.w, 'ffa', M.MATCH_RANGES.need.max, 0, undefined])
  assert.equal(L.createElement('matchbutton', 0, 0).params.matchAction, 'start')
  assert.equal(L.normalizeElement({ ...L.createElement('matchbutton', 0, 0), params: { matchAction: 'nope' } }).params.matchAction, 'start')
  assert.equal(L.createElement('teamsign', 0, 0).params.team, 0)
  assert.equal(L.normalizeElement({ ...L.createElement('teamsign', 0, 0), params: { team: -1 } }).params.team, 0, 'a Placa is always of a team')
  assert.equal(L.normalizeElement({ ...L.createElement('soulnest', 0, 0), params: { team: -1 } }).params.team, -1, 'a Ninho may be anyone\'s')
  // a Portal de nascimento: of a team, or (nothing kept) of who has none
  assert.equal(L.createElement('spawn', 0, 0).params.team, undefined)
  assert.equal(L.normalizeElement({ ...L.createElement('spawn', 0, 0), params: { team: 2 } }).params.team, 2)
  assert.equal(L.normalizeElement({ ...L.createElement('spawn', 0, 0), params: { team: 9 } }).params.team, undefined)
})

test('with a match, who arrives is born at a portal without a team; teams by portal, at one of the teams with room', () => {
  const entry = { id: 'e', kind: 'entry', params: {} }, free = { id: 'f', kind: 'spawn', params: {} }
  const blue = { id: 'b', kind: 'spawn', params: { team: 0 } }, red = { id: 'r', kind: 'spawn', params: { team: 1 } }
  const all = [entry, free, blue, red]
  assert.deepEqual(all.map(P.portalTeam), [-1, -1, 0, 1])
  assert.equal(P.portalTeam({ kind: 'entry', params: { team: 1 } }), -1, 'the Portal de entrada is of nobody')
  assert.deepEqual(P.birthPortals(all, false, null), all, 'no match: as ever')
  assert.deepEqual(P.birthPortals(all, true, null), [entry, free])
  assert.deepEqual(P.birthPortals(all, true, [1]), [red])
  assert.deepEqual(P.birthPortals(all, true, [0, 1]), [blue, red])
  assert.deepEqual(P.birthPortals(all, true, [3]), [entry, free], 'no portal of that team: the ones without a team')
  assert.deepEqual(P.birthPortals([blue, red], true, null), [blue, red], 'none without a team: any')
  assert.deepEqual(P.teamPortals(all, 1), [red])
  assert.deepEqual(P.teamPortals(all, -1), [entry, free], 'back to the lobby')
  assert.deepEqual(P.teamPortals(all, 'any'), [blue, red], 'each for herself: a portal of any team')
  assert.deepEqual(P.teamPortals(all, 2), [])
})

test('seven lobbies, one for each kind of game, and a base for each team', () => {
  assert.deepEqual(K.LOBBY_KITS, ['hunt', 'race', 'gold', 'four', 'ffa', 'quick', 'solo'])
  assert.deepEqual(K.BASE_KITS, ['base0', 'base1', 'base2', 'base3'])
  for (const kit of [...K.LOBBY_KITS, ...K.BASE_KITS]) assert.ok(K.isMatchKit(kit), kit)
  assert.equal(K.isMatchKit('base4'), false)
  for (const kit of K.LOBBY_KITS) {
    const d = K.LOBBY_KIT_DEFS[kit], rules = K.lobbyRules(kit)
    assert.ok(d.label && d.hint, kit)
    assert.deepEqual(M.normalizeMatchRules(rules), rules, `${kit}: rules the Gerenciador keeps as they are`)
    assert.ok(rules.toBase && rules.toLobby, `${kit}: out to the bases and back`)
  }
  const r = Object.fromEntries(K.LOBBY_KITS.map(k => [k, K.lobbyRules(k)]))
  assert.deepEqual([r.hunt.format, r.hunt.pick, r.hunt.duration, r.hunt.suddenDeath], ['teams', 'choose', 300, true])
  assert.deepEqual([r.race.pick, r.race.duration, r.race.goal], ['draw', 0, 30])
  assert.deepEqual([r.gold.goldEnds, r.gold.duration], [true, 600])
  assert.deepEqual([r.four.teamCount, r.four.pick], [4, 'choose'])
  assert.deepEqual([r.ffa.format, r.ffa.duration, r.ffa.pvp], ['ffa', 180, 'match'])
  assert.deepEqual([r.quick.start, r.quick.pick, r.quick.need], ['auto', 'draw', 2])
  assert.deepEqual([r.solo.format, r.solo.need, r.solo.duration], ['ffa', 1, 120])
})

test('a lobby is a closed room with what its rules take, everything inside and on its floor', () => {
  const { wall: T, inside } = K.LOBBY_ROOM
  for (const kit of K.LOBBY_KITS) {
    const rules = K.lobbyRules(kit), box = K.matchKitBox(kit), els = K.matchKit(kit, 5000, 900)
    const walls = of(els, 'wall'), things = els.filter(e => e.kind !== 'wall')
    assert.equal(new Set(els.map(e => e.id)).size, els.length, `${kit}: an id each`)
    assert.equal(walls.length, 4, kit)
    assert.ok(walls.every(w => w.hard === true && w.params.surface.style === K.LOBBY_ROOM.style), `${kit}: hard walls`)
    // the four slabs close the box: floor, roof and a wall at each end
    const l = 5000 - box.w / 2, r = l + box.w, top = 900 - box.h
    assert.equal(box.h, inside + 2 * T)
    assert.deepEqual(walls.map(w => [w.x, w.y, w.w, w.h]), [[l, 900 - T, box.w, T], [l, top, box.w, T], [l, top + T, T, inside], [r - T, top + T, T, inside]], kit)
    // what it takes: a portal without a team, the Gerenciador, the button of a match that starts by it, a Placa a team
    assert.deepEqual(kinds(things), [
      'spawn', 'matchmanager',
      ...(rules.start === 'button' ? ['matchbutton'] : []),
      ...(rules.format === 'teams' && rules.pick === 'choose' ? Array(rules.teamCount).fill('teamsign') : []),
    ], kit)
    assert.equal(things[0].params.team, undefined, `${kit}: the lobby's portal is of nobody`)
    assert.deepEqual(of(els, 'matchmanager')[0].params.match, rules, kit)
    assert.deepEqual(of(els, 'teamsign').map(e => e.params.team), of(els, 'teamsign').map((_, i) => i), kit)
    // inside the walls, standing on the room's floor, none over another
    things.forEach((e, i) => {
      assert.ok(e.x >= l + T && e.x + e.w <= r - T && e.y >= top + T, `${kit}: ${e.kind} inside`)
      assert.equal(e.y + e.h - (e.kind === 'spawn' ? 6 : 0), 900 - T, `${kit}: ${e.kind} on the floor`)
      if (i) assert.ok(e.x >= things[i - 1].x + things[i - 1].w + K.LOBBY_ROOM.gap, `${kit}: ${e.kind} beside the one before`)
    })
    // and every one of them is an element the layout keeps as it is
    for (const e of els) assert.deepEqual(L.normalizeElement(e), e, `${kit}: ${e.kind}`)
  }
  assert.ok(K.matchKitBox('four').w > K.matchKitBox('hunt').w && K.matchKitBox('hunt').w > K.matchKitBox('quick').w)
})

test('a base: the team\'s portal, its Ninho and a Gaiola, side by side on the floor', () => {
  K.BASE_KITS.forEach((kit, team) => {
    const els = K.matchKit(kit, 2000, 700), box = K.matchKitBox(kit)
    assert.deepEqual(kinds(els), ['spawn', 'soulnest', 'rack'])
    assert.deepEqual([els[0].params.team, els[1].params.team, els[2].params.item], [team, team, 'cage'])
    assert.equal(els[0].x, 2000 - box.w / 2)
    assert.equal(els[2].x + els[2].w, 2000 + box.w / 2)
    assert.deepEqual([els[1].y + els[1].h, els[2].y + els[2].h], [700, 700])
    for (const e of els) assert.deepEqual(L.normalizeElement(e), e, `${kit}: ${e.kind}`)
  })
})

test('a lobby put in the Pátio takes the births of the portals without a team', () => {
  const portal = (id, kind, spawnChance, team) => ({ id, kind, x: 0, y: 0, w: 150, h: 150, params: { ...(spawnChance === undefined ? {} : { spawnChance }), ...(team === undefined ? {} : { team }) } })
  const other = { id: 'x', kind: 'platform', x: 0, y: 0, w: 10, h: 10, params: {} }
  const chances = els => els.filter(P.isSpawnPortal).map(e => e.params.spawnChance)
  // the entry and another free portal lose theirs; the teams' portals keep what they had
  const els = [portal('e', 'entry', 40), other, portal('f', 'spawn', 20), portal('b', 'spawn', 20, 0), portal('lobby', 'spawn', 20)]
  const next = K.lobbyTakesBirths(els, 'lobby')
  assert.deepEqual(chances(next), [0, 0, 20, 80])
  assert.equal(next[1], other, 'nothing else changes')
  assert.deepEqual(chances(K.lobbyTakesBirths([portal('e', 'entry', 50), portal('lobby', 'spawn', 50)], 'lobby')), [0, 100])
  // who arrives: the lobby, always
  const free = P.birthPortals(next.filter(P.isSpawnPortal), true, null)
  for (const roll of [0, 0.3, 0.7, 0.999]) assert.equal(free[P.pickSpawn(P.spawnChances(free), roll)].id, 'lobby')
  // not a portal of this layout, or the only one: as it was
  assert.equal(K.lobbyTakesBirths(els, 'nope'), els)
  const one = [portal('lobby', 'spawn')]
  assert.equal(K.lobbyTakesBirths(one, 'lobby'), one)
})
