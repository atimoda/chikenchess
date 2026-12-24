"use client"

// The confirmation of a "Salvar no game": what changes (before → after), each with a checkbox to save it now or not
// (all ticked to start; the first row ticks or unticks them all), and Salvar N alterações / Cancelar. Above every panel.
import { useCallback, useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { showValue, type SaveChange } from "@/lib/admin/save-diff"

type Ask = { changes: SaveChange[]; where: string; resolve: (chosen: SaveChange[] | null) => void }

const keyOf = (c: SaveChange) => c.path.join("/")
const BOX = "h-3.5 w-3.5 shrink-0 cursor-pointer accent-[var(--primary)]"

/** [ask, element]: ask(changes, where) opens the confirmation and resolves with the changes ticked to save (null:
 *  cancelled); render the element. */
export function useSaveConfirm(): [(changes: SaveChange[], where: string) => Promise<SaveChange[] | null>, React.ReactNode] {
  const [ask, setAsk] = useState<Ask | null>(null)
  const [left, setLeft] = useState<ReadonlySet<string>>(new Set())
  const open = useRef<Ask | null>(null)
  const request = useCallback((changes: SaveChange[], where: string) => new Promise<SaveChange[] | null>(resolve => {
    const next = { changes, where, resolve }
    open.current = next
    setLeft(new Set())
    setAsk(next)
  }), [])
  const answer = (chosen: SaveChange[] | null) => { open.current?.resolve(chosen); open.current = null; setAsk(null) }
  const all = useRef<HTMLInputElement>(null)
  const chosen = ask ? ask.changes.filter(c => !left.has(keyOf(c))) : []
  const some = chosen.length > 0 && chosen.length < (ask?.changes.length ?? 0)
  useEffect(() => { if (all.current) all.current.indeterminate = some }, [some, ask])
  const toggle = (c: SaveChange) => setLeft(s => { const n = new Set(s), k = keyOf(c); if (!n.delete(k)) n.add(k); return n })
  const node = ask && typeof document !== "undefined" ? createPortal(
    <div role="presentation" className="fixed inset-0 z-[400] flex items-center justify-center bg-black/60 p-4" onPointerDown={e => { if (e.target === e.currentTarget) answer(null) }}>
      <div role="dialog" aria-modal="true" aria-label="Salvar no game" onKeyDown={e => { if (e.key === "Escape") answer(null) }}
        className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-xl border border-primary/30 bg-[#101713] font-mono text-xs text-[#d6e2d6] shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
        <div className="border-b border-white/10 px-4 py-3">
          <h2 className="text-sm text-white">Salvar no game</h2>
          <p className="mt-1 text-[11px] text-[#8a9a8a]">{ask.where}</p>
        </div>
        {ask.changes.length ? (
          <ul className="min-h-0 flex-1 overflow-y-auto px-4 py-2">
            <li className="flex border-b border-white/5 py-1.5">
              <input ref={all} type="checkbox" aria-label="Todas" className={BOX} checked={chosen.length === ask.changes.length}
                onChange={() => setLeft(chosen.length ? new Set(ask.changes.map(keyOf)) : new Set())} />
            </li>
            {ask.changes.map(c => {
              const on = !left.has(keyOf(c))
              return (
                <li key={keyOf(c)} className="border-b border-white/5 last:border-0">
                  <label className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 py-1.5">
                    <input type="checkbox" className={`${BOX} mt-px`} checked={on} onChange={() => toggle(c)} />
                    <span className={`min-w-0 break-words ${on ? "" : "opacity-45"}`}>{c.label}</span>
                    {c.text ? <span className={`col-span-2 col-start-2 min-w-0 space-y-0.5 break-words ${on ? "" : "opacity-45"}`}><span className="block text-[#8a9a8a]">{c.text[0]}</span><span className="block text-amber-300">→ {c.text[1]}</span></span>
                      : <span className={`whitespace-nowrap tabular-nums ${on ? "" : "opacity-45"}`}><span className="text-[#8a9a8a]">{showValue(c.before)}</span> → <span className="text-amber-300">{showValue(c.after)}</span></span>}
                  </label>
                </li>
              )
            })}
          </ul>
        ) : <p className="px-4 py-4 text-[#8a9a8a]">Nada mudou em relação ao que o jogo usa.</p>}
        <div className="flex justify-end gap-2 border-t border-white/10 px-4 py-3">
          <button type="button" onClick={() => answer(null)} className="h-8 rounded border border-white/20 px-3 hover:border-primary">Cancelar</button>
          {ask.changes.length > 0 && <button type="button" autoFocus disabled={!chosen.length} onClick={() => answer(chosen)}
            className="h-8 rounded border border-primary/60 bg-primary/10 px-3 tabular-nums hover:bg-primary/25 disabled:opacity-45 disabled:hover:bg-primary/10">Salvar {chosen.length} {chosen.length === 1 ? "alteração" : "alterações"}</button>}
        </div>
      </div>
    </div>,
    document.body,
  ) : null
  return [request, node]
}
