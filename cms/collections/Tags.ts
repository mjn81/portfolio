import type { CollectionConfig } from 'payload'
import { isEditor, isStaff } from '../access'

export const Tags: CollectionConfig = {
  slug: 'tags',
  admin: { useAsTitle: 'name', group: 'Content' },
  access: { read: () => true, create: isStaff, update: isEditor, delete: isEditor },
  fields: [
    { name: 'name', type: 'text', required: true, unique: true },
    { name: 'slug', type: 'text', unique: true, index: true },
    { name: 'legacyId', type: 'text', index: true, admin: { hidden: true } },
  ],
}
