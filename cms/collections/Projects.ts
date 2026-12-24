import type { CollectionConfig } from 'payload'
import { hiddenBelow, isEditor, publishedOrStaff } from '../access'
import { fillProjectSeo } from '../seo-fill'

export const Projects: CollectionConfig = {
  slug: 'projects',
  admin: { useAsTitle: 'title', defaultColumns: ['title', '_status', 'featured', 'sortOrder'], group: 'Content', hidden: hiddenBelow('editor') },
  versions: { drafts: true },
  access: { read: publishedOrStaff, create: isEditor, update: isEditor, delete: isEditor },
  // Empty SEO fields are filled from the project on publishing.
  hooks: { beforeChange: [({ data }) => (data._status === 'published' ? fillProjectSeo(data) : data)] },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'slug', type: 'text', required: true, unique: true, index: true, admin: { position: 'sidebar' } },
    { name: 'description', type: 'textarea' },
    { name: 'image', type: 'upload', relationTo: 'media' },
    { name: 'tags', type: 'text', hasMany: true },
    { name: 'demoLink', type: 'text' },
    { name: 'githubLink', type: 'text' },
    { name: 'featured', type: 'checkbox', defaultValue: false, admin: { position: 'sidebar' } },
    { name: 'sortOrder', type: 'number', admin: { position: 'sidebar' } },
    { name: 'legacyId', type: 'text', index: true, admin: { hidden: true } },
  ],
}
