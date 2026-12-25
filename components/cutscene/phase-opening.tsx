"use client"

// Before a phase's playground: its cutscene over the whole screen, then the playground. The screen is black while the
// cutscene loads; its last scene stays there until the playground is standing behind it (lib/cutscene/curtain.ts).
import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { useT } from "@/lib/i18n"
import { PHASE_CUTSCENES, phaseOpening } from "@/lib/cutscene/phases"
import type { Cutscene } from "@/lib/cutscene/timeline"
import { lobbyFromUrl } from "@/lib/pigchicken/patio-store"
import { hushAudio } from "@/lib/pigchicken/sfx"
import { CutscenePlayer } from "./cutscene-player"
import styles from "./cutscene-player.module.css"

export function PhaseOpening({ patioId, onEnd }: { patioId: string; onEnd?: () => void }) {
  const t = useT(), [story, setStory] = useState<Cutscene<unknown> | null>(null), [over, setOver] = useState(false)
  const finish = () => { setOver(true); phaseOpening.over(patioId); onEnd?.() }
  useEffect(() => {
    let gone = false
    PHASE_CUTSCENES[patioId]().then(s => { if (!gone) setStory(s) }).catch(() => { if (!gone) finish() })
    return () => { gone = true }
    // (one cutscene for each opening: onEnd is the caller's of the moment it opened)
  }, [patioId])
  return createPortal(story && !over ? <CutscenePlayer story={story} into={patioId} skipLabel={t("Pular cena")} playLabel={t("Tocar")} onEnd={finish} /> : <div className={styles.stage} />, document.body)
}

const inAddress = () => phaseOpening.before(lobbyFromUrl())

/** The page of the Pátio: opened straight at a phase (a link, a reload), the phase only begins after its cutscene. */
export function PhaseGate({ children }: { children: ReactNode }) {
  const first = useSyncExternalStore(phaseOpening.subscribe, inAddress, phaseOpening.none)
  const inside = useSyncExternalStore(phaseOpening.subscribe, phaseOpening.playing, phaseOpening.none)
  // (the Pátio left behind goes on under the cutscene, without a sound)
  useEffect(() => { if (!inside) return; hushAudio(true); return () => hushAudio(false) }, [inside])
  if (first && !inside) return <PhaseOpening key={first} patioId={first} />
  return <>{children}{inside && <PhaseOpening key={inside} patioId={inside} />}</>
}
