/**
 * One-time copy of the old Supabase data into Payload.
 *
 *   pnpm payload run scripts/import-supabase.ts
 *
 * Needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (for example in .env.local).
 * Supabase is only ever read (GET requests). Safe to run again: documents are matched by
 * `legacyId` (files by `legacyUrl`) and updated, never duplicated. A re-run overwrites
 * edits made in the CMS to imported documents.
 *
 * Supabase users do not become login accounts. Create the owner's account first if posts
 * should point at it; a later run links them too.
 */
import config from '@payload-config'
import path from 'path'
import { getPayload, type CollectionSlug, type Where } from 'payload'

const OWNER_EMAIL = 'mjjnn81@gmail.com'
/** The CV the old site linked to (from the former data/settings.json). */
const LEGACY_RESUME = '/storage/v1/object/public/c1lmbx.nce0-public/62796446-e148-43b1-8b94-951590ce4547.pdf'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, '')
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !key) throw new Error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to import.')

type Row = Record<string, any>

async function rows(table: string, order: string): Promise<Row[]> {
  const all: Row[] = []
  for (let from = 0; ; from += 1000) {
    const res = await fetch(`${url}/rest/v1/${table}?select=*&order=${order}&offset=${from}&limit=1000`, {
      headers: { apikey: key!, Authorization: `Bearer ${key}` },
    })
    if (!res.ok) throw new Error(`Reading ${table}: HTTP ${res.status}`)
    const page = (await res.json()) as Row[]
    all.push(...page)
    if (page.length < 1000) return all
  }
}

const payload = await getPayload({ config })
const warnings: string[] = []

async function findOne(collection: CollectionSlug, where: Where): Promise<any> {
  const { docs } = await payload.find({ collection, where, limit: 1, depth: 0 })
  return docs[0]
}

/** Create, or update the document that already carries this legacyId (or natural key). */
async function upsert(collection: CollectionSlug, legacyId: string, data: Row, fallback?: Where) {
  const existing =
    (await findOne(collection, { legacyId: { equals: legacyId } })) ?? (fallback ? await findOne(collection, fallback) : undefined)
  const draft = data._status === 'draft'
  const full = { ...data, legacyId } as any
  return existing
    ? payload.update({ collection, id: existing.id, data: full, draft, depth: 0 })
    : payload.create({ collection, data: full, draft, depth: 0 })
}

/** Download a file into Media once, keyed by where it came from. Returns the media id. */
const media = new Map<string, number | undefined>()
async function file(source: string | null | undefined, alt?: string | null): Promise<number | undefined> {
  if (!source || !/^https?:\/\//.test(source)) return undefined
  if (media.has(source)) return media.get(source)
  let id: number | undefined
  const existing = await findOne('media', { legacyUrl: { equals: source } })
  if (existing) {
    id = existing.id
    if (!existing.alt && alt) await payload.update({ collection: 'media', id: existing.id, data: { alt } })
  } else {
    try {
      const res = await fetch(source)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const data = Buffer.from(await res.arrayBuffer())
      const mimetype = (res.headers.get('content-type') || 'application/octet-stream').split(';')[0]
      const name = path.basename(new URL(source).pathname)
      const doc = await payload.create({
        collection: 'media',
        data: { alt: alt || undefined, legacyUrl: source },
        file: { data, mimetype, name, size: data.length },
      })
      id = doc.id as number
    } catch (error) {
      warnings.push(`Could not import file ${source}: ${error instanceof Error ? error.message : error}`)
    }
  }
  media.set(source, id)
  return id
}

/** Move images embedded in Markdown or HTML off Supabase storage. */
async function rehost(text: string | null | undefined): Promise<string> {
  let out = text ?? ''
  const found = new Set(out.match(new RegExp(`${url!.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/storage/[^\\s"')<>\\]]+`, 'g')) ?? [])
  for (const source of found) {
    const id = await file(source)
    if (!id) continue
    const doc = await payload.findByID({ collection: 'media', id, depth: 0 })
    out = out.split(source).join(doc.url!.replace(/^https?:\/\/[^/]+(?=\/api\/media\/)/, ''))
  }
  return out
}

const [tags, posts, postTags, projects, messages, users] = await Promise.all([
  rows('tags', 'name'),
  rows('posts', 'published_at'),
  rows('post_tags', 'post_id'),
  rows('projects', 'sort_order'),
  rows('contact_me', 'created_at'),
  rows('users', 'created_at'),
])

// Tags
const tagIds = new Map<string, number>()
for (const t of tags) {
  const doc = await upsert('tags', String(t.id), { name: t.name, slug: t.slug || undefined }, { name: { equals: t.name } })
  tagIds.set(String(t.id), doc.id as number)
}

// Post authors: a name and avatar only.
const owner = await findOne('users', { email: { equals: OWNER_EMAIL } })
const authors = new Map<string, number | undefined>()
for (const u of users.filter((u) => posts.some((p) => p.author === u.id))) {
  const avatar = await file(u.avatar, u.name)
  const isOwner = String(u.email).toLowerCase() === OWNER_EMAIL
  if (isOwner && owner) {
    authors.set(u.id, owner.id)
    if (!owner.avatar && avatar) await payload.update({ collection: 'users', id: owner.id, data: { avatar, legacyId: String(u.id) } })
  } else if (!isOwner) {
    warnings.push(`Posts by "${u.name}" have no CMS account; the site will show the owner's name on them.`)
  }
}

// Posts
for (const p of posts) {
  const cover = await file(p.image, p.image_alt_text || p.title)
  const ogImage = p.og_image_url ? await file(p.og_image_url, p.image_alt_text || p.title) : undefined
  const author = authors.get(p.author)
  await upsert(
    'posts',
    String(p.id),
    {
      title: p.title,
      slug: p.slug,
      excerpt: p.excerpt ?? undefined,
      content: await rehost(p.content),
      cover: cover ?? null,
      tags: postTags.filter((pt) => pt.post_id === p.id).map((pt) => tagIds.get(String(pt.tag_id))).filter(Boolean),
      ...(author ? { author } : {}),
      publishedAt: p.published_at ?? undefined,
      readTime: p.read_time ?? undefined,
      canonicalUrl: p.seo_canonical_url || undefined,
      keywords: p.seo_keywords || undefined,
      meta: { title: p.meta_title || undefined, description: p.meta_description || undefined, image: ogImage ?? null },
      _status: p.status === 'published' ? 'published' : 'draft',
      // Honoured on create only; Payload stamps updatedAt itself on later runs.
      createdAt: p.date ?? undefined,
      updatedAt: p.date ?? undefined,
    },
    { slug: { equals: p.slug } },
  )
}

// Projects
for (const p of projects) {
  const slug = p.slug || String(p.id)
  // Removed from the portfolio for good; never bring it back.
  if (slug === 'rtchat-real-time-chat-app') continue
  const image = await file(p.image_url, p.image_alt_text || p.title)
  await upsert(
    'projects',
    String(p.id),
    {
      title: p.title,
      slug,
      description: await rehost(p.description),
      image: image ?? null,
      tags: (Array.isArray(p.tags) ? p.tags : String(p.tags ?? '').split(',')).map((t: string) => t.trim()).filter(Boolean),
      demoLink: p.demo_link || undefined,
      githubLink: p.github_link || undefined,
      featured: Boolean(p.featured),
      sortOrder: p.sort_order ?? undefined,
      _status: p.status === 'published' ? 'published' : 'draft',
      createdAt: p.created_at ?? undefined,
      updatedAt: p.updated_at ?? undefined,
    },
    { slug: { equals: slug } },
  )
}

// Contact messages: copied once, so a later run does not undo their status in the inbox.
for (const m of messages) {
  if (await findOne('messages', { legacyId: { equals: String(m.id) } })) continue
  try {
    await payload.create({
      collection: 'messages',
      data: {
        name: m.sender_name,
        email: m.sender_email,
        subject: m.subject ?? undefined,
        message: m.message,
        status: 'read',
        legacyId: String(m.id),
        createdAt: m.created_at,
      },
      context: { import: true },
    })
  } catch (error) {
    warnings.push(`Message ${m.id} was not imported: ${error instanceof Error ? error.message : error}`)
  }
}

// CV: never replaces one already set (scripts/upload-cv.ts or the CMS).
const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
if (!settings.resume) {
  const resume = await file(`${url}${LEGACY_RESUME}`, 'CV')
  if (resume) await payload.updateGlobal({ slug: 'site-settings', data: { resume } })
}

const count = async (collection: CollectionSlug, where?: Where) => (await payload.count({ collection, where })).totalDocs
const imported: Where = { legacyId: { exists: true } }
console.log('\ncollection   supabase   imported   total in Payload')
for (const [collection, source] of [
  ['tags', tags],
  ['posts', posts],
  ['projects', projects],
  ['messages', messages],
] as const) {
  console.log(`${collection.padEnd(12)} ${String(source.length).padEnd(10)} ${String(await count(collection, imported)).padEnd(10)} ${await count(collection)}`)
}
console.log(`post tags: ${postTags.length} links in Supabase`)
console.log(`users: ${users.length} in Supabase, none turned into accounts (owner account ${owner ? 'found' : 'not found'})`)
console.log(`media: ${await count('media', { legacyUrl: { like: 'http' } })} files imported from URLs, ${await count('media')} total`)
for (const w of warnings) console.warn(`WARNING: ${w}`)

await payload.destroy()
process.exit(warnings.length ? 1 : 0)
