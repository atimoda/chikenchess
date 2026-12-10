"use client"

// Vestiário (ported from the "Pátio da Caipira" prototype): picks the chicken's look by breed or part by
// part, with art thumbnails and a big preview. It edits the look of the Pátio's draft of the central
// configuration, so "Salvar no game" in Personagem saves it for every screen together with the params.
import { useEffect, useId, useMemo, useState, useSyncExternalStore } from "react"
import { Lock, X } from "lucide-react"
import { LOOK_ART, type ChickenArtVariant, type ChickenLook, type ChickenSlot } from "@/lib/chicken/look-art"
import { BEAST_SLOT_LABEL, BEAST_VIEW, variantClass } from "@/lib/chicken/beast-art"
import { babyArt, babyClassOf, babySkins, defaultBabySkin, getBaby, setBaby, subscribeBaby, type BabyState } from "@/lib/chicken/baby"
import { HUMAN_SLOT_LABEL, humanView, randomHumanLook } from "@/lib/chicken/humanoid"

const NO_BABY: BabyState = { on: false, skin: null, bar: 0 }
import { RARITIES, RARITY_COLOR, RARITY_LABEL, breedRarity, itemRarity, type Rarity } from "@/lib/chicken/rarity"
import { cn } from "@/lib/utils"
import { FloatingPanel } from "@/components/ui/floating-panel"
import { FrameControls, PosePreview } from "./frame-editor"
import { HUMANOID_VIEW, HumanoidControls, HumanoidPreview, type HumanoidEdit } from "./humanoid-editor"
import { msg, useT } from "@/lib/i18n"
import type { BodyFrames, FrameClass, FramePose } from "@/lib/chicken/body-frame"

/** The admin's Hit-area editor: the central configuration's frames (draft and saved) and its Salvar no game. */
export type FramesEdit = { value: BodyFrames; saved: BodyFrames; onChange: (f: BodyFrames) => void; onSave: () => void; saving: boolean; note: string | null }
// the look each class shows in the editor when the current look is of another class
const CLASS_LOOK: Record<Exclude<FrameClass, "baby">, string> = { chi: "caipira", pig: "porco-rosa", ken: "raposa-vermelha", hum: "humano-mulher" }
const lookFrame = (l: ChickenLook): FrameClass => { const k = variantClass(l.torso); return k === "porco" ? "pig" : k === "raposa" ? "ken" : k === "humano" ? "hum" : "chi" }

const UNLOCK = "chickenchess:chicken-vest-unlock-all:v1"
type Src = "green" | "gold" | "red"
// where each variant comes from: Caipira items come with the player; the others are earned (gold) or bought (red)
const SRC: Record<string, Src> = { caipira: "green", none: "green", angola: "gold", onagadori: "red", sedosa: "gold", polonesa: "gold", sebright: "gold", cemani: "red", "porco-rosa": "green", "porco-capitalista": "red", "raposa-vermelha": "green" }
// the other pigs and foxes are earned; the people all come with the player for now
const srcOf = (id: string): Src => SRC[id] ?? (variantClass(id) === "galinha" || variantClass(id) === "humano" ? "green" : "gold")
const SRC_LABEL: Record<Src, string> = { green: msg("liberado"), gold: msg("conquista"), red: msg("loja") }
// the cards' border: a neutral gray, so it never reads as a player's color (players are told apart by color)
const CARD_BORDER = "#3a3e42"
const SRC_COLOR: Record<Src, string> = { green: "#1fd39a", gold: "#f2c14e", red: "#ef4b4b" }
// the three protagonists come with the player: Chi (the Caipira), Pig and Ken
const OWNED = new Set(["caipira", "none", "porco-rosa", "raposa-vermelha"])
// the species class of each breed: it sets the movement; the breed only the look
const KLASS: Record<string, string> = { galinha: msg("Galinha"), porco: msg("Porco"), raposa: msg("Raposa"), humano: msg("Humano") }
const TABS = [{ id: "racas", label: msg("Raças") }, { id: "cabeca", label: msg("Cabeça") }, { id: "penas", label: msg("Penas") }, { id: "corpo", label: msg("Corpo") }, { id: "pernas", label: msg("Pernas") }, { id: "acessorios", label: msg("Acessórios") }]

const sameLook = (a: ChickenLook, b: ChickenLook) => LOOK_ART.SLOTS.every(s => a[s.id] === b[s.id])
// a person (humanoid.ts) of a look, if its body is one; its frames are its own skeleton's (an adult is taller than a hen)
const personOf = (look: ChickenLook) => LOOK_ART.person(look)
// (a hat drawn over the head, comb.over, needs more room above)
const fullView = (look: ChickenLook) => { const p = personOf(look); return p ? humanView(p) : look.tail === "onagadori" ? "-350 -246 440 270" : LOOK_ART.art.comb[look.comb]?.over ? "-116 -258 212 282" : "-110 -246 200 270" }
// a part that draws nothing (no hat, no glasses): a class with several of them shows one
const blank = (it: ChickenArtVariant) => !it.svg && !it.over && !it.human && !it.arms && !it.front
// a Kid's frame: a child's own, or the babies'
const kidView = (look: ChickenLook) => (variantClass(look.torso) === "humano" ? "-100 -189 200 207" : "-90 -210 180 220")

export function ChickenHeadIcon({ look }: { look: ChickenLook }) {
  return <svg viewBox={LOOK_ART.headView(look)} aria-hidden="true" className="h-full w-full" dangerouslySetInnerHTML={{ __html: LOOK_ART.headSvg(look) }} />
}

// the whole body of a look, small (a Filhote: its baby skin): the Personagem button shows the player's own character.
// outline: only its contour, a line in the text colour (the art grown a little, minus the art itself)
export function ChickenBodyIcon({ look, className, outline = false }: { look: ChickenLook; className?: string; outline?: boolean }) {
  const baby = useSyncExternalStore(subscribeBaby, getBaby, () => NO_BABY)
  const skin = baby.on ? baby.skin ?? defaultBabySkin(look) : null
  const id = useId().replace(/:/g, "")
  const html = useMemo(() => {
    const art = skin ? LOOK_ART.composeSet(babyArt(look, skin)) : LOOK_ART.compose(look)
    if (!outline) return art
    const f = `ol${id}`
    return `<defs><filter id="${f}" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="9" result="grown"/><feComposite in="grown" in2="SourceAlpha" operator="out" result="ring"/><feFlood flood-color="currentColor"/><feComposite in2="ring" operator="in"/></filter></defs><g filter="url(#${f})">${art}</g>`
  }, [look, skin, outline, id])
  return <svg viewBox={skin ? kidView(look) : fullView({ ...look, tail: "" })} aria-hidden="true" className={className} dangerouslySetInnerHTML={{ __html: html }} />
}

// profile / friends: the Perfil and Amigos tabs of the title, beside Vestiário; each swaps the whole panel for that
// content, rendered only while its tab is open (left out: no tab)
type Page = "vestiario" | "perfil" | "amigos"
export function ChickenVestiario({ look, savedLook, onChange, onClose, admin = false, frames, humanoid, profile, friends }: { look: ChickenLook; savedLook: ChickenLook; onChange: (look: ChickenLook) => void; onClose: () => void; admin?: boolean; frames?: FramesEdit; humanoid?: HumanoidEdit; profile?: () => React.ReactNode; friends?: () => React.ReactNode }) {
  const tr = useT()
  const [page, setPage] = useState<Page>("vestiario")
  const pages = ([["vestiario", tr("Vestiário"), true], ["perfil", tr("Perfil"), !!profile], ["amigos", tr("Amigos"), !!friends]] as const).filter(p => p[2])
  const vest = page === "vestiario"
  const [tab, setTab] = useState(() => (typeof window !== "undefined" && getBaby().on ? "filhote" : "racas"))
  const [unlockAll, setUnlockAll] = useState(false)
  useEffect(() => { try { setUnlockAll(window.localStorage.getItem(UNLOCK) === "1") } catch { /* storage unavailable */ } }, [])
  const toggleUnlock = (v: boolean) => { setUnlockAll(v); try { window.localStorage.setItem(UNLOCK, v ? "1" : "0") } catch { /* ignore */ } }
  // (the people and all their parts come with the player for now)
  const owned = (v: string) => unlockAll || OWNED.has(v) || variantClass(v) === "humano"
  const dirty = !sameLook(look, savedLook)
  // a Filhote only changes to another baby of its class (lib/chicken/baby.ts); the admin is never stuck in it:
  // the other tabs stay, and picking a breed or a part makes it an adult with that look
  const baby = useSyncExternalStore(subscribeBaby, getBaby, () => NO_BABY)
  const babySkin = baby.skin ?? defaultBabySkin(look)
  const cur = baby.on && !admin ? "filhote" : !baby.on && tab === "filhote" ? "racas" : tab
  // (a person has arms where the hens have feathers; a pig and a fox, arms and a tail)
  const lookClass = variantClass(look.torso)
  const lookTabs = lookClass === "galinha" ? TABS : TABS.map(t => (t.id === "penas" ? { ...t, label: lookClass === "humano" ? msg("Braços") : msg("Braços e rabo") } : t))
  const tabs = baby.on ? [{ id: "filhote", label: msg("Kids") }, ...(admin ? lookTabs : [])] : lookTabs
  const pick = (l: ChickenLook) => { if (baby.on) setBaby({ on: false }); onChange(l) }
  // the Hit-area editor (admin): the class it edits starts as the one on screen
  const [editFrames, setEditFrames] = useState(false)
  const [fc, setFc] = useState<FrameClass>(() => baby.on ? "baby" : lookFrame(look))
  const [fpose, setFpose] = useState<FramePose>("stand")
  // the Humanoide editor (admin) takes the Vestiário's place like the Hit-area one; only one of them is open
  const [editHuman, setEditHuman] = useState(false)
  const [editView, setEditView] = useState(HUMANOID_VIEW)
  const humanEdit = admin && humanoid && editHuman ? humanoid : null
  const frameEdit = admin && frames && editFrames && !humanEdit ? frames : null
  const frameLook = fc === "baby" || lookFrame(look) === fc ? look : LOOK_ART.breedLook(CLASS_LOOK[fc])
  const kidArt = useMemo(() => (fc === "baby" ? babyArt(look, babySkin) : null), [fc, look, babySkin])

  // the photo's background takes a tint of the item's rarity; where it comes from only colors the small label
  const card = (key: string, src: Src, rarity: Rarity, locked: boolean, on: boolean, art: React.ReactNode, name: React.ReactNode, label: string, onPick: () => void, wide = false) => (
    <button
      key={key}
      type="button"
      aria-pressed={on}
      aria-label={label + `, ${tr(RARITY_LABEL[rarity]).toLowerCase()}` + (locked ? `, ${tr("bloqueado ({source})", { source: tr(SRC_LABEL[src]) })}` : "") + (on ? `, ${tr("no visual")}` : "")}
      onClick={onPick}
      className={cn("relative flex flex-col gap-1.5 rounded-[10px] border-2 p-1.5 pb-2 text-left text-[11px] transition-[opacity,transform] hover:-translate-y-px hover:opacity-100", on ? "bg-[#1a221d]" : "bg-[#0b110e]", locked && "opacity-50")}
      style={{ borderColor: on ? "#8b9096" : CARD_BORDER }}
    >
      <div
        className={cn("w-full overflow-hidden rounded-md", wide ? "aspect-[16/10]" : "aspect-square")}
        style={{ background: `radial-gradient(120% 90% at 50% 80%, color-mix(in srgb, ${RARITY_COLOR[rarity]} 42%, #17241c), color-mix(in srgb, ${RARITY_COLOR[rarity]} 16%, #121a15))` }}
      >{art}</div>
      {locked && <span className="absolute left-2.5 top-2.5 grid h-[22px] w-[22px] place-items-center rounded-full bg-[#05060c]/75 text-white"><Lock className="h-3 w-3" /></span>}
      {on && <span className="absolute right-2.5 top-2.5 grid h-[22px] w-[22px] place-items-center rounded-full bg-white text-xs font-bold text-[#05060c]">✓</span>}
      <span className="min-h-[2.7em] leading-snug">{name}</span>
      <span className="flex items-center justify-between gap-1 text-[9px] uppercase tracking-wider">
        <span style={{ color: SRC_COLOR[src] }}>{locked ? `${tr("bloqueado")} · ` : ""}{tr(SRC_LABEL[src])}</span>
        <span className="text-[#93a79a]">{tr(RARITY_LABEL[rarity])}</span>
      </span>
    </button>
  )
  const svg = (view: string, html: string) => <svg viewBox={view} aria-hidden="true" className="h-full w-full" dangerouslySetInnerHTML={{ __html: html }} />

  let body: React.ReactNode
  if (cur === "filhote") {
    const klass = babyClassOf(look)
    body = (
      <section className="grid gap-3 border-b border-white/10 px-4 py-3.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#93a79a]">{tr("Kids")}</h3>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-2.5">
          {babySkins(klass).map(k => card(k.id, "green", "comum", false, babySkin === k.id, svg(kidView(look), LOOK_ART.composeSet(babyArt(look, k.id))), tr(k.label), `${tr("Kids")}: ${tr(k.label)}`, () => setBaby({ skin: k.id })))}
        </div>
      </section>
    )
  } else if (cur === "racas") {
    body = ([["galinhas", tr("Galinhas")], ["galos", tr("Galos")], ["porcos", tr("Porcos")], ["raposas", tr("Raposas")], ["humanos", tr("Humanos")], ["zumbis", tr("Zumbis")], ["criancas", tr("Crianças")]] as const).map(([cat, title]) => {
      const list = LOOK_ART.BREEDS.filter(b => b.cat === cat)
      return (
        <section key={cat} className="grid gap-3 border-b border-white/10 px-4 py-3.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#93a79a]">{title}</h3>
          {list.length ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(176px,1fr))] gap-2.5">
              {list.map(br => {
                const l = LOOK_ART.breedLook(br.id)
                const locked = LOOK_ART.SLOTS.some(s => !owned(l[s.id]))
                return card(br.id, srcOf(br.id), breedRarity(br.id), locked, sameLook(look, l), svg(fullView(l), LOOK_ART.compose(l)), <>{tr(br.label)}<br /><small className="text-[#93a79a]">{tr("classe {klass}", { klass: tr(KLASS[br.klass] ?? br.klass) })}</small></>, tr(br.label), () => pick(l), true)
              })}
            </div>
          ) : <p className="rounded-[10px] border border-dashed border-white/15 p-3.5 text-center text-[#93a79a]">{tr("Em breve")}</p>}
        </section>
      )
    })
  } else if (cur === "acessorios") {
    body = (
      <section className="grid gap-3 border-b border-white/10 px-4 py-3.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#93a79a]">{tr("Acessórios")}</h3>
        <div className="flex flex-wrap gap-1.5">{[tr("Chapéus"), tr("Óculos"), tr("Colares"), tr("Mochilas"), tr("Sapatos")].map(n => <span key={n} className="rounded-full border border-white/15 px-2.5 py-1.5 text-[#93a79a]">{n}</span>)}</div>
        <p className="rounded-[10px] border border-dashed border-white/15 p-3.5 text-center text-[#93a79a]">{tr("Os acessórios chegam na próxima etapa.")}</p>
      </section>
    )
  } else {
    // parts of the same species class as the current look only: a fox's head never goes on a chicken
    // (a person's parts have their own names and frames: hair, clothes, sleeves)
    const klass = variantClass(look.torso), person = klass === "humano" ? personOf(look) : null
    const beast = klass === "porco" || klass === "raposa" ? klass : null
    const slotLabel = (id: ChickenSlot, label: string) => (person && HUMAN_SLOT_LABEL[id]) || (beast && BEAST_SLOT_LABEL[beast][id]) || label
    // (the pigs' and the foxes' parts that draw nothing are one choice: the one worn, else the first)
    const choices = (id: ChickenSlot) => {
      const all = Object.entries(LOOK_ART.art[id]).filter(([v]) => v === "none" ? klass === "galinha" : variantClass(v) === klass)
      if (!beast) return all
      const none = all.filter(([, it]) => blank(it)), keep = none.find(([v]) => v === look[id]) ?? none[0]
      return all.filter(e => !blank(e[1]) || e === keep)
    }
    body = LOOK_ART.SLOTS.filter(s => s.tab === cur).map(slot => ({ slot, list: choices(slot.id) })).filter(({ list }) => list.length > 1 || klass === "galinha").map(({ slot, list }) => (
      <section key={slot.id} className="grid gap-3 border-b border-white/10 px-4 py-3.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#93a79a]">{tr(slotLabel(slot.id, slot.label))}</h3>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-2.5">
          {list.map(([v, it]) => {
            const l = { ...look, [slot.id]: v }
            const lp = person ? personOf(l) : null
            const view = lp ? humanView(lp, slot.id) : slot.id === "tail" && LOOK_ART.TAIL_VIEW[v] ? LOOK_ART.TAIL_VIEW[v] : (beast && BEAST_VIEW[beast][slot.id]) || LOOK_ART.VIEW[slot.id]
            const art = slot.id === "tail" ? svg(view, it.svg ?? "") : svg(view, LOOK_ART.compose(l))
            return card(v, srcOf(v), itemRarity(slot.id, v), !owned(v), look[slot.id] === v, art, tr(it.label), `${tr(slotLabel(slot.id, slot.label))}: ${tr(it.label)}`, () => pick({ ...look, [slot.id as ChickenSlot]: v }))
          })}
        </div>
      </section>
    ))
  }

  return (
    <FloatingPanel id="chicken-vestiario" data-chicken-ignore aria-label={tr("Vestiário")} initial={(vw, vh) => ({ x: 12, y: 64, w: Math.min(740, vw - 24), h: vh - 104 })} minW={300} minH={320} className="rounded-xl border border-primary/30 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]">
      <div data-drag-handle className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        {pages.length > 1
          ? <nav role="tablist" aria-label={tr("Painel")} className="flex min-w-0 flex-1 gap-3.5 overflow-x-auto text-sm">
              {pages.map(([id, label]) => <button key={id} type="button" role="tab" aria-selected={page === id} onClick={() => setPage(id)} className={cn("whitespace-nowrap", page === id ? "text-white" : "text-[#93a79a] hover:text-white")}>{label}</button>)}
            </nav>
          : <h2 className="flex-1 text-sm text-white">{tr("Vestiário")}</h2>}
        {vest && admin && humanoid && <button type="button" aria-pressed={editHuman} onClick={() => { setEditHuman(v => !v); setEditFrames(false) }} className={cn("h-8 rounded-md border px-3", editHuman ? "border-[#4cc9f0] text-[#4cc9f0]" : "border-white/15 text-[#93a79a] hover:border-primary hover:text-white")}>{tr("Humanoide")}</button>}
        {vest && admin && frames && <button type="button" aria-pressed={editFrames && !editHuman} onClick={() => { setEditFrames(v => !v || editHuman); setEditHuman(false) }} className={cn("h-8 rounded-md border px-3", editFrames && !editHuman ? "border-[#4cc9f0] text-[#4cc9f0]" : "border-white/15 text-[#93a79a] hover:border-primary hover:text-white")}>{tr("Hit-area")}</button>}
        {vest && dirty && <span className="rounded-full border border-amber-300/50 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-300">{tr("rascunho")}</span>}
        <button type="button" aria-label={tr("Fechar vestiário")} onClick={onClose} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 hover:border-primary"><X className="h-4 w-4" /></button>
      </div>
      {!vest && <div className="min-h-0 flex-1 overflow-auto p-4 font-sans text-base text-white">{page === "perfil" ? profile?.() : friends?.()}</div>}
      {/* side by side when the window is wide enough (its own width, it can be resized) */}
      {vest && <div className="@container flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col @xl:flex-row">
        <div className="relative h-56 shrink-0 border-b border-primary/30 bg-[radial-gradient(120%_70%_at_50%_85%,rgba(31,211,154,0.09),transparent_70%)] @xl:h-auto @xl:w-[260px] @xl:border-b-0 @xl:border-r">
          <p className="absolute left-3.5 top-2.5 text-[10px] uppercase tracking-wider text-[#93a79a]">{tr("Prévia")}</p>
          {humanEdit
            ? <div className="absolute inset-x-0 bottom-0 top-7"><HumanoidPreview look={look} view={editView} tuning={humanEdit.value} /></div>
            : frameEdit
            ? <div className="absolute inset-x-0 bottom-0 top-7"><PosePreview cls={fc} pose={fpose} look={frameLook} art={kidArt} frames={frameEdit.value} onChange={frameEdit.onChange} /></div>
            : <div className="absolute inset-x-3 bottom-8 top-8">{baby.on ? svg(kidView(look), LOOK_ART.composeSet(babyArt(look, babySkin))) : svg(fullView(look), LOOK_ART.compose(look))}</div>}
          {!frameEdit && !humanEdit && <div className="absolute inset-x-0 bottom-8 h-0.5 bg-primary/55" />}
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {humanEdit ? <HumanoidControls edit={humanEdit} view={editView} onView={setEditView} look={look} /> : frameEdit ? <div className="min-h-0 flex-1 overflow-y-auto"><FrameControls cls={fc} onClass={setFc} pose={fpose} onPose={setFpose} frames={frameEdit.value} saved={frameEdit.saved} onChange={frameEdit.onChange} onSave={frameEdit.onSave} saving={frameEdit.saving} note={frameEdit.note} /></div> : <>
          <nav role="tablist" className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 px-2.5 py-2">
            {tabs.map(t => (
              <button key={t.id} type="button" role="tab" aria-selected={cur === t.id} onClick={() => setTab(t.id)} className={cn("h-[34px] whitespace-nowrap rounded-md px-3 font-semibold", cur === t.id ? "bg-[#22302a] text-white shadow-[inset_0_0_0_1px_rgba(31,211,154,0.6)]" : "text-[#93a79a] hover:text-white")}>{tr(t.label)}</button>
            ))}
          </nav>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {body}
            <section className="flex flex-wrap gap-x-3.5 gap-y-1.5 px-4 py-3.5 text-[11px] text-[#93a79a]">
              {RARITIES.map(r => <span key={r}><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] align-[-1px]" style={{ background: RARITY_COLOR[r] }} />{tr(RARITY_LABEL[r])}</span>)}
              <span className="basis-full" />
              {(["green", "gold", "red"] as Src[]).map(s => <span key={s} className="uppercase tracking-wider" style={{ color: SRC_COLOR[s] }}>{tr(SRC_LABEL[s])}</span>)}
            </section>
          </div>
          </>}
          {/* the Humanoide editor ends with its own Reverter para o padrão and Salvar no game */}
          {!humanEdit && <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-white/10 px-4 py-2.5">
            <p className="flex-1 text-[#93a79a]">{dirty ? tr("Visual alterado. “Salvar no game” em Personagem grava para todas as telas.") : tr("Visual igual ao salvo.")}</p>
            <label className="flex items-center gap-2 text-[11px] text-[#93a79a]"><input type="checkbox" checked={unlockAll} onChange={e => toggleUnlock(e.target.checked)} className="accent-[var(--primary)]" />{tr("Tudo liberado (dev)")}</label>
            {/* a person: other parts of the same kind (adult or child, zombie or not), drawn at random */}
            {personOf(look) && <button type="button" onClick={() => { const v = personOf(look)!; pick({ ...look, ...randomHumanLook(Math.random, { zombie: v.zombiePose, child: v.skel === "child" }) }) }} className="h-8 rounded-md border border-white/20 px-3 hover:border-primary">{tr("Sortear")}</button>}
            <button type="button" disabled={!dirty} onClick={() => onChange(savedLook)} className="h-8 rounded-md border border-white/20 px-3 hover:border-primary disabled:opacity-45">{tr("Desfazer")}</button>
          </footer>}
        </div>
      </div>
      </div>}
    </FloatingPanel>
  )
}
