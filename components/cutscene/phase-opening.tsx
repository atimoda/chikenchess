"use client"

// Before a phase's playground: its cutscene over the whole screen, then the playground. The screen stays black
// while the cutscene loads and while the playground opens.
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { useT } from "@/lib/i18n"
import { markCutsceneSeen, PHASE_CUTSCENES } from "@/lib/cutscene/phases"
import type { Cutscene } from "@/lib/cutscene/timeline"
import { CutscenePlayer } from "./cutscene-player"
import styles from "./cutscene-player.module.css"

export function PhaseOpening({ patioId, onEnd }: { patioId: string; onEnd: () => void }) {
  const t = useT(), [story, setStory] = useState<Cutscene<unknown> | null>(null), [over, setOver] = useState(false)
  const finish = () => { markCutsceneSeen(patioId); setOver(true); onEnd() }
  useEffect(() => {
    let gone = false
    PHASE_CUTSCENES[patioId]().then(s => { if (!gone) setStory(s) }).catch(() => { if (!gone) { setOver(true); onEnd() } })
    return () => { gone = true }
    // (one cutscene for each opening: onEnd is the caller's of the moment it opened)
  }, [patioId])
  return createPortal(story && !over ? <CutscenePlayer story={story} skipLabel={t("Pular cena")} onEnd={finish} /> : <div className={styles.stage} />, document.body)
}
