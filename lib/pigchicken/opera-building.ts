// The Casa de ópera's building (docs/mechanics/patio/opera.md): its places, and what of it is solid. Two outlines hold
// whoever is inside from every side: the walls, roofs and ceilings in one piece, with the way in and the stage door left
// open, and the stage with its steps. Between them, floors to stand on that nobody bumps into from below: the gold line
// round the hall, which goes on from the foyer's upper floor, the boxes, the pedestal of the stage's frame, the awning.
// Pixels of the element, from its top-left corner, y down; what is called high is counted from its floor, up.
import { outlineTops } from './box-tops'

type P = [x: number, y: number]
export const OPERA_SIZE = { w: 3600, h: 1160 } as const
export const OPERA_HALL = { l: 860, r: 2640 } as const
export const OPERA_STAGE = { l: 2760, r: 3480, h: 84 } as const
/** Where the zombies come in: the hall's own door and the three between the rows. */
export const OPERA_DOORS = [900, 1345, 1755, 2165] as const
/** One of those doors: half its width and its height, and how much its frame adds to them. */
export const OPERA_DOORWAY = { half: 48, high: 186, frame: 12 } as const
export const OPERA_BOXES = [1140, 1550, 1960, 2370].map(x => ({ x, y: 590 }))
export const OPERA_PODIUM = 2990
/** The walls, as the outline has them: their faces' x, and the y of the ceilings. */
export const OPERA_WALLS = {
  front: [30, 46], divider: [844, 876], frame: [2606, 2666], tower: 2600, back: [3480, 3570],
  roof: [404, 444], eaves: 14, loft: [130, 176],
} as const
/** How high the openings are: the way in, the hall's two (one over the other), the frame's, the stage door's. */
export const OPERA_GATES = { front: 236, divider: 400, frame: 690, stage: 170 } as const
/** The gold line and the foyer's upper floor: over the reach of any zombie. */
export const OPERA_LEDGE = { l: 690, r: OPERA_WALLS.frame[0], high: 232, thick: 16 } as const
/** The foyer's stair, from its foot to the upper floor. It begins a little over the ground: whoever walks by goes on
 *  under it to the hall, and Up with the direction (or a jump) takes it. */
export const OPERA_STAIR = { l: 400, r: OPERA_LEDGE.l, from: 10 } as const
/** The box office's window: whoever stands behind it is seen only through it (heights from the floor). */
export const OPERA_BOOTH = { l: 226, r: 350, sill: 78, top: 176 } as const
/** A box's parapet: half its width, its top and its bottom. */
export const OPERA_PARAPET = { half: 130, high: 554, low: 452 } as const
/** The gold plate of what holds each box up: a step between the gold line and the box's rail. */
export const OPERA_BRACKET = { half: 92, high: 396 } as const
export const OPERA_PEDESTAL = { l: 2592, r: 2680, high: 158 } as const
export const OPERA_AWNING = { l: -230, r: 214, high: 264, thick: 22 } as const
/** The landing behind the stage door, and where its steps meet the ground. */
export const OPERA_LANDING = { r: 3640, foot: 3766 } as const

const H = OPERA_SIZE.h, W = OPERA_WALLS
const arc = (from: number, span: number, y: number, rise: number) => (x: number) => { const t = (x - from) / span; return y - rise * t * (1 - t) }
/** The copper shell and, under it, the hall's vault, by x. */
export const operaShell = arc(540, 2420, 620, 2100)
export const operaVault = arc(OPERA_HALL.l, OPERA_HALL.r - OPERA_HALL.l, 462, 1116)
/** Where the shell comes down to the foyer's roof. */
export const OPERA_SPRING = 540 + 2420 * (1 - Math.sqrt(1 - 4 * (620 - W.roof[0]) / 2100)) / 2
const along = (curve: (x: number) => number, from: number, to: number, n: number): P[] => Array.from({ length: n + 1 }, (_, i) => { const x = from + (to - from) * i / n; return [x, curve(x)] })

/** The walls, the roofs and the ceilings, one solid outline. */
export const operaShellOutline = (): P[] => [
  [W.front[0], H - OPERA_GATES.front], [W.front[0], W.roof[1]], [W.eaves, W.roof[1]], [W.eaves, W.roof[0]],
  ...along(operaShell, OPERA_SPRING, W.tower, 22),
  [W.tower, W.loft[0]], [W.back[1], W.loft[0]], [W.back[1], H - OPERA_STAGE.h - OPERA_GATES.stage], [W.back[0], H - OPERA_STAGE.h - OPERA_GATES.stage],
  [W.back[0], W.loft[1]], [W.frame[1], W.loft[1]], [W.frame[1], H - OPERA_GATES.frame], [W.frame[0], H - OPERA_GATES.frame],
  ...along(operaVault, W.frame[0], W.divider[1], 20),
  [W.divider[1], H - OPERA_GATES.divider], [W.divider[0], H - OPERA_GATES.divider], [W.divider[0], W.roof[1]],
  [W.front[1], W.roof[1]], [W.front[1], H - OPERA_GATES.front],
]
/** The steps, the stage and the landing with its own steps, one solid outline. */
export const operaStageOutline = (): P[] => [
  [OPERA_HALL.r, H], [OPERA_STAGE.l, H - OPERA_STAGE.h], [OPERA_LANDING.r, H - OPERA_STAGE.h], [OPERA_LANDING.foot, H],
]
const level = (l: number, r: number, high: number): P[] => [[l, H - high], [r, H - high]]
/** What holds her and lets her through from below. hung: floors one also hangs under (the stair with the gold line in one
 *  piece, the awning, the boxes' rails and brackets) · plain: the pedestal · sides: the boxes' own, to climb. */
export const operaFloors = () => ({
  hung: [
    [[OPERA_STAIR.l + (OPERA_STAIR.r - OPERA_STAIR.l) * OPERA_STAIR.from / OPERA_LEDGE.high, H - OPERA_STAIR.from], ...level(OPERA_LEDGE.l, OPERA_LEDGE.r, OPERA_LEDGE.high)],
    // (only outside: over the door it goes on into the foyer as a mere ornament)
    level(OPERA_AWNING.l, OPERA_WALLS.front[0], OPERA_AWNING.high),
    ...OPERA_BOXES.flatMap(({ x }) => [OPERA_PARAPET, OPERA_BRACKET].map(({ half, high }) => level(x - half, x + half, high))),
  ] as P[][],
  plain: [level(OPERA_PEDESTAL.l, OPERA_PEDESTAL.r, OPERA_PEDESTAL.high)],
  sides: OPERA_BOXES.flatMap(({ x }) => [-1, 1].map((k): P[] => [[x + k * OPERA_PARAPET.half, H - OPERA_PARAPET.high], [x + k * OPERA_PARAPET.half, H - OPERA_PARAPET.low]])),
})
/** Those floors as the engine reads them (data-chicken-line and its like), from the corner (OPERA_AWNING.l, 0). */
export function operaLines() {
  const text = (lines: P[][]) => lines.map(line => line.map(([x, y]) => `${+(x - OPERA_AWNING.l).toFixed(1)},${+y.toFixed(1)}`).join(' ')).join('|'), { hung, plain, sides } = operaFloors()
  return { hung: text(hung), plain: text(plain), sides: text(sides) }
}
/** Its floors that lie flat, each with its thickness. */
export const operaShelves = () => { const { hung, plain } = operaFloors(); return [...hung, ...plain].map(line => { const [[l, y], [r]] = line.slice(-2); return { x: l, y, w: r - l, h: OPERA_LEDGE.thick } }) }
/** The same walls piece by piece, for what flies: shots, notes and things thrown. */
export function operaPieces(): P[][] {
  const rect = (l: number, t: number, r: number, b: number): P[] => [[l, t], [r, t], [r, b], [l, b]], [a, z] = [W.divider[1], W.frame[0]], n = 9
  return [
    rect(W.front[0], W.roof[1], W.front[1], H - OPERA_GATES.front), rect(W.divider[0], W.roof[1], W.divider[1], H - OPERA_GATES.divider),
    [[W.eaves, W.roof[0]], [OPERA_SPRING, W.roof[0]], [a, operaShell(a)], [a, W.roof[1]], [W.eaves, W.roof[1]]],
    ...Array.from({ length: n }, (_, i) => { const l = a + (z - a) * i / n, r = a + (z - a) * (i + 1) / n; return [[l, operaShell(l)], [r, operaShell(r)], [r, operaVault(r)], [l, operaVault(l)]] as P[] }),
    rect(W.tower, W.loft[0], W.frame[1], H - OPERA_GATES.frame), rect(W.frame[1], W.loft[0], W.back[0], W.loft[1]), rect(W.back[0], W.loft[0], W.back[1], H - OPERA_STAGE.h - OPERA_GATES.stage),
  ]
}

/** The floor's height at a place of it: the steps go up to the stage. */
export function operaFloor(x: number) {
  if (x <= OPERA_HALL.r) return 0
  return x >= OPERA_STAGE.l ? OPERA_STAGE.h : OPERA_STAGE.h * (x - OPERA_HALL.r) / (OPERA_STAGE.l - OPERA_HALL.r)
}
/** How high the ceiling is over that floor's level: over it is the roof, outside. */
export function operaCeiling(x: number) {
  if (x < W.divider[0]) return H - W.roof[1]
  if (x < W.divider[1]) return OPERA_GATES.divider
  if (x < W.frame[0]) return H - operaVault(x)
  if (x < W.frame[1]) return OPERA_GATES.frame
  return x < W.back[0] ? H - W.loft[1] : OPERA_STAGE.h + OPERA_GATES.stage
}
/** Every height something may rest at, at a place of it (px over its floor). */
export function operaTops(x: number): number[] {
  const { hung, plain } = operaFloors()
  const lines = [...hung, ...plain].flatMap(line => line.slice(1).flatMap(([bx, by], i) => { const [ax, ay] = line[i]; return x >= ax && x <= bx ? [ay + (by - ay) * (x - ax) / (bx - ax)] : [] }))
  return [...outlineTops(operaStageOutline(), x), ...lines, ...operaPieces().flatMap(p => outlineTops(p, x))].map(y => H - y)
}
