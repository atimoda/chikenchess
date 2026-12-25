// The seconds at which things happen in "A entrega", scene by scene: what the picture, the sound and the tests share.
// While the waltz plays a scene lasts whole bars of it (3/4 at 156 beats a minute), so that every cut falls on a downbeat.
export const BAR = 180 / 156

export const LONG = { windows: 16 * BAR, ride: 10 * BAR, town: 6 * BAR, road: 10 * BAR, doorbell: 12 * BAR, pistol: 7 * BAR, eyes: 10 * BAR, drive: 14 * BAR, opening: 6 * BAR } as const
/** 1. The stable, the coop and the warm room, in one go along the front of the house. */
export const WINDOWS = { hen: .3, first: .6, second: 1.05, clock: 1.5, pours: 2.7, full: 4.5, kernel: 5.35, growls: 6.05, puddle: 9.55, shakes: 10.15, bursts: 17.5, flash: 16.35, thunder: 16.7, rings: 17.3 } as const
/** 2. Chi is the last one out; Ken gets in too; the engine starts at the third try. */
export const RIDE = { flips: .5, lifts: 1.75, lands: 2.75, latch: 3.3, belt: 3.75, peeks: 1.5, dashes: 3.55, hops: 4.45, boards: 5.1, cab: 4.5 * BAR, tries: [5.75, 6.75, 7.7], catches: 7.95, lamp: 8.15, tucks: 6.15, leaves: 7.5 * BAR + .35, steps: 9.45, stops: 10.35 } as const
/** 3. The yellow sign at the entrance of Dortmund: the tractor's lights find it, the tractor goes by. */
export const TOWN = { lights: .55, passes: 1.75, crow: 1.55, dark: 2.6, flash: 5.05, thunder: 5.6 } as const
/** 4. What Chi sees between the slats, and Chi seeing it: how many bars each shot lasts. The conductor turns his face at
 * `turns`; at `all` every head follows the tractor. */
export const ROAD = { cuts: [0, 3, 4, 7, 8, 9, 10].map(n => n * BAR), turns: 6.55, gasps: 7.6, all: 9 * BAR + .25, out: 11.1 } as const
/** 5. The doorbell, told by shadows; then, at ground level, the hat and the pistol. */
export const DOOR = { stops: 1.35, enters: 1.75, stands: 3.35, hat: 3.75, comb: 4.75, bell: 5 * BAR, ding: 6.05, dong: 6.62, back: 6 * BAR, creaks: 7.55, opens: 7.7, host: 8.05, offers: 8.55, leans: 9.05, bite: 10.05, draws: 10.4, ground: 9.5 * BAR, falls: 11.2, flees: 11.05, slides: 11.35, rests: 12.75, settles: 12.95 } as const
