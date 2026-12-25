// The cutscenes: short stories drawn on a canvas with the game's own characters, scene after scene, by a clock that the
// sound keeps (so a paused tab pauses both). A scene is a pure function of its own time: nothing is stored between
// frames, and any instant can be drawn alone (a jump, a still, a video).

/** The stage every scene is drawn on, whatever the screen's size. */
export const STAGE = { w: 1600, h: 900 } as const

/** Where the story starts in its sound's file: after a silence, `lead`, with a click in it, at `mark` (s). Decoders put a
 * silence of their own before an MP3, each as much as it likes: the click says how much (./soundtrack.ts). */
export const SOUND = { lead: .1, mark: .02 } as const

export type Ctx = CanvasRenderingContext2D
export type Scene<Art> = {
  id: string
  seconds: number
  /** black at the cut into this scene and out of it (s): 0 is a straight cut */
  fadeIn?: number
  fadeOut?: number
  draw: (g: Ctx, t: number, art: Art) => void
}
export type Cutscene<Art> = {
  id: string
  scenes: readonly Scene<Art>[]
  /** draws its art once; `scale`: canvas pixels per stage unit */
  loadArt: (scale: number) => Promise<Art>
  /** its sound, in one file (./soundtrack.ts) */
  sound: string
  /** from which second to which the picture grows from the stage's proportion to the whole window */
  opens?: readonly [from: number, to: number]
  /** the last scene, `seconds` after the end: it goes on until the playground it ends in is open behind it (./curtain.ts) */
  encore?: (g: Ctx, seconds: number, art: Art, lens: Lens | null) => void
  /** the chicks that the story leaves with the player */
  brood?: readonly Newborn[]
}
/** The playground's camera (lib/pigchicken/live-camera.ts) and how far the picture has gone from its own to it (0 to 1). */
export type Lens = { x: number; y: number; zoom: number; k: number }
/** A chick of the end: its look (lib/chicken/chick-art.ts) and its place beside the chicken, in the world's units. */
export type Newborn = { style: string; x: number; flip: boolean }

export const cutsceneSeconds = (scenes: readonly { seconds: number }[]) => scenes.reduce((sum, s) => sum + s.seconds, 0)

/** The scene playing at the story's second `time`, how far into it that is and how dark the cut leaves it (0 to 1). */
export function sceneAt<S extends { seconds: number; fadeIn?: number; fadeOut?: number }>(scenes: readonly S[], time: number): { index: number; scene: S; t: number; dark: number } {
  let start = 0
  for (const [index, scene] of scenes.entries()) {
    const last = index === scenes.length - 1
    if (time < start + scene.seconds || last) {
      const t = Math.max(0, Math.min(scene.seconds, time - start))
      const dark = Math.max(scene.fadeIn ? 1 - t / scene.fadeIn : 0, scene.fadeOut ? 1 - (scene.seconds - t) / scene.fadeOut : 0, 0)
      return { index, scene, t, dark: Math.min(1, dark) }
    }
    start += scene.seconds
  }
  throw new Error('a cutscene needs scenes')
}
/** The story's second in which a scene starts. */
export const sceneStart = (scenes: readonly { id: string; seconds: number }[], id: string) => {
  const index = scenes.findIndex(s => s.id === id)
  if (index < 0) throw new Error(`no scene ${id}`)
  return cutsceneSeconds(scenes.slice(0, index))
}

// ---------- movement ----------
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k
export const smooth = (k: number) => { const v = clamp01(k); return v * v * (3 - 2 * v) }
/** 0 before `a`, 1 after `b`, easing in between. */
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a))
export const linear = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
/** Follows [time, value] keys, easing from one to the next. */
export function keys(t: number, list: readonly (readonly [number, number])[]) {
  if (t <= list[0][0]) return list[0][1]
  for (let i = 1; i < list.length; i++) if (t <= list[i][0]) return lerp(list[i - 1][1], list[i][1], ramp(t, list[i - 1][0], list[i][0]))
  return list[list.length - 1][1]
}
/** A number from 0 to 1 that is always the same for the same seed. */
export const chanceAt = (seed: number) => { const v = Math.sin(seed * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v) }
/** How closed an eye is at `t` (0 open, 1 closed): a quick blink at each of the given seconds. */
export const blinkAt = (t: number, times: readonly number[]) => times.some(at => t >= at && t < at + .13) ? 1 : 0
