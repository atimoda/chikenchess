// "Aplica um golpe a cada flick do arraste": one drag's flicks and the pieces of the drawing waiting to be blows. The
// Parquinho and the globe record the drawing; this says when a piece of it is a blow, in order, and whether the wing
// stays out between them. No engine here: `ready` is the combat's `drawnReady`.
import { flickEnd, type DrawnTime } from './swing'

export type DrawnSample = { t: number; a: number; x: number; y: number }
// time: how long the piece may take; drag: the drag it was drawn in (two drags never join in one blow)
export type FlickPiece = { samples: DrawnSample[]; time?: DrawnTime; drag: number }

export function createFlickDrag() {
  let cut = 0, gave = false, drag = 0
  let queue: FlickPiece[] = []
  // a piece that comes while another of the same drag still waits joins it, so the blows catch up instead of piling up
  const add = (samples: DrawnSample[], time?: DrawnTime) => {
    const last = queue[queue.length - 1]
    if (last?.drag === drag) last.samples.push(...samples.slice(1))
    else queue.push({ samples, time, drag })
  }
  return {
    /** a new drag: its drawing is empty */
    start() { if (gave || cut) drag++; cut = 0; gave = false },
    /** the drag held, one frame more: a flick that just ended makes its piece a blow */
    hold(drawing: readonly DrawnSample[], time: DrawnTime) {
      const end = flickEnd(drawing, cut)
      if (end === null) return
      add(drawing.slice(cut, end + 1), time)
      cut = end; gave = true
    },
    /** let go after a flick: what is left since the last one is the last blow */
    finish(drawing: readonly DrawnSample[], time: DrawnTime) {
      if (gave && drawing.length - cut > 1) add(drawing.slice(cut), time)
    },
    /** the next piece to play, once the move before it is over */
    next(ready: boolean) { return ready ? queue.shift() ?? null : null },
    clear() { queue = [] },
    /** the piece not played yet (the preview's line) */
    rest: (drawing: readonly DrawnSample[]) => drawing.slice(cut),
    /** whether a flick of this drag was already a blow (letting go is no click then) */
    get gave() { return gave },
    /** the wing stays where the last blow ended: a drag that already gave one is still held, or a piece waits */
    out: (held: boolean) => (held && gave) || queue.length > 0,
  }
}
