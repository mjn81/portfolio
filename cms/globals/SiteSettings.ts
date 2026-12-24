import type { GlobalConfig } from 'payload'
import { isAdmin } from '../access'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  admin: { group: 'Settings' },
  access: { read: () => true, update: isAdmin },
  fields: [
    { name: 'resume', type: 'upload', relationTo: 'media', admin: { description: 'The CV PDF linked from the site.' } },
  ],
}
