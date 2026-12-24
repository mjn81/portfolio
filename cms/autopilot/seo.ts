export type Draft = {
  title: string
  slug: string
  excerpt: string
  tags: string[]
  metaTitle: string
  metaDescription: string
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
export function cleanDraft(raw: Partial<Draft>, sourceUrl: string, sourceTitle: string, existingSlugs: string[]): Draft {
  const str = (v: unknown) => (typeof v === 'string' ? v.replace(/<[^>]*>/g, '').trim() : '')
  const title = str(raw.title)
  let content = sanitizeMarkdown(typeof raw.content === 'string' ? raw.content.replace(/^\s*# .*\n/, '') : '')
  if (!title || content.split(/\s+/).length < 250) throw new Error('The model returned no usable post.')

  // Internal links may only point at posts that exist.
  content = content.replace(/\[([^\]]+)\]\((\/[^)\s]*)\)/g, (all, text: string, href: string) =>
    existingSlugs.includes(href.replace(/^\/blog\//, '').replace(/[#?/].*$/, '')) && href.startsWith('/blog/') ? all : text,
  )
  if (!content.includes(`](${sourceUrl}`)) {
    content += `\n\nSource: [${sourceTitle.replace(/[[\]]/g, '')}](${sourceUrl.replace(/\(/g, '%28').replace(/\)/g, '%29')})`
  }
  const excerpt = str(raw.excerpt).slice(0, 300)
  return {
    title: title.slice(0, 120),
    slug: slugify(str(raw.slug) || title) || 'post',
    excerpt,
    tags: (Array.isArray(raw.tags) ? raw.tags : []).map(str).filter(Boolean).slice(0, 4),
    metaTitle: str(raw.metaTitle) || title,
    metaDescription: str(raw.metaDescription) || excerpt,
    content,
  }
}

/** A short list of what would hurt in search. Empty means it passed. */
export function seoIssues(d: Draft, existingSlugs: string[]): string[] {
  const issues: string[] = []
  if (d.metaTitle.length < 25 || d.metaTitle.length > 65) issues.push(`Meta title is ${d.metaTitle.length} characters (25 to 65).`)
  if (d.metaDescription.length < 90 || d.metaDescription.length > 170) issues.push(`Meta description is ${d.metaDescription.length} characters (90 to 170).`)
  const prose = d.content.replace(/```[\s\S]*?```/g, '')
  if (/^# /m.test(prose)) issues.push('The body has an H1.')
  if ((prose.match(/^## /gm) ?? []).length < 2) issues.push('Fewer than two H2 headings.')
  if (existingSlugs.length >= 3 && !prose.includes('](/blog/')) issues.push('No internal link to another post.')
  return issues
}
