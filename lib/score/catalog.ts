// Small, synchronous work index. Load the notes of an arrangement only when it is selected.
import works from '../../data/scores/works.json'
import type { Score } from './score'

export const WORKS = works
export type WorkId = keyof typeof WORKS

export const SCORES = {
  'bach-bwv853': { workId: 'bach-bwv853', load: () => import('../../data/scores/bach-bwv853.json') },
  'scriabin-op16-4': { workId: 'scriabin-op16-4', load: () => import('../../data/scores/scriabin-op16-4.json') },
  'chopin-op28-4': { workId: 'chopin-op28-4', load: () => import('../../data/scores/chopin-op28-4.json') },
  'burgmuller-op100-2': { workId: 'burgmuller-op100-2', load: () => import('../../data/scores/burgmuller-op100-2.json') },
  'schumann-op15-1': { workId: 'schumann-op15-1', load: () => import('../../data/scores/schumann-op15-1.json') },
  'tchaikovsky-op39-1': { workId: 'tchaikovsky-op39-1', load: () => import('../../data/scores/tchaikovsky-op39-1.json') },
  'tchaikovsky-op39-16': { workId: 'tchaikovsky-op39-16', load: () => import('../../data/scores/tchaikovsky-op39-16.json') },
} as const satisfies Record<string, { workId: WorkId; load: () => Promise<unknown> }>

export type ScoreId = keyof typeof SCORES
export const loadScore = async (id: ScoreId): Promise<Score> => (await SCORES[id].load()).default as unknown as Score
export const workOf = (id: ScoreId) => WORKS[SCORES[id].workId]
