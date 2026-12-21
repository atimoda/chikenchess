// Friend invites: call an accepted friend into your lobby, the Pátio's live room or a 1v1 chess lobby.
// The server keeps one invite per friend (shown for 10 minutes; supabase/migrations/202611180004_friend_invites.sql and
// 202612210001_invite_email.sql, which e-mails it when its notice is ignored); the friend's page hears it through the social updates it already watches and shows a notice with a link to enter.
import { getOnlineClient, onlineRpc } from './client'
import { t } from '@/lib/i18n'

export type InviteKind = 'patio' | 'room'
export interface OnlineInvite {
  sender_id: string
  name: string
  kind: InviteKind
  // the Pátio (null: the default one) and the live room of the game server, or the chess lobby's code
  patio_id: string | null
  patio_name: string | null
  room: string | null
  created_at: string
}

export const INVITE_TTL_MS = 10 * 60_000
// a notice for an invite stays longer than the other ones, so it is not missed
export const INVITE_NOTICE_MS = 20_000
const SEEN_MAX = 50
const ROOM = /^[A-Za-z0-9_-]{1,64}$/

export const inviteKey = (invite: Pick<OnlineInvite, 'sender_id' | 'created_at'>) => `${invite.sender_id}:${invite.created_at}`

/** Where the invite leads: the Pátio (and its room, online) or the chess lobby. */
export function inviteHref(invite: Pick<OnlineInvite, 'kind' | 'patio_id' | 'room'>, origin = ''): string {
  if (invite.kind === 'room') return `${origin}/?room=${encodeURIComponent(invite.room ?? '')}`
  return patioInviteLink(invite.patio_id, invite.room, origin)
}

/** The link to a Pátio (null: the default one) and, when there is one, its live room. */
export function patioInviteLink(patioId: string | null, roomId: string | null, origin = ''): string {
  const query = new URLSearchParams()
  if (patioId) query.set('lobby', patioId)
  if (roomId && ROOM.test(roomId)) query.set('room', roomId)
  const search = query.toString()
  return `${origin}/patio${search ? `?${search}` : ''}`
}

export function inviteMessage(invite: Pick<OnlineInvite, 'name' | 'kind' | 'patio_name'>): string {
  const who = invite.name?.trim() || t('Um amigo')
  if (invite.kind === 'room') return t('{who} chamou você para um lobby 1v1.', { who })
  return invite.patio_name ? t('{who} chamou você para o Pátio “{patio}”.', { who, patio: invite.patio_name }) : t('{who} chamou você para o Pátio.', { who })
}

/** The invites to announce: the ones not seen yet on this browser, from the last 10 minutes. */
export function freshInvites(list: readonly OnlineInvite[], seen: ReadonlySet<string>, now = Date.now()): OnlineInvite[] {
  return list.filter(invite => {
    const at = Date.parse(invite.created_at)
    return !seen.has(inviteKey(invite)) && Number.isFinite(at) && now - at < INVITE_TTL_MS
  })
}

const seenStorageKey = (userId: string) => `chickenchess:online:seen-invites:${userId}`
export function loadSeenInvites(userId: string): Set<string> {
  try {
    const parsed = JSON.parse(localStorage.getItem(seenStorageKey(userId)) || '[]')
    return new Set(Array.isArray(parsed) ? parsed.filter((key): key is string => typeof key === 'string') : [])
  } catch { return new Set() }
}
export function saveSeenInvites(userId: string, seen: ReadonlySet<string>) {
  try { localStorage.setItem(seenStorageKey(userId), JSON.stringify([...seen].slice(-SEEN_MAX))) } catch { /* private mode: announced again on reload */ }
}

const errorCode = (cause: unknown) => (typeof cause === 'object' && cause ? String((cause as { code?: unknown }).code ?? '') : '')
const errorText = (cause: unknown) => (typeof cause === 'object' && cause && 'message' in cause ? String((cause as { message?: unknown }).message ?? '') : '')

/** A server without the invites migration: the function is not there. */
export function inviteMissing(cause: unknown): boolean {
  const code = errorCode(cause)
  return code === 'PGRST202' || code === '42883' || (/online_invite/.test(errorText(cause)) && /not find|does not exist/i.test(errorText(cause)))
}

export function inviteErrorMessage(cause: unknown): string {
  const text = errorText(cause)
  if (inviteMissing(cause)) return t('O convite ainda não chegou a este servidor.')
  if (/FRIEND_NOT_FOUND/.test(text)) return t('Só dá para chamar amigos aceitos.')
  if (/INVITE_TOO_SOON/.test(text)) return t('Convite já enviado. Espere alguns segundos para chamar de novo.')
  if (/UNAUTHORIZED|TRANSFERRED/.test(text)) return t('Entre na sua conta para chamar amigos.')
  return text ? t(text) : t('Não deu para enviar o convite. Tente de novo.')
}

export async function sendInvite(friendId: string, target: { kind: 'patio'; patioId: string | null; roomId: string | null } | { kind: 'room'; code: string }) {
  let sent: { sent_at?: string } | null
  try {
    sent = await onlineRpc<{ sent_at?: string } | null>('online_invite', target.kind === 'room'
      ? { p_action: 'send', p_friend: friendId, p_kind: 'room', p_room: target.code }
      : { p_action: 'send', p_friend: friendId, p_kind: 'patio', p_patio: target.patioId, p_room: target.roomId && ROOM.test(target.roomId) ? target.roomId : null })
  } catch (cause) {
    throw new Error(inviteErrorMessage(cause))
  }
  if (sent?.sent_at) requestInviteEmail(friendId, sent.sent_at)
}

/**
 * Asks the server to e-mail the invite if the friend does not interact with its notice (offline, or the notice closed
 * by itself): supabase/functions/invite-email waits for the notice to end. Best effort: a server without that
 * function, or without an e-mail service configured, sends nothing and the invite still works.
 */
function requestInviteEmail(friendId: string, createdAt: string) {
  const client = getOnlineClient()
  if (!client) return
  void client.functions.invoke('invite-email', { body: { friend: friendId, createdAt } }).catch(() => {})
}

/** The recipient clicked Entrar or closed the invite's notice: it was seen, so no e-mail goes out for it. */
export function markInviteSeen(senderId: string) {
  void onlineRpc('online_invite', { p_action: 'seen', p_friend: senderId }).catch(() => {})
}

export const listInvites = () => onlineRpc<OnlineInvite[] | null>('online_invite', { p_action: 'list' }).then(list => list ?? [])
