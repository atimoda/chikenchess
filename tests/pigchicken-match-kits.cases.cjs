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

test('the example Pátio "Avenida das Almas": a match of two teams, a closed lobby one is born in, a base at each end', () => {
  const A = loadTs('lib/pigchicken/example-avenues.ts'), PW = loadTs('lib/pigchicken/power-lines.ts'), PS = loadTs('lib/pigchicken/patio-settings.ts')
  const SEED = loadTs('lib/pigchicken/example-seed.ts'), W = loadTs('lib/pigchicken/world.ts')
  const layout = A.avenuesLayout()
  assert.deepEqual(L.normalizeLayout(JSON.parse(JSON.stringify(layout))), layout)
  assert.deepEqual(A.avenuesLayout(), layout)
  assert.ok(JSON.stringify(layout).length < 400000)
  assert.equal(layout.settings.screens, A.AVENUES_SCREENS)
  const els = L.elementsInWorld(layout, A.AVENUES_SCREENS)
  assert.equal(els.length, layout.elements.length)
  assert.ok(els.length < L.LAYOUT_MAX_ELEMENTS)
  assert.equal(new Set(els.map(e => e.id)).size, els.length)
  const worldW = W.worldScenes(A.AVENUES_SCREENS) * W.SCENE_W, cx = worldW / 2
  // nothing above the ceiling nor past the world's ends
  assert.ok(els.every(e => e.y >= PS.patioWorldTop(layout.settings) && e.x >= 0 && e.x + e.w <= worldW))
  // one Gerenciador, with this Pátio's rules: two teams chosen at the Placas, by the button, one player is enough
  const managers = els.filter(e => e.kind === 'matchmanager')
  assert.equal(managers.length, 1)
  assert.deepEqual(managers[0].params.match, A.avenuesRules())
  const rules = managers[0].params.match
  assert.deepEqual([rules.format, rules.teamCount, rules.pick, rules.start, rules.need, rules.duration, rules.toBase, rules.toLobby], ['teams', 2, 'choose', 'button', 1, 600, true, true])
  assert.equal(els.filter(e => e.kind === 'matchbutton').length, 1)
  assert.deepEqual(els.filter(e => e.kind === 'teamsign').map(e => e.params.team), [0, 1])
  // the lobby: a room closed by four hard walls, with the Gerenciador, the button, the Placas and its portal inside
  const walls = els.filter(e => e.kind === 'wall')
  assert.equal(walls.length, 4)
  const room = { x0: Math.min(...walls.map(w => w.x)), x1: Math.max(...walls.map(w => w.x + w.w)), y0: Math.min(...walls.map(w => w.y)), y1: Math.max(...walls.map(w => w.y + w.h)) }
  const box = K.matchKitBox('hunt')
  assert.deepEqual([room.x1 - room.x0, room.y1 - room.y0, (room.x0 + room.x1) / 2], [box.w, box.h, cx])
  const inRoom = e => e.x > room.x0 && e.x + e.w < room.x1 && e.y > room.y0 && e.y + e.h <= room.y1
  const lobbyThings = els.filter(e => ['matchmanager', 'matchbutton', 'teamsign'].includes(e.kind))
  assert.ok(lobbyThings.every(inRoom))
  // (nothing else of the arena reaches into the room)
  assert.deepEqual(els.filter(e => e.kind !== 'zone' && e.kind !== 'wall' && inRoom(e)).map(e => e.kind).sort(), ['matchbutton', 'matchmanager', 'spawn', 'teamsign', 'teamsign'])
  // who arrives is born in the lobby: its portal holds the whole chance of the ones without a team
  const born = L.spawnPortalsIn(els)
  assert.equal(born.length, 8)
  assert.equal(P.spawnChances(born).reduce((a, b) => a + b, 0), 100)
  const free = P.birthPortals(born, true, null)
  assert.deepEqual(free.map(p => p.kind), ['entry', 'spawn'])
  assert.ok(inRoom(free[1]))
  assert.deepEqual(P.spawnChances(free).map(c => c > 0), [false, true])
  for (const roll of [0, 0.3, 0.7, 0.999]) assert.equal(free[P.pickSpawn(P.spawnChances(free), roll)].id, free[1].id)
  // each team: three portals at its end of the world (the ground, the roofs and the wires) and one Ninho de almas
  for (const team of [0, 1]) {
    const mine = P.teamPortals(born, team), side = e => (team === 0 ? e.x + e.w / 2 < cx / 2 : e.x + e.w / 2 > worldW - cx / 2)
    assert.equal(mine.length, 3)
    assert.ok(mine.every(side))
    assert.equal(new Set(mine.map(p => Math.round(p.y / 300))).size, 3)
    assert.deepEqual(P.birthPortals(born, true, [team]), mine)
    const nests = els.filter(e => e.kind === 'soulnest' && e.params.team === team)
    assert.equal(nests.length, 1)
    assert.ok(side(nests[0]))
  }
  // mirrored: what a half has (out of the centre, which is everyone's), the other has at the same distance from it
  const mirrored = kind => { const list = els.filter(e => e.kind === kind && Math.abs(e.x + e.w / 2 - cx) > 800); return list.length > 0 && list.every(e => list.some(o => Math.abs((o.x + o.w / 2) - (worldW - (e.x + e.w / 2))) < 1 && Math.abs(o.y - e.y) < 1)) }
  for (const kind of ['spawn', 'soulnest', 'rack', 'chest', 'dummy', 'button', 'trampoline', 'pole', 'tower', 'ground']) assert.ok(mirrored(kind), kind)
  // the wires are the avenues' zip lines: every pole and tower is wired by hand, and the wires are floors
  const power = els.filter(e => L.isPowerElement(e.kind))
  assert.ok(power.length >= 30)
  assert.ok(power.every(e => PW.linkedTo(els, e.id).size > 0))
  assert.ok(PW.powerSpans(els).filter(s => PW.spanFloor(s)).length > 30)
  els.filter(e => e.kind === 'portal').forEach(p => assert.ok(L.portalPartner(p, els)))
  // the souls: the aliens' buttons on the three avenues of each side, the Gaiolas and the Passaguás, the flower of
  // the Beija-flor-dourado in the centre; the Mesa de chickenchess and the Baú its Chave de ouro opens
  assert.ok(els.filter(e => e.kind === 'button' && e.params.action === 'aliens').length >= 6)
  const items = els.filter(e => e.kind === 'rack').map(e => e.params.item)
  assert.ok(items.filter(i => i === 'passagua').length >= 5)
  assert.ok(items.filter(i => String(i).startsWith('cage')).length >= 8)
  assert.equal(els.filter(e => e.kind === 'goldbird').length, 1)
  assert.equal(els.filter(e => e.kind === 'chesstable').length, 1)
  assert.equal(els.filter(e => e.kind === 'chest' && e.params.chest.lock === 'chesskey').length, 1)
  assert.equal(els.filter(e => e.kind === 'chest' && e.params.chest.lock === 'souls').length, 6)
  const ex = SEED.EXAMPLE_PATIOS.find(e => e.name === 'Avenida das Almas')
  assert.ok(ex)
  assert.equal(ex.id, '5e7a0c11-0009-4e5a-9c0d-ec5a3b1e0009')
  assert.deepEqual(ex.layout(), layout)
  assert.equal(new Set(SEED.EXAMPLE_PATIOS.map(e => e.id)).size, SEED.EXAMPLE_PATIOS.length)
})
