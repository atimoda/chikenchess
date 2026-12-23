// Invite e-mail (21/12/2026): the sender's page calls this right after an invite goes out. In the background it waits
// for the friend's notice to run its course (INVITE_NOTICE_MS plus a margin); if the friend neither clicked Entrar nor
// closed it (offline, or away from the screen), one e-mail with the invite's link goes to the friend's account e-mail.
// At most one e-mail an hour per sender and recipient (online_claim_invite_email). Docs:
// docs/mechanics/online/lobby-kits-and-invites.md.
import { authenticate, body, failure, HttpError, preflight, respond, uuid } from '../_shared/http.ts'

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void } | undefined

// the notice shows 20 s (lib/online/invites.ts INVITE_NOTICE_MS); then a margin for the 'seen' call to arrive
const WAIT_MS = 25_000

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))

// "Name <address>" or a bare address
function parseSender(from: string) {
  const match = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/)
  return match ? { name: match[1] || 'ChickenChess', email: match[2] } : { name: 'ChickenChess', email: from.trim() }
}

type Mail = { from: string; to: string; subject: string; text: string; html: string }

// Throws when the provider refused the e-mail; the log gets its status only, never the address.
function accepted(name: string, response: Response) {
  if (!response.ok) throw new Error(`${name} answered ${response.status}`)
}

// Brevo (the provider already used for the Auth SMTP) first; Resend as an alternative
async function sendMail(provider: { brevo?: string; resend?: string }, mail: Mail) {
  if (provider.brevo) {
    return accepted('Brevo', await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': provider.brevo, 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ sender: parseSender(mail.from), to: [{ email: mail.to }], subject: mail.subject, textContent: mail.text, htmlContent: mail.html }),
    }))
  }
  return accepted('Resend', await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${provider.resend}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: mail.from, to: [mail.to], subject: mail.subject, text: mail.text, html: mail.html }),
  }))
}

function inviteLink(site: string, invite: { kind: string; patio_id: string | null; room: string | null }) {
  if (invite.kind === 'room') return `${site}/?room=${encodeURIComponent(invite.room ?? '')}`
  const query = new URLSearchParams()
  if (invite.patio_id) query.set('lobby', invite.patio_id)
  if (invite.room) query.set('room', invite.room)
  const search = query.toString()
  return `${site}/patio${search ? `?${search}` : ''}`
}

Deno.serve(async (request: Request) => {
  const early = preflight(request); if (early) return early
  try {
    const { user, admin } = await authenticate(request)
    const input = await body(request, 1024)
    if (!uuid(input.friend) || typeof input.createdAt !== 'string' || Number.isNaN(Date.parse(input.createdAt))) throw new HttpError(400, 'INVALID_REQUEST')
    const provider = { brevo: Deno.env.get('BREVO_API_KEY') || undefined, resend: Deno.env.get('RESEND_API_KEY') || undefined }
    if (!provider.brevo && !provider.resend) return respond(request, { queued: false, reason: 'EMAIL_NOT_CONFIGURED' })
    const from = Deno.env.get('INVITE_EMAIL_FROM') ?? 'ChickenChess <hello@chickenchess.com>'
    const site = (Deno.env.get('SITE_URL') ?? 'https://chickenchess.com').replace(/\/$/, '')
    const friend = input.friend as string
    const createdAt = input.createdAt as string

    const task = (async () => {
      await new Promise(resolve => setTimeout(resolve, WAIT_MS))
      const { data: target } = await admin.auth.admin.getUserById(friend)
      const account = target?.user
      const email = account?.email
      // a visitor account has no e-mail: only the notice reaches it
      if (!account || !email || account.is_anonymous) return
      const { data: claim, error } = await admin.rpc('online_claim_invite_email', { p_sender: user.id, p_recipient: friend, p_created_at: createdAt })
      if (error) { console.error('invite-email: claim failed:', error.code); return }
      if (!claim) return
      const invite = claim as { kind: string; patio_id: string | null; room: string | null; sender_name: string | null }
      const who = invite.sender_name?.trim() || 'Um amigo'
      const link = inviteLink(site, invite)
      const where = invite.kind === 'room' ? 'uma partida 1v1 de ChickenChess' : 'o Pátio do ChickenChess'
      const whereEn = invite.kind === 'room' ? 'a 1v1 ChickenChess match' : 'the ChickenChess Pátio'
      const subject = `${who} chamou você para ${where}`
      // a lobby waiting for its match closes after 7 idle days (online_private.expire_idle_rooms)
      const until = invite.kind === 'room' ? ' O lobby fica aberto por 7 dias.' : ''
      const untilEn = invite.kind === 'room' ? ' The lobby stays open for 7 days.' : ''
      const text = `${who} chamou você para ${where}.${until}\n${link}\n\n${who} invited you to ${whereEn}.${untilEn}`
      const html = `<p>${escapeHtml(who)} chamou você para ${where}.${until}</p>`
        + `<p><a href="${escapeHtml(link)}">Entrar</a></p>`
        + `<p style="color:#666">${escapeHtml(who)} invited you to ${whereEn}.${untilEn}</p>`
      try { await sendMail(provider, { from, to: email, subject, text, html }) }
      catch (cause) {
        console.error('invite-email: not sent:', cause instanceof Error ? cause.message : 'unknown error')
        // nothing went out: give the hour back, so the next invite to this friend can try again
        const { error: releaseError } = await admin.from('online_invites').update({ emailed_at: null }).eq('sender_id', user.id).eq('recipient_id', friend)
        if (releaseError) console.error('invite-email: could not release the claim:', releaseError.code)
      }
    })()
    if (typeof EdgeRuntime !== 'undefined') EdgeRuntime.waitUntil(task)
    else await task
    return respond(request, { queued: true }, 202)
  } catch (error) { return failure(request, error) }
})
