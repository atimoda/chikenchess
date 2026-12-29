// The week's ranking of the matches between players at the Pátio's chess tables (docs/mechanics/patio/chess-ranking.md).
// Each browser tells the match of its own account; the database gives the points when the two agree
// (supabase/migrations/202612280004_chess_ranking.sql).
import type { ChessOutcome } from '../pigchicken/chess-table'
import { getOnlineClient, onlineRpc } from './client'

export type RankingRow = { name: string; points: number; me: boolean }
/** How many names the board has room for (the database sends as many). */
export const RANKING_ROWS = 5

export function cleanRanking(raw: unknown): RankingRow[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((r: Partial<RankingRow> | null) => r && typeof r.name === 'string' && typeof r.points === 'number' && r.points > 0
    ? [{ name: r.name, points: Math.round(r.points), me: r.me === true }] : []).slice(0, RANKING_ROWS)
}

/** Tells how a match ended for this account. rival: the other player's account. */
export async function reportChessDuel(duel: { id: string; rival: string; outcome: ChessOutcome }) {
  if (!getOnlineClient()) return
  try { await onlineRpc('online_chess_result', { p_match: duel.id, p_rival: duel.rival, p_outcome: duel.outcome }) }
  catch (e) { console.warn('chess ranking', e) }
}

/** The best of this week, the first one first (null: the database could not say). */
export async function loadChessRanking(): Promise<RankingRow[] | null> {
  if (!getOnlineClient()) return null
  try { return cleanRanking(await onlineRpc('online_chess_ranking')) } catch { return null }
}
