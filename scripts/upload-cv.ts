/**
 * Upload the CV and make it the one the site links to (site-settings.resume).
 *
 *   pnpm payload run scripts/upload-cv.ts [path/to/cv.pdf]
 *
 * The default is the software and AI CV in resumes/2026/ (not in git). Running it again
 * with the same file changes nothing.
 */
import config from '@payload-config'
import { createHash } from 'crypto'
import { existsSync } from 'fs'
import { readFile } from 'fs/promises'
import path from 'path'
import { getPayload } from 'payload'

const DEFAULT_CV = 'D:/Projects/portfolio/resumes/2026/CV_Software_AI_Mohammad_Javad_Najafi.pdf'
const NAME = 'Mohammad-Javad-Najafi-CV.pdf'

// `payload run` passes its own words through; take the .pdf argument if there is one.
const source = path.resolve(process.argv.find((a) => a.toLowerCase().endsWith('.pdf')) || process.env.CV_PATH || DEFAULT_CV)
if (!existsSync(source)) throw new Error(`No CV at ${source}. Pass the PDF's path or set CV_PATH.`)

const payload = await getPayload({ config })
const data = await readFile(source)
// Keyed by content: an unchanged file is a no-op and a new version gets a new URL.
const legacyUrl = `cv:${createHash('sha256').update(data).digest('hex')}`

const { docs } = await payload.find({ collection: 'media', where: { legacyUrl: { equals: legacyUrl } }, limit: 1, depth: 0 })
const doc =
  docs[0] ??
  (await payload.create({
    collection: 'media',
    data: { alt: 'CV of Mohammad Javad Najafi', legacyUrl },
    file: { data, mimetype: 'application/pdf', name: NAME, size: data.length },
  }))

await payload.updateGlobal({ slug: 'site-settings', data: { resume: doc.id } })
console.log(`${docs[0] ? 'Already uploaded' : 'Uploaded'}: ${doc.filename}. It is now the site's CV.`)

await payload.destroy()
process.exit(0)
