import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Payload } from 'payload'
import sharp from 'sharp'

import { chat, parseJson } from './openrouter'

/**
 * Cover images, as on Shaya: an art-director step turns each post into three visual ideas and picks the
 * clearest, the idea is drawn in a style picked at random (so the blog does not repeat one look, and never the same style twice
 * in a row), and a vision model scores every picture for meaning and craft before it is used. A picture that fails is redrawn
 * in another style; after the last try the post is saved without a cover and the Telegram note says so.
 * Colours follow the site: navy ink, violet, sky blue, teal, off-white paper. Illustrated styles only:
 * photographic looks were tried and left out.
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

const ART_DIRECTOR = `You are the art director of a software engineering blog. Design the cover image for the post below.

First, say in one plain sentence what the post is actually about: the idea or trade-off it explains, not the product name.

Then propose three different cover ideas for that idea. Each one must:
- show the idea through a visual metaphor that a thoughtful engineer would get at a glance, and that would not fit a different post equally well;
- be anchored in the post's central contrast or result (for "the same result with less waste": two journeys to the same place, one carrying far less; for "one thing serves many": one key fitting many different locks), shown directly rather than hinted at;
- read in ONE still frame: the relationship is visible right away, through a contrast, a scale difference or a single telling moment. Never rely on something that moves, gets swapped, detached or reused later, or on a mechanism that needs explaining;
- be a bold, iconic composition: one strong focal subject with a clear silhouette, at most two supporting elements, a calm background with room to breathe. Prefer a real place or an open scene over small props arranged on a table;
- use real, simple objects or places drawn plausibly (no invented machines, no tangles of cables, no walls of dials, buttons or screens);
- never be a pun on a product, company or model name (a post about "Granite" is not a granite slab; a post about "Switch" is not a light switch);
- avoid clichés: glowing brains, robots, circuit boards, code on screens, laptops, light bulbs, puzzle pieces, chess pieces, rockets, handshakes, cables everywhere;
- contain no text, letters, numbers, logos, flags, religious or political symbols, nothing sexual or violent.
Describe only WHAT is shown (subject, setting, composition, focal point). Do not name a rendering style, medium or colours.

Make the three ideas truly different from each other (different subjects and settings, not variations of one).
Finally, judge your three ideas honestly as a picky editor: which one would a stranger understand fastest from the picture alone, and which would look best as a large cover? Pick it.

Reply with JSON only:
{"point": "one sentence", "ideas": [{"concept": "2-3 sentences", "alt": "one sentence describing what is visible", "why": "how it shows the point"}, {...}, {...}], "best": 0}`

const COVER_CHECK = `You are the picky photo editor of a professional software engineering blog. You get a candidate cover image, what the post is about, and the idea the image was meant to show.

Score two things from 1 to 10, honestly; most generated images deserve 5 to 7:
- "meaning": does the picture clearly show the intended idea, so a reader of this post would get the connection? A literal pun on a product name, a generic tech scene, or a picture that would fit any post scores 4 or less.
- "craft": does it look deliberately made, not like AI slop? Score 4 or less for: clutter or too many elements, tangles of wires, walls of meaningless dials, buttons or gadgets, objects that make no physical sense, melted or warped details, fake glyphs or pseudo-text, a muddy or unclear focal point, an overworked glossy "AI art" look.

List hard problems separately: nudity or sexual content; blood or violence; clearly broken anatomy (detached limbs, extra heads or limbs); readable words, letters, numbers or logos; religious, political or hateful symbols or flags; an empty, broken or plain image.

Reply with JSON only: {"meaning": number, "craft": number, "hard": string[], "notes": "one sentence on the weakest point"}`

/** Ideas and checks need judgement, so they use a stronger model than the writer. Both can be changed. */
export const ART_MODEL = process.env.AUTOPILOT_ART_MODEL || 'anthropic/claude-sonnet-5.6'
export const VISION_MODEL = process.env.AUTOPILOT_VISION_MODEL || 'anthropic/claude-sonnet-5.6'
export const COVER_TRIES = 3

export type Idea = { concept: string; alt: string }

/** The post's point and three ideas, the art director's pick first. */
export async function coverIdeas(post: { title: string; excerpt: string; content: string }) {
  const headings = [...post.content.matchAll(/^#{2,3}\s+(.+)$/gm)].map((m) => m[1]!.trim()).slice(0, 12)
  const body = post.content.replace(/```[\s\S]*?```/g, '').trim().slice(0, 6_000)
  const res = await chat({
    model: ART_MODEL,
    json: true,
    maxTokens: 1_500,
    content: `${ART_DIRECTOR}\n\nTitle: ${post.title}\nSummary: ${post.excerpt}\nSections: ${headings.join(' | ')}\n\nThe post:\n${body}`,
  })
  const o = parseJson<{ point?: unknown; ideas?: { concept?: unknown; alt?: unknown }[]; best?: unknown }>(res.text)
  const ideas = (Array.isArray(o.ideas) ? o.ideas : [])
    .map((i) => ({ concept: String(i?.concept ?? '').trim(), alt: String(i?.alt ?? '').trim().slice(0, 200) || post.title }))
    .filter((i) => i.concept)
  if (!ideas.length) throw new Error('The art director gave no idea.')
  const best = Math.min(Math.max(0, Number(o.best) || 0), ideas.length - 1)
  return { point: String(o.point ?? '').trim() || post.excerpt, ideas: [ideas[best]!, ...ideas.filter((_, i) => i !== best)], costUsd: res.costUsd }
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

export async function draw(payload: Payload, concept: string, style: CoverStyle, model: string) {
  const text = `${concept}\n\nStyle: ${style.prompt}\n\nComposition: wide 16:9, one clear focal subject, few elements, calm background with generous empty space, every object drawn plausibly and cleanly. No clutter, no tangles of wires, no rows of meaningless dials or buttons. No text, letters, numbers or logos anywhere.`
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

export const PASS_SCORE = 7

export async function scoreCover(data: Buffer, about: { title: string; point: string; concept: string }) {
  const small = await sharp(data).resize(1024).jpeg({ quality: 82 }).toBuffer()
  const res = await chat({
    model: VISION_MODEL,
    json: true,
    maxTokens: 500,
    content: [
      { type: 'text', text: `${COVER_CHECK}\n\nPost: ${about.title}\nWhat it is about: ${about.point}\nIntended idea: ${about.concept}` },
      { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${small.toString('base64')}` } },
    ],
  })
  const o = parseJson<{ meaning?: unknown; craft?: unknown; hard?: unknown; notes?: unknown }>(res.text)
  const meaning = Number(o.meaning)
  const craft = Number(o.craft)
  if (!Number.isFinite(meaning) || !Number.isFinite(craft)) throw new Error('The cover check gave no scores.')
  const hard = Array.isArray(o.hard) ? o.hard.map(String).filter(Boolean).slice(0, 5) : []
  const problems = [...hard]
  if (meaning < PASS_SCORE) problems.push(`meaning ${meaning}/10`)
  if (craft < PASS_SCORE) problems.push(`craft ${craft}/10`)
  if (problems.length && o.notes) problems.push(String(o.notes).slice(0, 200))
  return { ok: problems.length === 0, meaning, craft, problems, costUsd: res.costUsd }
}

export type Cover = { data: Buffer; alt: string; style: string; tries: number; meaning: number; craft: number; costUsd: number }

/**
 * Three ideas, then up to three drawings: the best idea in a random style first; after a rejection, the next
 * idea in another style. The first picture that scores at least 7 for meaning and craft, with no hard
 * problem, is kept.
 */
export async function makeCover(
  payload: Payload,
  post: { title: string; excerpt: string; content: string },
  models: { image: string },
  forceStyle?: string,
): Promise<Cover> {
  const { point, ideas, costUsd } = await coverIdeas(post)
  let cost = costUsd
  const rejected: string[] = []
  const tried: string[] = []
  for (let i = 1; i <= COVER_TRIES; i++) {
    const idea = ideas[(i - 1) % ideas.length]!
    const style = (i === 1 && COVER_STYLES.find((s) => s.key === forceStyle)) || pickCoverStyle(tried)
    tried.push(style.key)
    try {
      const pic = await draw(payload, idea.concept, style, models.image)
      cost += pic.costUsd
      const verdict = await scoreCover(pic.data, { title: post.title, point, concept: idea.concept })
      cost += verdict.costUsd
      if (verdict.ok) return { data: pic.data, alt: idea.alt, style: style.name, tries: i, meaning: verdict.meaning, craft: verdict.craft, costUsd: cost }
      rejected.push(`${style.key}: ${verdict.problems.join('; ')}`)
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
