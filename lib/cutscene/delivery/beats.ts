// The seconds at which things happen in "A entrega", scene by scene: what the picture, the sound and the tests share.
// While the waltz plays a scene lasts whole bars of it (3/4 at 156 beats a minute), so that every cut falls on a downbeat.
export const BAR = 180 / 156

/** Its sound (scripts/cutscene-sound/delivery.ts writes it). */
export const TRACK = '/samples/cutscene-delivery-v2/a-entrega.mp3'
/** The scenes, in their order, and how long each one is. */
export const LONG = { windows: 16 * BAR, ride: 10 * BAR, town: 6 * BAR, road: 10 * BAR, doorbell: 13 * BAR, pistol: 8 * BAR, eyes: 11 * BAR, drive: 16 * BAR, opening: 7.5 * BAR } as const
/** 1. The stable, the coop and the warm room, in one go along the front of the house. */
export const WINDOWS = { hen: .3, first: .6, second: 1.05, clock: 1.5, pours: 2.7, full: 4.5, kernel: 5.35, growls: 6.05, puddle: 9.55, shakes: 10.15, bursts: 17.5, flash: 16.35, thunder: 16.7, rings: 17.3 } as const
/** 2. Chi is the last one out; Ken gets in too; the engine starts at the third try. */
export const RIDE = { flips: .5, lifts: 1.75, lands: 2.75, latch: 3.3, belt: 3.75, peeks: 1.5, dashes: 3.55, hops: 4.45, boards: 5.1, cab: 4.5 * BAR, tries: [5.75, 6.75, 7.7], catches: 7.95, lamp: 8.15, tucks: 6.15, leaves: 7.5 * BAR + .35, steps: 9.45, stops: 10.5, trots: 5 } as const
/** 3. The yellow sign at the entrance of Dortmund: the tractor's lights find it, the tractor goes by. */
export const TOWN = { lights: .55, passes: 1.75, crow: 1.55, dark: 2.6, flash: 5.05, thunder: 5.6 } as const
/** 4. What Chi sees between the slats, and Chi seeing it: how many bars each shot lasts. The conductor turns his face at
 * `turns`; at `all` every head follows the tractor. */
export const ROAD = { cuts: [0, 3, 4, 7, 8, 9, 10].map(n => n * BAR), turns: 6.55, gasps: 7.6, all: 9 * BAR + .25, out: 11.1 } as const
/** 5. The doorbell, told by shadows. At `ground` the camera goes down to the doorstep, and does not cut again until the pistol is safe. */
export const DOOR = { stops: 1.35, enters: 1.75, stands: 3.35, hat: 3.75, comb: 4.75, bell: 5 * BAR, ding: 6.1, dong: 6.72, back: 6.5 * BAR, creaks: 8.1, opens: 8.28, host: 8.63, offers: 9.13, leans: 9.63, bite: 10.63, draws: 10.98, ground: 10 * BAR } as const
/** 5 and 6, from that second on: hen, hat and pistol leave the light; Chi's neck goes for it, twice; it does not fit
 * between the slats; and someone in a top hat comes to see what that was. */
export const GROUND = {
  flees: .1, falls: .2, slides: .74, rests: 2.15, looks: 2.5, cut: 3 * BAR,
  peeks: 3.95, short: 5, checks: 5.4, breath: 5.8, bites: 6.8, clank: 7.45, turns: 7.6, leaves: 8.25, tries: [8.35, 8.75], squints: 8.95, tilts: 9.3, inside: 9.75, comes: 8.95, stops: 11.35, more: [11.6, 12],
} as const
/** 7. Down the street the lamps come back, one by one, and nearer; then a single shot at the glass of the cab, from Chi's
 * side: whoever is asleep in there has teeth. */
export const EYES = {
  gate: [.32, .56], lamps: [.12, .95, 1.5, 2.05], glass: 2.5 * BAR, steel: [3.12, 3.34], lets: 3.6, taps: [3.92, 4.07, 4.22], rises: 4, yawns: 4.45, sees: 5.2, licks: 5.95, wipes: [7.2, 7.55], crowd: 7.8,
  road: 8.55, wing: 9.25, back: 10.05, slam: 10.6, paw: 10.98, nods: 11.5, goes: 11.95,
} as const
/** 8. Ken drives. In the cab; along the street, where the waltz has something to run over on every beat (`first`: the
 * second of the first of them); from above, round the conductor; and what is left of it. */
const BEAT = BAR / 3
export const CHASE = {
  key: .34, catches: .62, grabs: .84, looks: 1.02, leg: 1.2, slaps: [1.3, 1.5, 1.72], jumps: 1.98, lands: 2.3, pops: 2.66, downs: 2.94, again: 3.24,
  street: 3 * BAR, first: 3 * BAR, beat: BEAT, beats: 11, poster: 3 * BAR + 6.35 * BEAT, swerves: 3 * BAR + 9.7 * BEAT,
  plaza: 7 * BAR, crash: 12 * BAR,
} as const
/** 8, from above, in seconds since `CHASE.plaza`: the tractor skids round the conductor and its wheels write a clef on
 * the rails (`skids` to `written`); hats come down where the first notes of the waltz are (two beats, one, two, one); it
 * all stands still, lit by a flash that does not end, until he cuts. */
export const ABOVE = {
  long: 5 * BAR, beat: BEAT, lights: .5 * BEAT, skids: 3 * BEAT, written: 9.6 * BEAT, turned: 11.1 * BEAT, gone: 13.5 * BEAT,
  hats: [6 * BEAT, 8 * BEAT, 9 * BEAT, 11 * BEAT], sharp: 4 * BEAT, glows: 12 * BEAT, cuts: 14.45 * BEAT,
} as const
/** 8 and 9, the end: one shot in the first street of the playground, from the crash to the frame the game starts from.
 * Seconds since `CHASE.crash`; between `slow` and `real` time nearly stops. */
export const CRASH = {
  hits: .16, slow: .34, real: 1.62, lands: 1.86, rests: 2.25, note: 2.64, lamp: 2.84, latch: 3.2, falls: 3.44, ramp: 3.78,
  hens: [4.04, 4.54, 4.78], steps: [4.98, 5.24, 5.78, 6.04], hat: 5.12,
  rail: 5.94, leaps: 6.4, ken: 6.84, shakes: 7.04, lights: 7.54, asks: 7.92, goes: 8.32,
  eggs: [9.02, 9.34, 9.54, 9.76], gets: 9.84, turns: 10.04, cracks: [10.42, 10.56, 10.66, 10.74], pops: [10.68, 10.82, 10.92, 11.02], faces: 11.66,
  dry: [3.4, 9], settles: 12.7, opens: 12.1, ends: 11.5 * BAR,
} as const
