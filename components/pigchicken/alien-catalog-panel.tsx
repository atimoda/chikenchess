"use client"

// The Aliens tab of the Catálogo (catalog-panel.tsx): a card for each variation (its drawing, its name and its species;
// it stands still and only the card under the pointer or focused moves, so a long catalogue costs one drawing a frame);
// clicking one opens its parameters, with buttons to hear its shot and its two deaths, duplicate it, bring it back to
// the game's values or delete one made here; picking a sound in a list plays it. Kept in three levels (the game's, the
// open Pátio's, this browser's: lib/pigchicken/alien-catalog.ts) with Reverter para o padrão, Salvar no Pátio and
// Salvar no game at the end; the songs take it live. Whoever may edit the Pátio drags a card onto it to call that alien.
import { msg, useT } from "@/lib/i18n"
import { StepSelect } from "@/components/ui/step-select"
import { useCallback, useEffect, useRef, useState } from "react"
import { ArrowLeft, Copy, Trash2, Volume2 } from "lucide-react"
import { PatioRange } from "@/components/ui/patio-range"
import { drawTempleAlien } from "@/components/pigchicken/temple-draw"
import { drawNoteShots } from "@/components/pigchicken/note-stage-draw"
import {
  BUILTIN_BY_ID, CATALOG_SPECIES, DEFAULT_CATALOG, DRUM_OPTIONS, VARIANT_GROUPS, VARIANT_NUMBERS, aliensTuning, catalogMap, duplicateVariant, getPath, loadCatalog,
  normalizeVariant, saveCatalog, setPath, subscribeCatalog, variantData, variantSize, type AlienVariant, type Catalog, type CatalogSpecies,
} from "@/lib/pigchicken/alien-catalog"
import { SaveToGameButton } from "@/components/admin/save-to-game-button"
import { saveDefaultAliens } from "@/lib/admin/game-defaults-client"
import { patioSaveOf } from "@/lib/pigchicken/patio-tuning"
import { useGameDefaults, useTuningVersion } from "@/hooks/use-game-defaults"
import { LockedFieldset, useTuningLocked } from "@/components/pigchicken/tuning-lock"
import { SPECIES } from "@/lib/pigchicken/temple"
import { MOVE_MODES, type MoveMode } from "@/lib/pigchicken/note-stage"
import { DEGREE_COLORS, SCALES, type ScaleId } from "@/lib/pigchicken/music"
import { REBATE_RULES, type RebateRule } from "@/lib/pigchicken/transforms"
import { BIRDS, BIRD_IDS, type BirdId } from "@/lib/pigchicken/birds"
import { deathNotes } from "@/lib/pigchicken/undead"
import { VOICE_LABELS, playDrum, playNote, type Drum, type VoiceId } from "@/lib/pigchicken/synth"
import type { Target } from "@/lib/pigchicken/combat"
import { shotPace, type NoteShot } from "@/lib/pigchicken/note-shots"

const BPM = 96, SPB = 60 / BPM
// what the buttons play over: a D major chord, like the test song
const CHORD = [62, 66, 69]
const SHAPES = [{ value: "note", label: msg("Uma nota") }, { value: "chord", label: msg("Acorde") }, { value: "arp", label: msg("Arpejo") }] as const
const field = "h-8 w-44 min-w-0 rounded-md border border-white/15 bg-[#0b110e] px-2"

// ---------- drawing ----------

function fakeTarget(v: AlienVariant, x: number, y: number, flash = 0): Target {
  const { w, h } = variantSize(v)
  return { id: 1, kind: "alien", home: 0, x, y, w, h, hp: v.hp, maxHp: v.hp, flash, wobble: 0, vx: 0, deadT: 0, face: 1, state: "fly", animT: 0, data: variantData(v) }
}
function sizeCanvas(c: HTMLCanvasElement) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr) }
  const ctx = c.getContext("2d")!
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h)
  return { ctx, w, h }
}
// the alien standing in the middle of a canvas, fitted to it, stomping on the beat (still: halfway between beats)
function drawCard(c: HTMLCanvasElement, v: AlienVariant, now: number | null) {
  const { ctx, w, h } = sizeCanvas(c)
  const beat = now === null ? 0.5 : now / SPB, phase = beat - Math.floor(beat)
  const sz = variantSize(v), k = Math.min(1.6, (h * 0.62) / Math.max(sz.w * 0.8, sz.h))
  ctx.save(); ctx.translate(w / 2, h * 0.8); ctx.scale(k, k)
  drawTempleAlien(ctx, fakeTarget(v, 0, 0), 0, phase, 0, beat, null)
  ctx.restore()
}
// the detail's preview: the alien on the right firing its shots to the left, at its speed, with its trail and glow
function drawPreview(c: HTMLCanvasElement, v: AlienVariant, now: number) {
  const { ctx, w, h } = sizeCanvas(c)
  const beat = now / SPB, phase = beat - Math.floor(beat)
  const ax = w - 70, ay = h * 0.72
  const sz = variantSize(v), k = Math.min(1.4, (h * 0.55) / Math.max(sz.w * 0.8, sz.h))
  // a shot every beat, flying left (with its echo and its second note)
  const shots: NoteShot[] = []
  const speed = shotPace(v.shot.speed), flight = Math.max(0.2, (ax - 30) / speed)
  for (let i = 0; i < 6; i++) {
    const fired = Math.floor(beat) - i
    const t = (beat - fired) * SPB
    if (t > flight) continue
    const notes = [{ off: 0, deg: fired % 5 }, ...(v.shot.harmony > 0 ? [{ off: -14, deg: (fired + v.shot.harmony) % 5 }] : [])]
    for (const n of notes) {
      const color = v.shot.color === "degree" ? DEGREE_COLORS[((n.deg % 7) + 7) % 7] : v.shot.color
      shots.push({ id: i, x: ax - 30 - t * speed, y: ay - sz.h * k * 0.5 + n.off, vx: -speed, vy: 0, midi: 60, color, size: v.shot.size, glow: v.shot.glow, trail: v.shot.trail, arriveAt: 0, state: "incoming", t, source: "catalog" })
    }
  }
  drawNoteShots(ctx, shots, 0, { x: -1000, y: -1000, w: w + 2000, h: h + 2000 })
  ctx.save(); ctx.translate(ax, ay); ctx.scale(k, k)
  drawTempleAlien(ctx, fakeTarget(v, 0, 0, phase < 0.08 ? 0.08 : 0), 0, phase, 0, beat, { x: -500, y: 0 })
  ctx.restore()
}

// ---------- sounds ----------

function hearFire(v: AlienVariant) {
  if (v.drum) { [0, 1, 2].forEach(i => playDrum(v.drum as Drum, i * SPB, 0.9)); return }
  if (v.fire.voice === "none" || v.fire.vel <= 0) return
  const voice = v.fire.voice as VoiceId
  ;[62, 66, 69].forEach((m, i) => playNote(voice, m + 12, { at: i * SPB, dur: 0.2, vel: v.fire.vel }))
}
function hearDeath(v: AlienVariant, which: "physical" | "musical") {
  for (const o of deathNotes(v.death[which], CHORD, SPB)) {
    if (o.drum) playDrum(o.drum, o.at, o.vel)
    else playNote(o.voice ?? "bird", o.midi, { at: o.at, dur: o.dur, vel: o.vel })
  }
}
// its notes rebated: the drum of a percussion one, else the chord in its Timbre do rebate (Sinos when none)
function hearRebate(v: AlienVariant) {
  if (v.drum) { playDrum(v.drum, 0, 0.9); return }
  const voice = v.voice ?? "bells"
  ;CHORD.forEach((m, i) => playNote(voice, m + 12, { at: i * 0.12, dur: 0.25, vel: 0.5 }))
}

// ---------- the panel ----------

// how far (px) a card moves under the pointer before it is a drag onto the Pátio rather than a click
const DRAG_PX = 6

export function AlienCatalogBody({ onDrop }: { onDrop?: (v: AlienVariant, clientX: number, clientY: number) => void }) {
  const t = useT()
  useTuningVersion(); useGameDefaults()
  const locked = useTuningLocked()
  const [catalog, setCatalog] = useState<Catalog>(() => loadCatalog())
  const [sel, setSel] = useState<string | null>(null)
  const [open, setOpen] = useState<Record<string, boolean>>({ Corpo: true, Movimento: false, Tiro: true, Rebate: false, Sons: true, "Morto-vivo": false })
  const cards = useRef(new Map<string, HTMLCanvasElement>())
  const preview = useRef<HTMLCanvasElement | null>(null)
  // the list keeps its scroll while a variation is open; a variation opens at its top
  const scroller = useRef<HTMLDivElement | null>(null), listTop = useRef(0)
  const pick = (id: string | null) => {
    if (id && !sel) listTop.current = scroller.current?.scrollTop ?? 0
    setSel(id)
    requestAnimationFrame(() => { if (scroller.current) scroller.current.scrollTop = id ? 0 : listTop.current })
  }
  useEffect(() => subscribeCatalog(setCatalog), [])
  const v = sel ? catalog.find(x => x.id === sel) ?? null : null

  // the cards are drawn still, each one when its canvas comes in (the panel puts its content in a moment after it
  // opens, so there is none yet when the effects first run) and again when the catalogue changes or the panel's width
  // does; one loop moves only the card under the pointer or focused, or the open variation's preview
  const live = useRef({ catalog, v })
  live.current = { catalog, v }
  const moving = useRef<string | null>(null)
  const drawStill = (id?: string) => {
    const c = live.current.catalog
    cards.current.forEach((el, key) => {
      if (id && key !== id) return
      const x = c.find(o => o.id === key)
      if (x && el.isConnected) drawCard(el, x, null)
    })
  }
  const hover = (id: string | null) => {
    const was = moving.current
    moving.current = id
    if (was && was !== id) drawStill(was)
  }
  const still = useRef(drawStill)
  still.current = drawStill
  useEffect(() => { if (!v) drawStill() }, [catalog, v])
  const watch = useRef<ResizeObserver | null>(null)
  const setScroller = useCallback((el: HTMLDivElement | null) => {
    watch.current?.disconnect(); watch.current = null
    scroller.current = el
    if (!el || typeof ResizeObserver === "undefined") return
    let w = el.clientWidth
    watch.current = new ResizeObserver(() => { if (el.clientWidth !== w) { w = el.clientWidth; if (!live.current.v) still.current() } })
    watch.current.observe(el)
  }, [])
  const setCard = (x: AlienVariant) => (el: HTMLCanvasElement | null) => {
    if (!el) { cards.current.delete(x.id); return }
    cards.current.set(x.id, el)
    if (moving.current !== x.id) drawCard(el, x, null)
  }
  useEffect(() => {
    let raf = 0
    const frame = () => {
      const now = performance.now() / 1000
      const { catalog: c, v: cur } = live.current
      if (cur && preview.current) drawPreview(preview.current, cur, now)
      else if (moving.current) {
        const el = cards.current.get(moving.current), x = c.find(o => o.id === moving.current)
        if (el && x && el.isConnected) drawCard(el, x, now)
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])

  const commit = (next: Catalog) => { setCatalog(next); saveCatalog(next) }
  // hear: what to play with the variation as it is now (a sound picked in a list, a sound's number moved)
  const soon = useRef(0)
  const update = (fn: (d: AlienVariant) => void, hear?: (v: AlienVariant) => void, wait = 0) => {
    if (!v) return
    const d = structuredClone(v); fn(d)
    const clean = normalizeVariant(d) ?? d
    commit(catalog.map(x => (x.id === v.id ? clean : x)))
    if (!hear) return
    window.clearTimeout(soon.current)
    if (wait) soon.current = window.setTimeout(() => hear(clean), wait)
    else hear(clean)
  }
  useEffect(() => () => window.clearTimeout(soon.current), [])
  // the sound each number of the Sons and Tiro groups changes, heard once the slider stops a moment
  const hearOf = (path: string): ((v: AlienVariant) => void) | undefined =>
    path === "fire.vel" ? hearFire : path.startsWith("death.physical") ? x => hearDeath(x, "physical") : path.startsWith("death.musical") ? x => hearDeath(x, "musical") : undefined

  // a card dragged onto the Pátio calls that alien there (only for whoever may edit it: onDrop); a short move is a click
  const drag = useRef<{ id: string; pointer: number; sx: number; sy: number; on: boolean } | null>(null)
  const [ghost, setGhost] = useState<{ v: AlienVariant; x: number; y: number } | null>(null)
  const ghostCanvas = useCallback((el: HTMLCanvasElement | null) => { if (el && ghost) drawCard(el, ghost.v, null) }, [ghost?.v])
  const press = (x: AlienVariant) => (e: React.PointerEvent) => {
    if (!onDrop || e.button !== 0) return
    // by touch, only the drawing drags (the rest of the card scrolls the list)
    if (e.pointerType !== "mouse" && !(e.target as Element).closest?.("canvas")) return
    drag.current = { id: x.id, pointer: e.pointerId, sx: e.clientX, sy: e.clientY, on: false }
  }
  const pull = (x: AlienVariant) => (e: React.PointerEvent) => {
    const g = drag.current
    if (!g || g.pointer !== e.pointerId || g.id !== x.id) return
    if (!g.on && Math.hypot(e.clientX - g.sx, e.clientY - g.sy) < DRAG_PX) return
    if (!g.on) { g.on = true; (e.currentTarget as Element).setPointerCapture?.(e.pointerId); hover(null) }
    setGhost({ v: x, x: e.clientX, y: e.clientY })
  }
  const letGo = (x: AlienVariant) => (e: React.PointerEvent) => {
    const g = drag.current
    if (!g || g.pointer !== e.pointerId) return
    drag.current = null
    if (!g.on) return
    setGhost(null)
    // let go over a panel or the header: nothing; over the Pátio: the alien comes there
    const over = document.elementsFromPoint(e.clientX, e.clientY).some(n => n.closest?.("aside, header"))
    if (!over) onDrop?.(x, e.clientX, e.clientY)
    dragged.current = true
  }
  const dragged = useRef(false)
  const cancel = () => { drag.current = null; setGhost(null) }
  const duplicate = () => {
    if (!v) return
    const copy = duplicateVariant(catalog, v)
    const i = catalog.findIndex(x => x.id === v.id)
    commit([...catalog.slice(0, i + 1), copy, ...catalog.slice(i + 1)])
    setSel(copy.id)
  }
  const remove = () => { if (!v || v.builtin) return; commit(catalog.filter(x => x.id !== v.id)); pick(null) }
  // Padrão: back to the game's variation (the code's, or the one the admin saved in the game)
  const base = v ? DEFAULT_CATALOG.find(x => x.id === v.id) ?? null : null
  const reset = () => { if (base) update(d => Object.assign(d, structuredClone(base))) }
  const changed = !!(v && base && JSON.stringify(v) !== JSON.stringify(base))
  // the whole catalogue against the game's and the open Pátio's (the panel's last line)
  const levels = aliensTuning(), shown = catalogMap(catalog)
  const atGame = JSON.stringify(shown) === JSON.stringify(levels.game)
  const footer = (
    <SaveToGameButton part="aliens" save={() => saveDefaultAliens(catalog)} className="justify-end px-4 py-3"
      patio={patioSaveOf("aliens", levels.game, shown)} revertDisabled={atGame}
      onRevert={() => { const next = structuredClone(DEFAULT_CATALOG); commit(next); if (v && !next.some(x => x.id === v.id)) pick(null) }} />
  )

  return (
    <>
      {v && (
        <div data-drag-handle className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
            <button type="button" aria-label={t("Voltar ao catálogo")} title={t("Voltar ao catálogo")} onClick={() => pick(null)} className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/15 hover:border-primary"><ArrowLeft className="h-4 w-4" /></button>
            <input aria-label={t("Nome")} disabled={locked} value={v.name} onChange={e => { const n = e.target.value; update(d => { d.name = n }) }} onKeyDown={e => e.stopPropagation()} className="h-8 min-w-0 flex-1 rounded-md border border-white/15 bg-[#0b110e] px-2 text-sm text-white" />
        </div>
      )}
      <div ref={setScroller} className="min-h-0 flex-1 overflow-y-auto">
        {!v && (
          <>
            {CATALOG_SPECIES.map(sp => (
              <section key={sp} className="px-4 pt-3">
                <h3 className="pb-2 text-[11px] font-semibold uppercase tracking-widest text-[#93a79a]">{t(SPECIES[sp].name)}</h3>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(108px,1fr))] gap-2">
                  {catalog.filter(x => x.species === sp).map(x => (
                    <button key={x.id} type="button" onClick={() => { if (dragged.current) { dragged.current = false; return } hover(null); pick(x.id) }}
                      title={onDrop ? t("Arraste para o Pátio para chamar este alien") : undefined}
                      onPointerDown={press(x)} onPointerMove={pull(x)} onPointerUp={letGo(x)} onPointerCancel={cancel}
                      onPointerEnter={() => hover(x.id)} onPointerLeave={() => { if (moving.current === x.id) hover(null) }}
                      onFocus={() => hover(x.id)} onBlur={() => { if (moving.current === x.id) hover(null) }} className={`grid min-w-0 gap-1 rounded-lg border border-white/10 bg-[#0b110e] p-1.5 text-left hover:border-primary${onDrop ? " cursor-grab active:cursor-grabbing" : ""}`}>
                      <canvas ref={setCard(x)} aria-hidden="true" className={`h-20 w-full rounded-md bg-[#141c26]${onDrop ? " touch-none" : ""}`} />
                      <span className="truncate px-0.5 text-[12px] text-white">{t(x.name)}</span>
                      <span className="truncate px-0.5 text-[10px] text-[#93a79a]">{x.id === sp ? t("Base") : t(SPECIES[x.species].name)}{!x.builtin ? ` · ${t("sua")}` : ""}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
            <div className="h-4" />
            <LockedFieldset>{footer}</LockedFieldset>
          </>
        )}
        {v && (
          <>
            <div className="px-4 pt-3">
              <canvas ref={preview} aria-label={t("Prévia de {name}", { name: t(v.name) })} className="h-36 w-full rounded-lg bg-[#141c26]" />
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button type="button" onClick={() => hearFire(v)} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/20 px-2 hover:border-primary"><Volume2 className="h-3.5 w-3.5" />{v.drum ? t("Rebate") : t("Disparo")}</button>
                <button type="button" onClick={() => hearDeath(v, "physical")} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/20 px-2 hover:border-primary"><Volume2 className="h-3.5 w-3.5" />{t("Morte física")}</button>
                <button type="button" onClick={() => hearDeath(v, "musical")} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/20 px-2 hover:border-primary"><Volume2 className="h-3.5 w-3.5" />{t("Morte musical")}</button>
                <span className="flex-1" />
                <button type="button" disabled={locked} onClick={duplicate} title={t("Uma cópia para mexer")} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/20 px-2 hover:border-primary"><Copy className="h-3.5 w-3.5" />{t("Duplicar")}</button>
                {base && <button type="button" onClick={reset} disabled={locked || !changed} title={t("Volta esta variação para os valores do game")} className="h-8 rounded-md border border-white/20 px-2 hover:border-primary disabled:opacity-40">{t("Padrão")}</button>}
                {!v.builtin && <button type="button" disabled={locked} onClick={remove} title={t("Apaga esta variação")} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-white/20 px-2 hover:border-[#ff6b5b]"><Trash2 className="h-3.5 w-3.5" />{t("Excluir")}</button>}
              </div>
              <p className="pt-2 text-[10px] text-[#93a79a]">{t("Nas músicas:")} <code className="text-white/80">{v.id}</code>.</p>
            </div>
            <LockedFieldset>
            {VARIANT_GROUPS.map(g => (
              <details key={g} open={!!open[g]} onToggle={e => { const o = (e.currentTarget as HTMLDetailsElement).open; setOpen(s => ({ ...s, [g]: o })) }}>
                <summary className="cursor-pointer px-4 py-3 text-[11px] font-semibold uppercase tracking-widest text-[#ffd166] hover:text-white">{t(g)}</summary>
                <div className="grid grid-cols-[minmax(0,1fr)] gap-field px-4 pb-4">
                  {g === "Corpo" && (
                    <>
                      <label className="flex items-center justify-between gap-3"><span>{t("Espécie (desenho)")}</span>
                        <StepSelect value={v.species} onChange={e => { const sp = e.target.value as CatalogSpecies; update(d => { d.species = sp }) }} className={field}>
                          {CATALOG_SPECIES.map(sp => <option key={sp} value={sp}>{t(SPECIES[sp].name)}</option>)}
                        </StepSelect>
                      </label>
                      <label className="flex items-center justify-between gap-3"><span>{t("Cor")}</span>
                        <input type="color" aria-label={t("Cor do alien")} value={v.color} onChange={e => { const c = e.target.value; update(d => { d.color = c }) }} className="h-8 w-14 cursor-pointer rounded-md border border-white/15 bg-[#0b110e] p-0.5" />
                      </label>
                    </>
                  )}
                  {g === "Movimento" && (
                    <label className="flex items-center justify-between gap-3"><span>{t("Modo")}</span>
                      <StepSelect value={v.move} onChange={e => { const m = e.target.value as MoveMode; update(d => { d.move = m }) }} className={field}>
                        {MOVE_MODES.map(m => <option key={m.value} value={m.value}>{t(m.label)}</option>)}
                      </StepSelect>
                    </label>
                  )}
                  {g === "Tiro" && (
                    <>
                      <label className="flex items-center justify-between gap-3"><span>{t("Cor pelo grau da nota")}</span>
                        <input type="checkbox" checked={v.shot.color === "degree"} onChange={e => { const on = e.target.checked; update(d => { d.shot.color = on ? "degree" : d.color }) }} className="h-5 w-5 accent-[var(--primary)]" />
                      </label>
                      {v.shot.color !== "degree" && (
                        <label className="flex items-center justify-between gap-3"><span>{t("Cor do tiro")}</span>
                          <input type="color" aria-label={t("Cor do tiro")} value={v.shot.color} onChange={e => { const c = e.target.value; update(d => { d.shot.color = c }) }} className="h-8 w-14 cursor-pointer rounded-md border border-white/15 bg-[#0b110e] p-0.5" />
                        </label>
                      )}
                      <label className="flex items-center justify-between gap-3"><span>{t("Som de disparo")}</span>
                        <StepSelect value={v.fire.voice} onChange={e => { const s = e.target.value as VoiceId | "none"; update(d => { d.fire.voice = s }, hearFire) }} className={field}>
                          <option value="none">{t("Nenhum")}</option>
                          {(Object.keys(VOICE_LABELS) as VoiceId[]).map(s => <option key={s} value={s}>{t(VOICE_LABELS[s])}</option>)}
                        </StepSelect>
                      </label>
                    </>
                  )}
                  {g === "Rebate" && (
                    <>
                      <label className="flex items-center justify-between gap-3" title={t("De quem são as transformações quando as notas dele são rebatidas")}><span>{t("Regra")}</span>
                        <StepSelect value={v.rule ?? ""} onChange={e => { const r = e.target.value; update(d => { d.rule = (r || null) as RebateRule | null }) }} className={field}>
                          <option value="">{t("A da música")}</option>
                          {REBATE_RULES.map(r => <option key={r.value} value={r.value} title={t(r.hint)}>{t(r.label)}</option>)}
                        </StepSelect>
                      </label>
                      <label className="flex items-center justify-between gap-3" title={t("As notas rebatidas dele se encaixam nesta escala")}><span>{t("Escala")}</span>
                        <StepSelect value={v.scale ?? ""} onChange={e => { const sc = e.target.value; update(d => { d.scale = (sc || null) as ScaleId | null }) }} className={field}>
                          <option value="">{t("A da música")}</option>
                          {(Object.keys(SCALES) as ScaleId[]).map(sc => <option key={sc} value={sc}>{t(SCALES[sc].label)}</option>)}
                        </StepSelect>
                      </label>
                      {!v.drum && (
                        <label className="flex items-center justify-between gap-3" title={t("Rebatida com arma, taco ou asa, a nota toca este timbre; com um instrumento na mão, toca o do instrumento")}><span>{t("Timbre do rebate")}</span>
                          <StepSelect value={v.voice ?? ""} onChange={e => { const s = e.target.value; update(d => { d.voice = (s || null) as VoiceId | null }, hearRebate) }} className={field}>
                            <option value="">{t("Sinos")}</option>
                            {(Object.keys(VOICE_LABELS) as VoiceId[]).filter(s => s !== "bells").map(s => <option key={s} value={s}>{t(VOICE_LABELS[s])}</option>)}
                          </StepSelect>
                        </label>
                      )}
                      <label className="flex items-center justify-between gap-3" title={t("Percussão pura: rebater toca este tambor no lugar da nota")}><span>{t("Rebate vira batida")}</span>
                        <StepSelect value={v.drum ?? ""} onChange={e => { const dr = e.target.value; update(d => { d.drum = (dr || null) as Drum | null }, hearRebate) }} className={field}>
                          <option value="">{t("Não (toca a nota)")}</option>
                          {DRUM_OPTIONS.map(o => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
                        </StepSelect>
                      </label>
                    </>
                  )}
                  {g === "Sons" && (
                    <>
                      <label className="flex items-center justify-between gap-3"><span>{t("Morte física")}</span>
                        <StepSelect value={v.death.physical.kind === "drum" ? v.death.physical.drum : ""} onChange={e => { const dr = e.target.value as Drum; update(d => { d.death.physical = { kind: "drum", drum: dr, vel: d.death.physical.vel } }, x => hearDeath(x, "physical")) }} className={field}>
                          {DRUM_OPTIONS.map(o => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
                        </StepSelect>
                      </label>
                      {v.death.musical.kind === "notes" && (
                        <>
                          <label className="flex items-center justify-between gap-3"><span>{t("Morte musical: voz")}</span>
                            <StepSelect value={v.death.musical.voice} onChange={e => { const s = e.target.value as VoiceId; update(d => { if (d.death.musical.kind === "notes") d.death.musical.voice = s }, x => hearDeath(x, "musical")) }} className={field}>
                              {(Object.keys(VOICE_LABELS) as VoiceId[]).map(s => <option key={s} value={s}>{t(VOICE_LABELS[s])}</option>)}
                            </StepSelect>
                          </label>
                          <label className="flex items-center justify-between gap-3"><span>{t("Morte musical: forma")}</span>
                            <StepSelect value={v.death.musical.shape} onChange={e => { const s = e.target.value as "note" | "chord" | "arp"; update(d => { if (d.death.musical.kind === "notes") d.death.musical.shape = s }, x => hearDeath(x, "musical")) }} className={field}>
                              {SHAPES.map(o => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
                            </StepSelect>
                          </label>
                        </>
                      )}
                    </>
                  )}
                  {g === "Morto-vivo" && (
                    <label className="flex items-center justify-between gap-3" title={t("O pássaro em que ele volta quando as notas o trazem de volta")}><span>{t("Vira o pássaro")}</span>
                      <StepSelect value={v.undead.bird ?? ""} onChange={e => { const b = e.target.value; update(d => { d.undead.bird = (b || null) as BirdId | null }) }} className={field}>
                        <option value="">{t("Um do lugar")}</option>
                        {BIRD_IDS.map(b => <option key={b} value={b}>{t(BIRDS[b].name)}</option>)}
                      </StepSelect>
                    </label>
                  )}
                  <div className="grid gap-field">
                  {VARIANT_NUMBERS.filter(m => m.group === g && (g !== "Sons" || !m.path.startsWith("death.musical") || v.death.musical.kind === "notes")).map(m => {
                    const n = getPath(v, m.path) as number
                    const was = getPath(base ?? DEFAULT_CATALOG.find(x => x.id === v.species) ?? BUILTIN_BY_ID[v.species], m.path) as number
                    return <PatioRange key={m.path} label={t(m.label)} min={m.min} max={m.max} step={m.step} value={n}
                      display={`${Math.round(n * 100) / 100}${m.unit ? ` ${t(m.unit)}` : ""}`} changed={n !== was} hint={m.hint ? t(m.hint) : undefined}
                      onChange={x => update(d => setPath(d, m.path, x), hearOf(m.path), 250)}
                      onReset={() => update(d => setPath(d, m.path, was), hearOf(m.path))} />
                  })}
                  </div>
                </div>
              </details>
            ))}
            {footer}
            </LockedFieldset>
          </>
        )}
      </div>
      {ghost && (
        <canvas ref={ghostCanvas} aria-hidden="true" className="pointer-events-none fixed z-[100] h-16 w-24 -translate-x-1/2 -translate-y-1/2 opacity-90"
          style={{ left: ghost.x, top: ghost.y }} />
      )}
    </>
  )
}
