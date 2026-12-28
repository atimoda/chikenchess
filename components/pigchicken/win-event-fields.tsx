"use client"

// What a win does (lib/pigchicken/win-event.ts), as the Editar panel of any game edits it: the fireworks, the items
// that jump out and their Piks. In a group of its own, closed until it is asked for; children: the game's own fields
// for that moment, first in it.
import { useState, type ReactNode } from "react"
import { PatioDisclosure } from "@/components/ui/patio-disclosure"
import { useT } from "@/lib/i18n"
import type { WinEvent } from "@/lib/pigchicken/win-event"
import { LootList, PiksField } from "./chest-fields"
import { FireworkFields } from "./firework-fields"

export function WinEventFields({ title, name, value, onChange, onEnd, onTest, children }: {
  title: string; name: string; value: WinEvent; onChange: (value: WinEvent, step: string) => void; onEnd?: () => void; onTest?: () => void; children?: ReactNode
}) {
  const t = useT(), [open, setOpen] = useState(false)
  const set = (patch: Partial<WinEvent>, step: string) => onChange({ ...value, ...patch }, `${name}-${step}`)
  return <PatioDisclosure title={title} open={open} onToggle={setOpen}>
    {open && <div className="grid gap-field px-1 pb-2">
      {children}
      <FireworkFields value={value.fireworks} onChange={(fireworks, step) => set({ fireworks }, step ?? "fireworks")} onEnd={onEnd} onTest={onTest} />
      <LootList label={t("Prêmio")} groupLabel={t("Prêmio")} loot={value.prize} onChange={(prize, step) => set({ prize }, step ?? "prize")} />
      <PiksField value={value.piks} onChange={piks => set({ piks }, "piks")} />
    </div>}
  </PatioDisclosure>
}
