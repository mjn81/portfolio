import type { Payload } from 'payload'

import { notifyDraft } from '../telegram/notify'
import { canonicalUrl, onTopic, parseFeed, parseLinks, type Found } from './discover'
import { extractArticle } from './extract'
import { fetchText } from './http'
import { chatJson } from './openrouter'
import { makeCover, saveCover } from './cover'
import { checkLinks, limitLinks, rankLinkCandidates } from './links'
import { figureShape } from '../../lib/figures'
import { DEFAULT_VOICE, judgeSystem, repairUser, writerSystem, writerUser } from './prompts'
import { cleanDraft, readTime, seoIssues, slugify, type Draft } from './seo'
import { SITE_URL } from '../../lib/seo'

/**
 * discover -> dedupe by URL -> extract -> judge -> write -> SEO check -> draft (or publish).
 * One item failing is recorded on that item and never stops the run.
 */

const THRESHOLD = 70
const MAX_JUDGED_PER_RUN = 12
/** Older than this is no longer news. */
const FRESH_DAYS = 21
const DAY = 86_400_000

export type RunResult = { summary: string; found: number; judged: number; written: number; errors: string[] }

export type RunOptions = {
  /** Run even when off or not due (the bot's "Run now"). */
  force?: boolean
  /** Limit discovery to these sources and judging to this many items (tests, cost control). */
  sourceIds?: (number | string)[]
  maxJudged?: number
}

const g = globalThis as unknown as { __autopilotRunning?: boolean }
const message = (err: unknown) => (err instanceof Error ? err.message : String(err)).slice(0, 500)

export async function runAutopilot(payload: Payload, options: RunOptions = {}): Promise<RunResult> {
  const result: RunResult = { summary: '', found: 0, judged: 0, written: 0, errors: [] }
  const done = (summary: string) => ({ ...result, summary })
  if (g.__autopilotRunning) return done('The autopilot is already running.')
  g.__autopilotRunning = true
  try {
    const settings = await payload.findGlobal({ slug: 'blog-autopilot', overrideAccess: true })
    if (!options.force) {
      if (!settings.enabled) return done('The autopilot is off.')
      const due = !settings.lastRunAt || Date.now() - new Date(settings.lastRunAt).getTime() >= (settings.checkEveryHours ?? 6) * 3_600_000 - 5 * 60_000
      if (!due) return done('Not due yet.')
    }
    await payload.updateGlobal({ slug: 'blog-autopilot', overrideAccess: true, data: { lastRunAt: new Date().toISOString() } })

    await recover(payload)
    await discover(payload, options, result)

    // The weekly limit counts autopilot posts created in the last seven days.
    const recent = await payload.count({
      collection: 'posts',
      overrideAccess: true,
      where: { and: [{ 'source.url': { exists: true } }, { createdAt: { greater_than: new Date(Date.now() - 7 * DAY).toISOString() } }] },
    })
    if (recent.totalDocs >= (settings.postsPerWeek ?? 2)) {
      return done(`Found ${result.found} new item(s). This week's limit of ${settings.postsPerWeek ?? 2} post(s) is reached, so nothing was written.`)
    }

    await judge(payload, settings.judgeModel!, options.maxJudged ?? MAX_JUDGED_PER_RUN, result)
    await writeBest(
      payload,
      {
        model: settings.writerModel!,
        voice: settings.voice || DEFAULT_VOICE,
        auto: settings.mode === 'auto',
        cover: settings.generateCover !== false,
        imageModel: settings.imageModel || 'google/gemini-nano-banana-3',
      },
      result,
    )

    return done(
      `Run finished: ${result.found} new, ${result.judged} scored, ${result.written} post(s) written.${
        result.errors.length ? ` ${result.errors.length} problem(s), first: ${result.errors[0]}` : ''
      }`,
    )
  } finally {
    g.__autopilotRunning = false
  }
}

/** A run that was cut off leaves items in "writing": give them back to the queue. */
async function recover(payload: Payload) {
  await payload.update({ collection: 'autopost-items', overrideAccess: true, where: { status: { equals: 'writing' } }, data: { status: 'scored' } })
  await payload.update({
    collection: 'autopost-items',
    overrideAccess: true,
    where: { and: [{ status: { in: ['found', 'scored'] } }, { createdAt: { less_than: new Date(Date.now() - FRESH_DAYS * DAY).toISOString() } }] },
    data: { status: 'skipped', reason: 'Too old.' },
  })
}

async function discover(payload: Payload, options: RunOptions, result: RunResult) {
  const { docs: sources } = await payload.find({
    collection: 'blog-sources',
    overrideAccess: true,
    where: options.sourceIds ? { id: { in: options.sourceIds } } : { enabled: { equals: true } },
    limit: 100,
  })
  for (const source of sources) {
    try {
      const page = await fetchText(source.url)
      let items: Found[]
      if (source.kind === 'page') {
        if (!source.linkPattern) throw new Error('A web page source needs a link pattern.')
        // Pages carry no dates: only the first links (the newest, on a blog index) count.
        items = parseLinks(page.text, page.url, source.linkPattern).slice(0, 10)
      } else {
        items = parseFeed(page.text, page.url)
      }
      const exclude = source.excludePattern ? new RegExp(source.excludePattern, 'i') : null
      const fresh = items
        .filter((i) => !i.published || Date.now() - i.published.getTime() < FRESH_DAYS * DAY)
        .filter((i) => !exclude || !exclude.test(`${i.url} ${i.title}`))
        .filter((i) => onTopic(i, source.topics))
        .sort((a, b) => (b.published?.getTime() ?? 0) - (a.published?.getTime() ?? 0))

      const known = await payload.find({
        collection: 'autopost-items',
        overrideAccess: true,
        where: { url: { in: fresh.map((i) => i.url).slice(0, 100) } },
        limit: 100,
        depth: 0,
      })
      const seen = new Set(known.docs.map((d) => d.url))
      let added = 0
      for (const item of fresh.slice(0, 100)) {
        if (added >= (source.maxPerRun ?? 2)) break
        if (seen.has(item.url)) continue
        seen.add(item.url)
        try {
          await payload.create({ collection: 'autopost-items', overrideAccess: true, data: { title: item.title, url: canonicalUrl(item.url), source: source.id, status: 'found' } })
          added++
          result.found++
        } catch {
          /* the unique URL was added by someone else */
        }
      }
      await payload.update({ collection: 'blog-sources', id: source.id, overrideAccess: true, data: { lastCheckedAt: new Date().toISOString() } })
    } catch (err) {
      result.errors.push(`${source.name}: ${message(err)}`)
      payload.logger.warn(`Autopilot source "${source.name}": ${message(err)}`)
    }
  }
}

type ItemStatus = 'scored' | 'skipped' | 'writing' | 'failed' | 'drafted' | 'published'
const setItem = (payload: Payload, id: number, data: { status: ItemStatus; score?: number; reason?: string; error?: string; post?: number }) =>
  payload.update({ collection: 'autopost-items', id, overrideAccess: true, data })

async function judge(payload: Payload, model: string, max: number, result: RunResult) {
  const { docs } = await payload.find({
    collection: 'autopost-items',
    overrideAccess: true,
    where: { status: { equals: 'found' } },
    sort: '-createdAt',
    limit: max,
    depth: 0,
  })
  for (const item of docs) {
    try {
      const article = await extractArticle(item.url)
      const verdict = await chatJson<{ score?: unknown; reason?: unknown }>({
        model,
        system: judgeSystem(),
        user: `Title: ${item.title}\nURL: ${item.url}\n\n<article>\n${article.text.slice(0, 5_000)}\n</article>`,
        temperature: 0,
        maxTokens: 800,
      })
      const score = Number(verdict.score)
      if (!Number.isFinite(score)) throw new Error('The judge gave no score.')
      await setItem(payload, item.id, { status: score >= THRESHOLD ? 'scored' : 'skipped', score, reason: String(verdict.reason ?? '').slice(0, 500) })
      result.judged++
    } catch (err) {
      result.errors.push(`${item.url}: ${message(err)}`)
      await setItem(payload, item.id, { status: 'failed', error: message(err) })
    }
  }
}

type WriteConfig = { model: string; voice: string; auto: boolean; cover: boolean; imageModel: string }

/** One post per run, from the best scored item, so the week's posts are spread out. */
async function writeBest(payload: Payload, cfg: WriteConfig, result: RunResult) {
  const { docs } = await payload.find({
    collection: 'autopost-items',
    overrideAccess: true,
    where: { status: { equals: 'scored' } },
    sort: '-score',
    limit: 3,
    depth: 1,
  })
  // Up to three tries, so one unreadable page does not cost the whole run.
  for (const item of docs) {
    try {
      await setItem(payload, item.id, { status: 'writing' })
      await writePost(payload, item, cfg)
      result.written++
      return
    } catch (err) {
      result.errors.push(`${item.url}: ${message(err)}`)
      await setItem(payload, item.id, { status: 'failed', error: message(err) })
    }
  }
}

async function writePost(
  payload: Payload,
  item: { id: number; url: string; title?: string | null; source?: unknown },
  cfg: WriteConfig,
) {
  const article = await extractArticle(item.url)
  const sourceName = (item.source as { name?: string } | null)?.name || new URL(item.url).hostname
  const sourceTitle = article.title || item.title || sourceName

  const published = await payload.find({
    collection: 'posts',
    overrideAccess: true,
    where: { _status: { equals: 'published' } },
    sort: '-publishedAt',
    limit: 40,
    depth: 0,
  })
  // Only posts that share real topic words with the source are offered as links; often that is none.
  const related = rankLinkCandidates(
    published.docs.map((p) => ({ title: p.title, slug: p.slug, excerpt: p.excerpt, keywords: p.keywords })),
    { title: sourceTitle, text: article.text },
  )
  const slugs = related.map((r) => r.path.replace(/^\/blog\//, ''))

  const raw = await chatJson<Partial<Draft>>({
    model: cfg.model,
    system: writerSystem(cfg.voice),
    user: writerUser({ name: sourceName, url: item.url, title: sourceTitle, text: article.text }, related),
    temperature: 0.6,
    maxTokens: 5_000,
  })
  let draft = cleanDraft(raw, item.url, sourceTitle, slugs)
  let issues = seoIssues(draft, slugs)
  // One repair round, as on Shaya: the model gets its answer back with what failed. The better of the two is kept.
  if (issues.length) {
    try {
      const fixedRaw = await chatJson<Partial<Draft>>({ model: cfg.model, system: writerSystem(cfg.voice), user: repairUser(draft, issues), temperature: 0.3, maxTokens: 5_000 })
      const fixed = cleanDraft(fixedRaw, item.url, sourceTitle, slugs, draft.figures)
      const fixedIssues = seoIssues(fixed, slugs)
      if (fixedIssues.length < issues.length) [draft, issues] = [fixed, fixedIssues]
    } catch (err) {
      payload.logger.warn(`Autopilot SEO repair: ${message(err)}`)
    }
  }

  // Links: at most three, each post once, then a second reader removes any that are not a real reference.
  draft.content = limitLinks(draft.content, related.map((r) => r.path))
  const links = await checkLinks(cfg.model, draft.content, related, `${draft.title}. ${draft.excerpt}`)
  draft.content = links.markdown
  const figures = figureShape(draft.content)
  const extraNote = [figures ? `Figures: ${figures}.` : '', links.kept || links.removed ? `Internal links: ${links.kept} kept${links.removed ? `, ${links.removed} removed as not related` : ''}.` : ''].filter(Boolean).join(' ')

  const tagIds: number[] = []
  for (const name of draft.tags) {
    const slug = slugify(name)
    if (!slug) continue
    const found = await payload.find({ collection: 'tags', overrideAccess: true, where: { or: [{ slug: { equals: slug } }, { name: { equals: name } }] }, limit: 1 })
    const tag = found.docs[0] ?? (await payload.create({ collection: 'tags', overrideAccess: true, data: { name, slug } }))
    if (!tagIds.includes(tag.id)) tagIds.push(tag.id)
  }

  let slug = draft.slug
  for (let n = 2; (await payload.count({ collection: 'posts', overrideAccess: true, where: { slug: { equals: slug } } })).totalDocs; n++) slug = `${draft.slug}-${n}`

  // The cover: drawn in a random style and checked by a vision model. Without one the post waits for a person.
  let coverId: number | undefined
  let coverNote = ''
  if (cfg.cover) {
    try {
      const cover = await makeCover(payload, { title: draft.title, excerpt: draft.excerpt, content: draft.content }, { image: cfg.imageModel })
      coverId = await saveCover(payload, cover, slug)
      coverNote = `Cover: ${cover.style}, meaning ${cover.meaning}/10, craft ${cover.craft}/10${cover.tries > 1 ? `, try ${cover.tries}` : ''}.`
    } catch (err) {
      coverNote = `No cover: ${message(err).slice(0, 200)}`
      payload.logger.warn(`Autopilot cover: ${message(err)}`)
    }
  }
  // In auto mode a post that fails the SEO check, or has no cover, still waits for a person.
  const publish = cfg.auto && issues.length === 0 && (!cfg.cover || coverId !== undefined)

  const owner = (await payload.find({ collection: 'users', overrideAccess: true, where: { role: { equals: 'owner' } }, limit: 1, depth: 0 })).docs[0]
  const status = publish ? 'published' : 'draft'
  const post = await payload.create({
    collection: 'posts',
    overrideAccess: true,
    draft: !publish,
    data: {
      title: draft.title,
      slug,
      excerpt: draft.excerpt,
      content: draft.content,
      tags: tagIds,
      author: owner?.id,
      readTime: readTime(draft.content),
      ...(coverId !== undefined ? { cover: coverId } : {}),
      keywords: draft.keywords.join(', '),
      canonicalUrl: `${SITE_URL}/blog/${slug}`,
      meta: { title: draft.metaTitle, description: draft.metaDescription, ...(coverId !== undefined ? { image: coverId } : {}) },
      source: { url: item.url, name: sourceName, item: item.id },
      _status: status,
    },
  })
  await setItem(payload, item.id, { status: publish ? 'published' : 'drafted', post: post.id, error: '' })
  await notifyDraft(payload, { postId: post.id, title: draft.title, sourceName, readTime: readTime(draft.content), seoIssues: issues, published: publish, slug, cover: [coverNote, extraNote].filter(Boolean).join(' ') })
}
