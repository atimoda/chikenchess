// The match of the Pátio (lib/pigchicken/soul-match.ts, soul-match-store.ts): the Gerenciador's rules, how the teams
// are made (chosen, by portal, drawn), how the match starts (by itself, by a button, with players enough), the souls
// banked, how it ends and what comes next, each for herself, and who decides online.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('./helpers/music.cjs')
const M = loadTs('lib/pigchicken/soul-match.ts')
const St = loadTs('lib/pigchicken/soul-match-store.ts')

const first = () => 0
const rules = (over = {}) => ({ ...M.defaultMatchRules(), ...over })
const here = (s, ...whos) => whos.reduce((acc, w) => M.matchHello(acc, w), s)
// frames of whoever decides
const run = (s, r, seconds, dt = 0.1) => { for (let t = 0; t < seconds - 1e-9; t += dt) s = M.matchStep(s, dt, r, first); return s }

// ---------- the rules ----------
test('the Gerenciador keeps every rule; whatever was stored reads clean', () => {
  const d = M.defaultMatchRules()
  assert.deepEqual(d, M.MATCH_DEFAULTS); assert.notEqual(d, M.MATCH_DEFAULTS)
  for (const [k, r] of Object.entries(M.MATCH_RANGES)) { assert.ok(d[k] >= r.min && d[k] <= r.max, k); assert.ok(M.MATCH_NUMBER_LABELS[k].label, k) }
  for (const k of Object.keys(M.MATCH_FLAG_LABELS)) assert.equal(typeof d[k], 'boolean', k)
  assert.deepEqual([d.format, d.pick, d.start, d.need, d.duration, d.late, d.pvp], ['teams', 'draw', 'button', 2, 300, 'join', 'patio'])
  const n = M.normalizeMatchRules({ format: 'ffa', pick: 'nope', teamCount: 9, need: 0, bankEvery: 0.33, duration: 47, balanced: 'yes', goldEnds: true, extra: 1 })
  assert.deepEqual([n.format, n.pick, n.teamCount, n.need, n.bankEvery, n.duration, n.balanced, n.goldEnds], ['ffa', 'draw', 4, 1, 0.35, 60, true, true])
  assert.equal(n.extra, undefined)
  assert.deepEqual(M.normalizeMatchRules(null), d)
  assert.equal(M.normalizeMatchAction('both'), 'both'); assert.equal(M.normalizeMatchAction(3), 'start')
  assert.equal(M.normalizeElementTeam(2, -1), 2); assert.equal(M.normalizeElementTeam(7, -1), -1); assert.equal(M.normalizeElementTeam(-1, 0), -1)
  assert.deepEqual(M.openTeams(rules({ teamCount: 3 })), [0, 1, 2]); assert.deepEqual(M.openTeams(rules({ format: 'ffa' })), [0])
})

// ---------- the teams ----------
test('drawn teams: whoever is here goes to the smallest team at once', () => {
  const r = rules()
  let s = M.matchSettle(here(M.idleMatch(), '-1:p1'), r, first)
  assert.equal(M.teamOf(s, '-1:p1'), 0)
  s = M.matchSettle(here(s, '-1:p2', '3:p1'), r, first)
  assert.deepEqual([M.teamOf(s, '-1:p2'), M.teamOf(s, '3:p1')], [1, 0], 'the smaller team each time')
  assert.equal(M.matchCount(s), 3)
  // a tie is drawn
  assert.equal(M.smallestTeam(M.idleMatch(), r, () => 0.99), 1)
  // who leaves frees her place
  s = M.matchLeave(s, '-1:p1')
  assert.equal(M.teamOf(s, '-1:p1'), undefined); assert.equal(M.matchCount(s), 2)
  assert.equal(M.smallestTeam(s, r, first), 0)
})

test('chosen teams: Usar on a Placa gives its team, with room and at the right time', () => {
  const r = rules({ pick: 'choose', teamCount: 2 })
  let s = M.matchSettle(here(M.idleMatch(), 'a:1', 'a:2', 'a:3'), r, first)
  assert.equal(M.matchCount(s), 0, 'nobody is given a team while they choose')
  s = M.matchChoose(s, r, 'a:1', 0)
  assert.equal(M.teamOf(s, 'a:1'), 0)
  assert.ok(!M.canChooseTeam(s, r, 'a:1', 0), 'her own team')
  assert.ok(!M.canChooseTeam(s, r, 'a:2', 2), 'a team this match has not')
  assert.ok(!M.canChooseTeam(s, r, 'a:2', 0), 'two over the smallest does not fit')
  assert.ok(M.canChooseTeam(s, rules({ pick: 'choose', balanced: false }), 'a:2', 0))
  s = M.matchChoose(s, r, 'a:2', 1)
  assert.ok(M.canChooseTeam(s, r, 'a:3', 0), 'one over the smallest does')
  assert.ok(M.canChooseTeam(M.matchChoose(s, r, 'a:3', 0), r, 'a:1', 1), 'she may change before the match')
  // the match on: only who has no team, unless changing is on
  const on = { ...s, phase: 'playing', rules: r }
  assert.ok(!M.canChooseTeam(on, r, 'a:1', 1)); assert.ok(M.canChooseTeam(on, r, 'a:3', 1))
  assert.ok(M.canChooseTeam({ ...on, rules: rules({ pick: 'choose', swap: true, balanced: false }) }, r, 'a:1', 1))
  assert.ok(!M.canChooseTeam({ ...on, rules: rules({ pick: 'choose', late: 'wait' }) }, r, 'a:3', 1), 'who arrives waits')
  assert.ok(!M.canChooseTeam(s, rules(), 'a:3', 1), 'not when the teams are drawn')
})

test('teams by portal: born at a team\'s portal she is of that team; balanced, only the smallest teams\' portals', () => {
  const r = rules({ pick: 'portal', teamCount: 3 })
  let s = here(M.idleMatch(), 'a:1', 'a:2')
  s = M.matchPortal(s, r, 'a:1', 2)
  assert.equal(M.teamOf(s, 'a:1'), 2)
  assert.equal(M.matchPortal(s, r, 'a:1', 0), s, 'she has one already')
  assert.equal(M.matchPortal(s, r, 'a:2', 3), s, 'not a team of this match')
  assert.deepEqual(M.portalTeams(s, r, 'a:2'), [0, 1])
  assert.deepEqual(M.portalTeams(s, rules({ pick: 'portal', teamCount: 3, balanced: false }), 'a:2'), [0, 1, 2])
  assert.equal(M.matchPortal(s, rules(), 'a:2', 1), s, 'only when the teams are by portal')
})

// ---------- the start ----------
test('started by itself: with players enough the countdown begins, and stops if they leave', () => {
  const r = rules({ start: 'auto', need: 2, countdown: 3 })
  let s = M.matchStep(here(M.idleMatch(), 'a:1'), 0.1, r, first)
  assert.equal(s.phase, 'idle', 'one player is not enough')
  s = M.matchStep(here(s, 'b:1'), 0.1, r, first)
  assert.deepEqual([s.phase, s.t, s.round], ['countdown', 3, 1])
  s = M.matchStep(M.matchLeave(s, 'b:1'), 0.1, r, first)
  assert.equal(s.phase, 'idle', 'back to the wait')
  s = run(here(s, 'b:1'), r, 3.3)
  assert.deepEqual([s.phase, s.round], ['playing', 2])
  // the first player in starts it when one is enough
  const solo = M.matchStep(here(M.idleMatch(), 'a:1'), 0.1, rules({ start: 'auto', need: 1, countdown: 0 }), first)
  assert.equal(solo.phase, 'playing')
})

test('started by a button: Usar starts, calls the countdown off, ends and closes the result', () => {
  const r = rules({ start: 'button', need: 2, countdown: 3 })
  let s = M.matchSettle(here(M.idleMatch(), 'a:1'), r, first)
  assert.equal(M.buttonPrompt(s, r, 'start'), null, 'it takes two')
  assert.equal(M.matchPress(s, r, 'start', first), s)
  assert.equal(run(s, r, 5).phase, 'idle', 'never by itself')
  s = here(s, 'b:1')
  assert.equal(M.buttonPrompt(s, r, 'start'), 'start'); assert.equal(M.buttonPrompt(s, r, 'end'), null)
  s = M.matchPress(s, r, 'start', first)
  assert.equal(s.phase, 'countdown'); assert.equal(M.matchCount(s), 2, 'everyone here has a team')
  assert.equal(M.buttonPrompt(s, r, 'start'), 'cancel')
  assert.equal(M.matchPress(s, r, 'end', first).phase, 'idle')
  s = run(s, r, 3.2)
  assert.equal(s.phase, 'playing')
  assert.equal(M.buttonPrompt(s, r, 'start'), null, 'a button that only starts')
  assert.equal(M.buttonPrompt(s, r, 'both'), 'end')
  s = M.matchPress(s, r, 'end', first)
  assert.equal(s.phase, 'over')
  assert.equal(M.buttonPrompt(s, r, 'start'), 'clear')
  assert.equal(M.matchPress(s, r, 'start', first).phase, 'idle')
  // chosen teams: who did not choose is given a team when the match begins
  const c = rules({ pick: 'choose', start: 'button', need: 1, countdown: 0 })
  let t = M.matchChoose(here(M.idleMatch(), 'a:1', 'a:2'), c, 'a:1', 1)
  t = M.matchPress(t, c, 'start', first)
  assert.deepEqual([t.phase, M.teamOf(t, 'a:1'), M.teamOf(t, 'a:2')], ['playing', 1, 0])
})

// ---------- the souls and the end ----------
const playing = (over = {}, ...whos) => {
  const r = rules({ start: 'auto', need: 1, countdown: 0, ...over })
  return { r, s: M.matchStep(here(M.idleMatch(), ...(whos.length ? whos : ['a:1', 'b:1'])), 0.1, r, first) }
}
test('souls banked count as they are worth; the time up, whoever is ahead wins', () => {
  const { r, s: s0 } = playing({ duration: 60 })
  assert.deepEqual([M.teamOf(s0, 'a:1'), M.teamOf(s0, 'b:1')], [0, 1])
  assert.ok(M.banksAt(s0, 'a:1', 0)); assert.ok(!M.banksAt(s0, 'a:1', 1), 'not in the other team\'s nest'); assert.ok(M.banksAt(s0, 'a:1', -1), 'a nest of anyone')
  assert.ok(!M.canBank(s0, 'z:9'))
  let s = M.matchBank(s0, 'a:1', 1)
  s = M.matchBank(s, 'b:1', 25)
  s = M.matchBank(s, 'a:1', 1)
  assert.deepEqual(s.scores, [2, 25, 0, 0]); assert.deepEqual(s.banked, { 'a:1': 2, 'b:1': 25 })
  assert.equal(M.matchBank(s, 'z:9', 5), s, 'who has no team banks nothing')
  assert.equal(M.matchTimeLeft(s), 60)
  s = run(s, r, 61)
  assert.deepEqual([s.phase, s.winner], ['over', 1])
  assert.equal(M.matchBank(s, 'a:1', 99), s, 'nothing counts after the end')
  assert.deepEqual(M.matchRanking(s), [['b:1', 25], ['a:1', 2]])
  assert.equal(M.matchClockText(61.2), '1:02'); assert.equal(M.matchClockText(0), '0:00')
})

test('the goal ends the match at once; a tie is a draw, or sudden death', () => {
  const { s: g0 } = playing({ goal: 10 })
  let g = M.matchBank(g0, 'a:1', 9)
  assert.equal(g.phase, 'playing')
  g = M.matchBank(g, 'a:1', 1)
  assert.deepEqual([g.phase, g.winner], ['over', 0])
  const { r, s: t0 } = playing({ duration: 30 })
  assert.equal(run(t0, r, 31).winner, 'draw', 'nobody banked')
  const { r: sr, s: d0 } = playing({ duration: 30, suddenDeath: true })
  let d = run(M.matchBank(M.matchBank(d0, 'a:1', 3), 'b:1', 3), sr, 31)
  assert.deepEqual([d.phase, d.sudden, M.matchTimeLeft(d)], ['playing', true, null])
  d = M.matchBank(d, 'b:1', 1)
  assert.deepEqual([d.phase, d.winner, d.sudden], ['over', 1, false])
})

test('a Beija-flor-dourado banked ends the match when the rules say so', () => {
  const { s: a } = playing({ goldEnds: false })
  assert.equal(M.matchBank(a, 'a:1', 25, true).phase, 'playing')
  const { s: b } = playing({ goldEnds: true })
  const e = M.matchBank(M.matchBank(b, 'b:1', 30), 'a:1', 25, true)
  assert.deepEqual([e.phase, e.winner, e.scores[0]], ['over', 1, 25], 'it counts, and whoever is ahead wins')
})

test('after the result the match waits again: the teams stay or go, and one that starts by itself begins again', () => {
  const { r, s: s0 } = playing({ duration: 30, resultTime: 5, start: 'button', need: 1 }, 'a:1', 'b:1')
  // (a match by button never began by itself)
  assert.equal(s0.phase, 'idle')
  let s = run(M.matchPress(s0, r, 'start', first), r, 31)
  assert.equal(s.phase, 'over')
  s = run(s, r, 4)
  assert.equal(s.phase, 'over', 'the result stays its time')
  s = run(s, r, 2)
  assert.deepEqual([s.phase, M.teamOf(s, 'a:1'), s.scores[0], s.round], ['idle', 0, 0, 1])
  const loose = rules({ pick: 'choose', keepTeams: false, start: 'button', need: 1, countdown: 0, duration: 30, resultTime: 3 })
  let k = M.matchPress(M.matchChoose(here(M.idleMatch(), 'a:1'), loose, 'a:1', 1), loose, 'start', first)
  k = run(k, loose, 35)
  assert.deepEqual([k.phase, M.teamOf(k, 'a:1'), k.teams['a:1']], ['idle', undefined, -1], 'everyone is left without a team')
  const again = playing({ duration: 30, resultTime: 3 })
  const n = run(again.s, again.r, 35)
  assert.deepEqual([n.phase, n.round], ['playing', 2])
})

test('who arrives with the match on plays, or waits for the next', () => {
  const j = playing({ late: 'join' })
  assert.equal(M.teamOf(M.matchStep(here(j.s, 'c:1'), 0.1, j.r, first), 'c:1'), 0)
  const w = playing({ late: 'wait', duration: 30, resultTime: 3 })
  let s = M.matchStep(here(w.s, 'c:1'), 0.1, w.r, first)
  assert.equal(M.teamOf(s, 'c:1'), undefined)
  assert.ok(!M.canBank(s, 'c:1'))
  s = run(s, w.r, 31)
  assert.notEqual(M.teamOf(s, 'c:1'), undefined, 'she is in once it is over')
})

test('each for herself: everyone plays, any nest counts for her, the best one wins', () => {
  const { r, s: s0 } = playing({ format: 'ffa', goal: 5, duration: 60 }, 'a:1', 'a:2', 'b:1')
  assert.equal(M.matchCount(s0), 3)
  assert.ok(M.banksAt(s0, 'a:2', 3), 'any nest'); assert.ok(!M.sameTeam(s0, r, 'a:1', 'a:2'), 'nobody is a team mate')
  let s = M.matchBank(M.matchBank(s0, 'a:1', 2), 'a:2', 4)
  assert.equal(s.phase, 'playing', 'the goal is each player\'s')
  s = M.matchBank(s, 'a:2', 1)
  assert.deepEqual([s.phase, s.winnerWho], ['over', 'a:2'])
  const tie = run(M.matchBank(M.matchBank(s0, 'a:1', 2), 'b:1', 2), r, 61)
  assert.deepEqual([tie.phase, tie.winner, tie.winnerWho], ['over', 'draw', null])
  // teams again: who is left of a team that is gone has none
  const t = rules({ teamCount: 2, pick: 'choose' })
  assert.equal(M.matchSettle({ ...M.idleMatch({ 'a:1': 3 }) }, t, first).teams['a:1'], -1)
})

test('team mates and damage between players', () => {
  const r = rules()
  const s = M.matchSettle(here(M.idleMatch(), 'a:1', 'a:2', 'a:3'), r, first)
  assert.ok(M.sameTeam(s, r, 'a:1', 'a:3')); assert.ok(!M.sameTeam(s, r, 'a:1', 'a:2')); assert.ok(!M.sameTeam(s, r, 'a:1', 'z:1'))
  assert.equal(M.matchPvp(s, r, true), true); assert.equal(M.matchPvp(s, r, false), false)
  const only = rules({ pvp: 'match' })
  assert.equal(M.matchPvp(s, only, true), false, 'the lobby is safe')
  assert.equal(M.matchPvp({ ...s, phase: 'playing', rules: only }, only, false), true)
})

// ---------- over the network ----------
test('a match crosses the network whole, and junk is not one', () => {
  const { s: s0 } = playing({ duration: 90, goal: 40 }, '1:p1', '2:p1')
  const s = M.matchBank(s0, '1:p1', 7)
  const back = M.importMatch(JSON.parse(JSON.stringify(M.exportMatch(s))))
  assert.deepEqual(back, { ...s, t: Math.round(s.t * 10) / 10 })
  assert.equal(M.importMatch(null), null); assert.equal(M.importMatch([9, 0]), null); assert.equal(M.importMatch(['x']), null)
  const dirty = M.importMatch([2, 5, 1, { duration: 'x' }, [1, 'a'], [['bad who', 1], ['1:p1', 9], ['1:p2', -1]], [['1:p1', 1e9]], null, 'nope', 0])
  assert.deepEqual([dirty.scores, dirty.teams, dirty.banked, dirty.rules.duration], [[1, 0, 0, 0], { '1:p2': -1 }, { '1:p1': 99999 }, 300])
})

// ---------- who decides ----------
const box = (id, extra) => ({ id, x: 0, y: 0, w: 10, h: 10, ...extra })
const open = (r, extra = {}) => St.setMatchBoxes({ manager: box('m', { rules: r }), buttons: [box('go', { action: 'both' })], signs: [], nests: [box('n0', { team: 0 })], ...extra })
test('offline this browser decides: its players get teams, the button starts, the souls count', () => {
  St.resetSoulMatch(); St.setMatchRole('local', -1)
  assert.ok(!St.soulMatchStore.on)
  St.stepSoulMatch(0.1, ['p1'])
  assert.equal(St.soulMatchStore.state.phase, 'idle', 'no Gerenciador, no match')
  open(rules({ start: 'button', need: 2, countdown: 0 }))
  St.stepSoulMatch(0.1, ['p1', 'p2'])
  assert.deepEqual([St.soulMatchStore.teamOf('p1'), St.soulMatchStore.teamOf('p2')].sort(), [0, 1])
  assert.equal(St.soulMatchStore.buttonPrompt('both'), 'start')
  St.matchUseButton('nope'); assert.equal(St.soulMatchStore.state.phase, 'idle')
  St.matchUseButton('go')
  assert.equal(St.soulMatchStore.state.phase, 'playing')
  const mine = St.soulMatchStore.teamOf('p1')
  assert.ok(St.soulMatchStore.banksAt('p1', mine)); assert.ok(!St.soulMatchStore.banksAt('p1', mine === 0 ? 1 : 0))
  St.matchBankSoul('p1', 25, true)
  assert.equal(St.soulMatchStore.state.scores[mine], 25)
  // a local player that left has no team any more
  St.stepSoulMatch(0.1, ['p1'])
  assert.equal(St.soulMatchStore.teamOf('p2'), undefined)
  St.matchAskRestart()
  assert.deepEqual([St.soulMatchStore.state.phase, St.soulMatchStore.state.scores[mine]], ['idle', 0])
  // the Gerenciador gone, the match goes with it
  St.setMatchBoxes({ manager: null, buttons: [], signs: [], nests: [] })
  St.stepSoulMatch(0.1, ['p1'])
  assert.deepEqual(St.soulMatchStore.state.teams, {})
})

test('online the owner decides and the others ask: who is here, the button, a soul', () => {
  // the owner (pid 1)
  St.resetSoulMatch(); St.setMatchRole('owner', 1)
  open(rules({ start: 'button', need: 2, countdown: 0, ownerOnly: false }))
  St.stepSoulMatch(0.1, ['p1'])
  assert.equal(St.matchNetOut(false).s[0], 0)
  assert.equal(St.matchNetOut(false), null, 'nothing new to say')
  St.receiveMatchNet(2, { q: [['h', ['p1', 'p2', 'bad id!']], ['u', 'go'], ['zz'], ['b', 'p1', 1e9, 0]] }, false)
  const s = St.soulMatchStore.state
  assert.deepEqual([s.phase, Object.keys(s.teams).sort()], ['playing', ['1:p1', '2:p1', '2:p2']])
  assert.equal(St.soulMatchStore.teamOfNet(2, 1), M.teamOf(s, '2:p2'))
  St.receiveMatchNet(2, { q: [['b', 'p1', 3, 0]] }, false)
  assert.equal(St.soulMatchStore.state.scores[M.teamOf(s, '2:p1')], 3)
  const out = St.matchNetOut(false)
  assert.ok(out && out.s)
  // a browser that left: its players go
  St.stepSoulMatch(0.1, ['p1'], pid => pid !== 2)
  assert.deepEqual(Object.keys(St.soulMatchStore.state.teams), ['1:p1'])
  // only the owner uses the button
  St.matchAskRestart()
  open(rules({ start: 'button', need: 1, countdown: 0, ownerOnly: true }))
  St.stepSoulMatch(0.1, ['p1'])
  St.receiveMatchNet(2, { q: [['u', 'go']] }, false)
  assert.equal(St.soulMatchStore.state.phase, 'idle')
  St.matchUseButton('go')
  assert.equal(St.soulMatchStore.state.phase, 'playing')

  // a follower (pid 2) shows the owner's match and sends what its players ask
  St.resetSoulMatch(); St.setMatchRole('follower', 2)
  open(rules({ start: 'button', need: 1, countdown: 0, ownerOnly: true }))
  St.stepSoulMatch(0.1, ['p1'])
  assert.deepEqual(St.matchNetOut(false), { q: [['h', ['p1']]] })
  assert.equal(St.matchNetOut(false), null)
  assert.equal(St.soulMatchStore.buttonPrompt('both'), null, 'the button is the owner\'s')
  St.matchUseButton('go'); St.matchBankSoul('p1', 2)
  assert.deepEqual(St.matchNetOut(false), { q: [['u', 'go'], ['b', 'p1', 2, 0]] })
  assert.equal(St.soulMatchStore.state.phase, 'idle', 'nothing happens here until the owner says so')
  St.receiveMatchNet(7, { s: out.s }, false)
  assert.equal(St.soulMatchStore.state.phase, 'idle', 'only the owner is heard')
  St.receiveMatchNet(1, { s: out.s }, true)
  assert.deepEqual([St.soulMatchStore.state.phase, St.soulMatchStore.teamOf('p1')], ['playing', M.teamOf(s, '2:p1')])
  const t0 = St.soulMatchStore.state.t
  St.stepSoulMatch(0.5, ['p1'])
  assert.ok(St.soulMatchStore.state.t > t0, 'its clock runs on between two messages')
  St.resetSoulMatch(); St.setMatchRole('local', -1)
})

test('teams by portal: the players of a browser born at a team\'s portal ask for that team', () => {
  St.resetSoulMatch(); St.setMatchRole('local', -1)
  const r = rules({ pick: 'portal', teamCount: 2, start: 'button' })
  open(r)
  assert.deepEqual(St.soulMatchStore.birthTeams(r), [0, 1])
  assert.equal(St.soulMatchStore.birthTeams(rules()), null); assert.equal(St.soulMatchStore.birthTeams(null), null)
  St.setMatchBirthTeam(1)
  St.stepSoulMatch(0.1, ['p1'])
  assert.equal(St.soulMatchStore.teamOf('p1'), 1)
  assert.deepEqual(M.portalTeams(St.soulMatchStore.state, r, '9:p1'), [0], 'balanced: the next one is born at the other team\'s')
  St.resetSoulMatch()
})
