import type { Payload } from 'payload'
import type { Role } from './access'

/**
 * The one place an invite would be emailed. Does nothing until SMTP is configured
 * (SMTP_HOST set, with an email adapter in payload.config.ts); the link is shown to the
 * inviter either way. Returns whether an email went out.
 */
export async function sendInviteEmail(payload: Payload, { email, url, role }: { email: string; url: string; role: Role }) {
  if (!process.env.SMTP_HOST) return false
  try {
    await payload.sendEmail({
      to: email,
      subject: 'Your invite to MJN Studio',
      text: `You are invited to MJN Studio as ${role}. Set your password (the link works once, for 48 hours): ${url}`,
    })
    return true
  } catch (err) {
    payload.logger.error({ err }, 'Could not email the invite')
    return false
  }
}
