"use client"

// The connection icon inside the header's Lobby / Local button: the arcs of a signal (1 to 3 lit by the ping and the
// loss, lib/chicken/net-quality.ts) while the Pátio is online, the same arcs crossed out in Local. Hovering it shows
// the numbers of the connection.
import { useId, useState, useSyncExternalStore } from "react"
import { netMeter, type NetStatus } from "@/lib/chicken/online-room"
import type { NetQuality } from "@/lib/chicken/net-quality"
import { cn } from "@/lib/utils"
import { useT } from "@/lib/i18n"

// the arcs: a fan of 90° pointing up, from its tip (13, 19) out; the inner one is a full slice
const ARCS = [
  "M13 19 L9.11 15.11 A5.5 5.5 0 0 1 16.89 15.11 Z",
  "M7.34 13.34 A8 8 0 0 1 18.66 13.34 L21.49 10.51 A12 12 0 0 0 4.51 10.51 Z",
  "M2.75 8.75 A14.5 14.5 0 0 1 23.25 8.75 L26.08 5.92 A18.5 18.5 0 0 0 -0.08 5.92 Z",
]
// lit arcs by quality: good, fair, poor
const LIT = ["", "text-[#ff6b5e]", "text-[#ffc24a]", "text-[#6fdc8c]"]

export type SignalState = "local" | "connecting" | "online"

export function SignalIcon({ state, bars, className }: { state: SignalState; bars: NetQuality["bars"]; className?: string }) {
  const off = state === "local"
  const cut = `net-signal-cut${useId().replace(/:/g, "")}`
  return (
    <svg viewBox="-1 0 28 20" aria-hidden className={cn("h-3 w-[17px] shrink-0", state === "connecting" && "animate-pulse", className)}>
      {off && (
        <defs>
          <mask id={cut}>
            <rect x="-1" y="0" width="28" height="20" fill="white" />
            <path d="M22.5 2.5 L5.5 19.5" stroke="black" strokeWidth="4.6" strokeLinecap="round" />
          </mask>
        </defs>
      )}
      <g mask={off ? `url(#${cut})` : undefined}>
        {ARCS.map((d, i) => {
          const lit = !off && state === "online" && i < bars
          return <path key={i} d={d} fill="currentColor" className={lit ? LIT[bars] : undefined} opacity={off || lit ? 1 : 0.28} />
        })}
      </g>
      {off && <path d="M22.5 2.5 L5.5 19.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
    </svg>
  )
}

const ms = (v: number | null) => (v === null ? "—" : `${v} ms`)

/** the icon of the Lobby / Local button, with the connection's numbers on hover */
export function NetSignal({ status, online, browsers, onHover }: { status: NetStatus; online: boolean; browsers: number; onHover?: (on: boolean) => void }) {
  const t = useT()
  const q = useSyncExternalStore(netMeter.subscribe, netMeter.read, netMeter.read)
  const [hover, setHover] = useState(false)
  const state: SignalState = !online || status === "off" ? "local" : status === "connecting" ? "connecting" : "online"
  const word = state === "local" ? t("Sem conexão com o servidor") : state === "connecting" ? t("Conectando ao servidor…")
    : q.bars === 0 ? t("Medindo a conexão…") : q.bars === 3 ? t("Conexão boa") : q.bars === 2 ? t("Conexão instável") : t("Conexão ruim")
  const rows: [string, string][] = state === "online" ? [
    [t("Ping"), ms(q.ping)],
    [t("Jitter"), ms(q.jitter)],
    [t("Perda de pacotes"), q.loss === null ? "—" : `${Math.round(q.loss * 100)}%`],
    [t("Atualizações"), q.rate !== null ? t("{n}/s", { n: q.rate }) : browsers < 2 ? t("só você no lobby") : "—"],
  ] : []
  return (
    <span className="relative -my-1 -ml-0.5 mr-1.5 inline-flex py-1 pl-0.5" role="img" aria-label={word} onMouseEnter={() => { setHover(true); onHover?.(true) }} onMouseLeave={() => { setHover(false); onHover?.(false) }}>
      <SignalIcon state={state} bars={q.bars} />
      {hover && (
        <span role="tooltip" className="pointer-events-none absolute left-1/2 top-full z-50 mt-2 w-max min-w-[11rem] -translate-x-1/2 rounded-md border border-white/15 bg-[#101713]/95 px-2.5 py-2 text-left font-sans text-[11px] normal-case tracking-normal text-[#dfe8df] shadow-lg">
          <span className={cn("block font-medium", state === "online" && LIT[q.bars])}>{word}</span>
          {!online && <span className="mt-0.5 block text-[#93a79a]">{t("Modo local: só os players deste computador.")}</span>}
          {rows.map(([k, v]) => (
            <span key={k} className="mt-1 flex justify-between gap-4"><span className="text-[#93a79a]">{k}</span><span className="font-mono tabular-nums">{v}</span></span>
          ))}
        </span>
      )}
    </span>
  )
}
