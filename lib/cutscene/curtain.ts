// From a story to its playground in one shot. When the story ends, or is skipped, its last scene stays on the screen and
// goes on, over everything, while the page opens the playground behind it: another route, another Pátio. That is why it
// stands here, outside React, whose tree comes down and goes up again meanwhile. The playground says when she stands in
// it (components/cutscene/curtain-call.tsx); the picture then goes to where the game's camera is and dissolves into it.
import { stageHeight, stageWidth } from '@/lib/stage-size'
import { liveCamera } from '@/lib/pigchicken/live-camera'
import { fitted, onStage } from './picture'
import { STAGE, ramp, type Ctx, type Lens, type Newborn } from './timeline'

export type LastPicture = {
  /** the Pátio that opens behind it */
  patioId: string
  /** the canvas it was playing on and how to go on drawing on it; without them (skipped before it was painted), black */
  picture?: { canvas: HTMLCanvasElement; scale: number; draw: (g: Ctx, seconds: number, lens: Lens | null) => void }
  brood?: readonly Newborn[]
  /** fades its sound out in these seconds and lets it go */
  hush: (seconds: number) => void
}

/** The way to the game's camera (s), and the dissolve: when it starts and how long it takes. A playground that never comes
 * does not keep the screen: `LONGEST`. */
const GLIDE = .5, FADE_AT = .2, FADE = .7, LONGEST = 15
/** Its sound stays longer than its picture (s): the game begins under it. A player who already moves hears less of it. */
const LINGERS = 6, HURRIES = 1.5
let up: { patioId: string; lift: (fast: boolean) => void } | null = null
let brood: { patioId: string; chicks: readonly Newborn[] } | null = null, standing: string | null = null

export const curtain = {
  hang({ patioId, picture, brood: chicks, hush }: LastPicture) {
    up?.lift(true)
    const cloth = document.createElement('div'), began = performance.now()
    cloth.dataset.cutsceneCurtain = ''
    cloth.setAttribute('aria-hidden', 'true')
    cloth.style.cssText = 'position:fixed;inset:0;z-index:1000000001;overflow:hidden;background:#000;touch-action:none'
    if (picture) { picture.canvas.removeAttribute('class'); cloth.append(picture.canvas) }
    document.body.append(cloth)
    const g = picture?.canvas.getContext('2d'), fadeAt = picture ? FADE_AT : 0
    let lifted = 0, rushed = false, fading = false, frame = 0
    const mine = { patioId, lift(fast: boolean) { if (!lifted) { lifted = performance.now(); rushed = fast } } }
    const tick = () => {
      const now = performance.now(), since = lifted ? (now - lifted) / 1000 : 0, w = stageWidth(), h = stageHeight()
      if (!lifted && now - began > LONGEST * 1000) mine.lift(false)
      if (picture && g) {
        const { whole } = fitted(w, h), { canvas, scale, draw } = picture, wide = STAGE.w * whole, high = STAGE.h * whole
        canvas.style.cssText = `position:absolute;display:block;width:${wide}px;height:${high}px;left:${(w - wide) / 2}px;top:${(h - high) / 2}px`
        onStage(g, scale, g => draw(g, (now - began) / 1000, lifted ? { x: liveCamera.x, y: liveCamera.y, zoom: liveCamera.zoom, k: ramp(since, 0, GLIDE) } : null))
      }
      if (lifted && !fading && (rushed || since >= fadeAt)) {
        fading = true
        const long = rushed ? FADE / 2 : FADE
        cloth.style.pointerEvents = 'none'; cloth.style.transition = `opacity ${long}s ease-in-out`; cloth.style.opacity = '0'
        hush(rushed ? HURRIES : LINGERS)
        setTimeout(() => { cloth.remove(); if (up === mine) up = null; cancelAnimationFrame(frame) }, long * 1000 + 60)
      }
      frame = requestAnimationFrame(tick)
    }
    up = mine; standing = null; brood = chicks?.length ? { patioId, chicks } : null
    tick()
  },
  /** The Pátio that a last picture is waiting for, or null. */
  over: () => up?.patioId ?? null,
  /** She stands where this Pátio starts: her chicks can come (`brood`). */
  stand(patioId: string) { standing = patioId },
  stands: (patioId: string) => standing === patioId,
  /** The playground is seen from now on; `fast`: the player already plays. */
  lift(patioId: string, fast = false) { if (up?.patioId === patioId) up.lift(fast) },
  /** The chicks this Pátio's story left with the player, until somebody takes them. */
  brood: (patioId: string | null | undefined): readonly Newborn[] | null => brood && brood.patioId === patioId ? brood.chicks : null,
  take() { brood = null },
}
