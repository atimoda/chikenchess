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

test('vertical camera: still on a tall screen on the ground floor, rises with her above y = 500 without a ceiling stop', () => {
  // desktop 963 px tall, ground strip 30 px: the ground floor fits, the camera stays while she is below y = 500
  const tall = world.cameraYRange(933)
  assert.equal(tall.hi - tall.lo, world.WORLD_GROUND_Y - world.WORLD_TOP)
  assert.equal(world.WORLD_TOP, -3000)
  assert.equal(world.cameraYStep(tall.lo, { worldY: 600, groundScreen: 933, viewTop: 65, dt: 1, lag: 6 }), tall.lo)
  // above y = 500 the camera keeps her where y = 500 was
  assert.equal(world.cameraYStep(tall.lo, { worldY: 300, groundScreen: 933, viewTop: 65, dt: 1, lag: 6 }), tall.lo + 200)
  // sitting at a fixed instrument: what has to show over her feet fits under the header (never lowering the camera)
  assert.equal(world.cameraYStep(tall.lo, { worldY: 130, groundScreen: 600, viewTop: 65, dt: 1, lag: 6 }), 40)
  assert.equal(world.cameraYStep(tall.lo, { worldY: 130, groundScreen: 600, viewTop: 65, dt: 1, lag: 6, above: 270 }), 65 + 270 - 130)
  assert.equal(world.cameraYStep(tall.lo, { worldY: 930, groundScreen: 933, viewTop: 65, dt: 1, lag: 6, above: 270 }), tall.lo)
  // follow camera keeps climbing with her at any height (no stop when the ceiling reaches the header)
  const pan = world.cameraYRange(933, world.WORLD_TOP, 65)
  assert.equal(pan.fits, false)
  // manual panorama reaches past the ceiling (at least to vertical centre and follow height at ceiling) without going infinite
  assert.equal(pan.hi, Math.max(pan.lo, (65 + 933) / 2 - world.WORLD_TOP, pan.lo + (world.CAMERA_RISE_Y - world.WORLD_TOP)))
  assert.equal(world.cameraYStep(tall.lo, { worldY: -5000, groundScreen: 933, viewTop: 65, dt: 1, lag: 6 }), tall.lo + (world.CAMERA_RISE_Y - -5000))
  // phone held upright: ground kept 578 px from the top; jumping high raises the camera
  const short = world.cameraYRange(578)
  assert.ok(short.hi > short.lo)
  const up = world.cameraYStep(short.lo, { worldY: 600, groundScreen: 578, viewTop: 65, dt: 1, lag: 6 })
  assert.ok(up > short.lo && up <= short.hi)
  // standing on the ground: the ground stays at its place
  assert.equal(world.cameraYStep(short.lo, { worldY: world.WORLD_GROUND_Y, groundScreen: 578, viewTop: 65, dt: 1, lag: 6 }), short.lo)
})

test('vertical camera stays framed when the whole Pátio fits and supports uncapped height limits', () => {
  // a 1500-unit Pátio taller than the view: follow keeps rising with her; manual pan caps cleanly around the ceiling
  const top = world.WORLD_GROUND_Y - 1500
  const r = world.cameraYRange(933, top, 65)
  assert.equal(r.fits, false)
  assert.equal(r.hi, Math.max(r.lo, (65 + 933) / 2 - top, r.lo + (world.CAMERA_RISE_Y - top)))
  assert.equal(world.cameraYStep(r.lo, { worldY: top, groundScreen: 933, viewTop: 65, dt: 1, lag: 6, top }), r.lo + (world.CAMERA_RISE_Y - top))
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
  assert.deepEqual(settings.normalizePatioSettings({ screens: 12, height: 50 }), { screens: 8, height: 400 })
  // no upper limit on height: tall vertical maps keep their saved height
  assert.deepEqual(settings.normalizePatioSettings({ height: 25000 }), { height: 25000 })
  assert.equal(settings.normalizePatioSettings({}), undefined)
  // the ground below the floor (room for the inventory bar): 100 px unless the Pátio says otherwise
  assert.equal(settings.patioGround(undefined), 100)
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
