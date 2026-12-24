import type { Payload } from 'payload'

import { botConfigured, clip, linkable, say, siteUrl, type Button } from './api'

/** Messages to the owner about things that just happened. A Telegram problem never breaks the caller. */

type NewMessage = { id: number | string; name: string; email: string; topic?: string | null; message: string }

export async function notifyNewMessage(payload: Payload, msg: NewMessage) {
  if (!botConfigured()) return
  try {
    const admin = `${siteUrl()}/admin/collections/messages/${msg.id}`
    const open: Button[] = linkable(admin) ? [{ text: 'Open', url: admin }] : []
    const sent = await say(
      [
        'New message from the site',
        `From ${msg.name}, ${msg.email}`,
        `About ${msg.topic || 'not said'}`,
        '',
        `"${clip(msg.message, 300)}"`,
        ...(open.length ? [] : ['', admin]),
      ].join('\n'),
      [[{ text: 'Reply', callback_data: `msg:reply:${msg.id}` }, ...open, { text: 'Spam', callback_data: `msg:spam:${msg.id}` }]],
    )
    await payload.update({ collection: 'messages', id: msg.id, overrideAccess: true, data: { telegramMessageId: sent.message_id } })
  } catch (err) {
    payload.logger.error(`Telegram notification failed: ${(err as Error).message}`)
  }
}

export type DraftNotice = {
  postId: number | string
  title: string
  sourceName: string
  readTime: string
  seoIssues: string[]
  published: boolean
  slug: string
  /** One line on the cover: its style, or why there is none. */
  cover?: string
}

export async function notifyDraft(payload: Payload, d: DraftNotice) {
  if (!botConfigured()) return
  try {
    const seo = d.seoIssues.length ? `SEO check: ${d.seoIssues.join(' ')}` : 'SEO check passed.'
    const cover = d.cover ? ` ${d.cover}` : ''
    if (d.published) {
      await say(`Published: ${d.title}\nFrom ${d.sourceName}. About ${d.readTime}. ${seo}${cover}\n${siteUrl()}/blog/${d.slug}`, [
        [{ text: 'Unpublish', callback_data: `post:unpub:${d.postId}` }],
      ])
      return
    }
    await say(`Draft ready: ${d.title}\nFrom ${d.sourceName}. About ${d.readTime}. ${seo}${cover}`, [
      [
        { text: 'Publish', callback_data: `post:pub:${d.postId}` },
        { text: 'Preview', callback_data: `post:view:${d.postId}` },
        { text: 'Reject', callback_data: `post:rej:${d.postId}` },
      ],
    ])
  } catch (err) {
    payload.logger.error(`Telegram notification failed: ${(err as Error).message}`)
  }
}
