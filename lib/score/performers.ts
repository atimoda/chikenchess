// One arrangement per stage, one part per musician. Only include pieces the cast can play.
import type { ScoreId } from './catalog'
import type { FixtureId } from './fixtures'

export type Choice = ScoreId | 'random'
export type Performer = {
  id: string
  breed: string
  parts: Partial<Record<ScoreId, { part: string; fixture: FixtureId }>>
}
export type Stage = { score: Choice; volume: number; rest: number; performers: Performer[] }

export const STAGES: Record<'globe', Stage> = {
  globe: {
    score: 'random', volume: 1.6, rest: 12,
    performers: [{
      id: 'globe-organist', breed: 'angola',
      parts: {
        'bach-bwv853': { part: 'organ', fixture: 'organ' },
        'scriabin-op16-4': { part: 'piano', fixture: 'piano' },
        'chopin-op28-4': { part: 'piano', fixture: 'piano' },
        'burgmuller-op100-2': { part: 'piano', fixture: 'piano' },
        'schumann-op15-1': { part: 'piano', fixture: 'piano' },
        'tchaikovsky-op39-1': { part: 'piano', fixture: 'piano' },
        'tchaikovsky-op39-16': { part: 'piano', fixture: 'piano' },
      },
    }],
  },
}

export function repertoire(stage: Stage): ScoreId[] {
  const ids = Object.keys(stage.performers[0].parts) as ScoreId[]
  return ids.filter(id => stage.performers.every(p => p.parts[id]))
}

export function chooseScore(ids: ScoreId[], choice: Choice, previous?: ScoreId): ScoreId {
  if (choice !== 'random' && ids.includes(choice)) return choice
  const pool = ids.length > 1 ? ids.filter(id => id !== previous) : ids
  return pool[Math.floor(Math.random() * pool.length)]
}
