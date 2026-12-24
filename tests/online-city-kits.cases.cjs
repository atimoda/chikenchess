// The official kits saved from Creative in the database (lib/music/city-kit-store.ts) over the repository's ones
/* global process */
const { test, after } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs, memoryStorage } = require('./helpers/music.cjs')
const store = loadTs('lib/music/city-kit-store.ts')
const { cityKitStorageKey, defaultCityKit, loadCityKit, prepareOfficialCityKit } = loadTs('lib/music/city-kits.ts')

const previous = { window: globalThis.window, fetch: globalThis.fetch, url: process.env.NEXT_PUBLIC_SUPABASE_URL, key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY }
const memory = new Map([['chickenchess:music:midi-v5', '1']])
const server = new Map(), asked = []
let down = false
globalThis.window = { localStorage: memoryStorage(memory) }
process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://kits.test'
process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'test'
globalThis.fetch = async (url, init) => {
  if (down) throw new Error('offline')
  const { p_known } = JSON.parse(init.body)
  asked.push(p_known)
  const rows = Object.fromEntries(Object.entries(p_known).flatMap(([id, revision]) => {
    const row = server.get(id)
    return row ? [[id, row.revision === revision ? { revision } : row]] : []
  }))
  return { ok: true, json: async () => JSON.parse(JSON.stringify(rows)) }
}
after(() => {
  globalThis.window = previous.window; globalThis.fetch = previous.fetch
  for (const [name, value] of [['NEXT_PUBLIC_SUPABASE_URL', previous.url], ['NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', previous.key]])
    if (value === undefined) delete process.env[name]; else process.env[name] = value
})
const saved = (cityId, name, revision) => ({ revision, kit: prepareOfficialCityKit({ ...defaultCityKit('paris'), name }, cityId, `official:${cityId}:${revision}`) })

test('a city never saved, or an unreachable server, plays the repository kit', async () => {
  const bundled = defaultCityKit('berlin').name
  down = true
  await store.ensureCityKits(['berlin'])
  assert.equal(store.cityKitChecked('berlin'), false)
  down = false
  await store.ensureCityKits(['berlin', null, 'berlin'])
  assert.equal(store.cityKitChecked('berlin'), true)
  assert.equal(defaultCityKit('berlin').name, bundled)
})

test('the kit saved in the database replaces the repository one, downloaded once per revision', async () => {
  server.set('vienna', saved('vienna', 'Saved one', 1))
  await store.ensureCityKits(['vienna'])
  assert.equal(defaultCityKit('vienna').name, 'Saved one')
  assert.equal(defaultCityKit('vienna').cityId, 'vienna')
  const before = asked.length
  await store.ensureCityKits(['vienna'])
  assert.equal(asked.length, before, 'checked less than a minute ago')
  await store.ensureCityKits(['vienna'], true)
  assert.deepEqual(asked.at(-1), { vienna: 1 })
  server.set('vienna', saved('vienna', 'Saved two', 2))
  await store.ensureCityKits(['vienna'], true)
  assert.equal(defaultCityKit('vienna').name, 'Saved two')
})

test('a kit this version of the game cannot read falls back to the repository one', () => {
  const bundled = defaultCityKit('chicago').name
  store.adoptCityKit('chicago', { revision: 1, kit: { version: 99 } })
  assert.equal(defaultCityKit('chicago').name, bundled)
  assert.equal(defaultCityKit('chicago').name, bundled)
})

test('a kit linked in this browser survives while the server did not answer', async () => {
  const own = { ...saved('tokyo', 'My own', 3).kit }
  memory.set(cityKitStorageKey('tokyo'), JSON.stringify(own))
  loadCityKit('tokyo')
  assert.equal(JSON.parse(memory.get(cityKitStorageKey('tokyo'))).name, 'My own')
  server.set('tokyo', saved('tokyo', 'Official', 3))
  await store.ensureCityKits(['tokyo'])
  assert.equal(loadCityKit('tokyo').name, 'My own')
})

test('the match Functions prefer the saved kit context', () => {
  globalThis.__MATCH_TONALITIES__ = { default: { root: 'C', scale: 'Maior' }, paris: { root: 'A', scale: 'Menor' } }
  const { matchContextTonality } = loadTs('lib/online/match-command.ts')
  assert.deepEqual(matchContextTonality('paris', { root: 'D', scale: 'Dórico', sections: ['A'] }), { root: 'D', scale: 'Dórico' })
  assert.deepEqual(matchContextTonality('paris', null), { root: 'A', scale: 'Menor' })
  delete globalThis.__MATCH_TONALITIES__
})
