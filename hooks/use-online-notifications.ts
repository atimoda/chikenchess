'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { bindLobbyAudioUnlock, playLobbyJoinSound } from '@/components/online/lobby-audio'
import { getOnlineClient, onlineErrorMessage, onlineRpc } from '@/lib/online/client'
import { acceptedFriendNames, incomingFriendRequests } from '@/lib/online/lobby-updates'
import type { OnlineFriend } from '@/lib/online/types'
import { INVITE_NOTICE_MS, freshInvites, inviteHref, inviteKey, inviteMessage, inviteMissing, listInvites, loadSeenInvites, markInviteSeen, saveSeenInvites } from '@/lib/online/invites'
import { t } from '@/lib/i18n'

type NoticeAction = { label: string } & ({ href: string } | { run: () => Promise<void> })
export type OnlineNotice = { id: number; message: string; action?: NoticeAction; pending?: boolean; error?: string; onInteract?: () => void }
/** `onInteract`: the person clicked the notice's action or closed it (not when it closes by itself). */
export type NotifyOptions = { action?: OnlineNotice['action']; ms?: number; onInteract?: () => void }
// a server without the invites migration is not asked again on this page
let invitesMissing = false

let notificationChannelSequence = 0

export function useOnlineNotifications(userId: string | null) {
  const [notices, setNotices] = useState<OnlineNotice[]>([])
  const sequence = useRef(0)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())
  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
    setNotices((current) => current.filter((notice) => notice.id !== id))
  }, [])
  const notify = useCallback((message: string, options?: NotifyOptions) => {
    const id = ++sequence.current
    setNotices((current) => [...current, { id, message, action: options?.action, onInteract: options?.onInteract }].slice(-3))
    timers.current.set(id, setTimeout(() => dismiss(id), options?.ms ?? 6000))
    return id
  }, [dismiss])
  const runAction = useCallback(async ({ id, action, pending }: OnlineNotice) => {
    if (!action || 'href' in action || pending) return
    setNotices(current => current.map(notice => notice.id === id ? { ...notice, pending: true, error: undefined } : notice))
    try {
      await action.run()
      dismiss(id)
    } catch (cause) {
      setNotices(current => current.map(notice => notice.id === id ? { ...notice, pending: false, error: onlineErrorMessage(cause) } : notice))
    }
  }, [dismiss])

  useEffect(() => {
    bindLobbyAudioUnlock()
  }, [])

  useEffect(() => {
    setNotices([])
    const pendingTimers = timers.current
    for (const timer of pendingTimers.values()) clearTimeout(timer)
    pendingTimers.clear()
    return () => { for (const timer of pendingTimers.values()) clearTimeout(timer); pendingTimers.clear() }
  }, [userId])

  useEffect(() => {
    const online = getOnlineClient()
    if (!userId || !online) return
    let active = true
    let revision = 0
    let isSubscribed = false
    let previous: OnlineFriend[] | null = null
    const friendNotices = new Map<string, number>()
    const refresh = async () => {
      const request = ++revision
      const { data } = await online.auth.getSession()
      if (!active || data.session?.user.id !== userId) return
      const next = await onlineRpc<OnlineFriend[] | null>('online_friends', { p_action: 'list' }) || []
      if (!active || request !== revision) return
      for (const [friendId, noticeId] of friendNotices) {
        if (next.some(friend => friend.id === friendId && friend.status === 'pending' && friend.sender_id !== userId)) continue
        dismiss(noticeId)
        friendNotices.delete(friendId)
      }
      const accepted = acceptedFriendNames(previous, next, userId)
      const incoming = incomingFriendRequests(previous, next, userId)
      if (accepted.length || incoming.length) playLobbyJoinSound()
      for (const name of accepted) notify(t('{name} aceitou seu pedido de amizade.', { name }))
      for (const friend of incoming.slice(0, 3)) {
        const id = notify(t('{name} enviou um pedido de amizade.', { name: friend.profile.display_name }), {
          ms: 20_000,
          action: {
            label: t('Accept'),
            run: async () => {
              const { data } = await online.auth.getSession()
              if (!active || data.session?.user.id !== userId) return
              await onlineRpc('online_friends', { p_action: 'accept', p_friend_id: friend.id })
              void refresh().catch(() => {})
            },
          },
        })
        friendNotices.set(friend.id, id)
      }
      previous = next
    }
    // invites from friends: each one announced once on this browser, with a link to their lobby
    const seen = loadSeenInvites(userId)
    const refreshInvites = async () => {
      if (invitesMissing) return
      const { data } = await online.auth.getSession()
      if (!active || data.session?.user.id !== userId) return
      let list
      try { list = await listInvites() } catch (cause) { if (inviteMissing(cause)) invitesMissing = true; return }
      if (!active) return
      const fresh = freshInvites(list, seen)
      if (!fresh.length) return
      for (const invite of fresh) seen.add(inviteKey(invite))
      saveSeenInvites(userId, seen)
      playLobbyJoinSound()
      for (const invite of fresh.slice(0, 3)) notify(inviteMessage(invite), { action: { label: 'Entrar', href: inviteHref(invite, window.location.origin) }, ms: INVITE_NOTICE_MS, onInteract: () => markInviteSeen(invite.sender_id) })
    }
    // Re-read after subscribing to catch changes during the first fetch or a reconnect.
    const update = () => { void refresh().catch(() => {}); void refreshInvites().catch(() => {}) }
    update()
    const channel = online.channel(`social-notices:${userId}:${++notificationChannelSequence}`, { config: { postgres_changes_options: { wait: true } } })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'online_social_updates', filter: `user_id=eq.${userId}` }, update)
      .subscribe((status) => {
        if (!active) return
        if (status === 'SUBSCRIBED') {
          isSubscribed = true
          update()
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
          isSubscribed = false
        }
      })
    const onVisible = () => { if (document.visibilityState === 'visible' && !isSubscribed) update() }
    window.addEventListener('online', update)
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      active = false
      revision += 1
      window.removeEventListener('online', update)
      document.removeEventListener('visibilitychange', onVisible)
      void online.removeChannel(channel)
    }
  }, [userId, notify, dismiss])
  return { notices, notify, dismiss, runAction }
}
