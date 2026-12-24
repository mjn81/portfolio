import type { CollectionConfig } from 'payload'
import { adminField, adminOrSelf, isAdmin } from '../access'
import { INVITE_HOURS } from '../invites'

/**
 * CMS accounts. There is no public sign-up: an admin invites someone (email + role) and the
 * person sets their own password through a one-time link. See cms/invites.ts.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: { useAsTitle: 'email', defaultColumns: ['name', 'email', 'role'], group: 'People' },
  auth: {
    tokenExpiration: 60 * 60 * 8,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    cookies: { sameSite: 'Strict', secure: process.env.NODE_ENV === 'production' },
    forgotPassword: { expiration: INVITE_HOURS * 60 * 60 * 1000 },
  },
  hooks: {
    // Setting a password through the invite link marks the invite as accepted.
    afterChange: [
      async ({ doc, previousDoc, req, operation }) => {
        if (operation !== 'update' || !doc.invite?.sentAt || doc.invite?.acceptedAt) return doc
        if (previousDoc?.resetPasswordToken && !doc.resetPasswordToken) {
          await req.payload.update({ collection: 'users', id: doc.id, overrideAccess: true, req, data: { invite: { ...doc.invite, acceptedAt: new Date().toISOString() } } as never })
        }
        return doc
      },
    ],
  },
  access: {
    admin: ({ req }) => !!req.user,
    read: adminOrSelf,
    create: isAdmin,
    update: adminOrSelf,
    delete: isAdmin,
  },
  fields: [
    { name: 'name', type: 'text' },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'writer',
      saveToJWT: true,
      options: [
        { label: 'Owner', value: 'owner' },
        { label: 'Admin', value: 'admin' },
        { label: 'Editor', value: 'editor' },
        { label: 'Writer', value: 'writer' },
      ],
      access: { update: adminField, create: adminField },
    },
    { name: 'avatar', type: 'upload', relationTo: 'media' },
    { name: 'bio', type: 'textarea' },
    {
      name: 'invite',
      type: 'group',
      admin: { readOnly: true, condition: (d) => !!d?.invite?.sentAt },
      access: { read: adminField, update: adminField },
      fields: [
        { name: 'sentAt', type: 'date' },
        { name: 'acceptedAt', type: 'date' },
        { name: 'invitedBy', type: 'relationship', relationTo: 'users' },
      ],
    },
    { name: 'legacyId', type: 'text', index: true, admin: { hidden: true } },
  ],
}
