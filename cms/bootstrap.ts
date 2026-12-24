import type { Payload } from 'payload'
import { createInvite, INVITE_HOURS } from './invites'

/**
 * Run from onInit. With no accounts yet and OWNER_EMAIL set, creates the owner with a
 * password nobody knows and prints a one-time set-password link (log, and Telegram if
 * configured). Never prints a password. If the owner never used the link and it has
 * expired, a fresh one is made on the next start, so the server can't lock its owner out.
 */
export async function bootstrapOwner(payload: Payload) {
  if (process.env.NEXT_PHASE === 'phase-production-build') return
  const email = process.env.OWNER_EMAIL?.trim().toLowerCase()
  try {
    const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
    if (totalDocs > 0) {
      if (!email || !(await ownerLinkExpired(payload, email))) return
    } else if (!email) {
      payload.logger.warn('There are no accounts yet. Set OWNER_EMAIL and restart to create the owner.')
      return
    }

    const { url } = await createInvite(payload, { email, role: 'owner', name: 'Mohammad Javad Najafi' })
    const note = `Set the owner password (the link works once, for ${INVITE_HOURS} hours): ${url}`
    payload.logger.info(note)
    await tellTelegram(payload, `MJN Studio is ready. ${note}`)
  } catch (err) {
    payload.logger.error({ err }, 'Owner bootstrap failed')
  }
}

async function ownerLinkExpired(payload: Payload, email: string) {
  const { docs } = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1, overrideAccess: true })
  const owner = docs[0] as { role?: string; invite?: { sentAt?: string | null; acceptedAt?: string | null } } | undefined
  const sent = owner?.role === 'owner' && !owner.invite?.acceptedAt ? owner.invite?.sentAt : null
  return !!sent && Date.now() - new Date(sent).getTime() > INVITE_HOURS * 3_600_000
}

async function tellTelegram(payload: Payload, text: string) {
  const { TELEGRAM_BOT_TOKEN: token, TELEGRAM_CHAT_ID: chat } = process.env
  if (!token || !chat) return
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text, link_preview_options: { is_disabled: true } }),
      signal: AbortSignal.timeout(10_000),
    })
    if (!res.ok) payload.logger.warn(`Telegram refused the owner link message (${res.status})`)
  } catch {
    // The error could carry the request URL, which holds the bot token: keep it out of the log.
    payload.logger.warn('Could not reach Telegram with the owner link')
  }
}
