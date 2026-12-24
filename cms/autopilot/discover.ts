import { XMLParser } from 'fast-xml-parser'
import { parseHTML } from 'linkedom'

export type Found = { url: string; title: string; summary: string; published?: Date }

/** One URL per article: no fragment, no tracking parameters, no trailing slash. */
export function canonicalUrl(input: string, base?: string): string {
  const url = new URL(input.trim(), base)
  url.hash = ''
  url.protocol = 'https:'
  url.hostname = url.hostname.toLowerCase()
  for (const key of [...url.searchParams.keys()]) {
    if (/^(utm_|mc_|fbclid$|gclid$|ref$|source$)/i.test(key)) url.searchParams.delete(key)
  }
  url.searchParams.sort()
  if (url.pathname.length > 1) url.pathname = url.pathname.replace(/\/+$/, '')
  return url.href
}

const stripTags = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()

const asList = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v])

/** Text of an XML node, whether the parser returned a string or an object with attributes. */
const textOf = (v: unknown): string =>
  typeof v === 'string' ? v : typeof v === 'number' ? String(v) : v && typeof v === 'object' ? textOf((v as Record<string, unknown>)['#text']) : ''

type Node = Record<string, unknown>

export function parseFeed(xml: string, base: string): Found[] {
  const doc = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '@', processEntities: true, htmlEntities: true }).parse(xml) as Node
  const rss = doc.rss as Node | undefined
  const atom = doc.feed as Node | undefined
  const rdf = doc['rdf:RDF'] as Node | undefined
  const items = asList<Node>((atom?.entry ?? (rss?.channel as Node | undefined)?.item ?? rdf?.item) as Node | Node[] | undefined)
  if (!rss && !atom && !rdf) throw new Error('Not an RSS or Atom feed.')

  const out: Found[] = []
  for (const item of items) {
    let link = ''
    if (atom) {
      const links = asList(item.link as Node | Node[])
      link = String((links.find((l) => !l['@rel'] || l['@rel'] === 'alternate') ?? links[0])?.['@href'] ?? '')
    } else {
      link = textOf(item.link) || textOf(item.guid)
    }
    const title = stripTags(textOf(item.title))
    if (!link || !title) continue
    const date = new Date(textOf(item.pubDate ?? item.published ?? item.updated ?? item['dc:date']))
    try {
      out.push({
        url: canonicalUrl(link, base),
        title,
        summary: stripTags(textOf(item.description ?? item.summary ?? item['content:encoded'] ?? item.content)).slice(0, 600),
        published: Number.isNaN(date.getTime()) ? undefined : date,
      })
    } catch {
      /* a broken link in a feed is skipped */
    }
  }
  return out
}

/** Links on an ordinary page that match the source's pattern. */
export function parseLinks(html: string, base: string, linkPattern: string): Found[] {
  const pattern = new RegExp(linkPattern)
  const { document } = parseHTML(html)
  const seen = new Map<string, Found>()
  for (const a of Array.from(document.querySelectorAll('a[href]')) as unknown as { getAttribute: (n: string) => string | null; textContent: string }[]) {
    let url: string
    try {
      url = canonicalUrl(a.getAttribute('href')!, base)
    } catch {
      continue
    }
    if (!pattern.test(url) || url === canonicalUrl(base)) continue
    const title = a.textContent.replace(/\s+/g, ' ').trim()
    const known = seen.get(url)
    if (!known || title.length > known.title.length) seen.set(url, { url, title: title || url, summary: '' })
  }
  return [...seen.values()]
}

/** True when the item mentions one of the topics (or the source has none set). */
export function onTopic(item: Found, topics: string[] | null | undefined): boolean {
  if (!topics?.length) return true
  const text = `${item.title} ${item.summary}`.toLowerCase()
  return topics.some((t) => new RegExp(`(^|[^a-z0-9])${t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).test(text))
}
