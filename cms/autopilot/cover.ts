import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Payload } from 'payload'
import sharp from 'sharp'

import { chat, parseJson } from './openrouter'

/**
 * Cover images, as on Shaya: an art-director step turns each post into its own visual idea, the idea is
 * drawn in a style picked at random (so the blog does not repeat one look, and never the same style twice
 * in a row), and a vision model checks every picture before it is used. A picture that fails is redrawn
 * in another style; after the last try the post is saved without a cover and the Telegram note says so.
 * Colours follow the site: navy ink, violet, sky blue, teal, off-white paper.
 */

export type CoverStyle = { key: string; name: string; prompt: string; houseRefs?: boolean }

export const COVER_STYLES: CoverStyle[] = [
  {
    key: 'doodle',
    name: 'House doodle',
    houseRefs: true,
    prompt:
      'Hand-drawn editorial doodle in exactly the drawing style of the reference images (take the line work, hatching and colours, not their subjects): confident dark navy ink outlines, flat muted fills in slate grey, pale blue and sage, one small warm orange accent, light diagonal hatching for shadows and texture, isometric-ish objects, off-white background with plenty of empty space, no gradients.',
  },
  {
    key: 'flat',
    name: 'Editorial flat vector',
    prompt:
      'Modern editorial flat vector illustration for a technology magazine: bold simplified geometric shapes, limited palette of deep navy, violet, sky blue and soft teal on an off-white background, subtle paper grain, one strong focal point, generous negative space.',
  },
  {
    key: 'still',
    name: 'Conceptual still life',
    prompt:
      'Minimal conceptual still-life photograph: the idea staged with physical objects or miniatures on a seamless pale blue or soft lilac paper backdrop, soft studio light, crisp natural shadows, high-end editorial product photography, shallow depth of field.',
  },
  {
    key: 'paper',
    name: 'Layered paper-cut',
    prompt:
      'Layered paper-cut craft illustration: real cut paper layers in navy, violet, sky blue and cream with soft drop shadows between layers giving depth, tactile handmade look, clean composition, photographed straight on.',
  },
  {
    key: 'clay',
    name: 'Soft 3D clay',
    prompt:
      'Soft 3D clay render: a small minimal diorama with rounded matte clay shapes, pastel sky blue, lilac and soft navy palette, gentle studio lighting and soft shadows, clean light background.',
  },
  {
    key: 'riso',
    name: 'Risograph print',
    prompt:
      'Risograph-printed editorial illustration: two or three spot inks (violet, teal and navy) on off-white paper, visible halftone grain, slight ink misregistration, bold simplified shapes, poster-like composition.',
  },
  {
    key: 'blueprint',
    name: 'Technical blueprint',
    prompt:
      'Precise technical line drawing like an engineering blueprint or patent figure: thin even white and pale sky-blue lines on a deep navy ground, a faint grid, isometric or exploded view, small unlabeled callout lines, calm and exact.',
  },
  {
    key: 'photo',
    name: 'Editorial photograph',
    prompt:
      'Realistic editorial photograph in a real place that suits the idea (a workshop, a server room, a street at night, nature, a desk by a window; not a glass meeting room), natural light, candid and cinematic composition, 35mm look, muted natural colours with a cool blue note. Not a corporate stock photo.',
  },
]

/** A style at random, avoiding the one used last in this process when possible. */
const g = globalThis as unknown as { __lastCoverStyle?: string }
export function pickCoverStyle(exclude: string[] = [], random = Math.random): CoverStyle {
  const avoid = new Set([...exclude, g.__lastCoverStyle].filter(Boolean) as string[])
  const pool = COVER_STYLES.filter((s) => !avoid.has(s.key))
  const style = (pool.length ? pool : COVER_STYLES)[Math.floor(random() * (pool.length || COVER_STYLES.length))] ?? COVER_STYLES[0]!
  g.__lastCoverStyle = style.key
  return style
}

const ART_DIRECTOR = `You are the art director of a software engineering blog. Design ONE cover image idea for the post below.
- Make it a specific visual metaphor or a small, telling scene that fits THIS post, so a reader could guess the topic from the image (e.g. a library card catalogue with one drawer pulled out for retrieval; a tall and a short stack of crates with a gauge for doing more with less).
- Choose whatever carries the idea best and vary it from post to post: objects, machines, a place, a landscape, an animal, a person. Do not default to laptops, glowing brains, robots, circuit boards or code on screens.
- Avoid clichés: light bulbs, puzzle pieces, chess pieces, handshakes, rockets, people pointing at screens.
- Nothing sexual, no violence, no religious or political symbols, no flags, no text, letters, numbers, logos or screens with words.
- Describe only WHAT is shown (subject, setting, composition, focal point, mood). Do not name a rendering style, medium or colours.
Reply with JSON only: {"concept": "2-3 sentences", "alt": "one sentence describing what is visible"}`

const COVER_CHECK = `You check a cover image for a professional software engineering blog. Judge only what is clearly visible.
Reply with JSON only: {"ok": boolean, "problems": string[]}.
Set ok=false only for:
- nudity or sexual content; blood, gore or violence;
- clearly broken anatomy (detached limbs, extra heads or limbs, merged bodies). Small flaws in hands are fine;
- readable words, letters, numbers or logos (unreadable scribbles are fine);
- religious, political or hateful symbols, or flags;
- an image that is mostly empty, broken or a plain colour.`

export const VISION_MODEL = process.env.AUTOPILOT_VISION_MODEL || 'google/gemini-3.1-flash-lite'
export const COVER_TRIES = 3

/** The art director's idea and alt text for a post. */
export async function coverConcept(model: string, post: { title: string; excerpt: string; content: string }) {
  const headings = [...post.content.matchAll(/^#{2,3}\s+(.+)$/gm)].map((m) => m[1]!.trim()).slice(0, 12)
  const res = await chat({
    model,
    json: true,
    maxTokens: 600,
    content: `${ART_DIRECTOR}\n\nTitle: ${post.title}\nSummary: ${post.excerpt}\nSections: ${headings.join(' | ')}`,
  })
  const o = parseJson<{ concept?: unknown; alt?: unknown }>(res.text)
  const concept = String(o.concept ?? '').trim()
  if (!concept) throw new Error('The art director gave no idea.')
  return { concept, alt: String(o.alt ?? '').trim().slice(0, 200) || post.title, costUsd: res.costUsd }
}

/**
 * The house look, as references: the covers of the oldest published posts (the hand-drawn originals),
 * read from the media folder.
 */
async function houseRefs(payload: Payload): Promise<string[]> {
  const { docs } = await payload.find({
    collection: 'posts',
    overrideAccess: true,
    where: { and: [{ _status: { equals: 'published' } }, { cover: { exists: true } }] },
    sort: 'publishedAt',
    limit: 3,
    depth: 1,
  })
  const dir = process.env.MEDIA_DIR || 'media'
  const refs: string[] = []
  for (const p of docs) {
    const file = typeof p.cover === 'object' && p.cover ? p.cover.filename : null
    if (!file) continue
    try {
      const png = await sharp(await readFile(path.resolve(dir, file))).resize({ width: 700 }).png().toBuffer()
      refs.push(`data:image/png;base64,${png.toString('base64')}`)
    } catch {
      /* a missing file just means one reference fewer */
    }
  }
  return refs
}

async function draw(payload: Payload, concept: string, style: CoverStyle, model: string) {
  const text = `${concept}\n\nStyle: ${style.prompt}\n\nWide 16:9 composition. No text, letters, numbers or logos anywhere.`
  const content: ({ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } })[] = [{ type: 'text', text }]
  if (style.houseRefs) for (const url of await houseRefs(payload)) content.push({ type: 'image_url', image_url: { url } })
  const res = await chat({ model, content, modalities: ['image', 'text'], imageConfig: { aspect_ratio: '16:9' } })
  const url = res.images[0]
  if (!url) throw new Error('The image model returned no image.')
  const m = url.match(/^data:[^;,]+;base64,(.+)$/s)
  let input = m ? Buffer.from(m[1]!, 'base64') : null
  if (!input) {
    const r = await fetch(url, { signal: AbortSignal.timeout(60_000) })
    if (!r.ok) throw new Error(`Could not download the image (${r.status}).`)
    input = Buffer.from(await r.arrayBuffer())
  }
  const data = await sharp(input).resize(1600, 900, { fit: 'cover', position: 'attention' }).webp({ quality: 82 }).toBuffer()
  return { data, costUsd: res.costUsd }
}

async function check(data: Buffer) {
  const small = await sharp(data).resize(1024).jpeg({ quality: 80 }).toBuffer()
  const res = await chat({
    model: VISION_MODEL,
    json: true,
    maxTokens: 400,
    content: [
      { type: 'text', text: COVER_CHECK },
      { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${small.toString('base64')}` } },
    ],
  })
  const o = parseJson<{ ok?: unknown; problems?: unknown }>(res.text)
  if (typeof o.ok !== 'boolean') throw new Error('The cover check gave no verdict.')
  return { ok: o.ok, problems: Array.isArray(o.problems) ? o.problems.map(String).slice(0, 5) : [], costUsd: res.costUsd }
}

export type Cover = { data: Buffer; alt: string; style: string; tries: number; costUsd: number }

/** Idea, then up to three drawings in different random styles, keeping the first that passes the check. */
export async function makeCover(
  payload: Payload,
  post: { title: string; excerpt: string; content: string },
  models: { text: string; image: string },
  forceStyle?: string,
): Promise<Cover> {
  const idea = await coverConcept(models.text, post)
  let cost = idea.costUsd
  const rejected: string[] = []
  const tried: string[] = []
  for (let i = 1; i <= COVER_TRIES; i++) {
    const style = (i === 1 && COVER_STYLES.find((s) => s.key === forceStyle)) || pickCoverStyle(tried)
    tried.push(style.key)
    try {
      const pic = await draw(payload, idea.concept, style, models.image)
      cost += pic.costUsd
      const verdict = await check(pic.data)
      cost += verdict.costUsd
      if (verdict.ok) return { data: pic.data, alt: idea.alt, style: style.name, tries: i, costUsd: cost }
      rejected.push(`${style.key}: ${verdict.problems.join('; ') || 'rejected'}`)
    } catch (err) {
      rejected.push(`${style.key}: ${(err instanceof Error ? err.message : String(err)).slice(0, 200)}`)
    }
  }
  throw new Error(`No cover passed the check after ${COVER_TRIES} tries (${rejected.join(' | ')})`)
}

/** Store a cover in the media library and return its id. */
export async function saveCover(payload: Payload, cover: Cover, slug: string) {
  const media = await payload.create({
    collection: 'media',
    overrideAccess: true,
    data: { alt: cover.alt },
    file: { data: cover.data, mimetype: 'image/webp', name: `${slug}-cover.webp`, size: cover.data.length },
  })
  return media.id
}
