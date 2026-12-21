"use client"

// The contents of Invite a friend (opened from the bot's panel in the match): the friends list with Invite, the lobby
// link with Copy, and the row of apps to share it. Opening it opens a private 1v1 lobby with this city's kit (or reuses
// the open lobby this account already occupies): components/match/match-invite.tsx. Docs: docs/mechanics/online/lobby-kits-and-invites.md.
import { useEffect, useState } from "react"
import { Check, Copy } from "lucide-react"
import { FriendsPane } from "@/components/online/online-hub"
import { sendInvite } from "@/lib/online/invites"
import { LOBBY_INVITE_TEXT, SHARE_APPS, lobbyInviteLink, shareAppTarget, type ShareApp } from "@/lib/online/share-links"
import type { OnlineFriend } from "@/lib/online/types"
import { cn } from "@/lib/utils"
import { ShareAppIcon } from "./share-app-icons"
import type { MatchInvite } from "./match-invite"
import { msg, useT } from "@/lib/i18n"

export function InviteFriendPanel({ invite }: { invite: MatchInvite }) {
  const t = useT()
  const { lobby, openLobby, copyLink, copied, error } = invite
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => { void openLobby().catch(() => {}) }, [openLobby])

  const link = lobby && typeof window !== "undefined" ? lobbyInviteLink(lobby.code, window.location.origin) : ""

  const inviteFriend = async (friend: OnlineFriend) => {
    const room = await openLobby()
    await sendInvite(friend.profile.id, { kind: "room", code: room.code })
    return t("Convite enviado para {name}.", { name: friend.profile.display_name })
  }

  const copy = () => copyLink()

  const share = async (app: ShareApp, label: string) => {
    if (!link) return
    setNotice(null)
    const target = shareAppTarget(app, link, t(LOBBY_INVITE_TEXT))
    if (!target.copyFirst) { window.open(target.href, "_blank", "noopener,noreferrer"); return }
    // no share page for this app on the web: the phone's share sheet lists it; elsewhere, copy and open its messages
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try { await navigator.share({ text: t(LOBBY_INVITE_TEXT), url: link }); return }
      catch (cause) { if (cause instanceof DOMException && cause.name === "AbortError") return }
    }
    const ok = await copy()
    window.open(target.href, "_blank", "noopener,noreferrer")
    if (ok) setNotice(t("Link copiado: cole no {app}.", { app: label }))
  }

  const ready = Boolean(link)
  return <div className="flex min-h-0 flex-1 flex-col">
    <div className="min-h-0 flex-1 overflow-auto overscroll-contain p-4">
      <FriendsPane friendAction={{ label: msg("Invite"), run: inviteFriend }} />
    </div>
    <div className="shrink-0 space-y-3 border-t border-white/10 p-4">
      <div className={cn("flex items-center gap-2 rounded-md border border-white/15 bg-black/20 py-1 pl-3 pr-1 transition-opacity", !ready && "opacity-40")}>
        <span className="min-w-0 flex-1 truncate font-mono text-xs text-white/70 select-all">{link || "…"}</span>
        <button type="button" disabled={!ready} onClick={() => void copy()} aria-label={t(copied ? "Link copiado" : "Copiar link")} title={t("Copy link")}
          className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:pointer-events-none", copied ? "text-primary" : "text-white/80 hover:text-white")}>
          {copied ? <Check aria-hidden="true" className="size-4" /> : <Copy aria-hidden="true" className="size-4" />}
        </button>
      </div>
      <div className={cn("flex items-center justify-between transition-opacity", !ready && "opacity-40")}>
        {SHARE_APPS.map(app => <button key={app.id} type="button" disabled={!ready} onClick={() => void share(app.id, app.label)} aria-label={app.label} title={app.label}
          className="inline-flex size-10 items-center justify-center rounded-full text-white/75 transition-[color,background-color,transform] hover:scale-110 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary disabled:pointer-events-none">
          <ShareAppIcon app={app.id} className="size-5" />
        </button>)}
      </div>
      {error && <p role="alert" className="text-xs text-rose-200">{error}</p>}
      {notice && <p role="status" className="break-words text-xs text-primary">{notice}</p>}
    </div>
  </div>
}
