/* global window */
// What a phase of the campaign gives (lib/campaign-rewards.ts): the match, the challenge and the city's kit.
const { test, beforeEach } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')

const store = new Map()
globalThis.window = globalThis.window ?? new EventTarget()
window.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }
globalThis.localStorage = window.localStorage

const R = loadTs('lib/campaign-rewards.ts')
const { ACCESSORIES, WON_ACCESSORIES } = loadTs('lib/chicken/accessories.ts')
const { LOOK_ART } = loadTs('lib/chicken/look-art.ts')
const { getBought, shopPrice } = loadTs('lib/chicken/skin-shop.ts')
const { getPlayerProfile } = loadTs('lib/game-progression.ts')
const { CAMPAIGN_PLAYGROUNDS } = loadTs('lib/campaign-playgrounds.ts')
const CITY = 'dortmund-1966'
const kinds = list => list.map(p => p.kind)

beforeEach(() => { while (R.prizeQueue.get().length) R.prizeQueue.shown() })

test('the prizes of a city exist, are not for sale and its accessories start locked', () => {
  for (const [city, prizes] of Object.entries(R.CITY_PRIZES)) {
    assert.ok(CAMPAIGN_PLAYGROUNDS[city], city)
    for (const id of prizes.skins) {
      assert.ok(LOOK_ART.BREEDS.some(b => b.id === id), id)
      assert.equal(shopPrice(LOOK_ART.SLOTS.map(s => ({ slot: s.id, breed: id }))), null, id)
    }
    for (const a of [...prizes.accessories, ...(prizes.host ? [prizes.host] : [])]) {
      assert.ok(ACCESSORIES[a.slot].some(x => x.id === a.id), a.id)
      assert.ok(WON_ACCESSORIES.has(R.accessoryKey(a.slot, a.id)), a.id)
    }
  }
})

test('the match gives a skin, the full hall an accessory, both the kit; nothing comes twice', () => {
  const first = R.winPhaseMatch(CITY, false, () => 0)
  assert.deepEqual(first, [{ kind: 'skin', id: 'chi-estreia' }])
  assert.ok(R.skinKeys('chi-estreia').every(k => getBought().has(k)))
  const eggs = getPlayerProfile().goldenEggs
  const second = R.winPhaseChallenge(CITY, true, () => 0)
  assert.deepEqual(kinds(second), ['accessory', 'eggs', 'kit'])
  assert.equal(getPlayerProfile().goldenEggs, eggs + R.NO_SHOT_EGGS)
  assert.deepEqual(kinds(R.prizeQueue.get()), ['skin', 'accessory', 'eggs', 'kit'])
  R.prizeQueue.shown()
  assert.deepEqual(kinds(R.prizeQueue.get()), ['accessory', 'eggs', 'kit'])
  // again: another skin, another accessory, no more eggs nor kit
  assert.deepEqual(R.winPhaseMatch(CITY, false, () => 0), [{ kind: 'skin', id: 'chi-valsa' }])
  assert.deepEqual(R.winPhaseMatch(CITY), [])
  const ids = new Set([second[0].id])
  for (let i = 0; i < 2; i++) { const p = R.winPhaseChallenge(CITY, true); assert.deepEqual(kinds(p), ['accessory']); ids.add(p[0].id) }
  assert.equal(ids.size, 3)
  assert.deepEqual(R.winPhaseChallenge(CITY, true), [])
  assert.deepEqual(R.phaseDone(CITY), { match: true, challenge: true, clean: true, kit: true })
})

test("beating the NPC that challenges at the table also gives the piece it offers, once, whatever was won before", () => {
  const cap = { kind: 'accessory', slot: 'hat', id: 'caretaker' }
  // (the skins were won in the test before, against the plain bot)
  assert.ok(!getBought().has('hat:caretaker'))
  assert.deepEqual(R.winPhaseMatch(CITY, true), [cap])
  assert.ok(getBought().has('hat:caretaker'))
  assert.deepEqual(R.winPhaseMatch(CITY, true), [])
})

test('a city without prizes gives nothing', () => {
  assert.deepEqual(R.winPhaseMatch('paris-1913'), [])
  assert.deepEqual(R.winPhaseChallenge('paris-1913', true), [])
  assert.deepEqual(R.prizeQueue.get(), [])
})

test('the chess tables give a piece for winning and another for losing, each once, better ones from the bot', () => {
  const C = loadTs('lib/chess-prizes.ts')
  const pieces = [...Object.values(C.CHESS_PRIZES.bot).flatMap(p => [p.win, p.loss]), C.CHESS_PRIZES.player.win, C.CHESS_PRIZES.player.loss]
  assert.equal(new Set(pieces.map(p => R.accessoryKey(p.slot, p.id))).size, 6)
  for (const p of pieces) { assert.ok(ACCESSORIES[p.slot].some(x => x.id === p.id), p.id); assert.ok(WON_ACCESSORIES.has(R.accessoryKey(p.slot, p.id)), p.id) }
  assert.equal(C.winChessPrize('chess', { rival: 'bot', outcome: 'draw' }), false)
  assert.equal(C.winChessPrize('chess', { rival: 'bot', outcome: 'loss' }), true)
  assert.equal(C.winChessPrize('chess', { rival: 'bot', outcome: 'loss' }), false)
  // against a player the two games give the same
  assert.equal(C.winChessPrize('chicken', { rival: 'player', outcome: 'win' }), true)
  assert.equal(C.winChessPrize('chess', { rival: 'player', outcome: 'win' }), false)
  assert.deepEqual(R.prizeQueue.get(), [{ kind: 'accessory', ...C.CHESS_PRIZES.bot.chess.loss }, { kind: 'accessory', ...C.CHESS_PRIZES.player.win }])
  assert.ok(getBought().has('hat:fallenKing') && getBought().has('glasses:checkered'))
})
