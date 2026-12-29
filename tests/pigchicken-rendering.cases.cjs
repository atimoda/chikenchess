const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs, freshTs } = require('./helpers/music.cjs')
const { intersectsView, trajectoryVisible, needsTrajectory, patioPixelRatio, zoomedView } = loadTs('lib/pigchicken/viewport.ts')
const { chickenPlatformLines, chickenPlatformRects, setPlatformWorldOffset } = loadTs('lib/chicken/platform-geometry.ts')
const { createFrameGate } = loadTs('lib/game-frame.ts')
const { createCollisionOcclusion } = loadTs('lib/chicken/collision-occlusion.ts')
const { createSceneryWind } = loadTs('lib/pigchicken/scenery-wind.ts')

test('wind composes signed gusts by area, expires and cancels without a per-frame loop', () => {
  const timers = new Map(), nearby = [], distant = []
  const wind = createSceneryWind((callback, ms) => {
    const id = Symbol()
    timers.set(id, { callback, ms })
    return id
  }, id => timers.delete(id))
  wind.watch(100, value => nearby.push(value))
  const stopWatching = wind.watch(900, value => distant.push(value))
  const cancel = wind.gust({ strength: 6, durationMs: 850, fromX: 0, toX: 400 })
  assert.equal(nearby.at(-1), 6)
  assert.equal(distant.at(-1), 0)
  wind.gust({ strength: 5, durationMs: 50_000 })
  assert.equal(nearby.at(-1), 8)
  assert.equal(distant.at(-1), 5)
  assert.deepEqual([...timers.values()].map(t => t.ms), [850, 30_000])
  cancel()
  assert.equal(nearby.at(-1), 5)
  wind.gust({ strength: -3, durationMs: 400, fromX: 80, toX: 120 })
  assert.equal(nearby.at(-1), 2)
  stopWatching()
  const size = distant.length
  ;[...timers.values()].at(-1).callback()
  assert.equal(nearby.at(-1), 5)
  wind.clear()
  assert.equal(nearby.at(-1), 0)
  assert.equal(distant.length, size)
  assert.equal(timers.size, 0)
})

test('collision occlusion cuts intersecting slopes and walls only behind the mask', () => {
  const { clip } = createCollisionOcclusion([{ depth: 5, polygon: [[20, 20], [80, 20], [80, 80], [20, 80]] }])
  const node = {}
  const slope = clip(node, 'slope', 4, 0, 100, 100, 0)
  assert.deepEqual(slope, [[0, .2], [.8, 1]])
  assert.equal(clip(node, 'slope', 4, 0, 100, 100, 0), slope)
  assert.deepEqual(clip(node, 'wall', 4, 50, 0, 50, 100), [[0, .2], [.8, 1]])
  assert.deepEqual(clip(node, 'covered', 4, 30, 50, 70, 50), [])
  assert.equal(clip(node, 'base', 4, 0, 80, 100, 80), null)
  assert.equal(clip(node, 'sky', 4, 0, 10, 100, 10), null)
  assert.equal(clip(node, 'slope', 5, 0, 100, 100, 0), null)
  assert.equal(clip(node, 'front', 6, 0, 100, 100, 0), null)
})

test('overlapping masks merge their cuts and keep visible gaps of concave shapes', () => {
  const { clip } = createCollisionOcclusion([
    { depth: 2, polygon: [[10, 10], [50, 10], [50, 40], [40, 40], [40, 20], [20, 20], [20, 40], [10, 40]] },
    { depth: 3, polygon: [[45, 15], [60, 15], [60, 40], [45, 40]] },
  ])
  assert.deepEqual(clip({}, 'floor', 1, 0, 30, 100, 30), [[0, .1], [.2, .4], [.6, 1]])
})

test('the shared FPS gate keeps native rates up to 240 Hz and caps higher rates', () => {
  const sample = (hz, limited) => {
    const gate = createFrameGate()
    let delivered = 0
    for (let i = 0; i < hz * 5; i++) {
      if (gate(Math.round(i * 10000 / hz) / 10, limited)) delivered++
    }
    return delivered / 5
  }
  for (const hz of [60, 120, 144, 240]) assert.equal(sample(hz, true), hz)
  for (const hz of [250, 360, 500]) assert.equal(sample(hz, true), 240)
  assert.equal(sample(360, false), 360)
  const gate = createFrameGate()
  assert.equal(gate(0, true), true)
  assert.equal(gate(1, true), false)
  assert.equal(gate(1, false), true)
  assert.equal(gate(2, true), true)
  assert.equal(gate(3000, true), true)
  assert.equal(gate(3001, true), false)
})

test('render culling keeps viewport edges, crossing trails and overlapping explosions', () => {
  const view = { x: 7000, y: 200, w: 1024, h: 768 }
  assert.equal(intersectsView({ x: 8024, y: 250, w: 20, h: 20 }, view), true)
  assert.equal(intersectsView({ x: 8100, y: 250, w: 20, h: 20 }, view), false)
  assert.equal(intersectsView({ x: 8100, y: 250, w: 20, h: 20 }, view, 192), true)
  assert.equal(intersectsView({ x: 6800, y: 300, w: 400, h: 1 }, view), true)
  assert.equal(intersectsView({ x: 6800, y: 50, w: 400, h: 400 }, view), true)
  assert.equal(intersectsView({ x: 7200, y: -400, w: 100, h: 100 }, view), false)
})

test('zoomed clipping maps to the full screen below the header and preserves newly visible objects', () => {
  const width = 1000, height = 800, top = 60
  for (const zoom of [0.5, 0.75, 1, 2.5]) {
    const view = zoomedView(width, height, zoom, top)
    const screenX = x => width / 2 + (x - width / 2) * zoom
    const screenY = y => height / 2 + (y - height / 2) * zoom
    assert.ok(Math.abs(screenX(view.x)) < 1e-9)
    assert.ok(Math.abs(screenX(view.x + view.w) - width) < 1e-9)
    assert.ok(Math.abs(screenY(view.y) - top) < 1e-9)
    assert.ok(Math.abs(screenY(view.y + view.h) - height) < 1e-9)
  }
  // A zombie at y=1000 and a projectile to the right were outside the old unzoomed rectangle,
  // but fit entirely on screen at 50%. Their lower parts must not be clipped or culled.
  const view = zoomedView(width, height, 0.5, top)
  assert.equal(intersectsView({ x: 450, y: 825, w: 90, h: 175 }, view), true)
  assert.ok(view.y + view.h >= 1000)
  assert.equal(intersectsView({ x: 1300, y: 400, w: 30, h: 30 }, view), true)
  assert.equal(intersectsView({ x: 1600, y: 400, w: 30, h: 30 }, view), false)
})

test('optional trajectories wake for visible paths/landings and preserve the bow reload endpoint', () => {
  assert.equal(trajectoryVisible('off', true, true), false)
  assert.equal(trajectoryVisible('hold', false, true), false)
  assert.equal(trajectoryVisible('holdAim', false, true), true)
  assert.equal(trajectoryVisible('hold', true, false), true)
  assert.equal(trajectoryVisible('always', false, false), true)
  for (const kind of ['laser', 'bow', 'impact', 'grenade']) {
    assert.equal(needsTrajectory(kind, false, false), false, kind)
    assert.equal(needsTrajectory(kind, true, false), true, kind)
  }
  assert.equal(needsTrajectory('impact', false, true), true)
  assert.equal(needsTrajectory('grenade', false, true), true)
  assert.equal(needsTrajectory('laser', false, true), false)
  assert.equal(needsTrajectory('bow', false, true), false)
})

test('canvas budget limits touch/lite devices while retaining the desktop DPR cap', () => {
  assert.equal(patioPixelRatio(2, true), 1)
  assert.equal(patioPixelRatio(3, false), 2)
  assert.equal(patioPixelRatio(1.5, false), 1.5)
})

test('local chickens share native measurements per frame; world boxes follow camera without DOM reads', () => {
  const old = global.document
  const world = {}, reads = { native: 0, world: 0 }
  const native = { isConnected: true, dataset: {}, getBoundingClientRect() { reads.native++; return { left: 10, top: 20, right: 110, bottom: 50, width: 100, height: 30 } } }
  const platform = { isConnected: true, dataset: { chickenWorldBox: '7300,500,300,40' }, closest: () => world, getBoundingClientRect() { reads.world++; throw Error('world bounds must not require layout') } }
  global.document = { querySelectorAll: () => [native, platform] }
  try {
    setPlatformWorldOffset(world, -7000, -192)
    const a = chickenPlatformRects(10000), b = chickenPlatformRects(10000)
    assert.equal(a, b)
    assert.deepEqual(a[1].rect, { left: 300, top: 308, right: 600, bottom: 348, width: 300, height: 40 })
    assert.deepEqual(reads, { native: 1, world: 0 })
    chickenPlatformRects(10016)
    assert.equal(reads.native, 2)
    // A camera change during the same animation frame invalidates the snapshot.
    setPlatformWorldOffset(world, -7100, -292)
    assert.equal(chickenPlatformRects(10016)[1].rect.left, 200)
    assert.equal(chickenPlatformRects(10016)[1].rect.top, 208)
    platform.dataset.chickenWorldBox = '7400,550,200,60'
    const edited = chickenPlatformRects(10032)[1].rect
    assert.equal(edited.left, 300); assert.equal(edited.top, 258); assert.equal(edited.width, 200)
    assert.equal(reads.world, 0)
    platform.isConnected = false
    assert.equal(chickenPlatformRects(10048).length, 1)
  } finally { global.document = old }
})

test('editor overlays follow the camera again when the stage changes size with the camera still', () => {
  const { followCamera, moveLiveCamera } = loadTs('lib/pigchicken/live-camera.ts')
  const old = global.window, listeners = new Map()
  global.window = { innerWidth: 1000, innerHeight: 800, addEventListener: (k, f) => listeners.set(k, f), removeEventListener: k => listeners.delete(k) }
  const el = { style: {} }
  let stop
  try {
    moveLiveCamera(300, 50, 2)
    stop = followCamera(el)
    assert.equal(el.style.transform, 'translate3d(-1100px,-300px,0) scale(2)')
    global.window.innerWidth = 700 // the editor's dock takes 300px
    listeners.get('resize')()
    assert.equal(el.style.transform, 'translate3d(-950px,-300px,0) scale(2)')
  } finally {
    stop?.(); moveLiveCamera(0, 0, 1)
    assert.equal(listeners.size, 0)
    global.window = old
  }
})

test('layers that follow the camera are only slid (no redraw per fraction of a pixel), stretched while the zoom moves, and drawn again once after it', t => {
  const { followCamera, followParallax, followDepth, moveLiveCamera, worldTransform } = loadTs('lib/pigchicken/live-camera.ts')
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const frames = [], oldFrame = global.requestAnimationFrame, frame = () => frames.splice(0).forEach(f => f())
  global.requestAnimationFrame = f => frames.push(f)
  const old = global.window, listeners = new Map()
  global.window = { innerWidth: 1000, innerHeight: 800, addEventListener: (k, f) => listeners.set(k, f), removeEventListener: k => listeners.delete(k) }
  const front = { style: {} }, layer = { style: {} }, far = { style: {} }, flat = { style: {} }
  const stops = []
  try {
    stops.push(followCamera(front), followParallax(layer, 0.9), followDepth(far, 0.5), followDepth(flat, 0))
    moveLiveCamera(123.37, 4.21)
    // a 3D translate at zoom 1 too: the compositor slides the follower's layer, already painted
    assert.equal(front.style.transform, 'translate3d(-123.37px,4.21px,0)')
    assert.equal(worldTransform(123.37, 4.21, 1), front.style.transform)
    for (const el of [front, layer, far]) assert.equal(el.style.willChange, 'transform')
    assert.equal(flat.style.willChange, '', 'a layer that never moves keeps no hint')
    moveLiveCamera(130, 4.21, 1.5)
    assert.match(front.style.transform, /scale\(1\.5\)$/)
    const hints = () => [front, layer, far].map(el => el.style.willChange)
    const on = ['transform', 'transform', 'transform'], off = ['', '', '']
    assert.deepEqual(hints(), on, 'the zoom moves: what is drawn is stretched')
    t.mock.timers.tick(100); moveLiveCamera(131, 4.21, 1.55); t.mock.timers.tick(100)
    assert.deepEqual(hints(), on, 'still moving')
    moveLiveCamera(140, 4.21, 1.55); t.mock.timers.tick(100)
    assert.deepEqual(hints(), off, 'it stopped: drawn again at its sharpness')
    frame(); frame()
    assert.deepEqual(hints(), on)
    moveLiveCamera(200, 4.21, 1.55); t.mock.timers.tick(1000)
    assert.deepEqual(hints(), on, 'walking at that zoom draws nothing again')
    moveLiveCamera(200, 4.21, 4); t.mock.timers.tick(1)
    assert.deepEqual(hints(), off, 'too far from the scale it was drawn at')
    frame(); frame(); t.mock.timers.tick(1000)
    assert.deepEqual(hints(), on)
  } finally {
    stops.forEach(stop => stop()); moveLiveCamera(0, 0, 1)
    global.window = old; global.requestAnimationFrame = oldFrame
  }
})

test('scenery visibility uses camera/parallax bounds, wakes on return/resize, and unregisters cleanly', () => {
  const { watchCameraRegion, moveLiveCamera, followParallax } = loadTs('lib/pigchicken/live-camera.ts')
  const old = global.window, listeners = new Map()
  global.window = { innerWidth: 1024, innerHeight: 768, addEventListener: (k, f) => listeners.set(k, f), removeEventListener: k => listeners.delete(k) }
  const node = () => ({ attrs: {}, style: {}, getAttribute(k) { return this.attrs[k] }, setAttribute(k, v) { this.attrs[k] = v } })
  const tree = node(), cloud = node(), layer = node()
  let stopTree, stopCloud, stopLayer
  try {
    stopTree = watchCameraRegion(tree, { x: 8000, y: 300, w: 300, h: 400 })
    assert.equal(tree.attrs['data-patio-visible'], 'false')
    moveLiveCamera(7000, 0)
    assert.equal(tree.attrs['data-patio-visible'], 'true')
    moveLiveCamera(7000, 2000)
    assert.equal(tree.attrs['data-patio-visible'], 'false')
    moveLiveCamera(7000, 0)
    stopCloud = watchCameraRegion(cloud, { x: 500, y: 100, w: 300, h: 100 }, .9)
    assert.equal(cloud.attrs['data-patio-visible'], 'true')
    stopLayer = followParallax(layer, .9)
    assert.equal(layer.style.transform, 'translate3d(6300px,0px,0)')
    // inside the zoomed world a parallax layer only gives back depth × the camera's travel, never a second zoom
    moveLiveCamera(7000, 100, 2)
    assert.equal(layer.style.transform, 'translate3d(6300px,-90px,0)')
    moveLiveCamera(7000, 0, 1)
    moveLiveCamera(6800, 0)
    assert.equal(tree.attrs['data-patio-visible'], 'true') // 192px prefetch margin
    global.window.innerWidth = 400
    listeners.get('resize')()
    assert.equal(tree.attrs['data-patio-visible'], 'false')
    moveLiveCamera(0, 0)
    assert.equal(tree.attrs['data-patio-visible'], 'false')
  } finally {
    stopTree?.(); stopCloud?.(); stopLayer?.()
    assert.equal(listeners.size, 0)
    global.window = old
  }
})

test('house surfaces share a parsed collider without joining the sill and lintel', () => {
  const el = { dataset: { chickenLine: '0,30 50,3 100,30|20,60 40,60|20,76 40,76' } }
  const lines = chickenPlatformLines(el)
  assert.deepEqual(lines, [[[0, 30], [50, 3], [100, 30]], [[20, 60], [40, 60]], [[20, 76], [40, 76]]])
  assert.equal(chickenPlatformLines(el), lines)
  el.dataset.chickenLine = '0,12 100,12'
  assert.deepEqual(chickenPlatformLines(el), [[[0, 12], [100, 12]]])
})

test('custom tree climbable lines are cached independently of their one-way floors', () => {
  const { chickenPlatformWalls } = loadTs('lib/chicken/platform-geometry.ts')
  const el = { dataset: { chickenWalls: '20,80 30,5|45,80 36,5', chickenLine: '30,5 36,5' } }
  const walls = chickenPlatformWalls(el)
  assert.deepEqual(walls, [[[20, 80], [30, 5]], [[45, 80], [36, 5]]])
  assert.equal(chickenPlatformWalls(el), walls)
  el.dataset.chickenWalls = '21,80 30,5'
  assert.deepEqual(chickenPlatformWalls(el), [[[21, 80], [30, 5]]])
  delete el.dataset.chickenWalls
  assert.equal(chickenPlatformWalls(el), null)
})

test('what is drawn in WebGL is laid on the canvas at its turn, and only the part that was drawn', () => {
  const { GlLayer } = loadTs('components/pigchicken/draw/gl/layer.ts')
  const said = [], canvas = { width: 200, height: 100 }
  const ctx = { canvas, save() {}, restore() {}, setTransform() {}, drawImage: (_, ...at) => said.push(at.slice(0, 4)) }
  const none = () => ({ l: Infinity, t: Infinity, r: -Infinity, b: -Infinity })
  const gl = { canvas: { width: 300, height: 50 }, box: none(), begin(w, h) { said.push(['begin', w, h]); this.box = none() }, end() {}, drop() { said.push('drop') } }
  const layer = new GlLayer(gl, ctx)
  layer.at = { x: 10, y: 0, z: 2 }
  layer.under(0, 0, 100, 100); layer.paint()
  assert.deepEqual(said, [])
  layer.open().box = { l: 20.4, t: 10, r: 60, b: 400 }
  assert.deepEqual(said, [['begin', 300, 100]])
  // beside it: it can wait; over it: it goes first
  layer.under(40, 0, 10, 50)
  assert.equal(said.length, 1)
  layer.under(20, 20, 10, 10)
  assert.deepEqual(said[1], [20, 10, 40, 90])
  layer.paint()
  assert.equal(said.length, 2)
  // off the canvas: nothing to lay
  layer.open().box = { l: 210, t: 0, r: 260, b: 20 }
  layer.paint()
  assert.equal(said.at(-1), 'drop')
})

test('the last WebGL of a whole view shows with no copy, and the frame goes on over it', t => {
  const { GlLayer, DirectView } = loadTs('components/pigchicken/draw/gl/layer.ts')
  const put = [], said = [], had = globalThis.document
  const surface = () => ({ width: 1, height: 1, style: {}, setAttribute() {}, remove() {}, getContext() { return this.ctx ??= { canvas: this, setTransform() {}, clearRect() {} } } })
  globalThis.document = { createElement: surface }
  t.after(() => { globalThis.document = had })
  const host = { append: c => { put.push(c); c.parentNode = host }, insertBefore: (c, at) => { put.splice(put.indexOf(at), 0, c); c.parentNode = host } }
  const base = { canvas: { width: 200, height: 100 }, font: '9px x', save() {}, restore() {}, setTransform() {}, drawImage: () => said.push('copy') }
  const gl = { canvas: surface(), box: null, begin(w, h) { said.push([w, h]) }, end() {}, drop() {} }
  const direct = new DirectView(host, 'over'), top = put[0]
  const batch = () => { const layer = new GlLayer(gl, base, direct.ready ? direct : null); layer.open().box = { l: 0, t: 0, r: 20, b: 20 }; return layer }
  direct.start(true)
  const layer = batch(), after = layer.finish()
  direct.end()
  assert.deepEqual(said, [[200, 100]])
  assert.deepEqual(put, [gl.canvas, top])
  assert.equal(after, top.getContext()); assert.equal(direct.over, after)
  assert.deepEqual([after.font, top.width, top.style.visibility, gl.canvas.style.visibility], ['9px x', 200, '', ''])
  // a frame that has to put more over the world after it: laid as before, and the two canvases go away
  direct.start(false)
  assert.equal(batch().finish(), base); direct.end()
  assert.equal(said.at(-1), 'copy')
  assert.deepEqual([direct.over, top.style.visibility, gl.canvas.style.visibility], [null, 'hidden', 'hidden'])
})

test('an SVG transform is read as the browser reads it, and a part is placed through all the ones above it', () => {
  const { matrixIn, transformOf } = loadTs('lib/svg-matrix.ts')
  const at = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]].map(v => Math.round(v * 1000) / 1000)
  assert.deepEqual(at(transformOf(null), 3, 4), [3, 4])
  assert.deepEqual(at(transformOf('translate(10 20) rotate(90) scale(2 -1)'), 3, 4), [14, 26])
  assert.deepEqual(at(transformOf('rotate(180, 5, 5)'), 0, 0), [10, 10])
  assert.deepEqual(at(transformOf('translate(7) matrix(1 0 0 1 1 2) scale(3)'), 1, 1), [11, 5])
  const node = (transform, parentElement) => ({ parentElement, getAttribute: () => transform })
  const top = node('scale(9)', null), body = node('translate(100 0) scale(-1 1)', top)
  assert.deepEqual(at(matrixIn(node('translate(5 0)', node(null, body)), top), 1, 0), [94, 0])
})

test('what runs after a game frame sees all that moved in it, until it is stopped', t => {
  let native
  globalThis.requestAnimationFrame = f => { native = f; return 1 }
  globalThis.cancelAnimationFrame = () => {}
  t.after(() => { delete globalThis.requestAnimationFrame; delete globalThis.cancelAnimationFrame })
  const { afterGameFrame, requestGameFrame } = loadTs('lib/game-frame.ts'), said = []
  const stop = afterGameFrame(() => said.push('after'))
  requestGameFrame(() => said.push('one')); requestGameFrame(() => said.push('two'))
  native(1000)
  assert.deepEqual(said, ['one', 'two', 'after'])
  stop()
  requestGameFrame(() => said.push('three'))
  native(1100)
  assert.deepEqual(said.slice(3), ['three'])
})

test('a character in WebGL is placed in px of the stage, whatever the sharpness of the screen', t => {
  globalThis.MutationObserver = class { observe() {} disconnect() {} }
  t.after(() => { delete globalThis.MutationObserver })
  const { RigPainter } = loadTs('components/pigchicken/draw/gl/rigs.ts')
  const el = (tagName, part, attrs = {}, children = []) => ({ tagName, dataset: { part }, style: { pointerEvents: '' }, children, matches: () => true, getAttribute: k => attrs[k] ?? null, hasAttribute: k => k in attrs })
  const eye = el('circle', 'pupil', { cx: '10', cy: '0', r: '4', fill: '#123456' }), root = el('g', 'root', { transform: 'translate(100 200) scale(2)' }, [eye]), drawing = el('g', 'drawing', {}, [root])
  const svg = { style: { transform: 'scale(1.5)' }, parentElement: { style: {} }, hasAttribute: () => false, querySelector: s => s.includes('drawing') ? drawing : root }
  for (const density of [1, 2]) {
    const said = [], painter = new RigPainter()
    painter.paint({ density, mark: () => 0, back() {}, oval: (...at) => said.push(at.slice(0, 3)) }, [svg], 400, 700)
    assert.deepEqual(said, [[80, 125, 12]])
    assert.equal(painter.drawn, 1)
  }
})

test('the drawing mode says what is in use: the choice, unless the device has no WebGL or lost it', t => {
  const open = (search, kept, gl) => {
    const store = new Map(kept ? [['chickenchess:drawing-mode:v1', kept]] : [])
    globalThis.window = { location: { search }, addEventListener() {}, localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) } }
    globalThis.document = { createElement: () => ({ getContext: () => gl ? { getExtension: () => null } : null }) }
    return { store, ...freshTs('lib/drawing-mode.ts') }
  }
  t.after(() => { delete globalThis.window; delete globalThis.document })
  assert.equal(open('', null, true).drawingNow(), 'webgl')
  assert.equal(open('', 'classic', true).drawingNow(), 'classic')
  assert.equal(open('?webgl=1', 'classic', true).drawingNow(), 'webgl')
  const none = open('', null, false)
  assert.deepEqual([none.wantedDrawing(), none.drawingNow()], ['webgl', 'classic'])
  const m = open('?webgl=0', null, true), said = []
  m.subscribeDrawing(() => said.push(m.drawingNow()))
  m.setDrawing('webgl'); m.webglLost('rigs', true); m.webglLost('rigs', true); m.webglLost('rigs', false)
  assert.deepEqual(said, ['webgl', 'classic', 'webgl'])
  assert.equal(m.store.get('chickenchess:drawing-mode:v1'), 'webgl')
})

test('the scenery in WebGL sways as the page does', () => {
  const m = loadTs('components/pigchicken/draw/gl/scenery-motion.ts')
  const near = (a, b, by = 1e-3) => assert.ok(Math.abs(a - b) < by, `${a} is not ${b}`)
  // ease-in-out infinite alternate: from one side to the other and back
  for (const [ms, at] of [[0, -1], [5000, 0], [10000, 1], [15000, 0], [20000, -1], [25000, 0]]) near(m.driftAt(ms, 10), at)
  near(m.ease(.25), .1292, 2e-3)
  // a tree bends about its foot, which stays where it is
  const bend = m.lean(10, 100), foot = m.moved(bend, 50, 100), top = m.moved(bend, 50, 0)
  assert.deepEqual([foot.x, foot.y, top.y], [50, 100, 0])
  near(top.x, 50 - 100 * Math.tan(Math.PI / 18))
  const twist = m.after(m.turned(30, 4, 7), m.lean(5, 20)), back = m.moved(m.after(m.undo(twist), twist), 12, -3)
  near(back.x, 12); near(back.y, -3)
  const still = m.moved(m.turned(77, 4, 7), 4, 7)
  near(still.x, 4); near(still.y, 7)
  const petal = m.fallAt('petal', .1)
  near(petal.alpha, .8); near(petal.m[4], -9); near(m.fallAt('fall', 1).alpha, 0)
})

test('everything the scenery art animates is known to its WebGL drawing', () => {
  const fs = require('node:fs'), { MOVERS, RESTLESS_PARTS } = loadTs('components/pigchicken/draw/gl/scenery-motion.ts')
  const known = [...(MOVERS + RESTLESS_PARTS).matchAll(/\.([\w-]+)|\*=([\w-]+)/g)].map(m => m[1] ?? m[2])
  // (the particles' own rule names their box)
  for (const file of ['tree-art', 'patio-trees', 'surface-art', 'windmill-art', 'lighthouse-art', 'building-art']) {
    const css = fs.readFileSync(`components/pigchicken/${file}.tsx`, 'utf8')
    for (const [, rule] of css.matchAll(/^\s*([^{}\n@]*)\{[^{}\n]*animation: (?!none)[\w-]+ /gm)) assert.ok(known.some(k => rule.includes(k)), `${file}: ${rule.trim()}`)
  }
})

test('the world never opens the WebGL layer again once its last batch is shown: that would wipe it from the screen', () => {
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../components/pigchicken/draw/world.ts'), 'utf8')
  const parts = src.split('ctx = layer.finish()')
  assert.equal(parts.length, 2)
  const rest = parts[1].slice(0, parts[1].indexOf('\n}\n'))
  assert.doesNotMatch(rest, /\blayer\?*\.|\blayer,/)
})
