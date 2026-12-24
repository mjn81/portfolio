import { Marked, type Tokens } from "marked"
import hljs from "highlight.js"
import sanitizeHtml from "sanitize-html"

export interface Heading {
  id: string
  text: string
  depth: number
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " }
/** Heading text without tags, with entities decoded (so "can&#39;t" stays "can't"). */
const stripTags = (s: string) =>
  s
    .replace(/<[^>]*>/g, "")
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, n) => String.fromCodePoint(parseInt(n, hex ? 16 : 10)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[name.toLowerCase()] ?? m)
    .trim()

function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, "")
      .trim()
      .replace(/\s+/g, "-") || "section"
  )
}

/**
 * Renders post markdown to HTML on the server. Headings get stable ids for the
 * outline; code blocks get a header with the language and a copy button
 * (wired up on the client by <CodeCopy />).
 */
export function renderMarkdown(source: string): { html: string; headings: Heading[] } {
  const headings: Heading[] = []
  const used = new Map<string, number>()

  const marked = new Marked({ gfm: true })
  marked.use({
    renderer: {
      heading(this: any, token: Tokens.Heading) {
        const inner = this.parser.parseInline(token.tokens)
        const text = stripTags(inner)
        const base = slugify(text)
        const n = used.get(base) ?? 0
        // The page's title is its one <h1>; a "#" heading in the body becomes a section.
        const depth = Math.max(token.depth, 2)
        used.set(base, n + 1)
        const id = n ? `${base}-${n}` : base
        if (depth === 2 || depth === 3) headings.push({ id, text, depth })
        return `<h${depth} id="${id}">${inner}</h${depth}>\n`
      },
      code(token: Tokens.Code) {
        const lang = (token.lang || "").split(/\s+/)[0]
        const known = lang && hljs.getLanguage(lang)
        const highlighted = known
          ? hljs.highlight(token.text, { language: lang, ignoreIllegals: true }).value
          : escapeHtml(token.text)
        const label = known ? escapeHtml(lang) : "text"
        return `<div class="code-block my-7 overflow-hidden rounded-lg border bg-background"><div class="flex h-11 items-center justify-between border-b pl-4 pr-2 font-mono text-xs text-muted-foreground"><span>${label}</span><button type="button" data-copy class="h-8 rounded-md border bg-surface px-2.5 text-xs text-foreground transition-colors hover:bg-muted">Copy</button></div><pre><code class="hljs">${highlighted}</code></pre></div>\n`
      },
    },
  })

  const raw = marked.parse(source, { async: false }) as string
  // Post bodies can come from writers and the autopilot: keep formatting, drop scripts, handlers and odd URLs.
  const html = sanitizeHtml(raw, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img", "h1", "h2", "button", "span", "figure", "figcaption", "picture", "source", "details", "summary", "del", "ins", "sup", "sub", "kbd", "mark"]),
    allowedAttributes: {
      "*": ["id", "class", "title", "aria-label", "aria-hidden", "data-*", "lang", "dir"],
      a: ["href", "name", "target", "rel"],
      img: ["src", "srcset", "alt", "width", "height", "loading", "decoding"],
      source: ["srcset", "type", "media"],
      button: ["type"],
      th: ["align", "colspan", "rowspan"],
      td: ["align", "colspan", "rowspan"],
      ol: ["start"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    allowProtocolRelative: false,
    transformTags: { a: (tag, attribs) => ({ tagName: "a", attribs: attribs.target === "_blank" ? { ...attribs, rel: "noopener noreferrer" } : attribs }) },
  })
  return { html, headings }
}
