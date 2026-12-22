"use client"

// The map's ChckChss LAB button: a click opens the lab's opening screen (same look as the character select),
// and its Go on. enters /creative. Esc, the X or a click outside the panel close it and stay on the map. A
// ctrl/cmd/middle click still opens /creative straight away in a new tab.
import { useEffect, useRef, useState, type MouseEvent } from "react"
import { createPortal } from "react-dom"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Music2, X } from "lucide-react"
import { useT } from "@/lib/i18n"
import styles from "./creative-lab-link.module.css"

export const CREATIVE_LABEL = "ChckChss LAB"

export function CreativeLabLink({ className, chickenId }: { className?: string; chickenId: string }) {
  const [open, setOpen] = useState(false)
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    setOpen(true)
  }
  return (
    <>
      <Link href="/creative" data-chicken-platform data-chicken-id={chickenId} className={className} onClick={onClick}>
        <Music2 aria-hidden="true" className="size-3.5" />{CREATIVE_LABEL}
      </Link>
      {open && createPortal(<CreativeIntro onClose={() => setOpen(false)} />, document.body)}
    </>
  )
}

function CreativeIntro({ onClose }: { onClose: () => void }) {
  const t = useT()
  const router = useRouter()
  const goRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)
  useEffect(() => { goRef.current?.focus({ preventScroll: true }) }, [])
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || [...document.querySelectorAll("[role=dialog][aria-modal=true]")].some(d => d !== dialogRef.current)) return
      e.preventDefault(); closeRef.current()
    }
    window.addEventListener("keydown", esc)
    return () => window.removeEventListener("keydown", esc)
  }, [])

  return (
    <div ref={dialogRef} data-chicken-ignore role="dialog" aria-modal="true" aria-label={CREATIVE_LABEL} onPointerDown={e => { if (e.target === e.currentTarget) onClose() }}
      className="fixed inset-0 z-[320] grid place-items-center overflow-y-auto p-3 font-sans text-white animate-in fade-in duration-200">
      <div aria-hidden="true" className={styles.glow}>
        <div className={styles.beamsA} />
        <div className={styles.beamsB} />
        <div className={styles.halo} />
      </div>
      <div className="relative z-10 grid w-[min(520px,100%)] justify-items-center gap-5 rounded-2xl bg-[#0b110e]/90 px-6 pb-6 pt-5 text-center shadow-[0_0_56px_rgba(50,140,255,0.28),0_25px_50px_-12px_rgba(0,0,0,0.8)] ring-1 ring-white/10 backdrop-blur">
        <button type="button" onClick={onClose} aria-label={t("Voltar")} title={t("Voltar")} className="absolute right-3 top-3 grid h-8 w-8 cursor-pointer place-items-center rounded-md text-[#93a79a] hover:bg-white/10 hover:text-white">
          <X className="h-4 w-4" />
        </button>
        <h2 className="text-xl font-bold tracking-wide">{t("This is our lab.")}</h2>
        <div className="grid gap-2 text-[15px] leading-snug text-[#c9d6cd]">
          <p>{t("You can study chess games and positions here.")}</p>
          <p>{t("Or compose musical kits to play along with friends.")}</p>
          <p>{t("Call a friend to play an impossible match.")}</p>
        </div>
        <button ref={goRef} type="button" data-pad-start onClick={() => router.push("/creative")}
          className="h-11 min-w-44 cursor-pointer rounded-full border border-[#7cc4ff]/70 bg-[#0a1a4a]/85 px-6 font-semibold text-white shadow-[0_0_18px_rgba(60,150,255,0.6)] outline-none transition hover:bg-[#123080]/90 focus-visible:ring-2 focus-visible:ring-[#7cc4ff] active:scale-95">
          {t("Go on.")}
        </button>
      </div>
    </div>
  )
}
