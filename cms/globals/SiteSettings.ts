import type { GlobalConfig } from 'payload'
import { hiddenBelow, isAdmin } from '../access'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  admin: { group: 'Settings', hidden: hiddenBelow('admin') },
  access: { read: () => true, update: isAdmin },
  fields: [
    { name: 'resume', type: 'upload', relationTo: 'media', admin: { description: 'The CV PDF linked from the site.' } },
  ],
}
