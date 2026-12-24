import type { CollectionConfig } from 'payload'
import { atLeast, isEditor, ownPostsOrEditor, publishedOrStaff, type Role } from '../access'

/**
 * Blog posts. Body is Markdown (the site renders it with marked + highlight.js, and the
 * autopilot writes Markdown), edited in a code field. Writers can save drafts; only
 * editors and up can publish.
 */
export const Posts: CollectionConfig = {
  slug: 'posts',
  admin: { useAsTitle: 'title', defaultColumns: ['title', '_status', 'publishedAt', 'author'], group: 'Content' },
  versions: { drafts: { autosave: { interval: 2000 } }, maxPerDoc: 30 },
  access: {
    read: ({ req }) => (req.user ? ownPostsOrEditor({ req } as never) : publishedOrStaff({ req } as never)),
    create: ({ req }) => !!req.user,
    update: ownPostsOrEditor,
    delete: isEditor,
  },
  hooks: {
    beforeChange: [
      ({ data, req, operation }) => {
        const role = (req.user as { role?: Role } | null)?.role
        // Writers can never publish: their saves stay drafts until an editor publishes.
        if (data._status === 'published' && req.user && !atLeast({ role }, 'editor')) data._status = 'draft'
        if (operation === 'create' && req.user && !data.author) data.author = req.user.id
        if (data._status === 'published' && !data.publishedAt) data.publishedAt = new Date().toISOString()
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { position: 'sidebar' } },
    { name: 'excerpt', type: 'textarea' },
    { name: 'content', type: 'code', admin: { language: 'markdown' } },
    { name: 'cover', type: 'upload', relationTo: 'media' },
    { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true, admin: { position: 'sidebar' } },
    { name: 'author', type: 'relationship', relationTo: 'users', admin: { position: 'sidebar' } },
    { name: 'publishedAt', type: 'date', index: true, admin: { position: 'sidebar' } },
    { name: 'readTime', type: 'text', admin: { position: 'sidebar' } },
    {
      name: 'source',
      type: 'group',
      admin: { description: 'Filled in by the blog autopilot.' },
      fields: [
        { name: 'url', type: 'text' },
        { name: 'name', type: 'text' },
        { name: 'item', type: 'relationship', relationTo: 'autopost-items' },
      ],
    },
    { name: 'canonicalUrl', type: 'text' },
    { name: 'keywords', type: 'text' },
    { name: 'legacyId', type: 'text', index: true, admin: { hidden: true } },
  ],
}
