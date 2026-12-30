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
import { workOf } from "@/lib/score/catalog"
import { FIXTURES, handsOf, outlineShape, pipeOf } from "@/lib/score/fixtures"
import { performerSpot } from "@/lib/score/globe-spot"
import { STAGES, type Choice } from "@/lib/score/performers"
import { useStageMusic } from "./use-stage-music"
import { ScrollingScore } from "./scrolling-score"
import { stageHeight, stageWidth } from "@/lib/stage-size"
import { CHICKEN_GROUND_H } from "./chicken-layer"
import { chickenPortalLeft } from "./chicken-portal"
import { safeLayout } from "./piks-safe"
import { ORGAN_PIPES, OrganArt, PianoArt } from "./score-fixtures"

const MUSIC_KEY = "chickenchess:globe-music"
const STAGE = STAGES.globe, WHO = STAGE.performers[0], KEYBOARD = FIXTURES.organ

const spotFor = (vw: number, scale: number) => {
  const safe = safeLayout(vw)
  return performerSpot(KEYBOARD.w * scale, safe.left + safe.w, chickenPortalLeft(vw))
}

/** the span the player's entrance on the globe avoids: the NPC and its instrument */
export function globePerformerAvoid(vw: number): [number, number][] {
  const { left, k } = spotFor(vw, 1)
  return [[left, left + KEYBOARD.w * k]]
}

export function GlobePerformer() {
  const t = useT()
  const hostRef = useRef<HTMLDivElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const music = useStageMusic(STAGE, MUSIC_KEY)
  const { on, id, player: playerRef, score, choice, sheet } = music
  const { fixture, part } = WHO.parts[id]!
  const instrument = FIXTURES[fixture], work = workOf(id)
  const [open, setOpen] = useState(false)
  const menu = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [spot, setSpot] = useState<{ left: number; k: number; scale: number; width: number; height: number } | null>(null)
  const keyboardRef = useRef({ part, low: 0, high: 0 })

  useEffect(() => {
    const notes = score?.parts.find(p => p.id === part)?.notes.map(n => n[2])
    if (notes?.length) keyboardRef.current = { part, low: Math.min(...notes), high: Math.max(...notes) }
  }, [score, part])
  useEffect(() => {
    if (!open) return
    const dismiss = (e: PointerEvent) => {
      if (!menu.current?.contains(e.target as Node) && !trigger.current?.contains(e.target as Node)) setOpen(false)
    }
    const escape = (e: KeyboardEvent) => {
      if (e.key === "Escape") { setOpen(false); trigger.current?.focus() }
    }
    document.addEventListener("pointerdown", dismiss)
    document.addEventListener("keydown", escape)
    return () => { document.removeEventListener("pointerdown", dismiss); document.removeEventListener("keydown", escape) }
  }, [open])

  // the NPC on its bench, and its wings and the pipes following the music
  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const engine: ChickenEngine = createChickenEngine(host, { look: LOOK_ART.breedLook(WHO.breed), groundHeight: CHICKEN_GROUND_H })
    engine.setDevices([])
    const sit = () => {
      const scale = engine.getMotionState().scale, { left, k } = spotFor(stageWidth(), scale)
      engine.setGame({ gameMode: true, seat: { x: left + KEYBOARD.seat * scale, y: stageHeight() - CHICKEN_GROUND_H, face: 1, keepJump: true } })
      setSpot({ left, k, scale, width: stageWidth(), height: stageHeight() })
    }
    sit()
    window.addEventListener("resize", sit)
    let raf = 0, last = 0, lit = ""
    const hands = { left: { y: 0, x: 0 }, right: { y: 0, x: 0 } }, struck = { left: "", right: "" }
    const frame = (now: number) => {
      raf = requestGameFrame(frame)
      const dt = Math.min(0.05, (now - last) / 1000), player = playerRef.current
      const { part, low, high } = keyboardRef.current
      last = now
      const keys = player?.sounding(part).map(n => n.midi) ?? []
      const pipes = [...new Set(keys.map(m => pipeOf(m, low, high, ORGAN_PIPES)))].sort((a, b) => a - b), shown = pipes.join()
      if (shown !== lit) {
        lit = shown
        artRef.current?.querySelectorAll<SVGElement>("[data-pipe]").forEach(el => { el.style.opacity = pipes.includes(Number(el.dataset.pipe)) ? "1" : "0" })
      }
      if (!player?.playing()) { engine.setHeld(null); return }
      const both = handsOf(keys, (low + high) / 2), { hands: at } = KEYBOARD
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
  }, [playerRef])

  const { scale = 1, left = 0, k = 1, width = 0, height = 0 } = spot ?? {}
  const unit = scale * k
  const center = left + KEYBOARD.seat * unit
  const bottom = CHICKEN_GROUND_H + 190 * unit + 32
  const panelWidth = Math.min(open ? 294 : 420, width - 20)
  const panelLeft = Math.max(10, Math.min(width - panelWidth - 10, center - panelWidth * 0.4))
  const label = (value: typeof id) => {
    const w = workOf(value)
    return `${w.composer.split(" ").pop()} · ${w.catalogue}`
  }
  return (
    <>
      <div className="pointer-events-none fixed inset-0 z-[66]" style={{ visibility: spot ? undefined : "hidden" }}>
        <div className="absolute inset-0" style={{ transform: k < 1 ? `scale(${k})` : undefined, transformOrigin: `${left}px ${height - CHICKEN_GROUND_H}px`, width: width || undefined }}>
          <div ref={artRef} className="absolute" style={{ left, bottom: CHICKEN_GROUND_H - 2, width: instrument.w * scale, height: instrument.h * scale }}>
            {fixture === "piano" ? <PianoArt /> : <OrganArt />}
            <button
              type="button"
              data-chicken-platform
              data-chicken-id={`map:${fixture}`}
              data-chicken-shape={outlineShape(instrument, unit)}
              aria-label={on ? t("Parar a música") : t("Tocar a música")}
              onClick={music.toggle}
              className="pointer-events-auto absolute bottom-0 cursor-pointer rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-white/70"
              style={{ left: instrument.from * scale, width: instrument.body * scale, height: instrument.deck * scale }}
            />
          </div>
          <div ref={hostRef} className="absolute inset-0" />
        </div>
        <button ref={trigger} type="button" aria-label={t("Opções de música")} aria-expanded={open} onClick={() => setOpen(v => !v)}
          className="group pointer-events-auto absolute flex cursor-pointer items-start justify-center text-white focus-visible:outline-none"
          style={{ left: center - Math.max(20, 34 * unit), width: Math.max(40, 68 * unit), height: 174 * unit + 24, bottom: CHICKEN_GROUND_H + 16 * unit }}>
          <span className="rounded-full bg-black/75 px-2 pb-1 text-sm leading-4 tracking-widest group-hover:bg-black group-focus-visible:outline group-focus-visible:outline-amber-300" aria-hidden="true">•••</span>
        </button>
      </div>
      {spot && (open || sheet) && (
        <div className="pointer-events-none fixed z-[201]" style={{ bottom: Math.min(bottom, height - 165), width: panelWidth, left: panelLeft }}>
          {open ? (
            <div ref={menu} className="pointer-events-auto flex flex-col gap-2 rounded-xl border border-white/20 bg-zinc-950/95 p-3 text-sm text-white shadow-xl">
              <select aria-label={t("Música")} value={choice} onChange={e => music.select(e.target.value as Choice)}
                className="w-full cursor-pointer rounded-md border border-white/25 bg-zinc-900 px-2 py-1.5">
                <option value="random">{t("Aleatório")}</option>
                {music.ids.map(value => <option key={value} value={value}>{label(value)}</option>)}
              </select>
              <div className="leading-snug">
                {work.title}
                <div className="text-xs text-white/70">{work.composer} · {work.year} · {fixture === "piano" ? t("Piano de cauda") : t("Órgão")}</div>
              </div>
              <label className="flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={sheet} onChange={() => { music.toggleSheet(); setOpen(false) }} className="size-4 accent-amber-400" />
                {t("Mostrar partitura")}
              </label>
            </div>
          ) : (
            <ScrollingScore key={id} music={music} part={part} height={Math.min(150, Math.max(105, height * 0.24))} />
          )}
        </div>
      )}
    </>
  )
}
