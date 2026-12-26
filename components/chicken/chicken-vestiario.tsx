"use client"

// Vestiário (ported from the "Pátio da Caipira" prototype): picks the chicken's look by breed or part by
// part, with art thumbnails and a big preview. It edits the look of the Pátio's draft of the central
// configuration, so "Salvar no game" in Personagem saves it for every screen together with the params.
import { useEffect, useId, useMemo, useState, useSyncExternalStore } from "react"
import { DollarSign, Lock } from "lucide-react"
import { ACCESSORIES, ACCESSORY_LABEL, ACCESSORY_SLOTS, toggleAccessory, WON_ACCESSORIES, wornAccessory } from "@/lib/chicken/accessories"
import { LOOK_ART, type ChickenArtVariant, type ChickenLook, type ChickenSlot } from "@/lib/chicken/look-art"
import { BEAST_SLOT_LABEL, BEAST_VIEW, variantClass } from "@/lib/chicken/beast-art"
import { babyArt, babyClassOf, babySkins, defaultBabySkin, getBaby, setBaby, subscribeBaby, type BabyState } from "@/lib/chicken/baby"
import { HUMAN_SLOT_LABEL, humanView, isTrade, randomHumanLook } from "@/lib/chicken/humanoid"

const NO_BABY: BabyState = { on: false, skin: null, bar: 0 }
import { RARITIES, RARITY_COLOR, RARITY_LABEL, breedRarity, itemRarity, type Rarity } from "@/lib/chicken/rarity"
import { buySkins, getBought, getBoughtServer, shopKey, shopPrice, subscribeBought, type ShopItem } from "@/lib/chicken/skin-shop"
import { getWallet, getWalletServer, spendPiks, subscribeWallet } from "@/lib/chicken/piks-wallet"
import { cn } from "@/lib/utils"
import { BodyEditor, type BodyEdit } from "./body-editor"
import { msg, useT } from "@/lib/i18n"
import { UNLOCK_ALL_KEY as UNLOCK, unlockAllSaved, variantOwned } from "@/lib/chicken/unlocks"

// the cards' border: a neutral gray, so it never reads as a player's color (players are told apart by color)
const CARD_BORDER = "#3a3e42"
// a card's photo background: a tint of its rarity
const rarityBg = (r: Rarity) => `radial-gradient(120% 90% at 50% 80%, color-mix(in srgb, ${RARITY_COLOR[r]} 42%, #17241c), color-mix(in srgb, ${RARITY_COLOR[r]} 16%, #121a15))`
const TABS = [{ id: "racas", label: msg("Raças") }, { id: "cabeca", label: msg("Cabeça") }, { id: "penas", label: msg("Penas") }, { id: "corpo", label: msg("Corpo") }, { id: "pernas", label: msg("Pernas") }, { id: "acessorios", label: msg("Acessórios") }]

export const sameChickenLook = (a: ChickenLook, b: ChickenLook) => LOOK_ART.SLOTS.every(s => a[s.id] === b[s.id]) && ACCESSORY_SLOTS.every(key => a[key] === b[key])
// a person (humanoid.ts) of a look, if its body is one; its frames are its own skeleton's (an adult is taller than a hen)
const personOf = (look: ChickenLook) => LOOK_ART.person(look)
// (a hat drawn over the head, comb.over, needs more room above)
export const fullView = (look: ChickenLook) => { const p = personOf(look); return p ? humanView(p) : look.tail === "onagadori" ? (look.hat && look.hat !== "none" ? "-350 -265 450 289" : "-350 -246 440 270") : look.hat && look.hat !== "none" ? "-122 -284 228 308" : LOOK_ART.art.comb[look.comb]?.over ? "-116 -258 212 282" : "-110 -246 200 270" }
// a part that draws nothing (no hat, no glasses): a class with several of them shows one
const blank = (it: ChickenArtVariant) => !it.svg && !it.over && !it.human && !it.arms && !it.front
// a Kid's frame: a child's own, or the babies'
const kidView = (look: ChickenLook) => look.hat && look.hat !== "none" ? "-105 -264 210 280" : (variantClass(look.torso) === "humano" ? "-100 -189 200 207" : "-90 -210 180 220")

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

// The Vestiário tab body inside the unified Lobby / Vestiário panel: preview, inner part tabs, cards and footer
// (or the admin's Boneco editor when `editing` is active in the panel header).
export function ChickenVestiarioBody({ look, savedLook, onChange, primary = true, admin = false, editor, editing = false }: {
  look: ChickenLook
  savedLook: ChickenLook
  onChange: (look: ChickenLook) => void
  primary?: boolean
  admin?: boolean
  editor?: BodyEdit
  editing?: boolean
}) {
  const tr = useT()
  const [tab, setTab] = useState(() => (primary && typeof window !== "undefined" && getBaby().on ? "filhote" : "racas"))
  const [unlockAll, setUnlockAll] = useState(false)
  useEffect(() => { setUnlockAll(unlockAllSaved()) }, [])
  const toggleUnlock = (v: boolean) => { setUnlockAll(v); try { window.localStorage.setItem(UNLOCK, v ? "1" : "0") } catch { /* ignore */ } }
  // (the people and all their parts come with the player for now; the rest, one part at a time, from the shop)
  const bought = useSyncExternalStore(subscribeBought, getBought, getBoughtServer)
  const wallet = useSyncExternalStore(subscribeWallet, getWallet, getWalletServer)
  const owned = (slot: ChickenSlot, v: string) => variantOwned(v, unlockAll) || bought.has(shopKey(slot, v))
  // the shop's popup: what it sells (the parts still missing) and the look worn once bought
  const [buying, setBuying] = useState<{ name: string; art: React.ReactNode; price: number; rarity: Rarity; wide: boolean; items: ShopItem[]; look: ChickenLook } | null>(null)
  useEffect(() => {
    if (!buying) return
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setBuying(null) }
    window.addEventListener("keydown", esc)
    return () => window.removeEventListener("keydown", esc)
  }, [buying])
  const dirty = !sameChickenLook(look, savedLook)
  // a Filhote only changes to another baby of its class (lib/chicken/baby.ts); the admin is never stuck in it:
  // the other tabs stay, and picking a breed or a part makes it an adult with that look
  const baby = useSyncExternalStore(subscribeBaby, getBaby, () => NO_BABY)
  const isKid = primary && baby.on
  const babySkin = baby.skin ?? defaultBabySkin(look)
  const cur = isKid && !admin && tab !== "acessorios" ? "filhote" : !isKid && tab === "filhote" ? "racas" : tab
  // (a person has arms where the hens have feathers; a pig and a fox, arms and a tail)
  const lookClass = variantClass(look.torso)
  const lookTabs = lookClass === "galinha" ? TABS : TABS.map(t => (t.id === "penas" ? { ...t, label: lookClass === "humano" ? msg("Braços") : msg("Braços e rabo") } : t))
  const tabs = isKid ? [{ id: "filhote", label: msg("Kids") }, ...(admin ? lookTabs : lookTabs.filter(t => t.id === "acessorios"))] : lookTabs
  const pick = (l: ChickenLook) => { if (isKid) setBaby({ on: false }); onChange(l) }
  const bodyEdit = admin && editing ? editor : undefined

  // the photo's background takes the item's rarity; the lock says it is missing, the $ that it is sold.
  // A missing item that is sold opens the shop's popup; the others are worn (a locked one, to try it)
  const card = (key: string, rarity: Rarity, missing: ShopItem[], on: boolean, art: React.ReactNode, name: string, label: string, look: ChickenLook, wide = false, onPick = () => pick(look)) => {
    const locked = missing.length > 0, price = locked ? shopPrice(missing) : null
    return (
    <button
      key={key}
      type="button"
      aria-pressed={on}
      aria-label={label + `, ${tr(RARITY_LABEL[rarity]).toLowerCase()}` + (locked ? `, ${tr("bloqueado")}` : "") + (price != null ? `, ${tr("{n} Piks", { n: price.toLocaleString() })}` : "") + (on ? `, ${tr("no visual")}` : "")}
      onClick={() => (price != null ? setBuying({ name, art, price, rarity, wide, items: missing, look }) : onPick())}
      className={cn("relative flex flex-col gap-1.5 rounded-[10px] border-2 p-1.5 pb-2 text-left text-[11px] transition-[opacity,transform] hover:-translate-y-px hover:opacity-100", on ? "bg-[#1a221d]" : "bg-[#0b110e]", locked && "opacity-50")}
      style={{ borderColor: on ? "#8b9096" : CARD_BORDER }}
    >
      <div
        className={cn("w-full overflow-hidden rounded-md", wide ? "aspect-[16/10]" : "aspect-square")}
        style={{ background: rarityBg(rarity) }}
      >{art}</div>
      {locked && <span className="absolute left-2.5 top-2.5 grid h-[22px] w-[22px] place-items-center rounded-full bg-[#05060c]/75 text-white"><Lock className="h-3 w-3" /></span>}
      {on ? <span className="absolute right-2.5 top-2.5 grid h-[22px] w-[22px] place-items-center rounded-full bg-white text-xs font-bold text-[#05060c]">✓</span>
        : price != null && <span className="absolute right-2.5 top-2.5 grid h-[22px] w-[22px] place-items-center rounded-full bg-[#05060c]/75 text-white"><DollarSign className="h-3 w-3" /></span>}
      <span className="leading-snug">{name}</span>
    </button>
    )
  }
  const svg = (view: string, html: string) => <svg viewBox={view} aria-hidden="true" className="h-full w-full" dangerouslySetInnerHTML={{ __html: html }} />

  let body: React.ReactNode
  if (bodyEdit) body = null
  else if (cur === "filhote") {
    const klass = babyClassOf(look)
    body = (
      <section className="grid gap-3 border-b border-white/10 px-4 py-3.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#93a79a]">{tr("Kids")}</h3>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-2.5">
          {babySkins(klass).map(k => card(k.id, "comum", [], babySkin === k.id, svg(kidView(look), LOOK_ART.composeSet(babyArt(look, k.id))), tr(k.label), `${tr("Kids")}: ${tr(k.label)}`, look, false, () => setBaby({ skin: k.id })))}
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
                const l = LOOK_ART.breedLook(br.id, look)
                const missing = LOOK_ART.SLOTS.filter(s => !owned(s.id, l[s.id])).map(s => ({ slot: s.id, variant: l[s.id], rarity: itemRarity(s.id, l[s.id]) }))
                return card(br.id, breedRarity(br.id), missing, sameChickenLook(look, l), svg(fullView(l), LOOK_ART.compose(l)), tr(br.label), tr(br.label), l, true)
              })}
            </div>
          ) : <p className="rounded-[10px] border border-dashed border-white/15 p-3.5 text-center text-[#93a79a]">{tr("Em breve")}</p>}
        </section>
      )
    })
  } else if (cur === "acessorios") {
    body = ACCESSORY_SLOTS.map(key => {
      const worn = wornAccessory(look, key, isKid)
      return (
        <section key={key} className="grid gap-2 border-b border-white/10 px-4 py-3.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-widest text-[#93a79a]">{tr(ACCESSORY_LABEL[key])}</h3>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(90px,1fr))] gap-2">
            {ACCESSORIES[key].map(item => {
              const on = worn === item.id, won = `${key}:${item.id}`
              // (one still to be won: it can only be taken off)
              const locked = WON_ACCESSORIES.has(won) && !unlockAll && !bought.has(won)
              return (
                <button key={item.id} type="button" aria-pressed={on} disabled={locked && !on} aria-label={locked ? `${tr(item.label)}, ${tr("bloqueado")}` : undefined} onClick={() => onChange(toggleAccessory(look, key, item.id, isKid))}
                  className={cn("relative flex flex-col items-center gap-1 rounded-lg border-2 px-1 pb-1.5 pt-1 text-[11px] leading-snug transition-colors", locked && "opacity-55", on ? "border-primary bg-primary/10 text-primary" : "border-transparent hover:border-white/30")}>
                  <span className="block h-16 w-full rounded-md bg-[#f1ebdf] p-1.5">{svg(item.view, item.svg)}</span>
                  {locked && <span className="absolute left-2 top-2 grid h-[18px] w-[18px] place-items-center rounded-full bg-[#05060c]/75 text-white"><Lock className="h-2.5 w-2.5" /></span>}
                  {tr(item.label)}
                </button>
              )
            })}
          </div>
        </section>
      )
    })
  } else {
    // parts of the same species class as the current look only: a fox's head never goes on a chicken
    // (a person's parts have their own names and frames: hair, clothes, sleeves)
    const klass = variantClass(look.torso), person = klass === "humano" ? personOf(look) : null
    const beast = klass === "porco" || klass === "raposa" ? klass : null
    const slotLabel = (id: ChickenSlot, label: string) => (person && HUMAN_SLOT_LABEL[id]) || (beast && BEAST_SLOT_LABEL[beast][id]) || label
    // (the pigs' and the foxes' parts that draw nothing are one choice: the one worn, else the first)
    const choices = (id: ChickenSlot) => {
      const all = Object.entries(LOOK_ART.art[id]).filter(([v]) => v === "none" ? klass === "galinha" : variantClass(v) === klass && !isTrade(v))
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
            if (slot.id === "comb") l.hat = "none"
            if (slot.id === "wattle" && klass === "porco") l.glasses = "none"
            const lp = person ? personOf(l) : null
            const view = lp ? humanView(lp, slot.id) : slot.id === "tail" && LOOK_ART.TAIL_VIEW[v] ? LOOK_ART.TAIL_VIEW[v] : (beast && BEAST_VIEW[beast][slot.id]) || LOOK_ART.VIEW[slot.id]
            const art = slot.id === "tail" ? svg(view, it.svg ?? "") : svg(view, LOOK_ART.compose(l))
            const rarity = itemRarity(slot.id, v), missing = owned(slot.id, v) ? [] : [{ slot: slot.id, variant: v, rarity }]
            return card(v, rarity, missing, look[slot.id] === v, art, tr(it.label), `${tr(slotLabel(slot.id, slot.label))}: ${tr(it.label)}`, l)
          })}
        </div>
      </section>
    ))
  }

  if (bodyEdit) return <BodyEditor edit={bodyEdit} look={look} skin={babySkin} />

  // side by side when the window is wide enough (its own width, it can be resized)
  return (
    <div className="@container relative flex min-h-0 flex-1 flex-col">
      {buying && (
        <div className="absolute inset-0 z-20 grid place-items-center bg-[#05060c]/70 p-4" onClick={() => setBuying(null)}>
          <div role="dialog" aria-modal="true" aria-label={buying.name} onClick={e => e.stopPropagation()} className="grid w-full max-w-[240px] gap-3 rounded-xl border border-white/15 bg-[#0b110e] p-3 text-center shadow-2xl">
            <div className={cn("w-full overflow-hidden rounded-md", buying.wide ? "aspect-[16/10]" : "aspect-square")} style={{ background: rarityBg(buying.rarity) }}>{buying.art}</div>
            <p className="font-semibold">{buying.name}</p>
            <div className="grid gap-0.5">
              <p className="text-lg font-bold text-[#7ee2a8]">{tr("{n} Piks", { n: buying.price.toLocaleString() })}</p>
              <p className={cn("text-xs", wallet < buying.price ? "text-[#ff8a7a]" : "text-[#93a79a]")}>{tr("Na carteira: {n} Piks", { n: wallet.toLocaleString() })}</p>
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setBuying(null)} className="h-9 flex-1 rounded-md border border-white/20 px-3 hover:border-primary">{tr("Cancelar")}</button>
              <button type="button" autoFocus={wallet >= buying.price} disabled={wallet < buying.price} onClick={() => { if (!spendPiks(buying.price)) return; buySkins(buying.items.map(it => shopKey(it.slot, it.variant))); pick(buying.look); setBuying(null) }} className="h-9 flex-1 rounded-md bg-primary px-3 font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40">{tr("Desbloquear")}</button>
            </div>
          </div>
        </div>
      )}
      <div className="flex min-h-0 flex-1 flex-col @xl:flex-row">
        <div className="relative h-56 shrink-0 border-b border-primary/30 bg-[radial-gradient(120%_70%_at_50%_85%,rgba(31,211,154,0.09),transparent_70%)] @xl:h-auto @xl:w-[260px] @xl:border-b-0 @xl:border-r">
          <p className="absolute left-3.5 top-2.5 text-[10px] uppercase tracking-wider text-[#93a79a]">{tr("Prévia")}</p>
          <div className="absolute inset-x-3 bottom-8 top-8">{isKid ? svg(kidView(look), LOOK_ART.composeSet(babyArt(look, babySkin))) : svg(fullView(look), LOOK_ART.compose(look))}</div>
          <div className="absolute inset-x-0 bottom-8 h-0.5 bg-primary/55" />
        </div>
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <nav role="tablist" className="flex shrink-0 gap-1 overflow-x-auto border-b border-white/10 px-2.5 py-2">
            {tabs.map(t => (
              <button key={t.id} type="button" role="tab" aria-selected={cur === t.id} onClick={() => setTab(t.id)} className={cn("h-[34px] whitespace-nowrap rounded-md px-3 font-semibold", cur === t.id ? "bg-[#22302a] text-white shadow-[inset_0_0_0_1px_rgba(31,211,154,0.6)]" : "text-[#93a79a] hover:text-white")}>{tr(t.label)}</button>
            ))}
          </nav>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {body}
            {cur !== "acessorios" && <section className="flex flex-wrap gap-x-3.5 gap-y-1.5 px-4 py-3.5 text-[11px] text-[#93a79a]">
              {RARITIES.map(r => <span key={r}><i className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] align-[-1px]" style={{ background: RARITY_COLOR[r] }} />{tr(RARITY_LABEL[r])}</span>)}
            </section>}
          </div>
          <footer className="flex shrink-0 flex-wrap items-center gap-2 border-t border-white/10 px-4 py-2.5">
            <p className="flex-1 text-[#93a79a]">{dirty ? tr("Visual alterado. “Salvar no game” em Personagem grava para todas as telas.") : tr("Visual igual ao salvo.")}</p>
            <label className="flex items-center gap-2 text-[11px] text-[#93a79a]"><input type="checkbox" checked={unlockAll} onChange={e => toggleUnlock(e.target.checked)} className="accent-[var(--primary)]" />{tr("Tudo liberado (dev)")}</label>
            {/* a person: other parts of the same kind (adult or child, zombie or not), drawn at random */}
            {personOf(look) && <button type="button" onClick={() => { const v = personOf(look)!; pick({ ...look, ...randomHumanLook(Math.random, { zombie: v.zombiePose, child: v.skel === "child" }) }) }} className="h-8 rounded-md border border-white/20 px-3 hover:border-primary">{tr("Sortear")}</button>}
            <button type="button" disabled={!dirty} onClick={() => onChange(savedLook)} className="h-8 rounded-md border border-white/20 px-3 hover:border-primary disabled:opacity-45">{tr("Desfazer")}</button>
          </footer>
        </div>
      </div>
    </div>
  )
}
