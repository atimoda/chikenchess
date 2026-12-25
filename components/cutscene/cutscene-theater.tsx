"use client"

// The page /cutscene: watches the first cutscene alone, before it opens its phase of the campaign. The big button is
// there because a browser only lets a page make sound after a click.
import { useState } from "react"
import { Play } from "lucide-react"
import { useT } from "@/lib/i18n"
import { delivery } from "@/lib/cutscene/delivery"
import { CutscenePlayer } from "./cutscene-player"
import styles from "./cutscene-player.module.css"

export function CutsceneTheater() {
  const t = useT(), [playing, setPlaying] = useState(false)
  if (playing) return <CutscenePlayer story={delivery} skipLabel={t("Pular cena")} playLabel={t("Tocar")} onEnd={() => setPlaying(false)} />
  return (
    <main className={styles.lobby}>
      <button type="button" autoFocus data-pad-start="" className={styles.play} aria-label={t("Tocar")} onClick={() => setPlaying(true)}><Play aria-hidden="true" /></button>
    </main>
  )
}
