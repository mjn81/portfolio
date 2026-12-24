import {
  Forbidden,
  type CollectionAfterLoginHook,
  type CollectionBeforeChangeHook,
  type CollectionBeforeDeleteHook,
  type CollectionBeforeOperationHook,
} from 'payload'
import type { Role } from './access'

type Actor = { id: string | number; role?: Role } | null

/**
 * Rules that hold on every path (admin UI, REST, server actions):
 * nobody is given the owner role, nobody but the owner touches the owner account,
 * only the owner makes or changes admins, and strangers can never create an account.
 */
export const guardCreateOrUpdate: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req }) => {
  const actor = req.user as Actor
  const deny = () => {
    throw new Forbidden(req.t)
  }

  if (operation === 'create') {
    if (!actor) {
      // No signed-in user: only server code (invites, bootstrap, scripts) may create accounts.
      // In production that closes Payload's public "create first user" endpoint.
      if (req.payloadAPI !== 'local') {
        if (process.env.NODE_ENV === 'production') deny()
        const { totalDocs } = await req.payload.count({ collection: 'users', req, overrideAccess: true })
        if (totalDocs > 0) deny()
        data.role = 'owner'
      }
      return data
    }
    if (data.role === 'owner' || (data.role === 'admin' && actor.role !== 'owner')) deny()
    return data
  }

  if (!actor) return data
  const self = String(actor.id) === String(originalDoc?.id)
  const was = originalDoc?.role as Role | undefined
  const next = (data.role ?? was) as Role | undefined
  if (was === 'owner' && (!self || next !== 'owner')) deny()
  if (was !== 'owner' && next === 'owner') deny()
  if (actor.role !== 'owner') {
    if (next !== was && (next === 'admin' || was === 'admin')) deny()
    if (was === 'admin' && !self) deny()
  }
  return data
}

export const guardDelete: CollectionBeforeDeleteHook = async ({ id, req }) => {
  const actor = req.user as Actor
  const target = (await req.payload.findByID({ collection: 'users', id, req, overrideAccess: true })) as { role?: Role }
  if (target.role === 'owner' || (target.role === 'admin' && actor && actor.role !== 'owner')) throw new Forbidden(req.t)
}

/**
 * Without email, "forgot password" can't deliver anything, and calling it would only
 * replace someone's still-unused invite link. Invites (disableEmail) are not affected.
 */
export const guardForgotPassword: CollectionBeforeOperationHook = ({ args, operation, req }) => {
  if (operation === 'forgotPassword' && !process.env.SMTP_HOST && !(args as { disableEmail?: boolean }).disableEmail) {
    throw new Forbidden(req.t)
  }
  return args
}

export const acceptInvite: CollectionAfterLoginHook = async ({ req, user }) => {
  const invite = (user as { invite?: { sentAt?: string | null; acceptedAt?: string | null } }).invite
  if (invite?.sentAt && !invite.acceptedAt) {
    await req.payload.update({
      collection: 'users',
      id: user.id,
      req,
      overrideAccess: true,
      data: { invite: { ...invite, acceptedAt: new Date().toISOString() } } as never,
    })
  }
  return user
}
