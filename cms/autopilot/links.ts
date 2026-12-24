import { chatJson } from './openrouter'

/**
 * Internal links between posts, only where they are a real reference. Two gates, as on Shaya and a little stricter:
 * the writer only sees published posts that share real topic words with the source, and after writing, a cheap model
 * reads every internal link in its sentence and removes the ones a reader would not want to follow.
 */

const STOP = new Set(
  'the a an and or of to in on for with is are was were be by at as it its this that these those from how what why when which who your you our we can will may not no do does into than then about more most over under between each also their they them his her has have had using use used new now just like get one two all any some out via without within based make makes made way ways part app apps server servers community run runs running build building built side project projects own system systems work works working data code open source thing things time first better best good real lets'.split(
    ' ',
  ),
)

const tokens = (text: string): string[] => (text.toLowerCase().match(/[a-z0-9][a-z0-9+#.-]{2,}/g) ?? []).map((w) => w.replace(/[.-]+$/, '')).filter((w) => w.length > 2 && !STOP.has(w))

export type LinkPost = { title: string; slug: string; excerpt?: string | null; keywords?: string | null }
export type LinkCandidate = { title: string; path: string; topic: string }

/**
 * Published posts ranked by the topic words they share with the source: a word in the post's title or keywords that
 * is also in the source title counts 3, one that is in the source body counts 1; excerpt words count half. Posts
 * below `min` are left out, so an unrelated post is never offered just because it exists. Pure, for tests.
 */
export function rankLinkCandidates(posts: LinkPost[], source: { title: string; text: string }, limit = 6, min = 4): LinkCandidate[] {
  const head = new Set(tokens(source.title))
  const body = new Set(tokens(source.text.split(/\s+/).slice(0, 900).join(' ')))
  const scored: { c: LinkCandidate; score: number }[] = []
  for (const p of posts) {
    if (!p.slug || !p.title) continue
    const own = new Set(tokens(`${p.title} ${p.keywords ?? ''}`))
    const extra = new Set(tokens(p.excerpt ?? '').filter((t) => !own.has(t)))
    let score = 0
    let inHead = 0
    let inBody = 0
    for (const t of own) {
      if (head.has(t)) inHead++
      else if (body.has(t)) inBody++
    }
    score = inHead * 3 + inBody
    for (const t of extra) score += head.has(t) ? 1.5 : body.has(t) ? 0.5 : 0
    // A shared word in the source's title, or several of the post's own topic words in its body: not one stray term.
    if (score >= min && (inHead > 0 || inBody >= 3)) scored.push({ c: { title: p.title, path: `/blog/${p.slug}`, topic: (p.keywords || p.excerpt || '').slice(0, 160) }, score })
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.c)
}

const LINK = /\[([^\]]+)\]\((\/blog\/[^)\s#?]+)[^)]*\)/g

/**
 * At most `max` internal links, each post linked once, none in a heading or to a post that is not offered. The
 * anchor text stays as plain words when a link goes. Pure.
 */
export function limitLinks(markdown: string, allowed: string[], max = 3): string {
  const seen = new Set<string>()
  return markdown
    .split(/(```[\s\S]*?```)/)
    .map((part, i) =>
      i % 2
        ? part
        : part
            .split('\n')
            .map((line) =>
              line.replace(LINK, (all, text: string, href: string) => {
                const path = href.replace(/\/+$/, '')
                if (/^#{1,6}\s/.test(line) || !allowed.includes(path) || seen.has(path) || seen.size >= max) return text
                seen.add(path)
                return all
              }),
            )
            .join('\n'),
    )
    .join('')
}

type Verdict = { links?: { n?: number; keep?: boolean; drop?: boolean; reason?: string }[] }

/**
 * Reads each internal link in its sentence and keeps it only when the linked post is what the sentence is about, so
 * a reader who follows it learns more about that exact point. Returns the Markdown with the weak links unlinked.
 * On any failure the links are removed rather than published unchecked.
 */
export async function checkLinks(model: string, markdown: string, candidates: LinkCandidate[], subject: string): Promise<{ markdown: string; kept: number; removed: number; costUsd?: number }> {
  const found: { text: string; path: string; sentence: string }[] = []
  for (const para of markdown.split(/\n{2,}/)) {
    for (const m of para.matchAll(LINK)) {
      const at = m.index ?? 0
      const start = Math.max(para.lastIndexOf('. ', at) + 1, 0)
      const end = para.indexOf('. ', at + m[0].length)
      found.push({ text: m[1], path: m[2].replace(/\/+$/, ''), sentence: para.slice(start, end === -1 ? undefined : end + 1).replace(/\s+/g, ' ').trim().slice(0, 400) })
    }
  }
  if (!found.length) return { markdown, kept: 0, removed: 0 }
  const byPath = new Map(candidates.map((c) => [c.path, c]))
  let keep: boolean[]
  let drop: boolean[] = []
  try {
    const verdict = await chatJson<Verdict>({
      model,
      system: `You check internal links in a blog post before it is published. For each link you get the sentence it sits in and the post it points to.
The post being checked is about: ${subject}
Keep a link only when the linked post is about the exact thing the sentence talks about, so that a reader who clicks learns more about that point, and a careful human editor would have added it. Remove it when the connection is loose (same broad field, a shared word), when the linked post is about a different kind of project or problem than the post being checked, when the anchor text promises something the linked post does not cover, or when the link reads as forced. Be strict: removing a link costs nothing, a forced link hurts.
Also say "drop": true when the sentence exists only to make room for the link (it brings in a topic the post is not about); then the whole sentence is deleted.
Answer with JSON only: {"links": [{"n": number, "keep": boolean, "drop": boolean, "reason": "a few words"}]}`,
      user: found
        .map((f, i) => {
          const c = byPath.get(f.path)
          return `${i + 1}. Sentence: ${f.sentence}\nAnchor: ${f.text}\nLinked post: ${c?.title ?? f.path}${c?.topic ? ` (about: ${c.topic})` : ''}`
        })
        .join('\n\n'),
      temperature: 0,
      maxTokens: 600,
    })
    keep = found.map((_, i) => verdict.links?.find((l) => l.n === i + 1)?.keep === true)
    drop = found.map((_, i) => !keep[i] && verdict.links?.find((l) => l.n === i + 1)?.drop === true)
  } catch {
    keep = found.map(() => false)
  }
  let n = 0
  let out = markdown.replace(LINK, (all, text: string) => (keep[n++] ? all : text))
  // A sentence written only to carry a link goes with it, unless it is a whole paragraph (then the text would gap).
  found.forEach((f, i) => {
    if (!drop[i]) return
    const plainSentence = f.sentence.replace(LINK, '$1')
    const para = out.split(/\n{2,}/).find((p) => p.replace(/\s+/g, ' ').includes(plainSentence))
    if (para && para.replace(/\s+/g, ' ').trim() !== plainSentence) out = out.replace(para, para.replace(/\s+/g, ' ').replace(plainSentence, '').replace(/\s{2,}/g, ' ').trim())
  })
  const kept = keep.filter(Boolean).length
  return { markdown: out, kept, removed: found.length - kept }
}
