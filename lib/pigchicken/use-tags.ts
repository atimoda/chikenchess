// The labels that say what Usar does here ("E · Entrar pela porta", "E: pegar", an NPC's key...) are buttons too:
// each one says, as it is drawn, where it is in the world and whose Usar it is, and a click or a touch on it presses
// that player's Usar (components/pigchicken/parquinho.tsx). docs/mechanics/patio/use-labels.md
export type UseTagAction = "grab" | "melee"
/** by: the local player it is for; (x, y): its middle, w × h: its size, in world units. */
export type UseTag = { by: string; action: UseTagAction; x: number; y: number; w: number; h: number }

// around the label, px of the screen: a mouse's margin, and the least a finger gets on each side of the middle
const MOUSE_MARGIN = 4, FINGER_HALF = 22

const tags: UseTag[] = []
export const useTags: readonly UseTag[] = tags
/** Once a frame, before anything draws its label. */
export const clearUseTags = () => { tags.length = 0 }
/** A label of this frame, by its middle. */
export function addUseTag(by: string | undefined, x: number, y: number, w: number, h: number, action: UseTagAction = "grab") {
  if (!by || tags.some(t => t.by === by && t.action === action && t.x === x && t.y === y)) return
  tags.push({ by, action, x, y, w, h })
}
/** A line of text just drawn centred on x with its baseline at y (ctx still has its font). */
export const addTextTag = (ctx: { measureText: (s: string) => { width: number } }, by: string | undefined, text: string, x: number, y: number) =>
  addUseTag(by, x, y - 4, ctx.measureText(text).width, 16)

/** The label at a point of the world (zoom: px of the screen per world px): one that holds the point before one that
 *  is only near it, and of those the nearest. */
export function useTagAt(x: number, y: number, zoom: number, finger: boolean): UseTag | null {
  let best: UseTag | null = null, least = Infinity
  for (const t of tags) {
    const dx = Math.abs(x - t.x), dy = Math.abs(y - t.y)
    const reach = (half: number) => finger ? Math.max(half + MOUSE_MARGIN / zoom, FINGER_HALF / zoom) : half + MOUSE_MARGIN / zoom
    if (dx > reach(t.w / 2) || dy > reach(t.h / 2)) continue
    const out = Math.hypot(Math.max(0, dx - t.w / 2), Math.max(0, dy - t.h / 2)), score = out * 1e4 + Math.hypot(dx, dy)
    if (score < least) { least = score; best = t }
  }
  return best
}
