// The Fábrica de mostarda's measures (docs/mechanics/patio/factory.md): three belts one over the other in a building
// cut open, eight machines standing behind them, the press at the end of the top one and the cabin over it all. In
// pixels from its left side and up from its floor. Pure, shared by what happens in it, what is solid and the drawing.
export const FACTORY_SIZE = { w: 2900, h: 1120 } as const
export type Floor = 0 | 1 | 2
/** The belts, from the ground up. way: where each one pulls (-1 left, 1 right; the top one goes with Pig). */
export const FACTORY_BELTS = [
  { l: 300, r: 2540, high: 90, way: -1 },
  { l: 260, r: 2540, high: 420, way: 1 },
  { l: 260, r: 2440, high: 750, way: 0 },
] as const
export const BELT_THICK = 26
export type MachineId = 'stamp' | 'rollers' | 'press' | 'clock' | 'lamps' | 'valve' | 'compressor' | 'whistle'
/** The machines in the order she meets them: up the building, against each belt. x: its middle; opens: the beats of
 *  the bar its mouth opens on; win: how long before and after the beat a note still gets in (s). */
export const FACTORY_MACHINES: readonly { id: MachineId; floor: Floor; x: number; opens: readonly number[]; win: number }[] = [
  { id: 'stamp', floor: 0, x: 760, opens: [1, 3], win: 0.17 },
  { id: 'rollers', floor: 0, x: 1420, opens: [0, 1.5, 3], win: 0.17 },
  { id: 'press', floor: 0, x: 2120, opens: [0, 2], win: 0.17 },
  { id: 'clock', floor: 1, x: 2080, opens: [2], win: 0.2 },
  { id: 'lamps', floor: 1, x: 1400, opens: [0, 1.5, 3], win: 0.15 },
  { id: 'valve', floor: 1, x: 760, opens: [0.5, 2.5], win: 0.17 },
  { id: 'compressor', floor: 2, x: 980, opens: [0], win: 0.28 },
  { id: 'whistle', floor: 2, x: 1720, opens: [3.5], win: 0.2 },
]
/** A machine's body, and its mouth: how high over its belt and how near a note has to pass. */
export const MACHINE = { half: 105, high: 235, mouth: 128, reach: 52, lever: 78, teeth: 4 } as const
export const machineAt = (i: number) => { const m = FACTORY_MACHINES[i]; return { x: m.x, high: FACTORY_BELTS[m.floor].high } }
/** What the machines in time give: the press's lift, the clock's walkway and the valve's jet of steam. */
export const FACTORY_LIFT = { l: 2566, r: 2726, low: FACTORY_BELTS[0].high, top: FACTORY_BELTS[1].high } as const
export const FACTORY_WALKWAY = { l: 1640, r: 1930, high: 588 } as const
export const FACTORY_JET = { x: 420, half: 62, floor: 1 } as const
/** Where the press comes down (the lid of Pig's can), where Pig starts, and the cabin with whoever is in it. */
export const FACTORY_LID = 2350, FACTORY_START = 480
/** What goes to the press in front of Pig: where a cabbage drops on the belt, and the chute its can leaves by. */
export const FACTORY_FEED = 2120
export const FACTORY_CHUTE = { l: 2446, r: 2880, high: 744, drop: 110 } as const
/** The wheel that moves Pig's belt, on the wall behind it: each machine has a pipe to it. */
export const FACTORY_WHEEL = { x: 1350, high: 890, r: 78 } as const
export const FACTORY_CABIN = { x: 2700, high: 900 } as const
export const FACTORY_STEP = { l: 170, r: 300, high: 45 } as const

type P = [number, number]
/** Each machine's pipe, from its body to the wheel. */
export function factoryPipe(i: number): P[] {
  const m = FACTORY_MACHINES[i], k = FACTORY_MACHINES.filter((q, n) => q.floor === m.floor && n < i).length, { x, high, r } = FACTORY_WHEEL
  if (m.floor === 2) { const side = Math.sign(x - m.x); return [[m.x + side * (MACHINE.half - 10), high], [x - side * r, high]] }
  const top = FACTORY_BELTS[m.floor].high + MACHINE.high, duct = top + 24 + k * 11, up = 1172 + (m.floor * 3 + k) * 12, into = high - 40 + (m.floor * 3 + k) * 12 + (m.floor ? 8 : 0)
  return [[m.x, top - 10], [m.x, duct], [up, duct], [up, into], [x - r + 20, into]]
}
const text = (lines: P[][]) => lines.map(l => l.map(([x, high]) => `${x},${FACTORY_SIZE.h - high}`).join(' ')).join('|')
/** The floors that stay where they are, for the boneco to stand on (the lift and the walkway come and go). */
export const factoryFloors = (): P[][] => [
  ...FACTORY_BELTS.map((b): P[] => [[b.l, b.high], [b.r, b.high]]),
  [[FACTORY_STEP.l, FACTORY_STEP.high], [FACTORY_STEP.r, FACTORY_STEP.high]],
]
export const factoryLines = () => text(factoryFloors())
/** How high the floors under a point of it are. */
export const factoryTops = (x: number) => factoryFloors().filter(([a, b]) => x >= a[0] && x <= b[0]).map(l => l[0][1])
/** Where the lift is at a point of the song (beats): up in a bar, a wait, down in a bar, a wait. */
export function liftHigh(beat: number) {
  const f = ((beat % 12) + 12) % 12, ease = (u: number) => u * u * (3 - 2 * u)
  const u = f < 4 ? ease(f / 4) : f < 6 ? 1 : f < 10 ? 1 - ease((f - 6) / 4) : 0
  return FACTORY_LIFT.low + (FACTORY_LIFT.top - FACTORY_LIFT.low) * u
}
/** How far a belt that goes one length per beat has gone: it pulls in the first half of each beat, then rests. */
export function beltAt(beat: number) {
  const b = Math.floor(beat), f = beat - b
  return b + (f < 0.5 ? (1 - Math.cos(2 * Math.PI * f)) / 2 : 1)
}
