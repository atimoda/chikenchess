"use client"

import type { Ref } from "react"
import { CHICKEN_ACTIONS } from "@/lib/chicken/controls"
import { useT } from "@/lib/i18n"
import type { GhostRecording } from "@/lib/pigchicken/ghost-recorder"

const ITEM_ACTIONS = ["fire", "melee", "throw", "reload"] as const
const POINTER_ACTION = { 0: "fire", 1: "throw", 2: "melee" } as const

export function GhostRecordingOverlay({ request, vignette, touch }: { request: GhostRecording; vignette: Ref<HTMLDivElement>; touch: boolean }) {
  const tr = useT()
  return <div ref={vignette} data-chicken-ignore data-ghost-recording
    className="fixed inset-0 z-[300] touch-none"
    style={{ background: "radial-gradient(ellipse 43% 48% at var(--ghost-x, 50%) var(--ghost-y, 50%), transparent 18%, rgb(0 0 0 / 68%) 100%)" }}
    onContextMenu={event => event.preventDefault()}
    onPointerMove={event => { request.pointer = { x: event.clientX, y: event.clientY } }}
    onPointerDown={event => {
      const action = POINTER_ACTION[event.button as keyof typeof POINTER_ACTION]
      if (!action || !request.definition.item) return
      event.currentTarget.setPointerCapture(event.pointerId)
      request.pointer = { x: event.clientX, y: event.clientY }
      request.pointerButtons[action] = true
      request.pointerTaps[action] = true
    }}
    onPointerUp={event => {
      const action = POINTER_ACTION[event.button as keyof typeof POINTER_ACTION]
      if (action) delete request.pointerButtons[action]
    }}
    onLostPointerCapture={() => { request.pointerButtons = {} }}
    onPointerCancel={() => { request.pointerButtons = {}; request.pointerTaps = {} }}>
    <div className="absolute left-1/2 top-4 flex max-w-[calc(100%-1rem)] -translate-x-1/2 items-center gap-3 rounded-lg border border-white/15 bg-black/85 px-3 py-2 font-mono text-xs text-white"
      onPointerDown={event => event.stopPropagation()}>
      <span role="status">{tr("Gravação de movimento")}</span>
      <button type="button" onClick={() => request.finish(true)} className="whitespace-nowrap rounded border border-white/25 px-2 py-1 hover:border-primary">
        {tr("Encerrar gravação")} <kbd className="hidden text-white/60 sm:inline">Esc</kbd>
      </button>
    </div>
    {touch && request.definition.item && <div className="absolute inset-x-4 top-20 flex flex-wrap justify-center gap-2">
      {ITEM_ACTIONS.map(action => <button type="button" key={action} className="rounded border border-white/25 bg-black/80 px-2 py-1 font-mono text-xs text-white"
        onPointerDown={event => {
          event.stopPropagation()
          event.currentTarget.setPointerCapture(event.pointerId)
          request.pointerButtons[action] = true
          request.pointerTaps[action] = true
        }}
        onPointerMove={event => event.stopPropagation()}
        onPointerUp={event => { event.stopPropagation(); delete request.pointerButtons[action] }}
        onLostPointerCapture={event => { event.stopPropagation(); delete request.pointerButtons[action] }}>
        {tr(CHICKEN_ACTIONS.find(bind => bind.key === action)!.label)}
      </button>)}
    </div>}
  </div>
}
