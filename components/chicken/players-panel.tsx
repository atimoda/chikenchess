"use client"

// Players, lobby, Amigos, Perfil and Vestiário of the Pátio in a single unified panel (local / online switch as the
// Lobby tab, followed by Amigos, Perfil and Vestiário tabs), plus the other local players' chickens and the lobby
// switcher of the header.
import { useEffect, useRef, useState, type ReactNode } from "react"
import { ChevronLeft, ChevronRight, Crown, Music, Plus, Users, X } from "lucide-react"
import { createChickenEngine, type ChickenEngine } from "@/lib/chicken/engine"
import { LOOK_ART, type ChickenLook } from "@/lib/chicken/look-art"
import { connectedPads, inputDeviceLabel, inputDeviceText, sortDevices, type InputDeviceId } from "@/lib/chicken/input-devices"
import {
  LOCAL_MAX, activeBot, canEditPatio, isProtectedPlayer, firstLocal, isOwner, localPlayers, neighbourLobby,
  type BotMode, type LobbyMode, type LobbyPlayer, type LobbyState,
} from "@/lib/chicken/lobby"
import { ONLINE_OFF, listNetLobbies, type NetLobby, type NetStatus } from "@/lib/chicken/online-room"
import { houseRoomsStore } from "@/lib/pigchicken/house-rooms-store"
import { FloatingPanel } from "@/components/ui/floating-panel"
import { GlobeGridIcon } from "@/components/game-presentation"
import { ChickenHeadIcon, ChickenVestiarioBody, sameChickenLook } from "./chicken-vestiario"
import type { BodyEdit } from "./body-editor"
import { NetSignal } from "./net-signal"
import { cn } from "@/lib/utils"
import { msg, useT } from "@/lib/i18n"

// ---------- the input devices this computer has ----------
// Keyboards can not be detected: a computer with a fine pointer (or one that typed a key) has both of them.
// Gamepads show after their first button press (the browser hides them before that).
export function useInputDevices(): InputDeviceId[] {
  const [list, setList] = useState<InputDeviceId[]>([])
  useEffect(() => {
    let typed = false
    const read = () => {
      const fine = window.matchMedia("(any-pointer: fine)").matches
      const coarse = window.matchMedia("(any-pointer: coarse)").matches
      const next: InputDeviceId[] = []
      if (fine || typed) next.push("kb1", "kb2")
      if (fine) next.push("mouse")
      if (coarse) next.push("touch")
      next.push(...connectedPads())
      const sorted = sortDevices(next)
      setList(prev => (prev.length === sorted.length && prev.every((d, i) => d === sorted[i]) ? prev : sorted))
    }
    const onKey = () => { if (!typed) { typed = true; read() } }
    read()
    const timer = window.setInterval(read, 1000)
    window.addEventListener("gamepadconnected", read)
    window.addEventListener("gamepaddisconnected", read)
    window.addEventListener("keydown", onKey)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener("gamepadconnected", read)
      window.removeEventListener("gamepaddisconnected", read)
      window.removeEventListener("keydown", onKey)
    }
  }, [])
  return list
}

// a look for a new local player: another breed than the first player's, so the chickens are told apart
export function lookForNewPlayer(taken: ChickenLook[]): ChickenLook {
  const used = new Set(taken.map(l => l.torso))
  const breed = LOOK_ART.BREEDS.find(b => !b.npc && !used.has(LOOK_ART.breedLook(b.id).torso)) ?? LOOK_ART.BREEDS[taken.length % LOOK_ART.BREEDS.length]
  return LOOK_ART.breedLook(breed.id)
}

// ---------- the other local players' chickens ----------
// One engine per local player after the first, each listening only to its own devices. They arrive falling from
// the sky next to the first player's chicken; the Parquinho moves them with its camera (through `engines`).
export function LocalChickens({ players, lead, groundHeight, engines }: {
  players: LobbyPlayer[]
  lead: ChickenEngine | null
  groundHeight: number
  engines: React.RefObject<Map<string, ChickenEngine>>
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const groundRef = useRef(groundHeight)
  groundRef.current = groundHeight
  // each one's own element in the page: hidden while she is outside and the screen looks into a house (the first
  // player is inside one: docs/mechanics/patio/houses.md)
  const wraps = useRef(new Map<string, HTMLDivElement>())
  useEffect(() => {
    const host = hostRef.current, map = engines.current
    if (!host || !lead) return
    const ids = new Set(players.map(p => p.id))
    map.forEach((eng, id) => { if (!ids.has(id)) { eng.destroy(); map.delete(id); wraps.current.get(id)?.remove(); wraps.current.delete(id) } })
    players.forEach((p, i) => {
      let eng = map.get(p.id)
      if (!eng) {
        const wrap = document.createElement("div")
        wrap.dataset.patioPlayer = p.id
        if (houseRoomsStore.localHidden(p.id)) wrap.style.visibility = "hidden"
        host.appendChild(wrap)
        wraps.current.set(p.id, wrap)
        eng = createChickenEngine(wrap, { groundHeight: groundRef.current, fixedScale: true, look: p.look })
        eng.setGame({ gameMode: true })
        const st = lead.getMotionState()
        // next to the nearest player (for now: the first one), alternating sides
        eng.dropAt(st.x + (i % 2 ? -1 : 1) * (90 + 50 * Math.floor(i / 2)))
        map.set(p.id, eng)
      }
      eng.setDevices(p.inputs)
      eng.setLook(p.look ?? null)
    })
  }, [players, lead, engines])
  useEffect(() => houseRoomsStore.subscribe(() => {
    wraps.current.forEach((wrap, id) => { wrap.style.visibility = houseRoomsStore.localHidden(id) ? "hidden" : "" })
  }), [])
  // all of them go when the Pátio closes (or the first player's chicken is remade)
  useEffect(() => {
    const map = engines.current, els = wraps.current
    return () => { map.forEach(eng => eng.destroy()); map.clear(); els.forEach(el => el.remove()); els.clear() }
  }, [engines, lead])
  return <div ref={hostRef} data-patio-actors className="pointer-events-none fixed inset-0 z-[200]" />
}

// ---------- header: the lobby switcher ----------
// The "Local (n)" / "Online (n)" button (n: the players in this lobby) opens and closes the Players panel; beside it,
// two buttons of their own go back / forward through the public lobbies on the game server, in the order they opened;
// going to another one leaves this lobby, and every local player of this computer goes along (onSwitch)
export function LobbySwitcher({ mode, status, browsers, roomId, players, open, onToggle, onStatus, onSwitch, showArrows = false }: { mode: LobbyMode; status: NetStatus; browsers: number; roomId: string | null; players: number; open: boolean; onToggle: () => void; onStatus: (text: string) => void; onSwitch: (lobby: NetLobby) => void; showArrows?: boolean }) {
  const t = useT()
  // the connection icon's numbers show on its hover, without the button's title over them
  const [onIcon, setOnIcon] = useState(false)
  const go = async (dir: -1 | 1) => {
    if (mode !== "online") { onStatus(t("O passador de lobby só funciona no modo online (painel de players).")); return }
    const list = await listNetLobbies()
    const pick = neighbourLobby(list.map(l => ({ id: l.roomId, createdAt: Date.parse(l.createdAt) || 0, players: l.players })), roomId, dir)
    const next = pick && pick.id !== roomId ? list.find(l => l.roomId === pick.id) ?? null : null
    if (!next) { onStatus(list.length ? t("Nenhum outro lobby público aberto.") : t(ONLINE_OFF)); return }
    onStatus(t("Indo para o lobby {name} ({players}/{max})…", { name: next.name ?? (next.patioId === "default" ? t("do Pátio padrão") : ""), players: next.players, max: next.max }))
    onSwitch(next)
  }
  const online = mode === "online"
  const arrow = cn("patio-header-btn hidden h-9 w-9 shrink-0 items-center justify-center rounded-md border text-[#b9c7b9] transition-colors hover:border-primary hover:text-white sm:inline-flex", online ? "border-white/15" : "border-white/10 opacity-60")
  const hint = online ? t("lobbies públicos em ordem de abertura") : t("só no modo online")
  return (
    <>
      {showArrows && <button type="button" aria-label={t("Lobby anterior")} title={t("Lobby anterior: {hint}", { hint })} onClick={() => void go(-1)} className={arrow}><ChevronLeft className="h-4 w-4" /></button>}
      <button type="button" aria-label={t("Players e lobby")} aria-pressed={open} title={onIcon ? undefined : t("Players e lobby")} onClick={onToggle} className={cn("patio-header-btn inline-flex h-9 shrink-0 items-center rounded-md border px-2.5 font-mono text-[10px] uppercase tracking-wider text-white transition-colors hover:border-primary", open ? "border-primary" : "border-white/15")}>
        <NetSignal status={status} online={online} browsers={browsers} onHover={setOnIcon} />
        {online ? t("Online") : t("Local")} ({players})
      </button>
      {showArrows && <button type="button" aria-label={t("Próximo lobby")} title={t("Próximo lobby: {hint}", { hint })} onClick={() => void go(1)} className={arrow}><ChevronRight className="h-4 w-4" /></button>}
    </>
  )
}

// ---------- the unified panel ----------
export type LobbyPanelTab = "lobby" | "amigos" | "perfil" | "vestiario"

const PANEL_TABS: { id: Exclude<LobbyPanelTab, "lobby">; label: string }[] = [
  { id: "amigos", label: msg("Amigos") },
  { id: "perfil", label: msg("Perfil") },
  { id: "vestiario", label: msg("Vestiário") },
]

export type VestiarioTabProps = {
  key: string
  look: ChickenLook
  savedLook: ChickenLook
  onChange: (look: ChickenLook) => void
  admin?: boolean
  editor?: BodyEdit
}

export function PlayersPanel({ tab, onTab, lobby, link, seats, connecting, onPublic, devices, meName, meLook, onGlobe, globeOpen = false, onClose, onMode, onAdd, onAddBot, onBot, onBotLevel, onBotEditor, friends, profile, vest, onRemove, onAssign, onEditor, onRename, onAvatar }: {
  tab: LobbyPanelTab
  onTab: (tab: LobbyPanelTab) => void
  lobby: LobbyState
  // the invite link: this Pátio and, online, its room
  link: string
  // online: browsers in the lobby out of 13 (the counter); null in Local mode, where it counts this computer's players
  seats: { used: number; max: number } | null
  // online chosen but not connected yet
  connecting: boolean
  // the owner opens (listed for everyone) or closes (invite only) the online lobby
  onPublic: (on: boolean) => void
  // the devices found on this computer (the columns); devices held but gone (a gamepad unplugged) stay as columns
  devices: InputDeviceId[]
  // the first local player's nickname (logged account)
  meName: string | null
  // the first local player's look (the vestiário's, from the central configuration's draft)
  meLook: ChickenLook
  onGlobe?: () => void
  globeOpen?: boolean
  onClose: () => void
  onMode: (mode: LobbyMode) => void
  onAdd: () => void
  // a new local player that arrives as a bot
  onAddBot: () => void
  // the Bot column's click: off → follow → musical → damage → off; and the level beside it, 1 to 5 and round
  onBot: (playerId: string) => void
  onBotLevel: (playerId: string) => void
  // the Bots editor (every number of the bots and their levels)
  onBotEditor?: () => void
  // the Amigos and Perfil tabs: rendered only while each tab is open
  friends: () => React.ReactNode
  profile: () => React.ReactNode
  // the Vestiário tab: edits the selected local player's look inside the same panel
  vest: VestiarioTabProps
  onRemove: (playerId: string) => void
  onAssign: (device: InputDeviceId, playerId: string) => void
  onEditor: (playerId: string, on: boolean) => void
  onRename: (playerId: string, name: string) => void
  onAvatar: (playerId: string) => void
}) {
  const t = useT()
  const me = firstLocal(lobby)
  const iOwn = isOwner(lobby, me?.id)
  const held = lobby.players.flatMap(p => (p.kind === "local" ? p.inputs : []))
  const columns = sortDevices([...devices, ...held])
  const present = new Set(devices)
  const full = localPlayers(lobby).length >= LOCAL_MAX
  const [note, setNote] = useState<string | null>(null)
  const [bodyEditing, setBodyEditing] = useState(false)
  useEffect(() => { setBodyEditing(false) }, [vest.key])
  const vestDirty = !sameChickenLook(vest.look, vest.savedLook)
  const nameOf = (p: LobbyPlayer) => (p.id === me?.id && meName ? meName : p.name)
  const pickMode = (m: LobbyMode) => {
    if (tab !== "lobby") onTab("lobby")
    if (m !== lobby.mode) onMode(m)
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setNote(lobby.mode === "online" ? t("Link de convite copiado.") : t("Link de convite copiado. Quem abrir entra quando o modo online voltar."))
    } catch {
      setNote(t("Não deu para copiar. O link é: {link}", { link }))
    }
  }

  const panelLabel = tab === "vestiario" ? t("Vestiário") : tab === "perfil" ? t("Perfil") : tab === "amigos" ? t("Amigos") : t("Players e lobby")

  return (
    <FloatingPanel
      id="patio-players"
      aria-label={panelLabel}
      initial={(vw, vh) => { const w = Math.min(740, vw - 24); return { x: Math.max(12, (vw - w) / 2), y: 64, w, h: Math.min(640, vh - 88) } }}
      minW={300}
      minH={320}
      className="rounded-xl border border-primary/30 bg-[#101713] font-mono text-xs shadow-[0_20px_60px_rgba(0,0,0,0.6)]"
    >
      <div data-drag-handle className="flex shrink-0 items-center gap-2 border-b border-white/10 px-3 py-2.5 sm:gap-3 sm:px-4">
        {/* single-row tab strip that scrolls sideways on narrow screens; corner buttons stay pinned */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-2">
          <ModeSwitch mode={lobby.mode} active={tab === "lobby"} onPick={pickMode} />
          <nav role="tablist" aria-label={t("Painel")} className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {PANEL_TABS.map(({ id, label }) => (
              <button
                key={id}
                id={`patio-hub-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => onTab(id)}
                className={cn(
                  "h-8 shrink-0 whitespace-nowrap rounded-md border px-3 transition-colors hover:border-primary hover:text-white",
                  tab === id ? "border-primary bg-primary/15 text-white" : "border-white/15 text-[#b9c7b9]",
                )}
              >
                {t(label)}
              </button>
            ))}
          </nav>
          {tab === "lobby" && (
            <span className="ml-auto shrink-0 pl-1 text-[#93a79a]" title={seats ? t("Navegadores no lobby") : t("Players locais neste computador")}>
              {seats ? `${seats.used}/${seats.max}` : `${localPlayers(lobby).length}/${LOCAL_MAX}`}
            </span>
          )}
          {tab === "vestiario" && vest.admin && vest.editor && (
            <button
              type="button"
              aria-pressed={bodyEditing}
              onClick={() => setBodyEditing(v => !v)}
              className={cn("ml-auto h-8 shrink-0 rounded-md border px-3 transition-colors", bodyEditing ? "border-[#4cc9f0] text-[#4cc9f0]" : "border-white/15 text-[#93a79a] hover:border-primary hover:text-white")}
            >
              {t("Boneco")}
            </button>
          )}
          {tab === "vestiario" && vestDirty && (
            <span className={cn("shrink-0 rounded-full border border-amber-300/50 px-2 py-0.5 text-[10px] uppercase tracking-wider text-amber-300", !(vest.admin && vest.editor) && "ml-auto")}>
              {t("rascunho")}
            </span>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {onGlobe && (
            <button
              type="button"
              aria-label={t("Voltar ao globo")}
              aria-haspopup="dialog"
              aria-expanded={globeOpen}
              title={t("Voltar ao globo")}
              onClick={onGlobe}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 text-white transition-colors hover:border-primary hover:bg-primary/15"
            >
              <GlobeGridIcon maskId="patio-lobby" className="h-4 w-4" />
            </button>
          )}
          <button type="button" aria-label={t("Fechar")} onClick={onClose} className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-white/15 hover:border-primary"><X className="h-4 w-4" /></button>
        </div>
      </div>
      {connecting && <p className="shrink-0 border-b border-amber-300/20 bg-amber-300/5 px-4 py-2 text-amber-200">{t("Conectando ao modo online…")}</p>}

      {tab === "amigos" && (
        <div role="tabpanel" aria-labelledby="patio-hub-tab-amigos" className="min-h-0 flex-1 overflow-auto p-4 font-sans text-base text-white">
          {friends()}
        </div>
      )}
      {tab === "perfil" && (
        <div role="tabpanel" aria-labelledby="patio-hub-tab-perfil" className="min-h-0 flex-1 overflow-auto p-4 font-sans text-base text-white">
          {profile()}
        </div>
      )}
      {tab === "vestiario" && (
        <div role="tabpanel" aria-labelledby="patio-hub-tab-vestiario" className="flex min-h-0 flex-1 flex-col">
          <ChickenVestiarioBody
            key={vest.key}
            primary={vest.key === "me"}
            look={vest.look}
            savedLook={vest.savedLook}
            onChange={vest.onChange}
            admin={vest.admin}
            editor={vest.editor}
            editing={bodyEditing}
          />
        </div>
      )}
      {tab === "lobby" && (
      <div role="tabpanel" aria-label={t("Lobby")} className="min-h-0 flex-1 overflow-auto">
        <table className="w-full border-separate border-spacing-0 text-left">
          <thead className="sticky top-0 z-10 bg-[#101713] text-[10px] uppercase tracking-wider text-[#93a79a]">
            <tr>
              <th className="w-12 px-3 py-2" />
              <th className="px-2 py-2">{t("Player")}</th>
              <th className="whitespace-nowrap px-2 py-2 text-center leading-tight" title={t("A IA joga com esse boneco: seguir, musical ou danoso, do nível 1 ao 5")}>{t("Bot / Level")}</th>
              {columns.map(d => (
                <th key={d} className={cn("px-2 py-2 text-center leading-tight", !present.has(d) && "opacity-50")} title={present.has(d) ? undefined : t("Desconectado")}>{inputDeviceText(d)}</th>
              ))}
              <th className="px-2 py-2 text-center leading-tight" title={t("Quem pode editar o Pátio quando o Modo Edição está ligado")}>{t("Edit mode")}</th>
              <th className="whitespace-nowrap px-3 py-2 text-center">{t("Remove")}</th>
            </tr>
          </thead>
          <tbody>
            {lobby.players.map(p => {
              const local = p.kind === "local", owner = lobby.ownerId === p.id, bot = activeBot(p)
              return (
                <tr key={p.id} className="border-t border-white/5 hover:bg-white/[0.03]">
                  <td className="px-3 py-1.5">
                    <button type="button" onClick={() => onAvatar(p.id)} disabled={!local} title={local ? t("Vestiário") : undefined} aria-label={t("Vestiário de {name}", { name: nameOf(p) })} style={{ borderColor: p.color }} className="relative block h-10 w-10 overflow-hidden rounded-full border-[3px] border-white/20 bg-[#0b110e] disabled:cursor-default">
                      {p.id === me?.id ? <ChickenHeadIcon look={meLook} /> : p.look ? <ChickenHeadIcon look={p.look} /> : <Users className="m-auto h-5 w-5 text-[#93a79a]" />}
                    </button>
                  </td>
                  <td className="px-2 py-1.5">
                    <div className="flex items-center gap-1.5">
                      {owner && <span title={t("Dono do lobby")}><Crown className="h-3.5 w-3.5 shrink-0 text-amber-300" /></span>}
                      {local && p.id !== me?.id ? (
                        <input
                          aria-label={t("Nome do player")}
                          value={p.name}
                          maxLength={20}
                          onChange={e => onRename(p.id, e.target.value)}
                          className="h-7 w-28 rounded border border-transparent bg-transparent px-1 text-white hover:border-white/15 focus:border-primary focus:outline-none"
                        />
                      ) : (
                        <span className="truncate text-white">{nameOf(p)}</span>
                      )}
                      {!local && <span className="text-[10px] text-[#93a79a]">{p.kind === "bot" ? t("bot") : t("online")}</span>}
                    </div>
                  </td>
                  <td className="px-2 py-1.5 text-center">
                    {local && p.id !== me?.id && (bot ? (
                      <span className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => onBot(p.id)} title={t(BOT_LABEL[bot.mode])} aria-label={t("Bot de {name}: {mode}", { name: nameOf(p), mode: t(BOT_LABEL[bot.mode]) })} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-primary/60 text-primary hover:border-primary">
                          <BotIcon mode={bot.mode} />
                        </button>
                        <button type="button" onClick={() => onBotLevel(p.id)} title={t("Nível do bot")} aria-label={t("Nível do bot de {name}: {level}", { name: nameOf(p), level: bot.level })} className="inline-flex h-7 w-5 items-center justify-center rounded text-sm font-bold tabular-nums text-white hover:text-primary">{bot.level}</button>
                      </span>
                    ) : (
                      <input type="checkbox" aria-label={t("{name} é bot", { name: nameOf(p) })} checked={false} onChange={() => onBot(p.id)} className="h-4 w-4 cursor-pointer accent-[var(--primary)]" />
                    ))}
                  </td>
                  {columns.map(d => (
                    <td key={d} className="px-2 py-1.5 text-center">
                      {local ? (
                        <input
                          type="radio"
                          name={`device-${d}`}
                          aria-label={t("{device} para {name}", { device: inputDeviceText(d), name: nameOf(p) })}
                          checked={p.inputs.includes(d)}
                          disabled={!!bot}
                          onChange={() => onAssign(d, p.id)}
                          className="h-4 w-4 cursor-pointer accent-[var(--primary)] disabled:cursor-default disabled:opacity-30"
                        />
                      ) : (
                        // online players: only which kind of input they use, not changeable from here
                        <span className={cn("inline-block h-3 w-3 rounded-full border", p.inputLabel === inputDeviceLabel(d) ? "border-white/50 bg-white/40" : "border-white/10")} />
                      )}
                    </td>
                  ))}
                  <td className="px-2 py-1.5 text-center">
                    <input
                      type="checkbox"
                      aria-label={`${nameOf(p)} pode editar`}
                      checked={canEditPatio(lobby, p.id)}
                      disabled={!iOwn || owner || p.kind === "bot" || !!bot}
                      onChange={e => onEditor(p.id, e.target.checked)}
                      title={iOwn ? undefined : t("Só o dono do lobby muda quem edita")}
                      className={cn("h-4 w-4 cursor-pointer accent-[var(--primary)] disabled:cursor-default", bot && "opacity-30")}
                    />
                  </td>
                  <td className="px-3 py-1.5 text-center">
                    {iOwn && !owner && !isProtectedPlayer(lobby, p) && (
                      <button type="button" aria-label={t("Remover {name}", { name: nameOf(p) })} onClick={() => onRemove(p.id)} className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/15 text-[#b9c7b9] hover:border-red-400 hover:text-red-300"><X className="h-3.5 w-3.5" /></button>
                    )}
                  </td>
                </tr>
              )
            })}
            <AddRow span={columns.length + 4} label={t("Add local player")} onClick={onAdd} disabled={full} />
            <AddRow span={columns.length + 4} label={t("Add bot")} onClick={onAddBot} disabled={full}
              extra={onBotEditor && <button type="button" onClick={onBotEditor} className="h-7 rounded-md border border-white/15 px-2 text-[11px] text-[#b9c7b9] hover:border-primary hover:text-white">{t("Editar bots")}</button>} />
            <AddRow span={columns.length + 4} label={t("Invite from my friends")} onClick={() => onTab("amigos")} />
            <AddRow span={columns.length + 4} label={t("Copy invite link")} onClick={() => void copyLink()} />
            {/* online: the owner lists the lobby for everyone or keeps it for invites only */}
            {seats && (
              <tr className="border-t border-white/5" title={iOwn ? t("Público: aparece para todos. Privado: só por convite.") : t("Só o dono do lobby abre ou fecha")}>
                <td className="px-3 py-1.5">
                  <span className="flex h-10 w-10 items-center justify-center">
                    <input id="patio-lobby-public" type="checkbox" checked={lobby.visibility !== "private"} disabled={!iOwn} onChange={e => onPublic(e.target.checked)} className="h-4 w-4 cursor-pointer accent-[var(--primary)] disabled:cursor-default disabled:opacity-50" />
                  </span>
                </td>
                <td colSpan={columns.length + 4} className="px-2 py-1.5">
                  <label htmlFor="patio-lobby-public" className={cn("text-[#b9c7b9]", iOwn ? "cursor-pointer hover:text-white" : "opacity-50")}>{t("Público")}</label>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      )}
      {tab === "lobby" && (note || full) && (
        <p className="shrink-0 border-t border-white/10 px-4 py-2 text-[10px] leading-relaxed text-[#93a79a]">
          {note ?? t("Até {max} players locais neste computador.", { max: LOCAL_MAX })}
        </p>
      )}
    </FloatingPanel>
  )
}

// what each bot mode is called (the icon's hint)
const BOT_LABEL: Record<BotMode, string> = { follow: msg("Seguir"), musical: msg("Musical"), damage: msg("Danoso") }

// the bot's mode, in the place of its checkbox: little legs (follow), a note (musical), a pistol (damage)
function BotIcon({ mode }: { mode: BotMode }) {
  if (mode === "musical") return <Music className="h-4 w-4" />
  if (mode === "damage") return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>
      <path d="M2 6.5h17.5a1.5 1.5 0 0 1 1.5 1.5v2.5a1 1 0 0 1-1 1h-6.2l-.5 1.6a2 2 0 0 1-1.9 1.4H10l-1.3 5.2a1.5 1.5 0 0 1-1.45 1.1H4.6a1.2 1.2 0 0 1-1.16-1.5L5.2 11.5H3a1 1 0 0 1-1-1v-4Zm9 5-.45 1.5h.85a.5.5 0 0 0 .48-.36l.34-1.14H11Z" />
    </svg>
  )
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8.5 2.5v6l-2 6.5M6.5 15 3 18.5M6.5 15l.3 4.5M6.5 15l4 2.5" />
      <path d="M15 2.5l1 6 3.5 4.5M19.5 13l-3.2 2.4M19.5 13l1 4M19.5 13l3 .8" />
    </svg>
  )
}

// a way to bring someone in, as a row under the players: the dashed "+" where their avatar would be
function AddRow({ span, label, onClick, disabled, extra }: { span: number; label: string; onClick: () => void; disabled?: boolean; extra?: ReactNode }) {
  return (
    <tr className="border-t border-white/5">
      <td className="px-3 py-1.5">
        <button type="button" onClick={onClick} disabled={disabled} aria-label={label} className="relative flex h-10 w-10 items-center justify-center rounded-full border-2 border-dashed border-white/25 text-[#93a79a] hover:border-primary hover:text-white disabled:opacity-40">
          <Plus className="h-5 w-5" />
        </button>
      </td>
      <td colSpan={span} className="px-2 py-1.5">
        <span className="flex items-center gap-3">
          <button type="button" onClick={onClick} disabled={disabled} className="text-[#b9c7b9] hover:text-white disabled:opacity-40">{label}</button>
          {extra}
        </span>
      </td>
    </tr>
  )
}

function ModeSwitch({ mode, active, onPick }: { mode: LobbyMode; active: boolean; onPick: (mode: LobbyMode) => void }) {
  const t = useT()
  return (
    <div
      role="radiogroup"
      aria-label={t("Lobby")}
      className={cn(
        "group inline-flex h-8 shrink-0 items-center rounded-md border p-0.5 transition-colors hover:border-primary",
        active ? "border-primary" : "border-white/15",
      )}
    >
      {(["local", "online"] as const).map(m => {
        const selected = mode === m
        return (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onPick(m)}
            className={cn(
              "h-full rounded-[4px] px-3 capitalize transition-colors",
              selected
                ? active
                  ? "bg-primary font-bold text-[#05060c]"
                  : "bg-primary/20 font-bold text-[#b9c7b9] group-hover:text-white"
                : active
                  ? "text-[#b9c7b9] hover:text-white"
                  : "text-[#b9c7b9] group-hover:text-white",
            )}
          >
            {m === "local" ? t("Local") : t("Online")}
          </button>
        )
      })}
    </div>
  )
}
