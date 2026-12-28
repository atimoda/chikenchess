// Who plays which score, and where (docs/mechanics/scores.md): each performer is an NPC seated at an instrument, with
// one part of one piece. A piece with several instruments is several performers of the same `score`, each with its
// `part`; those of one `stage` play together.
import type { ScoreId } from './catalog'
import type { FixtureId } from './fixtures'

export type Performer = {
  id: string
  // the place: 'globe' is the ground of the home screen, to the right of the Cofre
  stage: 'globe'
  // the chicken (a ready look: LOOK_ART.breedLook), the instrument it sits at and the part it plays
  breed: string
  fixture: FixtureId
  part: string
}
export type Stage = { score: ScoreId; volume: number; rest: number; performers: Performer[] }

// volume: over the Ambiente volume; rest: seconds of silence before the piece starts again
export const STAGES: Record<Performer['stage'], Stage> = {
  globe: {
    score: 'bach-bwv853', volume: 1.6, rest: 12,
    performers: [{ id: 'globe-organist', stage: 'globe', breed: 'polonesa', fixture: 'organ', part: 'organ' }],
  },
}
