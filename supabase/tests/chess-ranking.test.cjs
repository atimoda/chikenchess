/** The week's ranking of the chess tables (202612280004_chess_ranking.sql) on real PostgreSQL through PGlite, isolated from production.
 * Supply ONLINE_TEST_MODULES=/tmp/chicken-online-db-test when PGlite is installed there (docs/ONLINE_SETUP.md).
 * Kept apart from database.test.cjs: the same stubs, only what these cases need. */
/* global process, __dirname */
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { PGlite } = require(require.resolve('@electric-sql/pglite', { paths: [process.env.ONLINE_TEST_MODULES || process.cwd()] }))
const ana = '11111111-1111-4111-8111-111111111111'
const guest = '22222222-2222-4222-8222-222222222222'
const bia = '33333333-3333-4333-8333-333333333333'
const caio = '44444444-4444-4444-8444-444444444444'
const match = n => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`
let db
// who calls: an account, a Supabase anonymous session, or nobody (the publishable key only)
async function as(who, sql, args = []) {
  await db.exec('reset role')
  const claims = who === null ? {} : { sub: who, is_anonymous: who === guest }
  await db.query("select set_config('request.jwt.claim.sub',$1,false), set_config('request.jwt.claims',$2,false)", [who ?? '', JSON.stringify(claims)])
  await db.exec(who === null ? 'set role anon' : 'set role authenticated')
  return db.query(sql, args)
}
const tell = async (who, n, rival, outcome) => (await as(who, 'select public.online_chess_result($1,$2,$3) as r', [match(n), rival, outcome])).rows[0].r
const board = async who => (await as(who, 'select public.online_chess_ranking() as r')).rows[0].r

before(async () => {
  db = new PGlite()
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key,raw_user_meta_data jsonb not null default '{}'::jsonb,created_at timestamptz default now());
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to anon,authenticated,service_role; grant execute on function auth.uid() to anon,authenticated,service_role;
    create schema realtime; create table realtime.messages(id bigint,extension text); alter table realtime.messages enable row level security;
    create function realtime.topic() returns text language sql stable as $$ select current_setting('realtime.topic',true) $$;
    grant usage on schema realtime to authenticated; grant select,insert on realtime.messages to authenticated;
    grant execute on function realtime.topic() to authenticated;`)
  const migrations = path.join(__dirname, '../migrations')
  for (const file of fs.readdirSync(migrations).filter(file => file.endsWith('.sql')).sort()) await db.exec(fs.readFileSync(path.join(migrations, file), 'utf8'))
  for (const [id, name] of [[ana, 'Ana'], [guest, 'Guest'], [bia, 'Bia'], [caio, 'Caio']]) {
    await db.query('insert into auth.users(id) values($1)', [id])
    await db.query(`insert into public.online_profiles(id,display_name) values($1,$2) on conflict(id) do update set display_name=excluded.display_name`, [id, name])
  }
})
after(async () => { await db.close() })

test('the points come when the two accounts say the same, once', async () => {
  assert.equal(await tell(ana, 1, bia, 'win'), false)
  assert.deepEqual(await board(null), [])
  assert.equal(await tell(bia, 1, ana, 'loss'), true)
  assert.equal(await tell(bia, 1, ana, 'loss'), true)
  assert.deepEqual(await board(bia), [{ name: 'Ana', points: 10, me: false }, { name: 'Bia', points: 3, me: true }])
  await tell(ana, 2, caio, 'draw'); await tell(caio, 2, ana, 'draw')
  assert.deepEqual(await board(null), [{ name: 'Ana', points: 15, me: false }, { name: 'Caio', points: 5, me: false }, { name: 'Bia', points: 3, me: false }])
})

test('two winners, a changed word, a third account and a match with oneself give nothing', async () => {
  const before = await board(null)
  await tell(ana, 3, bia, 'win'); assert.equal(await tell(bia, 3, ana, 'win'), false)
  assert.equal(await tell(bia, 3, ana, 'loss'), false)
  await tell(ana, 4, bia, 'win'); assert.equal(await tell(caio, 4, ana, 'loss'), false)
  await assert.rejects(tell(ana, 5, ana, 'win'), /INVALID_RESULT/)
  await assert.rejects(tell(ana, 5, bia, 'crushed'), /INVALID_RESULT/)
  assert.deepEqual(await board(null), before)
})

test('guests and visitors do not score, and the tables are closed', async () => {
  await assert.rejects(tell(guest, 6, ana, 'win'), /ACCOUNT_REQUIRED/)
  await assert.rejects(tell(null, 6, ana, 'win'), /permission denied/)
  await assert.rejects(as(ana, 'select * from online_private.chess_points'), /permission denied/)
})

test('the same two score ten matches a day; last week is off the board', async () => {
  for (let n = 100; n < 112; n++) { await tell(bia, n, caio, 'win'); assert.equal(await tell(caio, n, bia, 'loss'), n < 110) }
  assert.equal((await board(null))[0].points, 103)
  await db.exec("reset role; update online_private.chess_points set played_at = played_at - interval '8 days' where match_id::text like '%00001__'")
  assert.deepEqual(await board(null), [{ name: 'Ana', points: 15, me: false }, { name: 'Caio', points: 5, me: false }, { name: 'Bia', points: 3, me: false }])
})
