import type { CollectionConfig } from 'payload'
import { hiddenBelow, isAdmin } from '../access'

/** Contact form messages. Created only by /api/contact (server side, overrideAccess). */
export const Messages: CollectionConfig = {
  slug: 'messages',
  admin: { useAsTitle: 'subject', defaultColumns: ['name', 'email', 'subject', 'status', 'createdAt'], group: 'Inbox', hidden: hiddenBelow('admin') },
  access: { read: isAdmin, create: () => false, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    { name: 'subject', type: 'text' },
    { name: 'topic', type: 'text' },
    { name: 'message', type: 'textarea', required: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      options: ['new', 'read', 'replied', 'spam'].map((v) => ({ label: v[0].toUpperCase() + v.slice(1), value: v })),
      index: true,
    },
    { name: 'ipHash', type: 'text', index: true, admin: { readOnly: true } },
    { name: 'telegramMessageId', type: 'number', admin: { hidden: true } },
    { name: 'legacyId', type: 'text', index: true, admin: { hidden: true } },
  ],
}
