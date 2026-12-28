// The scores of the game, fetched when somebody plays them. A new one: a recipe in data/scores/source/, then
// `node scripts/score-from-midi.cjs <recipe>` and a line here.
import type { Score } from './score'

const SCORES = {
  'bach-bwv853': () => import('@/data/scores/bach-bwv853.json'),
}
export type ScoreId = keyof typeof SCORES
export const loadScore = async (id: ScoreId): Promise<Score> => (await SCORES[id]()).default as unknown as Score
