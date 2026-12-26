"use client"

// Plays a cutscene over the whole screen: a canvas on the stage's own proportion, the sound's clock setting the pace.
// Nothing on screen but the pause and the skip buttons, and the full screen's in the corner where the game has it.
// Backspace or the gamepad's X pauses and goes on, wherever the focus is; Esc or Start skips; the left arrow, or two
// clicks or taps by the left edge, go back a little (nothing on the screen says so: it is for whoever tries it). A
// browser that does not let the page make sound yet (it was opened by its address, without a click) gets a play button
// first, the same that a paused story has. A story that opens a playground (`into`) leaves its last scene on the screen
// until the playground is standing behind it (lib/cutscene/curtain.ts).
import { useEffect, useRef, useState } from "react"
import { Maximize, Minimize, Pause, Play, SkipForward } from "lucide-react"
import { usePadEvents } from "@/components/pad-nav"
import { useFullscreen } from "@/hooks/use-match-layout"
import { curtain } from "@/lib/cutscene/curtain"
import { drawCutscene, fitAt, fitted, openAt } from "@/lib/cutscene/picture"
import { loadSoundtrack, soundtrackPlayer } from "@/lib/cutscene/soundtrack"
import { STAGE, cutsceneSeconds, type Cutscene } from "@/lib/cutscene/timeline"
import { useT } from "@/lib/i18n"
import { restQualityMonitor } from "@/lib/quality-monitor"
import styles from "./cutscene-player.module.css"

/** Canvas pixels per stage unit: the art is painted once for this screen. More than two are not seen; a phone keeps to
 * about one, for the memory they take. */
function finest() {
  const px = fitted(innerWidth, innerHeight).whole * (devicePixelRatio || 1)
  return Math.max(.5, Math.min(matchMedia("(pointer: coarse)").matches ? 1.1 : 2, px))
}
/** A device that cannot keep up gets a smaller canvas, never a slower story: after `SLOW` frames in a row that took
 * longer than `LATE` ms on average. If that did not help, it was not the painting (a screen that shows 30 a second): the
 * canvas gets its size back, and nobody asks again for `RESTS` ms. */
const SLOW = 24, LATE = 21, SMALLEST = .5, RESTS = 8000
/** One press pauses or goes on once, though more than one thing may hear it (ms). */
const PRESS = 180
/** How far back it goes at a time (s), by the arrow or by two clicks in this part of the window's width, this near (ms). */
const BACK = 5, EDGE = .2, TWICE = 350
/** How long its sound takes to go (s): skipped, and told to the end. */
const CUT = .25, LEAVES = 2.5

/** The full screen's button, in the corner where the Pátio and the globe have theirs. */
export function FullscreenCorner() {
  const t = useT(), { isFullscreen, toggleFullscreen } = useFullscreen(), label = isFullscreen ? t("Sair da tela cheia") : t("Tela cheia")
  return <button type="button" className={styles.corner} aria-label={label} title={label} aria-pressed={isFullscreen} onClick={toggleFullscreen}>{isFullscreen ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}</button>
}

export function CutscenePlayer<Art>({ story, from = 0, into, onEnd }: { story: Cutscene<Art>; from?: number; into?: string; onEnd: () => void }) {
  const t = useT(), stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), end = useRef(onEnd), over = useRef<() => void>(() => {}), toggle = useRef<() => void>(() => {}), rewind = useRef<() => void>(() => {}), tapped = useRef(-Infinity)
  const [awake, setAwake] = useState(false), [silent, setSilent] = useState(false), [paused, setPaused] = useState(false), still = silent || paused
  usePadEvents(stage, { press: ({ action, repeat }) => { if (action !== "x") return false; if (!repeat) toggle.current(); return true } })
  useEffect(() => { end.current = onEnd })
  useEffect(() => restQualityMonitor(), [])
  // the keyboard is the cutscene's: not of the button that opened it, still in focus under it, nor of nobody, once the
  // play button that had the focus is gone
  useEffect(() => { if (!still) stage.current?.focus({ preventScroll: true }) }, [still])

  useEffect(() => {
    const el = canvas.current, g = el?.getContext("2d")
    if (!el || !g) return
    let scale = finest()
    const size = () => { el.width = Math.round(STAGE.w * scale); el.height = Math.round(STAGE.h * scale) }
    size()
    const ctx = new AudioContext(), player = soundtrackPlayer(ctx), length = cutsceneSeconds(story.scenes)
    let frame = 0, gone = false, done = false, ready: Art | null = null, open = 0, held = false, pressed = -Infinity
    // what pausing and going on is at this moment (while it loads: whether it will begin or wait on its first picture)
    let turn = () => { held = !held; setPaused(held) }
    toggle.current = () => { const now = performance.now(); if (gone || done || now - pressed < PRESS) return; pressed = now; turn() }
    const fit = () => { el.style.transform = open ? `scale(${fitAt(innerWidth, innerHeight, open) / fitted(innerWidth, innerHeight).band})` : "" }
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
          await new Promise<void>(go => { turn = () => { void ctx.resume().then(go) } })
          held = false; setPaused(false); setSilent(false)
        }
        if (gone || done) return
      }
      // (`start` is a little ahead, for the first sounds to be on time)
      let start = 0, origin = from
      const begin = (at: number) => { start = ctx.currentTime + .12; origin = at; if (sound) player.play(sound, start, at) }
      // what is heard now left the clock a moment ago: the picture waits for it
      const clock = () => origin + Math.max(0, ctx.currentTime - start - (ctx.outputLatency || 0))
      begin(from)
      let last = performance.now(), late = 0, many = 0, was = 0, asks = 0
      rewind.current = () => { if (gone || done) return; begin(Math.max(0, clock() - BACK)); if (held) show(origin) }
      // the sound's clock stops, and the picture with it
      turn = () => {
        held = !held; setPaused(held); cancelAnimationFrame(frame)
        if (held) void ctx.suspend().catch(() => {}); else void ctx.resume().then(() => { cancelAnimationFrame(frame); last = performance.now(); tick() }, () => {})
      }
      const show = (time: number) => {
        drawCutscene(g, story, art, time, scale)
        const wider = into ? openAt(story.opens, time) : 0
        if (wider !== open) { open = wider; fit() }
      }
      if (held) { show(from); void ctx.suspend().catch(() => {}) }
      const tick = () => {
        if (gone || done || held) return
        const now = performance.now(), took = now - last; last = now
        // (a tab that was away is not a slow device)
        if (took < 250) { late += took; many++ }
        if (many === SLOW) {
          const each = late / SLOW
          if (was && each > was * .9) { scale = Math.min(finest(), scale / .75); size(); asks = now + RESTS; was = 0 }
          else if (each > LATE && scale > SMALLEST && now > asks) { was = each; scale = Math.max(SMALLEST, scale * .75); size() } else was = 0
          late = many = 0
        }
        const time = clock()
        show(time)
        if (time >= length) finish(false); else frame = requestAnimationFrame(tick)
      }
      tick()
    }).catch(() => finish())
    const key = (e: KeyboardEvent) => {
      // (in full screen the keyboard's first Esc is the browser's, to leave it; the gamepad's B is not)
      const skips = e.key === "Escape" && !(e.isTrusted && document.fullscreenElement), backs = e.key === "ArrowLeft"
      if (!skips && !backs && e.key !== "Backspace" && e.code !== "Backspace") return
      e.preventDefault(); e.stopPropagation()
      if (skips) finish(); else if (!e.repeat) (backs ? rewind : toggle).current()
    }
    addEventListener("keydown", key, true); addEventListener("resize", fit)
    return () => { gone = true; cancelAnimationFrame(frame); removeEventListener("keydown", key, true); removeEventListener("resize", fit); if (!done) player.leave(CUT) }
  }, [story, from, into])

  useEffect(() => {
    if (!awake) return
    const id = setTimeout(() => setAwake(false), 2200)
    return () => clearTimeout(id)
  }, [awake])

  const tap = (e: React.PointerEvent) => {
    const twice = e.timeStamp - tapped.current < TWICE
    tapped.current = e.clientX > innerWidth * EDGE || twice ? -Infinity : e.timeStamp
    if (twice && e.clientX <= innerWidth * EDGE) rewind.current()
  }
  return (
    <div ref={stage} tabIndex={-1} className={styles.stage} data-pad-scope="" data-awake={awake || still || undefined} onPointerMove={() => setAwake(true)} onPointerDown={e => { setAwake(true); tap(e) }}>
      <canvas ref={canvas} className={styles.picture} aria-hidden="true" />
      {still && <button type="button" autoFocus data-pad-autofocus="" className={styles.play} aria-label={t("Tocar")} onClick={() => toggle.current()}><Play aria-hidden="true" /></button>}
      <FullscreenCorner />
      <div className={styles.controls}>
        {!still && <button type="button" className={styles.pause} aria-label={t("Pause")} title={t("Pause")} aria-keyshortcuts="Backspace" onClick={() => toggle.current()}><Pause aria-hidden="true" /></button>}
        <button type="button" data-pad-start="" className={styles.skip} onClick={() => over.current()}>{t("Pular cena")}<SkipForward aria-hidden="true" /></button>
      </div>
    </div>
  )
}
