import { ABOVE, CHASE, CRASH, DOOR, GROUND, TRACK } from '../../lib/cutscene/delivery/beats'
import { effects } from './delivery-effects'
import { AT, music } from './delivery-music'
import { engine, weather } from './delivery-weather'
import type { Track } from './tracks'

const Q = AT.drive, V = AT.above, X = AT.crash, G = AT.ground, B = AT.doorbell + DOOR.bite
export const delivery: Track = {
  file: `public${TRACK}`, seconds: 128,
  write: d => { music(d); weather(d); engine(d); effects(d) },
  // the conductor's left hand: what is near is not much louder than what is far, but it is
  levels: {
    music: [[0, 1.3], [11.7, 1.3], [13.4, 1], [18.3, 1], [18.5, 1.3], [AT.road - .1, 1.2], [AT.road, 1], [AT.doorbell, 1.2], [B - .1, 1.2], [B, .8], [B + 1, .9], [G + 2, 1.2], [G + GROUND.short - .7, .75], [G + GROUND.leaves, .75], [G + GROUND.comes, 1.1], [AT.eyes, 1], [Q + CHASE.lands - .1, 1], [Q + CHASE.lands, .8], [V + ABOVE.hats[0] - .2, .8], [V + ABOVE.hats[0], .58], [X, .58], [X + CRASH.slow, 1], [X + 8, 1.2], [X + 11, 1.5]],
    ambience: [[0, 1.2], [AT.road, 1.1], [AT.doorbell, 1.2], [Q, 1], [X, 1], [X + 9, 1.4]],
  },
}
