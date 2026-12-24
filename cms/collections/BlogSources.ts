import type { CollectionConfig } from 'payload'
import { hiddenBelow, isAdmin } from '../access'

/** Feeds and sites the blog autopilot reads. */
export const BlogSources: CollectionConfig = {
  slug: 'blog-sources',
  admin: { useAsTitle: 'name', defaultColumns: ['name', 'kind', 'enabled'], group: 'Autopilot', hidden: hiddenBelow('admin') },
  access: { read: isAdmin, create: isAdmin, update: isAdmin, delete: isAdmin },
  fields: [
    { name: 'name', type: 'text', required: true },
    { name: 'enabled', type: 'checkbox', defaultValue: true },
    { name: 'kind', type: 'select', defaultValue: 'rss', options: [{ label: 'RSS or Atom feed', value: 'rss' }, { label: 'Web page of links', value: 'page' }] },
    { name: 'url', type: 'text', required: true },
    { name: 'linkPattern', type: 'text', admin: { description: 'For web pages: only follow links matching this regular expression.' } },
    { name: 'excludePattern', type: 'text' },
    { name: 'topics', type: 'text', hasMany: true, admin: { description: 'Only take items about these topics.' } },
    { name: 'maxPerRun', type: 'number', defaultValue: 2 },
    { name: 'lastCheckedAt', type: 'date', admin: { readOnly: true } },
  ],
}
