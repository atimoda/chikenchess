"use client"

// Plays a cutscene over the whole screen: a canvas on the stage's own proportion, the sound's clock setting the pace.
// Nothing on screen but the skip button. Esc or Start skips too. A browser that does not let the page make sound yet
// (it was opened by its address, without a click) gets a play button first.
import { useEffect, useRef, useState } from "react"
import { Play, SkipForward } from "lucide-react"
import { STAGE, cutsceneSeconds, sceneAt, type Cutscene } from "@/lib/cutscene/timeline"
import styles from "./cutscene-player.module.css"

/** Draws the story's second `time`, cuts to black included. */
export function drawCutscene<Art>(g: CanvasRenderingContext2D, story: Cutscene<Art>, art: Art, time: number, scale: number) {
  const { scene, t, dark } = sceneAt(story.scenes, time)
  g.setTransform(scale, 0, 0, scale, 0, 0)
  g.globalAlpha = 1; g.fillStyle = "#000"; g.fillRect(0, 0, STAGE.w, STAGE.h)
  g.save(); g.beginPath(); g.rect(0, 0, STAGE.w, STAGE.h); g.clip()
  scene.draw(g, t, art)
  g.restore()
  if (dark > 0) { g.globalAlpha = dark; g.fillStyle = "#000"; g.fillRect(0, 0, STAGE.w, STAGE.h); g.globalAlpha = 1 }
}

export function CutscenePlayer<Art>({ story, from = 0, skipLabel, playLabel, onEnd }: { story: Cutscene<Art>; from?: number; skipLabel: string; playLabel: string; onEnd: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), end = useRef(onEnd), over = useRef<() => void>(() => {}), allow = useRef<() => void>(() => {})
  const [awake, setAwake] = useState(false), [silent, setSilent] = useState(false)
  useEffect(() => { end.current = onEnd })

  useEffect(() => {
    const el = canvas.current, g = el?.getContext("2d")
    if (!el || !g) return
    // the art is drawn once for this screen; more than two pixels per stage unit is not seen
    const fit = Math.min(innerWidth / STAGE.w, innerHeight / STAGE.h) * (devicePixelRatio || 1), scale = Math.max(.5, Math.min(2, fit))
    el.width = Math.round(STAGE.w * scale); el.height = Math.round(STAGE.h * scale)
    const ctx = new AudioContext(), out = ctx.createGain(), length = cutsceneSeconds(story.scenes)
    out.connect(ctx.destination)
    let frame = 0, gone = false, done = false
    const finish = () => { if (done) return; done = true; out.gain.setTargetAtTime(0, ctx.currentTime, .06); end.current() }
    over.current = finish
    void Promise.all([story.loadArt(scale), story.loadSound(ctx)]).then(async ([art, sound]) => {
      if (gone || done) return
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
      story.playSound(ctx, out, sound, start, from)
      const tick = () => {
        if (gone || done) return
        // what is heard now left the clock a moment ago: the picture waits for it
        const time = from + Math.max(0, ctx.currentTime - start - (ctx.outputLatency || 0))
        drawCutscene(g, story, art, time, scale)
        if (time >= length) finish(); else frame = requestAnimationFrame(tick)
      }
      tick()
    }).catch(finish)
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); finish() } }
    addEventListener("keydown", key, true)
    return () => { gone = true; cancelAnimationFrame(frame); removeEventListener("keydown", key, true); setTimeout(() => void ctx.close().catch(() => {}), 300) }
  }, [story, from])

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
