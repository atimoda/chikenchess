import { useEffect, useRef, useState } from "react"
import { loadScore } from "@/lib/score/catalog"
import { chooseScore, repertoire, type Choice, type Stage } from "@/lib/score/performers"
import { playScore, type ScorePlayer } from "@/lib/score/player"
import type { Score } from "@/lib/score/score"

function read(key: string) {
  try { return localStorage.getItem(key) } catch { return null }
}
function save(key: string, value: string) {
  try { localStorage.setItem(key, value) } catch { /* session only */ }
}

export function useStageMusic(stage: Stage, key: string) {
  const ids = repertoire(stage)
  const [on, setOn] = useState(() => read(key) !== "off")
  const [sheet, setSheet] = useState(() => read(key + ":sheet") === "on")
  const [track, setTrack] = useState(() => {
    const saved = read(key + ":choice") as Choice
    const choice = saved === "random" || ids.includes(saved) ? saved : stage.score
    return { choice, id: chooseScore(ids, choice) }
  })
  const [loaded, setLoaded] = useState<Score | null>(null)
  const score = loaded?.id === track.id ? loaded : null
  const player = useRef<ScorePlayer | null>(null)
  const position = useRef(0)

  useEffect(() => {
    let cancelled = false
    void loadScore(track.id).then(s => { if (!cancelled) setLoaded(s) }).catch(() => { /* offline */ })
    return () => { cancelled = true }
  }, [track.id])

  useEffect(() => { position.current = 0 }, [track])
  useEffect(() => {
    if (!score || !on) return
    const stop = () => {
      if (!player.current) return
      position.current = player.current.position()
      player.current.stop()
      player.current = null
    }
    const sync = () => {
      if (document.hidden) { stop(); return }
      if (player.current) return
      player.current = playScore(score, {
        parts: stage.performers.map(p => p.parts[track.id]!.part),
        volume: stage.volume, rest: stage.rest, start: position.current,
        onEnded: () => setTrack({ choice: track.choice, id: chooseScore(repertoire(stage), track.choice, track.id) }),
      })
    }
    sync()
    document.addEventListener("visibilitychange", sync)
    return () => { document.removeEventListener("visibilitychange", sync); stop() }
  }, [score, stage, track, on])

  return {
    ...track, ids, on, sheet, score, player, position,
    select(choice: Choice) {
      save(key + ":choice", choice)
      setTrack({ choice, id: chooseScore(ids, choice, track.id) })
    },
    toggle() { save(key, on ? "off" : "on"); setOn(!on) },
    toggleSheet() { save(key + ":sheet", sheet ? "off" : "on"); setSheet(!sheet) },
  }
}

export type StageMusic = ReturnType<typeof useStageMusic>
