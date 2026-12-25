"use client"

// The ceremony of a phase's prizes (lib/campaign-rewards.ts), one at a time over the whole screen: the prize comes up
// in the light, with its name under it. The city's kit gathers its instruments around its record, one by one, to the
// end of the city's music. A click, a tap, Enter or Esc goes on; so does the time. It waits for the match on the
// table to close.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import { ACCESSORIES } from "@/lib/chicken/accessories"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { prizeLabel, prizeQueue, type Prize } from "@/lib/campaign-rewards"
import { getCityById } from "@/lib/cities-data"
import { chessTableStore } from "@/lib/pigchicken/chess-table-store"
import { BAR_SECS, codaNotes } from "@/lib/pigchicken/opera"
import { SCORE_BARS } from "@/lib/pigchicken/opera-score"
import { basketEggs, eggBasketSvg } from "@/lib/pigchicken/egg-art"
import type { ItemId } from "@/lib/pigchicken/items"
import { mixGain } from "@/lib/pigchicken/mixer"
import { playDrum, playNote } from "@/lib/pigchicken/synth"
import { useT } from "@/lib/i18n"
import { drawItem } from "./draw/shared"
import styles from "./phase-prizes.module.css"

const PRIZE_SECS = 5.5, KIT_BARS = 6, KIT_SECS = KIT_BARS * BAR_SECS + 3, LEAVE_MS = 350
const KIT_ITEMS: Readonly<Record<string, readonly ItemId[]>> = {
  "dortmund-1966": ["violin", "flute", "oboe", "clarinet", "horn", "trumpet", "trombone", "violin"],
}
const seconds = (p: Prize) => p.kind === "kit" ? KIT_SECS : PRIZE_SECS

export function PhasePrizes() {
  const queue = useSyncExternalStore(prizeQueue.subscribe, prizeQueue.get, prizeQueue.server)
  useSyncExternalStore(chessTableStore.subscribe, chessTableStore.version, chessTableStore.version)
  const busy = !!chessTableStore.view && !chessTableStore.view.minimized
  return queue.length && !busy ? <Ceremony key={prizeQueue.turn()} prize={queue[0]} /> : null
}

function Ceremony({ prize }: { prize: Prize }) {
  const t = useT(), [leaving, setLeaving] = useState(false), left = useRef(false)
  const leave = useRef(() => { if (left.current) return; left.current = true; setLeaving(true); setTimeout(prizeQueue.shown, LEAVE_MS) })
  useEffect(() => {
    const born = performance.now()
    const id = setTimeout(() => leave.current(), seconds(prize) * 1000)
    // (what was still held down when it opened does not skip it)
    const go = (e: Event) => {
      if (performance.now() - born < 600) return
      if (e instanceof KeyboardEvent) { if (e.repeat || !["Escape", "Enter", " "].includes(e.key)) return; e.preventDefault(); e.stopPropagation() }
      leave.current()
    }
    window.addEventListener("keydown", go, true)
    return () => { clearTimeout(id); window.removeEventListener("keydown", go, true) }
  }, [prize])
  useEffect(() => fanfare(prize), [prize])
  const city = prize.kind === "kit" ? getCityById(prize.cityId) : null
  const name = city ? `${t(city.name)} ${city.year}` : prize.kind === "eggs" ? (prize.n === 1 ? t("1 golden egg") : t("{n} golden eggs", { n: prize.n })) : t(prizeLabel(prize))
  return <div data-pad-scope="" role="status" className={styles.veil} data-leaving={leaving || undefined} data-prize={prize.kind} onClick={() => leave.current()}>
    <button type="button" autoFocus data-pad-start="" className={styles.go} aria-label={t("Continuar")} />
    <div aria-hidden="true" className={styles.rays} />
    <div aria-hidden="true" className={styles.prize}>{prize.kind === "kit" ? <Kit cityId={prize.cityId} color={city?.color ?? "#d8ac5c"} /> : <Art prize={prize} />}</div>
    <p className={styles.name}>{name}</p>
  </div>
}

function Art({ prize }: { prize: Exclude<Prize, { kind: "kit" }> }) {
  const [view, html] = useMemo(() => {
    if (prize.kind === "skin") return ["-150 -245 250 262", LOOK_ART.compose(LOOK_ART.breedLook(prize.id))]
    if (prize.kind === "eggs") return ["0 0 100 100", eggBasketSvg(basketEggs(prize.n), "prize-")]
    const a = ACCESSORIES[prize.slot].find(x => x.id === prize.id)
    return [a?.view ?? "0 0 1 1", a?.svg ?? ""]
  }, [prize])
  return <svg viewBox={view} className={prize.kind === "accessory" ? styles.piece : styles.art} dangerouslySetInnerHTML={{ __html: html }} />
}

// the record of the city and its instruments coming in around it
function Kit({ cityId, color }: { cityId: string; color: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current, g = el?.getContext("2d"), items = KIT_ITEMS[cityId] ?? []
    if (!el || !g) return
    const S = 640, k = Math.min(2, devicePixelRatio || 1), born = performance.now()
    el.width = el.height = S * k
    let frame = 0
    const draw = () => {
      const s = (performance.now() - born) / 1000, beat = s / BAR_SECS
      g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, S, S); g.translate(S / 2, S / 2)
      // the record
      const r = 128
      g.save(); g.rotate(s * 1.9)
      g.fillStyle = "#14121a"; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill()
      g.strokeStyle = "#2f2b38"; g.lineWidth = 1.4
      for (let q = 58; q < r - 6; q += 8) { g.beginPath(); g.arc(0, 0, q, 0, Math.PI * 2); g.stroke() }
      g.strokeStyle = "rgba(255,255,255,0.2)"; g.lineWidth = 34
      for (const a of [0.4, 0.4 + Math.PI]) { g.beginPath(); g.arc(0, 0, 92, a, a + 0.4); g.stroke() }
      g.fillStyle = color; g.beginPath(); g.arc(0, 0, 46, 0, Math.PI * 2); g.fill()
      g.fillStyle = "#fff4dc"; g.beginPath(); g.arc(0, -26, 5, 0, Math.PI * 2); g.fill(); g.fillRect(-20, 18, 40, 4); g.fillRect(-13, 27, 26, 3)
      g.fillStyle = "#14121a"; g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fill()
      g.restore()
      items.forEach((item, i) => {
        const q = Math.max(0, Math.min(1, (beat - 0.2 - i * 0.5) / 0.9)), e = 1 - (1 - q) ** 3
        if (q <= 0) return
        const a = -Math.PI / 2 + i / items.length * Math.PI * 2 + s * 0.12, d = 420 - 192 * e, up = Math.abs(Math.sin(beat * Math.PI * 1.5 + i)) * 7 * e
        g.save(); g.globalAlpha = e; g.translate(Math.cos(a) * d, Math.sin(a) * d - up); g.rotate(-0.7 + Math.sin(s * 2.4 + i) * 0.1)
        g.shadowColor = "#ffd98a"; g.shadowBlur = 20
        drawItem(g, item, 124, 76); g.restore()
      })
      frame = requestAnimationFrame(draw)
    }
    draw()
    return () => cancelAnimationFrame(frame)
  }, [cityId, color])
  return <canvas ref={canvas} className={styles.kit} />
}

// its sound; the kit's is sent a little at a time, so that leaving early stops it
function fanfare(prize: Prize): (() => void) | undefined {
  const volume = () => mixGain("effects")
  if (prize.kind !== "kit") {
    const up = prize.kind === "eggs" ? [79, 83, 86] : prize.kind === "skin" ? [67, 71, 74, 79, 83] : [67, 74, 79, 83]
    up.forEach((m, i) => playNote("bells", m, { at: 0.12 + i * 0.11, dur: 0.7, vel: 0.5 * volume() }))
    ;[55, 62, 67, 71].forEach(m => playNote("violin", m, { at: 0.12 + up.length * 0.11, dur: 1.5, vel: 0.35 * volume() }))
    return
  }
  const notes = codaNotes(SCORE_BARS - 1 - KIT_BARS, SCORE_BARS).sort((a, b) => a.at - b.at), born = performance.now()
  let sent = 0
  const send = () => {
    const now = (performance.now() - born) / 1000
    for (; sent < notes.length && notes[sent].at < now + 0.35; sent++) {
      const n = notes[sent], at = Math.max(0, n.at - now), vel = n.vel * volume()
      if (n.voice === "kick" || n.voice === "snare" || n.voice === "crash") playDrum(n.voice, at, vel)
      else playNote(n.voice, n.midi, { at, dur: n.dur, vel })
    }
  }
  send()
  const id = setInterval(send, 120)
  return () => clearInterval(id)
}
