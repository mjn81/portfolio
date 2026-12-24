import { randomBytes } from 'crypto'
import type { Payload } from 'payload'
import type { Role } from './access'
import { sendInviteEmail } from './invite-email'

/** Invite links (and first-time set-password links) live this long; also the reset-link lifetime. */
export const INVITE_HOURS = 48

const base = () => (process.env.NEXT_PUBLIC_SERVER_URL || '').replace(/\/$/, '')

/**
 * Creates the account with a random password nobody knows, then a one-time set-password
 * link. Re-inviting an existing, never-accepted account just makes a fresh link.
 * Shared by the admin People page and the Telegram /invite command.
 */
export async function createInvite(
  payload: Payload,
  { email, role, name, invitedBy }: { email: string; role: Role; name?: string; invitedBy?: string | number },
): Promise<{ url: string; userId: string | number; reinvited: boolean }> {
  const clean = email.trim().toLowerCase()
  const found = await payload.find({ collection: 'users', where: { email: { equals: clean } }, limit: 1, overrideAccess: true })
  let user = found.docs[0] as { id: string | number; invite?: { sentAt?: string | null; acceptedAt?: string | null } } | undefined
  // Accounts that were never invited are real accounts too: a link for one would hand it over.
  if (user && (user.invite?.acceptedAt || !user.invite?.sentAt)) throw new Error('This person already has an account.')
  const reinvited = !!user
  const now = new Date().toISOString()
  if (!user) {
    user = (await payload.create({
      collection: 'users',
      overrideAccess: true,
      data: { email: clean, name, role, password: randomBytes(32).toString('base64url'), invite: { sentAt: now, invitedBy } } as never,
    })) as never
  } else {
    await payload.update({ collection: 'users', id: user.id, overrideAccess: true, data: { invite: { sentAt: now, invitedBy } } as never })
  }
  const token = await payload.forgotPassword({ collection: 'users', data: { email: clean }, disableEmail: true, overrideAccess: true } as never)
  const url = `${base()}/admin/reset/${token}`
  await sendInviteEmail(payload, { email: clean, url, role })
  return { url, userId: user!.id, reinvited }
}

/** Cancels an invite that was never accepted by deleting the empty account. */
export async function cancelInvite(payload: Payload, userId: string | number) {
  const u = (await payload.findByID({ collection: 'users', id: userId, overrideAccess: true })) as { invite?: { acceptedAt?: string | null; sentAt?: string | null } }
  if (!u?.invite?.sentAt || u.invite.acceptedAt) throw new Error('Only pending invites can be cancelled.')
  await payload.delete({ collection: 'users', id: userId, overrideAccess: true })
}
