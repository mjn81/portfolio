import { readFile, writeFile } from 'fs/promises'
import path from 'path'
import type { CollectionBeforeOperationHook, CollectionConfig } from 'payload'
import sharp from 'sharp'
import { isStaff } from '../access'

const staticDir = process.env.MEDIA_DIR || 'media'

/**
 * Payload treats every WebP as possibly animated and re-encodes it at a lower quality, which
 * softens screenshots and covers. Keep the uploaded bytes of a still WebP (unless it was cropped
 * in the admin) before Payload processes them; they are written back once it has saved its copy.
 */
const keepOriginalWebp: CollectionBeforeOperationHook = async ({ args, operation, req }) => {
  delete req.context.originalWebp
  const file = req.file
  if ((operation !== 'create' && operation !== 'update') || file?.mimetype !== 'image/webp') return args
  if ((req.query?.uploadEdits as { crop?: unknown } | undefined)?.crop) return args
  const bytes = file.tempFilePath ? await readFile(file.tempFilePath) : file.data
  if (((await sharp(bytes).metadata()).pages ?? 1) === 1) req.context.originalWebp = bytes
  return args
}

export const Media: CollectionConfig = {
  slug: 'media',
  admin: { group: 'Content' },
  access: { read: () => true, create: isStaff, update: isStaff, delete: isStaff },
  hooks: {
    beforeOperation: [keepOriginalWebp],
    beforeChange: [
      ({ data, req }) => {
        const bytes = req.context.originalWebp as Buffer | undefined
        if (bytes) data.filesize = bytes.length
        return data
      },
    ],
    afterChange: [
      async ({ doc, req }) => {
        const bytes = req.context.originalWebp as Buffer | undefined
        if (bytes && doc.filename) await writeFile(path.resolve(staticDir, doc.filename), bytes)
        return doc
      },
    ],
  },
  upload: {
    staticDir,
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
