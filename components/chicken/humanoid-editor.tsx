"use client"

// The Vestiário's Humanoide editor (admin): the people's skeletons, gaits and the face of each situation
// (lib/chicken/humanoid.ts), over a real person in that movement (a chicken engine driven like another browser's, so
// what shows is the game's). The values are part of the central configuration's draft, saved by its Salvar no game.
import { useEffect, useRef, useState } from "react"
import { createChickenEngine, type ChickenEngine } from "@/lib/chicken/engine"
import { LOOK_ART, type ChickenLook } from "@/lib/chicken/look-art"
import {
  HUMAN_CUES, HUMAN_CUE_LABEL, HUMAN_FEEL_KEYS, HUMAN_GAIT_KEYS, HUMAN_GAIT_LABEL, HUMAN_MOODS, HUMAN_SKEL_KEYS, HUMAN_SKEL_LABEL,
  humanGaitDistance, humanHead, humanHeight, normalizeHumanTuning,
  type HumanCue, type HumanFeel, type HumanGait, type HumanGaitId, type HumanMood, type HumanSkel, type HumanSkelId, type HumanSpec, type HumanTuning,
} from "@/lib/chicken/humanoid"
import { RevertToDefaultButton } from "@/components/admin/save-to-game-button"
import { PatioRange } from "@/components/ui/patio-range"
import { StepSelect } from "@/components/ui/step-select"
import { cn } from "@/lib/utils"
import { msg, useT } from "@/lib/i18n"

/** The admin's Humanoide editor: the central configuration's values (draft and saved) and its Salvar no game. */
export type HumanoidEdit = { value: HumanTuning; saved: HumanTuning; onChange: (t: HumanTuning) => void; onSave: () => void; saving: boolean; note: string | null }
export type HumanoidTab = "skel" | "moves" | "faces"
/** What the editor shows now: its tab, and the skeleton, the gait and the situation picked in each. */
export type HumanoidView = { tab: HumanoidTab; skel: HumanSkelId; gait: HumanGaitId; cue: HumanCue }
export const HUMANOID_VIEW: HumanoidView = { tab: "skel", skel: "adult", gait: "walk", cue: "hurt" }
const TABS: { id: HumanoidTab; label: string }[] = [{ id: "skel", label: msg("Esqueleto") }, { id: "moves", label: msg("Movimentos") }, { id: "faces", label: msg("Expressões") }]
const GAITS = Object.keys(HUMAN_GAIT_LABEL) as HumanGaitId[]
const SKELS = Object.keys(HUMAN_SKEL_LABEL) as HumanSkelId[]
const MOODS = Object.keys(HUMAN_MOODS) as HumanMood[]
// the state the engine animates for each gait
const GAIT_STATE: Record<HumanGaitId, string> = { walk: "walk", run: "run", crouch: "crouch", brood: "brood", zombie: "walk" }
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
const round = (v: number, step: number) => Math.round(Math.round(v / step) * step * 1000) / 1000

/** The person the editor shows: the look on screen when it fits (a person of that size, a zombie for its walk). */
export function humanoidLook(look: ChickenLook, view: HumanoidView): ChickenLook {
  const v = LOOK_ART.person(look)
  const child = view.tab === "skel" ? view.skel === "child" : v?.skel === "child"
  const zombie = view.tab === "moves" ? view.gait === "zombie" : !!v?.zombiePose
  if (v && (v.skel === "child") === child && v.zombiePose === zombie) return look
  return LOOK_ART.breedLook(child ? (zombie ? "humano-menina-zumbi" : "humano-menina") : zombie ? "humano-homem-zumbi" : "humano-mulher")
}

/** The person standing (Esqueleto) or walking in place in the picked gait (Movimentos). */
function PersonPreview({ look, view, tuning }: { look: ChickenLook; view: HumanoidView; tuning: HumanTuning }) {
  const box = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ w: 260, h: 400 })
  const [scale, setScale] = useState(0.6)
  const engine = useRef<ChickenEngine | null>(null)
  const skel = LOOK_ART.person(look)?.skel ?? "adult", sk = tuning.skel[skel]
  const feet = { x: size.w * 0.5, y: size.h * 0.86 }
  const gait = view.tab === "moves" ? view.gait : null
  // a gait walks at the pace of its own cycle
  const live = useRef({ feet, state: "idle", vx: 0 })
  live.current = { feet, state: gait ? GAIT_STATE[gait] : "idle", vx: gait ? humanGaitDistance(gait, sk) * scale / tuning.gaits[gait].period : 0 }

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  useEffect(() => {
    if (!host.current) return
    const eng = createChickenEngine(host.current, { groundHeight: 0, fixedScale: true, look })
    eng.setGame({ gameMode: true })
    eng.setRemote(() => { const { feet: f, state, vx } = live.current; return { x: f.x, y: f.y, vx, vy: 0, face: 1, state } })
    engine.current = eng
    // the engine draws in the window's pixels (its viewBox is the stage): the host takes that size, so 1 unit is 1 px
    const fit = () => {
      const vb = host.current?.querySelector("svg")?.viewBox.baseVal
      if (vb && host.current && vb.width) { host.current.style.width = `${vb.width}px`; host.current.style.height = `${vb.height}px` }
      setScale(s => { const n = eng.getMotionState().scale; return Math.abs(n - s) > 1e-3 ? n : s })
    }
    fit()
    const t = window.setInterval(fit, 300)
    return () => { window.clearInterval(t); eng.destroy(); engine.current = null }
  // the engine is made once; the look follows below
  }, [])
  useEffect(() => { engine.current?.setLook(look) }, [look])

  // she takes about three quarters of the preview's height, whatever her skeleton
  // (and, walking, her stride fits its width)
  const tall = (humanHeight(sk) + 16) * scale, wide = Math.max(tall * 0.62, gait ? (tuning.gaits[gait].stride * sk.thigh / 50 + 110) * scale : 0)
  const zoom = Math.max(0.4, Math.min(3, size.h * 0.74 / Math.max(1, tall), size.w * 0.92 / Math.max(1, wide)))
  return (
    <div ref={box} className="absolute inset-0 overflow-hidden">
      <div className="absolute inset-0" style={{ transform: `scale(${zoom})`, transformOrigin: `${feet.x}px ${feet.y}px` }}>
        <div ref={host} className="pointer-events-none absolute left-0 top-0" />
        <div className="absolute h-0.5 bg-primary/55" style={{ left: -size.w, right: -size.w, top: feet.y }} />
      </div>
    </div>
  )
}

const headSvg = (v: HumanSpec, mood: HumanMood, talk: number) => (
  <svg viewBox="-1.75 -1.85 3.5 3.3" className="h-full w-full" aria-hidden="true" dangerouslySetInnerHTML={{ __html: humanHead(v, { mood, talk }) }} />
)

/** The editor's side of the Vestiário's Prévia. */
export function HumanoidPreview({ look, view, tuning: raw }: { look: ChickenLook; view: HumanoidView; tuning: HumanTuning }) {
  const tuning = normalizeHumanTuning(raw)
  const shown = humanoidLook(look, view), v = LOOK_ART.person(shown)
  if (view.tab === "faces" && v) { const d = tuning.faces[view.cue]; return <div className="absolute inset-4">{headSvg(v, d.mood, d.talk ?? 0)}</div> }
  return <PersonPreview look={shown} view={view} tuning={tuning} />
}

/** The tabs, the values of each and, at the end, Reverter para o padrão and Salvar no game. */
export function HumanoidControls({ edit, view, onView, look }: { edit: HumanoidEdit; view: HumanoidView; onView: (v: HumanoidView) => void; look: ChickenLook }) {
  const t = useT()
  // (both in the one shape the game reads them in, so equal values always compare equal)
  const value = normalizeHumanTuning(edit.value), saved = normalizeHumanTuning(edit.saved), onChange = edit.onChange
  const dirty = !same(value, saved)
  const seg = (on: boolean, changed: boolean) => cn("h-8 flex-1 whitespace-nowrap rounded-md px-2 font-semibold", on ? "bg-[#22302a] text-white shadow-[inset_0_0_0_1px_rgba(31,211,154,0.6)]" : "text-[#93a79a] hover:text-white", changed && "text-amber-300")
  const put = (fn: (n: HumanTuning) => void) => { const n = structuredClone(value); fn(n); onChange(n) }
  const row = <T extends object>(obj: T, was: T, k: { key: keyof T & string; label: string; min: number; max: number; step: number }, set: (v: number | undefined) => void, percent = false) => {
    const v = (obj[k.key] as number | undefined) ?? 0, w = was[k.key] as number | undefined
    return <PatioRange key={k.key} label={t(k.label)} min={k.min} max={k.max} step={k.step} value={v} display={percent ? `${Math.round(v * 100)}%` : round(v, k.step)}
      changed={v !== (w ?? 0)} onChange={n => set(round(n, k.step))} onReset={() => set(w)} />
  }
  const face = LOOK_ART.person(humanoidLook(look, { ...view, tab: "faces" }))
  const input = "h-8 w-full rounded border border-white/15 bg-black/30 px-2 text-right tabular-nums"
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <nav role="tablist" aria-label={t("Humanoide")} className="flex shrink-0 gap-1 border-b border-white/10 px-2.5 py-2">
        {TABS.map(tab => <button key={tab.id} type="button" role="tab" aria-selected={view.tab === tab.id} onClick={() => onView({ ...view, tab: tab.id })}
          className={seg(view.tab === tab.id, tab.id === "skel" ? !same(value.skel, saved.skel) : tab.id === "moves" ? !same([value.gaits, value.feel.mix, value.feel.landMix], [saved.gaits, saved.feel.mix, saved.feel.landMix]) : !same([value.faces, value.feel.fallScare, value.feel.weakHp], [saved.faces, saved.feel.fallScare, saved.feel.weakHp]))}>{t(tab.label)}</button>)}
      </nav>
      <div className="min-h-0 flex-1 overflow-y-auto">
        {view.tab === "skel" && <section className="grid gap-3 px-4 py-3.5">
          <div role="radiogroup" aria-label={t("Esqueleto")} className="flex gap-1">
            {SKELS.map(id => <button key={id} type="button" role="radio" aria-checked={view.skel === id} onClick={() => onView({ ...view, skel: id })} className={seg(view.skel === id, !same(value.skel[id], saved.skel[id]))}>{t(HUMAN_SKEL_LABEL[id])}</button>)}
          </div>
          <div className="grid gap-1.5 @md:grid-cols-2">
            {HUMAN_SKEL_KEYS.map(k => row<HumanSkel>(value.skel[view.skel], saved.skel[view.skel], k, v => put(n => { n.skel[view.skel][k.key] = v ?? saved.skel[view.skel][k.key] })))}
          </div>
        </section>}
        {view.tab === "moves" && <section className="grid gap-3 px-4 py-3.5">
          <div role="radiogroup" aria-label={t("Movimento")} className="grid grid-cols-2 gap-1 @md:grid-cols-3">
            {GAITS.map(id => <button key={id} type="button" role="radio" aria-checked={view.gait === id} onClick={() => onView({ ...view, gait: id })} className={seg(view.gait === id, !same(value.gaits[id], saved.gaits[id]))}>{t(HUMAN_GAIT_LABEL[id])}</button>)}
          </div>
          <div className="grid gap-1.5 @md:grid-cols-2">
            {HUMAN_GAIT_KEYS.map(k => row<HumanGait>(value.gaits[view.gait], saved.gaits[view.gait], k, v => put(n => { const g = n.gaits[view.gait] as Record<string, unknown>; if (v === undefined || (v === 0 && saved.gaits[view.gait][k.key] === undefined)) delete g[k.key]; else g[k.key] = v })))}
          </div>
          <div className="grid gap-1.5 border-t border-white/10 pt-3 @md:grid-cols-2">
            {HUMAN_FEEL_KEYS.filter(k => k.key === "mix" || k.key === "landMix").map(k => row<HumanFeel>(value.feel, saved.feel, k, v => put(n => { n.feel[k.key] = v ?? saved.feel[k.key] })))}
          </div>
        </section>}
        {view.tab === "faces" && <section className="grid gap-3 px-4 py-3.5">
          <div className="grid grid-cols-[36px_minmax(0,1fr)_minmax(0,1.1fr)_52px_64px] items-center gap-x-2 gap-y-1.5">
            <span /><span className="text-[10px] uppercase tracking-wider text-[#93a79a]">{t("Situação")}</span><span className="text-[10px] uppercase tracking-wider text-[#93a79a]">{t("Humor")}</span>
            <span className="text-right text-[10px] uppercase tracking-wider text-[#93a79a]">{t("Boca")}</span><span className="text-right text-[10px] uppercase tracking-wider text-[#93a79a]">{t("Fica (s)")}</span>
            {HUMAN_CUES.map(c => {
              const d = value.faces[c], w = saved.faces[c], on = view.cue === c
              const setNum = (key: "talk" | "linger", raw: string, max: number) => { const v = Math.max(0, Math.min(max, Number(raw))); if (Number.isFinite(v)) put(n => { if (v > 0) n.faces[c][key] = v; else delete n.faces[c][key] }) }
              return [
                <button key={`${c}-f`} type="button" aria-label={t(HUMAN_CUE_LABEL[c])} aria-pressed={on} onClick={() => onView({ ...view, cue: c })} className={cn("h-9 w-9 rounded-md border", on ? "border-primary" : "border-white/10 hover:border-white/40")}>{face && headSvg(face, d.mood, d.talk ?? 0)}</button>,
                <span key={`${c}-l`} className={cn("min-w-0 truncate", !same(d, w) && "text-amber-300")} onDoubleClick={() => put(n => { n.faces[c] = structuredClone(w) })} title={t("Duplo clique para voltar ao padrão.")}>{t(HUMAN_CUE_LABEL[c])}</span>,
                <StepSelect key={`${c}-m`} aria-label={`${t(HUMAN_CUE_LABEL[c])}: ${t("Humor")}`} value={d.mood} onFocus={() => onView({ ...view, cue: c })} onChange={e => put(n => { n.faces[c].mood = e.target.value as HumanMood })} className="h-8 w-full rounded border border-white/15 bg-black/30 px-1.5">
                  {MOODS.map(m => <option key={m} value={m}>{t(HUMAN_MOODS[m].label)}</option>)}
                </StepSelect>,
                <input key={`${c}-t`} type="number" aria-label={`${t(HUMAN_CUE_LABEL[c])}: ${t("Boca")}`} min={0} max={1} step={0.1} value={d.talk ?? 0} onFocus={() => onView({ ...view, cue: c })} onChange={e => setNum("talk", e.target.value, 1)} className={input} />,
                <input key={`${c}-g`} type="number" aria-label={`${t(HUMAN_CUE_LABEL[c])}: ${t("Fica (s)")}`} min={0} max={3} step={0.05} value={d.linger ?? 0} onChange={e => setNum("linger", e.target.value, 3)} className={input} />,
              ]
            })}
          </div>
          <div className="grid gap-1.5 border-t border-white/10 pt-3 @md:grid-cols-2">
            {HUMAN_FEEL_KEYS.filter(k => k.key === "fallScare" || k.key === "weakHp").map(k => row<HumanFeel>(value.feel, saved.feel, k, v => put(n => { n.feel[k.key] = v ?? saved.feel[k.key] }), k.key === "weakHp"))}
          </div>
        </section>}
      </div>
      <footer className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-white/10 px-4 py-2.5">
        {edit.note && <span role="status" className="min-w-0 flex-1 text-[11px] text-[#8a9a8a]">{edit.note}</span>}
        <RevertToDefaultButton onRevert={() => onChange(structuredClone(saved))} disabled={!dirty} />
        <button type="button" disabled={!dirty || edit.saving} onClick={edit.onSave} className="h-8 rounded border border-primary/60 bg-primary/10 px-3 hover:bg-primary/25 disabled:opacity-50">{edit.saving ? t("Salvando…") : t("Salvar no game")}</button>
      </footer>
    </div>
  )
}
