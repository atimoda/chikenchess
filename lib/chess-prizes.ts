// The clothes the matches at the Pátio's chess tables give (docs/mechanics/patio/chess-table.md), at any table: one for
// winning and one for losing, each once. The special ones come from the bot (or the NPC in its place), other ones in
// plain chess and in ChickenChess; against another player the two games give the same. A draw gives none.
import { winPiece, type Piece } from './campaign-rewards'
import type { ChessMode, ChessOutcome, ChessRival } from './pigchicken/chess-table'

type Pair = { win: Piece; loss: Piece }
export const CHESS_PRIZES: { bot: Record<ChessMode, Pair>; player: Pair } = {
  bot: {
    chess: { win: { slot: 'hat', id: 'king' }, loss: { slot: 'hat', id: 'fallenKing' } },
    chicken: { win: { slot: 'hat', id: 'eggCrown' }, loss: { slot: 'hat', id: 'friedEgg' } },
  },
  player: { win: { slot: 'glasses', id: 'checkered' }, loss: { slot: 'shoes', id: 'checkered' } },
}
export function chessPrize(mode: ChessMode, rival: ChessRival, outcome: ChessOutcome): Piece | null {
  if (outcome === 'draw') return null
  return (rival === 'bot' ? CHESS_PRIZES.bot[mode] : CHESS_PRIZES.player)[outcome]
}
/** A match ended for a player of this browser: its piece, with the ceremony, if she does not have it yet. */
export function winChessPrize(mode: ChessMode, won: { rival: ChessRival; outcome: ChessOutcome }) {
  const piece = chessPrize(mode, won.rival, won.outcome)
  return !!piece && winPiece(piece)
}
