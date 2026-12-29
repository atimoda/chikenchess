/** The drummer of Düsseldorf joins (…_dusseldorf_drummer.sql) a Pátio the admin changed in the Modo editor: nothing
 * else changes, and he comes only once. On PostgreSQL through PGlite (ONLINE_TEST_MODULES: docs/ONLINE_SETUP.md). */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { PGlite } = require(require.resolve('@electric-sql/pglite', { paths: [process.env.ONLINE_TEST_MODULES || process.cwd()] }))
const { dusseldorfDrummerSql } = require('../../scripts/dusseldorf-drummer-migration.cjs')
const { loadTs } = require('../../tests/helpers/music.cjs')
const { DUSSELDORF_ID, dusseldorfLayout } = loadTs('lib/pigchicken/playground-dusseldorf.ts')

test('only the drummer is added, once', async () => {
  const db = new PGlite()
  await db.exec(`create schema online_private; create table online_private.patio_lobbies(id uuid primary key, layout jsonb not null, revision int not null default 1,
    updated_at timestamptz default now(), last_edited_at timestamptz default now())`)
  const full = JSON.parse(JSON.stringify(dusseldorfLayout())), isDrummer = e => e.params?.npc?.breed === 'humano-baterista', him = full.elements.find(isDrummer)
  // the database's: the table moved, and one more thing in the Pátio
  const before = { ...full, elements: full.elements.filter(e => !isDrummer(e)) }
  before.elements.find(e => e.kind === 'chesstable').x += 40
  before.elements.push({ id: 'mine', kind: 'npc', x: 1, y: 2, params: { npc: { breed: 'caipira', lines: [] } } })
  await db.query('insert into online_private.patio_lobbies(id,layout) values($1,$2)', [DUSSELDORF_ID, JSON.stringify(before)])
  await db.exec(dusseldorfDrummerSql()); await db.exec(dusseldorfDrummerSql())
  const { layout: after, revision } = (await db.query('select layout, revision from online_private.patio_lobbies')).rows[0]
  assert.equal(revision, 2)
  assert.deepEqual(after, { ...before, elements: [...before.elements, him] })
  await db.close()
})
