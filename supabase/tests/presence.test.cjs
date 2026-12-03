/** Friend presence (202612030001_friend_presence.sql) on real PostgreSQL through PGlite, isolated from production.
 * Supply ONLINE_TEST_MODULES=/tmp/chicken-online-db-test when PGlite is installed there (docs/ONLINE_SETUP.md).
 * Kept apart from database.test.cjs: the same stubs, only the accounts these cases need. */
/* global process, __dirname */
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { PGlite } = require(require.resolve('@electric-sql/pglite', { paths: [process.env.ONLINE_TEST_MODULES || process.cwd()] }))
const [ana, bia, caio, duda] = ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333', '44444444-4444-4444-8444-444444444444']
let db
async function asUser(id, sql, args = []) {
  await db.exec('reset role'); await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]); await db.exec('set role authenticated')
  return db.query(sql, args)
}
async function rpc(id, fn, args = []) {
  return (await asUser(id, `select public.${fn}(${args.map((_, i) => `$${i + 1}`).join(',')}) as result`, args)).rows[0].result
}
const beat = id => rpc(id, 'online_presence')
async function age(id, seconds) {
  await db.exec('reset role')
  await db.query('update online_private.presence set seen_at=seen_at - make_interval(secs => $2) where user_id=$1', [id, seconds])
}
const befriend = async (from, to) => {
  const list = await rpc(from, 'online_friends', ['request', (await rpc(to, 'online_profile')).code, null])
  return list.find(f => f.profile.id === to).id
}

before(async () => {
  db = new PGlite()
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth; create table auth.users(id uuid primary key,raw_user_meta_data jsonb not null default '{}'::jsonb,created_at timestamptz default now());
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    grant usage on schema auth to authenticated,service_role; grant execute on function auth.uid() to authenticated,service_role;
    create schema realtime; create table realtime.messages(id bigint,extension text); alter table realtime.messages enable row level security;
    create function realtime.topic() returns text language sql stable as $$ select current_setting('realtime.topic',true) $$;
    grant usage on schema realtime to authenticated; grant select,insert on realtime.messages to authenticated;
    grant execute on function realtime.topic() to authenticated;`)
  const migrations = path.join(__dirname, '../migrations')
  for (const file of fs.readdirSync(migrations).filter(file => file.endsWith('.sql')).sort()) await db.exec(fs.readFileSync(path.join(migrations, file), 'utf8'))
  for (const [id, name] of [[ana, 'Ana'], [bia, 'Bia'], [caio, 'Caio'], [duda, 'Duda']]) {
    await db.exec('reset role'); await db.query('insert into auth.users(id) values($1)', [id])
    await rpc(id, 'online_profile', [null, name])
  }
  // Ana and Bia are friends, and so are Ana and Duda; Caio only asked Ana
  await rpc(bia, 'online_friends', ['accept', null, await befriend(ana, bia)])
  await rpc(duda, 'online_friends', ['accept', null, await befriend(ana, duda)])
  await befriend(caio, ana)
})
after(async () => { await db.close() })

test('a call stamps the caller and answers with the accepted friends seen lately', async () => {
  assert.deepEqual(await beat(ana), [], 'nobody else has called yet')
  assert.deepEqual(await beat(bia), [ana])
  assert.deepEqual(await beat(duda), [ana])
  assert.deepEqual(await beat(ana), [bia, duda])
  // friends of a friend are not friends
  assert.deepEqual(await beat(bia), [ana])
})

test('a pending request and a stranger learn nothing, and are not listed', async () => {
  assert.deepEqual(await beat(caio), [])
  assert.deepEqual(await beat(ana), [bia, duda])
})

test('150 seconds without a call is offline; the next call is online again', async () => {
  await age(bia, 151)
  assert.deepEqual(await beat(ana), [duda])
  await beat(bia)
  assert.deepEqual(await beat(ana), [bia, duda])
  await age(duda, 140)
  assert.deepEqual(await beat(ana), [bia, duda])
})

test('a removed friend is not listed anymore', async () => {
  const friendship = (await rpc(ana, 'online_friends', ['list'])).find(f => f.profile.id === duda)
  await rpc(ana, 'online_friends', ['remove', null, friendship.id])
  assert.deepEqual(await beat(ana), [bia])
  assert.deepEqual(await beat(duda), [])
})

test('the stamps are closed to the players, and the function to whoever has no session', async () => {
  await assert.rejects(asUser(bia, 'select * from online_private.presence'), /permission denied/)
  await db.exec('reset role'); await db.query("select set_config('request.jwt.claim.sub','',false)"); await db.exec('set role authenticated')
  await assert.rejects(db.query('select public.online_presence()'), /UNAUTHORIZED/)
  await db.exec('reset role'); await db.exec('set role anon')
  await assert.rejects(db.query('select public.online_presence()'), /permission denied/)
  await db.exec('reset role')
})
