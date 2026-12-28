/** The Zelador of Dortmund asks for plain chess (…_dortmund_caretaker.sql) in a Pátio the admin changed in the Modo
 * editor: only his talk and his game change. On PostgreSQL through PGlite (ONLINE_TEST_MODULES: docs/ONLINE_SETUP.md). */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { PGlite } = require(require.resolve('@electric-sql/pglite', { paths: [process.env.ONLINE_TEST_MODULES || process.cwd()] }))
const { dortmundCaretakerSql } = require('../../scripts/dortmund-caretaker-migration.cjs')
const { loadTs } = require('../../tests/helpers/music.cjs')
const { DORTMUND_CARETAKER, DORTMUND_ID, dortmundLayout } = loadTs('lib/pigchicken/playground-dortmund.ts')
const { normalizeNpc } = loadTs('lib/pigchicken/npc.ts')

test('only the talk and the game of the Zelador change, once', async () => {
  const db = new PGlite()
  await db.exec(`create schema online_private; create table online_private.patio_lobbies(id uuid primary key, layout jsonb not null, revision int not null default 1,
    updated_at timestamptz default now(), last_edited_at timestamptz default now())`)
  // the database's: moved, renamed, with the old talk and one more thing in the Pátio
  const layout = JSON.parse(JSON.stringify(dortmundLayout())), at = layout.elements.findIndex(e => e.params?.npc?.breed === 'humano-zelador')
  const npc = layout.elements[at].params.npc
  Object.assign(npc, { name: 'Seu Zé', barks: ['Oi'], lines: [{ id: 'old', who: 'npc', text: 'Oi', to: 'end', choices: [] }], chess: { wait: [1, 2], approach: 'old', other: '', full: '' } })
  layout.elements[at].x += 77
  layout.elements.push({ id: 'mine', kind: 'npc', x: 1, y: 2, params: { npc: { breed: 'caipira', lines: [] } } })
  const before = JSON.parse(JSON.stringify(layout))
  await db.query('insert into online_private.patio_lobbies(id,layout) values($1,$2)', [DORTMUND_ID, JSON.stringify(layout)])
  await db.exec(dortmundCaretakerSql()); await db.exec(dortmundCaretakerSql())
  const { layout: after, revision } = (await db.query('select layout, revision from online_private.patio_lobbies')).rows[0]
  assert.equal(revision, 2)
  const now = normalizeNpc(after.elements[at].params.npc)
  assert.deepEqual(now.lines, DORTMUND_CARETAKER.lines); assert.deepEqual(now.chess, DORTMUND_CARETAKER.chess)
  assert.equal(now.name, 'Seu Zé'); assert.deepEqual(now.barks, ['Oi'])
  Object.assign(before.elements[at].params.npc, JSON.parse(JSON.stringify(DORTMUND_CARETAKER)), { first: '' })
  assert.deepEqual(after, before)
  await db.close()
})
