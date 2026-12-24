import type { CollectionConfig, Where } from 'payload'
import { fillPostSeo } from '../seo-fill'
import { atLeast, editorField, isEditor, ownPostsOrEditor, publishedOrStaff, userOf, type Role } from '../access'

const slugFrom = (title: string) =>
  title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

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
    create: ({ req, data }) => !!req.user && (atLeast(userOf(req), 'editor') || data?._status !== 'published'),
    // Writers change only their own drafts: no publishing, and no touching what is already live.
    update: ({ req, data }) => {
      const user = userOf(req)
      if (atLeast(user, 'editor')) return true
      if (!user?.id || data?._status === 'published') return false
      return { and: [{ author: { equals: user.id } }, { _status: { not_equals: 'published' } }] } as Where
    },
    delete: isEditor,
    readVersions: ({ req }) => {
      const user = userOf(req)
      if (atLeast(user, 'editor')) return true
      return user?.id ? { 'version.author': { equals: user.id } } : false
    },
  },
  hooks: {
    beforeChange: [
      ({ data, req, operation }) => {
        const role = (req.user as { role?: Role } | null)?.role
        // Writers can never publish: their saves stay drafts until an editor publishes.
        if (data._status === 'published' && req.user && !atLeast({ role }, 'editor')) data._status = 'draft'
        // A writer's post is always their own; editors and up may set another author.
        if (operation === 'create' && req.user && (!data.author || !atLeast({ role }, 'editor'))) data.author = req.user.id
        if (data._status === 'published' && !data.publishedAt) data.publishedAt = new Date().toISOString()
        return data
      },
      // Empty SEO fields are filled from the post itself (title, excerpt, cover, tags, slug), on
      // publishing only: while a draft autosaves, the title is still half typed.
      async ({ data, req }) => {
        if (data._status !== 'published') return data
        const ids = ((data.tags ?? []) as unknown[]).map((t) => (t && typeof t === 'object' ? (t as { id: number }).id : t)).filter(Boolean) as number[]
        const tags = ids.length
          ? (await req.payload.find({ collection: 'tags', where: { id: { in: ids } }, limit: 10, depth: 0, overrideAccess: true, req })).docs.map((t) => t.name)
          : []
        return fillPostSeo(data, tags)
      },
    ],
  },
  fields: [
    // The writing tab, then the sidebar fields. The SEO plugin adds its tab to these tabs, and
    // only fields outside them can sit in the sidebar. (Unnamed tabs don't change the database.)
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            { name: 'cover', type: 'upload', relationTo: 'media', admin: { className: 'mjn-cover' } },
            { name: 'title', type: 'text', required: true, admin: { className: 'mjn-title' } },
            {
              name: 'content',
              type: 'code',
              admin: { language: 'markdown', components: { Field: '@/cms/admin/editor/MarkdownField#MarkdownField' } },
            },
            { name: 'excerpt', type: 'textarea' },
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
          ],
        },
      ],
    },
    {
      name: 'slug',
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { position: 'sidebar', description: 'Made from the title on publishing if left empty.' },
      hooks: {
        // Only on publishing: while a draft is autosaving, the title is still half typed.
        beforeValidate: [({ value, data }) => value || (data?._status === 'published' && data.title ? slugFrom(data.title) : value)],
      },
    },
    { name: 'author', type: 'relationship', relationTo: 'users', admin: { position: 'sidebar' }, access: { create: editorField, update: editorField } },
    { name: 'publishedAt', type: 'date', index: true, admin: { position: 'sidebar' } },
    { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true, admin: { position: 'sidebar' } },
    { name: 'seoChecks', type: 'ui', admin: { position: 'sidebar', components: { Field: '@/cms/admin/editor/SeoChecks#SeoChecks' } } },
    { name: 'readTime', type: 'text', admin: { position: 'sidebar' } },
    { name: 'legacyId', type: 'text', index: true, admin: { hidden: true } },
  ],
}
