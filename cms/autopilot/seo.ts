import { cleanFigures, withoutFigures } from '../../lib/figures'

export type Draft = {
  title: string
  slug: string
  excerpt: string
  tags: string[]
  focusKeyword: string
  keywords: string[]
  metaTitle: string
  metaDescription: string
  /** The writer decided the post needs a table or a diagram; otherwise any figure is removed. */
  figures: boolean
  content: string
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    .replace(/-+$/, '')

export const readTime = (markdown: string) => `${Math.max(1, Math.round(markdown.split(/\s+/).filter(Boolean).length / 220))} min read`

/** Model output is rendered as HTML on the site: drop raw HTML and script links outside code. */
export function sanitizeMarkdown(markdown: string): string {
  return markdown
    .split(/(```[\s\S]*?```|`[^`\n]*`)/)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .replace(/<\/?[a-zA-Z!][^>]*>?/g, '')
            .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
            .replace(/\]\(\s*(?!https?:\/\/|\/|#)[^)]*\)/gi, '](#)'),
    )
    .join('')
    .trim()
}

/** Checks the model's answer and makes it safe to store. Throws when there is no usable post. */
export function cleanDraft(raw: Partial<Omit<Draft, 'figures'>> & { figures?: unknown }, sourceUrl: string, sourceTitle: string, existingSlugs: string[], figuresOverride?: boolean): Draft {
  const str = (v: unknown) => (typeof v === 'string' ? v.replace(/<[^>]*>/g, '').trim() : '')
  const title = str(raw.title)
  let content = sanitizeMarkdown(typeof raw.content === 'string' ? raw.content.replace(/^\s*# .*\n/, '') : '')
  const f = raw.figures as { needed?: unknown } | boolean | undefined
  const figures = figuresOverride ?? (typeof f === 'boolean' ? f : f?.needed === true)
  // Only well-formed figures, at most one table and one diagram, and none when the writer said none were needed.
  content = cleanFigures(content, figures)
  if (!title || withoutFigures(content).split(/\s+/).length < 250) throw new Error('The model returned no usable post.')

  // Internal links may only point at posts that exist.
  content = content.replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, (all, text: string, href: string) =>
    existingSlugs.includes(href.replace(/^\/blog\//, '').replace(/[#?/].*$/, '')) && href.startsWith('/blog/') ? all : text,
  )
  if (!content.includes(`](${sourceUrl}`)) {
    content += `\n\nSource: [${sourceTitle.replace(/[[\]]/g, '')}](${sourceUrl.replace(/\(/g, '%28').replace(/\)/g, '%29')})`
  }
  const excerpt = trimSentence(str(raw.excerpt), 300)
  const tags = (Array.isArray(raw.tags) ? raw.tags : []).map(str).filter(Boolean).slice(0, 4)
  const focusKeyword = str(raw.focusKeyword) || tags[0] || ''
  const keywords = [...new Set([focusKeyword, ...(Array.isArray(raw.keywords) ? raw.keywords : []).map(str), ...tags].map((k) => k.trim()).filter(Boolean))].slice(0, 7)
  return autoFix({
    title: title.slice(0, 120),
    slug: slugify(str(raw.slug) || title) || 'post',
    excerpt,
    tags,
    focusKeyword,
    keywords,
    metaTitle: str(raw.metaTitle) || title,
    metaDescription: str(raw.metaDescription) || excerpt,
    figures,
    content,
  })
}

/** Trim to at most `max` characters at a word boundary, without a dangling comma or dash. */
export function trimAtWord(s: string, max: number): string {
  if (s.length <= max) return s
  const cut = s.slice(0, max + 1)
  const i = cut.lastIndexOf(' ')
  return (i > max * 0.6 ? cut.slice(0, i) : s.slice(0, max)).replace(/[\s,;:.\-–—]+$/u, '')
}

/** Trim at the last full sentence that fits, or at a word with an ellipsis. */
export function trimSentence(s: string, max: number): string {
  if (s.length <= max) return s
  const cut = s.slice(0, max)
  const m = [...cut.matchAll(/[.!?]\s/g)].pop()
  if (m?.index !== undefined && m.index > max * 0.5) return cut.slice(0, m.index + 1)
  return `${trimAtWord(s, max - 1)}…`
}

/** Deterministic fixes (from Shaya): lengths, and a body H1 becomes an H2. */
export function autoFix(d: Draft): Draft {
  return {
    ...d,
    metaTitle: trimAtWord(d.metaTitle, 60),
    metaDescription: d.metaDescription.length > 160 ? trimSentence(d.metaDescription, 158) : d.metaDescription,
    content: d.content.replace(/^#\s+(?!#)/gm, '## '),
  }
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\p{P}\p{S}]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()

/** Every word of the keyword appears in the text, allowing simple endings (cache, caching). */
export function containsKeyword(text: string, keyword: string): boolean {
  const t = norm(text)
  const k = norm(keyword)
  if (!k) return false
  if (t.includes(k)) return true
  const words = t.split(' ')
  return k
    .split(' ')
    .filter((w) => w.length > 1)
    .every((kw) => {
      const stem = kw.length <= 3 ? kw : kw.slice(0, Math.max(3, kw.length - 2))
      return words.some((w) => w.startsWith(stem))
    })
}

const firstParagraph = (md: string) =>
  md
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .find((b) => b && !/^(#{1,6}\s|[-*+]\s|\d+\.\s|```|>)/.test(b)) ?? ''

/** A short list of what would hurt in search. Empty means it passed. */
export function seoIssues(d: Draft, existingSlugs: string[]): string[] {
  const issues: string[] = []
  if (d.metaTitle.length < 30 || d.metaTitle.length > 60) issues.push(`Meta title is ${d.metaTitle.length} characters (30 to 60).`)
  if (d.metaDescription.length < 110 || d.metaDescription.length > 160) issues.push(`Meta description is ${d.metaDescription.length} characters (110 to 160).`)
  const prose = withoutFigures(d.content).replace(/```[\s\S]*?```/g, '')
  const heads = [...prose.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1]!)
  if (/^# /m.test(prose)) issues.push('The body has an H1.')
  if (heads.length < 2) issues.push('Fewer than two H2 headings.')
  const kw = d.focusKeyword
  if (!kw) issues.push('No focus keyword.')
  else {
    if (!containsKeyword(d.title, kw)) issues.push(`The focus keyword "${kw}" is not in the title.`)
    if (!containsKeyword(d.metaDescription, kw)) issues.push(`The focus keyword "${kw}" is not in the meta description.`)
    if (!containsKeyword(firstParagraph(prose), kw)) issues.push(`The focus keyword "${kw}" is not in the first paragraph.`)
    if (heads.length >= 2 && !heads.some((h) => containsKeyword(h, kw))) issues.push(`The focus keyword "${kw}" is in no H2 heading.`)
  }
  if (d.keywords.length < 3) issues.push(`Only ${d.keywords.length} keywords (3 to 6).`)
  if (!d.excerpt) issues.push('No excerpt.')
  return issues
}
