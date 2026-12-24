import type { CollectionConfig } from 'payload'
import { hiddenBelow, isAdmin } from '../access'

/** One item found in a source, as it moves from found to a draft post (or is skipped). */
export const AutopostItems: CollectionConfig = {
  slug: 'autopost-items',
  admin: { useAsTitle: 'title', defaultColumns: ['title', 'status', 'source', 'createdAt'], group: 'Autopilot', hidden: hiddenBelow('admin') },
  access: { read: isAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'title', type: 'text' },
    { name: 'url', type: 'text', required: true, unique: true, index: true },
    { name: 'source', type: 'relationship', relationTo: 'blog-sources' },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'found',
      index: true,
      options: ['found', 'scored', 'writing', 'drafted', 'published', 'rejected', 'skipped', 'failed'].map((v) => ({ label: v, value: v })),
    },
    { name: 'score', type: 'number' },
    { name: 'reason', type: 'textarea' },
    { name: 'post', type: 'relationship', relationTo: 'posts' },
    { name: 'error', type: 'textarea' },
  ],
}
