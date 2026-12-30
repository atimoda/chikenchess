// Small, synchronous work index. Load the notes of an arrangement only when it is selected.
import works from '../../data/scores/works.json'
import type { Score } from './score'

export const WORKS = works
export type WorkId = keyof typeof WORKS

export const SCORES = {
  'bach-bwv853': { workId: 'bach-bwv853', load: () => import('../../data/scores/bach-bwv853.json') },
  'scriabin-op16-4': { workId: 'scriabin-op16-4', load: () => import('../../data/scores/scriabin-op16-4.json') },
} as const satisfies Record<string, { workId: WorkId; load: () => Promise<unknown> }>

export type ScoreId = keyof typeof SCORES
export const loadScore = async (id: ScoreId): Promise<Score> => (await SCORES[id].load()).default as unknown as Score
export const workOf = (id: ScoreId) => WORKS[SCORES[id].workId]
