"use client"

import { useEffect, useId, useState, useRef } from "react"
import { createPortal } from "react-dom"
import { ArrowDown, ArrowUp, Pencil, Trash2, X } from "lucide-react"
import { StepSelect } from "@/components/ui/step-select"
import { CHICKEN_ACTIONS } from "@/lib/chicken/controls"
import { LOOK_ART } from "@/lib/chicken/look-art"
import { useLocale, useT } from "@/lib/i18n"
import { CHALK_TEXT_MAX, TRAINING_DEMOS, chalkboardForDemo, isDemoId, type ChalkboardParams, type GhostId } from "@/lib/pigchicken/chalkboard"
import type { GhostSessionMode } from "@/lib/pigchicken/ghost-recorder"
import { DEFAULT_ITEMS, type ItemId } from "@/lib/pigchicken/items"
import { GHOST_ACTIONS, GHOST_ITEMS, GHOST_INPUT_MODES, GHOST_NAME_MAX, GHOST_STEPS_MAX, GHOST_STEP_TIME, ghostIds, newGhost, newGhostStep, normalizeGhost, resolveGhost, type GhostAction, type GhostCatalog, type GhostDefinition, type GhostInputMode, type GhostStep } from "@/lib/pigchicken/ghosts"

const FIELD = "min-w-0 rounded-md border border-white/15 bg-[#0b110e] px-2 py-1.5 focus-visible:border-primary"
const BUTTON = "cursor-pointer! disabled:cursor-default! min-h-8 rounded-md border border-white/15 px-2 py-1 hover:border-primary disabled:opacity-40"
const ICON = "cursor-pointer! disabled:cursor-default! grid size-8 shrink-0 place-items-center rounded-md hover:bg-white/10 disabled:opacity-30"
const ACTIONS = CHICKEN_ACTIONS.filter(({ key }) => GHOST_ACTIONS.some(action => action === key))
const CREATE_GHOST = "new-ghost"

export type GhostCatalogFields = {
  catalog?: GhostCatalog
  onSession?: (ghost: GhostDefinition, mode: GhostSessionMode, done: (steps: GhostStep[]) => void) => boolean
  onCommit: (id: GhostId, ghost: GhostDefinition | null) => void
}

export function GhostFields({ board, catalog, onChange, onCommit, onSession }: GhostCatalogFields & {
  board: ChalkboardParams
  onChange: (board: ChalkboardParams) => void
}) {
  const tr = useT()
  const locale = useLocale()
  const [editing, setEditing] = useState<GhostId | typeof CREATE_GHOST | null>(null)
  const collator = new Intl.Collator(locale, { sensitivity: "base", numeric: true })
  const options = ghostIds(catalog).map(id => {
    const name = resolveGhost(catalog, id)!.name
    return { id, label: isDemoId(id) && name === TRAINING_DEMOS[id].label ? tr(name) : name }
  }).sort((a, b) => collator.compare(a.label, b.label))
  const selected = resolveGhost(catalog, board.demo)
  const current = selected ? board.demo : ""
  const initial = editing && editing !== CREATE_GHOST ? resolveGhost(catalog, editing) : undefined
  const labels = {
    edit: tr("Editar fantasma"),
    select: tr("Movimento do fantasma"),
  }
  return <>
    <div className="grid gap-1">
      <span>{tr("Fantasma")}</span>
      <div className="flex items-center gap-1.5">
        <StepSelect value={current} aria-label={labels.select} className={`h-9 flex-1 ${FIELD}`} onChange={e => {
          if (e.target.value === CREATE_GHOST) setEditing(CREATE_GHOST)
          else {
            const id = e.target.value as GhostId | ""
            onChange(chalkboardForDemo(board, id, resolveGhost(catalog, id)?.text, selected?.text))
          }
        }}>
          <option value="">{tr("Nenhum")}</option>
          {options.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          <option value={CREATE_GHOST} data-skip>{tr("Criar um novo")}</option>
        </StepSelect>
        <button type="button" className={`${ICON} border border-white/15`} disabled={!current}
          title={labels.edit} aria-label={labels.edit} onClick={() => setEditing(current || null)}>
          <Pencil className="size-4" />
        </button>
      </div>
    </div>
    {editing && (editing === CREATE_GHOST || initial) && <GhostEditor key={editing} initial={initial} onSession={onSession} onClose={() => setEditing(null)}
      onSave={ghost => onCommit(editing === CREATE_GHOST ? `ghost-${crypto.randomUUID?.() ?? Date.now().toString(36) + "-" + Math.random().toString(36).slice(2)}` : editing, ghost)}
      onDelete={editing === CREATE_GHOST ? undefined : () => onCommit(editing, null)} />}
  </>
}

function GhostEditor({ initial, onSave, onDelete, onClose, onSession }: Pick<GhostCatalogFields, "onSession"> & {
  initial?: GhostDefinition
  onSave: (ghost: GhostDefinition) => void
  onDelete?: () => void
  onClose: () => void
}) {
  const tr = useT()
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useId()
  const [draft, setDraft] = useState(() => initial ?? newGhost())
  const [playing, setPlaying] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  useEffect(() => {
    const el = dialog.current
    if (playing) return
    el?.showModal()
    return () => el?.close()
  }, [playing])
  const patch = (change: Partial<GhostDefinition>) => setDraft(prev => ({ ...prev, ...change }))
  const updateStep = (index: number, step: GhostStep) => patch({ steps: draft.steps.map((old, i) => i === index ? step : old) })
  const moveStep = (index: number, offset: number) => {
    const next = [...draft.steps]
    const [step] = next.splice(index, 1)
    next.splice(index + offset, 0, step)
    patch({ steps: next })
  }
  const close = () => { dialog.current?.close(); onClose() }
  const begin = (mode: GhostSessionMode) => {
    const definition = normalizeGhost({ ...draft, name: draft.name.trim() || tr("Fantasma") })
    if (!definition) return
    const started = onSession?.(definition, mode, steps => {
      if (steps.length) patch({ steps })
      setPlaying(false)
    })
    if (started) {
      dialog.current?.close()
      setPlaying(true)
    }
  }
  return createPortal(
    <dialog ref={dialog} role="dialog" aria-labelledby={title} data-chicken-ignore
      className="fixed inset-0 m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto rounded-xl border border-primary/30 bg-[#101713] p-4 font-mono text-xs text-white backdrop:bg-black/70 sm:p-5"
      onKeyDown={e => e.stopPropagation()} onCancel={e => { e.preventDefault(); close() }}>
      <form className="grid gap-4" onSubmit={e => {
        e.preventDefault()
        const ghost = normalizeGhost(draft)
        if (ghost) { onSave(ghost); close() }
      }}>
        <div className="flex items-center justify-between gap-2">
          <h2 id={title} className="text-base">{tr("Editor de Fantasma")}</h2>
          <button type="button" className={ICON} aria-label={tr("Fechar")} onClick={close}><X className="size-4" /></button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid content-start gap-3">
            <label className="grid gap-1">
              {tr("Nome")}
              <input className={FIELD} value={draft.name} required maxLength={GHOST_NAME_MAX} onChange={e => patch({ name: e.target.value })} />
            </label>
            <label className="grid gap-1">
              {tr("Direção inicial")}
              <select className={FIELD} value={draft.face} onChange={e => patch({ face: e.target.value === "-1" ? -1 : 1 })}>
                <option value={1}>{tr("Direita")}</option><option value={-1}>{tr("Esquerda")}</option>
              </select>
            </label>
          </div>
          <div className="grid content-start gap-3">
            <label className="grid gap-1">
              {tr("Raça")}
              <select className={FIELD} value={draft.breed} onChange={e => patch({ breed: e.target.value })}>
                {LOOK_ART.BREEDS.map(breed => <option value={breed.id} key={breed.id}>{tr(breed.label)}</option>)}
              </select>
            </label>
            <label className="grid gap-1">
              {tr("Item equipado")}
              <select className={FIELD} value={draft.item ?? ""} onChange={e => patch({ item: (e.target.value || undefined) as ItemId | undefined })}>
                <option value="">{tr("Nenhum")}</option>
                {GHOST_ITEMS.map(id => <option value={id} key={id}>{tr(DEFAULT_ITEMS[id].name)}</option>)}
              </select>
            </label>
          </div>
          <div className="grid content-center gap-2 sm:col-span-2">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={draft.waitForGround} onChange={e => patch({ waitForGround: e.target.checked })} />{tr("Esperar pelo chão")}
            </label>
          </div>
          <label className="grid gap-1 sm:col-span-2">
            {tr("Texto sugerido")}
            <textarea rows={2} className={`resize-y ${FIELD}`} value={draft.text} maxLength={CHALK_TEXT_MAX} onChange={e => patch({ text: e.target.value })} />
          </label>
        </div>
        <fieldset className="grid min-w-0 gap-2">
          <legend className="mb-2 text-sm">{tr("Sequência de movimentos")}</legend>
          <p className="text-white/70">{tr("Apertar mantém a ação até Soltar. Clique simples aperta e solta.")}</p>
          {onSession && <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={`${BUTTON} inline-flex h-11 items-center gap-2.5 px-4 text-sm font-semibold`} onClick={() => begin("record")}>
              <span aria-hidden="true" className="size-2.5 rounded-full bg-red-500" />
              {tr("Gravar")}
            </button>
            <button type="button" className={BUTTON} onClick={() => begin("test")}>{tr("Testar")}</button>
          </div>}
          {draft.steps.map((step, index) => <GhostStepFields key={index} armed={!!draft.item} step={step} index={index} count={draft.steps.length}
            onChange={value => updateStep(index, value)} onMove={offset => moveStep(index, offset)}
            onDelete={() => patch({ steps: draft.steps.filter((_, i) => i !== index) })} />)}
          <button type="button" className={`justify-self-start ${BUTTON}`} disabled={draft.steps.length >= GHOST_STEPS_MAX}
            onClick={() => patch({ steps: [...draft.steps, newGhostStep()] })}>{tr("Adicionar passo")}</button>
        </fieldset>
        <div className="flex flex-wrap justify-end gap-2">
          {onDelete && !confirmDelete && <button type="button" className={`mr-auto text-red-300 ${BUTTON}`} onClick={() => setConfirmDelete(true)}>{tr("Excluir")}</button>}
          {confirmDelete ? <>
            <p className="w-full text-red-200">{tr("Excluir este fantasma de todos os Textos e Lousas deste Pátio?")}</p>
            <button type="button" className={BUTTON} onClick={() => setConfirmDelete(false)}>{tr("Cancelar")}</button>
            <button type="button" className={`${BUTTON} border-red-400/60 text-red-200`} onClick={() => { onDelete?.(); close() }}>{tr("Excluir")}</button>
          </> : <>
            <button type="button" className={BUTTON} onClick={close}>{tr("Cancelar")}</button>
            <button type="submit" className={`${BUTTON} bg-primary text-black`} disabled={!draft.name.trim()}>{tr(initial ? "Salvar" : "Criar")}</button>
          </>}
        </div>
      </form>
    </dialog>, document.body)
}

function GhostStepFields({ step, index, count, onChange, onMove, onDelete, armed }: {
  armed: boolean
  step: GhostStep
  index: number
  count: number
  onChange: (step: GhostStep) => void
  onMove: (offset: number) => void
  onDelete: () => void
}) {
  const tr = useT()
  const available = GHOST_ACTIONS.filter(action => (armed || ACTIONS.some(bind => bind.key === action && !bind.group)) && !step.inputs.some(input => input.action === action))
  const modes = { press: tr("Apertar"), release: tr("Soltar"), tap: tr("Clique simples") }
  return <fieldset className="grid min-w-0 gap-2 rounded-md border border-white/15 p-2">
    <legend className="px-1">{tr("Passo {n}", { n: index + 1 })}</legend>
    <div className="flex flex-wrap items-center justify-between gap-1">
      <label className="flex items-center gap-2">
        {tr("Duração (s)")}
        <input type="number" className={`w-20 ${FIELD}`} value={Number.isFinite(step.seconds) ? step.seconds : ""} required
          min={GHOST_STEP_TIME.min} max={GHOST_STEP_TIME.max} step="any" onChange={e => onChange({ ...step, seconds: e.target.valueAsNumber })} />
      </label>
      <div className="flex">
        <button type="button" className={ICON} title={tr("Mover passo para cima")} aria-label={tr("Mover passo para cima")} disabled={index === 0} onClick={() => onMove(-1)}><ArrowUp className="size-4" /></button>
        <button type="button" className={ICON} title={tr("Mover passo para baixo")} aria-label={tr("Mover passo para baixo")} disabled={index === count - 1} onClick={() => onMove(1)}><ArrowDown className="size-4" /></button>
        <button type="button" className={ICON} title={tr("Excluir passo")} aria-label={tr("Excluir passo")} disabled={count === 1} onClick={onDelete}><Trash2 className="size-4" /></button>
      </div>
    </div>
    {armed && <label className="flex items-center gap-2">
      {tr("Mira (°)")}
      <input type="number" className={`w-20 ${FIELD}`} min={-180} max={180} value={step.aim ?? ""}
        onChange={e => onChange({ ...step, aim: e.target.value === "" ? undefined : e.target.valueAsNumber })} />
    </label>}
    {step.inputs.map((input, i) => <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)_auto] items-center gap-1">
      <select className={FIELD} aria-label={tr("Ação")} value={input.action} onChange={e => {
        onChange({ ...step, inputs: step.inputs.map((prev, j) => i === j ? { ...prev, action: e.target.value as GhostAction } : prev) })
      }}>
        {ACTIONS.filter(({ key }) => key === input.action || available.some(action => action === key))
          .map(({ key, label }) => <option value={key} key={key}>{tr(label)}</option>)}
      </select>
      <select className={FIELD} aria-label={tr("Tipo de acionamento")} value={input.mode} onChange={e => {
        onChange({ ...step, inputs: step.inputs.map((prev, j) => i === j ? { ...prev, mode: e.target.value as GhostInputMode } : prev) })
      }}>
        {GHOST_INPUT_MODES.map(mode => <option value={mode} key={mode}>{modes[mode]}</option>)}
      </select>
      <button type="button" className={ICON} title={tr("Remover ação")} aria-label={tr("Remover ação")}
        onClick={() => onChange({ ...step, inputs: step.inputs.filter((_, j) => i !== j) })}><X className="size-4" /></button>
    </div>)}
    {!!available.length && <button type="button" className={`justify-self-start ${BUTTON}`}
      onClick={() => onChange({ ...step, inputs: [...step.inputs, { action: available[0], mode: "press" }] })}>{tr("Adicionar ação")}</button>}
  </fieldset>
}
