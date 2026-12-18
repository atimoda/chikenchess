const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const world = loadTs('lib/pigchicken/world.ts')
const L = loadTs('lib/pigchicken/layout.ts')
const C = loadTs('lib/pigchicken/chalkboard.ts')
const LEGACY = loadTs('lib/pigchicken/chalkboard-legacy.ts')
const G = loadTs('lib/input-glyphs.ts')
const Ghosts = loadTs('lib/pigchicken/ghosts.ts')
const PS = loadTs('lib/pigchicken/patio-settings.ts')
const T = loadTs('lib/pigchicken/example-training.ts')
const SEED = loadTs('lib/pigchicken/example-seed.ts')

test('the brooding jump migrates old stock instructions and keeps custom text', () => {
  const demo = C.TRAINING_DEMOS.shocking
  const previous = 'PULO CHOCANDO\nsegure [CTRL] + [SPACE]\nsolte [SPACE] com [W]\n([A] [D]: para o lado)\n[pad]  [pad:LT] + [pad:A]'
  assert.equal(C.normalizeChalkboard({ demo: 'shocking', text: `16 · ${previous}` }).text, `16 · ${demo.text}`)
  assert.equal(C.normalizeChalkboard({ demo: 'shocking', text: 'Meu próprio texto' }).text, 'Meu próprio texto')
})

test('a Quadro de lousa keeps its text, its move and the ghost\'s place through saving, within limits', () => {
  const el = L.createElement('chalkboard', 500, 400)
  assert.equal(el.layer, 'back')
  assert.equal(el.solid, false)
  assert.deepEqual(el.params.chalkboard, C.defaultChalkboard())
  const raw = { ...el, params: { chalkboard: { text: 'x'.repeat(900), demo: 'wall', ghostX: -9999, ghostY: 30.4, reach: 5 } } }
  const back = L.normalizeElement(JSON.parse(JSON.stringify(raw)))
  assert.equal(back.params.chalkboard.text.length, C.CHALK_TEXT_MAX)
  assert.equal(back.params.chalkboard.demo, 'wall')
  assert.equal(back.params.chalkboard.ghostX, C.GHOST_OFFSET.min)
  assert.equal(back.params.chalkboard.ghostY, 30)
  assert.equal(back.params.chalkboard.reach, C.GHOST_REACH.min)
  // an unknown move is no move
  assert.equal(L.normalizeElement({ ...raw, params: { chalkboard: { demo: 'teleport' } } }).params.chalkboard.demo, '')
})

test('Texto is a Quadro de lousa with Exibir quadro off, and the old Texto element opens as one', () => {
  const el = L.createElement('chalkboard', 500, 400, { chalkboard: C.defaultChalkboard(false) })
  assert.equal(el.kind, 'chalkboard')
  assert.equal(el.params.chalkboard.frame, false)
  assert.equal(L.isBareText(el), true)
  assert.equal(L.isBareText(L.createElement('chalkboard', 500, 400)), false)
  assert.equal(L.createElement('chalkboard', 500, 400).params.chalkboard.frame, true)
  assert.equal(L.isDecorOnly(el), false)
  assert.equal(L.ELEMENT_KINDS.includes('text'), false)
  // Exibir quadro goes both ways and is kept through saving
  const framed = L.normalizeElement(JSON.parse(JSON.stringify({ ...el, params: { chalkboard: { ...el.params.chalkboard, frame: true } } })))
  assert.equal(framed.params.chalkboard.frame, true)
  assert.equal(L.normalizeElement(JSON.parse(JSON.stringify(el))).params.chalkboard.frame, false)
  // a board saved before Exibir quadro existed shows its board
  assert.equal(C.normalizeChalkboard({ text: 'Oi' }).frame, true)
  // a Texto saved as an element of its own: the same id, place, text and ghost, as a board with no frame
  const old = { id: 'text-abc', kind: 'text', x: 10, y: 20, w: 300, h: 140, layer: 'front', params: { chalkboard: { text: 'Olá [SPACE]', demo: 'jump', ghostX: 40, ghostY: -20, reach: 600 } } }
  const back = L.normalizeElement(old)
  assert.equal(back.kind, 'chalkboard')
  assert.equal(back.id, 'text-abc')
  assert.deepEqual([back.x, back.y, back.w, back.h, back.layer], [10, 20, 300, 140, 'front'])
  assert.deepEqual(back.params.chalkboard, { text: 'Olá [SPACE]', frame: false, demo: 'jump', ghostX: 40, ghostY: -20, reach: 600 })
  assert.equal(L.normalizeElement({ ...old, params: {} }).params.chalkboard.frame, false)
  const layout = L.normalizeLayout({ v: L.LAYOUT_VERSION, elements: [old] })
  assert.equal(layout.elements.find(e => e.id === 'text-abc').kind, 'chalkboard')
})

test('picking a move writes its buttons on a board that has no text of its own', () => {
  const fresh = C.chalkboardForDemo(C.defaultChalkboard(), 'jump')
  assert.equal(fresh.text, C.TRAINING_DEMOS.jump.text)
  assert.equal(C.chalkboardForDemo(fresh, 'fly').text, C.TRAINING_DEMOS.fly.text)
  const own = C.chalkboardForDemo({ ...C.defaultChalkboard(), text: 'Meu texto' }, 'fly')
  assert.equal(own.text, 'Meu texto')
  assert.equal(own.demo, 'fly')
})

test('the editable factory ghost scripts reproduce every stretch of the original training demos', () => {
  for (const id of C.DEMO_IDS) {
    const d = C.TRAINING_DEMOS[id]
    const play = Ghosts.createGhostPlayback(Ghosts.resolveGhost(undefined, id))
    let time = 0
    for (const [s, keys] of d.steps) {
      assert.ok(s > 0, id)
      for (const k of keys.split('+').filter(Boolean)) assert.ok(C.DEMO_ACTIONS.includes(k), `${id}: ${k}`)
      let actions
      while (play.elapsed < time + s / 2) actions = play.advance(0.01, true)
      assert.deepEqual(actions, Object.fromEntries(keys.split('+').filter(Boolean).map(key => [key, true])), id)
      time += s
    }
    assert.equal(d.steps[d.steps.length - 1][1], '', id)
    assert.ok(d.text.split('\n').length >= 3, id)
  }
})

test('ghost steps preserve held actions and play a tap with both edges even across short steps', () => {
  const play = Ghosts.createGhostPlayback({ ...Ghosts.newGhost(), steps: [
    { seconds: 0.01, inputs: [{ action: 'right', mode: 'press' }, { action: 'jump', mode: 'press' }] },
    { seconds: 0.01, inputs: [{ action: 'jump', mode: 'tap' }] },
    { seconds: 0.01, inputs: [{ action: 'jump', mode: 'tap' }] },
    { seconds: 0.01, inputs: [{ action: 'right', mode: 'release' }] },
  ] })
  const tick = () => play.advance(1 / 30, true)
  assert.deepEqual(Array.from({ length: 8 }, tick), [
    { right: true, jump: true }, { right: true }, { right: true, jump: true }, { right: true },
    { right: true, jump: true }, { right: true }, {}, {},
  ])
  assert.equal(play.done, true)
  play.reset()
  assert.deepEqual(tick(), { right: true, jump: true })
})

test('movement recording converts changes into timed steps and preserves equipped item actions and aim', () => {
  const { createGhostRecorder } = loadTs('lib/pigchicken/ghost-recorder.ts')
  const recorder = createGhostRecorder()
  recorder.sample(0.25, {})
  recorder.sample(0.20, { right: true, jump: true })
  recorder.sample(0.10, { right: true, fire: true }, 35)
  recorder.sample(0.15, { right: true })
  assert.deepEqual(recorder.finish(), [
    { seconds: 0.25, inputs: [] },
    { seconds: 0.20, inputs: [{ action: 'right', mode: 'press' }, { action: 'jump', mode: 'press' }] },
    { seconds: 0.10, inputs: [{ action: 'jump', mode: 'release' }, { action: 'fire', mode: 'press' }], aim: 35 },
    { seconds: 0.15, inputs: [{ action: 'fire', mode: 'release' }] },
  ])
  const ghost = Ghosts.normalizeGhost({ ...Ghosts.newGhost(), name: 'Demonstração', item: 'flute', steps: recorder.finish() })
  assert.equal(ghost.item, 'flute')
  assert.equal(Ghosts.normalizeGhost({ ...ghost, item: 'wing' }).item, undefined)
  const playback = Ghosts.createGhostPlayback(ghost)
  playback.advance(0.25, true)
  assert.deepEqual(playback.advance(0.2, true), { right: true, jump: true })
  assert.deepEqual(playback.advance(0.1, true), { right: true, fire: true })
  assert.equal(playback.aim, 35)
  assert.deepEqual(playback.advance(0.15, true), { right: true })
  assert.equal(playback.aim, undefined)
})

test('the neutral Brood jump waits for ground and releases the scripted Up with Jump', () => {
  const play = Ghosts.createGhostPlayback(Ghosts.resolveGhost(undefined, 'shocking'))
  for (let i = 0; i < 30; i++) assert.deepEqual(play.advance(0.03, false), {})
  assert.equal(play.elapsed, 0)
  const at = time => {
    let actions
    while (play.elapsed < time) actions = play.advance(0.02, true)
    return actions
  }
  assert.deepEqual(at(0.9), { down: true, jump: true, up: true })
  assert.deepEqual(at(1.5), { down: true })
})

test('a saved platform checkbox becomes editable Up events and keeps manual Up after the jump', () => {
  const old = { ...Ghosts.newGhost(), name: 'Pulo', platformUp: true, steps: [
    { seconds: 0.5, inputs: [{ action: 'down', mode: 'press' }, { action: 'jump', mode: 'press' }] },
    { seconds: 0.2, inputs: [{ action: 'jump', mode: 'release' }] },
    { seconds: 0.5, inputs: [{ action: 'up', mode: 'press' }, { action: 'jump', mode: 'press' }] },
    { seconds: 0.2, inputs: [{ action: 'jump', mode: 'release' }] },
    { seconds: 0.2, inputs: [{ action: 'up', mode: 'release' }] },
  ] }
  const { steps, ...fields } = Ghosts.normalizeGhost(old)
  assert.ok(!('platformUp' in fields))
  assert.deepEqual(steps.map(step => step.inputs.find(input => input.action === 'up')?.mode),
    ['press', 'release', 'press', undefined, 'release'])
})

test('a Pátio shares its saved ghosts between Texto and Lousa, including edits and deletions', () => {
  const base = L.emptyLayout()
  const text = L.createElement('chalkboard', 500, 400, { chalkboard: C.defaultChalkboard(false) })
  const chalk = L.createElement('chalkboard', 600, 400, { chalkboard: { ...C.defaultChalkboard(), text: 'Meu texto' } })
  base.elements.push(text, chalk)
  const id = 'ghost-teste'
  const breed = loadTs('lib/chicken/look-art.ts').LOOK_ART.BREEDS.find(b => b.klass === 'raposa').id
  const ghost = { ...Ghosts.newGhost(), name: 'Minha raposa', text: 'Pule [SPACE]', breed, face: -1, waitForGround: true }
  const created = L.changeLayoutGhost(base, text.id, id, ghost)
  const both = { ...created, elements: created.elements.map(el => el.id !== chalk.id ? el : {
    ...chalk, params: { chalkboard: C.chalkboardForDemo(chalk.params.chalkboard, id, ghost.text) },
  }) }
  const reopened = L.normalizeLayout(JSON.parse(JSON.stringify(L.compactLayout(both))))
  const board = (layout, id) => layout.elements.find(el => el.id === id).params.chalkboard
  assert.deepEqual(Ghosts.resolveGhost(reopened.ghosts, id), ghost)
  assert.equal(board(reopened, text.id).demo, id)
  assert.equal(board(reopened, text.id).text, ghost.text)
  const edited = L.changeLayoutGhost(reopened, text.id, id, { ...ghost, name: 'Novo nome', text: 'Novo texto' })
  assert.equal(board(edited, text.id).text, 'Novo texto')
  assert.equal(board(edited, chalk.id).text, 'Meu texto')
  const removed = L.changeLayoutGhost(edited, text.id, id, null)
  assert.equal(board(removed, text.id).demo, '')
  assert.equal(board(removed, chalk.id).demo, '')
  assert.equal(board(removed, chalk.id).text, 'Meu texto')
  assert.equal(Ghosts.resolveGhost(removed.ghosts, id), undefined)
  const noWalk = L.normalizeLayout(L.changeLayoutGhost(reopened, text.id, 'walk', null))
  assert.ok(!Ghosts.ghostIds(noWalk.ghosts).includes('walk'))
  assert.ok(Ghosts.ghostIds(base.ghosts).includes('walk'))
})

test('the boards of the moves draw their keys and buttons, and a board saved with the old words gets them', () => {
  const texts = [...C.DEMO_IDS.map(id => C.TRAINING_DEMOS[id].text), ...T.ITEMS_BOARDS.map(b => b.text)]
  for (const text of texts) {
    const parts = text.split('\n').flatMap(line => G.glyphParts(line))
    // every mark is a known one (none is left in brackets), the gamepad's line starts with the gamepad itself
    assert.ok(parts.some(p => typeof p !== 'string'), text)
    assert.ok(parts.every(p => typeof p !== 'string' || !/[[\]]/.test(p)), text)
    assert.ok(text.includes('\n[pad]  '), text)
    assert.ok(text.length <= C.CHALK_TEXT_MAX, text)
  }
  // every old text leads to one of today's, and every one of today's has its old one
  assert.deepEqual([...new Set(LEGACY.LEGACY_CHALK_TEXTS.values())].sort(), [...texts].sort())
  const was = 'PULAR\nESPAÇO  pular\nno ar, ESPAÇO de novo:\npulo duplo\nControle: A'
  assert.equal(C.normalizeChalkboard({ text: was }).text, C.TRAINING_DEMOS.jump.text)
  assert.equal(C.normalizeChalkboard({ text: `2 · ${was}` }).text, `2 · ${C.TRAINING_DEMOS.jump.text}`)
  // a text someone wrote stays as written, even one close to an old one
  assert.equal(C.normalizeChalkboard({ text: `${was}!` }).text, `${was}!`)
  // the Training room is born with today's texts
  const boards = T.trainingLayout().elements.filter(e => e.kind === 'chalkboard').map(e => e.params.chalkboard.text)
  assert.ok(boards.every(text => !/Controle: /.test(text)))
  assert.equal(boards.filter(text => text.includes('[pad]')).length, texts.length)
})

test('the chalk text fits the board and the ghost shows only near it', () => {
  const small = C.chalkFit('A\nB', 420, 260), long = C.chalkFit('uma linha bem comprida '.repeat(4), 420, 260)
  assert.ok(small.size > long.size)
  assert.ok(long.size * 0.5 * 92 <= 420)
  // a glyph counts as wider than a letter and makes its line taller: the text shrinks to keep fitting
  assert.ok(C.chalkFit('[A][D][S][W][E][Q][R][F][A][D][S][W][E][Q][R][F]', 420, 260).size < C.chalkFit('ADSWEQRFADSWEQRF', 420, 260).size)
  assert.ok(C.chalkFit('[A]\n[D]\n[S]\n[W]\n[E]\n[Q]', 420, 260).size < C.chalkFit('A\nD\nS\nW\nE\nQ', 420, 260).size)
  assert.equal(C.chalkFit('[nada] x', 420, 260).size, C.chalkFit('.nada. x', 420, 260).size)
  const board = { x: 1000, y: 400, w: 400, h: 200 }
  const params = { reach: 300, ghostY: 250 }
  assert.equal(C.nearBoard(board, params, 1200, 930), true)
  assert.equal(C.nearBoard(board, params, 1600, 930), false)
  assert.equal(C.nearBoard(board, params, 1200, 1300), false)
  assert.equal(C.nearBoard(board, params, 1200, 0), false)
})

test('the Training room survives saving, goes from the basic moves to the advanced ones and is an example Pátio', () => {
  const layout = T.trainingLayout()
  assert.deepEqual(L.normalizeLayout(JSON.parse(JSON.stringify(layout))), layout)
  assert.deepEqual(T.trainingLayout(), layout)
  assert.ok(JSON.stringify(layout).length < 400000)
  const screens = layout.settings.screens
  const els = L.elementsInWorld(layout, screens)
  assert.equal(els.length, layout.elements.length)
  assert.equal(els.filter(e => e.kind === 'entry').length, 1)
  els.filter(e => e.kind === 'portal').forEach(p => assert.ok(L.portalPartner(p, els)))
  const worldW = world.worldScenes(screens) * world.SCENE_W
  assert.ok(els.every(e => e.x >= 0 && e.x + e.w <= worldW && e.y >= PS.patioWorldTop(layout.settings)))
  // one board per move, every move once, section by section in the stations' order, each ghost starting on a floor
  // inside its station
  const order = T.TRAINING_SECTIONS.flatMap(sec => sec.stations)
  const plan = T.trainingPlan()
  assert.ok(plan.end + 100 <= worldW)
  const boards = els.filter(e => e.kind === 'chalkboard' && e.params.chalkboard.demo)
  assert.deepEqual(boards.map(b => b.params.chalkboard.demo), order)
  assert.deepEqual([...order].sort(), [...C.DEMO_IDS].sort())
  boards.forEach((b, k) => {
    const demo = order[k], s = plan.at[demo], w = T.TRAINING_STATIONS[demo].w
    assert.ok(b.x + b.w / 2 > s && b.x + b.w / 2 < s + w, `board ${demo}`)
    const x = b.x + b.w / 2 + b.params.chalkboard.ghostX
    assert.ok(x > s && x < s + w, `ghost ${demo} in its station`)
    const floor = L.layoutFloorBelow(els, x, b.y + b.h + b.params.chalkboard.ghostY)
    assert.equal(Math.round(world.WORLD_GROUND_Y - floor), T.TRAINING_STATIONS[demo].start[1], `ghost ${demo}`)
    assert.ok(C.nearBoard(b, b.params.chalkboard, x, floor), `near ${demo}`)
  })
  // the boards at the same height never overlap
  const all = els.filter(e => e.kind === 'chalkboard')
  all.forEach((a, i) => all.slice(i + 1).forEach(b => assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, `boards ${a.id} ${b.id}`)))
  // a portal by the entrance leads to the start of each later section
  T.TRAINING_SECTIONS.slice(1).forEach(sec => {
    const p = els.find(e => e.kind === 'portal' && e.params.portalLabel === sec.title)
    assert.ok(p && p.x + p.w < T.TRAINING_START)
    const to = L.portalPartner(p, els)
    assert.ok(to && to.x > T.TRAINING_START && to.x < plan.at[sec.stations[0]], sec.title)
  })
  // Combate e itens: its boards with no ghost, its portal, a rack of an instrument and one of a weapon, the dummies
  const items = els.filter(e => e.x >= plan.items && e.x < plan.end)
  assert.equal(items.filter(e => e.kind === 'chalkboard').length, T.ITEMS_BOARDS.length)
  assert.ok(items.filter(e => e.kind === 'chalkboard').every(b => !b.params.chalkboard.demo))
  assert.deepEqual(items.filter(e => e.kind === 'rack').map(r => r.params.item), T.ITEMS_RACKS)
  assert.equal(items.filter(e => e.kind === 'dummy').length, 3)
  const back = items.find(e => e.kind === 'portal')
  assert.equal(L.portalPartner(back, els).params.portalLabel, T.ITEMS_SECTION.title)
  assert.equal(els.filter(e => e.kind === 'portal').length, 2 * T.TRAINING_SECTIONS.length)
  const ex = SEED.EXAMPLE_PATIOS.find(e => e.name === 'Training room')
  assert.ok(ex)
  assert.deepEqual(ex.layout(), layout)
  assert.equal(new Set(SEED.EXAMPLE_PATIOS.map(e => e.id)).size, SEED.EXAMPLE_PATIOS.length)
})
