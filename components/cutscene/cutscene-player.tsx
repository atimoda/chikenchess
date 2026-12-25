"use client"

// Plays a cutscene over the whole screen: a canvas on the stage's own proportion, the sound's clock setting the pace.
// Nothing on screen but a small skip button that shows up when the player moves. Esc or Start skips too.
import { useEffect, useRef, useState } from "react"
import { SkipForward } from "lucide-react"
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

export function CutscenePlayer<Art>({ story, from = 0, skipLabel, onEnd }: { story: Cutscene<Art>; from?: number; skipLabel: string; onEnd: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), end = useRef(onEnd), over = useRef<() => void>(() => {})
  const [awake, setAwake] = useState(false)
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
    void Promise.all([story.loadArt(scale), story.loadSound(ctx)]).then(([art, sound]) => {
      if (gone) return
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
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); finish() } }
    addEventListener("keydown", key)
    return () => { gone = true; cancelAnimationFrame(frame); removeEventListener("keydown", key); setTimeout(() => void ctx.close().catch(() => {}), 300) }
  }, [story, from])

  useEffect(() => {
    if (!awake) return
    const id = setTimeout(() => setAwake(false), 2200)
    return () => clearTimeout(id)
  }, [awake])

  return (
    <div className={styles.stage} data-pad-scope="" data-awake={awake || undefined} onPointerMove={() => setAwake(true)} onPointerDown={() => setAwake(true)}>
      <canvas ref={canvas} className={styles.picture} aria-hidden="true" />
      <button type="button" data-pad-start="" className={styles.skip} aria-label={skipLabel} onClick={() => over.current()}><SkipForward aria-hidden="true" /></button>
    </div>
  )
}
