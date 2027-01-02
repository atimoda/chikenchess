/* global window */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')

// the library's storage without a browser: a tiny localStorage and events
const store = new Map()
const listeners = new Map()
global.window = {
  localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
  dispatchEvent: e => { (listeners.get(e.type) ?? []).forEach(fn => fn(e)); return true },
  addEventListener: (t, fn) => listeners.set(t, [...(listeners.get(t) ?? []), fn]),
  removeEventListener: (t, fn) => listeners.set(t, (listeners.get(t) ?? []).filter(f => f !== fn)),
}

const lib = loadTs('lib/pigchicken/song-library.ts')
const cover = loadTs('lib/pigchicken/song-cover.ts')
const stageLib = loadTs('lib/pigchicken/note-stage.ts')
const temple = loadTs('lib/pigchicken/temple.ts')
const music = loadTs('lib/pigchicken/music.ts')

test('a song saved comes back the same; one without aliens or an id is dropped, numbers are clamped', () => {
  const s = lib.BUILTIN_SONGS[0]
  const back = lib.normalizeSong(JSON.parse(JSON.stringify({ ...s, builtin: false })))
  assert.deepEqual(back.aliens, s.aliens)
  assert.deepEqual(back.music.zone, s.music.zone)
  assert.deepEqual(back.fan.content, s.fan.content)
  assert.equal(back.fan.centerY, s.fan.centerY)
  assert.deepEqual(back.cover, lib.DEFAULT_COVER)
  assert.equal(lib.normalizeSong({ id: 'x', aliens: [] }), null)
  assert.equal(lib.normalizeSong({ aliens: s.aliens }), null)
  const odd = lib.normalizeSong({ id: 'odd', music: { zone: { bpm: 9999, id: 'mine' } }, aliens: [{ species: 'nope', move: 'fly', angle: 450, notes: [{ beat: 1, midi: 300 }, { beat: 'x' }] }], cover: { style: 'grade', bg: 'red' } })
  assert.equal(odd.music.zone.bpm, 200); assert.equal(odd.music.zone.id, 'templo-mine', 'the temple plays it')
  assert.equal(odd.aliens[0].species, 'jelly'); assert.equal(odd.aliens[0].move, undefined); assert.equal(odd.aliens[0].angle, 90)
  assert.deepEqual(odd.aliens[0].notes, [{ beat: 1, midi: 127 }])
  assert.equal(odd.cover.style, 'grade'); assert.equal(odd.cover.bg, lib.DEFAULT_COVER.bg)
})

test('the library: the code\'s songs, then the ones saved here; the campaign is picked by default; records kept', () => {
  store.clear()
  let l = lib.loadLibrary()
  assert.equal(l.picked, lib.CAMPAIGN_ID)
  const code = ['teste', 'exemplo-disco', 'exemplo-samba', 'exemplo-rock', 'exemplo-jazz', 'exemplo-baiao'], n = code.length
  assert.deepEqual(l.songs.map(s => s.id), code)
  let seen = 0
  const off = lib.subscribeLibrary(() => seen++)
  const copy = lib.saveSongAs(l, l.songs[0], 'Minha Música')
  assert.equal(copy.id, 'minha-musica'); assert.equal(copy.builtin, false); assert.equal(copy.music.zone.id, 'templo-minha-musica')
  l = lib.loadLibrary()
  assert.equal(l.picked, 'minha-musica', 'the copy is picked')
  assert.equal(l.songs.length, n + 1)
  assert.ok(seen > 0, 'the panel and the game hear it')
  assert.equal(lib.saveSongAs(l, copy, 'Minha Música').id, 'minha-musica-2', 'ids stay unique')
  l = lib.loadLibrary()
  assert.equal(lib.recordScore('minha-musica', 1000, 0.8), true)
  assert.equal(lib.recordScore('minha-musica', 900, 0.9), false, 'only a better score')
  assert.deepEqual(lib.loadLibrary().records['minha-musica'], { score: 1000, accuracy: 0.8 })
  lib.deleteSong(l, 'teste')
  assert.equal(lib.loadLibrary().songs.length, n + 2, "the code's can't be deleted")
  lib.pickSong('minha-musica-2'); l = lib.loadLibrary()
  lib.deleteSong(l, 'minha-musica-2')
  l = lib.loadLibrary()
  assert.equal(l.songs.length, n + 1); assert.equal(l.picked, lib.CAMPAIGN_ID, 'deleting the one picked picks the campaign')
  off()
})

test('the numbers the jukebox shows', () => {
  const s = lib.BUILTIN_SONGS[0]
  assert.equal(lib.keyName(62), 'Ré'); assert.equal(lib.keyName(57), 'Lá')
  assert.equal(lib.clock(75), '1:15')
  assert.ok(Math.abs(lib.songSeconds(s) - lib.songBeats(s) * 60 / 96) < 1e-9)
  assert.equal(lib.songId('Ação Rápida!', []), 'acao-rapida')
  assert.equal(lib.songId('campanha', []), 'campanha-2', 'never the campaign')
})

test('the cover is drawn from the sequence: a dot per note, inside the record (Sulco) or the grid (Grade)', () => {
  const s = lib.BUILTIN_SONGS[0]
  const n = stageLib.noteCount(s)
  const sulco = cover.coverArt(s, 'sulco', 'grau')
  assert.equal(sulco.dots.length, n); assert.equal(sulco.paths.length, s.aliens.length)
  for (const d of sulco.dots) {
    const r = Math.hypot(d.x - 0.5, d.y - 0.5)
    assert.ok(r >= cover.SULCO_IN - 1e-9 && r <= cover.SULCO_OUT + 1e-9, `on the record (${r})`)
    assert.ok(music.DEGREE_COLORS.includes(d.color))
  }
  const grade = cover.coverArt(s, 'grade', 'mono')
  assert.ok(grade.dots.every(d => d.x >= 0.08 && d.x <= 0.92 && d.y >= 0.08 && d.y <= 0.92 && d.color === '#f4f1e8'))
  assert.equal(grade.rows, Math.ceil((stageLib.songEnd(s) + 1) / 16))
  // a long rest is an empty ring; a variation with a second note draws both
  const rest = { ...s, aliens: [{ species: 'jelly', move: 'still', notes: [{ beat: 0, midi: 62 }] }, { species: 'twin', variant: 'twin-tercas', move: 'still', notes: [{ beat: 20, midi: 62 }] }] }
  const art = cover.coverArt(rest, 'sulco', 'zona')
  assert.equal(art.rings.length, 1)
  assert.equal(art.dots.length, 3)
  assert.ok(art.dots.every(d => d.color === s.music.zone.color))
})

test('each sequencer keeps its own pick (else the one picked last); the Gongo do Templo asks for it, or the campaign plays', () => {
  store.clear()
  let l = lib.loadLibrary()
  lib.saveSongAs(l, l.songs[0], 'Outra')
  lib.openJukebox('vitrola:v1')
  lib.pickSong('teste')
  l = lib.loadLibrary()
  assert.equal(lib.pickOf(l, 'vitrola:v1'), 'teste', 'its own pick')
  assert.equal(lib.pickOf(l, 'jukebox:j1'), 'teste', 'one never picked from plays the one picked last')
  lib.pickSong('outra', 'jukebox:j1'); l = lib.loadLibrary()
  assert.equal(lib.pickOf(l, 'jukebox:j1'), 'outra')
  assert.equal(lib.pickOf(l, 'vitrola:v1'), 'teste', 'the other keeps its own')
  assert.equal(lib.mergeLibrary([], 'teste', {}, { 'jukebox:x': 'nope' }).picks['jukebox:x'], undefined, 'a pick of a song gone is dropped')
  // the panel asks the game with the sequencer it was opened for
  let play = null
  const off = lib.onPlaySong((id, device) => { play = { id, device } })
  lib.playSongNow('outra')
  assert.deepEqual(play, { id: 'outra', device: 'vitrola:v1' })
  off()
  lib.openJukebox(null)
  // the temple: with a song picked, the gong's strikes call it instead of starting the campaign
  const t = temple.createTemple(7), conductor = music.createConductor(), targets = []
  let asked = 0
  const io = over => ({ targets, music: conductor, sceneL: 1920, groundY: 930, inside: true, body: { x: 2200, y: 930, scale: 1 }, boxes: [], gongHit: false, firePressed: false, beats: [], fx: { burst() {}, text() {} }, hurt() {}, sound() {}, ...over })
  for (let i = 0; i < temple.GONG_FIRST; i++) t.step(1 / 60, io({ gongHit: true, song: () => asked++ }))
  assert.equal(asked, 1); assert.equal(t.state.phase, 'idle'); assert.equal(t.state.gongHits, 0)
  // Tocar with the campaign picked starts it at once
  t.step(1 / 60, io({ start: true }))
  assert.equal(t.state.phase, 'intro')
})

// ---------- the examples (Exemplo): a style in the background, a band of aliens ----------
const ex = loadTs('lib/pigchicken/example-songs.ts')
const fanLib = loadTs('lib/pigchicken/fan.ts')
const cat = loadTs('lib/pigchicken/alien-catalog.ts')
const tm = loadTs('lib/pigchicken/temple-music.ts')

test('the examples: each on its own style, the band taking turns, every note in a lane of the fan', () => {
  assert.deepEqual(ex.EXAMPLE_SONGS.map(s => lib.songStyleOf(s)), ['disco', 'samba', 'rock', 'jazz', 'baiao'])
  for (const s of ex.EXAMPLE_SONGS) {
    const lanes = fanLib.fanNotes(s.fan)
    const notes = s.aliens.flatMap(a => a.notes).sort((a, b) => a.beat - b.beat)
    for (let i = 1; i < notes.length; i++) assert.ok(notes[i].beat - notes[i - 1].beat >= 0.5, `${s.id}: half a beat between notes (beat ${notes[i].beat})`)
    for (const n of notes) assert.ok(lanes.includes(n.midi), `${s.id}: ${n.midi} is a lane`)
    const kinds = new Set(s.aliens.map(a => a.variant))
    assert.ok(kinds.size >= 4, `${s.id}: several instruments`)
    for (const a of s.aliens) {
      assert.ok(cat.BUILTIN_BY_ID[a.variant], `${s.id}: ${a.variant} is in the code's catalogue`)
      assert.ok(a.notes.length <= 8)
      assert.equal(a.move === 'pass', a.notes.length < ex.PASS_BELOW, 'the short phrases fly past')
    }
    const secs = lib.songSeconds(s)
    assert.ok(secs >= 85 && secs <= 125, `${s.id}: ${secs}s`)
    // saved and loaded, it keeps its background
    const back = lib.normalizeSong({ ...s, cover: lib.DEFAULT_COVER })
    assert.deepEqual(back.music.zone.ambience, s.music.zone.ambience)
    assert.equal(tm.playsTempleMusic(back.music.zone), false)
  }
})

test('a song\'s background: the Templo, or a style (its beat, bass, chords and feel; the notes keep their lanes)', () => {
  const t = lib.BUILTIN_SONGS[0]
  assert.equal(lib.songStyleOf(t), ''); assert.equal(tm.playsTempleMusic(t.music.zone), true)
  const r = lib.withSongStyle(t, 'reggae')
  assert.equal(lib.songStyleOf(r), 'reggae'); assert.equal(tm.playsTempleMusic(r.music.zone), false)
  assert.equal(r.music.zone.root, t.music.zone.root); assert.equal(r.music.zone.bpm, t.music.zone.bpm); assert.deepEqual(r.aliens, t.aliens)
  assert.deepEqual(r.music.zone.progression, [0, 3, 4, 3])
  assert.equal(lib.songStyleOf(lib.withSongStyle(r, '')), '')
  assert.equal(lib.normalizeSong({ ...t, music: { ...t.music, zone: { ...t.music.zone, ambience: { beat: 'none', bass: 'none' } } } }).music.zone.ambience, undefined, 'a silent background is the Templo')
  assert.equal(lib.songStyleOf(lib.normalizeSong({ ...t, music: { ...t.music, zone: { ...t.music.zone, ambience: { beat: 'rock', bass: 'pad' } } } })), 'propria')
})


test('Baião brings the hook back, leaves a silent bar before the violin and resolves to A', () => {
  const s = lib.BUILTIN_SONGS.find(s => s.id === 'exemplo-baiao')
  const notes = s.aliens.flatMap(a => a.notes.map(n => ({ ...n, v: a.variant }))).sort((a, b) => a.beat - b.beat)
  const phrase = bar => notes.filter(n => n.beat >= 4 * bar && n.beat < 4 * bar + 14).map(n => [n.beat - 4 * bar, n.midi])
  assert.deepEqual(phrase(4), phrase(20))
  assert.deepEqual(phrase(4), phrase(36))
  assert.equal(notes.some(n => stageLib.silentAt(s, n.beat)), false)
  assert.equal(stageLib.silentAt(s, 125), true)
  assert.equal(notes.find(n => n.beat >= 128).v, 'lantern-violino')
  assert.equal(notes.at(-1).midi, s.music.zone.root + 12)
  assert.deepEqual(lib.normalizeSong(s).pauses, s.pauses)
})

test('a sequencer keeps its own margins in this Pátio, clipped to the world, and resets to the map', () => {
  const area = loadTs('lib/pigchicken/stage-area.ts')
  const k = area.areaKey('A', 'jukebox:3'), world = area.areaWorld(5760, -3000)
  const reach = { left: 500, top: 800, right: 700, bottom: 200 }
  area.saveArea(k, { reach, scale: 100 })
  assert.deepEqual(JSON.parse(store.get(k)), { reach, scale: 100 })
  assert.equal(area.loadArea(area.areaKey('B', 'jukebox:3')).reach, null)
  assert.equal(area.loadArea(area.areaKey('A', 'vitrola:3')).reach, null)
  const b = area.customBounds(world, 200, 840, area.loadArea(k).reach)
  assert.deepEqual(b, { left: 0, top: 40, right: 900, bottom: 930 })
  assert.ok(area.areaContains(b, 0, 40))
  assert.ok(!area.areaContains(b, 901, 800))
  area.saveArea(k, area.MAP_AREA)
  assert.equal(store.has(k), false)
  assert.equal(area.loadArea(k).reach, null)
  store.set('bad-area', '{"left":-1}')
  assert.equal(area.loadArea('bad-area').reach, null)
})

test('the map preview cuts out only winning music zones and shows the fallback scene', () => {
  const area = loadTs('lib/pigchicken/stage-area.ts')
  const box = (id, priority, music = true) => ({ id, zone: { music, priority }, x: 300, y: 400, w: 300, h: 260 })
  const map = [box('older', 2), box('base', 2), box('quiet', 4, false), box('low', 1), { ...box('block', 2), hex: true }, box('high', 3)]
  const world = area.areaWorld(5760, -3000)
  const active = area.mapStageArea(map, 'base', world)
  assert.deepEqual(active.holes.map(z => z.id), ['block', 'high'])
  assert.equal(active.holes[0].hex, true)
  const scene = area.mapStageArea(map, 'cena1', world)
  assert.deepEqual(scene.bounds, { left: 1920, right: 3840, top: -3000, bottom: 930 })
  assert.deepEqual(scene.holes, [])
})

test('zone size scales from the original, restores the exact map and has no distance check at maximum', () => {
  const a = loadTs('lib/pigchicken/stage-area.ts')
  const world = a.areaWorld(5760, -3000), map = a.mapStageArea([], 'cena1', world)
  const scale = (scale, reach = null) => a.stageBounds(map, world, 2400, 730, { scale, reach })
  assert.equal(scale(100), undefined)
  assert.deepEqual(scale(50), { left: 2160, right: 3120, top: -1135, bottom: 830 })
  const reach = { left: 300, right: 200, top: 100, bottom: 200 }
  assert.deepEqual(scale(200, reach), { left: 1800, right: 2800, top: 530, bottom: 930 })
  assert.deepEqual(scale(100, reach), { left: 2100, right: 2600, top: 630, bottom: 930 })
  store.set('legacy', JSON.stringify(reach))
  assert.deepEqual(a.loadArea('legacy'), { reach, scale: 100 })
  a.saveArea('scaled', { scale: a.MAX_SCALE, reach })
  store.set('reopened', store.get('scaled'))
  const b = a.stageBounds(map, world, 2400, 730, a.loadArea('reopened'))
  assert.equal(b, 'infinite')
  assert.ok(a.areaContains(b, -100, -9000))
  assert.ok(a.areaContains(b, 90000, 90000))
  assert.ok(!a.areaContains(scale(a.MAX_SCALE - 10), 90000, 90000))
})

test('Listen follows the chart of every library song, with groove, percussion and silent breaks', () => {
  const { previewParts } = loadTs('lib/pigchicken/song-preview.ts')
  const { BUILTIN_VARIANTS: catalog } = loadTs('lib/pigchicken/alien-catalog.ts')
  for (const song of lib.BUILTIN_SONGS) {
    const [p] = previewParts(song, catalog)
    assert.ok(p.hits.length >= stageLib.noteCount(song), song.id)
    assert.ok(p.hits.every((h, i) => Number.isFinite(h.time) && (!i || h.time >= p.hits[i - 1].time)))
    assert.equal(p.music, song.music)
  }
  const song = lib.BUILTIN_SONGS.find(s => s.id === 'exemplo-baiao')
  const [{ hits }] = previewParts(song, catalog)
  assert.equal(hits.length, 196)
  assert.equal(hits.at(-1).beat, 192)
  assert.ok(hits.some(h => h.drum === 'clap'))
  assert.ok(hits.some(h => h.voice === 'violin'))
  assert.ok(hits.some(h => Math.abs(h.time - h.beat * 60 / 118) > 0.001))
  assert.ok(!hits.some(h => h.beat >= 124 && h.beat < 128))
  const campaign = previewParts(null, catalog)
  assert.equal(campaign.length, temple.STAGES.length)
  assert.ok(campaign.every(p => p.hits.length === 16))
})

test('preview includes custom harmonies and the last echo, preserving off-grid MIDI timing', () => {
  const { previewParts } = loadTs('lib/pigchicken/song-preview.ts')
  const { BUILTIN_VARIANTS: catalog } = loadTs('lib/pigchicken/alien-catalog.ts')
  const song = { ...stageLib.TEST_SONG, aliens: [
    { species: 'twin', variant: 'twin-tercas', notes: [{ beat: 0.1, midi: 62 }] },
    { species: 'mini', variant: 'mini-chocalho', notes: [{ beat: 1, midi: 64 }, { beat: 5, midi: 65 }] },
  ], pauses: [{ beat: 1, bars: 1, silent: true }] }
  const [{ hits, beats }] = previewParts(song, catalog)
  assert.deepEqual(hits.map(h => h.beat), [0.1, 0.1, 5, 5.25])
  assert.notEqual(hits[0].midi, hits[1].midi)
  assert.equal(hits[0].time, 0.1 * 60 / song.music.zone.bpm)
  assert.equal(hits.at(-1).drum, 'shaker')
  assert.equal(beats, 5.25)
})

test('the preview clock plays all Baião hits once and releases the timer on completion, replacement or stop', t => {
  const preview = loadTs('lib/pigchicken/song-preview.ts')
  const synth = loadTs('lib/pigchicken/synth.ts')
  const { BUILTIN_VARIANTS: catalog } = loadTs('lib/pigchicken/alien-catalog.ts')
  const song = lib.BUILTIN_SONGS.find(s => s.id === 'exemplo-baiao')
  const clock = { currentTime: 0 }, sounds = [], end = [], backing = []
  let tick, stopped = 0
  global.document = { addEventListener() {}, removeEventListener() {} }
  window.setInterval = fn => { tick = fn; return 123 }
  window.clearInterval = id => { assert.equal(id, 123); tick = null }
  t.after(() => { delete window.setInterval; delete window.clearInterval; delete global.document })
  t.mock.method(synth, 'createPreviewOutput', () => ({ clock, schedule: fn => fn(), stop: () => stopped++ }))
  t.mock.method(synth, 'createDrone', () => ({ set() {} }))
  t.mock.method(synth, 'playNote', (voice, midi, { at }) => sounds.push([voice, clock.currentTime + at]))
  t.mock.method(synth, 'playDrum', (drum, at) => sounds.push([drum, clock.currentTime + at]))
  t.mock.method(loadTs('lib/pigchicken/zone-playback.ts'), 'ambience', (_, step, bar) => backing.push(bar * 4 + step / 4))
  preview.startPreview(song, catalog, () => end.push(1))
  for (let i = 1; i < 4500 && tick; i++) { clock.currentTime = i / 40; tick() }
  assert.equal(tick, null)
  assert.deepEqual(end, [1])
  assert.equal(sounds.length, 196)
  assert.ok(Math.abs(sounds.at(-1)[1] - 0.09 - 192 * 60 / 118) < 0.0001)
  assert.ok(backing.includes(128) && !backing.some(beat => beat >= 124 && beat < 128))
  preview.startPreview(song, catalog, () => end.push(2))
  preview.startPreview(null, catalog, () => end.push(3))
  assert.equal(preview.previewActive(), true)
  assert.deepEqual(end, [1, 2])
  preview.stopPreview()
  preview.stopPreview()
  assert.equal(preview.previewActive(), false)
  assert.equal(tick, null)
  assert.deepEqual(end, [1, 2, 3])
  assert.equal(stopped, 3)
})
