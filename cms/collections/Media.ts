import type { CollectionConfig } from 'payload'
import { isStaff } from '../access'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Content' },
  access: { read: () => true, create: isStaff, update: isStaff, delete: isStaff },
  upload: {
    staticDir: process.env.MEDIA_DIR || 'media',
    // Originals are kept untouched (the site serves them unoptimized for sharpness); sizes are for lists.
    imageSizes: [
      { name: 'thumb', width: 480 },
      { name: 'card', width: 1200 },
    ],
    adminThumbnail: 'thumb',
    mimeTypes: ['image/*', 'application/pdf'],
  },
  fields: [
    { name: 'alt', type: 'text' },
    { name: 'legacyUrl', type: 'text', index: true, admin: { hidden: true } },
  ],
}
