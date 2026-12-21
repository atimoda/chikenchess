"use client"

// Inviting a friend from a match against the bot (the bot's panel: Convidar um amigo / Copiar link). Both open (or
// reuse) a private 1v1 lobby with this city's kit; while the match goes on, a friend entering that lobby shows a
// notice that leads to it. Docs: docs/mechanics/online/lobby-kits-and-invites.md.
import { useCallback, useEffect, useRef, useState } from "react"
import dynamic from "next/dynamic"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useOnline } from "@/components/online/online-provider"
import { playLobbyJoinSound } from "@/components/online/lobby-audio"
import { ONLINE_CONFIGURATION_MESSAGE, getOnlineClient, onlineErrorMessage, onlineRpc } from "@/lib/online/client"
import { INVITE_NOTICE_MS } from "@/lib/online/invites"
import { roomArrivalNames, roomErrorMessage } from "@/lib/online/lobby-updates"
import { lobbyInviteLink } from "@/lib/online/share-links"
import type { OnlineRoom } from "@/lib/online/types"
import { cn } from "@/lib/utils"
import { msg, t as tr, useT } from "@/lib/i18n"

// the panel carries the friends list and the share row: loaded only when opened
const InviteFriendPanel = dynamic(() => import("./invite-friend-panel").then(module => module.InviteFriendPanel), {
  ssr: false,
  loading: () => <p role="status" className="p-3 text-xs text-white/55">Loading…</p>,
})

const RANDOM_KIT = "random"
let lobbyChannelSequence = 0

export interface MatchInvite {
  cityId: string
  lobby: OnlineRoom | null
  /** The open lobby this account occupies, or a new private one with this city's kit (Random when the server lacks it). */
  openLobby: () => Promise<OnlineRoom>
  /** Opens the lobby if needed and copies its link; false when it could not (the reason is in `error`). */
  copyLink: () => Promise<boolean>
  copied: boolean
  error: string | null
  setError: (error: string | null) => void
}

export function useMatchInvite(cityId: string): MatchInvite {
  const { user, notify, configured, ensureGuest, refreshProfile } = useOnline()
  const [lobby, setLobby] = useState<OnlineRoom | null>(null)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const userId = user?.id ?? null
  const lobbyRef = useRef(lobby)
  useEffect(() => { lobbyRef.current = lobby }, [lobby])
  const pending = useRef<Promise<OnlineRoom> | null>(null)
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (copiedTimer.current) clearTimeout(copiedTimer.current) }, [])

  // another account on this browser: the lobby was the previous one's
  useEffect(() => { setLobby(current => current && current.members.some(member => member.user_id === userId) ? current : null) }, [userId])

  const openLobby = useCallback((): Promise<OnlineRoom> => {
    if (lobbyRef.current) return Promise.resolve(lobbyRef.current)
    if (pending.current) return pending.current
    const run = (async () => {
      if (!configured) throw new Error(ONLINE_CONFIGURATION_MESSAGE)
      const me = await ensureGuest()
      await refreshProfile()
      const current = await onlineRpc<OnlineRoom | null>("online_room", { p_action: "get", p_code: null })
      if (current?.status === "open" && current.members.some(member => member.user_id === me.id)) return current
      const create = (kit: string) => onlineRpc<OnlineRoom | null>("online_room", { p_action: "create", p_code: null, p_public: false, p_city_id: kit })
      const created = await create(cityId).catch(cause => {
        if (cityId !== RANDOM_KIT && /INVALID_KIT/.test(String((cause as { message?: unknown })?.message ?? ""))) return create(RANDOM_KIT)
        throw cause
      })
      if (!created) throw new Error(msg("Não deu para abrir o lobby. Tente de novo."))
      return created
    })()
    pending.current = run
    run.then(room => { lobbyRef.current = room; setLobby(room); setError(null) }, cause => setError(roomErrorMessage(cause) || onlineErrorMessage(cause)))
      .finally(() => { pending.current = null })
    return run
  }, [configured, ensureGuest, refreshProfile, cityId])

  const copyLink = useCallback(async () => {
    let link = ""
    try { link = lobbyInviteLink((await openLobby()).code, window.location.origin) } catch { return false }
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      if (copiedTimer.current) clearTimeout(copiedTimer.current)
      copiedTimer.current = setTimeout(() => setCopied(false), 1600)
      return true
    } catch {
      setError(tr("Não deu para copiar. O link é: {link}", { link }))
      return false
    }
  }, [openLobby])

  // while this match goes on, a friend entering the lobby is announced with a way to it
  const lobbyId = lobby?.id ?? null
  const lobbyCode = lobby?.code ?? null
  useEffect(() => {
    const online = getOnlineClient()
    if (!lobbyId || !lobbyCode || !online) return
    let active = true
    // the lobby as it was opened is the baseline: whoever is already in it is not announced
    let known: OnlineRoom | null = lobbyRef.current
    const update = () => {
      void onlineRpc<OnlineRoom | null>("online_room", { p_action: "get", p_code: lobbyCode }).then(next => {
        if (!active) return
        const arrivals = known ? roomArrivalNames(known, next, userId) : []
        if (arrivals.length) playLobbyJoinSound()
        for (const name of arrivals) notify(tr("{name} entrou no seu lobby.", { name }), { action: { label: tr("Ir ao lobby"), href: lobbyInviteLink(lobbyCode, window.location.origin) }, ms: INVITE_NOTICE_MS })
        known = next
        if (!next || next.status !== "open" || !next.members.some(member => member.user_id === userId)) { lobbyRef.current = null; setLobby(null) }
      }).catch(() => {})
    }
    const channel = online.channel(`match-invite-lobby:${lobbyId}:${++lobbyChannelSequence}`, { config: { postgres_changes_options: { wait: true } } })
      .on("postgres_changes", { event: "*", schema: "public", table: "online_rooms", filter: `id=eq.${lobbyId}` }, update)
      .subscribe(status => { if (status === "SUBSCRIBED") update() })
    window.addEventListener("online", update)
    return () => { active = false; window.removeEventListener("online", update); void online.removeChannel(channel) }
  }, [lobbyId, lobbyCode, userId, notify])

  return { cityId, lobby, openLobby, copyLink, copied, error, setError }
}

/** The friends list with Invite, the lobby link and the share row, opened from the bot's panel. */
export function InviteFriendDialog({ open, onOpenChange, invite, embed = false }: { open: boolean; onOpenChange: (open: boolean) => void; invite: MatchInvite; embed?: boolean }) {
  const t = useT()
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent draggable overlayClassName="bg-black/[0.525]" closeLabel={t("Fechar")}
      className={cn("z-[140] flex max-h-[min(640px,calc(100dvh-2rem))] w-[min(380px,calc(100vw-24px))] flex-col gap-0 overflow-hidden border-white/15 bg-[#101713] p-0 text-white", embed && "z-[260]")}>
      <DialogTitle className="px-4 pb-1 pt-4 font-mono text-base">{t("Invite a friend")}</DialogTitle>
      <InviteFriendPanel invite={invite} />
    </DialogContent>
  </Dialog>
}
