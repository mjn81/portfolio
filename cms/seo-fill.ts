import { SITE_URL } from '../lib/seo'
import { trimAtWord, trimSentence } from './autopilot/seo'

/**
 * Fills a post's or project's empty SEO fields on save, so nothing goes out without them:
 * meta title and description, share image, keywords and the canonical URL. Anything typed by
 * hand is kept. A canonical URL this code made follows the slug when the slug changes.
 */

type Rel = number | { id: number } | null | undefined
const idOf = (v: Rel) => (v && typeof v === 'object' ? v.id : v ?? undefined)

/** Markdown to one line of plain text. */
const plain = (md: string) =>
  md
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/^#{1,6}\s+.*$/gm, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#|]/g, '')
    .replace(/\s+/g, ' ')
    .trim()

const description = (...texts: (string | null | undefined)[]) => {
  const text = texts.map((t) => plain(t || '')).find((t) => t.length >= 50) || plain(texts.find(Boolean) || '')
  return text ? trimSentence(text, 158) : ''
}

type Meta = { title?: string | null; description?: string | null; image?: Rel }
type Data = Record<string, unknown> & { meta?: Meta | null }

function fillMeta(data: Data, title: string | undefined, desc: string, image: Rel) {
  const meta: Meta = { ...(data.meta ?? {}) }
  if (!meta.title?.trim() && title) meta.title = trimAtWord(title, 60)
  if (!meta.description?.trim() && desc) meta.description = desc
  if (!idOf(meta.image) && idOf(image)) meta.image = idOf(image)
  data.meta = meta
}

export function fillPostSeo(data: Data, tagNames: string[]) {
  const title = data.title as string | undefined
  fillMeta(data, title, description(data.excerpt as string, data.content as string), data.cover as Rel)
  if (!(data.keywords as string | undefined)?.trim() && tagNames.length) data.keywords = tagNames.join(', ')
  const slug = data.slug as string | undefined
  const canonical = (data.canonicalUrl as string | undefined)?.trim()
  const ours = !canonical || canonical.startsWith(`${SITE_URL}/blog/`)
  if (slug && ours) data.canonicalUrl = `${SITE_URL}/blog/${slug}`
  return data
}

export function fillProjectSeo(data: Data) {
  fillMeta(data, data.title as string | undefined, description(data.description as string), data.image as Rel)
  return data
}
