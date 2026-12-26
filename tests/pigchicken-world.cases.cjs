const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const world = loadTs('lib/pigchicken/world.ts')

test('the world is the same on every screen: platforms are in fixed units', () => {
  const a = world.worldPlatforms(4)
  assert.equal(a.length, 18)
  // nothing in the layout depends on the screen; the first shelf keeps its desktop size
  assert.deepEqual(a[0], { id: 'pq0-0', x: 154, y: world.WORLD_GROUND_Y - 307 - 29, w: 1651, h: 29 })
  assert.equal(world.SHELF_TOP, a[0].y)
  a.forEach(p => assert.ok(p.y + p.h <= world.WORLD_GROUND_Y && p.y >= 0, p.id))
  assert.equal(world.sceneAt(1919), 0); assert.equal(world.sceneAt(1920), 1)
})

test('vertical camera: anchors feet at 62% of visible height on every screen and rises smoothly without a ceiling stop', () => {
  // desktop 963 px tall, ground strip 30 px: anchor = 65 + (933 - 65) * 0.62 = 603.16
  const tall = world.cameraYRange(933)
  const anchor = 65 + (933 - 65) * world.CAMERA_FEET_ANCHOR
  assert.equal(tall.hi - tall.lo, world.WORLD_GROUND_Y - world.WORLD_TOP)
  assert.equal(world.WORLD_TOP, -3000)
  // near the ground (below anchor - lo = 600.16), the ground stays docked at lo
  assert.equal(world.cameraYStep(tall.lo, { worldY: 650, groundScreen: 933, viewTop: 65, dt: 1, lag: 6 }), tall.lo)
  // climbing above the anchor keeps her feet at 62% of the visible height (never pinned to the top edge)
  assert.equal(world.cameraYStep(tall.lo, { worldY: 300, groundScreen: 933, viewTop: 65, dt: 1, lag: 6 }), anchor - 300)
  // sitting at a fixed instrument: what has to show over her feet fits under the header (never lowering the camera)
  const shortAnchor = 65 + (600 - 65) * world.CAMERA_FEET_ANCHOR
  assert.equal(world.cameraYStep(tall.lo, { worldY: 130, groundScreen: 600, viewTop: 65, dt: 1, lag: 6 }), shortAnchor - 130)
  assert.equal(world.cameraYStep(tall.lo, { worldY: 130, groundScreen: 600, viewTop: 65, dt: 1, lag: 6, above: 450 }), 65 + 450 - 130)
  assert.equal(world.cameraYStep(tall.lo, { worldY: 930, groundScreen: 933, viewTop: 65, dt: 1, lag: 6, above: 270 }), tall.lo)
  // follow camera keeps climbing with her at any height (no stop at y = 0 or at the ceiling)
  const pan = world.cameraYRange(933, world.WORLD_TOP, 65)
  assert.equal(pan.fits, false)
  assert.equal(pan.hi, anchor - world.WORLD_TOP)
  assert.equal(world.cameraYStep(tall.lo, { worldY: -5000, groundScreen: 933, viewTop: 65, dt: 1, lag: 6 }), anchor - -5000)
  // shorter viewport (laptop 700 px / phone): feet STILL stay at 62% of visible height even far above y = 0
  const laptopAnchor = 56 + (600 - 56) * world.CAMERA_FEET_ANCHOR
  const laptopOy = world.cameraYStep(-330, { worldY: -2000, groundScreen: 600, viewTop: 56, dt: 1, lag: 6 })
  assert.equal(laptopOy, laptopAnchor - -2000)
  assert.ok(Math.abs((-2000 + laptopOy) - laptopAnchor) < 1e-6)
  // phone held upright: ground kept 578 px from the top; jumping high raises the camera, ground stays put at floor
  const short = world.cameraYRange(578)
  assert.ok(short.hi > short.lo)
  const up = world.cameraYStep(short.lo, { worldY: 600, groundScreen: 578, viewTop: 65, dt: 1, lag: 6 })
  assert.ok(up > short.lo && up <= short.hi)
  assert.equal(world.cameraYStep(short.lo, { worldY: world.WORLD_GROUND_Y, groundScreen: 578, viewTop: 65, dt: 1, lag: 6 }), short.lo)
})

test('vertical camera stays framed when the whole Pátio fits and supports uncapped height limits', () => {
  // a 1500-unit Pátio taller than the view: follow keeps rising with her; manual pan caps cleanly at the ceiling anchor
  const top = world.WORLD_GROUND_Y - 1500
  const anchor = 65 + (933 - 65) * world.CAMERA_FEET_ANCHOR
  const r = world.cameraYRange(933, top, 65)
  assert.equal(r.fits, false)
  assert.equal(r.hi, anchor - top)
  assert.equal(world.cameraYStep(r.lo, { worldY: top, groundScreen: 933, viewTop: 65, dt: 1, lag: 6, top }), anchor - top)
  // lower than the screen (or zoomed out to Full Size where viewH >= worldH): stays framed at lo
  const low = world.cameraYRange(933, world.WORLD_GROUND_Y - 600, 65)
  assert.equal(low.fits, true)
  assert.equal(low.hi, low.lo)
  assert.equal(world.cameraYStep(low.lo + 400, { worldY: -2000, groundScreen: 933, viewTop: 65, dt: 1, lag: 6, top: world.WORLD_GROUND_Y - 600 }), low.lo)
  // Full Size zoom-out on a tall Pátio (viewH = 4000 >= 3930): stays framed at lo
  const fullZoom = world.cameraYRange(2400, world.WORLD_TOP, -1600)
  assert.equal(fullZoom.fits, true)
  assert.equal(fullZoom.hi, fullZoom.lo)
  assert.equal(world.cameraYStep(fullZoom.lo + 1000, { worldY: -2800, groundScreen: 2400, viewTop: -1600, dt: 1, lag: 6, top: world.WORLD_TOP }), fullZoom.lo)
  const settings = loadTs('lib/pigchicken/patio-settings.ts')
  assert.equal(settings.patioWorldTop(undefined), world.WORLD_TOP)
  assert.equal(settings.patioWorldTop({ height: 1500 }), top)
  assert.deepEqual(settings.normalizePatioSettings({ screens: 120, height: 50 }), { screens: 100, height: 400 })
  // no upper limit on height: tall vertical maps keep their saved height
  assert.deepEqual(settings.normalizePatioSettings({ height: 25000 }), { height: 25000 })
  assert.equal(settings.normalizePatioSettings({}), undefined)
  // the ground below the floor (room for the inventory bar): 130 px unless the Pátio says otherwise
  assert.equal(settings.patioGround(undefined), 130)
  // a phone lying down keeps 100 at the default, and takes any other value as it is
  assert.equal(settings.patioGroundOnScreen(undefined, false), 130)
  assert.equal(settings.patioGroundOnScreen({ ground: 130 }, true), 100)
  assert.equal(settings.patioGroundOnScreen({ ground: 160 }, true), 160)
  assert.equal(settings.patioGround({ ground: 160 }), 160)
  assert.deepEqual(settings.normalizePatioSettings({ ground: 5 }), { ground: 30 })
  assert.deepEqual(settings.normalizePatioSettings({ ground: 9999 }), { ground: 400 })
  assert.equal(settings.patioScreens(undefined, 6), 6)
  assert.equal(settings.patioScreens({ screens: 2 }, 6), 2)
})

test('follow camera looks ahead to the side she faces, and slides over when she turns', () => {
  const camera = loadTs('lib/pigchicken/camera.ts')
  const base = { mode: 'follow', viewW: 1000, worldW: 8000, dt: 1, deadband: 0, lag: 60 }
  // she is at x 3000: centred with no lead, 200 px left of the centre with a lead of 200 to the right
  assert.equal(camera.cameraStep(2500, { ...base, worldX: 3000 }), 2500)
  assert.equal(camera.cameraStep(2500, { ...base, worldX: 3000, lead: 200 }), 2700)
  assert.equal(camera.cameraStep(2500, { ...base, worldX: 3000, lead: -200 }), 2300)
  // the lead eases toward the side she faces, never past it
  let lead = 200
  lead = camera.leadStep(lead, -1, 200, 2, 0.1)
  assert.ok(lead < 200 && lead > -200)
  for (let i = 0; i < 200; i++) lead = camera.leadStep(lead, -1, 200, 2, 0.1)
  assert.equal(lead, -200)
  assert.equal(camera.leadStep(0, 1, 0, 2, 0.1), 0)
})

test('zoomed follow keeps the player visible and its crop inside the world', () => {
  const { cameraStep, cameraXRange } = loadTs('lib/pigchicken/camera.ts')
  const viewW = 1000, worldW = 8000, zoom = 2.5
  const range = cameraXRange(viewW, worldW, zoom)
  assert.equal((range.lo + viewW / 2) - viewW / (2 * zoom), 0)
  assert.equal((range.hi + viewW / 2) + viewW / (2 * zoom), worldW)
  for (const worldX of [40, 1800, 4000, 7960]) {
    const cam = cameraStep(0, { mode: 'follow', worldX, viewW, worldW, zoom, dt: 1 / 60, deadband: 180, lag: 2, lead: 200 })
    const screenX = viewW / 2 + (worldX - cam - viewW / 2) * zoom
    assert.ok(screenX >= 0 && screenX <= viewW, `player ${worldX} is visible at ${screenX}`)
    assert.ok(cam >= range.lo && cam <= range.hi)
  }
})

test('the Pátio zoom range: whole Pátio at the left end, centred when the world is narrower than the view', () => {
  const camera = loadTs('lib/pigchicken/camera.ts')
  const settings = loadTs('lib/pigchicken/patio-settings.ts')
  // zoomed out past the world's width, the world stands in the middle
  const r = camera.cameraXRange(1000, 4000, 0.1)
  assert.equal(r.lo, r.hi); assert.equal(r.lo + 1000 / 2, 2000)
  const whole = camera.wholeWorldZoom(1366, 19220, 600, 3940)
  assert.equal(whole, Math.min(1366 / 19220, 600 / 3940))
  // min 0 is the whole Pátio; a min above it stays; never farther out than the whole Pátio
  assert.deepEqual(camera.zoomLimits({ min: 0, max: 2.5 }, whole), { lo: whole, hi: 2.5 })
  assert.deepEqual(camera.zoomLimits({ min: 0.5, max: 2.5 }, whole), { lo: 0.5, hi: 2.5 })
  assert.deepEqual(camera.zoomLimits({ min: 0.1, max: 0.2 }, 0.3), { lo: 0.3, hi: 0.3 })
  // saved settings: below the floor is the whole Pátio, the ends are clamped and min never passes max
  assert.deepEqual(settings.normalizePatioZoom({ min: 0.05, max: 12 }), { min: 0, max: 8 })
  assert.deepEqual(settings.normalizePatioZoom({ min: 3, max: 2 }), { min: 2, max: 2 })
  assert.equal(settings.normalizePatioZoom({ min: 'x', max: 2 }), undefined)
  assert.deepEqual(settings.patioZoom(undefined), { min: 0.5, max: 2.5 })
  assert.deepEqual(settings.normalizePatioSettings({ zoom: { min: 0, max: 3 } }).zoom, { min: 0, max: 3 })
})

test('top and side camera limits show at most the configured bottom margin of black border at any zoom', () => {
  const camera = loadTs('lib/pigchicken/camera.ts')
  const { LIMIT_BORDER } = loadTs('lib/chicken/limits.ts')
  const viewW = 1280, worldW = 19200, viewH = 800, pad = 100
  const groundScreen = viewH - pad, viewTop = 56, worldTop = world.WORLD_GROUND_Y - 5000
  for (const zoom of [0.5, 1, 2]) {
    const cx = viewW / 2, cy = viewH / 2
    // horizontal: inner left wall (LIMIT_BORDER) stops at sx = pad; inner right wall stops at sx = viewW - pad
    const xr = camera.cameraXRange(viewW, worldW, zoom, pad)
    const leftSx = cx + (LIMIT_BORDER - xr.lo - cx) * zoom
    const rightSx = cx + (worldW - LIMIT_BORDER - xr.hi - cx) * zoom
    assert.ok(Math.abs(leftSx - pad) < 1e-6, `left black strip at zoom ${zoom}: ${leftSx}`)
    assert.ok(Math.abs(rightSx - (viewW - pad)) < 1e-6, `right black strip at zoom ${zoom}: ${rightSx}`)
    const camLeft = camera.cameraStep(0, { mode: 'follow', worldX: LIMIT_BORDER, viewW, worldW, zoom, edgePad: pad, dt: 1, deadband: 0, lag: 1 })
    assert.equal(camLeft, xr.lo)
    // vertical: inner ceiling (worldTop + LIMIT_BORDER) stops at sy = pad
    const zoomGround = cy + (groundScreen - cy) / zoom
    const zoomTop = cy + (viewTop - cy) / zoom
    const zoomCeiling = cy + (pad - cy) / zoom
    const yr = world.cameraYRange(zoomGround, worldTop, zoomTop, zoomCeiling)
    assert.equal(yr.fits, false)
    const ceilSy = cy + (worldTop + LIMIT_BORDER + yr.hi - cy) * zoom
    assert.ok(Math.abs(ceilSy - pad) < 1e-6, `top black strip at zoom ${zoom}: ${ceilSy}`)
    const oyTop = world.cameraYStep(yr.lo, { worldY: worldTop + LIMIT_BORDER, groundScreen: zoomGround, viewTop: zoomTop, ceilingScreen: zoomCeiling, dt: 1, lag: 1, top: worldTop })
    assert.equal(oyTop, yr.hi)
  }
  // Full Size zoom-out: fits inside the configured margins on both axes
  const whole = camera.wholeWorldZoom(viewW - 2 * pad, worldW - 2 * LIMIT_BORDER, groundScreen - pad, world.WORLD_GROUND_Y - (worldTop + LIMIT_BORDER))
  const xrFull = camera.cameraXRange(viewW, worldW, whole, pad)
  assert.equal(xrFull.lo, xrFull.hi)
  const cy = viewH / 2
  const yrFull = world.cameraYRange(cy + (groundScreen - cy) / whole, worldTop, cy + (viewTop - cy) / whole, cy + (pad - cy) / whole)
  assert.equal(yrFull.fits, true)
  assert.equal(yrFull.hi, yrFull.lo)
})

const cameraStage = { width: 1200, height: 760, header: 56, edge: 100, worldWidth: 7680, worldTop: world.WORLD_TOP }
const cameraPlayer = (id, x, y = 930, environment = 'outside', zoom = 1) => ({ id, x, y, environment, zoom, scale: 0.5 })
const viewersOf = groups => groups.map(group => group.players.map(p => p.id))
const cameras = loadTs('lib/pigchicken/split-camera.ts')

test('local views split by horizontal or vertical distance, with room to merge again', () => {
  const a = cameraPlayer('p1', 200)
  const groups = (x, y, previous = new Map(), zoom = 1) => cameras.cameraGroups([{ ...a, zoom }, cameraPlayer('p2', x, y, 'outside', zoom)], cameraStage, previous)
  const separated = new Map([['p1', 'p1'], ['p2', 'p2']])
  assert.equal(groups(240).length, 1)
  assert.equal(groups(1320).length, 2)
  assert.equal(groups(1260).length, 1)
  assert.equal(groups(1260, undefined, separated).length, 2)
  assert.equal(groups(1150, undefined, separated).length, 1)
  assert.equal(groups(240, 300).length, 2)
  assert.equal(groups(1320, undefined, separated, 0.5).length, 1)
})

test('four local players can share one camera, form two pairs, or split into four views', () => {
  const groups = (...xs) => cameras.cameraGroups(xs.map((x, i) => cameraPlayer('p' + (i + 1), x)), cameraStage, new Map())
  assert.deepEqual(viewersOf(groups(250, 290, 400, 450)), [['p1', 'p2', 'p3', 'p4']])
  assert.deepEqual(viewersOf(groups(250, 1600, 450, 1740)), [['p1', 'p3'], ['p2', 'p4']])
  assert.deepEqual(viewersOf(groups(250, 1700, 3300, 4500)), [['p1'], ['p2'], ['p3'], ['p4']])
})

test('nearby local players only share cameras with others in the same environment', () => {
  const players = [
    cameraPlayer('p1', 250),
    cameraPlayer('p2', 290, 930, 'house'),
    cameraPlayer('p3', 310),
    cameraPlayer('p4', 350, 930, 'dome'),
  ]
  assert.deepEqual(viewersOf(cameras.cameraGroups(players, cameraStage, new Map())), [['p1', 'p3'], ['p2'], ['p4']])
  players[3].environment = 'house'
  assert.deepEqual(viewersOf(cameras.cameraGroups(players, cameraStage, new Map())), [['p1', 'p3'], ['p2', 'p4']])
  players[1].environment = players[3].environment = 'outside'
  assert.equal(cameras.cameraGroups(players, cameraStage, new Map()).length, 1)
})

test('prefer the existing groups when more than one partition fits', () => {
  const players = [cameraPlayer('p1', 200, 120), cameraPlayer('p2', 590, 475), cameraPlayer('p3', 980, 830)]
  const previous = new Map([['p1', 'p1'], ['p2', 'p2'], ['p3', 'p2']])
  const narrow = { ...cameraStage, width: 1120 }
  assert.deepEqual(viewersOf(cameras.cameraGroups(players, narrow, previous)), [['p1'], ['p2', 'p3']])
})

test('every three- or four-camera layout covers the stage without overlapping', () => {
  for (const [width, height] of [[1200, 760], [491, 841], [601, 601]]) {
    for (const count of [2, 3, 4]) {
      const panes = cameras.splitPanes(width, height, count)
      assert.equal(panes.length, count)
      assert.equal(panes.reduce((area, p) => area + p.w * p.h, 0), width * height)
      assert.deepEqual({ x: panes[0].x, y: panes[0].y }, { x: 0, y: 0 })
      for (const [i, p] of panes.entries()) {
        assert.ok(p.x >= 0 && p.y >= 0 && p.x + p.w <= width && p.y + p.h <= height)
        for (const q of panes.slice(i + 1)) assert.ok(p.x + p.w <= q.x || q.x + q.w <= p.x || p.y + p.h <= q.y || q.y + q.h <= p.y)
      }
    }
  }
})

test('each camera independently frames its group in wide and tall windows', () => {
  for (const [width, height] of [[1200, 760], [491, 841]]) {
    const stage = { ...cameraStage, width, height }
    const players = [cameraPlayer('p1', 420), cameraPlayer('p2', 520, 830), cameraPlayer('p3', 6200, -300, 'outside', 1.5), cameraPlayer('p4', 7200)]
    const groups = cameras.cameraGroups(players, stage, new Map())
    assert.equal(groups.length, 3)
    for (const group of groups) {
      const view = cameras.paneView(group.pane, cameras.paneCamera(group, stage), width, height)
      assert.ok(view.x <= group.bounds.left && group.bounds.right <= view.x + view.w)
      assert.ok(view.y <= group.bounds.top && group.bounds.bottom <= view.y + view.h)
    }
  }
  const stage = { width: 1000, height: 640, header: 56 }
  const bounds = cameras.groupBounds([cameraPlayer('p1', 420), cameraPlayer('p2', 1200, 700)])
  const camera = cameras.frameGroup({ x: 0, y: -330, zoom: 1 }, bounds, stage)
  assert.ok(camera.x <= bounds.left && bounds.right <= camera.x + stage.width)
  assert.ok(bounds.top + camera.y >= stage.header && bounds.bottom + camera.y <= stage.height)
})

test('dynamic split defaults on for earlier camera settings and an explicit off value round-trips', () => {
  const { parquinhoOver, parquinhoDefaultsFile } = loadTs('lib/pigchicken/settings.ts')
  assert.equal(parquinhoOver({ camera: 'fixed' }).splitScreen, true)
  const disabled = parquinhoDefaultsFile(parquinhoOver({ splitScreen: false }))
  assert.equal(parquinhoOver(disabled).splitScreen, false)
})
