// Where the 32 pieces on a Mesa de chickenchess lie or stand (components/pigchicken/draw/chess-table.ts draws them): the
// mess of a table with no match and the taken pieces beside the board. Pure: every piece, lying or standing, stays
// whole over the table's top, so none of them hangs in the air.
//
// The place of a piece: x along the table, in squares of the board (0 the first rank, at the left stool, 7 the last;
// the board goes from -0.5 to 7.5), z going back (0 the a-file, at the back, 7 the h-file, at the front), tip how far
// it lies over (radians, positive to the right).
import { CHESS_TOP } from './chess-table'

export type PieceKind = 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
export type PiecePlace = { x: number; z: number; tip: number }
// the board on the table, its squares and how far up each one going back is drawn (px)
export const CHESS_BOARD_W = 152
export const CHESS_SQ = CHESS_BOARD_W / 8
export const CHESS_DZ = 2.2
// a piece's height at size 1 and half its foot (px), and the size at a depth
export const PIECE_H: Record<PieceKind, number> = { k: 26, q: 24, b: 20, n: 18, r: 18, p: 13 }
const PIECE_CROWN = 4.4, PIECE_FOOT = 6
export const PIECE_SCALE = 0.8
export const pieceSize = (z: number) => PIECE_SCALE * (0.8 + 0.2 * (z / 7))
// the table's top along x: its edges, a little inside them
const HALF = (CHESS_TOP.r - CHESS_TOP.l) / 2 / CHESS_SQ, EDGE = 0.1
export const CHESS_TOP_X = { min: 3.5 - HALF + EDGE, max: 3.5 + HALF - EDGE } as const

// how far a piece reaches to each side of its place (squares)
export function pieceReach(kind: PieceKind, tip: number, z = 7): { l: number; r: number } {
  const k = pieceSize(z) / CHESS_SQ, foot = PIECE_FOOT * k * Math.abs(Math.cos(tip)), long = (PIECE_H[kind] + PIECE_CROWN) * k * Math.sin(tip)
  return { l: Math.max(foot, -long), r: Math.max(foot, long) }
}

// messed up over the whole top, some of them lying, each one where there is the most room among a few tries, away
// from the pieces already set up (`taken`)
export function messPlaces(kinds: readonly PieceKind[], taken: readonly { x: number; z: number }[], rnd: () => number): PiecePlace[] {
  const spots = [...taken]
  return kinds.map(kind => {
    const tip = rnd() < 0.4 ? (rnd() < 0.5 ? -1 : 1) * Math.PI / 2 : 0
    const reach = pieceReach(kind, tip), lo = CHESS_TOP_X.min + reach.l, hi = CHESS_TOP_X.max - reach.r
    let best = { x: lo, z: 0 }, room = -1
    for (let i = 0; i < 24; i++) {
      const x = lo + rnd() * (hi - lo), z = rnd() * 7, mid = x + (reach.r - reach.l) / 2
      const d = Math.min(99, ...spots.map(s => (s.x - mid) ** 2 + ((s.z - z) * 0.6) ** 2))
      if (d > room) { room = d; best = { x, z } }
    }
    spots.push({ x: best.x + (reach.r - reach.l) / 2, z: best.z })
    return { ...best, tip }
  })
}

// the nth taken piece of a color: lying beside the board, the white ones at its left and the black ones at its right
export function takenPlace(white: boolean, n: number): PiecePlace {
  const out = 1.05 + (n >= 8 ? 0.1 : 0)
  return { x: white ? -out : 7 + out, z: (n % 8) * 0.9 + (n >= 8 ? 0.45 : 0), tip: (white ? -1 : 1) * Math.PI / 2 }
}
