/**
 * Adds the autopilot's sources and default voice. Safe to run again: existing sources (by URL)
 * are left as they are. Each URL is fetched and parsed first and the result printed.
 * Run: pnpm autopilot:seed
 */
import { getPayload } from 'payload'

import { parseFeed, parseLinks, onTopic } from '../cms/autopilot/discover'
import { fetchText } from '../cms/autopilot/http'
import { DEFAULT_VOICE } from '../cms/autopilot/prompts'
import config from '../payload.config'

type Source = { name: string; url: string; kind?: 'rss' | 'page'; linkPattern?: string; excludePattern?: string; topics?: string[]; maxPerRun?: number }

// Topics are word starts matched against the title and summary. Feeds that are narrow already have none.
const AI = ['llm', 'agent', 'rag', 'retrieval', 'model', 'embedding', 'inference', 'eval', 'prompt', 'context', 'mcp']
const DEV = ['llm', 'agent', 'rag', 'ai', 'postgres', 'database', 'golang', 'performance', 'latency', 'api', 'typescript', 'react']

const SOURCES: Source[] = [
  { name: 'Simon Willison', url: 'https://simonwillison.net/atom/everything/', topics: AI },
  { name: 'Hugging Face blog', url: 'https://huggingface.co/blog/feed.xml', topics: AI },
  { name: "Lil'Log (Lilian Weng)", url: 'https://lilianweng.github.io/index.xml' },
  { name: 'Eugene Yan', url: 'https://eugeneyan.com/rss/' },
  { name: 'Chip Huyen', url: 'https://huyenchip.com/feed.xml' },
  { name: 'The Go Blog', url: 'https://go.dev/blog/feed.atom' },
  { name: 'Latent Space', url: 'https://www.latent.space/feed', topics: AI, maxPerRun: 1 },
  { name: 'The Pragmatic Engineer', url: 'https://newsletter.pragmaticengineer.com/feed', topics: DEV, maxPerRun: 1 },
  { name: 'Cloudflare blog', url: 'https://blog.cloudflare.com/rss/', topics: DEV },
  { name: 'LangChain blog', url: 'https://www.langchain.com/blog/rss.xml', topics: AI, maxPerRun: 1 },
  { name: 'OpenAI news', url: 'https://openai.com/news/rss.xml', topics: ['api', 'agent', 'model', 'developer', 'engineering', 'codex', 'embedding'], maxPerRun: 1 },
  { name: 'Google DeepMind blog', url: 'https://deepmind.google/blog/rss.xml', topics: AI, maxPerRun: 1 },
  { name: 'Anthropic engineering', url: 'https://www.anthropic.com/engineering', kind: 'page', linkPattern: '^https://www\\.anthropic\\.com/(engineering|research)/[a-z0-9-]+$' },
  { name: 'Qdrant blog', url: 'https://qdrant.tech/blog/index.xml', topics: ['rag', 'retrieval', 'search', 'embedding', 'vector', 'agent'], maxPerRun: 1 },
]

const payload = await getPayload({ config })

for (const s of SOURCES) {
  const kind = s.kind ?? 'rss'
  try {
    const page = await fetchText(s.url)
    const items = kind === 'page' ? parseLinks(page.text, page.url, s.linkPattern!) : parseFeed(page.text, page.url)
    const newest = items.map((i) => i.published?.getTime() ?? 0).sort((a, b) => b - a)[0]
    console.log(`ok      ${s.name}: ${items.length} items, ${items.filter((i) => onTopic(i, s.topics)).length} on topic${newest ? `, newest ${new Date(newest).toISOString().slice(0, 10)}` : ''}`)
  } catch (err) {
    console.log(`FAILED  ${s.name} (${s.url}): ${(err as Error).message}`)
  }
  const found = await payload.count({ collection: 'blog-sources', overrideAccess: true, where: { url: { equals: s.url } } })
  if (!found.totalDocs) {
    await payload.create({ collection: 'blog-sources', overrideAccess: true, data: { ...s, kind, enabled: true, maxPerRun: s.maxPerRun ?? 2 } })
  }
}

const settings = await payload.findGlobal({ slug: 'blog-autopilot', overrideAccess: true })
if (!settings.voice) await payload.updateGlobal({ slug: 'blog-autopilot', overrideAccess: true, data: { voice: DEFAULT_VOICE } })
console.log(`Sources in the database: ${(await payload.count({ collection: 'blog-sources', overrideAccess: true })).totalDocs}`)
process.exit(0)
