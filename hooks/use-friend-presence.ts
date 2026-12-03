'use client'

import { useEffect, useSyncExternalStore } from 'react'
import { PRESENCE_BEAT_MS, PRESENCE_FRESH_MS, beatPresence, clearPresence, getFriendPresence, subscribeFriendPresence, type FriendPresence } from '@/lib/online/presence'

/** While the page is visible, this account is stamped as online once a minute (and on coming back to the tab). */
export function usePresenceBeat(userId: string | null) {
  useEffect(() => {
    if (!userId) return
    const beat = () => { if (document.visibilityState === 'visible') void beatPresence(userId, PRESENCE_FRESH_MS) }
    beat()
    const timer = window.setInterval(beat, PRESENCE_BEAT_MS)
    document.addEventListener('visibilitychange', beat)
    window.addEventListener('online', beat)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', beat)
      window.removeEventListener('online', beat)
      clearPresence()
    }
  }, [userId])
}

/** The accepted friends online now (null: not known). Mounting asks again unless the answer is fresh. */
export function useFriendPresence(userId: string | null | undefined): FriendPresence {
  useEffect(() => { if (userId) void beatPresence(userId, PRESENCE_FRESH_MS) }, [userId])
  return useSyncExternalStore(subscribeFriendPresence, getFriendPresence, () => null)
}
