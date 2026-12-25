/** Official kits saved from Creative (202612240001_city_kits.sql) on real PostgreSQL through PGlite, isolated from
 * production. Supply ONLINE_TEST_MODULES=/tmp/chicken-online-db-test when PGlite is installed there (docs/ONLINE_SETUP.md). */
/* global process, __dirname */
const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { PGlite } = require(require.resolve('@electric-sql/pglite', { paths: [process.env.ONLINE_TEST_MODULES || process.cwd()] }))
const admin = '11111111-1111-4111-8111-111111111111'
const ana = '22222222-2222-4222-8222-222222222222'
let db
async function as(who, sql, args = []) {
  await db.exec('reset role')
  const claims = who === null ? {} : { sub: who, is_anonymous: false, ...(who === admin ? { app_metadata: { access_level: 'admin' } } : {}) }
  await db.query("select set_config('request.jwt.claim.sub',$1,false), set_config('request.jwt.claims',$2,false)", [who ?? '', JSON.stringify(claims)])
  await db.exec(who === null ? 'set role anon' : 'set role authenticated')
  return db.query(sql, args)
}
const kit = (cityId, name, sections = ['A', 'B']) => ({ cityId, name, root: 'D', scale: 'Dórico', arrangement: { sections: sections.map(id => ({ id })) } })
const read = async (who, known) => (await as(who, 'select public.city_kits($1) as r', [known])).rows[0].r
const save = async (who, city, value, revision) => (await as(who, 'select public.city_kit_save($1,$2,$3) as r', [city, value, revision])).rows[0].r
async function context(city) {
  await db.exec('reset role; set role service_role')
  return (await db.query('select public.city_kit_context($1) as r', [city])).rows[0].r
}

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
  for (const id of [admin, ana]) await db.query('insert into auth.users(id) values($1)', [id])
})
after(async () => { await db.close() })

test('only the admin saves, only valid kits, and the tables stay closed', async () => {
  await assert.rejects(as(null, 'select public.city_kit_save($1,$2,0)', ['paris', kit('paris', 'x')]), /permission denied/)
  await assert.rejects(save(ana, 'paris', kit('paris', 'x'), 0), /ADMIN_REQUIRED/)
  await assert.rejects(save(admin, 'atlantis', kit('atlantis', 'x'), 0), /INVALID_CITY/)
  await assert.rejects(save(admin, 'paris', kit('berlin', 'x'), 0), /INVALID_KIT/)
  await assert.rejects(save(admin, 'paris', kit('paris', 'x', []), 0), /INVALID_KIT/)
  await assert.rejects(as(ana, 'select * from online_private.city_kits'), /permission denied/)
  await assert.rejects(as(ana, 'select public.city_kit_context($1)', ['paris']), /permission denied/)
  assert.deepEqual(await read(null, { paris: 0 }), {})
  assert.equal(await context('paris'), null)
})

test('anyone reads the asked kits, without the value when the browser already holds that revision', async () => {
  assert.equal((await save(admin, 'paris', kit('paris', 'one'), 0)).revision, 1)
  await save(admin, 'berlin', kit('berlin', 'other'), 0)
  assert.deepEqual(await read(null, { paris: 0, vienna: 0 }), { paris: { revision: 1, kit: kit('paris', 'one') } })
  assert.deepEqual(await read(ana, { paris: 1 }), { paris: { revision: 1 } })
  assert.deepEqual(await context('paris'), { root: 'D', scale: 'Dórico', sections: ['A', 'B'] })
})

test('a save over a newer version conflicts; the last 20 versions stay', async () => {
  await assert.rejects(save(admin, 'paris', kit('paris', 'late'), 0), /KIT_CONFLICT/)
  for (let revision = 1; revision <= 22; revision++) await save(admin, 'paris', kit('paris', `v${revision + 1}`, ['A', 'B', 'C']), revision)
  assert.equal((await read(null, { paris: 1 })).paris.kit.name, 'v23')
  assert.deepEqual((await context('paris')).sections, ['A', 'B', 'C'])
  await db.exec('reset role')
  const { rows } = await db.query("select count(*)::int as n, min(revision) as oldest from online_private.city_kits_history where city_id='paris'")
  assert.deepEqual(rows[0], { n: 20, oldest: 4 })
})
