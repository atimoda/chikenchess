const { test } = require('node:test')
const assert = require('node:assert/strict')
const { loadTs } = require('../helpers/music.cjs')
const { createCreativeSession, creativeBoardPieces, parseCreativeSession, placeCreativePiece, resetCreativePositions, moveCreativePiece } = loadTs('lib/music/creative.ts')
const { STANDARD, studyFen, studyGame, playStudyMove, resizeStudy, editedPosition, studySquare, chooseStudyMove } = loadTs('lib/creative-match.ts')
const { poweredChessSnapshot, restorePoweredChess } = loadTs('lib/powered-chess.ts')
const { analyzePoweredMoves } = loadTs('lib/powered-analysis.ts')
const { DEFAULT_BOT_PROFILES } = loadTs('lib/chess-bots.ts')

const gameOf = session => studyGame(studyFen(session), session.study ?? STANDARD)
const play = (session, ...moves) => moves.reduce((current, uci) => {
  const next = playStudyMove(current, uci.slice(0, 2), uci.slice(2))
  assert.notEqual(next, current, uci)
  return next
}, session)

test('Creative starts all 36 boards with playable arrays, matching both orientations and worker limits', () => {
  const original = createCreativeSession()
  for (let rows = 3; rows <= 8; rows++) for (let columns = 3; columns <= 8; columns++) {
    const size = { rows, columns }
    const kit = resizeStudy(resizeStudy(original, { rows, columns: 8 }), size)
    const game = gameOf(kit)
    assert.equal(game.isCheck(), false)
    assert.equal(game.isGameOver(), false)
    const worker = restorePoweredChess(structuredClone(poweredChessSnapshot(game)), [])
    assert.deepEqual(worker.moves(), game.moves())
    assert.equal(creativeBoardPieces(kit).filter(p => p.type === 'k').length, 2)
    for (const m of worker.moves({ verbose: true })) {
      assert.ok(m.to.charCodeAt(0) - 97 < columns && +m.to[1] <= rows)
    }
    assert.equal(studySquare(0, 0, size, 'w'), 'a' + rows)
    assert.equal(studySquare(0, 0, size, 'b'), 'abcdefgh'[columns - 1] + '1')
    assert.equal(studySquare(1, 0, size, 'w'), null)
    assert.equal(studySquare(.999, .999, size, 'b'), 'a' + rows)
  }
})

test('Creative move respects the turn, captures instead of swapping and remembers en passant', () => {
  const start = createCreativeSession()
  assert.equal(playStudyMove(start, 'e7', 'e5'), start)
  assert.equal(playStudyMove(start, 'e2', 'e5'), start)
  const before = play(start, 'e2e4', 'a7a6', 'e4e5', 'd7d5')
  assert.equal(before.study.enPassant, 'd6')
  const after = play(parseCreativeSession(JSON.stringify(before)), 'e5d6')
  assert.equal(after.study.turn, 'b')
  assert.equal(creativeBoardPieces(after).find(p => p.square === 'd6').id, 'w:e2')
  assert.equal(creativeBoardPieces(after).length, 31)
  assert.equal(gameOf(after).get('d5'), undefined)
  const edited = editedPosition(before)
  assert.equal(playStudyMove(edited, 'e5', 'd6'), edited)
})

test('Creative castling moves both instruments and a reset removes copies and restores all 32', () => {
  const start = createCreativeSession()
  const castled = play(start, 'e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1e2', 'g8f6', 'e1g1')
  assert.equal(castled.pieces.find(p => p.id === 'w:h1').square, 'f1')
  assert.equal(castled.study.castling, 'kq')
  const custom = placeCreativePiece(castled, 'w:b1', 'b4').session
  const small = resizeStudy(custom, { rows: 5, columns: 4 })
  assert.ok(creativeBoardPieces(small).some(p => p.square === 'b4'))
  assert.ok(creativeBoardPieces(small).every(p => +p.square[1] <= 5 && p.square[0] <= 'd'))
  assert.equal(studyFen(resetCreativePositions(small)), studyFen(start))
  assert.equal(small.instruments, start.instruments)
  assert.throws(() => parseCreativeSession(JSON.stringify({ ...start, study: small.study })))
})

test('Creative promotes at the actual edge and retains the kit queen as the source', () => {
  const start = resizeStudy(createCreativeSession(), { rows: 5, columns: 5 })
  const position = editedPosition(moveCreativePiece(start, 'w:a2', 'b4'))
  const next = play(position, 'b4a5')
  const queen = creativeBoardPieces(next).find(p => p.square === 'a5')
  assert.equal(queen.type, 'q')
  assert.equal(queen.instrumentId, 'w:d1')
  assert.equal(gameOf(next).get('a5').type, 'q')
  assert.equal(creativeBoardPieces(parseCreativeSession(JSON.stringify(next))).length, 19)
})

test('Creative accepts kingless studies, excludes king captures and ranks only visible replies for every bot', async () => {
  const size = { rows: 4, columns: 3 }
  const game = studyGame('8/8/8/8/k1r5/8/8/R7 w - - 0 1', size)
  assert.equal(game.isGameOver(), false)
  assert.ok(!game.moves({ verbose: true }).some(m => m.to === 'a4'))
  const result = await analyzePoweredMoves(game, [])
  const moves = game.moves({ verbose: true }).map(m => m.from + m.to)
  assert.equal(result.legalMoves, moves.length)
  for (const profile of DEFAULT_BOT_PROFILES) assert.ok(moves.includes(chooseStudyMove(profile, result, () => .8)))
  const rankings = { best: [], top: [{ score: 10, san: 'Rc1', uci: 'a1c1' }, { score: 8, san: 'Ra3+', uci: 'a1a3' }] }
  assert.equal(chooseStudyMove({ kind: 'pure', skill: 20 }, rankings), 'a1c1')
  assert.equal(chooseStudyMove({ kind: 'chicken', skill: 20 }, rankings), 'a1a3')
  assert.equal(chooseStudyMove({ kind: 'chicken', alwaysBestMove: true }, rankings), 'a1c1')
})
