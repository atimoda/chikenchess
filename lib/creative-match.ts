import { Chess, DEFAULT_POSITION, type Color, type Move, type Square } from 'chess.js'
import type { BotProfile } from './chess-bots'
import type { ChessMoveAnalysis } from './chess-evaluation'
import { makePoweredChess, type BoardSize } from './powered-chess'
import { creativeBoardPieces, mapCreativeBoardPieces, placeCreativePiece, removeCreativePiece, resetCreativePositions, type CreativeSession } from './music/creative'

export type Study = NonNullable<CreativeSession['study']>
export const STANDARD: Study = { rows: 8, columns: 8, turn: 'w' }
export const opposite = (color: Color) => color === 'w' ? 'b' : 'w'
export const orientationFor = (color: Color) => color === 'w' ? 'white' : 'black'
export const fullSize = ({ rows, columns }: BoardSize) => rows === 8 && columns === 8

export function studySquare(x: number, y: number, { rows, columns }: BoardSize, side: Color): Square | null {
  if (x < 0 || x >= 1 || y < 0 || y >= 1) return null
  const file = Math.floor(x * columns), row = Math.floor(y * rows)
  return `${'abcdefgh'[side === 'w' ? file : columns - 1 - file]}${side === 'w' ? rows - row : row + 1}` as Square
}

export function studyGame(fen: string, { rows, columns }: BoardSize) {
  return makePoweredChess(new Chess(fen, { skipValidation: true }), [], [], { rows, columns })
}

export function studyFen(session: CreativeSession, turn?: Color): string {
  const study = session.study ?? STANDARD
  const board = new Chess()
  board.clear()
  for (const { type, color, square } of creativeBoardPieces(session)) board.put({ type, color }, square as Square)
  const placement = board.fen().split(' ')[0]
  const initial = placement === DEFAULT_POSITION.split(' ')[0]
  // Only restore rights with matching pieces. A hand-placed rook never grants castling.
  const rights = fullSize(study) ? study.castling ?? (initial ? 'KQkq' : '-') : '-'
  const castling = [...rights].filter(flag => {
    if (flag === '-') return false
    const color = flag === flag.toUpperCase() ? 'w' : 'b'
    const rank = color === 'w' ? 1 : 8
    const king = board.get(`e${rank}`), rook = board.get(`${flag.toLowerCase() === 'k' ? 'h' : 'a'}${rank}`)
    return king?.type === 'k' && king.color === color && rook?.type === 'r' && rook.color === color
  }).join('') || '-'
  const ep = study.enPassant
  let target = '-'
  if (study.rows === 8 && ep && ep !== '-' && (!turn || turn === study.turn) && ep[1] === (study.turn === 'w' ? '6' : '3')) {
    const pawn = board.get(`${ep[0]}${study.turn === 'w' ? '5' : '4'}` as Square)
    if (pawn?.type === 'p' && pawn.color !== study.turn && !board.get(ep as Square)) target = ep
  }
  return `${placement} ${turn ?? study.turn} ${castling} ${target} 0 1`
}

export function editedPosition(session: CreativeSession, turn = session.study?.turn ?? 'w'): CreativeSession {
  const { rows, columns } = session.study ?? STANDARD
  return { ...session, study: { rows, columns, turn, castling: '-' } }
}

// Smaller starting arrays leave room between the sides, keeping both kings and a mirrored band.
const backRanks = ['', '', '', 'aeh', 'abeh', 'abegh', 'abcegh', 'abcefgh', 'abcdefgh']
function startingArray(session: CreativeSession, size: BoardSize) {
  const { rows, columns } = size
  const files = backRanks[columns]
  return resetCreativePositions(session).pieces.map(piece => {
    const pawn = piece.type === 'p'
    const file = rows > 4 ? files.indexOf(piece.origin[0])
      : ({ a: 0, e: Math.floor(columns / 2), h: columns - 1 } as Record<string, number>)[piece.origin[0]] ?? -1
    if (file < 0 || (pawn && rows < 5)) return { ...piece, removed: true, active: false }
    const offset = pawn ? 1 : 0
    const rank = piece.color === 'w' ? 1 + offset : rows - offset
    return { ...piece, square: 'abcdefgh'[file] + rank }
  })
}

export function resizeStudy(session: CreativeSession, size: BoardSize): CreativeSession {
  const current = session.study ?? STANDARD
  const defaults = startingArray(session, current)
  const initial = !session.extras?.length && session.pieces.every((piece, i) =>
    piece.removed ? defaults[i].removed : !defaults[i].removed && piece.square === defaults[i].square)
  const study = { ...size, turn: current.turn }
  if (initial) return { ...session, study, pieces: startingArray(session, size) }
  let next = session
  for (const piece of creativeBoardPieces(session)) {
    if (piece.square.charCodeAt(0) - 97 >= size.columns || Number(piece.square[1]) > size.rows) next = removeCreativePiece(next, piece.id)
  }
  return { ...next, study: { ...study, castling: '-' } }
}

/** Recheck the proposed move against the host position before changing any instrument. */
export function playStudyMove(session: CreativeSession, from: Square, to: Square): CreativeSession {
  const study = session.study ?? STANDARD
  const game = studyGame(studyFen(session), study)
  const pieces = creativeBoardPieces(session)
  const moving = pieces.find(piece => piece.square === from)
  if (!moving || moving.color !== game.turn()) return session
  let move: Move
  try { move = game.move({ from, to, promotion: 'q' }) } catch { return session }
  const captured = pieces.find(piece => piece.square === (move.isEnPassant() ? to[0] + from[1] : to))
  let next = captured ? removeCreativePiece(session, captured.id) : session
  const rook = move.isKingsideCastle() ? 'h' : move.isQueensideCastle() ? 'a' : null
  next = mapCreativeBoardPieces(next, piece => {
    if (piece.id === moving.id) return { square: to, active: true }
    if (rook && piece.square === rook + from[1]) return { square: (rook === 'h' ? 'f' : 'd') + from[1], active: true }
    return null
  })
  if (move.promotion) {
    const queen = session.pieces.find(piece => piece.color === moving.color && piece.type === 'q')!
    next = placeCreativePiece(next, queen.id, to).session
  }
  const [, , castling, enPassant] = game.fen().split(' ')
  return { ...next, study: { ...study, turn: game.turn(), castling, enPassant } }
}

export function chooseStudyMove(profile: BotProfile, analysis: ChessMoveAnalysis, random = Math.random) {
  const ranked = analysis.top?.length ? analysis.top : analysis.best
  if (!ranked.length || profile.alwaysBestMove) return ranked[0]?.uci
  // Without eggs or powers ChickenBot favours forcing play among close alternatives.
  const tolerance = 20 + (20 - profile.skill) * 12
  const options = ranked.filter(move => move.score >= ranked[0].score - tolerance)
  const tactical = options.filter(move => /[x+#]/.test(move.san))
  const pool = profile.kind === 'chicken' && tactical.length ? tactical : options
  const breadth = Math.min(pool.length, 1 + Math.ceil((20 - profile.skill) / 3))
  return pool[Math.floor(random() * breadth)]?.uci
}
