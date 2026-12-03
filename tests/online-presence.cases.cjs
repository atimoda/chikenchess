// Friend presence (lib/online/presence.ts): reading the server's answer, telling a change apart and a server without
// the migration. The SQL side (accepted friends only, 150 seconds) is in supabase/tests/presence.test.cjs.
// Also why a join of the online Pátio failed (lib/chicken/online-room.ts): a room that is gone is told apart, so
// Online can open a new lobby instead.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')

const { presenceMissing, readPresence, samePresence } = loadTs('lib/online/presence.ts')
const { joinFailure } = loadTs('lib/chicken/online-room.ts')

test('the answer is the set of friends online; anything else is not known', () => {
  assert.deepEqual([...readPresence(['a', 'b'])], ['a', 'b'])
  assert.equal(readPresence([]).size, 0)
  assert.deepEqual([...readPresence(['a', 7, null])], ['a'])
  assert.equal(readPresence(null), null)
  assert.equal(readPresence({ a: true }), null)
})

test('the same friends online is no change, whatever the order', () => {
  assert.equal(samePresence(null, null), true)
  assert.equal(samePresence(new Set(['a', 'b']), new Set(['b', 'a'])), true)
  assert.equal(samePresence(new Set(['a']), new Set(['b'])), false)
  assert.equal(samePresence(new Set(['a']), new Set(['a', 'b'])), false)
  assert.equal(samePresence(new Set(), null), false)
})

test('a server without the presence function is told apart from a failed call', () => {
  assert.equal(presenceMissing({ code: 'PGRST202', message: 'Could not find the function public.online_presence without parameters in the schema cache' }), true)
  assert.equal(presenceMissing({ code: '42883', message: 'function public.online_presence() does not exist' }), true)
  assert.equal(presenceMissing({ message: 'Could not find the function public.online_presence' }), true)
  assert.equal(presenceMissing({ code: '42501', message: 'UNAUTHORIZED' }), false)
  assert.equal(presenceMissing(new Error('Failed to fetch')), false)
})

test('a room that is gone is told apart from a full one or a server out of reach', () => {
  assert.deepEqual(joinFailure('room "aB3" not found'), { reason: 'Esse lobby não existe mais.', missing: true })
  assert.equal(joinFailure('room "aB3" is locked').missing, false)
  assert.match(joinFailure('room is full').reason, /^Este lobby já tem \d+ navegadores\.$/)
  assert.deepEqual(joinFailure(''), { reason: 'Não foi possível entrar no modo online agora.', missing: false })
})
