"use client"

// The Cofre on the left of the globe's ground (docs/mechanics/patio/piks.md, "Carteira e Cofre"): the
// player's wallet (lib/chicken/piks-wallet.ts) and golden eggs (the profile's), shown as a steel safe with the two
// amounts on its plate. When she comes back from a Pátio with Piks in her bag and eggs in her cesto, they are put away
// at once (takeHomecoming, depositGoldenEggs); here they fly out of her as bills and eggs once she has landed, the
// door swings open, each one that goes in adds its share to its number, and the door shuts with a thud. Its top is a
// platform she can stand on.
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import type { ChickenEngine } from "@/lib/chicken/engine"
import { getWallet, getWalletServer, subscribeWallet, takeHomecoming } from "@/lib/chicken/piks-wallet"
import { SAFE_FLIGHT, billAt, billGap, billPath, homeFlights, type BillPath, type Pt } from "@/lib/chicken/piks-safe"
import { depositGoldenEggs } from "@/lib/game-progression"
import { pikBillSvg } from "@/lib/pigchicken/piks-art"
import { goldEggSvg } from "@/lib/pigchicken/egg-art"
import { playWeaponSound } from "@/lib/pigchicken/sfx"
import { requestGameFrame, cancelGameFrame } from "@/lib/game-frame"
import { stageWidth } from "@/lib/stage-size"
import { useT } from "@/lib/i18n"
import { CHICKEN_GROUND_H } from "./chicken-layer"

// its width and its distance from the left edge for a window this wide (the height follows the art): on a wide
// screen it stands clear of the city list (components/campaign-city-list.tsx); on a narrow one that list is folded
export const safeLayout = (vw: number) => (vw < 768 ? { w: 70, left: 18 } : { w: 92, left: 325 })
const RATIO = 132 / 100
const BILL_HTML = `<svg viewBox="-21 -11 42 22" width="34" height="18" style="display:block;overflow:visible">${pikBillSvg()}</svg>`
const EGG_HTML = `<svg viewBox="-9 -11 18 22" width="18" height="22" style="display:block;overflow:visible">${goldEggSvg("safe-egg")}</svg>`

/** the span the chicken's entrance on the globe avoids: the Cofre plus a margin, so the money has a way to fly */
export function piksSafeAvoid(vw: number): [number, number][] {
  const { w, left } = safeLayout(vw)
  return [[Math.max(0, left - 90), left + w + 90]]
}

// how many piles of bills show inside when the door is open
const pilesFor = (n: number) => (n <= 0 ? 0 : Math.min(6, Math.ceil(Math.log10(n + 1) * 1.6)))

export function PiksSafe({ engine, eggs }: { engine: ChickenEngine | null; eggs: number }) {
  const t = useT()
  const wallet = useSyncExternalStore(subscribeWallet, getWallet, getWalletServer)
  const [layout, setLayout] = useState(() => safeLayout(1024))
  const [pending, setPending] = useState(0) // Piks already in the wallet that are still flying in
  const [pendingEggs, setPendingEggs] = useState(0) // and eggs already in the profile
  const [open, setOpen] = useState(false)
  const [flash, setFlash] = useState(false)
  const engineRef = useRef(engine)
  engineRef.current = engine
  const safeRef = useRef<HTMLDivElement>(null)
  const skyRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const place = () => setLayout(l => { const n = safeLayout(stageWidth()); return l.w === n.w && l.left === n.left ? l : n })
    place()
    window.addEventListener("resize", place)
    return () => window.removeEventListener("resize", place)
  }, [])

  // coming home: what she brought goes into the wallet now; the bills only show it
  // (kept in a ref: in development the effect runs twice, and the second run must still show the same amount)
  const homeRef = useRef<{ piks: number; eggs: number } | null>(null)
  useEffect(() => {
    if (!homeRef.current) {
      homeRef.current = takeHomecoming()
      if (homeRef.current.eggs) depositGoldenEggs(homeRef.current.eggs)
    }
    const { piks: total, eggs: totalEggs } = homeRef.current
    if (!total && !totalEggs) return
    const done = () => { homeRef.current = { piks: 0, eggs: 0 } }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduce || document.hidden) { done(); return }
    const values = homeFlights(total, totalEggs), gap = billGap(values.length)
    let left = total, leftEggs = totalEggs, raf = 0, start = 0, landedAt = 0, streamAt = 0, launched = 0, arrived = 0, lastSound = -Infinity, doneAt = 0
    const flying: { el: HTMLDivElement; path: BillPath; at: number; value: number; egg: boolean }[] = []
    const timers: ReturnType<typeof setTimeout>[] = []
    setPending(total); setPendingEggs(totalEggs)

    const mouth = (): Pt => {
      const r = safeRef.current?.getBoundingClientRect()
      return r ? { x: r.left + r.width * 0.5, y: r.top + r.height * 0.36 } : { x: 60, y: window.innerHeight - 80 }
    }
    const body = (): Pt => {
      const s = engineRef.current?.getMotionState()
      return s ? { x: s.x, y: s.y - 70 * s.scale } : { x: window.innerWidth / 2, y: window.innerHeight * 0.6 }
    }
    const pulse = () => safeRef.current?.animate([{ transform: "scale(1)" }, { transform: "scale(1.07, 0.94)" }, { transform: "scale(1)" }], { duration: 170, easing: "ease-out" })
    const shut = () => {
      setOpen(false)
      timers.push(setTimeout(() => { playWeaponSound("safeShut", null); setFlash(true) }, 140))
      timers.push(setTimeout(() => setFlash(false), 600))
    }
    const finish = () => {
      cancelGameFrame(raf)
      for (const f of flying) f.el.remove()
      flying.length = 0
      left = 0; leftEggs = 0; setPending(0); setPendingEggs(0); setOpen(false)
    }
    const frame = (now: number) => {
      if (!start) start = now
      if (!streamAt) {
        // she has to be standing (not still falling or coming out of the portal) for a moment
        const e = engineRef.current, s = e?.getMotionState()
        const standing = !!s && s.grounded && !e!.getPortalTransit() && s.state !== "portal" && s.state !== "portalArrival"
        landedAt = standing ? landedAt || now : 0
        if ((landedAt && now - landedAt >= SAFE_FLIGHT.settle) || now - start >= SAFE_FLIGHT.waitMax) {
          streamAt = now
          setOpen(true)
          playWeaponSound("safeOpen", null)
        }
      }
      if (streamAt) {
        while (launched < values.length && now >= streamAt + launched * gap) {
          const el = document.createElement("div")
          const v = values[launched]
          el.style.cssText = "position:absolute;left:0;top:0;will-change:transform;filter:drop-shadow(0 2px 1px rgba(0,0,0,.35))"
          el.innerHTML = v.egg ? EGG_HTML : BILL_HTML
          skyRef.current?.appendChild(el)
          const path = billPath(body(), mouth())
          if (v.egg) path.spin /= 3
          flying.push({ el, path, at: now, value: v.value, egg: v.egg })
          launched++
        }
        const to = mouth()
        for (let i = flying.length - 1; i >= 0; i--) {
          const f = flying[i], k = (now - f.at) / f.path.ms
          if (k >= 1) {
            f.el.remove(); flying.splice(i, 1)
            arrived++
            if (f.egg) { leftEggs -= f.value; setPendingEggs(Math.max(0, leftEggs)) } else { left -= f.value; setPending(Math.max(0, left)) }
            pulse()
            if (now - lastSound > 70) { playWeaponSound(f.egg ? "egg" : "piks", null); lastSound = now }
            continue
          }
          const p = billAt(f.path, to, k)
          f.el.style.transform = f.egg
            ? `translate(${p.x - 9}px, ${p.y - 11}px) rotate(${p.angle}deg) scale(${p.scale * 1.15})`
            : `translate(${p.x - 17}px, ${p.y - 9}px) rotate(${p.angle}deg) rotateX(${p.flutter * 55}deg) scale(${p.scale})`
        }
        if (arrived >= values.length) {
          doneAt ||= now
          if (now - doneAt >= SAFE_FLIGHT.shut) { done(); shut(); return }
        }
      }
      raf = requestGameFrame(frame)
    }
    raf = requestGameFrame(frame)
    // a hidden page skips the rest: the number shows the whole amount at once
    const onHide = () => { if (document.hidden) { done(); finish() } }
    document.addEventListener("visibilitychange", onHide)
    return () => {
      document.removeEventListener("visibilitychange", onHide)
      timers.forEach(clearTimeout)
      finish()
    }
  }, [])

  const { w, left } = layout, h = Math.round(w * RATIO)
  const shown = Math.max(0, wallet - pending), amount = shown.toLocaleString()
  const shownEggs = Math.max(0, eggs - pendingEggs), eggAmount = shownEggs.toLocaleString()
  const piles = pilesFor(wallet)
  return (
    <>
      <div
        ref={safeRef}
        data-chicken-platform
        role="img"
        aria-label={t("Cofre: {n} Piks, {e} ovos de ouro", { n: amount, e: eggAmount })}
        className="pointer-events-none fixed z-[66] select-none"
        style={{ width: w, height: h, left, bottom: CHICKEN_GROUND_H - 3, transformOrigin: "50% 100%" }}
      >
        <svg viewBox="0 0 100 132" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="piks-safe-body" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#6d7f8c" /><stop offset="0.55" stopColor="#4b5b67" /><stop offset="1" stopColor="#36434d" />
            </linearGradient>
          </defs>
          <rect x="12" y="120" width="16" height="10" rx="2" fill="#161d22" />
          <rect x="72" y="120" width="16" height="10" rx="2" fill="#161d22" />
          <rect x="3" y="3" width="94" height="118" rx="9" fill="url(#piks-safe-body)" stroke="#161d22" strokeWidth="3" />
          {/* the plate where the amounts show: the Piks over the eggs */}
          <rect x="13" y="87" width="74" height="28" rx="3" fill="#0d1215" stroke="#161d22" strokeWidth="1.5" />
          <rect x="8" y="6.5" width="84" height="4" rx="2" fill="#fff" opacity="0.13" />
          {/* inside: dark, a shelf and the piles of bills (only seen with the door open) */}
          <rect x="12" y="13" width="76" height="70" rx="5" fill="#11171b" />
          <rect x="14" y="47" width="72" height="2.5" fill="#28323a" />
          {Array.from({ length: piles }, (_, i) => {
            const shelf = i < 3 ? 46 : 80, x = 20 + (i % 3) * 22, tall = 6 + ((i * 7) % 5) * 2
            return <g key={i}>{Array.from({ length: tall / 2 }, (_, j) => <rect key={j} x={x} y={shelf - 2 - j * 2} width="16" height="2.4" rx="0.6" fill={j % 2 ? "#4db046" : "#58c04f"} stroke="#1f6a2c" strokeWidth="0.5" />)}</g>
          })}
          <rect x="7" y="20" width="6" height="12" rx="2" fill="#262f36" />
          <rect x="7" y="64" width="6" height="12" rx="2" fill="#262f36" />
        </svg>
        {/* the door, hinged on its left side */}
        <div
          className="absolute"
          style={{
            left: "12%", top: `${13 / 1.32}%`, width: "76%", height: `${70 / 1.32}%`, transformOrigin: "0 50%",
            transform: open ? "perspective(240px) rotateY(-80deg)" : "perspective(240px) rotateY(0deg)",
            transition: open ? "transform 240ms cubic-bezier(.3,.7,.4,1), filter 240ms" : "transform 170ms cubic-bezier(.6,0,.9,.5), filter 170ms",
            filter: open ? "brightness(.75)" : "none",
          }}
        >
          <svg viewBox="0 0 76 70" className="h-full w-full overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id="piks-safe-door" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" stopColor="#80939f" /><stop offset="1" stopColor="#4d5d69" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="76" height="70" rx="5" fill="url(#piks-safe-door)" stroke="#161d22" strokeWidth="2.5" />
            <rect x="5" y="5" width="66" height="60" rx="3" fill="none" stroke="#000" strokeOpacity="0.28" strokeWidth="1.5" />
            <rect x="6.5" y="6.5" width="63" height="57" rx="2.5" fill="none" stroke="#fff" strokeOpacity="0.1" />
            {/* the handle: three spokes that turn as the door opens */}
            <g style={{ transformBox: "fill-box", transformOrigin: "center", transform: open ? "rotate(-120deg)" : "none", transition: "transform 240ms" }}>
              {[0, 120, 240].map(a => <g key={a} transform={`rotate(${a} 19 33)`}><line x1="19" y1="33" x2="19" y2="23.5" stroke="#c9a43f" strokeWidth="2.6" strokeLinecap="round" /><circle cx="19" cy="22.5" r="2.4" fill="#e2c25e" stroke="#5c4712" strokeWidth="0.8" /></g>)}
              <circle cx="19" cy="33" r="3.6" fill="#c9a43f" stroke="#5c4712" strokeWidth="1" />
            </g>
            {/* the dial */}
            <circle cx="48" cy="32" r="14" fill="#c9a43f" stroke="#5c4712" strokeWidth="1.8" />
            <circle cx="48" cy="32" r="10.6" fill="#27313a" />
            {Array.from({ length: 12 }, (_, i) => <line key={i} x1="48" y1="22.6" x2="48" y2={i % 3 ? "24.4" : "25.6"} stroke="#d8dde1" strokeWidth="0.9" transform={`rotate(${i * 30} 48 32)`} />)}
            <g style={{ transformBox: "fill-box", transformOrigin: "center", transform: open ? "rotate(200deg)" : "none", transition: "transform 240ms" }}>
              <circle cx="48" cy="32" r="5" fill="#c9a43f" stroke="#5c4712" strokeWidth="0.8" />
              <line x1="48" y1="32" x2="48" y2="27.6" stroke="#5c4712" strokeWidth="1.2" strokeLinecap="round" />
            </g>
            <path d="M48 16.2 l-2 -3 h4 z" fill="#e2c25e" />
            {/* the Pig's snout, the mark of the Piks */}
            <ellipse cx="38" cy="56" rx="7.5" ry="5.2" fill="#c9a43f" stroke="#5c4712" strokeWidth="1.1" />
            <ellipse cx="35.4" cy="56" rx="1.4" ry="2.3" fill="#5c4712" />
            <ellipse cx="40.6" cy="56" rx="1.4" ry="2.3" fill="#5c4712" />
          </svg>
        </div>
        {([[amount, 87, "#7ee2a8", "#eafff1"], [eggAmount, 101, "#ffd34a", "#fff4c8"]] as const).map(([text, y, color, lit]) => (
          <div
            key={y}
            aria-hidden="true"
            className="absolute flex items-center justify-center font-mono font-bold leading-none tabular-nums transition-[color,text-shadow] duration-300"
            style={{ left: "13%", width: "74%", top: `${y / 1.32}%`, height: `${14 / 1.32}%`, fontSize: Math.max(7, Math.min(w * 0.13, (w * 0.7) / Math.max(4, Math.max(amount.length, eggAmount.length) * 0.62))), color: flash ? lit : color, textShadow: `0 0 ${flash ? 6 : 3}px ${color}${flash ? "" : "73"}` }}
          >{text}</div>
        ))}
      </div>
      <div ref={skyRef} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[205] overflow-hidden" style={{ perspective: 600 }} />
    </>
  )
}
