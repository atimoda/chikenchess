const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const world = loadTs('lib/pigchicken/world.ts')
const L = loadTs('lib/pigchicken/layout.ts')
const P = loadTs('lib/pigchicken/power-lines.ts')
const S = loadTs('lib/pigchicken/sky.ts')
const B = loadTs('lib/pigchicken/bird-perch.ts')
const PS = loadTs('lib/pigchicken/patio-settings.ts')
const EX = loadTs('lib/pigchicken/example-patios.ts')
const VALE = loadTs('lib/pigchicken/example-valley.ts')

const pole = (x, extra = {}, power = {}) => L.normalizeElement({ ...L.createElement('pole', x, 500), ...extra, params: { power: { ...P.defaultPower('pole'), ...power } } })

test('poles of the same model and line join their neighbours along x, one wire per attachment', () => {
  const els = [pole(1200), pole(200), pole(700), pole(900, {}, { line: 2 }), pole(1500, {}, { model: 'rua' })]
  const spans = P.powerSpans(els)
  const n = P.POWER_MODELS.madeira.attach.length
  assert.equal(spans.length, 2 * n)
  // sorted by x: 200 → 700 → 1200
  const firsts = spans.filter(s => s.id.endsWith(':0')).map(s => Math.round(s.a.x))
  assert.deepEqual(firsts, [Math.round(els[1].x + els[1].w * 0.06), Math.round(els[2].x + els[2].w * 0.06)])
})

test('a wire between poles of different depths follows each end with the camera', () => {
  const a = pole(200), b = pole(800, { depth: 0.5 })
  assert.equal(b.depth, 0.5)
  assert.equal(b.solid, false)
  const [s] = P.powerSpans([a, b])
  const c0 = P.spanCurve(s, 0, 0), c1 = P.spanCurve(s, 1000, 0)
  assert.equal(c1.a.x, c0.a.x)
  assert.equal(c1.b.x, c0.b.x + 500)
  assert.equal(P.fixedDepth([s]), false)
  // the curve sags below the straight line in the middle
  const mid = P.spanPoint(s, 0.5, 0, 0)
  assert.ok(mid.y > (c0.a.y + c0.b.y) / 2)
})

test('scenery in a depth never collides and keeps no region', () => {
  const tree = L.normalizeElement({ ...L.createElement('platform', 500, 500), depth: 0.4, solid: true, shots: true, region: 'village' })
  assert.equal(tree.solid, false); assert.equal(tree.shots, false); assert.equal(tree.region, undefined)
  assert.deepEqual(L.layoutBoxes([tree]), [])
  assert.equal(L.normalizeElement({ ...L.createElement('rack', 500, 500), depth: 0.4 }).depth, undefined)
  assert.equal(L.normalizeElement({ ...tree, depth: 2 }).depth, 0.95)
})

test('the sky: normalized, by the hour, random and classic', () => {
  assert.equal(S.normalizeSky(null), undefined)
  const sky = S.normalizeSky({ hour: 30, stops: [{ at: 0.5, color: '#FF0000' }, { at: 0, color: '#000000' }], silhouette: 300 })
  assert.equal(sky.hour, 24); assert.equal(sky.silhouette, 100)
  assert.deepEqual(sky.stops.map(s => s.at), [0, 0.5])
  assert.equal(sky.stops[1].color, '#ff0000')
  const noon = S.skyLook({ ...S.SKY_DEFAULT, hour: 12, silhouette: 0 }), dusk = S.skyLook({ ...S.SKY_DEFAULT, hour: 18.6, silhouette: 90 })
  assert.ok(noon.sun.y < dusk.sun.y)
  const bright = l => l.scenery === 'none' ? 1 : Number(/brightness\(([\d.]+)/.exec(l.scenery)[1])
  assert.ok(bright(noon) > 0.95)
  assert.ok(bright(dusk) < 0.3)
  let seed = 1
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < 30; i++) {
    const r = S.randomSky(rand)
    assert.deepEqual(S.normalizeSky(JSON.parse(JSON.stringify(r))), r)
    assert.ok(r.stops.length >= 3 && r.stops.length <= 7)
  }
  assert.equal(S.skyLook(undefined).scenery, 'none')
  const settings = PS.normalizePatioSettings({ sky: S.SKY_DEFAULT, sceneMusic: false })
  assert.equal(settings.sceneMusic, false)
  assert.equal(PS.patioSceneMusic(settings), false)
  assert.equal(PS.patioSceneMusic(undefined), true)
})

test('birds perch on free spots, slide away from a player and sometimes fly to another spot', () => {
  const w = B.createPerchWorld()
  B.setPerchSpans(w, P.powerSpans([pole(200), pole(900)]))
  const p = B.birdPerchParams({ flee: 1, cooldown: 0 })
  let seed = 3
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const a = B.perchStart(w, 500, 300, p, rand), b = B.perchStart(w, 500, 300, p, rand)
  assert.ok(a && b)
  assert.ok(a.span !== b.span || Math.abs(a.t - b.t) * 700 >= p.spacing - 1)
  const pos = { x: 500, y: 300, face: 1 }
  for (let i = 0; i < 200 && a.phase === 'fly'; i++) { w.time += 1 / 60; B.perchStep(w, a, pos, 1 / 60, p, rand) }
  assert.equal(a.phase, 'sit')
  const spot = { span: a.span, t: a.t }
  // a player right under it: it notices, then flies off to a spot away from the player
  w.players = [{ x: pos.x, y: pos.y + 40 }]
  let flew = false
  for (let i = 0; i < 120; i++) { w.time += 1 / 60; if (B.perchStep(w, a, pos, 1 / 60, p, rand) === 'fly') flew = true }
  assert.ok(flew)
  assert.ok(a.span !== spot.span || a.t !== spot.t)
  // with no flee at all it only slides along the wire, slower than the chicken runs
  const c = B.perchStart(w, 300, 300, B.birdPerchParams({ flee: 0 }), rand)
  const cp = { x: 300, y: 300, face: 1 }
  for (let i = 0; i < 300 && c.phase === 'fly'; i++) { w.time += 1 / 60; B.perchStep(w, c, cp, 1 / 60, B.birdPerchParams({ flee: 0 }), rand) }
  w.players = [{ x: cp.x - 30, y: cp.y + 30 }]
  const x0 = cp.x
  for (let i = 0; i < 60; i++) { w.time += 1 / 60; assert.notEqual(B.perchStep(w, c, cp, 1 / 60, B.birdPerchParams({ flee: 0 }), rand), 'fly') }
  assert.ok(cp.x > x0 && cp.x - x0 < B.CHICKEN_RUN)
  const v = B.fleeFrom(0, 0, { x: 50, y: 0 }, p)
  assert.ok(v.vx < 0 && Math.hypot(v.vx, v.vy) < B.CHICKEN_RUN)
})

test('a bird scared off by a Passaguá without a Gaiola goes to a free spot on a wire in sight and sits there', () => {
  const w = B.createPerchWorld()
  B.setPerchSpans(w, P.powerSpans([pole(200), pole(900)]))
  const p = B.birdPerchParams()
  const box = { l: 0, r: 1200, t: 0, b: 900 }
  const far = B.perchSeekIn(w, box, p, () => 0.5, { x: 550, y: 480 })
  assert.ok(far, 'a wire in sight')
  assert.ok(far.x >= box.l && far.x <= box.r && far.y >= box.t && far.y <= box.b)
  assert.ok(Math.hypot(far.x - 550, far.y - 480) >= p.alert * 1.6 - B.PERCH_LIFT - 1, 'away from whoever scared it')
  assert.equal(B.perchSeekIn(w, { l: 5000, r: 6000, t: 0, b: 900 }, p), null, 'no wire in that part of the world')
  const st = B.perchSit(w, far, p, () => 0.5)
  assert.deepEqual([st.phase, st.span, st.t, w.birds.has(st)], ['sit', far.span, far.t, true])
  for (let i = 0; i < 200; i++) { const o = B.perchSeekIn(w, box, p); assert.ok(o.span !== far.span || Math.abs(o.t - far.t) > 1e-6, 'its spot is taken') }

  // in the combat: the bird in the net leaves in the quick flight and lands on the wire
  const { createCombat } = loadTs('lib/pigchicken/combat.ts')
  const c = createCombat()
  c.setMusicOut({ note: () => {}, hold: () => null, drum: () => {} })
  c.setView(0, 1200)
  const pw = B.createPerchWorld()
  B.setPerchSpans(pw, P.powerSpans([pole(200), pole(900)]))
  c.setPerchWorld(pw)
  const me = { x: 550, y: 900, face: 1, scale: 1, grounded: true, state: 'idle', vx: 0 }
  const step = (input = {}) => c.step(0.016, me, { x: 550, y: 900 }, { x: 550, y: 900 }, 0, { fire: false, firePressed: false, melee: false, throwHeld: false, throwReleased: false, reload: false, pick: 0, slot: 0, ...input }, [], 940, () => {}, { world: true, peckOrigin: { x: 550, y: 900 } })
  c.give('passagua'); step({ slot: 1 })
  const bird = { kind: 'bird', bird: 'pardal', x: 590, y: 900, vx: 0, vy: 0, t: 0, color: '#9be7ff', face: 1, groundY: 0, homeX: 590, homeY: 900, whistleIn: 99, perch: null }
  c.critters.push(bird)
  for (let i = 0; i < 30 && !c.scares.length; i++) { Object.assign(bird, { x: 590, y: 900, vx: 0, vy: 0 }); step({ melee: i === 0 }) }
  assert.equal(c.scares.length, 1)
  for (let i = 0; i < 80 && c.scares.length; i++) step()
  assert.ok(c.critters.includes(bird) && bird.perch && pw.birds.has(bird.perch), 'on the wire')
  assert.equal(pw.byId.has(bird.perch.span), true)
})

test('the example Pátio survives saving and has wires, a sky and the Passaguá', () => {
  const layout = EX.sunsetPowerLayout()
  assert.deepEqual(L.normalizeLayout(JSON.parse(JSON.stringify(layout))), layout)
  assert.ok(P.powerSpans(layout.elements).length > 40)
  assert.ok(layout.elements.some(e => e.kind === 'rack' && e.params.item === 'passagua'))
  assert.equal(layout.elements.filter(e => e.kind === 'entry').length, 1)
  assert.ok(layout.settings.sky)
  if (process.env.DUMP_EXAMPLE) require('fs').writeFileSync(process.env.DUMP_EXAMPLE, JSON.stringify(layout))
})

test('the valley example survives saving, fills its six scenes and wires every pole and tower by links', () => {
  const layout = VALE.valleyLayout()
  assert.deepEqual(L.normalizeLayout(JSON.parse(JSON.stringify(layout))), layout)
  assert.deepEqual(VALE.valleyLayout(), layout)
  assert.ok(layout.elements.length < L.LAYOUT_MAX_ELEMENTS)
  assert.equal(layout.settings.screens, 4)
  assert.equal(layout.settings.temple, false)
  const els = L.elementsInWorld(layout, 4)
  assert.equal(els.length, layout.elements.length)
  assert.equal(els.filter(e => e.kind === 'entry').length, 1)
  // something of the ground in every scene, the two after the Parquinho included
  for (let s = 0; s < 6; s++) assert.ok(els.some(e => e.kind === 'house' && !e.depth && Math.floor((e.x + e.w / 2) / world.SCENE_W) === s), `scene ${s}`)
  // every pole and tower is wired by hand and reaches another one
  const power = els.filter(e => L.isPowerElement(e.kind))
  assert.ok(power.every(e => Array.isArray(e.params.power.links)))
  assert.ok(power.every(e => P.linkedTo(els, e.id).size > 0))
  assert.ok(P.powerSpans(els).length > 150)
  // every portal has its partner and every rack item exists
  els.filter(e => e.kind === 'portal').forEach(p => assert.ok(L.portalPartner(p, els)))
  const items = new Set(els.filter(e => e.kind === 'rack').map(e => e.params.item))
  assert.ok(items.size >= 20)
  // nothing above the ceiling
  assert.ok(els.every(e => e.depth || e.y >= PS.patioWorldTop(layout.settings)))
})

test('changing one pole\'s model or wire floor changes its whole line', () => {
  const a = pole(200), b = pole(700), c = pole(1200), other = pole(900, {}, { line: 2 })
  const els = [a, b, c, other]
  const changed = { ...b, params: { power: { ...b.params.power, model: 'rua' } } }
  const out = P.spreadPower(els, b, changed)
  assert.deepEqual(out.map(e => e.params.power.model), ['rua', 'rua', 'rua', 'madeira'])
  // same height and base centre, in the new proportions
  const m = P.POWER_MODELS.rua
  assert.equal(out[0].w, Math.round(a.h * m.w / m.h))
  assert.equal(out[0].x + out[0].w / 2, a.x + a.w / 2)
  const off = P.spreadPower(els, a, { ...a, params: { power: { ...a.params.power, floor: false } } })
  assert.deepEqual(off.map(e => e.params.power.floor), [false, false, false, true])
  // only those two spread: the sag stays each one's own
  const sag = P.spreadPower(els, a, { ...a, params: { power: { ...a.params.power, sag: 90 } } })
  assert.deepEqual(sag.map(e => e.params.power.sag), [90, 40, 40, 40])
})

test('wires on the ground\'s depth are floors unless their line turns it off', () => {
  assert.equal(P.normalizePower('pole', {}).floor, true)
  assert.equal(P.normalizePower('pole', { floor: false }).floor, false)
  const [s] = P.powerSpans([pole(200), pole(700)])
  const pts = P.spanFloor(s)
  assert.equal(pts.length, 13)
  assert.ok(pts[6].y > pts[0].y)
  assert.equal(P.spanFloor(P.powerSpans([pole(200), pole(700, { depth: 0.3 })])[0]), null)
  assert.equal(P.spanFloor(P.powerSpans([pole(200, {}, { floor: false }), pole(700, {}, { floor: false })])[0]), null)
})

test('the sky can curve its bands round the sun', () => {
  const flat = S.skyLook(S.SKY_DEFAULT)
  assert.equal(S.skyRadial(flat, 0, 0, 100, 50), null)
  const sky = S.normalizeSky({ ...S.SKY_DEFAULT, radial: 60, radialX: 300, radialY: 20 })
  assert.equal(sky.radialX, 100)
  const css = S.skyRadial(S.skyLook(sky), 0, 0, 100, 50)
  assert.match(css, /^radial-gradient\(\d+px \d+px at 190px 124px, /)
  // the horizon's colour at the centre, the top's further out, then the space above
  const look = S.skyLook(sky)
  assert.ok(css.indexOf(look.stops[look.stops.length - 1].color) < css.indexOf(look.stops[0].color))
  assert.ok(css.endsWith(`${look.space} ${(2524 / 124 * 100).toFixed(2)}%)`))
})

test('mountains: normalized, and the sky\'s old on/off moves to them', () => {
  const M = loadTs('lib/pigchicken/mountains.ts')
  assert.deepEqual(M.normalizeMountains({ ranges: 9, height: 1, snow: 50, tint: '#ABCDEF', shape: 5.4 }),
    { ...M.MOUNTAINS_DEFAULT, ranges: 6, height: 20, snow: 50, tint: '#abcdef', shape: 5 })
  assert.equal(M.normalizeMountains({ lift: 500, snowEdge: -3 }).lift, 100)
  assert.equal(M.normalizeMountains({ lift: 500, snowEdge: -3 }).snowEdge, 0)
  assert.equal(PS.normalizePatioSettings({ sky: { ...S.SKY_DEFAULT, mountains: false } }).mountains.show, false)
  assert.equal(PS.normalizePatioSettings({ sky: S.SKY_DEFAULT }).mountains, undefined)
})

test('clouds: their own settings, or the sky\'s old amount', () => {
  const C = loadTs('lib/pigchicken/clouds.ts')
  assert.equal(C.normalizeClouds({ size: 900, wind: -1, tint: 'nope' }).size, 600)
  assert.equal(C.normalizeClouds({ size: 900, wind: -1, tint: 'nope' }).wind, 0)
  assert.equal(C.normalizeClouds({ tint: 'nope' }).tint, C.CLOUDS_DEFAULT.tint)
  assert.equal(C.patioClouds(undefined, 30).amount, 30)
  assert.equal(C.patioClouds(undefined, undefined).amount, 100)
  assert.equal(PS.normalizePatioSettings({ clouds: { amount: 10 } }).clouds.amount, 10)
})

test('the sun\'s colour and glow, and the stars, can be set', () => {
  const sky = S.normalizeSky({ ...S.SKY_DEFAULT, hour: 2, sunColor: '#FF0000', glowSize: 999, starCount: 200, starSize: 10, starGlow: 200 })
  assert.equal(sky.sunColor, '#ff0000'); assert.equal(sky.glowSize, 300); assert.equal(sky.starSize, 30)
  const look = S.skyLook(sky)
  assert.equal(look.sun.color, '#ff0000'); assert.equal(look.sun.glowSize, 3); assert.equal(look.starCount, 2)
  assert.ok(look.stars <= 1 && look.stars > S.skyLook({ ...sky, starGlow: 50 }).stars)
  assert.equal(S.normalizeSky({ sunColor: 'red' }).sunColor, '')
})

test('"Mostrar estrelas a qualquer hora do dia" shows the stars at noon, off by default', () => {
  const noon = S.normalizeSky({ ...S.SKY_DEFAULT, hour: 12, follow: true, starGlow: 80 })
  assert.equal(noon.starsAlways, false); assert.equal(S.normalizeSky({}).starsAlways, false)
  assert.equal(S.skyLook(noon).stars, 0)
  const always = S.normalizeSky({ ...noon, starsAlways: true })
  assert.equal(always.starsAlways, true)
  const look = S.skyLook(always)
  assert.ok(Math.abs(look.stars - 0.8) < 1e-9)
  // the night (and so the aurora's "Só à noite") still follows the hour
  assert.equal(look.night, 0)
  assert.equal(S.skyLook({ ...always, starGlow: 0 }).stars, 0)
})

test('the empty and the example Pátios have no Templo nor Vila', () => {
  assert.equal(L.emptyLayout().settings.temple, false)
  assert.equal(EX.sunsetPowerLayout().settings.temple, false)
  assert.equal(PS.patioTemple(undefined), true)
  assert.equal(PS.patioTemple(PS.normalizePatioSettings({ temple: false })), false)
  assert.deepEqual(L.normalizeLayout(JSON.parse(JSON.stringify(L.emptyLayout()))).settings, L.emptyLayout().settings)
})

test('the sky\'s texture: size, streaks, grain, blend and gouache artstyle', () => {
  const sky = S.normalizeSky({ ...S.SKY_DEFAULT, texScale: 9999, texStreak: 80, texGrain: -4, texBlend: 'multiply' })
  assert.equal(sky.texScale, 400); assert.equal(sky.texGrain, 0); assert.equal(sky.texBlend, 'multiply'); assert.equal(sky.texStyle, 'grain'); assert.equal(sky.sunStyle, 'smooth')
  assert.deepEqual(S.skyLook(sky).textureLook, { scale: 4, streak: 0.8, grain: 0, blend: 'multiply', style: 'grain' })
  assert.equal(S.normalizeSky({ texBlend: 'difference', texStyle: 'oil', sunStyle: 'neon' }).texBlend, 'soft')
  assert.equal(S.normalizeSky({ texStyle: 'oil' }).texStyle, 'grain')
  assert.equal(S.normalizeSky({ sunStyle: 'neon' }).sunStyle, 'smooth')
  assert.equal(S.skyLook(S.SKY_DEFAULT).textureLook.blend, 'soft-light')
  // Gouache sky preset & styles
  const g = S.gouacheSky()
  assert.equal(g.texStyle, 'gouache'); assert.equal(g.sunStyle, 'gouache'); assert.equal(g.follow, false)
  const gLook = S.skyLook(g)
  assert.equal(gLook.textureLook.style, 'gouache'); assert.equal(gLook.sun.style, 'gouache')
})

test('links: any pole to any other of its kind, whatever the model, line or order', () => {
  const a = pole(200, {}, { links: [] }), b = pole(700, {}, { links: [], line: 3 }), c = pole(1200, {}, { links: [], model: 'rua' })
  let els = [a, b, c]
  assert.equal(P.powerSpans(els).length, 0)
  const r = P.toggleLink(els, a.id, c.id)
  assert.equal(r.linked, true)
  els = r.elements
  assert.deepEqual(P.powerPairs(els).map(([x, y]) => [x.id, y.id]), [[a.id, c.id]])
  assert.deepEqual([...P.linkedTo(els, c.id)], [a.id])
  // the same click again takes the wire away, from either end
  assert.equal(P.toggleLink(els, c.id, a.id).linked, false)
  assert.equal(P.powerSpans(P.toggleLink(els, c.id, a.id).elements).length, 0)
  // a tower never joins a pole
  const t = L.normalizeElement({ ...L.createElement('tower', 900, 500), params: { power: { ...P.defaultPower('tower'), links: [] } } })
  assert.equal(P.toggleLink([...els, t], a.id, t.id), null)
  // a removed pole leaves no link behind
  assert.deepEqual(P.dropLinks(els, c.id).find(e => e.id === a.id).params.power.links, [])
})

test('links: a Pátio saved before them keeps its wires, and turning them into links keeps the same ones', () => {
  const els = [pole(1200), pole(200), pole(700)]
  const before = P.powerPairs(els).map(([x, y]) => `${x.id}|${y.id}`).sort()
  const made = P.materializeLinks(els)
  assert.ok(made.every(e => Array.isArray(e.params.power.links)))
  assert.deepEqual(P.powerPairs(made).map(([x, y]) => `${x.id}|${y.id}`).sort(), before)
  // a new model goes to every pole reached through the wires, not to an unwired one of the same line
  const lone = pole(2000, {}, { links: [] })
  const all = [...made, lone]
  const after = { ...made[1], params: { ...made[1].params, power: { ...made[1].params.power, model: 'rua' } } }
  const next = P.spreadPower(all, made[1], after)
  assert.deepEqual(next.map(e => e.params.power.model), ['rua', 'rua', 'rua', 'madeira'])
})

test('links survive normalizing, deduplicated and capped', () => {
  const ids = Array.from({ length: 20 }, (_, i) => `p${i % 15}`)
  const p = P.normalizePower('pole', { links: [...ids, 3, ''] })
  assert.equal(p.links.length, P.POWER_LINKS_MAX)
  assert.equal(P.normalizePower('pole', {}).links, undefined)
})

const MD = loadTs('lib/pigchicken/mountain-draw.ts')
const MT = loadTs('lib/pigchicken/mountains.ts')
const SF = loadTs('lib/pigchicken/snowfall.ts')
const FF = loadTs('lib/pigchicken/fireflies.ts')
const SG = loadTs('lib/pigchicken/seagulls.ts')

test('mountains: every peak type draws peaks the snow and the shading can find', () => {
  for (const type of ['wave', 'sharp', 'geo']) {
    const rg = MD.ridge(4000, 3, 720, 190, 1.3, type === 'wave' ? 24 : 16, type, 5000)
    assert.ok(rg.peaks.length >= 3, type)
    assert.ok(rg.peaks.every(p => p.lo <= p.i && p.i <= p.hi && p.y >= rg.top), type)
    for (const style of ['slopes', 'split', 'creases']) assert.ok(MD.shadeFaces(rg, style, 5000, 1).length > 0, `${type} ${style}`)
    for (const style of ['tongues', 'waves', 'soft', 'streaks', 'ridge']) assert.ok(MD.snowRegion(rg, { amount: 0.6, perPeak: true, style, edge: 0.5, side: 0.5 }, 7), `${type} ${style}`)
    assert.equal(MD.snowRegion(rg, { amount: 0, perPeak: true, style: 'tongues', edge: 0.5, side: 0 }, 7), null)
  }
})

test('mountains: snow on every peak gives each peak its own cap; one line leaves the low ones bare', () => {
  const rg = MD.ridge(4000, 7, 790, 160, 1.7, 16, 'geo', 5000)
  const caps = s => (s.match(/M /g) || []).length
  const each = MD.snowRegion(rg, { amount: 0.3, perPeak: true, style: 'soft', edge: 0.3, side: 0 }, 1)
  const line = MD.snowRegion(rg, { amount: 0.3, perPeak: false, style: 'soft', edge: 0.3, side: 0 }, 1)
  assert.equal(caps(each), rg.peaks.length)
  assert.ok(!line || caps(line) < caps(each))
})

test('mountains and snowfall: the new settings are cleaned and kept with the Pátio', () => {
  const m = MT.normalizeMountains({ peak: 'geo', shadeStyle: 'split', snowStyle: 'ridge', snowSide: 140, opacity: 5, outline: 30, outlineColor: '#ABCDEF', snowPeaks: false, gouache: 140 })
  assert.equal(m.peak, 'geo'); assert.equal(m.shadeStyle, 'split'); assert.equal(m.snowStyle, 'ridge'); assert.equal(m.gouache, 100)
  assert.equal(m.snowSide, 100); assert.equal(m.opacity, MT.MOUNTAIN_OPACITY.min); assert.equal(m.outlineColor, '#abcdef'); assert.equal(m.snowPeaks, false)
  const old = MT.normalizeMountains({ snow: 40 })
  assert.equal(old.peak, 'wave'); assert.equal(old.snowStyle, 'tongues'); assert.equal(old.snowPeaks, true); assert.equal(old.opacity, 100); assert.equal(old.gouache, 0)
  assert.equal(MT.normalizeMountains({ peak: 'blob' }).peak, 'wave')
  const f = SF.normalizeSnowfall({ amount: 150, wind: -500, size: 1 })
  assert.deepEqual([f.amount, f.wind, f.size], [100, -100, SF.SNOWFALL_SIZE.min])
  assert.equal(PS.normalizePatioSettings({ snowfall: { amount: 30 } }).snowfall.amount, 30)
  assert.equal(SF.flakeCount(100, 1600, 900), 450)
})

test('fireflies: normalized amount and lightRadius, omitted when default off, counted and pulsed purely', () => {
  assert.equal(FF.normalizeFireflies(0), undefined)
  assert.equal(FF.normalizeFireflies(-10), undefined)
  assert.equal(FF.normalizeFireflies(null), undefined)
  assert.equal(FF.normalizeFireflies({ amount: 0, lightRadius: FF.FIREFLIES_DEFAULT.lightRadius }), undefined)
  assert.deepEqual(FF.normalizeFireflies(42.6), { amount: 43, lightRadius: FF.FIREFLIES_DEFAULT.lightRadius })
  assert.deepEqual(FF.normalizeFireflies({ amount: 250, lightRadius: 999 }), { amount: 100, lightRadius: FF.FIREFLIES_LIGHT_RADIUS.max })
  assert.deepEqual(FF.normalizeFireflies({ amount: 30, lightRadius: -20 }), { amount: 30, lightRadius: 0 })
  assert.equal(PS.normalizePatioSettings({ fireflies: { amount: 0, lightRadius: FF.FIREFLIES_DEFAULT.lightRadius } }), undefined)
  assert.deepEqual(PS.normalizePatioSettings({ fireflies: { amount: 65, lightRadius: 160 } }).fireflies, { amount: 65, lightRadius: 160 })
  assert.deepEqual(PS.patioFireflies(undefined), FF.FIREFLIES_DEFAULT)
  assert.deepEqual(PS.patioFireflies({ fireflies: { amount: 65, lightRadius: 160 } }), { amount: 65, lightRadius: 160 })
  assert.equal(FF.fireflyCount(0, 1600, 900), 0)
  assert.equal(FF.fireflyCount(100, 1600, 900), 120)
  assert.ok(FF.fireflyCount(1, 800, 600) >= 1)
  assert.ok(FF.fireflyGlow(-Math.PI / 2) < FF.fireflyGlow(Math.PI / 2))
  assert.ok(FF.fireflyGlow(Math.PI / 2) <= 1 && FF.fireflyGlow(-Math.PI / 2) >= 0)
  const file = PS.patioSettingsDefaultsFile({ fireflies: { amount: 55, lightRadius: 140 } }, 4)
  assert.deepEqual(file.fireflies, { amount: 55, lightRadius: 140 })
  assert.equal(PS.patioSettingsDefaultsFile({ fireflies: { amount: 0, lightRadius: FF.FIREFLIES_DEFAULT.lightRadius } }, 4).fireflies, undefined)
})

test('seagulls: normalized settings, flock count and wing-flapping pose', () => {
  assert.equal(SG.normalizeSeagulls(null), undefined)
  const g = SG.normalizeSeagulls({ amount: 150, size: 10, speed: 500, height: -5, flock: 80, color: '#AABBCC', style: 'clean' })
  assert.deepEqual(g, { amount: 100, size: SG.SEAGULL_SCALE.min, speed: SG.SEAGULL_SPEED.max, height: 0, flock: 80, color: '#aabbcc', style: 'clean' })
  assert.equal(SG.normalizeSeagulls({ style: 'unknown', color: 'blue' }).style, 'gouache')
  assert.equal(SG.normalizeSeagulls({ color: 'blue' }).color, SG.SEAGULLS_DEFAULT.color)
  assert.equal(PS.normalizePatioSettings({ seagulls: { amount: 25 } }).seagulls.amount, 25)
  assert.equal(SG.seagullCount(0, 1600, 900), 0)
  assert.ok(SG.seagullCount(20, 1600, 900) >= 5 && SG.seagullCount(100, 1600, 900) >= 30)
  // Wing-flapping cycle opens wide mid-flap and closes/lifts at upstroke & downstroke
  const poses = Array.from({ length: 16 }, (_, i) => SG.seagullWingPose((i / 16) * Math.PI * 2))
  assert.ok(Math.max(...poses.map(p => p.lift)) > 0.6)
  assert.ok(Math.min(...poses.map(p => p.lift)) < -0.6)
  assert.ok(Math.max(...poses.map(p => p.spread)) > Math.min(...poses.map(p => p.spread)) + 0.15)
  const file = PS.patioSettingsDefaultsFile({ seagulls: { amount: 25, style: 'gouache' } }, 4)
  assert.equal(file.seagulls.amount, 25)
})

const CD = loadTs('lib/pigchicken/cloud-draw.ts')
const CL = loadTs('lib/pigchicken/clouds.ts')

test('sun: softness, glow colour and position are cleaned and reach the look; old skies stay as they were', () => {
  const old = S.normalizeSky({ hour: 18.2 })
  assert.deepEqual([old.sunSoft, old.glowColor, old.sunX, old.sunLift, old.radialSun, old.radialSize], [0, '', 0, 0, false, 100])
  const base = S.skyLook(old)
  assert.equal(base.sun.x, 0); assert.equal(base.sun.soft, 0); assert.equal(base.sun.glowColor, base.sun.color)
  const sky = S.normalizeSky({ hour: 18.2, sunSoft: 150, glowColor: '#FF80D0', sunX: -400, sunLift: 50, glow: 500, radialSun: true, radialSize: 5 })
  assert.deepEqual([sky.sunSoft, sky.glowColor, sky.sunX, sky.sunLift, sky.glow, sky.radialSun, sky.radialSize], [100, '#ff80d0', -100, 50, S.SKY_GLOW.max, true, S.SKY_RADIAL_SIZE.min])
  const look = S.skyLook(sky)
  assert.equal(look.sun.x, -100 * S.SKY_SUN_MOVE.x)
  assert.equal(look.sun.y, base.sun.y - 50 * S.SKY_SUN_MOVE.y)
  assert.equal(look.sun.glowColor, '#ff80d0')
  assert.ok(look.horizonGlow <= 1)
})

test('sky rings round the sun: centred on it, the horizon colour inside and the top colour outside', () => {
  const sky = { ...S.SKY_DEFAULT, follow: false, stops: [{ at: 0, color: '#112233' }, { at: 1, color: '#ffeedd' }], radial: 96, radialSun: true, sunX: 10 }
  const look = S.skyLook(sky)
  const css = S.skyRadial(look, -4200, -200, 870, 1350)
  const m = /radial-gradient\((\d+)px (\d+)px at (\d+)px (\d+)px, #ffeedd 0\.00%, #112233 100\.00%/.exec(css)
  assert.ok(m, css)
  assert.equal(Number(m[3]), 1350 + 10 * S.SKY_SUN_MOVE.x)
  assert.equal(Number(m[4]), Math.round(look.sun.y + 4200))
  assert.equal(Number(m[2]), Math.round(1070 * 0.75))
  // the size scales the rings; without the sun as the centre the rings are the ones of before
  const big = /radial-gradient\(\d+px (\d+)px/.exec(S.skyRadial(S.skyLook({ ...sky, radialSize: 200 }), -4200, -200, 870, 1350))
  assert.equal(Number(big[1]), Math.round(1070 * 0.75 * 2))
  const under = S.skyRadial(S.skyLook({ ...sky, radialSun: false, sunX: 0 }), -4200, -200, 870, 1350)
  assert.ok(under.startsWith(`radial-gradient(${Math.round(1070 * (14 + (0.7 - 14) * Math.pow(0.96, 0.6)))}px 1070px at 1350px ${870 + 4200}px, #ffeedd 0.00%, #112233 100.00%`), under)
})

test('clouds: cumulus heaps of puffs, more of them with Gomos and Desfiado; old clouds stay soft', () => {
  const old = CL.normalizeClouds({ amount: 40 })
  assert.deepEqual([old.kind, old.puffs, old.detail, old.shadeTintAmount], ['soft', 50, 40, 0])
  assert.equal(CL.normalizeClouds({ kind: 'fog', size: 900 }).kind, 'soft')
  assert.equal(CL.normalizeClouds({ size: 900 }).size, CL.CLOUD_SCALE.max)
  const soft = CD.softClouds(6000, 11, 1, 0.5, 0.5)
  assert.ok(soft.length > 3 && soft.every(c => c.puffs.length === 0 && c.lobes[c.lobes.length - 1].shade))
  // a big soft cloud's box reaches its highest and lowest lobe (it was a fixed 100 units: cut flat on top)
  for (const size of [1, 3, 6]) for (const c of CD.softClouds(6000, 11, size, 0.5, 0.5)) {
    assert.ok(c.lobes.every(l => l.ry - l.dy <= c.top && l.ry + l.dy <= c.bottom), `soft cloud at size ${size} inside its box`)
  }
  const few = CD.cumulusClouds(6000, 11, 1, 0.5, 0.5, 0, 0), many = CD.cumulusClouds(6000, 11, 1, 0.5, 0.5, 1, 1)
  assert.ok(few.length > 3 && few.every(c => c.puffs.length === 5))
  assert.ok(many.every(c => c.puffs.length >= 14 * 4))
  for (const c of many) {
    const reach = CD.cloudReach(c)
    assert.ok(reach.l < 0 && reach.r > 0 && c.top > 0 && c.bottom > 0)
    assert.ok(c.puffs.every(p => p.r - p.dy <= c.top), 'every puff is inside the cloud\'s box')
  }
  // Gouache sponged clouds
  assert.equal(CL.normalizeClouds({ kind: 'gouache' }).kind, 'gouache')
  const gClouds = CD.gouacheClouds(6000, 11, 1, 0.5, 0.5, 0.6, 0.7)
  assert.ok(gClouds.length > 3 && gClouds.every(c => Array.isArray(c.dabs) && c.dabs.length > 30))
  for (const c of gClouds) {
    const reach = CD.cloudReach(c)
    assert.ok(reach.l < 0 && reach.r > 0 && c.top > 0 && c.bottom > 0)
  }
})

const BD = loadTs('lib/pigchicken/backdrop-layers.ts')
// live-camera's depthOffset, with the camera at (camX, camY) and its resting height restY
const offset = (camX, camY, restY) => (d, pinned) => ({ x: camX * d, y: -(camY - (pinned ? 0 : restY)) * d })

test('the backdrop layers listed for pinning follow what the Pátio shows, farthest first', () => {
  const m = { ...MT.MOUNTAINS_DEFAULT, show: true, ranges: 3 }
  const all = BD.backdropLayers({ mountains: m, clouds: true, forest: true })
  assert.deepEqual(all.map(l => l.id), ['sun', 'clouds', 'range0', 'range1', 'range2', 'forestFar', 'forestNear'])
  assert.deepEqual(all.map(l => l.depth), [...all.map(l => l.depth)].sort((a, b) => b - a))
  const bare = BD.backdropLayers({ mountains: { ...m, show: false }, clouds: false, forest: false })
  assert.deepEqual(bare.map(l => l.id), ['sun'])
})

test('pinning a tower to a range keeps it in place sideways, puts its foot on the crest and slides like the layer', () => {
  const m = MT.MOUNTAINS_DEFAULT, worldW = 3 * world.SCENE_W
  const tower = L.normalizeElement({ ...L.createElement('tower', 900, 300), params: { power: P.defaultPower('tower') } })
  const cam = offset(400, 120, 60)
  const pinned = BD.moveToDepth(tower, { depth: 0, backdrop: 'range0' }, cam, { worldW, mountains: m })
  assert.equal(pinned.backdrop, 'range0')
  assert.equal(pinned.depth, BD.MOUNTAIN_RANGES[0].p)
  // same place on the screen sideways: x + camX × depth stays
  assert.ok(Math.abs(pinned.x + 400 * pinned.depth - tower.x) < 1e-6)
  // its foot on the range's crest below its centre (layer units start BACKDROP_PAD_L before the world)
  const crest = BD.rangeRidge(worldW, 0, m).crest
  assert.ok(Math.abs(pinned.y + pinned.h - BD.crestY(crest, pinned.x + pinned.w / 2 + BD.BACKDROP_PAD_L)) < 1e-6)
  // saved and loaded, it keeps the layer and its depth
  const again = L.normalizeElement(JSON.parse(JSON.stringify(pinned)))
  assert.equal(again.backdrop, 'range0')
  assert.equal(again.depth, BD.MOUNTAIN_RANGES[0].p)
  assert.equal(again.solid, false)
  // letting go keeps the depth and the place on the screen
  const free = BD.moveToDepth(pinned, { depth: pinned.depth }, cam)
  assert.equal(free.backdrop, undefined)
  assert.equal(free.depth, pinned.depth)
  assert.ok(Math.abs(free.y + 60 * pinned.depth - pinned.y) < 1e-6)
  // a backdrop id that does not exist is dropped
  assert.equal(L.normalizeElement({ ...pinned, backdrop: 'lua' }).backdrop, undefined)
})

test('a wire to a pinned tower slides its end from the camera at 0, like the layer', () => {
  const near = L.normalizeElement({ ...L.createElement('tower', 200, 300), params: { power: P.defaultPower('tower') } })
  const far = L.normalizeElement({ ...L.createElement('tower', 1200, 300), backdrop: 'range1', params: { power: P.defaultPower('tower') } })
  const [s] = P.powerSpans([near, far])
  assert.equal(s.b.pin, true)
  assert.equal(P.fixedDepth([s]), false)
  const d = BD.MOUNTAIN_RANGES[1].p
  // camera 100 above its resting height of 50: the pinned end rises (100 + 50) × depth, the near one stays
  const c = P.spanCurve(s, 0, 100, 50)
  assert.ok(Math.abs(c.b.y - (s.b.y - 150 * d)) < 1e-6)
  assert.equal(c.a.y, s.a.y)
})

test('a range as tall as the settings allow stays inside its layer: only the Pátio frame cuts it', () => {
  const M = loadTs('lib/pigchicken/mountains.ts')
  const worldW = 1920 * 8
  for (const peak of ['wave', 'sharp', 'geo']) for (const height of [100, M.MOUNTAIN_SCALE.max]) for (const lift of [0, M.MOUNTAIN_LIFT.max]) {
    const m = { ...M.MOUNTAINS_DEFAULT, height, lift, peak, rough: M.MOUNTAIN_SCALE.max }
    BD.MOUNTAIN_RANGES.forEach((_, i) => {
      const rg = BD.rangeRidge(worldW, i, m)
      const top = BD.backdropLayerTop(rg.top - M.MOUNTAIN_OUTLINE_PX)
      assert.ok(top <= 0)
      assert.ok(rg.crest.every(([, y]) => y - M.MOUNTAIN_OUTLINE_PX / 2 > top), `${peak} ${height} ${lift} range ${i}`)
    })
  }
  // the usual ranges keep the layer box at the world's top, as before
  BD.MOUNTAIN_RANGES.forEach((_, i) => assert.equal(BD.backdropLayerTop(BD.rangeRidge(worldW, i, M.MOUNTAINS_DEFAULT).top), 0))
})

const AU = loadTs('lib/pigchicken/aurora.ts')
const AD = loadTs('lib/pigchicken/aurora-draw.ts')

test('aurora: off by default, cleaned and kept with the Pátio', () => {
  assert.equal(AU.AURORA_DEFAULT.amount, 0)
  assert.equal(PS.normalizePatioSettings({ screens: 3 }).aurora, undefined)
  const a = AU.normalizeAurora({ amount: 500, bands: 9, width: 1, lift: -4, color: '#ABCDEF', top: 'red', night: false, shape: 2000 })
  assert.deepEqual([a.amount, a.bands, a.width, a.lift, a.color, a.top, a.night, a.shape], [200, 5, AU.AURORA_SCALE.min, 0, '#abcdef', AU.AURORA_DEFAULT.top, false, AU.AURORA_SHAPES - 1])
  assert.equal(AU.normalizeAurora({}).night, true)
  assert.equal(PS.normalizePatioSettings({ aurora: { amount: 60 } }).aurora.amount, 60)
  assert.equal(PS.patioSettingsDefaultsFile({ aurora: { amount: 60 } }, 3).aurora.amount, 60)
  assert.equal(PS.patioSettingsOver({ aurora: { amount: 60 } }).aurora.amount, 60)
})

test('aurora: Só à noite fades it with the dark of the sky, off shows it at any hour', () => {
  const at = h => S.skyLook({ ...S.SKY_DEFAULT, hour: h, follow: true })
  const on = { ...AU.AURORA_DEFAULT, amount: 100 }
  assert.equal(AU.auroraOpacity(on, at(0).night), 1)
  assert.equal(AU.auroraOpacity(on, at(12).night), 0)
  assert.equal(AU.auroraOpacity({ ...on, night: false }, at(12).night), 1)
  assert.equal(AU.auroraOpacity({ ...on, amount: 0 }, 1), 0)
  assert.equal(AU.auroraOpacity({ ...on, amount: 200 }, 1), 1)
  // the stars still follow their own Intensidade; the night does not
  const dim = S.skyLook({ ...S.SKY_DEFAULT, hour: 0, follow: true, starGlow: 0 })
  assert.equal(dim.stars, 0); assert.equal(dim.night, 1)
  assert.ok(S.classicLook().night > 0)
})

test('aurora: curtains spread over the span, rays stand on the foot line inside their box', () => {
  const p = { ...AU.AURORA_DEFAULT, amount: 100 }
  const span = AD.auroraSpan(9000, 1600, 0.97)
  const cs = AD.auroraCurtains(span, p)
  assert.equal(cs.length, p.bands)
  for (const c of cs) {
    assert.ok(c.x + c.w > span[0] && c.x < span[1])
    const rays = AD.auroraRays(c, p.rays / 100)
    assert.ok(rays.length > c.w / AD.AURORA_RAY_STEP * 0.6)
    for (const r of rays) {
      assert.ok(r.y - r.h >= c.top && r.y <= c.bottom, 'ray inside the box')
      assert.ok(r.a > 0 && r.a <= 1)
    }
  }
  // the same Pátio draws the same curtains; Sortear forma draws others
  assert.deepEqual(AD.auroraCurtains(span, p), cs)
  assert.notDeepEqual(AD.auroraCurtains(span, { ...p, shape: 1 }), cs)
  // Raios 0 is an even veil; higher, the rays differ
  const c = cs[0], spread = list => { const v = list.map(r => r.h); return Math.max(...v) - Math.min(...v) }
  const mid = list => list.slice(Math.floor(list.length * 0.3), Math.floor(list.length * 0.7))
  assert.ok(spread(mid(AD.auroraRays(c, 0))) < spread(mid(AD.auroraRays(c, 1))))
  // Altura no céu lifts the feet
  const low = AD.auroraCurtains(span, { ...p, lift: 0 })[0], high = AD.auroraCurtains(span, { ...p, lift: 100 })[0]
  assert.ok(high.base < low.base)
})

test('forest (Mata): each tree line is cleaned and kept with the Pátio; without it, the usual two', () => {
  const F = loadTs('lib/pigchicken/forest.ts')
  const PS = loadTs('lib/pigchicken/patio-settings.ts')
  assert.equal(F.normalizeForest(undefined), undefined)
  const f = F.normalizeForest({ far: { density: 999, size: 10, pines: 70, tint: '#ABCDEF', tintAmount: 40 }, near: { show: false } })
  // saved before the cloud and umbrella crowns: the round ones are the rest of the pines
  assert.deepEqual(f.far, { show: true, density: 300, size: 30, pines: 70, round: 30, cloud: 0, umbrella: 0, shape: 0, tint: '#abcdef', tintAmount: 40 })
  assert.equal(F.normalizeForest({ far: { cloud: 40, umbrella: 250, round: 10 } }).far.umbrella, 100)
  assert.equal(f.near.show, false); assert.equal(f.near.density, 100)
  assert.deepEqual(PS.normalizePatioSettings({ forest: f }).forest, f)
  assert.equal(PS.normalizePatioSettings({ screens: 3 })?.forest, undefined)
  assert.deepEqual(PS.patioSettingsOver({ forest: f }).forest, f)
  // the usual lines draw as they always did
  assert.deepEqual(F.forestDraw('far', F.FOREST_DEFAULT.far), { size: 64, gap: 46, seed: 31, forms: [45, 55, 0, 0] })
  assert.deepEqual(F.forestDraw('near', F.FOREST_DEFAULT.near), { size: 120, gap: 210, seed: 47, forms: [45, 55, 0, 0] })
})

test('skyline (Prédios): rows are cleaned and kept with the Pátio; without them, no buildings', () => {
  const SK = loadTs('lib/pigchicken/skyline.ts')
  const SD = loadTs('lib/pigchicken/skyline-draw.ts')
  assert.equal(SK.normalizeSkyline(undefined), undefined)
  assert.equal(SK.normalizeSkyline({ rows: [] }), undefined)
  const s = SK.normalizeSkyline({ rows: [{ facade: 'nada', depth: 99, width: 5000, light: '#ABCDEF', model: 'datacenter' }, {}, {}, {}, {}, {}] })
  assert.equal(s.rows.length, SK.SKYLINE_MAX_ROWS)
  assert.equal(s.rows[0].facade, 'janelas'); assert.equal(s.rows[0].depth, 88); assert.equal(s.rows[0].width, 1000)
  assert.equal(s.rows[0].light, '#abcdef'); assert.equal(s.rows[0].model, 'datacenter')
  assert.deepEqual(PS.normalizePatioSettings({ skyline: s }).skyline, s)
  assert.equal(PS.normalizePatioSettings({ screens: 3 })?.skyline, undefined)
  assert.deepEqual(PS.patioSettingsOver({ skyline: s }).skyline, s)
  // each model is a whole row, and a row still matching it says so
  for (const id of Object.keys(SK.SKYLINE_PRESETS)) {
    const row = SK.skylineRowFrom(id)
    assert.deepEqual(SK.normalizeSkyline({ rows: [row] }).rows[0], row)
    assert.equal(SK.skylinePresetOf(row), id)
    assert.equal(SK.skylinePresetOf({ ...row, height: row.height + 5 }), null)
  }
  // the drawing: the same seed, the same buildings; facades by pattern; farther rows stand higher
  const city = SK.skylineRowFrom('cidade')
  const a = SD.skylineShapes(4000, city, 61), b = SD.skylineShapes(4000, city, 61)
  assert.equal(a.body, b.body)
  assert.ok(a.body.length > 0 && a.win.length > 0 && a.top < a.feet)
  assert.equal(SD.skylineShapes(4000, { ...city, lit: 80 }, 61).body, a.body, 'lights never reshape the buildings')
  const flat = SD.skylineShapes(4000, SK.skylineRowFrom('flat'), 61)
  assert.ok(flat.side.length > 0 && flat.stripe.length > 0, 'Skyline flat: side faces and lines')
  assert.equal(SD.skylineShapes(4000, { ...city, side: 0 }, 61).side, '')
  const code = SD.skylineShapes(4000, SK.skylineRowFrom('codigo'), 61)
  assert.ok(code.code.length > 0 && code.dots.length > 0 && code.panel.length > 0 && code.win === '')
  const dc = SD.skylineShapes(8000, SK.skylineRowFrom('datacenter'), 61)
  assert.ok(dc.slot.length > 0 && dc.led.length > 0)
  assert.ok(SD.skylineFeet(0.8) < SD.skylineFeet(0.3))
  // Posição: the gaps between this Pátio's ranges and tree lines, each with the depth in its middle
  const BD = loadTs('lib/pigchicken/backdrop-layers.ts')
  const near = o => BD.backdropLayers({ mountains: { show: true, ranges: o }, clouds: false, forest: true }).filter(l => l.id !== 'sun')
  const slots = SK.skylineSlots(near(3))
  assert.deepEqual(slots.map(s => s.label), ['Atrás das Montanhas 1', 'Entre as Montanhas 1 e 2', 'Entre as Montanhas 2 e 3', 'Entre as Montanhas 3 e a Mata ao longe', 'Entre a Mata ao longe e a Mata perto', 'Na frente da Mata perto'])
  for (const s of slots) assert.equal(SK.skylineSlotOf(slots, s.depth), s)
  assert.equal(SK.skylineSlotOf(slots, 66), null, 'on a range, no gap')
  assert.equal(SK.skylineSlotOf(slots, SK.SKYLINE_PRESETS.datacenter.depth).label, 'Entre as Montanhas 1 e 2')
  // the farthest of six ranges is past the deepest a row goes: no room behind it
  assert.equal(SK.skylineSlots(near(6))[0].label, 'Entre as Montanhas 1 e 2')
  assert.ok(SD.skylineShapes(4000, { ...city, lift: 50 }, 61).feet < a.feet)
})

test('the sky\'s fade into its far colour sits 2400 above the gradient by default and wherever spaceY says', () => {
  const S = require('./helpers/music.cjs').loadTs('lib/pigchicken/sky.ts')
  const look = S.skyLook(undefined)
  const def = S.skyGradient(look, -4200, -200, 870)
  assert.ok(def.includes(`${look.space} ${-2600 + 4200}px`))
  const tall = S.skyGradient(look, -8270, -200, 870, -6670)
  assert.ok(tall.includes(`${look.space} ${-6670 + 8270}px`))
})

test('Torre como plataforma is a tower\'s own option, off by default, kept apart from the line', () => {
  assert.equal(P.normalizePower('tower', {}).climb, undefined)
  assert.equal(P.normalizePower('tower', { climb: true }).climb, true)
  assert.equal(P.normalizePower('tower', { climb: 1 }).climb, undefined)
  assert.equal(P.normalizePower('pole', { climb: true }).climb, undefined)
  const tower = (id, x) => ({ id, kind: 'tower', x, y: 0, w: 380, h: 920, params: { power: P.normalizePower('tower', {}) } })
  const a = tower('a', 0), b = tower('b', 900)
  const out = P.spreadPower([a, b], a, { ...a, params: { power: { ...a.params.power, climb: true } } })
  assert.deepEqual(out.map(e => !!e.params.power.climb), [true, false])
})

test('a tower\'s bars and arms are walkable lines joined to its climbable legs, inside its box', () => {
  const T = loadTs('lib/pigchicken/power-towers.ts')
  for (const id of P.TOWER_MODELS) {
    const { w, h } = P.POWER_MODELS[id], c = T.towerColliders(id, w, h), lattice = T.TOWER_LATTICES[id]
    const bars = T.towerBars(lattice)
    // (the iron tower has three decks, not a ladder of bars)
    assert.ok(bars.length >= (lattice.bars ? 3 : 12), id)
    for (const [x, y] of [...c.rungs, ...c.legs].flat()) assert.ok(x >= 0 && x <= w && y >= 0 && y <= h, id)
    // every bar goes from one leg to the other, level
    c.rungs.slice(0, bars.length).forEach(([l, r]) => {
      assert.equal(l[1], r[1])
      assert.ok(Math.abs(l[0] + r[0] - w) < 1e-6 && l[0] < r[0])
    })
    // two edges on each side of each arm, out to its tip; a pointed top is climbed, a low one is walked over
    const pointed = id === 'gato' || id === 'ferro'
    assert.equal(c.rungs.length, bars.length + lattice.arms.length * 4 + (pointed ? 0 : 1))
    assert.equal(c.legs.length, pointed ? 3 : 2)
    // the legs climb from the base to the top bar without a break, always steep enough to be walls
    c.legs.forEach(leg => leg.slice(1).forEach(([x, y], i) => assert.ok(Math.abs(y - leg[i][1]) > Math.abs(x - leg[i][0]), id)))
    assert.equal(c.legs[0][0][1], h)
    assert.deepEqual(c.legs[0].at(-1), c.rungs[bars.length - 1][0])
    // resized, they stretch with the box
    assert.equal(T.towerColliders(id, w * 2, h).rungs[0][1][0], c.rungs[0][1][0] * 2)
  }
})
