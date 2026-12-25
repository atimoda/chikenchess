"use client"

// Plays a cutscene over the whole screen: a canvas on the stage's own proportion, the sound's clock setting the pace.
// Nothing on screen but the skip button. Esc or Start skips too. A browser that does not let the page make sound yet
// (it was opened by its address, without a click) gets a play button first. A story that opens a playground (`into`)
// leaves its last scene on the screen until the playground is standing behind it (lib/cutscene/curtain.ts).
import { useEffect, useRef, useState } from "react"
import { Play, SkipForward } from "lucide-react"
import { curtain } from "@/lib/cutscene/curtain"
import { drawCutscene, fitAt, fitted, openAt } from "@/lib/cutscene/picture"
import { loadSoundtrack, soundtrackPlayer } from "@/lib/cutscene/soundtrack"
import { STAGE, cutsceneSeconds, type Cutscene } from "@/lib/cutscene/timeline"
import { restQualityMonitor } from "@/lib/quality-monitor"
import styles from "./cutscene-player.module.css"

/** Canvas pixels per stage unit: the art is painted once for this screen. More than two are not seen; a phone keeps to
 * about one, for the memory they take. */
function finest() {
  const px = fitted(innerWidth, innerHeight).whole * (devicePixelRatio || 1)
  return Math.max(.5, Math.min(matchMedia("(pointer: coarse)").matches ? 1.1 : 2, px))
}
/** A device that cannot keep up gets a smaller canvas, never a slower story: after `SLOW` frames in a row that took
 * longer than `LATE` ms on average. */
const SLOW = 24, LATE = 30, SMALLEST = .5
/** How long its sound takes to go (s): skipped, and told to the end. */
const CUT = .25, LEAVES = 2.5

export function CutscenePlayer<Art>({ story, from = 0, into, skipLabel, playLabel, onEnd }: { story: Cutscene<Art>; from?: number; into?: string; skipLabel: string; playLabel: string; onEnd: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), end = useRef(onEnd), over = useRef<() => void>(() => {}), allow = useRef<() => void>(() => {})
  const [awake, setAwake] = useState(false), [silent, setSilent] = useState(false)
  useEffect(() => { end.current = onEnd })
  useEffect(() => restQualityMonitor(), [])

  useEffect(() => {
    const el = canvas.current, g = el?.getContext("2d")
    if (!el || !g) return
    let scale = finest()
    const size = () => { el.width = Math.round(STAGE.w * scale); el.height = Math.round(STAGE.h * scale) }
    size()
    const ctx = new AudioContext(), player = soundtrackPlayer(ctx), length = cutsceneSeconds(story.scenes)
    let frame = 0, gone = false, done = false, ready: Art | null = null
    // (skipped, it goes straight to its last picture)
    const finish = (skipped = true) => {
      if (done) return
      done = true; cancelAnimationFrame(frame)
      if (skipped || !into) player.leave(skipped ? CUT : LEAVES)
      if (into) {
        const art = ready, { encore, brood } = story
        curtain.hang({ patioId: into, brood: art && encore ? brood : undefined, hush: skipped ? () => {} : player.leave, picture: art && encore ? { canvas: el, scale, draw: (g, seconds, lens) => encore(g, seconds, art, lens) } : undefined })
      }
      end.current()
    }
    over.current = finish
    void Promise.all([story.loadArt(scale), loadSoundtrack(ctx, story.sound)]).then(async ([art, sound]) => {
      if (gone || done) return
      ready = art
      if (ctx.state !== "running") {
        // (allowed, it starts in an instant; not allowed, it waits for the click, or for the skip)
        const running = ctx.resume()
        await Promise.race([running, new Promise(go => setTimeout(go, 250))])
        if (!gone && !done && (ctx.state as AudioContextState) !== "running") {
          drawCutscene(g, story, art, from, scale); setSilent(true)
          await new Promise<void>(go => { allow.current = () => { void ctx.resume().then(go) } })
          setSilent(false)
        }
        if (gone || done) return
      }
      // (`start` is a little ahead, for the first sounds to be on time)
      const start = ctx.currentTime + .12
      if (sound) player.play(sound, start, from)
      let last = performance.now(), late = 0, many = 0, open = 0
      const tick = () => {
        if (gone || done) return
        const now = performance.now(), took = now - last; last = now
        // (a tab that was away is not a slow device)
        if (took < 250) { late += took; many++ }
        if (many === SLOW) {
          if (late / SLOW > LATE && scale > SMALLEST) { scale = Math.max(SMALLEST, scale * .75); size() }
          late = many = 0
        }
        // what is heard now left the clock a moment ago: the picture waits for it
        const time = from + Math.max(0, ctx.currentTime - start - (ctx.outputLatency || 0))
        drawCutscene(g, story, art, time, scale)
        const wider = into ? openAt(story.opens, time) : 0
        if (wider !== open) { open = wider; el.style.transform = `scale(${fitAt(innerWidth, innerHeight, open) / fitted(innerWidth, innerHeight).band})` }
        if (time >= length) finish(false); else frame = requestAnimationFrame(tick)
      }
      tick()
    }).catch(() => finish())
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish() } }
    addEventListener("keydown", key, true)
    return () => { gone = true; cancelAnimationFrame(frame); removeEventListener("keydown", key, true); if (!done) player.leave(CUT) }
  }, [story, from, into])

  useEffect(() => {
    if (!awake) return
    const id = setTimeout(() => setAwake(false), 2200)
    return () => clearTimeout(id)
  }, [awake])

  return (
    <div className={styles.stage} data-pad-scope="" data-awake={awake || silent || undefined} onPointerMove={() => setAwake(true)} onPointerDown={() => setAwake(true)}>
      <canvas ref={canvas} className={styles.picture} aria-hidden="true" />
      {silent && <button type="button" autoFocus className={styles.play} aria-label={playLabel} onClick={() => allow.current()}><Play aria-hidden="true" /></button>}
      <button type="button" data-pad-start="" className={styles.skip} onClick={() => over.current()}>{skipLabel}<SkipForward aria-hidden="true" /></button>
    </div>
  )
}
