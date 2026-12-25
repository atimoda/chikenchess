// How a cutscene is put on its canvas: the scene of each second on the stage, and the stage in the window, as a band of
// its own proportion until the story opens it to the whole window.
import { STAGE, clamp01, lerp, sceneAt, smooth, type Ctx, type Cutscene } from './timeline'

/** Paints on the stage, `scale` canvas pixels per unit, over black. */
export function onStage(g: Ctx, scale: number, draw: (g: Ctx) => void) {
  g.setTransform(scale, 0, 0, scale, 0, 0)
  g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(0, 0, STAGE.w, STAGE.h)
  g.save()
  // (a canvas that ends where the stage does needs no edge: one more to work out for everything that is painted)
  if (g.canvas.width > STAGE.w * scale + 1 || g.canvas.height > STAGE.h * scale + 1) { g.beginPath(); g.rect(0, 0, STAGE.w, STAGE.h); g.clip() }
  draw(g)
  g.restore()
}
/** Draws the story's second `time`, cuts to black included. */
export function drawCutscene<Art>(g: Ctx, story: Cutscene<Art>, art: Art, time: number, scale: number) {
  const { scene, t, dark } = sceneAt(story.scenes, time)
  onStage(g, scale, g => scene.draw(g, t, art))
  if (dark > 0) { g.globalAlpha = dark; g.fillStyle = '#000'; g.fillRect(0, 0, STAGE.w, STAGE.h); g.globalAlpha = 1 }
}

/** The stage in a window: pixels per unit as a band, and covering it all. */
export const fitted = (w: number, h: number) => ({ band: Math.min(w / STAGE.w, h / STAGE.h), whole: Math.max(w / STAGE.w, h / STAGE.h) })
/** Pixels per unit now, `open` of the way from the band to the whole window. */
export const fitAt = (w: number, h: number, open: number) => { const { band, whole } = fitted(w, h); return lerp(band, whole, smooth(open)) }
/** How open the picture is at the story's second `time`. */
export const openAt = (opens: Cutscene<unknown>['opens'], time: number) => opens ? clamp01((time - opens[0]) / (opens[1] - opens[0])) : 0
