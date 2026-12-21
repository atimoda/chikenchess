import type { MatchPower } from './chess-powers'
import type { Chess, Square } from 'chess.js'

export const MULLIGAN_ANIMATION_MS = 360
export const MULLIGAN_PREVIEW_DURATION_MS = MULLIGAN_ANIMATION_MS * 2
export const POWER_RELEASE_MS = 320

export interface MulliganPreviewMove {
  piece: string
  currentSquare: Square
  targetSquare: Square
  /** Piece captured by this move, shown back on its square while previewing. */
  captured?: { piece: string; square: Square }
}

type PreviewSourceMove = { color: string; piece: string; from: Square; to: Square; promotion?: string; captured?: string; flags: string }

function toPreviewMove(move: PreviewSourceMove): MulliganPreviewMove {
  const preview: MulliganPreviewMove = {
    piece: `${move.color}${(move.promotion ?? move.piece).toUpperCase()}`,
    currentSquare: move.to,
    targetSquare: move.from,
  }
  if (move.captured) {
    const capturedColor = move.color === 'w' ? 'b' : 'w'
    // En passant removes the pawn beside the mover, not the one on the destination square.
    const square = (move.flags.includes('e') ? `${move.to[0]}${move.from[1]}` : move.to) as Square
    preview.captured = { piece: `${capturedColor}${move.captured.toUpperCase()}`, square }
  }
  return preview
}

/** Ease-in-out (cubic easing) for the Mulligan ghost preview, providing a distinct, smooth acceleration from rest and deceleration into destination. */
export function mulliganGhostEaseInOut(progress: number): number {
  if (progress <= 0) return 0
  if (progress >= 1) return 1
  return progress < 0.5
    ? 4 * progress * progress * progress
    : 1 - Math.pow(-2 * progress + 2, 3) / 2
}

/** Resolves moves to undo and their ghost copies for offline match (1 move during AI thinking, 2 moves on player turn). */
export function getOfflineMulliganPreviewMoves(game: Chess): MulliganPreviewMove[] {
  const history = game.history({ verbose: true })
  if (history.length === 0) return []
  const isAiThinking = history.length % 2 !== 0
  const stepsToUndo = isAiThinking ? 1 : 2
  if (history.length < stepsToUndo) return []
  const undoneMoves = history.slice(-stepsToUndo)
  return undoneMoves.map(toPreviewMove)
}

/** Resolves moves to undo and their ghost copies for online match from player's last move onward. */
export function getOnlineMulliganPreviewMoves(
  game: Chess,
  actions: Array<{ kind: string; color?: string }>,
  color: 'w' | 'b'
): MulliganPreviewMove[] {
  const index = actions.findLastIndex(a => a.kind === "move" && a.color === color)
  if (index < 0) return []
  const moveActionsCount = actions.slice(index).filter(a => a.kind === "move").length
  const history = game.history({ verbose: true })
  if (history.length < moveActionsCount) return []
  const undoneMoves = history.slice(-moveActionsCount)
  return undoneMoves.map(toPreviewMove)
}

export function animateInsufficientEggs(counter: HTMLElement | null) {
  counter?.animate([
    { transform: 'translateX(0)', boxShadow: '0 0 0 rgba(248,113,113,0)' },
    { transform: 'translateX(-4px)', boxShadow: '0 0 14px rgba(248,113,113,.55)' },
    { transform: 'translateX(4px)' },
    { transform: 'translateX(-3px)' },
    { transform: 'translateX(3px)' },
    { transform: 'translateX(0)', boxShadow: '0 0 0 rgba(248,113,113,0)' },
  ], { duration: 360, easing: 'ease-in-out' })
}

/** Match the CSS ease-in-out used by the Mulligan card (cubic-bezier .42,0,.58,1). */
export function mulliganProgress(progress: number): number {
  if (progress <= 0 || progress >= 1) return progress
  let low = 0, high = 1
  for (let i = 0; i < 16; i++) {
    const t = (low + high) / 2
    const x = 3 * (1 - t) ** 2 * t * .42 + 3 * (1 - t) * t ** 2 * .58 + t ** 3
    if (x < progress) low = t
    else high = t
  }
  const t = (low + high) / 2
  return 3 * (1 - t) * t ** 2 + t ** 3
}

/** Presentation follows forward play; history restoration/reconnection never cracks old powers. */
export function releasedPowers(previous: MatchPower[], current: MatchPower[], previousPly: number, ply: number): MatchPower[] {
  if (ply <= previousPly) return []
  const live = new Set(current.map(power => power.id))
  return previous.filter(power => !live.has(power.id))
}

/** Each Mulligan (one Undo) costs this many golden eggs, also when chained from the move history. */
export const HISTORY_MULLIGAN_STEP_COST = 2
/** One half-move of the main board walking back (or forward) while a history move is hovered. */
export const HISTORY_PREVIEW_STEP_MS = 150
/** Flight of the Mulligan card between the hand and the hovered move, and back. */
export const HISTORY_CARD_FLIGHT_MS = 420

export interface HistoryMulliganPlan {
  /** Half-moves left on the board once the chained Mulligans are done. */
  targetPly: number
  /** Mulligans (Undos) needed: one for each own move from `targetPly` onward. */
  steps: number
  cost: number
}

/**
 * Where a Mulligan chained from the move history lands. Each Mulligan undoes the player's last move
 * (with the reply after it), so the game always stops on the player's turn: an own move is undone with
 * everything after it; an opponent move stays on the board and only what follows it is undone.
 * `colors` lists the color of each half-move of the history, in order.
 */
export function historyMulliganPlan(colors: readonly string[], index: number, own: 'w' | 'b'): HistoryMulliganPlan | null {
  if (!Number.isInteger(index) || index < 0 || index >= colors.length) return null
  const targetPly = colors[index] === own ? index : index + 1
  let steps = 0
  for (let ply = targetPly; ply < colors.length; ply++) if (colors[ply] === own) steps++
  return { targetPly, steps, cost: steps * HISTORY_MULLIGAN_STEP_COST }
}

/** Length of a quarter note at `bpm`, the pace of a chained Mulligan. */
export function quarterNoteMs(bpm: number): number {
  const safe = Number.isFinite(bpm) && bpm > 0 ? Math.min(400, Math.max(20, bpm)) : 120
  return 60000 / safe
}
