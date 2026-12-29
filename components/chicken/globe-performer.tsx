"use client"

// The music of the globe's ground (docs/mechanics/scores.md): to the right of the Cofre, an NPC seated at an instrument
// plays a score (lib/score/performers.ts says who, what and which part). Its wings go to the keys and the instrument
// lights with the notes that really sound. A click on the instrument stops the music (the pipes go dark, the wings
// rest) or goes on with it; the choice is kept in this browser.
import { useEffect, useRef, useState } from "react"
import { createChickenEngine, type ChickenEngine } from "@/lib/chicken/engine"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { cancelGameFrame, requestGameFrame } from "@/lib/game-frame"
import { useT } from "@/lib/i18n"
import { loadScore } from "@/lib/score/catalog"
import { FIXTURES, handsOf, outlineShape, pipeOf } from "@/lib/score/fixtures"
import { performerSpot } from "@/lib/score/globe-spot"
import { STAGES } from "@/lib/score/performers"
import { playScore, type ScorePlayer } from "@/lib/score/player"
import type { Score } from "@/lib/score/score"
import { stageHeight, stageWidth } from "@/lib/stage-size"
import { CHICKEN_GROUND_H } from "./chicken-layer"
import { chickenPortalLeft } from "./chicken-portal"
import { safeLayout } from "./piks-safe"
import { ORGAN_PIPES, OrganArt } from "./score-fixtures"

const OFF_KEY = "chickenchess:globe-music"
const STAGE = STAGES.globe, WHO = STAGE.performers[0], FIXTURE = FIXTURES[WHO.fixture]

const spotFor = (vw: number, scale: number) => {
  const safe = safeLayout(vw)
  return performerSpot(FIXTURE.w * scale, safe.left + safe.w, chickenPortalLeft(vw))
}

/** the span the player's entrance on the globe avoids: the NPC and its instrument */
export function globePerformerAvoid(vw: number): [number, number][] {
  const { left, k } = spotFor(vw, 1)
  return [[left, left + FIXTURE.w * k]]
}

export function GlobePerformer() {
  const t = useT()
  const hostRef = useRef<HTMLDivElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState(() => { try { return localStorage.getItem(OFF_KEY) !== "off" } catch { return true } })
  const [spot, setSpot] = useState<{ left: number; k: number; scale: number; width: number; height: number } | null>(null)
  const playerRef = useRef<ScorePlayer | null>(null)
  const scoreRef = useRef<Score | null>(null)

  // the NPC on its bench, and its wings and the pipes following the music
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const engine: ChickenEngine = createChickenEngine(host, { look: LOOK_ART.breedLook(WHO.breed), groundHeight: CHICKEN_GROUND_H })
    engine.setDevices([])
    const sit = () => {
      const scale = engine.getMotionState().scale, { left, k } = spotFor(stageWidth(), scale)
      engine.setGame({ gameMode: true, seat: { x: left + FIXTURE.seat * scale, y: stageHeight() - CHICKEN_GROUND_H, face: 1, keepJump: true } })
      setSpot({ left, k, scale, width: stageWidth(), height: stageHeight() })
    }
    sit()
    window.addEventListener("resize", sit)
    let raf = 0, last = 0, lit = "", low = 0, high = 0
    const hands = { left: { y: 0, x: 0 }, right: { y: 0, x: 0 } }, struck = { left: "", right: "" }
    const frame = (now: number) => {
      raf = requestGameFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000), player = playerRef.current, score = scoreRef.current
      last = now
      if (score && !high) { const all = score.parts.find(p => p.id === WHO.part)!.notes.map(n => n[2]); low = Math.min(...all); high = Math.max(...all) }
      const keys = player?.keys(WHO.part) ?? []
      const pipes = [...new Set(keys.map(m => pipeOf(m, low, high, ORGAN_PIPES)))].sort((a, b) => a - b), shown = pipes.join()
      if (shown !== lit) {
        lit = shown
        artRef.current?.querySelectorAll<SVGElement>("[data-pipe]").forEach(el => { el.style.opacity = pipes.includes(Number(el.dataset.pipe)) ? "1" : "0" })
      }
      if (!player?.playing()) { engine.setHeld(null); return }
      const both = handsOf(keys, (low + high) / 2), { hands: at } = FIXTURE
      for (const side of ["left", "right"] as const) {
        const mine = both[side], h = hands[side], key = mine.join()
        // a new chord: the hand comes down on it from a little above, and stays down while it sounds
        if (key !== struck[side]) { struck[side] = key; if (key) h.y = -at.dip }
        const mid = mine.length ? (mine.reduce((a, b) => a + b, 0) / mine.length - low) / Math.max(1, high - low) - 0.5 : 0
        h.y += ((mine.length ? 0 : -at.dip * 0.6) - h.y) * Math.min(1, dt * 14)
        h.x += (mid * 2 * at.sway - h.x) * Math.min(1, dt * 8)
      }
      engine.setHeld({
        svg: "", itemKey: "score-keys", angle: 0, kick: 0,
        rig: { at: "shoulder", x: 0, y: 0, hand: { x: at.front.x + hands.right.x, y: at.front.y + hands.right.y }, back: { x: at.back.x + hands.left.x, y: at.back.y + hands.left.y } },
      })
    }
    raf = requestGameFrame(frame)
    return () => { cancelGameFrame(raf); window.removeEventListener("resize", sit); engine.destroy() }
  }, [])

  // the music: while it is on and the page is in sight, from where it had stopped
  useEffect(() => {
    if (!on) return
    let over = false, at = 0
    const stop = () => { if (playerRef.current) { at = playerRef.current.position(); playerRef.current.stop(); playerRef.current = null } }
    const start = () => {
      if (over || document.hidden || playerRef.current || !scoreRef.current) return
      playerRef.current = playScore(scoreRef.current, { volume: STAGE.volume, rest: STAGE.rest, start: at })
    }
    const onSight = () => (document.hidden ? stop() : start())
    void loadScore(STAGE.score).then(score => { scoreRef.current = score; start() }).catch(() => { /* offline: no music */ })
    document.addEventListener("visibilitychange", onSight)
    return () => { over = true; document.removeEventListener("visibilitychange", onSight); stop() }
  }, [on])

  const toggle = () => setOn(v => { try { localStorage.setItem(OFF_KEY, v ? "off" : "on") } catch { /* private window */ } return !v })
  const { scale = 1, left = 0, k = 1, width = 0, height = 0 } = spot ?? {}
  return (
    <div className="pointer-events-none fixed inset-0 z-[66]" style={{ visibility: spot ? undefined : "hidden", transform: k < 1 ? `scale(${k})` : undefined, transformOrigin: `${left}px ${height - CHICKEN_GROUND_H}px`, width: width || undefined }}>
      <div ref={artRef} className="absolute" style={{ left, bottom: CHICKEN_GROUND_H - 2, width: FIXTURE.w * scale, height: FIXTURE.h * scale }}>
        <OrganArt />
        <button
          type="button"
          data-chicken-platform
          data-chicken-id="map:organ"
          data-chicken-shape={outlineShape(FIXTURE, scale * k)}
          aria-label={on ? t("Parar a música") : t("Tocar a música")}
          onClick={toggle}
          className="pointer-events-auto absolute bottom-0 cursor-pointer rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70"
          style={{ left: FIXTURE.from * scale, width: FIXTURE.body * scale, height: FIXTURE.deck * scale }}
        />
      </div>
      <div ref={hostRef} className="absolute inset-0" />
    </div>
  )
}
