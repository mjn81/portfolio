'use server'

import config from '@payload-config'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { getPayload } from 'payload'
import { atLeast, type Role } from '../access'
import { cancelInvite, createInvite } from '../invites'

/*
 * Every action here is callable by anyone who can reach the server, so each one signs the
 * caller in from the cookie and checks the role before doing anything.
 */
async function actor(min: Role) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: await headers() })
  const me = user as ({ id: number; role?: Role; collection: 'users' } & Record<string, unknown>) | null
  if (!me || !atLeast(me, min)) throw new Error('You are not allowed to do that.')
  return { payload, me }
}

type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string }

async function run<T extends object>(work: () => Promise<T>): Promise<Result<T>> {
  try {
    const value = await work()
    revalidatePath('/admin', 'layout')
    return { ok: true, ...value }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Something went wrong.' }
  }
}

/* Drafts */

export async function publishPost(id: number) {
  return run(async () => {
    const { payload, me } = await actor('editor')
    const post = await payload.update({ collection: 'posts', id, data: { _status: 'published' }, user: me, overrideAccess: false, draft: false })
    const item = typeof post.source?.item === 'object' ? post.source?.item?.id : post.source?.item
    if (item) await payload.update({ collection: 'autopost-items', id: item, data: { status: 'published' }, overrideAccess: true })
    return {}
  })
}

/** Autopilot drafts only: the item is remembered as rejected (so it isn't written again) and the draft goes. */
export async function rejectDraft(id: number) {
  return run(async () => {
    const { payload, me } = await actor('editor')
    const post = await payload.findByID({ collection: 'posts', id, draft: true, depth: 0, user: me, overrideAccess: false })
    const item = post.source?.item as number | null | undefined
    if (!item) throw new Error('Only autopilot drafts can be rejected here.')
    const main = await payload.findByID({ collection: 'posts', id, depth: 0, user: me, overrideAccess: false })
    if (main._status === 'published') throw new Error('This post is already live.')
    await payload.delete({ collection: 'posts', id, user: me, overrideAccess: false })
    await payload.update({ collection: 'autopost-items', id: item, data: { status: 'rejected', post: null }, overrideAccess: true })
    return {}
  })
}

/* Inbox */

export async function setMessageStatus(id: number, status: 'new' | 'read' | 'replied' | 'spam') {
  return run(async () => {
    const { payload, me } = await actor('admin')
    if (!['new', 'read', 'replied', 'spam'].includes(status)) throw new Error('Unknown status.')
    await payload.update({ collection: 'messages', id, data: { status }, user: me, overrideAccess: false })
    return {}
  })
}

/* People */

const INVITABLE: Role[] = ['writer', 'editor', 'admin']

/** The signed-in admin, after checking they may manage this account and hand out this role. */
async function manager(target?: number, role?: Role) {
  const { payload, me } = await actor('admin')
  if (role && !INVITABLE.includes(role)) throw new Error('Unknown role.')
  if (role === 'admin' && me.role !== 'owner') throw new Error('Only the owner can make admins.')
  if (target !== undefined) {
    const user = await payload.findByID({ collection: 'users', id: target, overrideAccess: true })
    if (user.role === 'owner') throw new Error('The owner account cannot be changed.')
    if (user.role === 'admin' && me.role !== 'owner') throw new Error('Only the owner can change admins.')
    return { payload, me, user }
  }
  return { payload, me, user: undefined }
}

export async function invitePerson(email: string, role: Role) {
  return run(async () => {
    const clean = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) throw new Error('Enter a valid email address.')
    const { payload, me } = await manager(undefined, role)
    const existing = await payload.find({ collection: 'users', where: { email: { equals: clean } }, limit: 1, overrideAccess: true })
    const found = existing.docs[0]
    if (found) {
      await manager(found.id)
      if (found.role !== role && !found.invite?.acceptedAt && found.invite?.sentAt) {
        await payload.update({ collection: 'users', id: found.id, data: { role }, overrideAccess: true })
      }
    }
    const { url } = await createInvite(payload, { email: clean, role, invitedBy: me.id })
    return { url, email: clean }
  })
}

export async function resendInvite(id: number) {
  return run(async () => {
    const { payload, me, user } = await manager(id)
    const { url } = await createInvite(payload, { email: user!.email, role: user!.role, invitedBy: me.id })
    return { url, email: user!.email }
  })
}

export async function cancelPending(id: number) {
  return run(async () => {
    const { payload } = await manager(id)
    await cancelInvite(payload, id)
    return {}
  })
}

export async function changeRole(id: number, role: Role) {
  return run(async () => {
    const { payload, me } = await manager(id, role)
    await payload.update({ collection: 'users', id, data: { role }, user: me, overrideAccess: false })
    return {}
  })
}
