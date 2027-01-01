/** The campaign's Pátios get "year city - game" (202612290002_campaign_patio_titles.sql): only the title, only where it
 * is still the old one. On PostgreSQL through PGlite (ONLINE_TEST_MODULES: docs/ONLINE_SETUP.md). */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { PGlite } = require(require.resolve('@electric-sql/pglite', { paths: [process.env.ONLINE_TEST_MODULES || process.cwd()] }))
const { loadTs } = require('../../tests/helpers/music.cjs')
const { EXAMPLE_PATIOS } = loadTs('lib/pigchicken/example-seed.ts')
const { CAMPAIGN_PLAYGROUNDS } = loadTs('lib/campaign-playgrounds.ts')
const sql = fs.readFileSync(path.join(__dirname, '../migrations/202612290002_campaign_patio_titles.sql'), 'utf8')
const OLD = { 'paris-1913': 'Duelo em Paris', 'dortmund-1966': 'Noite na Ópera', dusseldorf: 'A linha', 'rio-1960': 'Violão na calçada' }

test('the titles become the code\'s, and nothing else changes', async () => {
  const db = new PGlite()
  await db.exec(`create schema online_private; create table online_private.patio_lobbies(id uuid primary key, name text, layout jsonb not null, revision int not null default 1, updated_at timestamptz default now())`)
  const add = (id, name) => db.query('insert into online_private.patio_lobbies(id,name,layout) values($1,$2,$3)', [id, name, '{"mine":1}'])
  for (const [city, name] of Object.entries(OLD)) await add(CAMPAIGN_PLAYGROUNDS[city], name)
  const other = '00000000-0000-4000-8000-000000000001'
  await add(other, 'A linha')   // a player's Pátio with the same name
  await db.exec(sql); await db.exec(sql)
  const rows = Object.fromEntries((await db.query('select * from online_private.patio_lobbies')).rows.map(r => [r.id, r]))
  for (const city of Object.keys(OLD)) {
    const id = CAMPAIGN_PLAYGROUNDS[city]
    assert.equal(rows[id].name, EXAMPLE_PATIOS.find(p => p.id === id).name)
  }
  assert.equal(rows[other].name, 'A linha')
  for (const r of Object.values(rows)) { assert.equal(r.revision, 1); assert.deepEqual(r.layout, { mine: 1 }) }
  await db.query('update online_private.patio_lobbies set name=$1 where id=$2', ['Do admin', CAMPAIGN_PLAYGROUNDS.dusseldorf])
  await db.exec(sql)
  assert.equal((await db.query('select name from online_private.patio_lobbies where id=$1', [CAMPAIGN_PLAYGROUNDS.dusseldorf])).rows[0].name, 'Do admin')
  await db.close()
})

test('the two games made anew rename their Pátios (202701010002_campaign_patio_names.sql)', async () => {
  const again = fs.readFileSync(path.join(__dirname, '../migrations/202701010002_campaign_patio_names.sql'), 'utf8'), db = new PGlite()
  await db.exec(`create schema online_private; create table online_private.patio_lobbies(id uuid primary key, name text, updated_at timestamptz default now())`)
  const [cph, kal] = [CAMPAIGN_PLAYGROUNDS['copenhagen-1869'], CAMPAIGN_PLAYGROUNDS['kalamata-1930']]
  await db.query('insert into online_private.patio_lobbies(id,name) values($1,$2),($3,$4)', [cph, '1869 Copenhague - Neve que escuta', kal, 'Do admin'])
  await db.exec(again); await db.exec(again)
  const name = async id => (await db.query('select name from online_private.patio_lobbies where id=$1', [id])).rows[0].name
  assert.equal(await name(cph), EXAMPLE_PATIOS.find(p => p.id === cph).name); assert.equal(await name(kal), 'Do admin')
  await db.close()
})
